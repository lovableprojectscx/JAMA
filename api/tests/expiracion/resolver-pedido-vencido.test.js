import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { RelojFijo } from '../../src/compartido/infraestructura/relojes.js';
import { CodigoCanje, EstadoCodigo } from '../../src/modulos/pedidos/dominio/codigo-canje.js';
import { ResolverPedido } from '../../src/modulos/pedidos/aplicacion/resolver-pedido.caso-uso.js';
import { OfertaAgotadaError, ReglaNegocioError } from '../../src/compartido/dominio/errores.js';

class UnidadDeTrabajoMemoria {
  async ejecutar(trabajo) {
    return trabajo({});
  }
}

class CodigosEnMemoria {
  constructor(codigos) {
    this.codigos = codigos;
  }

  async buscarPorCodigo(codigo) {
    return this.codigos.find((c) => c.codigo === codigo && c.estado === EstadoCodigo.RESERVADO) ?? null;
  }

  async guardar(codigoCanje) {
    const idx = this.codigos.findIndex((c) => c.id === codigoCanje.id);
    this.codigos[idx] = codigoCanje;
  }
}

class ReservaDeStockEspia {
  constructor({ agotar = false } = {}) {
    this.reservadas = [];
    this.liberadas = [];
    this.agotar = agotar;
  }

  async reservar(ofertaId) {
    if (this.agotar) {
      throw new OfertaAgotadaError('Esta oferta ya se agotó');
    }
    this.reservadas.push(ofertaId);
  }

  async liberar(ofertaId) {
    this.liberadas.push(ofertaId);
  }
}

function construir(codigo, reloj, opts = {}) {
  const reservaDeStock = new ReservaDeStockEspia(opts);
  const resolverPedido = new ResolverPedido({
    unidadDeTrabajo: new UnidadDeTrabajoMemoria(),
    reloj,
    codigos: new CodigosEnMemoria([codigo]),
    reservaDeStock,
  });
  return { resolverPedido, reservaDeStock };
}

describe('ResolverPedido: flujo Concierge MVP (stock al pagar por ADMIN)', () => {
  test('si expira_en ya pasó, responde con error y no marca vendido ni descuenta stock', async () => {
    const reloj = new RelojFijo(new Date('2026-10-20T18:00:00.000Z'));
    const codigo = CodigoCanje.reservar(
      { id: 'c-1', codigo: 'K7P2', ofertaId: 'of-1', negocioId: 'neg-1', precio: 10 },
      reloj.ahora()
    );
    const { resolverPedido, reservaDeStock } = construir(codigo, reloj);

    reloj.avanzar(30 * 60_000 + 1000);

    await assert.rejects(
      () => resolverPedido.ejecutar({ codigo: 'K7P2', concretado: true, esAdmin: true }),
      ReglaNegocioError
    );
    assert.equal(codigo.estado, EstadoCodigo.RESERVADO);
    assert.deepEqual(reservaDeStock.reservadas, []);
  });

  test('si expira_en ya pasó, tampoco se puede cancelar', async () => {
    const reloj = new RelojFijo(new Date('2026-10-20T18:00:00.000Z'));
    const codigo = CodigoCanje.reservar(
      { id: 'c-1', codigo: 'K7P2', ofertaId: 'of-1', negocioId: 'neg-1', precio: 10 },
      reloj.ahora()
    );
    const { resolverPedido } = construir(codigo, reloj);

    reloj.avanzar(30 * 60_000 + 1000);

    await assert.rejects(
      () => resolverPedido.ejecutar({ codigo: 'K7P2', concretado: false, esAdmin: true }),
      ReglaNegocioError
    );
    assert.equal(codigo.estado, EstadoCodigo.RESERVADO);
  });

  test('con esAdmin: true y concretado: true descuenta 1 unidad de stock y marca VENDIDO con actor ADMIN (RF05)', async () => {
    const reloj = new RelojFijo(new Date('2026-10-20T18:00:00.000Z'));
    const codigo = CodigoCanje.reservar(
      { id: 'c-concierge', codigo: 'ADM9', ofertaId: 'of-1', negocioId: 'neg-distinto', precio: 15 },
      reloj.ahora()
    );
    const { resolverPedido, reservaDeStock } = construir(codigo, reloj);

    reloj.avanzar(30 * 60_000 - 1000);

    const resuelto = await resolverPedido.ejecutar({ codigo: 'ADM9', concretado: true, esAdmin: true });
    assert.equal(resuelto.estado, EstadoCodigo.VENDIDO);
    assert.deepEqual(reservaDeStock.reservadas, ['of-1']);
    assert.equal(resuelto.historial.at(-1).actor, 'ADMIN');
  });

  test('con esAdmin: true y concretado: false cancela sin tocar el stock (nunca fue descontado)', async () => {
    const reloj = new RelojFijo(new Date('2026-10-20T18:00:00.000Z'));
    const codigo = CodigoCanje.reservar(
      { id: 'c-cancel', codigo: 'CAN1', ofertaId: 'of-1', negocioId: 'neg-1', precio: 10 },
      reloj.ahora()
    );
    const { resolverPedido, reservaDeStock } = construir(codigo, reloj);

    const resuelto = await resolverPedido.ejecutar({ codigo: 'CAN1', concretado: false, esAdmin: true });
    assert.equal(resuelto.estado, EstadoCodigo.NO_CONCRETADO);
    assert.deepEqual(reservaDeStock.reservadas, []);
    assert.deepEqual(reservaDeStock.liberadas, []);
    assert.equal(resuelto.historial.at(-1).actor, 'ADMIN');
  });

  test('si al confirmar el pago la oferta ya no tiene stock, falla con OfertaAgotadaError y no marca VENDIDO (AC02)', async () => {
    const reloj = new RelojFijo(new Date('2026-10-20T18:00:00.000Z'));
    const codigo = CodigoCanje.reservar(
      { id: 'c-agotada', codigo: 'AGO1', ofertaId: 'of-1', negocioId: 'neg-1', precio: 10 },
      reloj.ahora()
    );
    const { resolverPedido } = construir(codigo, reloj, { agotar: true });

    await assert.rejects(
      () => resolverPedido.ejecutar({ codigo: 'AGO1', concretado: true, esAdmin: true }),
      OfertaAgotadaError
    );
    assert.equal(codigo.estado, EstadoCodigo.RESERVADO);
  });

  test('sin esAdmin: true (rol NEGOCIO) rechaza la confirmación manual en el MVP Concierge (RF11)', async () => {
    const reloj = new RelojFijo(new Date('2026-10-20T18:00:00.000Z'));
    const codigo = CodigoCanje.reservar(
      { id: 'c-neg', codigo: 'NEG8', ofertaId: 'of-1', negocioId: 'neg-real', precio: 15 },
      reloj.ahora()
    );
    const { resolverPedido } = construir(codigo, reloj);

    await assert.rejects(
      () => resolverPedido.ejecutar({ codigo: 'NEG8', negocioId: 'neg-real', concretado: true, esAdmin: false }),
      ReglaNegocioError
    );
  });
});
