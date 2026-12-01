import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ordenarOfertas } from '../src/compartido/ordenar-ofertas.js';

const MUESTRA = [
  { id: '1', precioCarta: 20, precioVigente: 10, porcentajeDescuento: 50, horaLimite: '2026-12-01T21:00:00Z' },
  { id: '2', precioCarta: 20, precioVigente: 6, porcentajeDescuento: 70, horaLimite: '2026-12-01T22:00:00Z' },
  { id: '3', precioCarta: 10, precioVigente: 8, porcentajeDescuento: 20, horaLimite: '2026-12-01T20:00:00Z' },
];

test('ordenarOfertas ordena por mayor descuento, menor precio y cierra pronto sin mutar original', () => {
  const desc = ordenarOfertas(MUESTRA, 'DESCUENTO');
  assert.deepStrictEqual(desc.map((o) => o.id), ['2', '1', '3']);

  const precio = ordenarOfertas(MUESTRA, 'PRECIO_ASC');
  assert.deepStrictEqual(precio.map((o) => o.id), ['2', '3', '1']);

  const cierre = ordenarOfertas(MUESTRA, 'CIERRA_PRONTO');
  assert.deepStrictEqual(cierre.map((o) => o.id), ['3', '1', '2']);

  assert.deepStrictEqual(MUESTRA.map((o) => o.id), ['1', '2', '3']);
});
