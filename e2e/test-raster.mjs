// ─────────────────────────────────────────────────────────────────────────────
// VOCE 122 — IL CONFRONTO RASTER DIVENTA UN CANCELLO PERMANENTE (17/8).
//
// Durante le migrazioni Admin il confronto fra il rendering di prima e di
// dopo fu fatto a mano, una volta. Qui diventa permanente: le superfici
// stabili del sito vengono ritratte e confrontate con le basi salvate nel
// repository (e2e/raster-basi/). Se un pixel cambia oltre la tolleranza, la
// prova è ROSSA — e chi ha cambiato il rendering decide: se era voluto,
// rigenera le basi con AGGIORNA_BASI=1 e il diff delle immagini si vede nel
// commit; se non era voluto, ha appena trovato una regressione visiva prima
// dei visitatori.
//
// ── PERCHE' QUESTE SUPERFICI ──
// Solo pagine STABILI: niente dati del database, niente orologi, niente
// animazioni. Una base che cambia da sola per motivi vivi non è una base.
//
// ── ZERO DIPENDENZE NUOVE ──
// Il confronto pixel lo fa sharp, che è già nel progetto: due PNG grezzi
// affiancati riga per riga. Nessun pixelmatch, nessun pacchetto nuovo.
//
// ⚠️ DETERMINISMO: le basi valgono sulla macchina Linux delle prove (font e
// anti-aliasing identici a ogni corsa). Su un'altra macchina la prova può
// dare falsi positivi: va letta dove gira, non ovunque.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import sharp from "sharp";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

import { BASE_URL } from "./e2e-base.mjs";

const AGGIORNA = process.env.AGGIORNA_BASI === "1";
const CARTELLA = new URL("./raster-basi/", import.meta.url).pathname;
const TOLLERANZA = 0.002; // frazione di pixel diversi concessa: ~0,2%

const SUPERFICI = [
  { nome: "accesso", url: "/sign-in" },
  { nome: "prezzi", url: "/prezzi" },
  { nome: "termini", url: "/termini" },
  { nome: "strumento-audio", url: "/converti-video-audio" },
];

const pixelDiversi = async (a, b) => {
  const [ra, rb] = await Promise.all([a, b].map((x) => x.raw().toBuffer({ resolveWithObject: true })));
  if (ra.info.width !== rb.info.width || ra.info.height !== rb.info.height) {
    return { diversi: Infinity, totale: ra.info.width * ra.info.height };
  }
  const A = ra.data, B = rb.data;
  let diversi = 0;
  const totale = ra.info.width * ra.info.height;
  for (let i = 0; i < A.length; i += 4) {
    if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2]) diversi++;
  }
  return { diversi, totale };
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });

if (!existsSync(CARTELLA)) mkdirSync(CARTELLA, { recursive: true });

const fallite = [];
const check = (ok, msg) => {
  console.log(ok ? "  OK" : "  FAIL", msg);
  if (!ok) fallite.push(msg);
};

for (const s of SUPERFICI) {
  await pg.goto(`${BASE_URL}${s.url}`, { waitUntil: "load", timeout: 60_000 });
  await pg.waitForTimeout(1500); // font e modello di contenuto a posto
  const png = await pg.screenshot({ fullPage: false, animations: "disabled" });
  const percorso = CARTELLA + s.nome + ".png";

  if (AGGIORNA || !existsSync(percorso)) {
    writeFileSync(percorso, png);
    console.log(`  ${AGGIORNA ? "aggiornata" : "creata"} la base di ${s.nome} (${png.length} byte)`);
    continue;
  }

  const { diversi, totale } = await pixelDiversi(
    sharp(png),
    sharp(readFileSync(percorso)),
  );
  const frazione = diversi / totale;
  check(
    frazione <= TOLLERANZA,
    `${s.nome}: ${diversi}/${totale} pixel diversi (frazione ${(frazione * 100).toFixed(3)}%, concessa ${(TOLLERANZA * 100).toFixed(1)}%)`,
  );
}

await browser.close();

if (AGGIORNA) {
  console.log("\n═══ BASI RIGENERATE: guardale nel diff del commit, sono la tua promessa visiva ═══");
  process.exit(0);
}
console.log(
  fallite.length === 0
    ? `\n═══ VOCE 122: ${SUPERFICI.length} superfici identiche alle basi ═══`
    : `\n═══ VOCE 122: ${fallite.length} superfici cambiate — voluto? AGGIORNA_BASI=1 e mostrale nel diff. Non voluto? Regressione trovata ═══`,
);
if (fallite.length) process.exit(1);
