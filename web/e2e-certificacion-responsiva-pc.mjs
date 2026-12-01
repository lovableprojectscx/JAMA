import { chromium } from 'playwright';
import path from 'node:path';
import fs from 'node:fs';

const BASE_URL = (process.env.JAMA_BASE_URL || 'http://localhost:5173').replace(/\/$/, '');
const CAPTURAS_DIR = path.resolve(process.env.CAPTURAS_DIR || '../capturas');

if (!fs.existsSync(CAPTURAS_DIR)) {
  fs.mkdirSync(CAPTURAS_DIR, { recursive: true });
}

async function certificarResponsivo() {
  console.log('================================================================');
  console.log('CERTIFICACIÓN RESPONSIVA PLAYWRIGHT · PC (1280px) Y MÓVIL (390px)');
  console.log('================================================================\n');

  const browser = await chromium.launch({ channel: 'chrome' });
  const resultados = [];

  try {
    // 1. PANEL DE NEGOCIOS EN ESCRITORIO (1280x800)
    const ctxDesktop = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5 });
    const pagePanelPc = await ctxDesktop.newPage();

    await pagePanelPc.goto(`${BASE_URL}/panel`, { waitUntil: 'networkidle' });
    await pagePanelPc.fill('input[type="email"]', 'sancristobal.test@jama.pe');
    await pagePanelPc.fill('input[type="password"]', 'demo1234');
    await pagePanelPc.click('button[type="submit"]');
    await pagePanelPc.waitForSelector('.panel-nav', { timeout: 15000 });
    await pagePanelPc.waitForFunction(() => !document.body.innerText.includes('Cargando tus ofertas'), { timeout: 15000 });

    const metricasPanelPc = await pagePanelPc.evaluate(() => {
      const panel = document.querySelector('.panel')?.getBoundingClientRect();
      const nav = document.querySelector('.panel-nav')?.getBoundingClientRect();
      return {
        panelWidth: Math.round(panel?.width || 0),
        navWidth: Math.round(nav?.width || 0),
        navHeight: Math.round(nav?.height || 0),
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

    await pagePanelPc.screenshot({ path: path.join(CAPTURAS_DIR, '39-panel-desktop-1280.png'), fullPage: false });
    resultados.push({
      vista: '/panel (PC 1280px)',
      aprobado: metricasPanelPc.panelWidth >= 1200 && metricasPanelPc.navWidth <= 260 && metricasPanelPc.navHeight > 400 && metricasPanelPc.overflowX <= 0,
      detalle: `Ancho panel: ${metricasPanelPc.panelWidth}px | Sidebar: ${metricasPanelPc.navWidth}x${metricasPanelPc.navHeight}px | OverflowX: ${metricasPanelPc.overflowX}px`,
      captura: '39-panel-desktop-1280.png',
    });

    // 2. PANEL ADMIN EN ESCRITORIO (1280x800)
    const pageAdminPc = await ctxDesktop.newPage();
    await pageAdminPc.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    await pageAdminPc.fill('input[type="email"]', 'admin@jama.pe');
    await pageAdminPc.fill('input[type="password"]', 'admin1234');
    await pageAdminPc.click('button[type="submit"]');
    await pageAdminPc.waitForSelector('.admin-pestanas', { timeout: 15000 });
    await pageAdminPc.waitForFunction(() => !document.querySelector('.panel-estado'), { timeout: 15000 });

    await pageAdminPc.locator('.admin-pestana', { hasText: 'Pedidos / Canjes Yape' }).click();
    await pageAdminPc.waitForSelector('.admin-tarjeta-pedido', { timeout: 10000 });

    const metricasAdminPc = await pageAdminPc.evaluate(() => {
      const lista = document.querySelector('.admin-solicitudes-lista');
      const style = lista ? getComputedStyle(lista) : null;
      return {
        display: style?.display,
        cols: style?.gridTemplateColumns?.split(' ').length || 1,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });

    await pageAdminPc.screenshot({ path: path.join(CAPTURAS_DIR, '40-admin-desktop-1280.png'), fullPage: false });
    resultados.push({
      vista: '/admin Pedidos (PC 1280px)',
      aprobado: metricasAdminPc.display === 'grid' && metricasAdminPc.cols === 2 && metricasAdminPc.overflowX <= 0,
      detalle: `Layout: ${metricasAdminPc.display} (${metricasAdminPc.cols} cols) | OverflowX: ${metricasAdminPc.overflowX}px`,
      captura: '40-admin-desktop-1280.png',
    });

    // 3. PERFIL DE TIENDA EN ESCRITORIO (1280x800)
    const pageTiendaPc = await ctxDesktop.newPage();
    await pageTiendaPc.goto(`${BASE_URL}/t/panaderia-san-cristobal`, { waitUntil: 'networkidle' });
    await pageTiendaPc.waitForSelector('.tienda-contenedor', { timeout: 15000 });
    const metricasTiendaPc = await pageTiendaPc.evaluate(() => {
      const cont = document.querySelector('.tienda-contenedor')?.getBoundingClientRect();
      return {
        width: Math.round(cont?.width || 0),
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    resultados.push({
      vista: '/t/:slug (PC 1280px)',
      aprobado: metricasTiendaPc.width >= 960 && metricasTiendaPc.overflowX <= 0,
      detalle: `Contenedor: ${metricasTiendaPc.width}px | OverflowX: ${metricasTiendaPc.overflowX}px`,
      captura: '—',
    });

    // 4. PANEL DE NEGOCIOS EN MÓVIL (390x844) — Garantizar que móvil sigue intacto
    const ctxMobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    const pagePanelMob = await ctxMobile.newPage();
    await pagePanelMob.goto(`${BASE_URL}/panel`, { waitUntil: 'networkidle' });
    await pagePanelMob.fill('input[type="email"]', 'sancristobal.test@jama.pe');
    await pagePanelMob.fill('input[type="password"]', 'demo1234');
    await pagePanelMob.click('button[type="submit"]');
    await pagePanelMob.waitForSelector('.panel-nav', { timeout: 15000 });

    const metricasPanelMob = await pagePanelMob.evaluate(() => {
      const nav = document.querySelector('.panel-nav')?.getBoundingClientRect();
      return {
        navWidth: Math.round(nav?.width || 0),
        navHeight: Math.round(nav?.height || 0),
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    resultados.push({
      vista: '/panel (Móvil 390px)',
      aprobado: metricasPanelMob.navWidth >= 380 && metricasPanelMob.navHeight <= 80 && metricasPanelMob.overflowX <= 0,
      detalle: `Barra inferior: ${metricasPanelMob.navWidth}x${metricasPanelMob.navHeight}px | OverflowX: ${metricasPanelMob.overflowX}px`,
      captura: '—',
    });
  } finally {
    await browser.close();
  }

  console.table(
    resultados.map((r) => ({
      Vista: r.vista,
      Resultado: r.aprobado ? 'PASS' : 'FAIL',
      Detalle: r.detalle,
      Captura: r.captura,
    }))
  );

  if (resultados.some((r) => !r.aprobado)) {
    process.exit(1);
  }
}

certificarResponsivo().catch((err) => {
  console.error('Error en certificación responsiva:', err);
  process.exit(1);
});
