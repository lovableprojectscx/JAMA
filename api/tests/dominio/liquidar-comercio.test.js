import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { CodigoCanje, EstadoCodigo } from '../../src/modulos/pedidos/dominio/codigo-canje.js';
import { LiquidarComercio } from '../../src/modulos/pedidos/aplicacion/liquidar-comercio.caso-uso.js';
import { ReglaNegocioError } from '../../src/compartido/dominio/errores.js';

function crearCodigoVendido({ id = 'c1', codigo = 'AB12', negocioId = 'neg-1', precio = 5, liquidadoEn = null } = {}) {
  const base = new Date('2026-12-01T15:00:00.000Z');
  return new CodigoCanje({
    id,
    codigo,
    ofertaId: 'of-1',
    negocioId,
    estado: EstadoCodigo.VENDIDO,
    creadoEn: base,
    expiraEn: new Date(base.getTime() + 30 * 60_000),
    historial: [
      { estado: 'RESERVADO', fecha: base.toISOString(), actor: 'CLIENTE' },
      { estado: 'VENDIDO', fecha: base.toISOString(), actor: 'ADMIN' },
    ],
    precio,
    liquidadoEn,
  });
}

describe('RN-11: Liquidación Concierge a Comercios', () => {
  it('marca un código VENDIDO como liquidado y registra traza en historial', () => {
    const codigo = crearCodigoVendido({ codigo: '9S4A', precio: 5 });
    const ahora = new Date('2026-12-01T20:00:00.000Z');

    assert.equal(codigo.estaLiquidado(), false);
    codigo.marcarLiquidado(ahora, 'admin-uuid-1', '  YAPE-001234  ');

    assert.equal(codigo.estaLiquidado(), true);
    assert.equal(codigo.liquidadoEn, ahora);
    assert.equal(codigo.liquidadoPor, 'admin-uuid-1');
    assert.equal(codigo.liquidacionRef, 'YAPE-001234');
    assert.equal(codigo.historial.at(-1).estado, 'LIQUIDADO');
    assert.equal(codigo.historial.at(-1).referencia, 'YAPE-001234');
  });

  it('impide liquidar un código que no está VENDIDO', () => {
    const base = new Date('2026-12-01T15:00:00.000Z');
    const reservado = CodigoCanje.reservar(
      { id: 'c2', codigo: 'XY99', ofertaId: 'of-1', negocioId: 'neg-1', precio: 6 },
      base
    );

    assert.throws(() => reservado.marcarLiquidado(base, 'admin-1'), ReglaNegocioError);
  });

  it('impide doble liquidación (doble pago al comercio)', () => {
    const codigo = crearCodigoVendido({
      codigo: '9S4A',
      liquidadoEn: new Date('2026-12-01T19:00:00.000Z'),
    });

    assert.throws(
      () => codigo.marcarLiquidado(new Date('2026-12-01T20:00:00.000Z'), 'admin-1'),
      ReglaNegocioError
    );
  });

  it('LiquidarComercio liquida en transacción los códigos pendientes y devuelve resumen', async () => {
    const c1 = crearCodigoVendido({ id: 'c1', codigo: 'AA11', precio: 5 });
    const c2 = crearCodigoVendido({ id: 'c2', codigo: 'BB22', precio: 7.5 });
    const guardados = [];
    const ahora = new Date('2026-12-01T21:00:00.000Z');

    const casoUso = new LiquidarComercio({
      unidadDeTrabajo: { ejecutar: async (fn) => fn('tx-mock') },
      reloj: { ahora: () => ahora },
      codigos: {
        listarVendidosPendientesDeLiquidar: async (negocioId, codigos, tx) => {
          assert.equal(negocioId, 'neg-1');
          assert.deepEqual(codigos, ['AA11', 'BB22']);
          assert.equal(tx, 'tx-mock');
          return [c1, c2];
        },
        guardar: async (c, tx) => {
          assert.equal(tx, 'tx-mock');
          guardados.push(c);
        },
      },
    });

    const resultado = await casoUso.ejecutar({
      negocioId: 'neg-1',
      adminId: 'admin-1',
      referencia: 'OP-8842',
      codigos: ['aa11', ' bb22 '],
    });

    assert.equal(resultado.cantidadLiquidada, 2);
    assert.equal(resultado.montoTotalLiquidado, 12.5);
    assert.deepEqual(resultado.codigosLiquidados, ['AA11', 'BB22']);
    assert.equal(resultado.liquidacionRef, 'OP-8842');
    assert.equal(guardados.length, 2);
    assert.equal(guardados[0].estaLiquidado(), true);
  });

  it('LiquidarComercio falla con ReglaNegocioError si no hay ventas pendientes', async () => {
    const casoUso = new LiquidarComercio({
      unidadDeTrabajo: { ejecutar: async (fn) => fn('tx-mock') },
      reloj: { ahora: () => new Date() },
      codigos: {
        listarVendidosPendientesDeLiquidar: async () => [],
        guardar: async () => {},
      },
    });

    await assert.rejects(
      () => casoUso.ejecutar({ negocioId: 'neg-1', adminId: 'admin-1' }),
      ReglaNegocioError
    );
  });
});
