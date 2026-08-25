// ─────────────────────────────────────────────────────────────────────────────
// IL CANCELLO DELLA PAGINA PUBBLICA DEI LAVORI (25/8)
//
// Rigenera IN MEMORIA quello che genera-lavori-pubblici.mjs scriverebbe e lo
// confronta col disco: se divergono, qualcuno ha toccato a mano un file
// derivato, oppure ROADMAP.md è andato avanti e la pagina è rimasta indietro.
// In entrambi i casi la pagina pubblica sta per mentire, e la corsa si ferma.
// È la stessa forma del controllo che protegge docs/DOVE-SIAMO.md.
//
// In coda, la difesa in profondità sul contenuto: la voce 215 (o qualunque
// difetto di sicurezza aperto), i nomi, gli hash e gli importi non devono
// stare nei testi generati NEMMENO se il filtro a monte cambiasse.
// ─────────────────────────────────────────────────────────────────────────────

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  costruisciLavoriPubblici,
  testoFileGenerato,
  aggiornaContenuti,
  PERCORSO_GENERATO,
  PERCORSO_CONTENUTI,
  PERCORSO_TESTI,
} from "./genera-lavori-pubblici.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const leggi = (p) => readFileSync(path.join(root, p), "utf8");

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

let dati = null;
try {
  dati = costruisciLavoriPubblici(
    leggi("ROADMAP.md"),
    JSON.parse(leggi(PERCORSO_TESTI)),
  );
} catch (errore) {
  check(false, `la costruzione dei lavori pubblici riesce (${errore.message})`);
}

if (dati) {
  check(
    leggi(PERCORSO_GENERATO) === testoFileGenerato(dati),
    `${PERCORSO_GENERATO} coincide con la rigenerazione in memoria (se no: npm run lavori:pubblici)`,
  );
  const contenutiSuDisco = leggi(PERCORSO_CONTENUTI);
  check(
    contenutiSuDisco === aggiornaContenuti(contenutiSuDisco, dati),
    `le liste generate dentro ${PERCORSO_CONTENUTI} coincidono con la rigenerazione (se no: npm run lavori:pubblici)`,
  );

  // ── Difesa in profondità sul contenuto pubblicato ─────────────────────────
  const testi = [
    ...dati.consegne.flatMap((c) => [c.en, c.it]),
    ...dati.inCorso.en, ...dati.inCorso.it,
    ...dati.prossimi.en.flatMap((r) => [r.title, r.text]),
    ...dati.prossimi.it.flatMap((r) => [r.title, r.text]),
  ].join("\n");
  check(
    !dati.consegne.some((c) => c.id === "215"),
    "la voce 215 (sicurezza) non è fra le consegne pubblicate",
  );
  check(
    !/\b(marco|delia|zcode|qwen|claude|codex|gemini)\b/i.test(testi),
    "nessun nome di persona o agente nei testi pubblicati",
  );
  check(
    !/\b(?=[0-9a-f]*\d)[0-9a-f]{7,40}\b/.test(testi),
    "nessun hash di commit nei testi pubblicati",
  );
  check(
    !/(€|stripe|serverplan|\b[0-9]{1,3}(?:\.[0-9]{1,3}){3}\b)/i.test(testi),
    "nessun importo, fornitore di pagamento o indirizzo nei testi pubblicati",
  );
  check(
    dati.consegne.length > 0 && dati.consegne.every((c) => c.en && c.it),
    `ogni consegna pubblicata ha il testo in tutte e due le lingue (${dati.consegne.length} consegne)`,
  );
}

console.log(
  `\n${failures.length ? "✗" : "✓"} lavori pubblici: ${total - failures.length}/${total}`,
);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
