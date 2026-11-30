import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { AlmacenImagenesWebp } from '../../src/modulos/ofertas/infraestructura/almacen-imagenes-webp.decorator.js';

describe('AlmacenImagenesWebp (Decorator ADR-008 / AC01)', () => {
  test('convierte una imagen PNG grande (1600x1200) a WebP redimensionada a máx. 800px', async () => {
    const pngGrande = await sharp({
      create: {
        width: 1600,
        height: 1200,
        channels: 3,
        background: { r: 212, g: 220, b: 49 },
      },
    })
      .png()
      .toBuffer();

    let recibido = null;
    const almacenFake = {
      async subir(payload) {
        recibido = payload;
        return { url: 'https://cdn.jama.pe/fotos-ofertas/test.webp' };
      },
    };

    const optimizador = new AlmacenImagenesWebp(almacenFake, { anchoMaximo: 800, calidad: 82 });
    const resultado = await optimizador.subir({
      buffer: pngGrande,
      contentType: 'image/png',
      extension: 'png',
    });

    assert.equal(resultado.url, 'https://cdn.jama.pe/fotos-ofertas/test.webp');
    assert.equal(recibido.contentType, 'image/webp');
    assert.equal(recibido.extension, 'webp');

    const meta = await sharp(recibido.buffer).metadata();
    assert.equal(meta.format, 'webp');
    assert.equal(meta.width, 800);
    assert.equal(meta.height, 600);
    assert.ok(recibido.buffer.length < pngGrande.length, 'El buffer WebP debe pesar menos que el PNG original');
  });

  test('no agranda imágenes que ya son menores al ancho máximo (withoutEnlargement)', async () => {
    const jpgPequeno = await sharp({
      create: {
        width: 320,
        height: 240,
        channels: 3,
        background: { r: 30, g: 43, b: 77 },
      },
    })
      .jpeg()
      .toBuffer();

    let recibido = null;
    const almacenFake = {
      async subir(payload) {
        recibido = payload;
        return { url: 'https://cdn.jama.pe/fotos-ofertas/small.webp' };
      },
    };

    const optimizador = new AlmacenImagenesWebp(almacenFake, { anchoMaximo: 800, calidad: 82 });
    await optimizador.subir({
      buffer: jpgPequeno,
      contentType: 'image/jpeg',
      extension: 'jpg',
    });

    const meta = await sharp(recibido.buffer).metadata();
    assert.equal(meta.format, 'webp');
    assert.equal(meta.width, 320);
    assert.equal(meta.height, 240);
  });
});
