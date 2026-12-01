import { Router } from 'express';

/** Se monta en /api/v1/ofertas → POST /ofertas/:id/pedidos (cliente anónimo). */
export function crearRutasPedidosPublicas(controller, limitarPedidos) {
  const router = Router();
  router.post('/:id/pedidos', limitarPedidos, (req, res, next) => controller.pedir(req, res, next));
  return router;
}

/** Se monta en /api/v1/pedidos → PATCH /pedidos/:codigo (negocio autenticado). */
export function crearRutasPedidosNegocio(controller, requireAuth) {
  const router = Router();
  router.patch('/:codigo', requireAuth, (req, res, next) => controller.resolver(req, res, next));
  return router;
}

/** Se monta en /api/v1/negocios/me/pedidos → GET (negocio autenticado). */
export function crearRutasPedidosMeNegocio(controller, requireAuth) {
  const router = Router();
  router.get('/', requireAuth, (req, res, next) => controller.listarPorConfirmar(req, res, next));
  return router;
}

/** Se monta en /api/v1/negocios/me/metricas → GET (negocio autenticado). */
export function crearRutasMetricasMeNegocio(controller, requireAuth) {
  const router = Router();
  router.get('/', requireAuth, (req, res, next) => controller.obtenerMetricas(req, res, next));
  return router;
}

/** Se monta en /api/v1/admin/pedidos → GET, PATCH /:codigo (admin autenticado). */
export function crearRutasAdminPedidos(controller, requireAuth, requireRolAdmin) {
  const router = Router();
  router.use(requireAuth);
  router.use(requireRolAdmin);

  router.get('/', (req, res, next) => controller.listarAdmin(req, res, next));
  router.patch('/:codigo', (req, res, next) => controller.resolverAdmin(req, res, next));
  return router;
}

/** Se monta en /api/v1/admin/liquidaciones → POST / (admin autenticado). */
export function crearRutasAdminLiquidaciones(controller, requireAuth, requireRolAdmin) {
  const router = Router();
  router.use(requireAuth);
  router.use(requireRolAdmin);

  router.post('/', (req, res, next) => controller.liquidarAdmin(req, res, next));
  return router;
}
