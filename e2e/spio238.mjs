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
  const obj = window.__ed.canvas.getActiveObject();
  obj.enterEditing();
  obj.selectAll();
  obj.insertChars('Casa');
  obj.exitEditing();
});
await pg.waitForTimeout(600);
const stato = await pg.evaluate(() => ({
  conta: window.__conta,
  testo: window.__ed.canvas.getActiveObject()?.text ?? window.__ed.canvas.getObjects().find((o) => o.type === 'textbox')?.text,
  wordPippo: document.querySelectorAll('[data-testid="ft-spell-word-pippo"]').length,
  empty: document.querySelectorAll('[data-testid="ft-spell-empty"]').length,
  pannello: document.querySelector('[data-testid="ft-spell-panel"]')?.textContent?.slice(0, 120) ?? 'NO PANNELLO',
}));
console.log(JSON.stringify(stato, null, 1));
await b.close();
