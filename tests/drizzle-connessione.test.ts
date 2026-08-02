// Prove della connessione al database (2/8) — i TRE casi, non due.
//
// ⚠️ IL DIFETTO CHE CHIUDONO. Il ripiego del build usava `??`, che guarda solo
// null e undefined: una stringa VUOTA gli passava davanti e arrivava a
// `neon()`, che rispondeva «Perhaps an environment variable has not been set?»
// — mandando a cercare una variabile che c'era. E' successo il 2/8 sul primo
// deployment del sito di prova, ed e' costato cinque ipotesi sbagliate prima
// che qualcuno misurasse.
//
// ⚠️ E LA COSA CHE NON DEVE CAMBIARE. Il caso «assente» deve continuare a
// usare il ripiego: la CI non passa nessuna DATABASE_URL, quindi quel percorso
// regge OGNI build del progetto. Una correzione che lo togliesse spegnerebbe
// la CI per riparare un messaggio.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { risolviConnessione } from "@/db/drizzle";

const RIPIEGO = "postgresql://build:build@127.0.0.1:5432/immaginia";
const VERA = "postgresql://utente:segreto@ep-esempio.eu-central-1.aws.neon.tech/db";

describe("1 · assente: il ripiego del build resta intatto", () => {
  it("undefined torna la URL di ripiego, senza lanciare", () => {
    assert.equal(risolviConnessione(undefined), RIPIEGO);
  });

  it("⚠️ e la CI dipende da questo: non passa nessuna DATABASE_URL", () => {
    // Se un giorno questo caso lanciasse, ogni build della CI diventerebbe
    // rossa — e non per un difetto del prodotto.
    assert.doesNotThrow(() => risolviConnessione(undefined));
  });
});

describe("2 · presente ma vuota: si ferma, e dice cos'e'", () => {
  it("stringa vuota: lancia", () => {
    assert.throws(() => risolviConnessione(""));
  });

  it("soli spazi: lancia (`.trim()` la riduce a vuota)", () => {
    assert.throws(() => risolviConnessione("   "));
    assert.throws(() => risolviConnessione("\t\n "));
  });

  it("⚠️ il messaggio distingue «vuota» da «non impostata»", () => {
    // E' tutta la correzione. Un messaggio che dice «forse non e' impostata»
    // manda a cercare nel posto sbagliato: la variabile c'e'.
    try {
      risolviConnessione("");
      assert.fail("doveva lanciare");
    } catch (e) {
      const m = e instanceof Error ? e.message : String(e);
      assert.match(m, /VUOTA/);
      assert.match(m, /Non è «non impostata»/);
      assert.match(m, /Production o Preview/);
    }
  });

  it("⚠️ e NON ripiega: una configurazione vuota non deve far passare la build", () => {
    // Il contrario — sostituire `??` con `||` — farebbe compilare e pubblicare
    // un sito senza database, con la build verde. Un verde che nasconde una
    // configurazione rotta e' peggio di un rosso che la nomina.
    assert.throws(() => risolviConnessione(""), /VUOTA/);
  });
});

describe("3 · valida: niente cambia", () => {
  it("torna esattamente la stringa data", () => {
    assert.equal(risolviConnessione(VERA), VERA);
  });

  it("gli spazi ai bordi si tolgono, come prima", () => {
    assert.equal(risolviConnessione(`  ${VERA}  `), VERA);
  });

  it("non lancia, e non ripiega", () => {
    assert.doesNotThrow(() => risolviConnessione(VERA));
    assert.notEqual(risolviConnessione(VERA), RIPIEGO);
  });
});
