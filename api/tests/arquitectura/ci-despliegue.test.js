import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yamljs';

const RAIZ_REPO = path.join(import.meta.dirname, '..', '..', '..');

test('vercel.json es válido, define servicios api/web y enruta /api antes que la SPA', async () => {
  const rutaVercel = path.join(RAIZ_REPO, 'vercel.json');
  const contenido = await readFile(rutaVercel, 'utf8');
  const config = JSON.parse(contenido);

  assert.strictEqual(config.services?.api?.entrypoint, 'src/entrada-vercel.js');
  await access(path.join(RAIZ_REPO, 'api', config.services.api.entrypoint));
  assert.strictEqual(config.services?.web?.framework, 'vite');

  const rewrites = config.rewrites || [];
  const idxApi = rewrites.findIndex((r) => r.source === '/api/(.*)');
  const idxWeb = rewrites.findIndex((r) => r.source === '/(.*)');
  assert.ok(idxApi !== -1 && idxWeb !== -1 && idxApi < idxWeb, 'La ruta /api/(.*) debe ir antes del catch-all /(.*)');
});

test('ci.yml es YAML válido, usa Node >= 22, cubre backend/frontend y entrecomilla globs **', async () => {
  const rutaCi = path.join(RAIZ_REPO, '.github', 'workflows', 'ci.yml');
  const contenido = await readFile(rutaCi, 'utf8');
  const ci = YAML.parse(contenido);

  assert.ok(ci.jobs?.['test-and-verify'], 'Debe existir el job de backend test-and-verify');
  assert.ok(ci.jobs?.['frontend-verify'], 'Debe existir el job de frontend frontend-verify');

  for (const [nombreJob, job] of Object.entries(ci.jobs)) {
    const pasoNode = (job.steps || []).find((s) => s.uses?.startsWith('actions/setup-node'));
    assert.ok(pasoNode, `El job ${nombreJob} debe configurar setup-node`);
    assert.ok(Number(pasoNode.with['node-version']) >= 22, `El job ${nombreJob} debe usar Node >= 22`);

    for (const paso of job.steps || []) {
      if (typeof paso.run === 'string' && paso.run.includes('node --test')) {
        assert.ok(
          !/\s[^\s"']*\*\*[^\s"']*/.test(paso.run),
          `Glob ** sin comillas en ci.yml (${nombreJob}): ${paso.run}`
        );
      }
    }
  }
});

test('api/package.json entrecomilla globs ** en scripts de prueba para compatibilidad con bash en Linux', async () => {
  const rutaPkg = path.join(RAIZ_REPO, 'api', 'package.json');
  const pkg = JSON.parse(await readFile(rutaPkg, 'utf8'));

  for (const scriptName of ['test:unit', 'test:coverage']) {
    const cmd = pkg.scripts?.[scriptName] || '';
    assert.ok(cmd.includes('node --test') || cmd.includes('c8'), `Falta script ${scriptName}`);
    assert.ok(
      !/\s[^\s"']*\*\*[^\s"']*/.test(cmd),
      `Glob ** sin comillas en api/package.json (${scriptName}): ${cmd}`
    );
  }
});
