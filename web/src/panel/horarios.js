const pad = (n) => String(n).padStart(2, '0');

export function aMinutos(hhmm) {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return -1;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export function desdeMinutos(totalMinutos) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(totalMinutos)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${pad(h)}:${pad(m)}`;
}

export function generarOpcionesHora(pasoMinutos = 30) {
  const opciones = [];
  for (let min = 0; min < 24 * 60; min += pasoMinutos) {
    opciones.push(desdeMinutos(min));
  }
  return opciones;
}

export function horaActualRedondeada(offsetMinutos = 0, pasoMinutos = 30, haciaArriba = false, ahora = new Date()) {
  const actualMin = ahora.getHours() * 60 + ahora.getMinutes() + offsetMinutos;
  const redondeado = haciaArriba
    ? Math.ceil(actualMin / pasoMinutos) * pasoMinutos
    : Math.floor(actualMin / pasoMinutos) * pasoMinutos;
  return desdeMinutos(Math.max(0, Math.min(23 * 60 + 30, redondeado)));
}

export function hhmmAFechaHoyIso(hhmm, ahora = new Date()) {
  const [hh, mm] = String(hhmm || '21:00').split(':').map(Number);
  const fecha = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate(),
    Number.isNaN(hh) ? 21 : hh,
    Number.isNaN(mm) ? 0 : mm,
    0,
    0
  );
  return fecha.toISOString();
}

export function isoAHhmm(fechaIso) {
  if (!fechaIso) return '';
  const d = new Date(fechaIso);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function opcionesHoraLimiteHoy(ahora = new Date(), horaActualIncluida = '') {
  const minActual = ahora.getHours() * 60 + ahora.getMinutes();
  const futuras = generarOpcionesHora(30).filter((h) => aMinutos(h) > minActual);
  if (futuras.length === 0) {
    futuras.push('23:59');
  }
  if (horaActualIncluida && aMinutos(horaActualIncluida) > minActual && !futuras.includes(horaActualIncluida)) {
    futuras.push(horaActualIncluida);
    futuras.sort((a, b) => aMinutos(a) - aMinutos(b));
  }
  return futuras;
}

export function horaLimitePorDefecto(ahora = new Date()) {
  const minActual = ahora.getHours() * 60 + ahora.getMinutes();
  if (minActual < 19 * 60 + 30) return '21:00';
  const enDosHoras = Math.ceil((minActual + 120) / 30) * 30;
  if (enDosHoras <= 23 * 60 + 30) return desdeMinutos(enDosHoras);
  return '23:59';
}

export function horaElaboracionPorDefecto(ahora = new Date()) {
  return horaActualRedondeada(-60, 30, false, ahora);
}

export function presetsElaboracionHoy(ahora = new Date()) {
  const minActual = ahora.getHours() * 60 + ahora.getMinutes();
  const lista = [
    { etiqueta: 'Recién hecho', hhmm: horaActualRedondeada(0, 30, false, ahora) },
    { etiqueta: 'Hace 1h', hhmm: horaActualRedondeada(-60, 30, false, ahora) },
    { etiqueta: 'Hace 2h', hhmm: horaActualRedondeada(-120, 30, false, ahora) },
  ];
  if (minActual >= 9 * 60) {
    lista.push({ etiqueta: 'Mañana (08:00)', hhmm: '08:00' });
  }
  return lista;
}

export function presetsRecojoHoy(ahora = new Date()) {
  const minActual = ahora.getHours() * 60 + ahora.getMinutes();
  const en2hMin = Math.ceil((minActual + 120) / 30) * 30;
  const en2h = en2hMin <= 23 * 60 + 30 ? desdeMinutos(en2hMin) : '23:59';

  const candidatos = [
    { etiqueta: `En 2h (${en2h})`, hhmm: en2h },
    { etiqueta: '19:00', hhmm: '19:00' },
    { etiqueta: '20:00', hhmm: '20:00' },
    { etiqueta: '21:00', hhmm: '21:00' },
    { etiqueta: '22:00', hhmm: '22:00' },
  ];

  const vistos = new Set();
  return candidatos.filter((c) => {
    const m = aMinutos(c.hhmm);
    if (m <= minActual || vistos.has(c.hhmm)) return false;
    vistos.add(c.hhmm);
    return true;
  });
}
