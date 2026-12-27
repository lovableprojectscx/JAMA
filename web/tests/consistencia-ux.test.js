import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(__dirname, '..', 'src');

function leer(rel) {
  return fs.readFileSync(path.join(SRC_DIR, rel), 'utf8');
}

describe('Etapa 29 · Consistencia UX, ADR-013 y cero siglas internas', () => {
  it('no expone siglas internas de ingeniería en pantallas públicas', () => {
    const pantallas = [
      'negocios/NegociosLanding.jsx',
      'negocios/RegistroNegocio.jsx',
      'terminos/TerminosCondiciones.jsx',
      'components/Hero.jsx',
      'components/ComoFunciona.jsx',
      'components/Faq.jsx',
      'App.jsx',
    ];
    for (const archivo of pantallas) {
      const texto = leer(archivo);
      assert.doesNotMatch(texto, /\bRC08\b/, `${archivo} no debe exponer RC08`);
      assert.doesNotMatch(texto, /\bRN-01\b/, `${archivo} no debe exponer RN-01`);
      assert.doesNotMatch(texto, /\bRN-11\b/, `${archivo} no debe exponer RN-11`);
    }
  });

  it('mantiene coherencia de cobro Concierge Yape (ADR-013) en /, /negocios y /terminos', () => {
    const negocios = leer('negocios/NegociosLanding.jsx');
    const terminos = leer('terminos/TerminosCondiciones.jsx');
    assert.doesNotMatch(negocios, /JAMA no cobra ni procesa dinero/i);
    assert.doesNotMatch(terminos, /pagas directo al recoger con Yape o efectivo/i);
    assert.match(negocios, /Yape/i);
    assert.match(terminos, /Yape/i);
  });

  it('unifica el rango oficial de descuentos (30% a 50%) sin promesas contradictorias', () => {
    const hero = leer('components/Hero.jsx');
    const como = leer('components/ComoFunciona.jsx');
    assert.doesNotMatch(hero, /50%\s*a\s*70%/i);
    assert.match(hero, /30%\s*a\s*50%/i);
    assert.match(como, /30%\s*a\s*50%/i);
  });

  it('incluye soporte WhatsApp, toggle de contraseña y recuperación en /panel', () => {
    const login = leer('panel/pantallas/LoginPantalla.jsx');
    assert.match(login, /mostrarPassword/);
    assert.match(login, /whatsappRecuperarClave/);
    assert.match(login, /whatsappNegocios/);
    assert.match(login, /logoJama/);
  });

  it('incluye botón de WhatsApp en el estado vacío de /catalogo y enlace Catálogo en Header', () => {
    const app = leer('App.jsx');
    const header = leer('components/Header.jsx');
    assert.match(app, /Avísame por WhatsApp cuando publiquen/);
    assert.match(header, /href="\/catalogo"/);
  });
});
