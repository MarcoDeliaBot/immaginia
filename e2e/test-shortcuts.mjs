import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// PANNELLO SCORCIATOIE "?" (notte 22/7): elenca tutte le scorciatoie
// dell'editor. Isolato, apribile col bottoncino o col tasto "?", chiuso con Esc.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
await pg.route("**/api/subscriptions/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true } }) }));
await pg.route("**/api/admin/me**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }));

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  // VOCE 274: il bottoncino dedicato È STATO TOLTO — le scorciatoie si aprono
  // col tasto «?» e dal menu ?. Qui si verifica l'assenza del bottone.
  // l'editor è pronto quando window.__ed esiste: il listener del tasto «?» è
  // attaccato al mount di ShortcutsHelp, che segue l'editor
  await pg.waitForFunction(() => !!window.__ed, { timeout: 45_000 });
  const bottone = await pg.locator('[data-testid="shortcuts-open"]').count();
  check(bottone === 0, "l'editor demo si carica SENZA il bottoncino dedicato (voce 274)");

  // 2) il tasto «?» apre il pannello con l'elenco
  await pg.keyboard.press("Shift+Slash"); // "?"
  await pg.waitForSelector('[data-testid="shortcuts-panel"]', { timeout: 8_000 });
  const rows = await pg.locator('[data-testid="shortcuts-panel"] kbd').count();
  check(rows === 13, `il pannello elenca 13 scorciatoie (trovate ${rows})`);

  // 3) mostra combinazioni note (Ctrl/⌘ + Z, frecce)
  const txt = await pg.locator('[data-testid="shortcuts-panel"]').innerText();
  check(/(Ctrl|⌘)\s*\+\s*Z/.test(txt), "mostra la scorciatoia Annulla");
  check(/←|→|↑|↓/.test(txt), "mostra lo spostamento con le frecce");

  // 4) Esc chiude
  await pg.keyboard.press("Escape");
  await pg.waitForSelector('[data-testid="shortcuts-panel"]', { state: "detached", timeout: 8_000 });
  check(true, "Esc chiude il pannello");

  // 5) il tasto "?" riapre
  await pg.keyboard.press("Shift+Slash"); // "?"
  await pg.waitForSelector('[data-testid="shortcuts-panel"]', { timeout: 8_000 });
  check(true, 'il tasto "?" apre il pannello');

  // 6) il bottone X chiude
  await pg.locator('[data-testid="shortcuts-close"]').click();
  await pg.waitForSelector('[data-testid="shortcuts-panel"]', { state: "detached", timeout: 8_000 });
  check(true, "il bottone X chiude il pannello");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await browser.close();
console.log(`\n${failures.length ? "✗" : "✓"} shortcuts: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
