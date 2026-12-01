import { notificarSesionExpirada } from '../compartido/jwt.js';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/api/v1';

async function manejarRespuestaAdmin(respuesta, mensajeDefault, autenticado = true) {
  const cuerpo = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    if (autenticado && respuesta.status === 401) {
      notificarSesionExpirada('admin');
    }
    const error = new Error(cuerpo?.error ?? mensajeDefault);
    error.status = respuesta.status;
    throw error;
  }
  return cuerpo;
}

export async function iniciarSesionAdmin(email, password) {
  const respuesta = await fetch(`${API_URL}/auth/admin/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return manejarRespuestaAdmin(respuesta, 'Credenciales inválidas', false);
}

export async function listarSolicitudesAdmin(token, estado = null) {
  const query = estado ? `?estado=${estado}` : '';
  const respuesta = await fetch(`${API_URL}/admin/negocios${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return manejarRespuestaAdmin(respuesta, 'Error al listar solicitudes');
}

export async function resolverSolicitudAdmin(token, negocioId, { accion, motivo }) {
  const respuesta = await fetch(`${API_URL}/admin/negocios/${negocioId}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ accion, motivo }),
  });
  return manejarRespuestaAdmin(respuesta, 'Error al resolver la solicitud');
}

export async function listarPedidosAdmin(token, estado = null) {
  const query = estado ? `?estado=${estado}` : '';
  const respuesta = await fetch(`${API_URL}/admin/pedidos${query}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return manejarRespuestaAdmin(respuesta, 'Error al listar pedidos');
}

export async function resolverPedidoAdmin(token, codigo, concretado = true) {
  const respuesta = await fetch(`${API_URL}/admin/pedidos/${codigo}`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ concretado }),
  });
  return manejarRespuestaAdmin(respuesta, 'Error al resolver el pedido');
}

export async function publicarOfertaAdmin(token, negocioId, datosOferta) {
  const respuesta = await fetch(`${API_URL}/admin/negocios/${negocioId}/ofertas`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(datosOferta),
  });
  return manejarRespuestaAdmin(respuesta, 'Error al publicar la oferta');
}

export async function subirFotoOfertaAdmin(token, negocioId, archivo) {
  const formData = new FormData();
  formData.append('foto', archivo);

  const respuesta = await fetch(`${API_URL}/admin/negocios/${negocioId}/ofertas/fotos`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });
  return manejarRespuestaAdmin(respuesta, 'Error al subir la foto');
}

export async function liquidarComercioAdmin(token, { negocioId, referencia = null, codigos = null }) {
  const respuesta = await fetch(`${API_URL}/admin/liquidaciones`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ negocioId, referencia, codigos }),
  });
  return manejarRespuestaAdmin(respuesta, 'Error al registrar la liquidación');
}
