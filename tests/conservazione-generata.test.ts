// ─────────────────────────────────────────────────────────────────────────────
// LA DIFFERENZA FRA «NON PREVISTO» E «ROTTO» (voce 131, 13/8).
//
// Queste prove guardano l'unica cosa che questo modulo decide: **chi merita un
// avviso e una riprova, e chi non deve vedere niente**. È la decisione che vale
// soldi in tutte e due le direzioni — tacere a un abbonato vuol dire non
// mantenere una promessa venduta; parlare a chi usa il piano gratuito vuol dire
// raccontargli un guasto che non c'è, e mandarlo a rigenerare (cioè a pagare
// una seconda operazione) per un problema che non esiste.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  chiaveConservazioneValida,
  conservazionePubblica,
  motivoDaErrore,
  siPuoRiprovare,
  type EsitoConservazione,
} from "../src/lib/conservazione-generata";

const CHIAVE = "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70";
/** Il gettone opaco che il server firma: qui basta che sia una stringa. */
const RICEVUTA = "cGF5bG9hZA.ZmlybWE";

describe("che cosa esce dalla rotta, per ciascuno dei quattro esiti", () => {
  it("conservata: non esce NIENTE, perché l'indirizzo sta già in `tenuta`", () => {
    const esito: EsitoConservazione = { stato: "conservata", indirizzo: "/api/files/x.png" };
    assert.equal(conservazionePubblica(esito, RICEVUTA), undefined);
    assert.equal(siPuoRiprovare(esito), false);
  });

  it("⚠️ non prevista: si dice, ma NON si offre nessuna riprova", () => {
    // È il difetto che questa voce non deve introdurre. Chi usa il piano
    // gratuito non ha mai comprato la conservazione: un pulsante «riprova»
    // davanti a lui prometterebbe una cosa che non succederà mai, e un cartello
    // rosso racconterebbe un guasto dove c'è solo un piano diverso.
    const pubblica = conservazionePubblica({ stato: "non-prevista" }, RICEVUTA);
    assert.equal(pubblica?.stato, "non-prevista");
    assert.equal(pubblica?.ricevuta, undefined);
    assert.equal(pubblica?.motivo, undefined);
    assert.equal(siPuoRiprovare({ stato: "non-prevista" }), false);
  });

  it("non autorizzata: stessa regola, nessuna riprova", () => {
    const pubblica = conservazionePubblica({ stato: "non-autorizzata" }, RICEVUTA);
    assert.equal(pubblica?.stato, "non-autorizzata");
    assert.equal(pubblica?.ricevuta, undefined);
    assert.equal(siPuoRiprovare({ stato: "non-autorizzata" }), false);
  });

  it("fallita: esce il motivo E la chiave con cui ripetere lo stesso salvataggio", () => {
    const esito: EsitoConservazione = { stato: "fallita", motivo: "spazio-pieno" };
    const pubblica = conservazionePubblica(esito, RICEVUTA);
    assert.equal(pubblica?.stato, "fallita");
    assert.equal(pubblica?.motivo, "spazio-pieno");
    // ⚠️ **La ricevuta è l'offerta.** Il browser non deve dedurre da uno stato
    // se può riprovare: gli si dà un gettone firmato, o non gliela si dà. E
    // dalla ricevuta non può fabbricarne un'altra (15/8).
    assert.equal(pubblica?.ricevuta, RICEVUTA);
    assert.equal(siPuoRiprovare(esito), true);
  });

  it("la riprova si offre in UNO solo dei quattro esiti, e questo lo conta", () => {
    const tutti: EsitoConservazione[] = [
      { stato: "conservata", indirizzo: "/api/files/x.png" },
      { stato: "non-prevista" },
      { stato: "non-autorizzata" },
      { stato: "fallita", motivo: "imprevisto" },
    ];
    const conRiprova = tutti.filter((e) => conservazionePubblica(e, RICEVUTA)?.ricevuta);
    assert.equal(conRiprova.length, 1);
    assert.equal(conRiprova[0].stato, "fallita");
  });
});

describe("da che cosa è fallita: il motivo si legge, non si indovina", () => {
  // ⚠️ Si guarda il campo `motivo` di `StorageBloccato`, mai il testo del
  // messaggio: riconoscere una frase smette di funzionare il giorno in cui
  // qualcuno la riscrive meglio, e lo fa in silenzio.
  const bloccato = (motivo: string) =>
    Object.assign(new Error("qualunque frase, e non deve contare"), {
      name: "StorageBloccato",
      motivo,
    });

  for (const [dentro, atteso] of [
    ["utente", "spazio-pieno"],
    ["globale", "spazio-pieno"],
    ["bloccato", "spazio-sospeso"],
    ["classA", "spazio-sospeso"],
    ["classB", "spazio-sospeso"],
    ["contatore-irraggiungibile", "spazio-non-risponde"],
    ["contatore", "spazio-non-disponibile"],
  ] as const) {
    it(`«${dentro}» → «${atteso}»`, () => {
      assert.equal(motivoDaErrore(bloccato(dentro)), atteso);
    });
  }

  it("⚠️ «non risponde» NON è «pieno»: sono due attese diverse", () => {
    // Un tetto pieno dura fino al rinnovo del mese; un singhiozzo del database
    // dura secondi. Accorparli manderebbe chi guarda i registri a cercare un
    // problema di spazio dove c'è un problema di rete.
    assert.notEqual(
      motivoDaErrore(bloccato("contatore-irraggiungibile")),
      motivoDaErrore(bloccato("utente")),
    );
  });

  it("un errore qualunque è «imprevisto», non uno dei motivi noti", () => {
    assert.equal(motivoDaErrore(new Error("boom")), "imprevisto");
    assert.equal(motivoDaErrore(null), "imprevisto");
    assert.equal(motivoDaErrore(undefined), "imprevisto");
    assert.equal(motivoDaErrore("stringa"), "imprevisto");
    // Un oggetto che si SPACCIA per StorageBloccato senza avere un motivo
    // utilizzabile non deve poter scegliere la categoria.
    assert.equal(motivoDaErrore({ name: "StorageBloccato" }), "imprevisto");
    assert.equal(motivoDaErrore({ name: "StorageBloccato", motivo: "inventato" }), "imprevisto");
  });
});

describe("la chiave della riprova torna da fuori, quindi si controlla", () => {
  it("⚠️ CONTROLLO POSITIVO: una chiave vera passa", () => {
    // Senza questa riga la prova qui sotto sarebbe verde anche con una regola
    // che rifiuta tutto — cioè con la riprova spenta per sempre e nessuno che
    // se ne accorge.
    const vera = crypto.randomUUID();
    assert.equal(chiaveConservazioneValida(vera), vera);
  });

  it("e una scritta in maiuscolo torna in minuscolo, non rifiutata", () => {
    const vera = crypto.randomUUID();
    assert.equal(chiaveConservazioneValida(vera.toUpperCase()), vera);
    assert.equal(chiaveConservazioneValida(`  ${vera}  `), vera);
  });

  it("⚠️ un percorso non è una chiave: finisce nel nome di un file", () => {
    // Da questa chiave discende `generate/<utente>/<chiave>.png`. Accettare
    // qualunque stringa vorrebbe dire lasciare scrivere `../` nel percorso di
    // un oggetto del nostro bucket.
    assert.equal(chiaveConservazioneValida("../../altro/file"), null);
    assert.equal(chiaveConservazioneValida("6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70/../x"), null);
    assert.equal(chiaveConservazioneValida("chiave con spazi"), null);
  });

  it("una chiave vuota non è una chiave", () => {
    // Due richieste diverse che mandassero `""` verrebbero prese per la stessa,
    // e la seconda si porterebbe via il file della prima.
    assert.equal(chiaveConservazioneValida(""), null);
    assert.equal(chiaveConservazioneValida("   "), null);
    assert.equal(chiaveConservazioneValida(undefined), null);
    assert.equal(chiaveConservazioneValida(null), null);
    assert.equal(chiaveConservazioneValida(42), null);
    assert.equal(chiaveConservazioneValida({}), null);
  });

  it("e nemmeno una quasi-chiave", () => {
    assert.equal(chiaveConservazioneValida("6c7f2f7a5f5b4a5e9f1a2b3c4d5e6f70"), null);
    assert.equal(chiaveConservazioneValida("6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f7"), null);
    assert.equal(chiaveConservazioneValida("6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f700"), null);
    assert.equal(chiaveConservazioneValida("zzzzzzzz-5f5b-4a5e-9f1a-2b3c4d5e6f70"), null);
  });
});
