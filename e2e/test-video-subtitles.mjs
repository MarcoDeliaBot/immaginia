import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// SOTTOTITOLI TEMPORIZZATI (25/7): traccia sul montaggio intero, import/export
// SRT e VTT, controlli di leggibilità, burn-in. Le regole di lettura/scrittura
// hanno i test unitari (tests/subtitles.test.ts): qui si verifica che il
// pannello faccia davvero quello che promette dentro lo Studio Video.

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const SRT = [
  "1",
  "00:00:00,500 --> 00:00:02,000",
  "Benvenuto in Immaginia",
  "",
  "2",
  "00:00:02,000 --> 00:00:04,000",
  "I sottotitoli si scrivono qui",
  "",
].join("\n");

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
// La lingua va fissata: su una macchina con browser inglese l'interfaccia
// parla inglese e un controllo sul testo italiano fallisce senza che ci sia
// alcun difetto. È il motivo per cui anche test-mobile-recovery lo fa.
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
  } catch {}
});
const pg = await context.newPage();
await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "t", email: "t@t.io", name: "T" },
      expires: "2999-01-01T00:00:00.000Z",
    }),
  }),
);

// Intercetta i download: l'export deve produrre file veri, non link finti.
const downloads = [];
pg.on("download", (d) => downloads.push(d));

try {
  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="subs-panel"]', { timeout: 20_000 });
  check(true, "il pannello sottotitoli è presente nello Studio Video");

  // 1) senza sottotitoli lo dice, invece di mostrare una lista vuota
  check(
    (await pg.locator('[data-testid="subs-empty"]').count()) === 1,
    "senza sottotitoli spiega cosa fare",
  );

  // 2) serve una clip per avere una durata su cui lavorare
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "prova.png",
    mimeType: "image/png",
    buffer: PNG_1x1,
  });
  await pg.locator('[data-testid="video-clip"]').first().waitFor({ state: "visible", timeout: 20_000 });

  // 3) import di un SRT vero
  await pg.setInputFiles('[data-testid="subs-import"] input[type=file]', {
    name: "sottotitoli.srt",
    mimeType: "text/plain",
    buffer: Buffer.from(SRT, "utf8"),
  });
  await pg.waitForSelector('[data-testid="subs-list"]', { timeout: 10_000 });
  const count = await pg.locator('[data-testid="subs-list"] > li').count();
  check(count === 2, `l'SRT importato produce 2 sottotitoli (trovati ${count})`);
  check(
    (await pg.textContent('[data-testid="subs-message"]')).includes("2"),
    "dice quanti sottotitoli ha letto",
  );

  const firstId = await pg
    .locator('[data-testid="subs-list"] > li')
    .first()
    .getAttribute("data-testid");
  const id = firstId.replace("sub-", "");
  check(
    (await pg.inputValue(`[data-testid="sub-start-${id}"]`)) === "0.5",
    "i tempi arrivano dal file, non azzerati",
  );
  check(
    (await pg.inputValue(`[data-testid="sub-text-${id}"]`)) === "Benvenuto in Immaginia",
    "il testo arriva dal file",
  );

  // 4) un sottotitolo illeggibile viene segnalato, non silenziosamente accettato
  await pg.fill(`[data-testid="sub-end-${id}"]`, "0.6");
  await pg.waitForSelector(`[data-testid="sub-warn-${id}"]`, { timeout: 10_000 });
  check(
    (await pg.textContent(`[data-testid="sub-warn-${id}"]`)).length > 15,
    "l'avviso spiega il problema a parole, non con un codice",
  );
  await pg.fill(`[data-testid="sub-end-${id}"]`, "2");

  // 5) aggiunta manuale al punto attuale
  await pg.click('[data-testid="subs-add"]');
  check(
    (await pg.locator('[data-testid="subs-list"] > li').count()) === 3,
    "si può aggiungere un sottotitolo al punto in cui si è",
  );

  // 6) eliminazione
  await pg.click(`[data-testid="sub-del-${id}"]`);
  await pg.waitForFunction(
    (target) => !document.querySelector(`[data-testid="sub-${target}"]`),
    id,
    { timeout: 10_000 },
  );
  check(true, "un sottotitolo si elimina");

  // 7) copione distribuito sul video
  await pg.fill(
    '[data-testid="subs-script"]',
    "Prima frase del copione. Seconda frase del copione. Terza frase, per chiudere.",
  );
  await pg.click('[data-testid="subs-distribute"]');
  const distributed = await pg.locator('[data-testid="subs-list"] > li').count();
  check(distributed >= 3, `il copione viene diviso in più sottotitoli (${distributed})`);

  // 8) esportazione SRT e VTT: file veri
  await pg.click('[data-testid="subs-export-srt"]');
  await pg.click('[data-testid="subs-export-vtt"]');
  await pg.waitForFunction(() => true);
  await new Promise((r) => setTimeout(r, 800));
  check(downloads.length === 2, `i due export producono due file (${downloads.length})`);
  const names = downloads.map((d) => d.suggestedFilename());
  check(
    names.some((n) => n.endsWith(".srt")) && names.some((n) => n.endsWith(".vtt")),
    `i file scaricati sono .srt e .vtt (${names.join(", ")})`,
  );

  // 9) il burn-in è un interruttore esplicito, e spiega cosa fa
  check(
    (await pg.getAttribute('[data-testid="subs-burn"]', "aria-checked")) === "true",
    "l'impressione sul video è attiva di default: è ciò che serve ai social",
  );
  await pg.click('[data-testid="subs-burn"]');
  check(
    (await pg.getAttribute('[data-testid="subs-burn"]', "aria-checked")) === "false",
    "si può disattivare, per chi vuole il file di sottotitoli separato",
  );

  // 10) testi leggibili: la regola del progetto
  const smallest = await pg.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll('[data-testid="subs-panel"] button, [data-testid="subs-panel"] p, [data-testid="subs-panel"] span'),
    ).filter((node) => (node.textContent || "").trim().length > 0);
    return Math.min(...nodes.map((node) => parseFloat(getComputedStyle(node).fontSize)));
  });
  check(smallest >= 13, `nessun micro-testo nel pannello sottotitoli (minimo ${smallest}px)`);

  // 11) un file illeggibile non svuota il lavoro fatto
  const before = await pg.locator('[data-testid="subs-list"] > li').count();
  await pg.setInputFiles('[data-testid="subs-import"] input[type=file]', {
    name: "rotto.srt",
    mimeType: "text/plain",
    buffer: Buffer.from("questo non è un file di sottotitoli", "utf8"),
  });
  await pg.waitForFunction(
    () => (document.querySelector('[data-testid="subs-message"]')?.textContent || "").length > 0,
    undefined,
    { timeout: 10_000 },
  );
  check(
    (await pg.locator('[data-testid="subs-list"] > li').count()) === before,
    "un file illeggibile non cancella i sottotitoli già scritti",
  );
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
}

await browser.close();
console.log(`\n═══ ${total - failures.length}/${total} verifiche superate ═══`);
if (failures.length) {
  console.log("FALLITE:", failures.join(" | "));
  process.exit(1);
}
