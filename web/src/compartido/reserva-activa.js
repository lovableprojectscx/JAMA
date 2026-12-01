export const CLAVE_RESERVA_ACTIVA = 'jama_reserva_activa_v1';

function obtenerStoragePorDefecto() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function calcularTiempoRestante(expiraEn, ahora = new Date()) {
  const finMs = new Date(expiraEn).getTime();
  const ahoraMs = ahora instanceof Date ? ahora.getTime() : new Date(ahora).getTime();

  if (Number.isNaN(finMs) || Number.isNaN(ahoraMs)) {
    return { vencido: true, totalSegundos: 0, minutos: 0, segundos: 0, texto: '00:00' };
  }

  const diffMs = finMs - ahoraMs;
  if (diffMs <= 0) {
    return { vencido: true, totalSegundos: 0, minutos: 0, segundos: 0, texto: '00:00' };
  }

  const totalSegundos = Math.ceil(diffMs / 1000);
  const minutos = Math.floor(totalSegundos / 60);
  const segundos = totalSegundos % 60;
  const texto = `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`;
  return { vencido: false, totalSegundos, minutos, segundos, texto };
}

export function guardarReservaActiva(reserva, storage = obtenerStoragePorDefecto()) {
  if (!storage || !reserva?.codigo) return false;
  try {
    storage.setItem(CLAVE_RESERVA_ACTIVA, JSON.stringify(reserva));
    return true;
  } catch {
    return false;
  }
}

export function limpiarReservaActiva(storage = obtenerStoragePorDefecto()) {
  if (!storage) return;
  try {
    storage.removeItem(CLAVE_RESERVA_ACTIVA);
  } catch {
    // Ignorar errores en contextos restringidos (Safari privado / WebViews)
  }
}

export function leerReservaActiva(ahora = new Date(), storage = obtenerStoragePorDefecto()) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(CLAVE_RESERVA_ACTIVA);
    if (!raw) return null;
    const reserva = JSON.parse(raw);
    if (!reserva?.codigo || !reserva?.expiraEn) {
      limpiarReservaActiva(storage);
      return null;
    }
    const { vencido } = calcularTiempoRestante(reserva.expiraEn, ahora);
    if (vencido) {
      limpiarReservaActiva(storage);
      return null;
    }
    return reserva;
  } catch {
    limpiarReservaActiva(storage);
    return null;
  }
}
