import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE_URL = (process.env.JAMA_BASE_URL || 'http://localhost:5173').replace(/\/$/, '');
const NEGOCIO_EMAIL = process.env.JAMA_NEGOCIO_EMAIL || 'sancristobal.test@jama.pe';
const NEGOCIO_PASSWORD = process.env.JAMA_NEGOCIO_PASSWORD || 'demo1234';
const CAPTURAS_DIR = path.resolve(process.env.CAPTURAS_DIR || '../capturas');

if (!fs.existsSync(CAPTURAS_DIR)) {
  fs.mkdirSync(CAPTURAS_DIR, { recursive: true });
}

async function certificarPanelOfertas() {
  console.log('================================================================');
  console.log('CERTIFICACIÓN E2E PLAYWRIGHT · PANEL PUBLICAR Y EDITAR OFERTAS');
  console.log(`URL objetivo: ${BASE_URL}/panel`);
  console.log('================================================================\n');

  const browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext({
    viewport: { width: 420, height: 880 },
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  const erroresConsola = [];
  const erroresRed5xx = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') erroresConsola.push(msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 500) erroresRed5xx.push(`${res.status()} ${res.url()}`);
  });

  const resultados = [];

  try {
    // 1. Login de comercio en /panel
    await page.goto(`${BASE_URL}/panel`, { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', NEGOCIO_EMAIL);
    await page.fill('input[type="password"]', NEGOCIO_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForSelector('.panel-cabecera__negocio', { timeout: 15000 });

    // 2. Ir a pestaña Publicar y verificar simplificación UX (AC05, RF08, RN-03, RN-11)
    await page.click('.panel-nav__boton:has-text("Publicar")');
    await page.waitForSelector('.panel-formulario', { timeout: 10000 });

    const inputsDatetimeLocal = await page.locator('input[type="datetime-local"]').count();
    const inputsTime = await page.locator('input[type="time"]').count();
    const chipsVisibles = await page.locator('.panel-chip-opcion').count();
    const toggleTramosVisible = await page.locator('.panel-tramos-toggle').isVisible();
    const fieldsetInicial = await page.locator('.panel-tramos').count();

    resultados.push({
      requisito: 'AC05 / RF08 (Sin datetime-local ni rueda time)',
      aprobado: inputsDatetimeLocal === 0 && inputsTime === 0 && chipsVisibles >= 4,
      detalle: `datetime-local: ${inputsDatetimeLocal} | time: ${inputsTime} | chips rápidos: ${chipsVisibles}`,
      captura: '37-panel-publicar-simplificado.png',
    });

    resultados.push({
      requisito: 'RN-11 (Tramos colapsados por defecto)',
      aprobado: toggleTramosVisible && fieldsetInicial === 0,
      detalle: `Toggle visible: ${toggleTramosVisible} | Fieldset oculto inicialmente: ${fieldsetInicial === 0}`,
      captura: '37-panel-publicar-simplificado.png',
    });

    // Llenar precios y abrir tramos para verificar vista previa en vivo
    await page.fill('label:has-text("Precio de carta") input', '20');
    await page.fill('label:has-text("Precio de oferta") input', '12');
    await page.click('.panel-tramos-toggle');
    await page.waitForSelector('.panel-tramos', { timeout: 5000 });
    await page.fill('.panel-tramos input[type="number"]', '50');
    const textoPreview = await page.locator('.panel-tramos__preview').innerText();

    // Scroll para mostrar los selectores de horario y tramos en la captura
    await page.locator('.panel-tramos').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(CAPTURAS_DIR, '37-panel-publicar-simplificado.png'),
      fullPage: false,
    });

    resultados.push({
      requisito: 'RN-11 (Vista previa en vivo de tramo)',
      aprobado: textoPreview.includes('S/ 10.00'),
      detalle: `Preview: "${textoPreview}"`,
      captura: '37-panel-publicar-simplificado.png',
    });

    // 3. Ir a Mis Ofertas -> abrir modal Editar oferta (RF09 + RN-12 + AC05)
    await page.click('.panel-nav__boton:has-text("Ofertas")');
    await page.waitForSelector('.panel-boton--editar', { timeout: 10000 });
    await page.locator('.panel-boton--editar').first().click();
    await page.waitForSelector('.panel-modal', { timeout: 5000 });

    const editDatetimeLocal = await page.locator('.panel-modal input[type="datetime-local"]').count();
    const editInputFoto = await page.locator('.panel-modal input[type="file"]').count();
    const editChips = await page.locator('.panel-modal .panel-chip-opcion').count();

    await page.screenshot({
      path: path.join(CAPTURAS_DIR, '38-panel-editar-oferta-con-foto.png'),
      fullPage: false,
    });

    resultados.push({
      requisito: 'RF09 / RN-12 (Edición de foto y horario simplificado)',
      aprobado: editInputFoto === 1 && editDatetimeLocal === 0 && editChips >= 1,
      detalle: `Input foto: ${editInputFoto} | datetime-local: ${editDatetimeLocal} | chips recojo: ${editChips}`,
      captura: '38-panel-editar-oferta-con-foto.png',
    });

    // Probar guardar edición rápida (cambiar chip de hora y guardar)
    await page.locator('.panel-modal .panel-chip-opcion').first().click();
    await page.click('.panel-modal button[type="submit"]');
    await page.waitForSelector('.panel-aviso--exito', { timeout: 10000 });
    const avisoExito = await page.locator('.panel-aviso--exito').innerText();

    resultados.push({
      requisito: 'RF09 (Guardar edición en vivo)',
      aprobado: avisoExito.includes('actualizada'),
      detalle: `Confirmación: "${avisoExito}"`,
      captura: '—',
    });

    resultados.push({
      requisito: 'Estabilidad (0 errores consola / 0 HTTP 5xx)',
      aprobado: erroresConsola.length === 0 && erroresRed5xx.length === 0,
      detalle: `Consola: ${erroresConsola.length} | Red 5xx: ${erroresRed5xx.length}`,
      captura: '—',
    });
  } finally {
    await browser.close();
  }

  console.table(
    resultados.map((r) => ({
      Requisito: r.requisito,
      Resultado: r.aprobado ? 'PASS' : 'FAIL',
      Detalle: r.detalle,
      Captura: r.captura,
    }))
  );

  if (resultados.some((r) => !r.aprobado)) {
    process.exit(1);
  }
}

certificarPanelOfertas().catch((err) => {
  console.error('Error en certificación E2E /panel:', err);
  process.exit(1);
});
