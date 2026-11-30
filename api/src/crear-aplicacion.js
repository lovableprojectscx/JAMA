import 'dotenv/config';
import { obtenerPool } from './compartido/infraestructura/db.js';
import { UnidadDeTrabajoPg } from './compartido/infraestructura/unidad-de-trabajo-pg.js';
import { RelojSistema } from './compartido/infraestructura/relojes.js';
import { crearApiNegocios } from './modulos/negocios/index.js';
import { crearApiAcceso } from './modulos/acceso/index.js';
import { crearApiOfertas } from './modulos/ofertas/index.js';
import { SupabaseStorageAdapter } from './modulos/ofertas/infraestructura/supabase-storage-adapter.js';
import { AlmacenImagenesWebp } from './modulos/ofertas/infraestructura/almacen-imagenes-webp.decorator.js';
import { crearModuloPedidos } from './modulos/pedidos/pedidos.module.js';
import { crearRequireAuth, crearRequireRol, componerMiddlewares } from './api/middlewares/auth.middleware.js';
import { limitarPedidos, crearLimitarSolicitudes } from './api/middlewares/rate-limit.middleware.js';
import { crearApp } from './api/app.js';

/**
 * Raíz de composición, compartida por el arranque tradicional (`server.js`,
 * con `app.listen`) y por el entrypoint de Vercel (`entrada-vercel.js`, que
 * solo exporta la app). Construir todo una sola vez por proceso también es
 * lo correcto en serverless: el contenedor reutiliza el pool de Postgres
 * entre invocaciones mientras siga caliente.
 */
export function crearAplicacion() {
  const pool = obtenerPool();
  const reloj = new RelojSistema();
  const unidadDeTrabajo = new UnidadDeTrabajoPg(pool);

  const supabaseStorage = new SupabaseStorageAdapter({
    url: process.env.SUPABASE_URL,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    bucket: process.env.SUPABASE_STORAGE_BUCKET,
  });
  const almacenImagenesOfertas = new AlmacenImagenesWebp(supabaseStorage, { anchoMaximo: 800, calidad: 82 });
  const almacenImagenesNegocios = new AlmacenImagenesWebp(supabaseStorage, { anchoMaximo: 1200, calidad: 82 });

  const apiNegocios = crearApiNegocios({
    pool,
    reloj,
    limitarSolicitudes: crearLimitarSolicitudes(),
    almacenImagenes: almacenImagenesNegocios,
  });
  const apiAcceso = crearApiAcceso({
    pool,
    apiNegocios,
    jwtSecret: process.env.JWT_SECRET,
    duracionToken: process.env.JWT_DURACION ?? '12h',
  });
  const requireAuth = crearRequireAuth(apiAcceso);
  const requireRolNegocio = crearRequireRol('NEGOCIO');
  const requireRolAdmin = crearRequireRol('ADMIN');

  const requireNegocio = componerMiddlewares(requireAuth, requireRolNegocio);
  const routerAdminNegocios = apiNegocios.crearRouterAdmin(requireAuth, requireRolAdmin);
  const routerMeNegocios = apiNegocios.crearRouterMe(requireNegocio);

  const apiOfertas = crearApiOfertas({
    pool,
    reloj,
    requireAuth: requireNegocio,
    almacenImagenes: almacenImagenesOfertas,
    apiNegocios,
  });
  apiNegocios.conectarOfertasApi(apiOfertas);

  const pedidosModule = crearModuloPedidos({
    pool,
    reloj,
    unidadDeTrabajo,
    apiOfertas,
    apiNegocios,
    requireAuth,
    requireNegocio,
    requireRolAdmin,
    limitarPedidos,
  });

  const app = crearApp({
    apiAcceso,
    apiNegocios,
    routerAdminNegocios,
    routerMeNegocios,
    apiOfertas,
    pedidosModule,
    expirarReservas: pedidosModule.expirarReservas,
  });

  return { app, expirarReservas: pedidosModule.expirarReservas };
}
