import sharp from 'sharp';
import { AlmacenImagenes } from '../dominio/almacen-imagenes.js';

/**
 * Patrón Decorator sobre el puerto AlmacenImagenes (ADR-002 / ADR-008 / AC01).
 *
 * Convierte cualquier imagen entrante (JPG, PNG o WEBP) a WebP optimizado,
 * corrige la orientación EXIF de cámara móvil, elimina metadatos EXIF y
 * redimensiona sin ampliar imágenes pequeñas (`withoutEnlargement: true`).
 */
export class AlmacenImagenesWebp extends AlmacenImagenes {
  constructor(almacenInterno, { anchoMaximo = 800, calidad = 82 } = {}) {
    super();
    this.almacenInterno = almacenInterno;
    this.anchoMaximo = anchoMaximo;
    this.calidad = calidad;
  }

  async subir({ buffer, anchoMaximo, calidad }) {
    const limiteAncho = anchoMaximo ?? this.anchoMaximo;
    const calidadWebp = calidad ?? this.calidad;

    const bufferWebp = await sharp(buffer)
      .rotate()
      .resize({ width: limiteAncho, withoutEnlargement: true })
      .webp({ quality: calidadWebp })
      .toBuffer();

    return this.almacenInterno.subir({
      buffer: bufferWebp,
      contentType: 'image/webp',
      extension: 'webp',
    });
  }
}
