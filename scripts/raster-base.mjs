// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 423 — IL COMANDO DICHIARATO DI AGGIORNAMENTO BASE.
//
//   npm run raster:base -- <id>
//
// Ritolla UNA pagina, mostra il diff a pixel contro la base vecchia (prima di
// sovrascriverla: mai silenzioso), poi riscrive la base. Il manifesto resta
// fermo (pagina/viewport/tema non cambiano); la data si aggiorna.
//
// ⚠️ È un gesto DICHIARATO: finisce nel diff del commit con le nuove basi —
// chi lo lancia sta promettendo «il cambiamento era voluto».
// ⚠️ Lo schermo vale dove girano font e anti-aliasing: il cancello ufficiale
// è il box Linux; su Windows il diff può mentire.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn, execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { chromium } from "playwright";
import sharp from "sharp";

import { confrontaRaw } from "./raster-confronta.mjs";

const RADICE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASI = path.join(RADICE, "tests", "raster-basi");
const PORTA = Number(process.env.RASTER_PORTA || 3199);

const id = process.argv[2];
if (!id) {
  console.error("uso: npm run raster:base -- <id>   (gli id sono nel manifesto)");
  process.exit(1);
}

const manifestoPath = path.join(BASI, "manifesto.json");
const manifesto = JSON.parse(readFileSync(manifestoPath, "utf8"));
const base = manifesto.find((b) => b.id === id);
if (!base) {
  console.error(`id «${id}» non è nel manifesto. Id noti: ` + manifesto.map((b) => b.id).join(", "));
  process.exit(1);
}

const percorsoBase = path.join(BASI, id + ".png");
const vecchia = existsSync(percorsoBase) ? sharp(readFileSync(percorsoBase)) : null;

// ⚠️ Windows: spawn("npx") non risolve npx.cmd — il binario locale di Next.
const binario = process.platform === "win32"
  ? path.join(RADICE, "node_modules", "next", "dist", "bin", "next")
  : "npx";
const argomenti = process.platform === "win32"
  ? ["start", "-p", String(PORTA)]
  : ["next", "start", "-p", String(PORTA)];
const server = spawn(process.execPath, [binario, ...argomenti], { cwd: RADICE, stdio: "ignore" });
const aspetta = async (url, tentativi = 40) => {
  for (let i = 0; i < tentativi; i++) {
    try {
      const r = await fetch(url);
      if (r.status < 500) return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
};

const BASE = `http://localhost:${PORTA}`;
if (!(await aspetta(BASE))) {
  console.error("il server non si è mai visto");
  process.exit(1);
}

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pagina = await browser.newPage({ viewport: { width: 1280, height: 900 } });
await pagina.context().addCookies([{ name: "immaginia.tema", value: "giorno", url: BASE }]);
await pagina.goto(BASE + base.pagina, { waitUntil: "load", timeout: 60_000 });
await pagina.evaluate(() => document.fonts.ready);
await pagina.waitForTimeout(1_500);
const png = await pagina.screenshot({ fullPage: false, animations: "disabled" });
await browser.close();
try {
  if (process.platform === "win32") {
    execSync("taskkill /PID " + server.pid + " /T /F", { stdio: "ignore" });
  } else {
    server.kill("SIGKILL");
  }
} catch {}

if (vecchia) {
  const [a, b] = await Promise.all([
    sharp(png).raw().toBuffer({ resolveWithObject: true }),
    vecchia.raw().toBuffer({ resolveWithObject: true }),
  ]);
  // sharp impacchetta le dimensioni in `info` (stesso appiattimento della gate).
  const A = { width: a.info.width, height: a.info.height, data: a.data };
  const B = { width: b.info.width, height: b.info.height, data: b.data };
  const esito = confrontaRaw(A, B);
  console.log(
    `diff contro la base vecchia: ${esito.diversi}/${esito.totale} pixel diversi (${((esito.diversi / esito.totale) * 100).toFixed(3)}%), zona: x ${esito.bbox?.x ?? "-"}-${esito.bbox?.finoAX ?? "-"}, y ${esito.bbox?.y ?? "-"}-${esito.bbox?.finoAY ?? "-"}`,
  );
} else {
  console.log("base nuova: non c'era una versione precedente");
}

writeFileSync(percorsoBase, png);
base.data = new Date().toISOString().slice(0, 10);
writeFileSync(manifestoPath, JSON.stringify(manifesto, null, 2) + "\n");
console.log(`base «${id}» rigenerata (${png.length} byte) — il diff del commit è la promessa visiva.`);
