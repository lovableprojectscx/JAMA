export class ListarSolicitudes {
  constructor({ negocios }) {
    this.negocios = negocios;
  }

  async ejecutar({ estado = null } = {}) {
    const filtroEstado = !estado || estado === 'TODOS' ? null : estado;
    const lista = await this.negocios.listarPorEstado(filtroEstado);
    return lista.map((n) => ({
      id: n.id,
      nombre: n.nombre,
      slug: n.slug,
      responsable: n.responsable,
      tipo: n.tipo,
      tipoDetalle: n.tipoDetalle,
      whatsapp: n.whatsapp,
      yape: n.yape,
      direccion: n.direccion,
      email: n.email,
      estado: n.estado,
      creadoEn: n.creadoEn,
      revisadoEn: n.revisadoEn,
      revisadoPor: n.revisadoPor,
      motivoEstado: n.motivoEstado,
    }));
  }
}
