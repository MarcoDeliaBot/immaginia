import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  COSTI_STIMATI_EURO,
  costoStimatoEuro,
  decidiTetto,
} from "@/features/ai/tetto";
import { fraseRipiegoTetto } from "@/lib/frasi-generazione";
import {
  eseguiConTetto,
  type DipendenzeTetto,
} from "@/lib/server/tetto-ai";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 93 — IL TETTO DI USO EQUO, PROVATO CONTRO UN FORNITORE FINTO.
//
// I criteri della voce, uno per prova:
//  1. il CONTEGGIO: il premium si conta dopo il successo; il gratuito non
//     consuma quota (costa zero);
//  2. il TETTO: viene dalla configurazione che gli arriva in mano (qui è
//     iniettata — nel vivo la legge `limiti-piani`, voce 133, pannello Admin,
//     senza rilascio), e alla soglia si scende al gratuito;
//  3. IL RIPIEGO: al tetto il fornitore a pagamento NON viene chiamato,
//     l'utente riceve il risultato del gratuito e la risposta dice perché;
//  4. IL CANCELLO È SUL SERVER: la decisione sta in `lib/server/`, e i motori
//     le arrivano come funzioni — il fornitore finto di queste prove è lo
//     stesso identico contratto che il fornitore vero dovrà avere.
// ─────────────────────────────────────────────────────────────────────────────

describe("decidiTetto — la decisione pura", () => {
  it("sotto il tetto si va sul premium", () => {
    assert.equal(decidiTetto(40, 100), "premium");
  });
  it("alla soglia si scende al gratuito: il tetto è un tetto", () => {
    assert.equal(decidiTetto(100, 100), "gratuito");
  });
  it("sopra il tetto, gratuito", () => {
    assert.equal(decidiTetto(140, 100), "gratuito");
  });
  it("tetto a zero: sempre gratuito (un piano senza AI non chiama mai il fornitore)", () => {
    assert.equal(decidiTetto(0, 0), "gratuito");
  });
});

describe("costoStimatoEuro — quanto costa, derivato dal conteggio", () => {
  it("le stime del documento dei costi, moltiplicate per le operazioni", () => {
    // Il conto del documento: 80 immagini FLUX.2 pro + 30 scontorni PhotoRoom
    assert.equal(costoStimatoEuro({ "generate-image": 80, "remove-bg": 30 }), 1.8);
  });
  it("la trascrizione è self-hosted e non pesa sul conto (voce 256)", () => {
    assert.equal(COSTI_STIMATI_EURO["trascrivi-audio"], 0);
    assert.equal(costoStimatoEuro({ "trascrivi-audio": 1000 }), 0);
  });
  it("nessun consumo: zero euro", () => {
    assert.equal(costoStimatoEuro({}), 0);
  });
});

// ── il fornitore finto: lo stesso contratto del fornitore vero ──

interface Finte {
  premiumChiamate: number;
  gratuitoChiamate: number;
  segni: number;
}

const banco = (tetto: number, usate: number) => {
  const f: Finte = { premiumChiamate: 0, gratuitoChiamate: 0, segni: 0 };
  const deps: DipendenzeTetto = {
    pianoDi: async () => "pro",
    tettoDi: async () => tetto,
    usateDi: async () => usate,
    segna: async () => {
      f.segni += 1;
    },
  };
  const premium = async () => {
    f.premiumChiamate += 1;
    return "immagine-premium";
  };
  const gratuito = async () => {
    f.gratuitoChiamate += 1;
    return "immagine-gratuita";
  };
  return { f, deps, premium, gratuito };
};

describe("eseguiConTetto — il cancello sul server, col fornitore finto", () => {
  it("sotto il tetto: premium risponde, viene contata DOPO il successo, nessun ripiego", async () => {
    const { f, deps, premium, gratuito } = banco(100, 40);
    const esito = await eseguiConTetto({
      userId: "u1",
      operazione: "generate-image",
      premium,
      gratuito,
      deps,
    });
    assert.equal(esito.motore, "premium");
    assert.equal(esito.ripiego, false);
    assert.equal(esito.dato, "immagine-premium");
    assert.equal(esito.costoStimatoEuro, 0.015);
    assert.equal(f.premiumChiamate, 1);
    assert.equal(f.gratuitoChiamate, 0);
    assert.equal(f.segni, 1, "il consumo va segnato, una volta");
  });

  it("AL TETTO: il fornitore a pagamento non è chiamato neppure una volta", async () => {
    const { f, deps, premium, gratuito } = banco(100, 100);
    const esito = await eseguiConTetto({
      userId: "u1",
      operazione: "generate-image",
      premium,
      gratuito,
      deps,
    });
    assert.equal(f.premiumChiamate, 0, "al tetto il fornitore costoso non vede la richiesta");
    assert.equal(f.gratuitoChiamate, 1);
    assert.equal(esito.motore, "gratuito");
    assert.equal(esito.ripiego, true);
    assert.equal(esito.motivo, "tetto-di-uso");
    assert.equal(esito.dato, "immagine-gratuita");
    assert.equal(esito.costoStimatoEuro, undefined, "il gratuito non costa: niente costo segnalato");
    assert.equal(f.segni, 0, "il gratuito non consuma la quota a pagamento");
  });

  it("il premium che fallisce propaga l'errore: nessun secondo costo nascosto", async () => {
    const { f, deps, gratuito } = banco(100, 40);
    await assert.rejects(
      eseguiConTetto({
        userId: "u1",
        operazione: "generate-image",
        premium: async () => {
          throw new Error("fornitore giù");
        },
        gratuito,
        deps,
      }),
      /fornitore giù/,
    );
    assert.equal(f.gratuitoChiamate, 0, "il ripiego silenzioso sarebbe un secondo costo");
    assert.equal(f.segni, 0, "un fallimento non si conta come consumo");
  });

  it("il conto illeggibile non blocca nessuno: fail-open, come casa vuole", async () => {
    const { f, premium, gratuito } = banco(100, 40);
    const esito = await eseguiConTetto({
      userId: "u1",
      operazione: "generate-image",
      premium,
      gratuito,
      deps: {
        pianoDi: async () => "pro",
        tettoDi: async () => {
          throw new Error("database giù");
        },
        usateDi: async () => {
          throw new Error("database giù");
        },
        segna: async () => {},
      },
    });
    assert.equal(esito.motore, "premium");
    assert.equal(esito.ripiego, false);
    assert.equal(f.premiumChiamate, 1);
  });
});

describe("la frase del ripiego — l'utente sa perché", () => {
  it("dice il motore, il tetto e quando torna: onesta, non un errore", () => {
    const frase = fraseRipiegoTetto();
    assert.ok(frase.includes("gratuito"), "deve dire che risponde il motore gratuito");
    assert.ok(frase.includes("tetto"), "deve dire il perché: il tetto di uso equo");
    assert.ok(frase.includes("mese"), "deve dire quando torna: il mese si rinnova");
  });
});
