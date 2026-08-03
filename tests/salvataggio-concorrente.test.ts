// ⚠️ LA GUARDIA CHE NON DEVE MAI BLOCCARE UN SALVATAGGIO (2/8).
//
// `PATCH /api/projects/:id` non aveva nessun controllo di concorrenza: chi
// scriveva per ultimo vinceva, anche portando un documento letto un'ora prima.
// ⚠️ Attenzione a una deduzione che sembrava ovvia: che aprire un progetto lo
// riscriva sempre (`loadFromJSON` → `object:added` → `save()`). La catena
// esiste, ma la misura in browser (3/8) dice zero salvataggi all'apertura —
// dentro `save()` una guardia si ferma prima. Il difetto della concorrenza
// resta comunque, e non dipende da quella deduzione.
//
// ⚠️ IL VINCOLO CHE VIENE PRIMA DEL DIFETTO. Il repository ha già una
// cicatrice: la prima versione della protezione delle immagini rifiutava il
// salvataggio e «Marco si è ritrovato il progetto di sola lettura». Queste
// prove esistono soprattutto per una cosa: dimostrare che un difetto QUI può
// costare al massimo un giro di rete, mai una modifica persa.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ConflittoDiSalvataggio,
  decidiSulConflitto,
  eConflitto,
  riferimentoInMillisecondi,
} from "@/features/editor/utils/salvataggio-concorrente";

describe("⚠️ davanti a un riferimento strano si fa da parte, non blocca", () => {
  it("assente, vuoto o nullo → nessun controllo", () => {
    // `null` significa «scrivi come si è sempre fatto». È la proprietà che
    // rende impossibile a questa funzione di rendere un progetto di sola
    // lettura: se non capisce, non pretende.
    for (const grezzo of [undefined, null, ""]) {
      assert.equal(riferimentoInMillisecondi(grezzo), null);
    }
  });

  it("una data che non è una data → nessun controllo", () => {
    for (const grezzo of ["non-una-data", "2026-13-45T99:99:99Z", NaN]) {
      assert.equal(riferimentoInMillisecondi(grezzo), null);
    }
  });

  it("una data vera → i suoi millisecondi", () => {
    const iso = "2026-08-02T14:30:00.123Z";
    assert.equal(riferimentoInMillisecondi(iso), Date.parse(iso));
    assert.equal(riferimentoInMillisecondi(new Date(iso)), Date.parse(iso));
    assert.equal(riferimentoInMillisecondi(Date.parse(iso)), Date.parse(iso));
  });

  it("⚠️ i millisecondi sopravvivono al giro completo", () => {
    // Il valore fa: database → Date → JSON (ISO) → Date → confronto. Se i
    // millisecondi si perdessero da qualche parte, il confronto lato server
    // fallirebbe SEMPRE e nessuno riuscirebbe più a salvare. Qui si misura
    // che il giro è fedele.
    const partenza = new Date("2026-08-02T14:30:00.457Z");
    const dopoIlGiro = riferimentoInMillisecondi(
      JSON.parse(JSON.stringify({ updatedAt: partenza })).updatedAt,
    );
    assert.equal(dopoIlGiro, partenza.getTime());
  });
});

describe("chi vince quando due scritture si incontrano", () => {
  it("⚠️ niente da annullare = niente da difendere: si arrende", () => {
    // Se non c'è nulla da annullare, l'utente non ha cambiato niente: quel
    // salvataggio riporta indietro il documento appena letto. Insistere
    // vorrebbe dire cancellare la scrittura di un altro per riscrivere quello
    // che avevamo letto PRIMA che lui arrivasse.
    assert.equal(decidiSulConflitto(true), "abbandona");
  });

  it("⚠️ un disegno vero insiste: la persona batte l'automazione", () => {
    // La scelta è fra perdere il lavoro di chi sta disegnando e perdere quello
    // di un'automazione, che può rifarlo. Vince la persona — e lo si dice.
    assert.equal(decidiSulConflitto(false), "riprova");
  });
});

describe("il conflitto è un tipo, non una stringa da cercare", () => {
  it("si riconosce senza guardare il messaggio", () => {
    // Chi scrivesse `err.message.includes("conflitto")` firmerebbe un difetto
    // che si sveglia il giorno in cui quel messaggio viene tradotto.
    const c = new ConflittoDiSalvataggio("2026-08-02T14:30:00.123Z");
    assert.ok(eConflitto(c));
    assert.ok(!eConflitto(new Error("conflitto")));
    assert.ok(!eConflitto(null));
    assert.ok(!eConflitto("conflitto"));
  });

  it("porta con sé il riferimento aggiornato del server", () => {
    // È ciò che permette al client di riprovare invece di ripetere lo stesso
    // errore all'infinito.
    const iso = "2026-08-02T14:30:00.123Z";
    assert.equal(new ConflittoDiSalvataggio(iso).updatedAt, Date.parse(iso));
  });

  it("⚠️ e resta usabile anche se il server non lo manda", () => {
    // Un conflitto senza riferimento non deve far esplodere niente: il client
    // riparte da `null`, cioè da «scrivi senza controllo». Di nuovo: il caso
    // degenere non può bloccare il salvataggio.
    assert.equal(new ConflittoDiSalvataggio(null).updatedAt, null);
    assert.equal(new ConflittoDiSalvataggio(undefined).updatedAt, null);
  });
});
