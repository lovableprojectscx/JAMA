import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { poolDePruebas, crearNegocioDePrueba, crearOfertaDePrueba } from '../soporte/fixtures-pg.js';
import { construirPedidosReales } from '../soporte/wiring-real.js';
import { OfertaAgotadaError } from '../../src/compartido/dominio/errores.js';

// Nota: cada prueba crea su propio negocio y oferta (UUID aleatorio) y
// filtra siempre por su propio oferta_id/negocio_id. No se usa TRUNCATE
// aquí a propósito: `node --test` puede ejecutar varios archivos de
// prueba en paralelo contra la misma base de datos jama_test, y un
// TRUNCATE global borraría las filas que otro archivo está usando.

let pool;

before(() => {
  pool = poolDePruebas();
});

after(async () => {
  await pool.end();
});

test(
  'ADR-013: 50 códigos y 3 unidades permiten exactamente 3 ventas al validar pagos simultáneos',
  { timeout: 30000 },
  async () => {
    const negocio = await crearNegocioDePrueba(pool);
    const oferta = await crearOfertaDePrueba(pool, negocio.id, { stock: 3 });
    const { pedirOferta, resolverPedido } = construirPedidosReales(pool);
    const pedidos = await Promise.all(
      Array.from({ length: 50 }, () => pedirOferta.ejecutar({ ofertaId: oferta.id }))
    );
    assert.equal(new Set(pedidos.map(p => p.codigo)).size, 50);
    const leerStock = async () => (await pool.query(
      'SELECT stock, estado FROM ofertas WHERE id = $1', [oferta.id]
    )).rows[0];
    assert.equal((await leerStock()).stock, 3);

    const resultados = await Promise.allSettled(pedidos.map(({ codigo }) =>
      resolverPedido.ejecutar({ codigo, concretado: true, esAdmin: true })
    ));
    const fallidos = resultados.filter(r => r.status === 'rejected');
    assert.equal(fallidos.length, 47);
    for (const fallo of fallidos) assert.ok(fallo.reason instanceof OfertaAgotadaError, fallo.reason);
    assert.deepEqual(await leerStock(), { stock: 0, estado: 'AGOTADA' });
    const { rows } = await pool.query(
      'SELECT estado, COUNT(*)::int AS total FROM codigos_canje WHERE oferta_id = $1 GROUP BY estado',
      [oferta.id]
    );
    assert.deepEqual(Object.fromEntries(rows.map(r => [r.estado, r.total])), { VENDIDO: 3, RESERVADO: 47 });
  }
);
