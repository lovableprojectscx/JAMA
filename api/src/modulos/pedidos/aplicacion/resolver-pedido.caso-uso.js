import { NoEncontradoError, ReglaNegocioError } from '../../../compartido/dominio/errores.js';

export class ResolverPedido {
  constructor({ unidadDeTrabajo, reloj, codigos, reservaDeStock }) {
    this.unidadDeTrabajo = unidadDeTrabajo;
    this.reloj = reloj;
    this.codigos = codigos;
    this.reservaDeStock = reservaDeStock;
  }

  async ejecutar({ codigo, negocioId, concretado, esAdmin = false }) {
    if (!esAdmin) {
      throw new ReglaNegocioError(
        'En el MVP Concierge solo JAMA valida pagos y confirma canjes.'
      );
    }

    return this.unidadDeTrabajo.ejecutar(async (tx) => {
      const ahora = this.reloj.ahora();
      const codigoCanje = await this.codigos.buscarPorCodigo(codigo, tx);

      if (!codigoCanje || (!esAdmin && !codigoCanje.perteneceA(negocioId))) {
        throw new NoEncontradoError('Código no encontrado');
      }

      // Si ya venció (aunque ExpirarReservas todavía no haya corrido), no se puede confirmar ni cancelar.
      if (codigoCanje.estaVencido(ahora)) {
        throw new ReglaNegocioError('El código ya venció');
      }

      if (concretado) {
        // RF05 / ADR-013: al confirmar el pago Yape en /admin se descuenta 1 unidad atómicamente (SELECT FOR UPDATE).
        await this.reservaDeStock.reservar(codigoCanje.ofertaId, tx, ahora);
        codigoCanje.marcarVendido(ahora, 'ADMIN');
      } else {
        // El stock nunca fue descontado al pedir, así que cancelar no modifica el stock.
        codigoCanje.marcarNoConcretado(ahora, 'ADMIN');
      }

      await this.codigos.guardar(codigoCanje, tx);
      return codigoCanje;
    });
  }
}
