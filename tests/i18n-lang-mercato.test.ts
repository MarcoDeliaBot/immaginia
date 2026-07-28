import assert from "node:assert/strict";
import test from "node:test";

import { LANDING_LOCALES } from "@/lib/landing-locales";

// ─────────────────────────────────────────────────────────────────────────────
// Questa prova sorveglia una scorciatoia, e va letta sapendo quale.
//
// `allineaLangDelDocumento` (in `src/lib/i18n/index.ts`) deve lasciar stare il
// `lang` del documento sulle landing di mercato, dove la lingua la decide
// l'indirizzo e non chi guarda. Per farlo NON importa l'elenco dei mercati —
// costerebbe 1,2 KB nel pacchetto dell'editor — ma controlla se il valore
// scritto dal server contiene un TRATTINO.
//
// Funziona solo finché regge questa invariante: le lingue dell'interfaccia sono
// codici secchi, i mercati hanno lingua e paese. Se un giorno qualcuno
// aggiunge una lingua `pt-BR` all'interfaccia, o un mercato con codice secco,
// la scorciatoia smette di distinguerli — e le pagine tradotte tornano ad
// annunciare la lingua sbagliata a chi usa un lettore di schermo, in silenzio.
// Di silenzioso, dopo questa prova, non c'è più niente.
// ─────────────────────────────────────────────────────────────────────────────

/** Le 32 lingue dell'interfaccia, copiate dal tipo `Lang`. */
const LINGUE_INTERFACCIA = [
  "en", "it", "es", "fr", "de", "pt", "nl", "pl",
  "ro", "el", "sv", "cs", "sq", "fi", "ru", "be",
  "uk", "hu", "bg", "ca", "eu", "da",
  "hr", "et", "ga", "lv", "lt", "mt", "sk", "sl", "no", "is",
];

test("ogni mercato dichiara lingua E paese: il trattino c'è sempre", () => {
  const codici = Object.values(LANDING_LOCALES).map((m) => m.language);
  assert.ok(codici.length > 0, "l'elenco dei mercati non è vuoto");
  for (const codice of codici) {
    assert.ok(
      codice.includes("-"),
      `il mercato "${codice}" non ha il trattino: i18n/index.ts lo scambierebbe per una pagina normale e ne sovrascriverebbe il lang`,
    );
  }
});

test("nessuna lingua dell'interfaccia ha il trattino", () => {
  for (const lingua of LINGUE_INTERFACCIA) {
    assert.ok(
      !lingua.includes("-"),
      `la lingua "${lingua}" ha un trattino: i18n/index.ts la scambierebbe per un mercato e non allineerebbe più il lang su /dashboard`,
    );
  }
});

test("le due tabelle non si sovrappongono", () => {
  const mercati = new Set<string>(Object.values(LANDING_LOCALES).map((m) => m.language));
  for (const lingua of LINGUE_INTERFACCIA) {
    assert.equal(mercati.has(lingua), false, lingua);
  }
});
