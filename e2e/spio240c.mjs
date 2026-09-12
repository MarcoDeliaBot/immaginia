import { chromium } from 'playwright';
import { BASE_URL } from './e2e-base.mjs';
import { apriEditorReale } from './editor-reale.mjs';
const b = await chromium.launch({ args: ['--no-sandbox'] });
const pg = await b.newContext({ viewport: { width: 1440, height: 900 } }).then((c) => c.newPage());
await pg.route('**/api/auth/session**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
await pg.route('**/api/subscriptions/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { active: true } }) }));
await pg.route('**/api/admin/me**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ role: 'user' }) }));
await apriEditorReale(pg);
await pg.evaluate(() => {
  const ed = window.__ed;
  ed.canvas.getObjects().filter((o) => o.type !== 'path').forEach((o) => ed.canvas.remove(o));
  ed.addCatalogShape('cloud');
  ed.addCatalogShape('seal');
  ed.addText('Testo');
  const obj = ed.canvas.getObjects().find((o) => o.type === 'path');
  ed.canvas.setActiveObject(obj);
  ed.canvas.requestRenderAll();
});
const centro = await pg.evaluate(() => {
  const obj = window.__ed.canvas.getObjects().find((o) => o.type === 'path');
  const tela = window.__ed.canvas.getElement().getBoundingClientRect();
  const r = obj.getBoundingRect(false, true);
  return { x: tela.left + r.left + r.width / 2, y: tela.top + r.top + r.height / 2 };
});
await pg.mouse.click(centro.x, centro.y, { button: 'right' });
await pg.waitForSelector('[data-testid="ctx-make-frame"]', { timeout: 10000 });
const prima = await pg.evaluate(() => {
  const attivo = window.__ed.canvas.getActiveObject();
  return { attivo: attivo?.type, testo: attivo?.text?.slice(0, 10) ?? null };
});
await pg.click('[data-testid="ctx-make-frame"]');
await pg.waitForTimeout(500);
const dopo = await pg.evaluate(() => {
  const attivo = window.__ed.canvas.getActiveObject();
  return { attivo: attivo?.type, isFrame: !!attivo?.isFrame, nome: attivo?.name, testo: attivo?.text?.slice(0, 12) };
});
console.log(JSON.stringify({ prima, dopo }, null, 1));
await b.close();
