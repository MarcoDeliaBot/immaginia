import { chromium } from 'playwright';
import { BASE_URL } from './e2e-base.mjs';
const b = await chromium.launch({ args: ['--no-sandbox'] });
const pg = await b.newContext({ viewport: { width: 1440, height: 900 } }).then((c) => c.newPage());
await pg.route('**/api/auth/session**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
await pg.route('**/api/subscriptions/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { active: true } }) }));
await pg.route('**/api/admin/me**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ role: 'user' }) }));
await pg.goto(`${BASE_URL}/demo`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45000 });

// svuota la demo e aggiungi il testo
await pg.evaluate(() => {
  const ed = window.__ed;
  ed.canvas.getObjects().filter((o) => o.type !== 'textbox').forEach((o) => ed.canvas.remove(o));
  ed.addText('Pippo');
  const obj = ed.canvas.getObjects().find((o) => o.type === 'textbox');
  ed.canvas.setActiveObject(obj);
  ed.canvas.requestRenderAll();
});

// i contatori di eventi
await pg.evaluate(() => {
  window.__ev = {};
  for (const nome of ['text:changed', 'selection:cleared', 'selection:updated', 'text:editing', 'editing:entered', 'editing:exited', 'object:modified']) {
    window.__ev[nome] = 0;
    window.__ed.canvas.on(nome, () => (window.__ev[nome] += 1));
  }
});

await pg.click('[data-testid="ft-spell"]');
await pg.waitForSelector('[data-testid="ft-spell-word-pippo"]', { timeout: 20000 });

const passo = async (nome) => {
  const stato = await pg.evaluate(() => ({
    attivo: window.__ed.canvas.getActiveObject()?.type ?? null,
    inEditing: window.__ed.canvas.getActiveObject()?.isEditing ?? null,
    wordPippo: document.querySelectorAll('[data-testid="ft-spell-word-pippo"]').length,
    pannello: document.querySelectorAll('[data-testid="ft-spell-panel"]').length,
    eventi: window.__ev,
    testo: window.__ed.canvas.getObjects().find((o) => o.type === 'textbox')?.text,
  }));
  console.log(nome, JSON.stringify(stato));
};

await passo('dopo apri correttore');

await pg.evaluate(() => {
  const obj = window.__ed.canvas.getActiveObject();
  obj.enterEditing();
  obj.selectAll();
  window.__ed.canvas.requestRenderAll();
});
await passo('dopo enterEditing');
await pg.keyboard.press('Control+a');
await passo('dopo ctrl+a');
await pg.keyboard.type('Casa', { delay: 80 });
await pg.waitForTimeout(500);
await passo('dopo type');
await b.close();
