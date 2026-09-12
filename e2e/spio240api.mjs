import { chromium } from 'playwright';
import { BASE_URL } from './e2e-base.mjs';
const b = await chromium.launch({ args: ['--no-sandbox'] });
const pg = await b.newContext({ viewport: { width: 1440, height: 900 } }).then((c) => c.newPage());
await pg.route('**/api/auth/session**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
await pg.route('**/api/subscriptions/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { active: true } }) }));
await pg.goto(`${BASE_URL}/demo`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45000 });
const esito = await pg.evaluate(() => {
  const ed = window.__ed;
  ed.canvas.getObjects().filter((o) => o.type !== 'path').forEach((o) => ed.canvas.remove(o));
  ed.addCatalogShape('cloud');
  const obj = ed.canvas.getObjects().find((o) => o.type === 'path');
  ed.canvas.setActiveObject(obj);
  const tipoMetodo = typeof ed.trasformaInCornice;
  if (tipoMetodo !== 'function') return { tipoMetodo };
  try {
    const r = ed.trasformaInCornice(obj);
    return { tipoMetodo, esito: r ? { tipo: r.type, isFrame: !!r.isFrame, nome: r.name } : 'null' };
  } catch (e) {
    return { tipoMetodo, errore: String(e) };
  }
});
console.log(JSON.stringify(esito, null, 1));
await b.close();
