import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CREDITI_PER_OPERAZIONE,
  COSTI_STIMATI_EURO,
  creditiDi,
  decidiTetto,
  EURO_PER_CREDITO,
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

describe("creditiDi — il peso della quota, derivato dal listino (lettera 421)", () => {
  it("la tavola dei crediti: ceil(euro / 0,015), per eccesso", () => {
    assert.equal(EURO_PER_CREDITO, 0.015, "la tariffa decisa da Marco il 18/9");
    const attesi: Record<string, number> = {
      "vettoriale": 6,
      "outpaint": 4,
      "livelli": 4,
      "voce": 3,
      "schizzo": 2,
      "remove-bg": 2,
      "generate-image": 1,
      "magic-eraser": 1,
      "ingrandisci": 1,
      "segmenta": 1, // 0,0008 € ma il per eccesso la porta a 1: sovrastima ~19×, dichiarata
      "trascrivi-audio": 0,
      "traduzione-immagine": 0,
      "canvas-ai": 0,
    };
    for (const [op, credito] of Object.entries(attesi)) {
      assert.equal(CREDITI_PER_OPERAZIONE[op as keyof typeof CREDITI_PER_OPERAZIONE], credito, `peso di ${op}`);
    }
  });

  it("il MINIMO-1 è legge: nessuna operazione a consumo vale 0 crediti", () => {
    for (const [op, euro] of Object.entries(COSTI_STIMATI_EURO)) {
      if (euro > 0) {
        assert.ok(
          CREDITI_PER_OPERAZIONE[op as keyof typeof CREDITI_PER_OPERAZIONE] >= 1,
          `${op} costa ${euro} € e non può valere 0 crediti`,
        );
      }
    }
  });

  it("il conto in crediti: 80 immagini + 30 scontorni = 80×1 + 30×2", () => {
    assert.equal(creditiDi({ "generate-image": 80, "remove-bg": 30 }), 140);
  });
  it("la trascrizione vale 0 crediti (il freno 500/giorno la ferma, non la quota)", () => {
    assert.equal(COSTI_STIMATI_EURO["trascrivi-audio"], 0);
    assert.equal(creditiDi({ "trascrivi-audio": 1000 }), 0);
  });
  it("nessun consumo: zero crediti", () => {
    assert.equal(creditiDi({}), 0);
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
    assert.equal(esito.crediti, 1, "generate-image vale 1 credito");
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
    assert.equal(esito.crediti, undefined, "il gratuito non pesa: nessun credito segnalato");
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
