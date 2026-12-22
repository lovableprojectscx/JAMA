import { OfertaRepository } from '../dominio/oferta-repository.js';
import { Oferta } from '../dominio/oferta.js';

function filaAOferta(fila) {
  if (!fila) return null;
  return new Oferta({
    id: fila.id,
    negocioId: fila.negocio_id,
    titulo: fila.titulo,
    descripcion: fila.descripcion,
    fotoUrl: fila.foto_url,
    precioCarta: Number(fila.precio_carta),
    precioOferta: Number(fila.precio_oferta),
    stock: fila.stock,
    horaElaboracion: fila.hora_elaboracion,
    horaLimite: fila.hora_limite,
    estado: fila.estado,
    creadoEn: fila.creado_en,
    actualizadoEn: fila.actualizado_en,
    tramosPrecio: fila.tramos_precio,
  });
}

export class OfertaRepositoryPg extends OfertaRepository {
  constructor(pool) {
    super();
    this.pool = pool;
  }

  async crear(oferta, tx) {
    const ejecutor = tx ?? this.pool;
    await ejecutor.query(
      `INSERT INTO ofertas
         (id, negocio_id, titulo, descripcion, foto_url, precio_carta, precio_oferta,
          stock, hora_elaboracion, hora_limite, estado, creado_en, actualizado_en, tramos_precio)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        oferta.id,
        oferta.negocioId,
        oferta.titulo,
        oferta.descripcion,
        oferta.fotoUrl,
        oferta.precioCarta,
        oferta.precioOferta,
        oferta.stock,
        oferta.horaElaboracion,
        oferta.horaLimite,
        oferta.estado,
        oferta.creadoEn,
        oferta.actualizadoEn,
        JSON.stringify(oferta.tramosPrecio),
      ]
    );
  }

  /** Bloquea la fila con FOR UPDATE: base de ADR-003 para evitar sobreventa. */
  async obtenerParaActualizar(id, tx) {
    const { rows } = await tx.query('SELECT * FROM ofertas WHERE id = $1 FOR UPDATE', [id]);
    return filaAOferta(rows[0]);
  }

  async obtenerPorId(id, tx) {
    const { rows } = await (tx ?? this.pool).query('SELECT * FROM ofertas WHERE id = $1', [id]);
    return filaAOferta(rows[0]);
  }

  async guardar(oferta, tx) {
    const ejecutor = tx ?? this.pool;
    await ejecutor.query(
      `UPDATE ofertas
         SET stock = $1, estado = $2, actualizado_en = $3
       WHERE id = $4`,
      [oferta.stock, oferta.estado, oferta.actualizadoEn, oferta.id]
    );
  }

  async actualizar(oferta, tx) {
    const ejecutor = tx ?? this.pool;
    await ejecutor.query(
      `UPDATE ofertas
         SET titulo = $1,
             descripcion = $2,
             foto_url = $3,
             precio_carta = $4,
             precio_oferta = $5,
             stock = $6,
             hora_limite = $7,
             estado = $8,
             actualizado_en = $9,
             tramos_precio = $10
       WHERE id = $11`,
      [
        oferta.titulo,
        oferta.descripcion,
        oferta.fotoUrl,
        oferta.precioCarta,
        oferta.precioOferta,
        oferta.stock,
        oferta.horaLimite,
        oferta.estado,
        oferta.actualizadoEn,
        JSON.stringify(oferta.tramosPrecio),
        oferta.id,
      ]
    );
  }

  /** `negocioIds`: solo los negocios ACTIVO (RN-13), que Ofertas obtiene de la API de Negocios. */
  async listarVigentes(ahora, negocioIds) {
    const { rows } = await this.pool.query(
      `SELECT * FROM ofertas
        WHERE estado = 'ACTIVA' AND stock > 0 AND hora_limite > $1
          AND negocio_id = ANY($2::uuid[])
        ORDER BY hora_limite ASC`,
      [ahora, negocioIds]
    );
    return rows.map(filaAOferta);
  }

  async listarPorNegocio(negocioId) {
    const { rows } = await this.pool.query(
      `SELECT * FROM ofertas WHERE negocio_id = $1 ORDER BY hora_elaboracion DESC`,
      [negocioId]
    );
    return rows.map(filaAOferta);
  }

  /** RN-10: para que el panel del negocio nunca pueda leer ni tocar la oferta de otro. */
  async obtenerPorIdYNegocio(id, negocioId) {
    const { rows } = await this.pool.query(`SELECT * FROM ofertas WHERE id = $1 AND negocio_id = $2`, [
      id,
      negocioId,
    ]);
    return filaAOferta(rows[0]);
  }
}
