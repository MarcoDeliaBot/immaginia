import { chromium } from 'playwright';
import { BASE_URL } from './e2e-base.mjs';
const b = await chromium.launch({ args: ['--no-sandbox'] });
const pg = await b.newContext({ viewport: { width: 1440, height: 900 } }).then((c) => c.newPage());
await pg.route('**/api/auth/session**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
await pg.route('**/api/subscriptions/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { active: true } }) }));
await pg.route('**/api/admin/me**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ role: 'user' }) }));
await pg.goto(`${BASE_URL}/demo`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45000 });
await pg.evaluate(() => {
  const ed = window.__ed;
  ed.addText('Pippo');
  const obj = ed.canvas.getObjects().find((o) => o.type === 'textbox');
  ed.canvas.setActiveObject(obj);
  ed.canvas.requestRenderAll();
});
await pg.click('[data-testid="ft-spell"]');
await pg.waitForSelector('[data-testid="ft-spell-word-pippo"]', { timeout: 20000 });
await pg.evaluate(() => {
  window.__conta = 0;
  window.__ed.canvas.on('text:changed', () => (window.__conta += 1));
});
const bersaglio = await pg.evaluate(() => {
  const obj = window.__ed.canvas.getObjects().find((o) => o.type === 'textbox');
  const tela = window.__ed.canvas.getElement().getBoundingClientRect();
  const r = obj.getBoundingRect(false, true);
  return { x: tela.left + r.left + r.width / 2, y: tela.top + r.top + r.height / 2 };
});
await pg.mouse.dblclick(bersaglio.x, bersaglio.y);
await pg.waitForTimeout(200);
await pg.keyboard.press('Control+a');
await pg.keyboard.type('Casa', { delay: 60 });
await pg.waitForTimeout(500);
const stato = await pg.evaluate(() => ({
  conta: window.__conta,
  testo: window.__ed.canvas.getObjects().find((o) => o.type === 'textbox')?.text,
  inEditing: window.__ed.canvas.getActiveObject()?.isEditing ?? null,
  attivo: window.__ed.canvas.getActiveObject()?.type ?? null,
  wordPippo: document.querySelectorAll('[data-testid="ft-spell-word-pippo"]').length,
  empty: document.querySelectorAll('[data-testid="ft-spell-empty"]').length,
  pannelloAperto: document.querySelectorAll('[data-testid="ft-spell-panel"]').length,
  stili: JSON.stringify(window.__ed.canvas.getObjects().find((o) => o.type === 'textbox')?.styles ?? {}).slice(0, 80),
}));
console.log(JSON.stringify(stato, null, 1));
await pg.screenshot({ path: '/tmp/spio238c.png' });
await b.close();
