// ─────────────────────────────────────────────────────────────────────────────
// «ACCETTATO» NON È «RIFIUTATO» — e la differenza vale una generazione pagata.
//
// La prova che conta è una sola, ed è un numero che deve restare ZERO: il
// fornitore accetta il lavoro (submit 2xx), poi qualcosa si rompe, e il ripiego
// NON deve partire.
//
// ⚠️ Un file che pretende zero è debole se non si è visto lo stesso contatore
// arrivare a uno. Per questo la prima prova è quella opposta — submit 402, il
// ripiego parte — e la seconda è quella vera.
// ─────────────────────────────────────────────────────────────────────────────

import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { ottieniImmagine } from "@/lib/server/genera-immagine";
import {
  CODICI_DI_RIFIUTO,
  TRACCIA_VUOTA,
  classificaFallimento,
  osservaSubmit,
  ripiegoConsentito,
  type MotivoFallimento,
} from "@/lib/server/fallimento-fornitore";
import { FAL, rigaDiEventoAmbiguo } from "@/lib/fornitori-immagine";

const BYTE = { dati: Buffer.from("finti byte"), type: "image/png" };

/** Le due fonti con la spia sul ripiego, e il motivo dichiarato da fuori. */
const banco = (motivo: MotivoFallimento) => {
  const chiamate = { principale: 0, ripiego: 0 };
  const fonti = {
    principale: async () => {
      chiamate.principale += 1;
      throw new Error("il fornitore non ha prodotto niente");
    },
    ripiego: async () => {
      chiamate.ripiego += 1;
      return BYTE;
    },
    motivoDelFallimento: () => motivo,
  };
  return { fonti, chiamate };
};

// ═══ 1. IL CONTROLLO POSITIVO: il contatore sa arrivare a uno ══════════════
describe("il ripiego parte quando il fornitore ha rifiutato senza accettare", () => {
  it("submit 402 (crediti finiti): mai-partita, e il ripiego consegna", async () => {
    const { fonti, chiamate } = banco("mai-partita");
    const esito = await ottieniImmagine(fonti);
    assert.equal(chiamate.ripiego, 1, "il contatore sa arrivare a uno");
    assert.equal(esito.stato, "ottenuta");
    assert.equal(esito.stato === "ottenuta" ? esito.da : "", "ripiego");
  });
});

// ═══ 2. LA PROVA CHE COSTA: accettato, poi rotto, zero Space ═══════════════
describe("accettato il lavoro, nessuna seconda generazione", () => {
  it("submit 2xx e poi errore: ZERO chiamate allo Space", async () => {
    const { fonti, chiamate } = banco("esito-ambiguo");
    const esito = await ottieniImmagine(fonti);
    assert.equal(
      chiamate.ripiego,
      0,
      "il lavoro può esistere ed essere già pagato: non se ne genera un secondo",
    );
    assert.equal(esito.stato, "nessuna-immagine");
    assert.equal(
      esito.stato === "nessuna-immagine" ? esito.motivo : "",
      "esito-ambiguo",
    );
  });

  it("un osservatore che solleva non apre una spesa", async () => {
    const chiamate = { ripiego: 0 };
    const esito = await ottieniImmagine({
      principale: async () => {
        throw new Error("caduto");
      },
      ripiego: async () => {
        chiamate.ripiego += 1;
        return BYTE;
      },
      motivoDelFallimento: () => {
        throw new Error("l'osservatore è rotto");
      },
    });
    assert.equal(chiamate.ripiego, 0, "di fronte all'ignoto non si spende");
    assert.equal(
      esito.stato === "nessuna-immagine" ? esito.motivo : "",
      "esito-ambiguo",
    );
  });
});

// ═══ 2-bis. I MODI DI ROMPERSI DOPO L'ACCETTAZIONE, uno per uno ═══════════
//
// Sono tutti lo stesso caso per il classificatore — submit 2xx, poi qualcosa —
// e li si scrive lo stesso separati, perché la prova è anche il posto dove è
// documentato CHE COSA sta coprendo. Un elenco di nomi si rilegge; un commento
// che dice «e altri casi simili» no.
describe("dopo l'accettazione, ogni modo di rompersi vale zero Space", () => {
  const MODI = [
    "l'attesa del risultato scade",
    "l'interrogazione dello stato risponde 500",
    "lo scaricamento dell'immagine fallisce",
    "il corpo arriva malformato",
    "la richiesta viene annullata (abort)",
    "un errore che non sappiamo leggere",
  ];

  for (const modo of MODI) {
    it(`${modo}: il ripiego resta a ZERO`, async () => {
      const chiamate = { ripiego: 0 };
      const esito = await ottieniImmagine({
        principale: async () => {
          throw new Error(modo);
        },
        ripiego: async () => {
          chiamate.ripiego += 1;
          return BYTE;
        },
        // Il submit è andato: 202 accettato. Tutto ciò che viene dopo non
        // cambia il fatto che un lavoro esiste e può essere già pagato.
        motivoDelFallimento: () =>
          classificaFallimento({ submitPartiti: 1, codiceDelPrimoSubmit: 202 }),
      });
      assert.equal(chiamate.ripiego, 0);
      assert.equal(esito.stato, "nessuna-immagine");
    });
  }
});

// ═══ 3. La tabella del classificatore ══════════════════════════════════════
describe("dalla traccia al motivo", () => {
  it("nessun submit partito: non esiste nessun lavoro", () => {
    assert.equal(classificaFallimento(TRACCIA_VUOTA), "mai-partita");
  });

  it("i codici di rifiuto sono un ELENCO CHIUSO, non «tutto il 4xx»", () => {
    assert.deepEqual([...CODICI_DI_RIFIUTO], [400, 401, 402, 403, 422, 429]);
    for (const codice of CODICI_DI_RIFIUTO) {
      assert.equal(
        classificaFallimento({ submitPartiti: 1, codiceDelPrimoSubmit: codice }),
        "mai-partita",
        `${codice} è un rifiuto detto prima della coda`,
      );
    }
  });

  it("⚠️ i 4xx che NON sono un rifiuto restano ambigui", () => {
    // 404: non distinguibile da uno stato che non c'è più.
    // 408: l'attesa scaduta è l'ambiguità in persona.
    // 409 / 425 / 499: dicono del viaggio, niente della coda.
    for (const codice of [404, 408, 409, 425, 499]) {
      assert.equal(
        classificaFallimento({ submitPartiti: 1, codiceDelPrimoSubmit: codice }),
        "esito-ambiguo",
        `${codice} non autorizza una seconda generazione`,
      );
    }
  });

  it("⚠️ più di un submit è ambiguo: uno può essere stato accettato", () => {
    // Il client ufficiale riprova da solo. Col secondo submit, il codice del
    // PRIMO racconta la storia sbagliata — e sarebbe quella che fa spendere.
    for (const codice of [402, 429, 200, null]) {
      assert.equal(
        classificaFallimento({ submitPartiti: 2, codiceDelPrimoSubmit: codice }),
        "esito-ambiguo",
        `due submit col primo a ${codice} restano ambigui`,
      );
    }
  });

  it("il submit ha risposto 2xx: il lavoro è accettato, l'esito è ignoto", () => {
    for (const codice of [200, 201, 202]) {
      assert.equal(
        classificaFallimento({ submitPartiti: 1, codiceDelPrimoSubmit: codice }),
        "esito-ambiguo",
        `${codice} vuol dire accettato`,
      );
    }
  });

  it("⚠️ un 5xx NON è un rifiuto: può aver accettato e poi essere caduto", () => {
    for (const codice of [500, 502, 503, 504]) {
      assert.equal(
        classificaFallimento({ submitPartiti: 1, codiceDelPrimoSubmit: codice }),
        "esito-ambiguo",
        `${codice} sta con gli ambigui`,
      );
    }
  });

  it("il submit non ha risposto affatto: ambiguo, non «mai partito»", () => {
    assert.equal(
      classificaFallimento({ submitPartiti: 1, codiceDelPrimoSubmit: null }),
      "esito-ambiguo",
      "è partito qualcosa e non sappiamo com'è finita",
    );
  });

  it("una sola domanda, scritta una volta sola", () => {
    assert.equal(ripiegoConsentito("mai-partita"), true);
    assert.equal(ripiegoConsentito("esito-ambiguo"), false);
  });
});

// ═══ 4. L'osservatore, senza rete ══════════════════════════════════════════
describe("l'osservatore vede il submit e nient'altro", () => {
  const risposta = (codice: number) =>
    new Response("{}", { status: codice, headers: { "content-type": "application/json" } });

  it("una GET non è un submit: la risoluzione del fornitore non conta", async () => {
    const o = osservaSubmit(async () => risposta(200));
    await o.fetch("https://huggingface.co/api/models/x");
    assert.deepEqual(o.traccia(), TRACCIA_VUOTA);
    assert.equal(classificaFallimento(o.traccia()), "mai-partita");
  });

  it("un POST è un submit, e se ne tiene il codice", async () => {
    const o = osservaSubmit(async () => risposta(402));
    await o.fetch("https://router.huggingface.co/fal-ai/x", { method: "POST" });
    assert.deepEqual(o.traccia(), { submitPartiti: 1, codiceDelPrimoSubmit: 402 });
    assert.equal(classificaFallimento(o.traccia()), "mai-partita");
  });

  it("⚠️ un POST che muore in volo resta contato, col codice a null", async () => {
    const o = osservaSubmit(async () => {
      throw new Error("attesa scaduta");
    });
    await assert.rejects(() =>
      o.fetch("https://router.huggingface.co/fal-ai/x", { method: "POST" }),
    );
    assert.deepEqual(o.traccia(), { submitPartiti: 1, codiceDelPrimoSubmit: null });
    assert.equal(
      classificaFallimento(o.traccia()),
      "esito-ambiguo",
      "contarlo dopo la risposta lo chiamerebbe «mai partito»: è il caso peggiore",
    );
  });

  it("il codice è quello del PRIMO submit, non dell'ultimo", async () => {
    let n = 0;
    const o = osservaSubmit(async () => risposta(n++ === 0 ? 200 : 500));
    await o.fetch("https://r/x", { method: "POST" });
    await o.fetch("https://r/x", { method: "POST" });
    assert.equal(o.traccia().codiceDelPrimoSubmit, 200);
    assert.equal(classificaFallimento(o.traccia()), "esito-ambiguo");
  });

  it("il metodo si legge anche da una Request, non solo da init", async () => {
    const o = osservaSubmit(async () => risposta(403));
    await o.fetch(new Request("https://r/x", { method: "POST" }));
    assert.equal(o.traccia().submitPartiti, 1);
  });
});

// ═══ 5. L'evento tecnico non può perdere niente ════════════════════════════
describe("l'evento dell'esito ambiguo", () => {
  // ⚠️ Non si controlla «non contiene il testo della richiesta»: si controlla
  // che la riga combaci con una forma CHIUSA. Un divieto per elenco dimentica
  // sempre qualcosa; una forma chiusa non lascia spazio a niente di libero.
  const FORMA =
    /^\[immagini\] esito=ambiguo fornitore=[a-z0-9-]+ modello=[\w./-]+ chiesta=\d+x\d+ submit=\d+ codice=(\d+|nessuna-risposta) nota=[a-z-]+$/;

  it("combacia con una forma chiusa, campo per campo", () => {
    const riga = rigaDiEventoAmbiguo(FAL, { width: 1216, height: 688 }, {
      submitPartiti: 1,
      codiceDelPrimoSubmit: 200,
    });
    assert.match(riga, FORMA);
  });

  it("anche quando il submit non ha risposto", () => {
    const riga = rigaDiEventoAmbiguo(FAL, { width: 896, height: 1184 }, {
      submitPartiti: 1,
      codiceDelPrimoSubmit: null,
    });
    assert.match(riga, FORMA);
    assert.match(riga, /codice=nessuna-risposta/);
  });

  it("porta ciò con cui si riconcilia una fattura", () => {
    const riga = rigaDiEventoAmbiguo(FAL, { width: 1184, height: 896 }, {
      submitPartiti: 1,
      codiceDelPrimoSubmit: 202,
    });
    assert.match(riga, /fornitore=fal-ai/);
    assert.match(riga, /modello=black-forest-labs\/FLUX\.1-schnell/);
    assert.match(riga, /chiesta=1184x896/);
    assert.match(riga, /submit=1/);
  });

  it("la forma sa vedere: una riga con del testo libero non combacia", () => {
    // Il controllo positivo del filtro. Se questo caso passasse, i tre qui
    // sopra sarebbero verdi per il motivo sbagliato.
    assert.doesNotMatch(
      "[immagini] esito=ambiguo fornitore=fal-ai modello=m chiesta=1x1 submit=1 " +
        "codice=200 nota=x prompt=un gatto sul divano",
      FORMA,
    );
  });
});
