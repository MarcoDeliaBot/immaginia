// ─────────────────────────────────────────────────────────────────────────────
// LA BUILD, COL TETTO DELL'HEAP DICHIARATO NEL SUO PUNTO SOLO (voce 195, 126).
//
// `npm run build` era `next build` nudo: su questa macchina muore per heap una
// volta su due, e chi guarda vede un rosso che non è del codice. Qui la build
// parte col tetto che la casa ha già dichiarato — importato da
// `check-build-warnings.mjs`, che ne è l'UNICO punto (47: `TETTO_HEAP_BUILD_MB`
// = 6144). Niente `build:dichiarato` in più, niente secondo numero: due tetti
// che un giorno divergono sono due numeri che non significano niente.
//
// ── PERCHÉ UN PROCESSO `node` E NON `NODE_OPTIONS` ──
// Il flag viaggia negli argomenti del processo che lancia `next build`, non
// nell'ambiente: un `NODE_OPTIONS` esportato qui verrebbe ereditato da ogni
// figlio di questo script — e l'ambiente non è il posto di un tetto.
//
// ── VERCEL ──
// Vercel esegue `npm run build`: il flag è innocuo dove la memoria avanza, e
// dove non avanza la firma qui sotto racconta il vero invece di un rosso finto.
//
// ── COSA NON FA ──
// Non ripete i controlli sui warning: quelli restano nel cancello
// (`check-build-warnings.mjs`), che di questo file legge il tetto — un punto
// solo, in due direzioni.
// ─────────────────────────────────────────────────────────────────────────────
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { firmaOom, TETTO_HEAP_BUILD_MB } from "./check-build-warnings.mjs";

const QUI = dirname(fileURLToPath(import.meta.url));
const RADICE = join(QUI, "..");
const NEXT = join(RADICE, "node_modules", "next", "dist", "bin", "next");

/** Il comando della build: il tetto come PRIMO argomento di node. */
export const comandoBuild = () => ({
  eseguibile: process.execPath,
  argomenti: [`--max-old-space-size=${TETTO_HEAP_BUILD_MB}`, NEXT, "build"],
});

/** L'uscita, col racconto del crollo quando il crollo c'è stato. */
export const esci = ({ codice, segnale, uscita }) => {
  if (codice === 0) process.exit(0);
  if (firmaOom(uscita) || segnale === "SIGSEGV" || codice === 134 || codice === 139) {
    console.error(
      "\n⚠ IL BUILD È CADUTO PER MEMORIA — NON è un errore del codice. " +
        `Il tetto è in UN punto solo: TETTO_HEAP_BUILD_MB = ${TETTO_HEAP_BUILD_MB} in scripts/check-build-warnings.mjs.`,
    );
  }
  process.exit(codice ?? 139);
};

const principale = () =>
  new Promise((risolvi) => {
    if (!existsSync(NEXT)) {
      console.error(`✗ next non trovato in ${NEXT}: node_modules è montato?`);
      process.exit(1);
    }
    const { eseguibile, argomenti } = comandoBuild();
    const figlio = spawn(eseguibile, argomenti);
    // Si stampa MENTRE si cattura (lo stesso che fa il cancello): il build
    // vivo si vede, e la firma del crollo resta leggibile per il racconto.
    let uscita = "";
    const raccogli = (pezzo) => {
      const testo = String(pezzo);
      uscita += testo;
      if (uscita.length > 400_000) uscita = uscita.slice(-200_000);
      process.stdout.write(testo);
    };
    figlio.stdout.on("data", raccogli);
    figlio.stderr.on("data", raccogli);
    figlio.on("close", (codice, segnale) => risolvi({ codice, segnale, uscita }));
  });

// Invocato direttamente: builda. Importato dalla prova: decide la prova.
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  principale().then(esci);
} else {
  console.log("· build.mjs importato: la build non parte da qui.");
}
