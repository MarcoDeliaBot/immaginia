// Prove delle AZIONI DI MODERAZIONE (31/7, voce 2 della coda).
//
// Il confine che Marco ha scritto e' doppio: «ogni azione dev'essere
// REVERSIBILE e lasciare scritto CHI l'ha presa». Qui si verifica che sia vero
// per costruzione e non per buona volonta' — cioe' che non esista nessun modo
// di limitare qualcuno perdendo chi l'ha deciso, e nessun modo di annullare
// cancellando la storia.
//
// E si verifica la cosa che fa un danno vero e silenzioso: **una sospensione
// che non scade**. «Sette giorni» che diventano «per sempre» non danno nessun
// errore, non compaiono in nessun log, e la persona semplicemente smette di
// tornare.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  AZIONI_MODERAZIONE,
  interpretaAzione,
  type RigaAzione,
} from "@/lib/server/moderazione";

const ORA = new Date("2026-07-31T12:00:00Z");
const fra = (giorni: number) =>
  new Date(ORA.getTime() + giorni * 24 * 60 * 60 * 1000);

const riga = (p: Partial<RigaAzione>): RigaAzione => ({
  azione: "limita",
  motivo: null,
  fino: null,
  attoreId: "marco",
  createdAt: ORA,
  ...p,
});

/**
 * Le righe di CODICE: i commenti citano le parole che stiamo cercando.
 *
 * ⚠️ I fine riga si normalizzano PRIMA: `social.ts` sta su disco con CRLF, e
 * una ricerca scritta con `\n` non trova niente. Non darebbe un errore
 * comprensibile — `indexOf` torna −1, `slice(-1)` torna l'ultimo carattere, e
 * una prova scritta con meno attenzione sarebbe diventata verde confrontando
 * due −1. Preso il 31/7, in questo stesso file.
 */
const codice = (p: string) =>
  readFileSync(p, "utf8")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((r) => !r.trim().startsWith("//") && !r.trim().startsWith("*"))
    .join("\n");

describe("le tre azioni, e nessuna quarta", () => {
  it("sono limita, sospendi e riabilita", () => {
    // Scritte per intero: aggiungerne una deve costare una riga QUI. Un'azione
    // di moderazione in piu' e' un potere in piu' su persone vere.
    assert.deepEqual([...AZIONI_MODERAZIONE], ["limita", "sospendi", "riabilita"]);
  });

  it("nessuna azione cancella un account", () => {
    // Il confine: reversibile. Una cancellazione non lo e', quindi non esiste.
    for (const a of AZIONI_MODERAZIONE) {
      assert.doesNotMatch(a, /cancella|elimina|delete|ban/, `«${a}» promette troppo`);
    }
  });
});

describe("lo stato si legge dall'ultima riga, e nient'altro", () => {
  it("nessuna riga: libero", () => {
    const s = interpretaAzione(undefined, ORA);
    assert.equal(s.bloccato, false);
    assert.equal(s.azione, null);
  });

  it("`limita` senza scadenza blocca, e resta finche' qualcuno non decide", () => {
    const s = interpretaAzione(riga({ azione: "limita", motivo: "spam" }), ORA);
    assert.equal(s.bloccato, true);
    assert.equal(s.motivo, "spam");
    assert.equal(s.fino, null);
  });

  it("⚠️ `riabilita` libera: l'annullamento e' una riga in piu', non una in meno", () => {
    // Se annullare cancellasse la riga precedente, fra sei mesi non si saprebbe
    // che quell'account era stato limitato ne' perche'. La reversibilita' e la
    // memoria sono la stessa scelta.
    const s = interpretaAzione(riga({ azione: "riabilita" }), ORA);
    assert.equal(s.bloccato, false);
  });

  it("⚠️ una sospensione SCADUTA non blocca piu', da sola", () => {
    // Il difetto silenzioso: «sette giorni» che diventano «per sempre» perche'
    // nessuno si e' ricordato di togliere il blocco.
    const s = interpretaAzione(riga({ azione: "sospendi", fino: fra(-1) }), ORA);
    assert.equal(s.bloccato, false, "una sospensione finita ieri blocca ancora");
  });

  it("una sospensione in corso blocca, e dice fino a quando", () => {
    const s = interpretaAzione(riga({ azione: "sospendi", fino: fra(7) }), ORA);
    assert.equal(s.bloccato, true);
    assert.equal(s.fino, fra(7).toISOString());
  });

  it("l'istante esatto della scadenza e' gia' libero, non ancora bloccato", () => {
    // Un bordo che vale un giorno intero se sbagliato al contrario.
    const s = interpretaAzione(riga({ azione: "sospendi", fino: ORA }), ORA);
    assert.equal(s.bloccato, false);
  });

  it("⚠️ chi ha deciso torna SEMPRE insieme allo stato", () => {
    // Uno stato senza padre e' un booleano che nessuno sa spiegare.
    const s = interpretaAzione(riga({ attoreId: "marco", motivo: "like finti" }), ORA);
    assert.equal(s.attoreId, "marco");
    assert.equal(s.motivo, "like finti");
    assert.equal(s.daQuando, ORA.toISOString());
  });

  it("legge una data sia come stringa sia come Date", () => {
    // Il driver puo' tornare l'una o l'altra a seconda della colonna: una
    // sospensione letta male e' una sospensione che non scade.
    const testo = interpretaAzione(
      riga({ azione: "sospendi", fino: fra(3).toISOString() }),
      ORA,
    );
    const data = interpretaAzione(riga({ azione: "sospendi", fino: fra(3) }), ORA);
    assert.equal(testo.bloccato, true);
    assert.deepEqual(testo, data);
  });
});

describe("il blocco sta sulla strada, non nell'interfaccia", () => {
  const social = codice("src/app/api/[[...route]]/social.ts");

  it("⚠️ pubblicare e commentare passano dal controllo", () => {
    // Un blocco che vale solo per i pulsanti non e' un blocco: chi apre le API
    // a mano deve trovare la stessa porta chiusa.
    assert.equal(
      (social.match(/statoModerazione\(/g) ?? []).length,
      2,
      "il controllo non e' su tutte e due le strade",
    );
    assert.match(social, /account-limitato/);
  });

  it("il rifiuto e' 403 e porta il motivo", () => {
    assert.match(social, /"account-limitato", motivo: moderazione\.motivo \}, 403/);
  });

  it("⚠️ il controllo viene PRIMA della scrittura, in tutte e due le rotte", () => {
    // Un controllo messo dopo la INSERT non e' un controllo: e' un messaggio
    // di errore su una cosa gia' successa. Qui si verifica l'ordine, che e'
    // l'unica parte che conta e l'unica che si puo' rompere spostando righe.
    const pubblica = social.slice(social.indexOf('"/publish/:projectId"'));
    const primaInsert = pubblica.indexOf('INSERT INTO "public_design"');
    const primoControllo = pubblica.indexOf("statoModerazione(");
    assert.ok(primoControllo >= 0 && primoControllo < primaInsert, "pubblica: controllo dopo la scrittura");

    const commenta = social.slice(social.indexOf('app.post(\n  "/comments/:designId"'));
    const insertCommento = commenta.indexOf('INSERT INTO "design_comment"');
    const controlloCommento = commenta.indexOf("statoModerazione(");
    assert.ok(
      controlloCommento >= 0 && controlloCommento < insertCommento,
      "commenta: controllo dopo la scrittura",
    );
  });
});

describe("il registro non si aggiorna: si aggiunge", () => {
  const mod = codice("src/lib/server/moderazione.ts");

  it("⚠️ non c'e' nessuna UPDATE e nessuna DELETE sulla tabella", () => {
    // E' tutta la reversibilita' e tutta la memoria, in una riga di prova.
    assert.doesNotMatch(mod, /UPDATE "moderation_action"/);
    assert.doesNotMatch(mod, /DELETE FROM "moderation_action"/);
    assert.match(mod, /INSERT INTO "moderation_action"/);
  });

  it("⚠️ non usa `= ANY(${array})`, che Drizzle rompe in silenzio", () => {
    // Fallirebbe sempre, il catch tornerebbe una mappa vuota, e la console
    // mostrerebbe LIBERI degli account sospesi. C'e' anche un budget che lo
    // vieta: questa prova e' la seconda rete.
    assert.doesNotMatch(mod, /=\s*ANY\(\$\{/);
    assert.match(mod, /sql\.join\(/);
  });

  it("cede APERTO quando il database non risponde, ed e' scritto perche'", () => {
    // Cedere chiuso vorrebbe dire bloccare tutti a database irraggiungibile —
    // e, prima della migrazione, bloccare tutti punto.
    const conCommenti = readFileSync("src/lib/server/moderazione.ts", "utf8");
    assert.match(conCommenti, /cede «?APERTO»?|si cede \*\*aperto\*\*/i);
    assert.match(mod, /catch \{\s*return LIBERO;/);
  });
});

describe("la migrazione", () => {
  const mig = readFileSync("src/lib/server/admin-migrations.ts", "utf8");

  it("e' una tabella NUOVA: `user` non viene toccata", () => {
    // Sta in CLAUDE.md: il login non deve mai dipendere da una colonna appena
    // aggiunta. Una moderazione che rompe l'accesso e' un autogol completo.
    assert.match(mig, /CREATE TABLE IF NOT EXISTS "moderation_action"/);
    assert.doesNotMatch(mig, /ALTER TABLE "user"[\s\S]{0,80}"sospeso/);
  });

  it("ha l'indice della domanda che si fa a ogni pubblicazione", () => {
    assert.match(mig, /"moderation_action" \("userId", "createdAt" DESC\)/);
  });

  it("compare in MIGRATED_TABLES, o dopo il deploy non si verifica", () => {
    assert.match(mig, /"moderation_action",/);
  });
});
