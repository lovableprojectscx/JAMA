import { tokenExpirado } from '../compartido/jwt.js';

const CLAVE = 'jama_panel_sesion';

export function leerSesionGuardada() {
  try {
    const cruda = localStorage.getItem(CLAVE);
    if (!cruda) return null;
    const sesion = JSON.parse(cruda);
    if (!sesion?.token || tokenExpirado(sesion.token)) {
      borrarSesion();
      return null;
    }
    return sesion;
  } catch {
    borrarSesion();
    return null;
  }
}

export function guardarSesion(sesion) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(sesion));
  } catch {
    // Si el navegador bloquea localStorage, la sesión solo dura lo que dure la pestaña.
  }
}

export function borrarSesion() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // nada que limpiar
  }
}
