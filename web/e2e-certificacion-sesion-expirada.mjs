import { chromium } from 'playwright';

const BASE_URL = (process.env.JAMA_BASE_URL || 'http://localhost:5173').replace(/\/$/, '');

function crearJwtFake(expSegundos) {
  const b64url = (obj) =>
    Buffer.from(JSON.stringify(obj))
      .toString('base64')
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ sub: 'test', exp: expSegundos })}.firma-invalida`;
}

async function certificarSesionExpirada() {
  console.log('================================================================');
  console.log('CERTIFICACIÓN E2E PLAYWRIGHT · EXPIRACIÓN JWT Y AUTO-RELOGIN');
  console.log(`URL objetivo: ${BASE_URL}`);
  console.log('================================================================\n');

  const browser = await chromium.launch({ channel: 'chrome' });
  const resultados = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    const expPasado = Math.floor(Date.now() / 1000) - 3600;
    const expFuturo = Math.floor(Date.now() / 1000) + 3600;

    // 1. /admin con JWT vencido en localStorage -> limpia sesión y muestra Login directo
    await page.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    await page.evaluate((tok) => {
      localStorage.setItem('jama_admin_token', tok);
      localStorage.setItem('jama_admin_datos', JSON.stringify({ nombre: 'Admin QA', email: 'admin@jama.pe' }));
    }, crearJwtFake(expPasado));

    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.admin-login-tarjeta', { timeout: 10000 });
    const tokenAdminTrasVencido = await page.evaluate(() => localStorage.getItem('jama_admin_token'));
    const textoBody1 = await page.locator('body').innerText();

    resultados.push({
      caso: 'Admin · Token vencido al cargar (proactivo)',
      aprobado: tokenAdminTrasVencido === null && !textoBody1.includes('Token inválido o vencido'),
      detalle: `localStorage limpio: ${tokenAdminTrasVencido === null} | Login visible: true`,
    });

    // 2. /admin con JWT firma inválida (servidor responde 401) -> auto-logout + aviso amigable
    await page.evaluate((tok) => {
      localStorage.setItem('jama_admin_token', tok);
      localStorage.setItem('jama_admin_datos', JSON.stringify({ nombre: 'Admin QA', email: 'admin@jama.pe' }));
    }, crearJwtFake(expFuturo));

    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.admin-login-tarjeta .panel-aviso--pendiente', { timeout: 10000 });
    const avisoAdmin = await page.locator('.admin-login-tarjeta .panel-aviso--pendiente').innerText();
    const tokenAdminTras401 = await page.evaluate(() => localStorage.getItem('jama_admin_token'));

    resultados.push({
      caso: 'Admin · HTTP 401 en sesión activa (reactivo)',
      aprobado: tokenAdminTras401 === null && avisoAdmin.includes('sesión venció'),
      detalle: `Aviso: "${avisoAdmin}" | localStorage limpio: ${tokenAdminTras401 === null}`,
    });

    // 3. /panel con JWT firma inválida (servidor responde 401) -> auto-logout + aviso amigable
    await page.evaluate((tok) => {
      localStorage.setItem(
        'jama_panel_sesion',
        JSON.stringify({ token: tok, negocio: { nombre: 'Panadería Test' } })
      );
    }, crearJwtFake(expFuturo));

    await page.goto(`${BASE_URL}/panel`, { waitUntil: 'networkidle' });
    await page.waitForSelector('.panel-login .panel-aviso--pendiente', { timeout: 10000 });
    const avisoPanel = await page.locator('.panel-login .panel-aviso--pendiente').innerText();
    const sesionPanelTras401 = await page.evaluate(() => localStorage.getItem('jama_panel_sesion'));

    resultados.push({
      caso: 'Panel Negocio · HTTP 401 en sesión activa (reactivo)',
      aprobado: sesionPanelTras401 === null && avisoPanel.includes('sesión venció'),
      detalle: `Aviso: "${avisoPanel}" | localStorage limpio: ${sesionPanelTras401 === null}`,
    });
  } finally {
    await browser.close();
  }

  console.table(
    resultados.map((r) => ({
      Caso: r.caso,
      Resultado: r.aprobado ? 'PASS' : 'FAIL',
      Detalle: r.detalle,
    }))
  );

  if (resultados.some((r) => !r.aprobado)) {
    process.exit(1);
  }
}

certificarSesionExpirada().catch((err) => {
  console.error('Error en certificación de sesión expirada:', err);
  process.exit(1);
});
