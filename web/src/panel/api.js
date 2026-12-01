import { notificarSesionExpirada } from '../compartido/jwt.js';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

async function solicitar(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const respuesta = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const cuerpo = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    if (token && respuesta.status === 401) {
      notificarSesionExpirada('panel');
    }
    const error = new Error(cuerpo?.error ?? 'Ocurrió un error inesperado');
    error.status = respuesta.status;
    error.codigo = cuerpo?.codigo ?? null;
    error.motivo = cuerpo?.motivo ?? null;
    throw error;
  }

  return cuerpo;
}

export function iniciarSesion(email, password) {
  return solicitar('/auth/login', { method: 'POST', body: { email, password } });
}

export function obtenerMisOfertasDeHoy(token) {
  return solicitar('/negocios/me/ofertas?dia=hoy', { token });
}

export function cambiarEstadoOferta(token, id, estado) {
  return solicitar(`/negocios/me/ofertas/${id}`, { method: 'PATCH', token, body: { estado } });
}

export function editarOferta(token, id, datos) {
  return solicitar(`/negocios/me/ofertas/${id}`, { method: 'PATCH', token, body: datos });
}

export function obtenerTodasMisOfertas(token) {
  return solicitar('/negocios/me/ofertas?dia=todas', { token });
}

export function publicarOferta(token, datos) {
  return solicitar('/negocios/me/ofertas', { method: 'POST', token, body: datos });
}

/** Multipart, no pasa por `solicitar`: el navegador pone el Content-Type con el boundary. */
export async function subirFoto(token, archivo) {
  const formData = new FormData();
  formData.append('foto', archivo);

  const respuesta = await fetch(`${API_URL}/negocios/me/ofertas/fotos`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    if (respuesta.status === 401) notificarSesionExpirada('panel');
    const error = new Error(cuerpo?.error ?? 'No se pudo subir la foto');
    error.status = respuesta.status;
    throw error;
  }
  return cuerpo;
}

export function obtenerPedidosPorConfirmar(token) {
  return solicitar('/negocios/me/pedidos?estado=RESERVADO', { token });
}

export function resolverPedido(token, codigo, concretado) {
  return solicitar(`/pedidos/${codigo}`, { method: 'PATCH', token, body: { concretado } });
}

export function obtenerMiPerfil(token) {
  return solicitar('/negocios/me/perfil', { token });
}

export function actualizarMiPerfil(token, datos) {
  return solicitar('/negocios/me/perfil', { method: 'PATCH', token, body: datos });
}

export async function subirFotoPortada(token, archivo) {
  const formData = new FormData();
  formData.append('portada', archivo);

  const respuesta = await fetch(`${API_URL}/negocios/me/fotos/portada`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    if (respuesta.status === 401) notificarSesionExpirada('panel');
    const error = new Error(cuerpo?.error ?? 'No se pudo subir la foto de portada');
    error.status = respuesta.status;
    throw error;
  }
  return cuerpo;
}

export async function subirFotoLogo(token, archivo) {
  const formData = new FormData();
  formData.append('logo', archivo);

  const respuesta = await fetch(`${API_URL}/negocios/me/fotos/logo`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const cuerpo = await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    if (respuesta.status === 401) notificarSesionExpirada('panel');
    const error = new Error(cuerpo?.error ?? 'No se pudo subir el logotipo');
    error.status = respuesta.status;
    throw error;
  }
  return cuerpo;
}

export function obtenerMetricas(token, periodo = 'mes') {
  return solicitar(`/negocios/me/metricas?periodo=${periodo}`, { token });
}

