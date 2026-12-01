export class CodigoCanjeRepository {
  // eslint-disable-next-line no-unused-vars
  async guardar(codigoCanje, tx) {
    throw new Error('CodigoCanjeRepository.guardar() no implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async buscarPorCodigo(codigo, tx) {
    throw new Error('CodigoCanjeRepository.buscarPorCodigo() no implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async existeCodigoActivo(codigo, tx) {
    throw new Error('CodigoCanjeRepository.existeCodigoActivo() no implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async listarReservadosVencidos(ahora, tx) {
    throw new Error('CodigoCanjeRepository.listarReservadosVencidos() no implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async listarPorNegocioYEstado(negocioId, estado) {
    throw new Error('CodigoCanjeRepository.listarPorNegocioYEstado() no implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async obtenerMetricas(negocioId, { desde, hasta }) {
    throw new Error('CodigoCanjeRepository.obtenerMetricas() no implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async listarVendidosPendientesDeLiquidar(negocioId, codigos, tx) {
    throw new Error('CodigoCanjeRepository.listarVendidosPendientesDeLiquidar() no implementado');
  }
}

/** Lo que Pedidos necesita de Ofertas, sin conocer su dominio. */
export class ReservaDeStock {
  // eslint-disable-next-line no-unused-vars
  async verificarDisponibilidad(ofertaId, tx, ahora) {
    throw new Error('ReservaDeStock.verificarDisponibilidad() no implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async reservar(ofertaId, tx, ahora) {
    throw new Error('ReservaDeStock.reservar() no implementado');
  }

  // eslint-disable-next-line no-unused-vars
  async liberar(ofertaId, tx, ahora) {
    throw new Error('ReservaDeStock.liberar() no implementado');
  }
}

/** Lo que Pedidos necesita de Ofertas para mostrar el título en "pedidos por confirmar". */
export class ResumenDeOfertas {
  // eslint-disable-next-line no-unused-vars
  async obtenerResumen(ofertaId) {
    throw new Error('ResumenDeOfertas.obtenerResumen() no implementado');
  }
}

/** Lo que Pedidos necesita de Negocios. */
export class ContactoNegocio {
  // eslint-disable-next-line no-unused-vars
  async obtenerContacto(negocioId, tx) {
    throw new Error('ContactoNegocio.obtenerContacto() no implementado');
  }
}

export class EnlaceMensajeria {
  // eslint-disable-next-line no-unused-vars
  generarEnlace(telefono, mensaje) {
    throw new Error('EnlaceMensajeria.generarEnlace() no implementado');
  }
}

export class GeneradorCodigo {
  nuevo() {
    throw new Error('GeneradorCodigo.nuevo() no implementado');
  }
}
