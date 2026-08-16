// ─────────────────────────────────────────────────────────────────────────────
// VOCE 158 — la porta d'ingresso pubblica esiste ed è onesta.
//
// Il byte-check della conversione vera sta nelle unitarie (audio-export):
// nessuna prova automatica esegue ffmpeg.wasm davvero, ed è lo stesso limite
// dichiarato dalla voce 6. Qui si verifica ciò che si vede: la pagina c'è, è
// nella sitemap (altrimenti i motori non la trovano: era metà del difetto),
// il selettore MP3/WV funziona e i limiti sono scritti.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });

// la sitemap la dice, non la pagina: se manca lì, i motori non la trovano
const sitemap = await pg.request.get(BASE_URL + "/sitemap.xml");
const xml = await sitemap.text();
check(xml.includes("/converti-video-audio"), "la sitemap contiene /converti-video-audio");

await pg.goto(BASE_URL + "/converti-video-audio", { waitUntil: "networkidle" });

check((await pg.locator('[data-testid="convertitore-audio"]').count()) === 1, "la pagina dello strumento c'è");
check((await pg.locator('[data-testid="vva-formati"]').count()) === 1, "il selettore dei formati c'è");
check((await pg.locator('[data-testid="vva-mp3"]').count()) === 1, "il bottone MP3 c'è");
check((await pg.locator('[data-testid="vva-wav"]').count()) === 1, "il bottone WAV c'è");

const premutoPrima = await pg.getAttribute('[data-testid="vva-mp3"]', "aria-pressed");
await pg.click('[data-testid="vva-wav"]');
const premutoDopo = await pg.getAttribute('[data-testid="vva-wav"]', "aria-pressed");
check(premutoPrima === "true" && premutoDopo === "true", `la scelta del formato cambia davvero (${premutoPrima} → ${premutoDopo})`);

check((await pg.locator('[data-testid="vva-converti"]').count()) === 1, "il pulsante Converti c'è");
check(
  (await pg.locator('[data-testid="vva-converti"]').isDisabled()) === true,
  "senza un file caricato il pulsante è spento, non finge",
);
check((await pg.locator('[data-testid="vva-limiti"]').count()) === 1, "i limiti sono scritti in pagina");

await browser.close();
console.log(
  fallite.length === 0
    ? "\n═══ VOCE 158: la porta d'ingresso esiste, in sitemap, onesta ═══"
    : "\n═══ VOCE 158: FALLITE " + fallite.length + " ═══",
);
if (fallite.length > 0) {
  console.log("FALLITE:", fallite.join(" · "));
  process.exit(1);
}
