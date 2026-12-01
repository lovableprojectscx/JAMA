import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  calcularDashboardAdmin,
  generarCsvPedidos,
  generarCsvLiquidaciones,
} from '../src/admin/metricas-admin.js';

const AHORA = new Date('2026-12-01T18:00:00-05:00');

const COMERCIOS = [
  { id: 'n1', nombre: 'Panadería Ejemplo', yape: '987654321', whatsapp: '51987654321', estado: 'ACTIVO' },
  { id: 'n2', nombre: 'Pollería Centro', yape: '999111222', whatsapp: '51999111222', estado: 'ACTIVO' },
  { id: 'n3', nombre: 'Café Nuevo', yape: null, whatsapp: '51900000000', estado: 'PENDIENTE' },
];

const PEDIDOS = [
  { codigo: 'A1B2', estado: 'VENDIDO', precio: 10, creadoEn: '2026-12-01T17:00:00-05:00', negocio: { id: 'n1', nombre: 'Panadería Ejemplo' }, oferta: { titulo: 'Pack Panes' } },
  { codigo: 'C3D4', estado: 'VENDIDO', precio: 15, creadoEn: '2026-12-01T17:30:00-05:00', negocio: { id: 'n2', nombre: 'Pollería Centro' }, oferta: { titulo: '1/4 Pollo' } },
  { codigo: 'E5F6', estado: 'RESERVADO', precio: 8, creadoEn: '2026-12-01T17:50:00-05:00', negocio: { id: 'n1', nombre: 'Panadería Ejemplo' }, oferta: { titulo: 'Mazamorra' } },
  { codigo: 'G7H8', estado: 'EXPIRADO', precio: 12, creadoEn: '2026-11-10T17:00:00-05:00', negocio: { id: 'n1', nombre: 'Panadería Ejemplo' }, oferta: { titulo: 'Torta' } },
];

test('calcularDashboardAdmin calcula KPIs globales, conversión, CO2e y liquidaciones ordenadas', () => {
  const res = calcularDashboardAdmin(PEDIDOS, COMERCIOS, 'historico', AHORA);
  assert.strictEqual(res.recaudacionTotal, 25);
  assert.strictEqual(res.racionesRescatadas, 2);
  assert.strictEqual(res.porValidarCount, 1);
  assert.strictEqual(res.porValidarMonto, 8);
  assert.strictEqual(res.co2EvitadoKg, 5);
  assert.strictEqual(res.tasaConversion, 66.7);
  assert.strictEqual(res.comerciosActivos, 2);
  assert.strictEqual(res.comerciosPendientes, 1);
  assert.strictEqual(res.liquidaciones.length, 2);
  assert.strictEqual(res.liquidaciones[0].negocioNombre, 'Pollería Centro');
  assert.strictEqual(res.liquidaciones[0].montoNetoTransferir, 15);
  assert.strictEqual(res.liquidaciones[0].negocioYape, '999111222');
});

test('calcularDashboardAdmin filtra correctamente por período hoy', () => {
  const resHoy = calcularDashboardAdmin(PEDIDOS, COMERCIOS, 'hoy', AHORA);
  assert.strictEqual(resHoy.totalPedidos, 3);
  assert.strictEqual(resHoy.expirados, 0);
  assert.strictEqual(resHoy.tasaConversion, 100);
});

test('generarCsvPedidos y generarCsvLiquidaciones incluyen BOM UTF-8 y escapan comas', () => {
  const csvPed = generarCsvPedidos([
    { codigo: 'A1B2', estado: 'VENDIDO', precio: 10, negocio: { nombre: 'Panadería, Centro' }, oferta: { titulo: 'Pack "Especial"' } },
  ]);
  assert.ok(csvPed.startsWith('\uFEFFCodigo,Estado,Precio_PEN'));
  assert.ok(csvPed.includes('"Panadería, Centro"'));
  assert.ok(csvPed.includes('"Pack ""Especial"""'));

  const res = calcularDashboardAdmin(PEDIDOS, COMERCIOS, 'historico', AHORA);
  const csvLiq = generarCsvLiquidaciones(res.liquidaciones);
  assert.ok(csvLiq.startsWith('\uFEFFComercio,Yape,WhatsApp'));
  assert.ok(csvLiq.includes('Pollería Centro,999111222'));
});

test('calcularDashboardAdmin separa liquidaciones pendientes de pagadas', () => {
  const pedidosMixtos = [
    ...PEDIDOS,
    {
      codigo: 'Z9Y8',
      estado: 'VENDIDO',
      precio: 6,
      creadoEn: '2026-12-01T16:00:00-05:00',
      liquidadoEn: '2026-12-01T17:45:00-05:00',
      liquidacionRef: 'YAPE-9911',
      negocio: { id: 'n1', nombre: 'Panadería Ejemplo' },
      oferta: { titulo: 'Empanada' },
    },
  ];
  const res = calcularDashboardAdmin(pedidosMixtos, COMERCIOS, 'historico', AHORA);
  assert.strictEqual(res.racionesRescatadas, 3);
  assert.strictEqual(res.liquidacionesPendientes.length, 2);
  assert.strictEqual(res.liquidacionesPagadas.length, 1);
  assert.strictEqual(res.liquidacionesPagadas[0].negocioNombre, 'Panadería Ejemplo');
  assert.strictEqual(res.liquidacionesPagadas[0].montoNetoTransferir, 6);
  assert.strictEqual(res.liquidacionesPagadas[0].liquidacionRef, 'YAPE-9911');
  assert.deepEqual(res.liquidacionesPagadas[0].codigos, ['Z9Y8']);
});
