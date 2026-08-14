// ─────────────────────────────────────────────────────────────────────────────
// LA SCORSA LATO BROWSER, E IL CANCELLO SUI BYTE DI CONTROLLO (voce 38).
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { describe, it } from "node:test";

import {
  accodaRisposta,
  apriRichiesta,
  azzeraSeCambiata,
  chiaveScorsa,
  scorsaIniziale,
  urlScorsa,
  type SchedaFeed,
} from "../src/features/social/scorsa-galleria";

const scheda = (n: string): SchedaFeed => ({ id: `d-${n}`, projectId: `p-${n}` });

describe("indirizzo: il cursore parte solo dove ha senso", () => {
  it("la prima pagina non lo manda mai: apre una scorsa nuova", () => {
    const url = urlScorsa({ tab: "scopri", pagina: 1, cursore: "v1.abc.def" });
    assert.ok(!url.includes("cursore="), url);
    assert.ok(url.includes("sort=quality"));
  });

  it("«Carica altro» su Scopri lo manda, identico a come è arrivato", () => {
    const c = "v1.0123456789abcdef0123456789abcdef.FIRMA-x_y";
    const url = urlScorsa({ tab: "scopri", pagina: 2, cursore: c });
    assert.ok(url.includes(`cursore=${encodeURIComponent(c)}`), url);
  });

  it("le altre schede non lo mandano: lì una scorsa non esiste", () => {
    for (const tab of ["esplora", "seguiti", "classifica"]) {
      const url = urlScorsa({ tab, pagina: 2, cursore: "v1.abc.def" });
      assert.ok(!url.includes("cursore="), `${tab}: ${url}`);
    }
  });

  it("senza cursore non si inventa un parametro vuoto", () => {
    assert.ok(!urlScorsa({ tab: "scopri", pagina: 2, cursore: null }).includes("cursore"));
  });
});

describe("chiave della domanda", () => {
  it("cambia con la scheda, la ricerca, la categoria e l'hashtag", () => {
    const base = chiaveScorsa("esplora", "mare", null, null);
    assert.notEqual(base, chiaveScorsa("scopri", "mare", null, null));
    assert.notEqual(base, chiaveScorsa("esplora", "monti", null, null));
    assert.notEqual(base, chiaveScorsa("esplora", "mare", "post", null));
    assert.notEqual(base, chiaveScorsa("esplora", "mare", null, "estate"));
  });

  it("non cambia per spazi o maiuscole: è la stessa domanda", () => {
    assert.equal(chiaveScorsa("esplora", "  Mare ", null, null), chiaveScorsa("esplora", "mare", null, null));
  });

  it("due domande diverse non possono collidere", () => {
    // Col separatore sbagliato «q=a b» e «q=a, kind=b» darebbero la stessa chiave.
    assert.notEqual(chiaveScorsa("esplora", "a b", null, null), chiaveScorsa("esplora", "a", "b", null));
  });
});

describe("accodamento", () => {
  const avvia = (chiave = "k") => scorsaIniziale(chiave);

  it("la pagina 1 sostituisce, la 2 accoda", () => {
    let stato = avvia();
    let { stato: s1, gettone: g1 } = apriRichiesta(stato);
    stato = accodaRisposta(s1, g1, 1, { data: [scheda("a"), scheda("b")], nextPage: 2, cursore: "C" });
    assert.deepEqual(stato.elementi.map((e) => e.projectId), ["p-a", "p-b"]);
    assert.equal(stato.cursore, "C");

    const { stato: s2, gettone: g2 } = apriRichiesta(stato);
    stato = accodaRisposta(s2, g2, 2, { data: [scheda("c")], nextPage: null, cursore: "C" });
    assert.deepEqual(stato.elementi.map((e) => e.projectId), ["p-a", "p-b", "p-c"]);
    assert.equal(stato.paginaSuccessiva, null);
  });

  it("un lavoro già presente non si accoda due volte", () => {
    let stato = avvia();
    const { stato: s1, gettone: g1 } = apriRichiesta(stato);
    stato = accodaRisposta(s1, g1, 1, { data: [scheda("a"), scheda("b")], nextPage: 2 });
    const { stato: s2, gettone: g2 } = apriRichiesta(stato);
    // La pagina 2 ripete «b»: è esattamente il difetto che il cursore deve
    // impedire lato server, e che qui non deve comunque arrivare allo schermo.
    stato = accodaRisposta(s2, g2, 2, { data: [scheda("b"), scheda("c")], nextPage: null });
    assert.deepEqual(stato.elementi.map((e) => e.projectId), ["p-a", "p-b", "p-c"]);
  });

  it("nemmeno dentro la stessa risposta", () => {
    const { stato, gettone } = apriRichiesta(avvia());
    const dopo = accodaRisposta(stato, gettone, 1, { data: [scheda("a"), scheda("a")] });
    assert.equal(dopo.elementi.length, 1);
  });

  it("una risposta vecchia arrivata tardi viene buttata", () => {
    let stato = avvia();
    const { stato: s1, gettone: vecchio } = apriRichiesta(stato);
    // Nel frattempo parte una seconda richiesta: il gettone avanza.
    const { stato: s2, gettone: nuovo } = apriRichiesta(s1);
    const conNuova = accodaRisposta(s2, nuovo, 1, { data: [scheda("nuovo")] });
    const conVecchia = accodaRisposta(conNuova, vecchio, 1, { data: [scheda("vecchio")] });
    assert.deepEqual(conVecchia.elementi.map((e) => e.projectId), ["p-nuovo"]);
  });

  it("una risposta senza cursore non cancella quello che avevamo", () => {
    let stato = avvia();
    const { stato: s1, gettone: g1 } = apriRichiesta(stato);
    stato = accodaRisposta(s1, g1, 1, { data: [scheda("a")], cursore: "C" });
    const { stato: s2, gettone: g2 } = apriRichiesta(stato);
    stato = accodaRisposta(s2, g2, 2, { data: [scheda("b")] });
    assert.equal(stato.cursore, "C");
  });

  it("dati malformati non fanno esplodere niente", () => {
    const { stato, gettone } = apriRichiesta(avvia());
    const dopo = accodaRisposta(stato, gettone, 1, {} as never);
    assert.deepEqual(dopo.elementi, []);
    assert.equal(dopo.paginaSuccessiva, null);
  });
});

describe("reset dichiarato dal server", () => {
  it("`resetScorsa` SOSTITUISCE la lista anche se era stata chiesta la pagina 2", () => {
    let stato = scorsaIniziale("k");
    const a = apriRichiesta(stato);
    stato = accodaRisposta(a.stato, a.gettone, 1, {
      data: [scheda("uno"), scheda("due")],
      nextPage: 2,
      cursore: "C1",
    });
    const b = apriRichiesta(stato);
    // Il server ha ricominciato: risponde con la pagina 1 di una fila nuova.
    stato = accodaRisposta(b.stato, b.gettone, 2, {
      data: [scheda("tre")],
      nextPage: 2,
      cursore: "C2",
      resetScorsa: true,
      paginaServita: 1,
    });
    // Col comportamento vecchio qui ci sarebbero tre elementi e il cursore C1.
    assert.deepEqual(stato.elementi.map((e) => e.projectId), ["p-tre"]);
    assert.equal(stato.cursore, "C2", "si adotta il cursore nuovo");
    assert.equal(stato.pagina, 1);
  });

  it("un ripiego cancella il cursore invece di conservarlo", () => {
    let stato = scorsaIniziale("k");
    const a = apriRichiesta(stato);
    stato = accodaRisposta(a.stato, a.gettone, 1, { data: [scheda("uno")], cursore: "C1" });
    const b = apriRichiesta(stato);
    // Via storica: nessun cursore, e la fila ricomincia.
    stato = accodaRisposta(b.stato, b.gettone, 2, {
      data: [scheda("due")],
      nextPage: 2,
      cursore: null,
      resetScorsa: true,
    });
    assert.deepEqual(stato.elementi.map((e) => e.projectId), ["p-due"]);
    assert.equal(stato.cursore, null, "rimandare un cursore appena rifiutato è un giro a vuoto");
  });

  it("senza reset la pagina 2 accoda normalmente e tiene il cursore", () => {
    let stato = scorsaIniziale("k");
    const a = apriRichiesta(stato);
    stato = accodaRisposta(a.stato, a.gettone, 1, { data: [scheda("uno")], nextPage: 2, cursore: "C1" });
    const b = apriRichiesta(stato);
    stato = accodaRisposta(b.stato, b.gettone, 2, { data: [scheda("due")], nextPage: null });
    assert.deepEqual(stato.elementi.map((e) => e.projectId), ["p-uno", "p-due"]);
    assert.equal(stato.cursore, "C1");
    assert.equal(stato.pagina, 2);
  });

  it("una pagina 1 in ripiego storico CANCELLA il cursore, al primo giro", () => {
    // Il caso: si stava scorrendo con un cursore valido, poi qualcosa cambia
    // (segreto tolto, rollout spento, guasto) e la pagina 1 torna dalla via
    // storica: `cursore: null`, e `resetScorsa: false` perche' nessun cursore
    // era stato mandato. Col comportamento di prima il cursore vecchio restava
    // e partiva verso la pagina 2 — un giro a vuoto garantito.
    let stato = scorsaIniziale("k");
    const a = apriRichiesta(stato);
    stato = accodaRisposta(a.stato, a.gettone, 1, {
      data: [scheda("uno")],
      nextPage: 2,
      cursore: "C1",
    });
    assert.equal(stato.cursore, "C1");

    const b = apriRichiesta(stato);
    stato = accodaRisposta(b.stato, b.gettone, 1, {
      data: [scheda("due")],
      nextPage: 2,
      cursore: null,
      resetScorsa: false,
    });
    assert.deepEqual(stato.elementi.map((e) => e.projectId), ["p-due"]);
    assert.equal(stato.cursore, null, "il cursore morto non deve sopravvivere a una pagina 1");
    assert.ok(
      !urlScorsa({ tab: "scopri", pagina: 2, cursore: stato.cursore }).includes("cursore="),
      "e non deve nemmeno partire verso la pagina 2",
    );
  });

  it("una risposta di reset arrivata tardi resta scartata", () => {
    let stato = scorsaIniziale("k");
    const a = apriRichiesta(stato);
    const b = apriRichiesta(a.stato);
    stato = accodaRisposta(b.stato, b.gettone, 1, { data: [scheda("nuovo")] });
    const dopo = accodaRisposta(stato, a.gettone, 2, {
      data: [scheda("vecchio")],
      resetScorsa: true,
    });
    assert.deepEqual(dopo.elementi.map((e) => e.projectId), ["p-nuovo"]);
  });
});

describe("azzeramento", () => {
  it("cambiando domanda si perde tutto, cursore compreso", () => {
    let stato = scorsaIniziale(chiaveScorsa("scopri", null, null, null));
    const { stato: s1, gettone } = apriRichiesta(stato);
    stato = accodaRisposta(s1, gettone, 1, { data: [scheda("a")], nextPage: 2, cursore: "C" });
    const dopo = azzeraSeCambiata(stato, chiaveScorsa("esplora", null, null, null));
    assert.deepEqual(dopo.elementi, []);
    assert.equal(dopo.cursore, null);
    assert.equal(dopo.pagina, 1);
    assert.equal(dopo.paginaSuccessiva, null);
  });

  it("il gettone NON torna indietro: le risposte in volo restano da buttare", () => {
    let stato = scorsaIniziale("a");
    const { stato: s1 } = apriRichiesta(stato);
    const dopo = azzeraSeCambiata(s1, "b");
    assert.equal(dopo.gettone, s1.gettone);
  });

  it("se la domanda è la stessa non si azzera niente", () => {
    const stato = scorsaIniziale("k");
    assert.equal(azzeraSeCambiata(stato, "k"), stato);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// IL CANCELLO: nessun byte di controllo nei sorgenti della voce 38.
// ═══════════════════════════════════════════════════════════════════════════
describe("sorgenti leggibili", () => {
  it("nessun byte di controllo nei file del feed", () => {
    // ⚠️ Non è una precauzione teorica: due volte, il 14/8, un byte NUL vero è
    // finito dentro una stringa al posto di un escape. È invisibile a diff e
    // revisione, e si scopre solo quando rompe qualcosa di lontano.
    const radici = [
      new URL("../src/lib/feed/", import.meta.url),
      new URL("../src/features/social/", import.meta.url),
    ];
    const colpevoli: string[] = [];
    let guardati = 0;
    for (const radice of radici) {
      for (const nome of readdirSync(radice)) {
        if (!nome.endsWith(".ts") && !nome.endsWith(".tsx")) continue;
        guardati += 1;
        const byte = readFileSync(new URL(nome, radice));
        for (const b of byte) {
          if (b < 32 && b !== 9 && b !== 10 && b !== 13) {
            colpevoli.push(`${nome} (byte ${b})`);
            break;
          }
        }
      }
    }
    // Senza questa riga un riconoscitore rotto non troverebbe niente e
    // scriverebbe verde: la verifica che passa per il motivo sbagliato.
    assert.ok(guardati >= 6, `file guardati: ${guardati}`);
    assert.deepEqual(colpevoli, []);
  });
});
