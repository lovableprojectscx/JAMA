import http from 'k6/http';
import { check, sleep } from 'k6';

import exec from 'k6/execution';

// Solo entorno local con datos sintéticos. El perfil de estrés requiere selección explícita.
const base = 'http://127.0.0.1:34181/api/v1';
const lectura = __ENV.PERFIL === 'lectura';
const estres = __ENV.PERFIL === 'estres';
export const options = {
  stages: estres ? [
    { duration: '30s', target: 200 },   // Calentamiento: rampa a 200 VUs
    { duration: '1m',  target: 500 },   // Tráfico habitual de cierre: 500 VUs
    { duration: '1m',  target: 1000 },  // Hora pico en Huamanga (18:30 hrs): 1,000 VUs
    { duration: '1m30s', target: 2000 },// Estrés máximo solicitado por la docente: 2,000 VUs
    { duration: '1m',  target: 2000 },  // Meseta de estabilidad a 2,000 VUs
    { duration: '30s', target: 0 },     // Rampa de descenso y recuperación
  ] : lectura ? [{ duration: '5s', target: 30 }, { duration: '15s', target: 30 }] : [{ duration: '5s', target: 5 }, { duration: '15s', target: 5 }],
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
    checks: ['rate==1'],
  },
};

export function setup() {
  const lista = http.get(base + '/ofertas').json();
  const oferta = lista.find(o => o.titulo === 'Empanadas de prueba JAMA');
  if (!oferta) throw new Error('Falta la oferta sintética del escenario local');
  return { id: oferta.id, tienda: oferta.negocioSlug || oferta.negocioId };
}

export default function ({ id, tienda }) {
  const turno = exec.scenario.iterationInTest % (lectura || estres ? 9 : 10);
  if (turno < 7) {
    const r = http.get(base + '/ofertas');
    check(r, { 'catálogo disponible': res => res.status === 200 && res.json().some(o => o.id === id) });
  } else if (turno < 9) {
    const r = http.get(base + '/negocios/publico/' + tienda);
    check(r, { 'perfil disponible': res => res.status === 200 && !!res.json() });
  } else {
    const r = http.post(base + '/ofertas/' + id + '/pedidos', null);
    check(r, { 'código generado': res => res.status === 201 && !!res.json('codigo') });
  }
  sleep(1);
}
