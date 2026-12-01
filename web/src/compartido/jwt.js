/**
 * Verifica si un JWT ya venció leyendo su claim `exp` (solo lectura en cliente,
 * la validación criptográfica siempre ocurre en el servidor).
 */
export function tokenExpirado(token) {
  if (!token || typeof token !== 'string') return true;
  const partes = token.split('.');
  if (partes.length !== 3) return true;

  try {
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    const payload = JSON.parse(atob(base64 + pad));
    if (typeof payload?.exp !== 'number') return false;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

export const EVENTO_SESION_EXPIRADA = 'jama:sesion-expirada';

export function notificarSesionExpirada(ambito) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENTO_SESION_EXPIRADA, { detail: { ambito } }));
  }
}
