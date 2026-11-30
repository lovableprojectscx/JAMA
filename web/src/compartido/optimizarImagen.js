/**
 * Pre-compresor de imágenes en el navegador a WebP (ADR-008 / AC01).
 *
 * Reduce fotos de cámara móvil (3–5 MB JPG/PNG) a ~60–150 KB WebP antes de
 * subirlas por red móvil 4G, evitando el límite de payload serverless (4.5 MB)
 * y acelerando la carga en la vitrina pública.
 *
 * Si el navegador no soporta codificación WebP o falla el Canvas, devuelve el
 * archivo original sin interrumpir el flujo (el backend aplica sharp igualmente).
 */
export async function optimizarImagenAWebp(archivo, { anchoMaximo = 800, calidad = 0.82 } = {}) {
  if (!archivo || !archivo.type?.startsWith('image/')) {
    return archivo;
  }

  try {
    const bitmap = await createImageBitmap(archivo);
    try {
      const escala = bitmap.width > anchoMaximo ? anchoMaximo / bitmap.width : 1;
      const ancho = Math.max(1, Math.round(bitmap.width * escala));
      const alto = Math.max(1, Math.round(bitmap.height * escala));

      const canvas = document.createElement('canvas');
      canvas.width = ancho;
      canvas.height = alto;
      const ctx = canvas.getContext('2d');
      if (!ctx) return archivo;

      ctx.drawImage(bitmap, 0, 0, ancho, alto);

      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', calidad));
      if (!blob || blob.type !== 'image/webp') {
        return archivo;
      }

      // Si ya era un WebP más pequeño que el recodificado, conservar el original
      if (archivo.type === 'image/webp' && blob.size >= archivo.size) {
        return archivo;
      }

      const nombreBase = archivo.name.replace(/\.[^.]+$/, '') || 'imagen';
      return new File([blob], `${nombreBase}.webp`, {
        type: 'image/webp',
        lastModified: Date.now(),
      });
    } finally {
      bitmap.close();
    }
  } catch {
    return archivo;
  }
}
