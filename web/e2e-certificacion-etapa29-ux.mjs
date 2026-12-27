import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:4173';
const EVIDENCIAS_DIR = path.resolve(__dirname, '..', 'docs', '05-trabajo-final', 'evidencias');

fs.mkdirSync(EVIDENCIAS_DIR, { recursive: true });

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`FALLO CERTIFICACION ETAPA 29: ${msg}`);
  }
}

async function run() {
  let browser;
  try {
    browser = await chromium.launch({ headless: true, channel: 'msedge' });
  } catch {
    browser = await chromium.launch({ headless: true });
  }
  const resultados = [];

  try {
    // 1. Mobile 390x844
    const ctxMob = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pageMob = await ctxMob.newPage();
    if (BASE_URL.includes('127.0.0.1') || BASE_URL.includes('localhost')) {
      await pageMob.route('**/api/v1/ofertas*', (route) =>
        route.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
      );
    }
    const erroresConsola = [];
    pageMob.on('pageerror', (e) => erroresConsola.push(e.message));

    const rutasMovil = [
      { path: '/bio', shot: '41-etapa29-bio-movil.png' },
      { path: '/', shot: '42-etapa29-home-movil.png' },
      { path: '/catalogo', shot: '43-etapa29-catalogo-movil.png' },
      { path: '/negocios', shot: '44-etapa29-negocios-movil.png' },
      { path: '/panel', shot: '45-etapa29-panel-login-movil.png' },
      { path: '/terminos', shot: '46-etapa29-terminos-movil.png' },
    ];

    for (const r of rutasMovil) {
      await pageMob.goto(`${BASE_URL}${r.path}`, { waitUntil: 'networkidle' });
      await pageMob.waitForTimeout(300);

      const overflow = await pageMob.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert(overflow <= 1, `${r.path} tiene desborde horizontal en móvil (${overflow}px)`);

      const bodyText = await pageMob.evaluate(() => document.body.innerText);
      assert(!/\b(RC08|RN-01|RN-11)\b/.test(bodyText), `${r.path} expone siglas internas`);
      assert(!/JAMA no cobra ni procesa dinero/i.test(bodyText), `${r.path} mantiene texto obsoleto de cobro`);
      assert(!/50%\s*a\s*70%/i.test(bodyText), `${r.path} mantiene rango contradictorio 50% a 70%`);

      if (r.path === '/catalogo') {
        const chipAlto = await pageMob.evaluate(() => {
          const btn = document.querySelector('.catalogo-orden__btn');
          return btn ? btn.getBoundingClientRect().height : 0;
        });
        assert(chipAlto >= 36, `Chips de /catalogo muy bajos: ${chipAlto}px`);
        const tieneWa = await pageMob.locator('a:has-text("Avísame por WhatsApp")').count();
        assert(tieneWa > 0, 'Falta CTA de WhatsApp en estado vacío de /catalogo');
      }

      if (r.path === '/panel') {
        const tieneLogo = await pageMob.locator('.panel-login__logo').count();
        const tieneToggle = await pageMob.locator('.panel-campo__toggle-clave').count();
        const tieneRec = await pageMob.locator('a:has-text("Olvidaste tu contraseña")').count();
        assert(tieneLogo > 0, 'Falta logo JAMA en /panel');
        assert(tieneToggle > 0, 'Falta botón mostrar/ocultar contraseña en /panel');
        assert(tieneRec > 0, 'Falta enlace de recuperación por WhatsApp en /panel');
        await pageMob.click('.panel-campo__toggle-clave');
        const tipoInput = await pageMob.locator('input[autocomplete="current-password"]').getAttribute('type');
        assert(tipoInput === 'text', 'Toggle de contraseña no cambió el input a text');
      }

      await pageMob.screenshot({ path: path.join(EVIDENCIAS_DIR, r.shot), fullPage: false });
      resultados.push(`PASS móvil 390x844 -> ${r.path} (overflow=${overflow}px)`);
    }

    assert(erroresConsola.length === 0, `Errores de página en móvil: ${erroresConsola.join('; ')}`);
    await ctxMob.close();

    // 2. Desktop 1280x800
    const ctxDesk = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const pageDesk = await ctxDesk.newPage();

    const titulos = new Set();
    for (const r of ['/', '/catalogo', '/negocios', '/panel', '/terminos']) {
      await pageDesk.goto(`${BASE_URL}${r}`, { waitUntil: 'networkidle' });
      const title = await pageDesk.title();
      titulos.add(title);
      if (r === '/') {
        const headerLinkCatalogo = await pageDesk.locator('header a[href="/catalogo"]').count();
        assert(headerLinkCatalogo > 0, 'Falta enlace Catálogo en el Header');
      }
      resultados.push(`PASS desktop 1280x800 -> ${r} (title="${title}")`);
    }
    assert(titulos.size >= 4, `Los títulos por ruta no se diferenciaron (${[...titulos].join(' | ')})`);
    await ctxDesk.close();

    console.log(resultados.join('\n'));
    console.log('CERTIFICACION ETAPA 29: 100% PASS');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
