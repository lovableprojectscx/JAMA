import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE_URL = (process.env.JAMA_BASE_URL || 'http://localhost:5173').replace(/\/$/, '');
const ADMIN_EMAIL = process.env.JAMA_ADMIN_EMAIL || 'admin@jama.pe';
const ADMIN_PASSWORD = process.env.JAMA_ADMIN_PASSWORD || 'admin1234';
const CAPTURAS_DIR = path.resolve(process.env.CAPTURAS_DIR || '../capturas');

if (!fs.existsSync(CAPTURAS_DIR)) {
  fs.mkdirSync(CAPTURAS_DIR, { recursive: true });
}

async function certificarPanelAdmin() {
  console.log('================================================================');
  console.log('CERTIFICACIÓN E2E PLAYWRIGHT · PANEL ADMIN CONCIERGE (RF15–RF26)');
  console.log(`URL objetivo: ${BASE_URL}/admin`);
  console.log(`Capturas: ${CAPTURAS_DIR}`);
  console.log('================================================================\n');

  const browser = await chromium.launch({ channel: 'chrome' });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1.5,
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
    // 1. Login de administrador (RF17 / ADR-011)
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    await page.screenshot({
      path: path.join(CAPTURAS_DIR, '32-admin-login.png'),
      fullPage: false,
    });

    await page.fill('input[type="email"]', ADMIN_EMAIL);
    await page.fill('input[type="password"]', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');

    await page.waitForSelector('.admin-header__tag', { timeout: 15000 });
    const tagAdmin = await page.locator('.admin-header__tag').innerText();
    resultados.push({
      requisito: 'RF17 / ADR-011 (Login ADMIN)',
      aprobado: tagAdmin.includes('ADMIN'),
      detalle: `Sesión iniciada con etiqueta "${tagAdmin}"`,
      captura: '32-admin-login.png',
    });

    // Esperar a que termine la carga inicial
    await page.waitForSelector('.admin-pestanas', { timeout: 15000 });
    await page.waitForFunction(() => !document.querySelector('.panel-estado'), { timeout: 15000 });

    // 2. Pestaña Pendientes (RF21)
    const tabPendientes = page.locator('.admin-pestana', { hasText: 'Pendientes' });
    const textoTabPendientes = await tabPendientes.innerText();
    await page.screenshot({
      path: path.join(CAPTURAS_DIR, '33-admin-pendientes.png'),
      fullPage: false,
    });
    resultados.push({
      requisito: 'RF21 (Pestaña Solicitudes Pendientes)',
      aprobado: textoTabPendientes.includes('Pendientes'),
      detalle: `Vista inicial: "${textoTabPendientes.replace(/\n/g, ' ')}"`,
      captura: '33-admin-pendientes.png',
    });

    // 3. Pestaña Comercios Afiliados tras carga fresca (RF15, RF22, RF24, RF26)
    const tabComercios = page.locator('.admin-pestana', { hasText: 'Comercios Afiliados' });
    const textoTabComercios = await tabComercios.innerText();
    const matchCount = textoTabComercios.match(/\((\d+)\)/);
    const totalAfiliados = matchCount ? Number(matchCount[1]) : 0;

    await tabComercios.click();
    await page.waitForSelector('.admin-tarjeta-solicitud', { timeout: 15000 });
    const tarjetasHistorial = await page.locator('.admin-tarjeta-solicitud').count();
    const tarjetasActivas = await page.locator('.admin-badge-estado--activo').count();

    await page.screenshot({
      path: path.join(CAPTURAS_DIR, '34-admin-comercios-afiliados.png'),
      fullPage: false,
    });

    resultados.push({
      requisito: 'RF15 (Listado de Comercios Afiliados)',
      aprobado: totalAfiliados >= 1 && tarjetasActivas === totalAfiliados,
      detalle: `Pestaña "${textoTabComercios}" | Activos: ${tarjetasActivas} | Total historial: ${tarjetasHistorial}`,
      captura: '34-admin-comercios-afiliados.png',
    });

    // Verificar enlace /t/:slug (RF24), WhatsApp (RF22) y Modal Publicación Asistida (RF26)
    const primeraTarjetaActiva = page
      .locator('.admin-tarjeta-solicitud')
      .filter({ has: page.locator('.admin-badge-estado--activo') })
      .first();
    const linkPerfil = primeraTarjetaActiva.locator('a[href^="/t/"]');
    const hrefPerfil = (await linkPerfil.count()) > 0 ? await linkPerfil.getAttribute('href') : null;
    const linkWa = await primeraTarjetaActiva.locator('.admin-btn-whatsapp').getAttribute('href');

    resultados.push({
      requisito: 'RF24 / RF22 (Perfil /t/:slug y WhatsApp)',
      aprobado: Boolean(hrefPerfil && hrefPerfil.startsWith('/t/') && linkWa?.includes('wa.me')),
      detalle: `Perfil: ${hrefPerfil ?? 'AUSENTE'} | WhatsApp: ${linkWa ? 'OK' : 'AUSENTE'}`,
      captura: '34-admin-comercios-afiliados.png',
    });

    // Abrir y capturar modal de Publicación Asistida (RF26)
    await primeraTarjetaActiva.locator('.admin-btn-publicar-asistida').click();
    await page.waitForSelector('.admin-modal', { timeout: 5000 });
    const tituloModal = await page.locator('.admin-modal__titulo').innerText();
    await page.screenshot({
      path: path.join(CAPTURAS_DIR, '35-admin-modal-publicacion-asistida.png'),
      fullPage: false,
    });
    await page.locator('.admin-modal__cerrar').click();

    resultados.push({
      requisito: 'RF26 (Modal Publicación Asistida)',
      aprobado: tituloModal.includes('Publicar oferta asistida'),
      detalle: `Modal abierto correctamente: "${tituloModal}"`,
      captura: '35-admin-modal-publicacion-asistida.png',
    });

    // 4. Pestaña Pedidos / Canjes Yape (RF25)
    await page.locator('.admin-pestana', { hasText: 'Pedidos / Canjes Yape' }).click();
    await page.waitForSelector('.admin-subfiltros', { timeout: 10000 });
    const textoFiltroTodos = await page.locator('.admin-subfiltro-btn').first().innerText();
    await page.screenshot({
      path: path.join(CAPTURAS_DIR, '36-admin-pedidos-canjes-yape.png'),
      fullPage: false,
    });

    resultados.push({
      requisito: 'RF25 (Gestión de Pedidos / Canjes Yape)',
      aprobado: textoFiltroTodos.includes('Todos'),
      detalle: `Subfiltro activo: "${textoFiltroTodos}"`,
      captura: '36-admin-pedidos-canjes-yape.png',
    });

    // 5. Recarga completa (F5) y persistencia de Comercios Afiliados
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.querySelector('.panel-estado'), { timeout: 15000 });
    const textoTrasRecarga = await page.locator('.admin-pestana', { hasText: 'Comercios Afiliados' }).innerText();
    resultados.push({
      requisito: 'Regresión RF15 (Persistencia tras F5)',
      aprobado: textoTrasRecarga.includes(`(${totalAfiliados})`),
      detalle: `Tras recargar: "${textoTrasRecarga}"`,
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

  const fallos = resultados.filter((r) => !r.aprobado);
  if (fallos.length > 0) {
    process.exit(1);
  }
}

certificarPanelAdmin().catch((err) => {
  console.error('Error en certificación E2E /admin:', err);
  process.exit(1);
});
