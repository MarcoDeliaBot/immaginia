import { chromium } from 'playwright';
import { BASE_URL } from './e2e-base.mjs';
const TESTO = "Il mare di notte non è nero. È un mosaico di riflessi. Chi lo guarda impara a aspettare.";
const b = await chromium.launch({ args: ['--no-sandbox'] });
const pg = await b.newContext({ viewport: { width: 1440, height: 900 } }).then((c) => c.newPage());
await pg.route('**/api/auth/session**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ user: { id: 'e2e', name: 'R', email: 'r@t.l' }, expires: '2027-01-01T00:00:00Z' }) }));
await pg.route('**/api/subscriptions/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: { active: true, beta: true } }) }));
await pg.goto(`${BASE_URL}/video`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await pg.waitForSelector('[data-testid="reel-apri"]', { timeout: 45000 });
await pg.click('[data-testid="reel-apri"]');
await pg.fill('[data-testid="reel-testo"]', TESTO);
await pg.click('[data-testid="reel-genera"]');
await pg.waitForSelector('[data-testid="reel-storyboard"]', { timeout: 20000 });
await pg.click('[data-testid="reel-crea"]');
await pg.waitForTimeout(1500);
const stato = await pg.evaluate(() => ({
  canvas: (() => { const c = document.querySelector('[data-testid="video-canvas"]'); return c ? `${c.width}x${c.height}` : 'niente'; })(),
  trackVideoHtml: document.querySelector('[data-testid="track-video"]')?.innerHTML.slice(0, 400) ?? 'NO TRACK',
  barreSpan: Array.from(document.querySelectorAll('[data-testid="track-video"] span')).map((s) => s.textContent?.slice(0, 30)),
  docKeys: Object.keys(localStorage).filter((k) => k.includes('video')),
  doc: localStorage.getItem('immaginia.video.project')?.slice(0, 300) ?? 'VUOTO',
}));
console.log(JSON.stringify(stato, null, 1));
await pg.screenshot({ path: '/tmp/spio339.png' });
await b.close();
