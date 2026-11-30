import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  aMinutos,
  desdeMinutos,
  generarOpcionesHora,
  horaActualRedondeada,
  hhmmAFechaHoyIso,
  isoAHhmm,
  opcionesHoraLimiteHoy,
  horaLimitePorDefecto,
  presetsElaboracionHoy,
  presetsRecojoHoy,
} from '../src/panel/horarios.js';

test('aMinutos y desdeMinutos convierten y acotan correctamente', () => {
  assert.strictEqual(aMinutos('18:30'), 18 * 60 + 30);
  assert.strictEqual(aMinutos('invalido'), -1);
  assert.strictEqual(desdeMinutos(18 * 60 + 30), '18:30');
  assert.strictEqual(desdeMinutos(-10), '00:00');
  assert.strictEqual(desdeMinutos(9999), '23:59');
});

test('generarOpcionesHora genera 48 intervalos de 30 minutos', () => {
  const opciones = generarOpcionesHora(30);
  assert.strictEqual(opciones.length, 48);
  assert.strictEqual(opciones[0], '00:00');
  assert.strictEqual(opciones[47], '23:30');
});

test('opcionesHoraLimiteHoy devuelve solo horas futuras y cae en 23:59 cerca de medianoche', () => {
  const tarde = new Date(2026, 10, 30, 18, 10, 0);
  const opciones = opcionesHoraLimiteHoy(tarde);
  assert.strictEqual(opciones[0], '18:30');
  assert.ok(opciones.every((h) => aMinutos(h) > 18 * 60 + 10));

  const casiMedianoche = new Date(2026, 10, 30, 23, 45, 0);
  assert.deepStrictEqual(opcionesHoraLimiteHoy(casiMedianoche), ['23:59']);
});

test('horaLimitePorDefecto usa 21:00 antes de las 19:30 y suma 2h después', () => {
  assert.strictEqual(horaLimitePorDefecto(new Date(2026, 10, 30, 17, 0, 0)), '21:00');
  assert.strictEqual(horaLimitePorDefecto(new Date(2026, 10, 30, 20, 10, 0)), '22:30');
  assert.strictEqual(horaLimitePorDefecto(new Date(2026, 10, 30, 22, 30, 0)), '23:59');
});

test('presetsElaboracionHoy y presetsRecojoHoy respetan la hora actual', () => {
  const ahora = new Date(2026, 10, 30, 17, 15, 0);
  const elab = presetsElaboracionHoy(ahora);
  assert.strictEqual(elab.length, 4);
  assert.strictEqual(elab[0].hhmm, horaActualRedondeada(0, 30, false, ahora));

  const recojo = presetsRecojoHoy(ahora);
  assert.ok(recojo.length >= 3);
  assert.ok(recojo.every((p) => aMinutos(p.hhmm) > 17 * 60 + 15));
});

test('hhmmAFechaHoyIso e isoAHhmm hacen roundtrip consistente en hora local', () => {
  const base = new Date(2026, 10, 30, 15, 0, 0);
  const iso = hhmmAFechaHoyIso('20:30', base);
  assert.strictEqual(isoAHhmm(iso), '20:30');
  assert.strictEqual(isoAHhmm(''), '');
});
