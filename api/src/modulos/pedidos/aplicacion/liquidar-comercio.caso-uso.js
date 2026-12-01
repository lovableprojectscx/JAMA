import { ReglaNegocioError } from '../../../compartido/dominio/errores.js';

/**
 * Caso de uso: registrar la liquidación Concierge (transferencia Yape de JAMA
 * hacia un comercio aliado) sobre los pedidos VENDIDOS aún no liquidados.
 *
 * Protege contra doble pago (RN-11) y contra condiciones de carrera usando
 * `SELECT ... FOR UPDATE` dentro de una unidad de trabajo transaccional.
 */
export class LiquidarComercio {
  constructor({ unidadDeTrabajo, reloj, codigos }) {
    this.unidadDeTrabajo = unidadDeTrabajo;
    this.reloj = reloj;
    this.codigos = codigos;
  }

  async ejecutar({ negocioId, adminId = null, referencia = null, codigos = null }) {
    if (!negocioId || typeof negocioId !== 'string') {
      throw new ReglaNegocioError('Debe indicar el identificador del comercio a liquidar');
    }

    const codigosFiltro = Array.isArray(codigos)
      ? codigos.map((c) => String(c).trim().toUpperCase()).filter(Boolean)
      : null;

    return this.unidadDeTrabajo.ejecutar(async (tx) => {
      const pendientes = await this.codigos.listarVendidosPendientesDeLiquidar(
        negocioId,
        codigosFiltro && codigosFiltro.length > 0 ? codigosFiltro : null,
        tx
      );

      if (pendientes.length === 0) {
        throw new ReglaNegocioError('No hay ventas pendientes de liquidar para este comercio');
      }

      const ahora = this.reloj.ahora();
      let montoTotal = 0;

      for (const codigoCanje of pendientes) {
        codigoCanje.marcarLiquidado(ahora, adminId, referencia);
        await this.codigos.guardar(codigoCanje, tx);
        montoTotal += Number(codigoCanje.precio || 0);
      }

      const refFinal = pendientes[0].liquidacionRef ?? null;

      return {
        negocioId,
        cantidadLiquidada: pendientes.length,
        montoTotalLiquidado: Number(montoTotal.toFixed(2)),
        codigosLiquidados: pendientes.map((c) => c.codigo),
        liquidadoEn: ahora.toISOString(),
        liquidacionRef: refFinal,
      };
    });
  }
}
