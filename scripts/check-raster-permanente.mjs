// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 423 (voce 122) — IL RASTER DIVENTA CANCELLO, con le quattro
// decisioni di Marco del 18/9: le pagine sono quelle delle basi esistenti,
// il confronto gira come cancello (qui e in CI), la tolleranza è lo 0,1%,
// le basi stanno nel repository (tests/raster-basi/ + manifesto.json).
//
// Ricostruito dallo stampo del 17/8 (663b89b0, poi ritirato in b7def10d),
// con le differenze che la lettera chiede:
//   · le basi vivono in tests/raster-basi/ con UN MANIFESTO per ciascuna
//     (pagina, viewport, tema, data, perché esiste);
//   · la tolleranza è lo 0,1% (0,001) e il rapporto dice QUALE ZONA è
//     diversa (bounding box dei pixel che differiscono), non solo il conteggio;
//   · il comando `npm run raster:base -- <id>` (scripts/raster-base.mjs)
//     rigenera UNA base mostrando il diff: mai silenzioso, mai in Automatico.
//
// ⚠️ DETERMINISMO (lo scriveva già lo stampo): le basi valgono dove girano
// font e anti-aliasing — il cancello ufficiale è il box Linux; su Windows la
// prova può dare falsi positivi e lo dichiara chi la lancia.
//
// ⚠️ ZERO CODICE DI PRODOTTO: nessun file in src/ è toccato da questo
// script. Se una pagina non è renderizzabile da headless, fermati e dillo.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn, execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import sharp from "sharp";

const RADICE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASI = path.join(RADICE, "tests", "raster-basi");
const PORTA = Number(process.env.RASTER_PORTA || 3199);
const TOLLERANZA = 0.001; // 0,1% dei pixel può differire (decisione 3 di Marco)

const MANIFESTO = JSON.parse(readFileSync(path.join(BASI, "manifesto.json"), "utf8"));

import { confrontaRaw } from "./raster-confronta.mjs";

// ── IL SERVER DI PRODUZIONE, gestito dal cancello stesso ────────────────────
const aspettaServer = async (url, tentativi = 40) => {
  for (let i = 0; i < tentativi; i++) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
};

let server = null;
const avviaServer = () => {
  console.log(`  avvio di produzione su :${PORTA} (build esistente, niente DB)`);
  // ⚠️ Windows: spawn("npx") non risolve npx.cmd — si passa dal cmd locale
  // di Next (node node_modules/next/dist/bin/next), come fa il collaudo 120.
  const binario = process.platform === "win32"
    ? path.join(RADICE, "node_modules", "next", "dist", "bin", "next")
    : "npx";
  const argomenti = process.platform === "win32"
    ? ["start", "-p", String(PORTA)]
    : ["next", "start", "-p", String(PORTA)];
  server = spawn(process.execPath, [binario, ...argomenti], {
    cwd: RADICE,
    stdio: "ignore",
  });
};

const smontaServer = () => {
  if (!server) return;
  try {
    // Windows non conosce pkill: il segnale passa dal tree del processo.
    if (process.platform === "win32") {
      execSync("taskkill /PID " + server.pid + " /T /F", { stdio: "ignore" });
    } else {
      server.kill("SIGKILL");
    }
  } catch {}
};

// ── LA GATE ─────────────────────────────────────────────────────────────────
const falliti = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

try {
  avviaServer();
  const BASE = `http://127.0.0.1:${PORTA}`;
  if (!(await aspettaServer(BASE))) {
    console.error("il server di produzione non si è mai visto: la gate non può girare senza build (npm run build prima)");
    process.exit(1);
  }

  const pagina = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  // Tema FISSO (decisione 4 di casa: le basi sono di giorno): niente negotiator.
  await pagina.context().addCookies([{ name: "immaginia.tema", value: "giorno", url: BASE }]);

  for (const base of MANIFESTO) {
    const percorsoBase = path.join(BASI, base.id + ".png");
    if (!existsSync(percorsoBase)) {
      falliti.push(`${base.id}: base MANCANTE (${percorsoBase}) — rigenera con npm run raster:base -- ${base.id}`);
      continue;
    }
    await pagina.goto(BASE + base.pagina, { waitUntil: "load", timeout: 60_000 });
    await pagina.evaluate(() => document.fonts.ready);
    await pagina.waitForTimeout(1_500); // font e modello di contenuto a posto
    const png = await pagina.screenshot({ fullPage: false, animations: "disabled" });

    const [attuale, originale] = await Promise.all([
      sharp(png).raw().toBuffer({ resolveWithObject: true }),
      sharp(readFileSync(percorsoBase)).raw().toBuffer({ resolveWithObject: true }),
    ]);
    // sharp impacchetta le dimensioni in `info`: si appiattisce per il confronto.
    const { diversi, totale, bbox } = confrontaRaw(
      { width: attuale.info.width, height: attuale.info.height, data: attuale.data },
      { width: originale.info.width, height: originale.info.height, data: originale.data },
    );
    const frazione = diversi / totale;
    const zona = bbox
      ? `zona diversa: x ${bbox.x}-${bbox.finoAX}, y ${bbox.y}-${bbox.finoAY}`
      : "nessuna zona";
    const ok = frazione <= TOLLERANZA;
    if (!ok) falliti.push(`${base.id}: ${diversi}/${totale} pixel (${(frazione * 100).toFixed(3)}%) — ${zona}`);
    console.log(
      `  ${ok ? "PASS" : "FAIL"} ${base.pagina} [${base.id}]: ${diversi}/${totale} pixel (${(frazione * 100).toFixed(3)}% ≤ ${(TOLLERANZA * 100).toFixed(1)}%) — ${zona}`,
    );
  }
} finally {
  await browser.close();
  smontaServer();
}

console.log(
  falliti.length === 0
    ? `\n═══ VOCE 122: ${MANIFESTO.length} superfici identiche alle basi (tolleranza ${(TOLLERANZA * 100).toFixed(1)}%) ═══`
    : `\n═══ VOCE 122: ${falliti.length} superfici cambiate oltre lo 0,1% — voluto? npm run raster:base -- <id> e mostra il diff. Non voluto? Regressione visiva trovata ═══`,
);
for (const f of falliti) console.error("FAIL · " + f);
if (falliti.length) process.exit(1);
