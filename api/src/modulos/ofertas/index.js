import {
  NoEncontradoError,
  NegocioNoHabilitadoError,
  OfertaAgotadaError,
  OfertaNoVigenteError,
} from '../../compartido/dominio/errores.js';
import { OfertaRepositoryPg } from './infraestructura/oferta-repository-pg.js';
import { EstadoDeNegociosConNegocios } from './infraestructura/estado-de-negocios.adapter.js';
import { PublicarOferta } from './aplicacion/publicar-oferta.caso-uso.js';
import { ListarOfertasVigentes } from './aplicacion/listar-ofertas-vigentes.caso-uso.js';
import { ObtenerOferta } from './aplicacion/obtener-oferta.caso-uso.js';
import { ListarMisOfertasDeHoy } from './aplicacion/listar-mis-ofertas-de-hoy.caso-uso.js';
import { CambiarEstadoDeOferta } from './aplicacion/cambiar-estado-oferta.caso-uso.js';
import { EditarOferta } from './aplicacion/editar-oferta.caso-uso.js';
import { SubirFotoOferta } from './aplicacion/subir-foto-oferta.caso-uso.js';
import { OfertasController } from './presentacion/ofertas.controller.js';
import { crearRutasOfertasPublicas, crearRutasOfertasNegocio } from './presentacion/ofertas.routes.js';

/**
 * API pública del módulo Ofertas. Pedidos (y cualquier otro módulo) solo
 * puede llegar a las ofertas a través de `reservarUnidad` / `liberarUnidad`,
 * nunca leyendo la tabla `ofertas` directamente (ADR-001).
 */
export function crearApiOfertas({ pool, reloj, requireAuth, almacenImagenes, apiNegocios }) {
  const ofertaRepository = new OfertaRepositoryPg(pool);
  const negocios = new EstadoDeNegociosConNegocios(apiNegocios);

  const publicarOferta = new PublicarOferta({ ofertas: ofertaRepository, negocios, reloj });
  const listarOfertasVigentes = new ListarOfertasVigentes({ ofertas: ofertaRepository, negocios, reloj });
  const obtenerOferta = new ObtenerOferta({ ofertas: ofertaRepository, negocios });
  const listarMisOfertasDeHoy = new ListarMisOfertasDeHoy({ ofertas: ofertaRepository, reloj });
  const cambiarEstadoDeOferta = new CambiarEstadoDeOferta({ ofertas: ofertaRepository, reloj });
  const editarOferta = new EditarOferta({ ofertas: ofertaRepository, negocios, reloj });
  const subirFotoOferta = new SubirFotoOferta({ almacenImagenes });

  const controller = new OfertasController({
    publicarOferta,
    listarOfertasVigentes,
    obtenerOferta,
    listarMisOfertasDeHoy,
    cambiarEstadoDeOferta,
    editarOferta,
    subirFotoOferta,
    reloj,
  });

  return {
    routerPublico: crearRutasOfertasPublicas(controller),
    routerNegocio: crearRutasOfertasNegocio(controller, requireAuth),

    /** Usado por Pedidos al generar código Concierge: valida vigencia y stock sin descontar todavía (RF04). */
    async verificarDisponibilidad(ofertaId, tx, ahora) {
      const oferta = await ofertaRepository.obtenerPorId(ofertaId, tx);
      if (!oferta) {
        throw new NoEncontradoError('Oferta no encontrada');
      }
      try {
        await negocios.exigirActivo(oferta.negocioId, tx);
      } catch (error) {
        if (error instanceof NegocioNoHabilitadoError) {
          throw new OfertaNoVigenteError('Esta oferta ya no está disponible');
        }
        throw error;
      }
      if (oferta.stock <= 0 || oferta.estado === 'AGOTADA') {
        throw new OfertaAgotadaError('Esta oferta ya se agotó');
      }
      if (!oferta.estaVigente(ahora)) {
        throw new OfertaNoVigenteError('Esta oferta ya no está vigente');
      }
      const precioVigente = oferta.precioVigente(ahora);
      return { negocioId: oferta.negocioId, titulo: oferta.titulo, precioVigente };
    },

    /** Usado por Pedidos dentro de la misma transacción (tx) al confirmar el pago (RF05 / ADR-013). */
    async reservarUnidad(ofertaId, tx, ahora) {
      const oferta = await ofertaRepository.obtenerParaActualizar(ofertaId, tx);
      if (!oferta) {
        throw new NoEncontradoError('Oferta no encontrada');
      }
      // RN-13: no se reserva sobre la oferta de un negocio que dejó de estar ACTIVO.
      try {
        await negocios.exigirActivo(oferta.negocioId, tx);
      } catch (error) {
        if (error instanceof NegocioNoHabilitadoError) {
          throw new OfertaNoVigenteError('Esta oferta ya no está disponible');
        }
        throw error;
      }
      const precioVigente = oferta.precioVigente(ahora);
      oferta.reservarUnidad(ahora);
      await ofertaRepository.guardar(oferta, tx);
      return { negocioId: oferta.negocioId, titulo: oferta.titulo, precioVigente };
    },

    /** Usado por Pedidos para devolver stock (NO_CONCRETADO / EXPIRADO). */
    async liberarUnidad(ofertaId, tx, ahora) {
      const oferta = await ofertaRepository.obtenerParaActualizar(ofertaId, tx);
      oferta.liberarUnidad(ahora);
      await ofertaRepository.guardar(oferta, tx);
    },

    /** Usado por Pedidos para mostrar el título de la oferta en "pedidos por confirmar". */
    async obtenerResumen(ofertaId) {
      const oferta = await ofertaRepository.obtenerPorId(ofertaId);
      if (!oferta) {
        throw new NoEncontradoError('Oferta no encontrada');
      }
      return { id: oferta.id, titulo: oferta.titulo };
    },

    /** Usado por Negocios para exponer las ofertas activas en el perfil público /t/:slug. */
    async listarVigentesPorNegocio(negocioId, ahora) {
      return ofertaRepository.listarVigentes(ahora ?? reloj.ahora(), [negocioId]);
    },

    /** Usado por el Admin Concierge para publicar ofertas a nombre de un negocio. */
    async publicarParaNegocio(datos) {
      return publicarOferta.ejecutar(datos);
    },

    /** Usado por el Admin Concierge para subir fotos de ofertas. */
    async subirFoto({ buffer, mimetype, mimeType }) {
      return subirFotoOferta.ejecutar({ buffer, mimeType: mimeType ?? mimetype });
    },
  };
}
