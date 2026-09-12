import { chromium } from 'playwright';
import { BASE_URL } from './e2e-base.mjs';
import { apriEditorReale } from './editor-reale.mjs';
const b = await chromium.launch({ args: ['--no-sandbox'] });
const pg = await b.newContext({ viewport: { width: 1440, height: 900 } }).then((c) => c.newPage());
await pg.route('**/api/auth/session**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
await pg.route('**/api/subscriptions/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { active: true } }) }));
await pg.route('**/api/admin/me**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ role: 'user' }) }));
await apriEditorReale(pg);
const esito = await pg.evaluate(() => {
  const ed = window.__ed;
  ed.canvas.getObjects().filter((o) => o.type !== 'polygon').forEach((o) => ed.canvas.remove(o));
  ed.addCatalogShape('seal');
  const obj = ed.canvas.getObjects().find((o) => o.type === 'polygon');
  ed.canvas.setActiveObject(obj);
  const info = {
    tipo: obj.type,
    name: obj.name ?? null,
    locked: obj.locked ?? null,
    scale: [obj.scaleX, obj.scaleY],
    punti: obj.points?.length ?? 0,
  };
  const r = ed.trasformaInCornice(obj);
  return {
    info,
    esito: r ? { tipo: r.type, isFrame: !!r.isFrame, nome: r.name, punti: r.points?.length } : 'null',
    attivoDopo: ed.canvas.getActiveObject()?.type ?? null,
  };
});
console.log(JSON.stringify(esito, null, 1));
await b.close();
