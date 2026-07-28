import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// CONTROLLO ORTOGRAFICO (bug Marco 22/7): le parole italiane accentate corrette
// ("qualità", "perché") venivano segnalate come errori perché il dizionario è
// senza accenti. Fix: confronto accent-insensitive. Verifichiamo che un vero
// refuso ("ocn") sia ancora segnalato, ma le accentate corrette NO.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const pg = await b.newPage({ viewport: { width: 1500, height: 950 } });
await pg.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });

  await pg.evaluate(() => {
    const ed = window.__ed, f = window.__fabric, c = ed.canvas;
    const t = new f.Textbox("qualità perché ocn", { left: 100, top: 100, width: 480, fontSize: 30, fill: "#111" });
    c.add(t);
    c.requestRenderAll();
    window.__spellObj = t;
  });

  // attende che il motore (dizionari lazy) segnali il refuso "ocn"
  await pg.waitForFunction(
    () => {
      const m = window.__spellObj && window.__spellObj.__misspells;
      return Array.isArray(m) && m.some((x) => x.word.toLowerCase() === "ocn");
    },
    undefined,
    { timeout: 25_000 },
  );
  const words = await pg.evaluate(() => (window.__spellObj.__misspells || []).map((m) => m.word.toLowerCase()));
  console.log("  parole segnalate:", JSON.stringify(words));
  check(words.includes("ocn"), "il refuso 'ocn' è segnalato (motore attivo)");
  check(!words.some((w) => w.startsWith("qualit")), "'qualità' NON è più segnalata come errore");
  check(!words.some((w) => w.startsWith("perch")), "'perché' NON è più segnalata come errore");

  // dizionario personale: una parola aggiunta (localStorage) NON è più segnalata
  const ctx2 = await b.newContext();
  const pg2 = await ctx2.newPage();
  await pg2.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.dict.custom", JSON.stringify(["ocn"]));
    } catch {}
  });
  await pg2.route("**/api/auth/session**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await pg2.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg2.waitForFunction(() => Boolean(window.__ed && window.__fabric), undefined, { timeout: 45_000 });
  await pg2.evaluate(() => {
    const ed = window.__ed, f = window.__fabric, c = ed.canvas;
    const t = new f.Textbox("ocn zxqw", { left: 100, top: 100, width: 400, fontSize: 30, fill: "#111" });
    c.add(t);
    c.requestRenderAll();
    window.__spellObj = t;
  });
  await pg2.waitForFunction(
    () => {
      const m = window.__spellObj && window.__spellObj.__misspells;
      return Array.isArray(m) && m.some((x) => x.word.toLowerCase() === "zxqw");
    },
    undefined,
    { timeout: 25_000 },
  );
  const words2 = await pg2.evaluate(() => (window.__spellObj.__misspells || []).map((m) => m.word.toLowerCase()));
  check(words2.includes("zxqw"), "il motore è attivo (rileva 'zxqw')");
  check(!words2.includes("ocn"), "una parola nel dizionario personale ('ocn') NON è segnalata");
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${failures.length ? "✗" : "✓"} spell: ${total - failures.length}/${total}`);
process.exit(failures.length ? 1 : 0);
