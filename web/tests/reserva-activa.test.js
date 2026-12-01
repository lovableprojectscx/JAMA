import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CLAVE_RESERVA_ACTIVA,
  calcularTiempoRestante,
  guardarReservaActiva,
  leerReservaActiva,
  limpiarReservaActiva,
} from '../src/compartido/reserva-activa.js';

function crearStorageMemoria() {
  const mapa = new Map();
  return {
    getItem: (k) => (mapa.has(k) ? mapa.get(k) : null),
    setItem: (k, v) => mapa.set(k, String(v)),
    removeItem: (k) => mapa.delete(k),
  };
}

test('calcularTiempoRestante formatea MM:SS correctamente y detecta vencimiento', () => {
  const ahora = new Date('2026-12-01T18:00:00Z');
  const en15m05s = new Date('2026-12-01T18:15:05Z').toISOString();
  const res = calcularTiempoRestante(en15m05s, ahora);
  assert.strictEqual(res.vencido, false);
  assert.strictEqual(res.minutos, 15);
  assert.strictEqual(res.segundos, 5);
  assert.strictEqual(res.texto, '15:05');

  const vencido = calcularTiempoRestante('2026-12-01T17:59:59Z', ahora);
  assert.strictEqual(vencido.vencido, true);
  assert.strictEqual(vencido.texto, '00:00');
});

test('guardarReservaActiva y leerReservaActiva persisten y recuperan reserva vigente', () => {
  const storage = crearStorageMemoria();
  const ahora = new Date('2026-12-01T18:00:00Z');
  const reserva = {
    codigo: 'SW3W',
    expiraEn: '2026-12-01T18:30:00Z',
    precio: 5,
  };

  assert.strictEqual(guardarReservaActiva(reserva, storage), true);
  const leida = leerReservaActiva(ahora, storage);
  assert.deepStrictEqual(leida, reserva);
});

test('leerReservaActiva limpia automáticamente una reserva expirada', () => {
  const storage = crearStorageMemoria();
  guardarReservaActiva({ codigo: 'ABCD', expiraEn: '2026-12-01T18:30:00Z' }, storage);

  const despuesDeVencer = new Date('2026-12-01T18:30:01Z');
  assert.strictEqual(leerReservaActiva(despuesDeVencer, storage), null);
  assert.strictEqual(storage.getItem(CLAVE_RESERVA_ACTIVA), null);
});

test('limpiarReservaActiva elimina manualmente el registro y maneja JSON corrupto sin lanzar error', () => {
  const storage = crearStorageMemoria();
  storage.setItem(CLAVE_RESERVA_ACTIVA, '{corrupto');
  assert.strictEqual(leerReservaActiva(new Date(), storage), null);

  guardarReservaActiva({ codigo: 'XY9Z', expiraEn: '2026-12-01T19:00:00Z' }, storage);
  limpiarReservaActiva(storage);
  assert.strictEqual(storage.getItem(CLAVE_RESERVA_ACTIVA), null);
});
