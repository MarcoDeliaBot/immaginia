// ─────────────────────────────────────────────────────────────────────────────
// «UNA VOLTA CHE I BYTE CI SONO, NIENTE PUÒ FAR PARTIRE UNA SECONDA
// GENERAZIONE» (voce 106, terza revisione Codex del 12/8).
//
// È l'invariante che costa soldi veri, e prima era garantito soltanto dal fatto
// che tre funzioni diverse, in tre file diversi, ingoiavano ogni errore. Qui si
// prova per quello che è: si **conta** quante volte il ripiego viene chiamato,
// mentre si fa sollevare a turno il conteggio e la conservazione.
//
// Il modo giusto di leggere queste prove: quasi tutte guardano un numero che
// deve restare **zero**. Una prova che pretende zero è debole se non si è visto
// che lo stesso contatore sa arrivare a uno — per questo la prima prova del file
// è quella che il ripiego PARTE quando deve.
//
// ── AGGIORNATO IL 14/8 (P1 della rilettura di Marco) ────────────────────────
// Le prove di questo file modellano tutte lo stesso caso: il fornitore ha
// **rifiutato senza accettare niente**, che è l'unico in cui il ripiego è
// lecito. Prima era implicito — bastava sollevare — e questo era il difetto:
// «ha rifiutato» e «non so com'è andata» finivano nello stesso `catch`.
//
// Adesso va DICHIARATO, perché `motivoDelFallimento` è obbligatorio nel tipo.
// Il caso opposto — lavoro accettato, esito ignoto, zero seconde generazioni —
// vive in `tests/fallimento-fornitore.test.ts`.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import sharp from "sharp";

import { IMAGE_RATIOS } from "../src/lib/image-prompt";
import type { DipendenzeConsegna } from "../src/lib/server/consegna-immagine";
import { misuraImmagine } from "../src/lib/server/misura-immagine";
import { generaEConsegna, ottieniImmagine } from "../src/lib/server/genera-immagine";
import type { MotivoFallimento } from "../src/lib/server/fallimento-fornitore";

const ORIZZONTALE = IMAGE_RATIOS.find((r) => r.id === "orizzontale")!;

const immagineVera = (width: number, height: number): Promise<Buffer> =>
  sharp({
    create: { width, height, channels: 3, background: { r: 12, g: 24, b: 48 } },
  })
    .png()
    .toBuffer();

/** Un banco di prova: due sorgenti che si contano da sole. */
const banco = (opzioni: {
  principale: "riesce" | "cade";
  larghezza?: number;
  altezza?: number;
  conta?: () => Promise<void>;
  conserva?: DipendenzeConsegna["conserva"];
}) => {
  const chiamate = { principale: 0, ripiego: 0, conta: 0, conserva: 0 };
  const bytes = async () =>
    immagineVera(opzioni.larghezza ?? 1216, opzioni.altezza ?? 688);

  const fonti = {
    principale: async () => {
      chiamate.principale += 1;
      if (opzioni.principale === "cade") throw new Error("crediti esauriti");
      return { dati: await bytes(), type: "image/png" };
    },
    ripiego: async () => {
      chiamate.ripiego += 1;
      return { dati: await bytes(), type: "image/webp" };
    },
    // Questo banco modella «crediti esauriti»: un rifiuto esplicito, prima che
    // esista un lavoro. È il caso in cui il ripiego DEVE partire.
    motivoDelFallimento: (): MotivoFallimento => "mai-partita",
  };

  const dipendenze: DipendenzeConsegna = {
    misura: misuraImmagine,
    conserva:
      opzioni.conserva ??
      (async () => {
        chiamate.conserva += 1;
        return { stato: "conservata", indirizzo: "/api/files/x.png" };
      }),
    firmaRicevuta: () => "RICEVUTA-FINTA",
    conta:
      opzioni.conta ??
      (async () => {
        chiamate.conta += 1;
      }),
  };

  return { fonti, dipendenze, chiamate };
};

// ⚠️ La chiave della conservazione entra nella richiesta dalla voce 131: e'
// quella con cui, se il salvataggio non riesce, si RIPETE lo stesso
// salvataggio invece di farne uno nuovo.
const richiesta = {
  prompt: "un faro",
  chiesta: ORIZZONTALE,
  chiaveConservazione: "6c7f2f7a-5f5b-4a5e-9f1a-2b3c4d5e6f70",
};

describe("il ripiego parte quando deve — il controllo positivo del contatore", () => {
  it("il principale cade senza immagine: il ripiego parte e consegna", async () => {
    const { fonti, dipendenze, chiamate } = banco({ principale: "cade" });
    const esito = await generaEConsegna(fonti, richiesta, dipendenze);
    assert.equal(chiamate.ripiego, 1);
    assert.equal(esito.stato, "consegnata");
    assert.equal(chiamate.conta, 1);
  });

  it("e se cadono tutte e due si riporta l'errore del PRINCIPALE", async () => {
    const esito = await ottieniImmagine({
      principale: async () => {
        throw new Error("crediti esauriti");
      },
      ripiego: async () => {
        throw new Error("lo Space non risponde");
      },
      motivoDelFallimento: (): MotivoFallimento => "mai-partita",
    });
    assert.equal(esito.stato, "nessuna-immagine");
    // Il secondo errore dice perché non ha funzionato il ripiego; il primo dice
    // perché ci siamo finiti. È il primo che serve a chi legge.
    assert.equal(
      esito.stato === "nessuna-immagine" ? esito.errore : "",
      "crediti esauriti",
    );
  });

  it("un ripiego che torna `null` non è un errore da propagare", async () => {
    const esito = await ottieniImmagine({
      principale: async () => {
        throw new Error("crediti esauriti");
      },
      ripiego: async () => null,
      motivoDelFallimento: (): MotivoFallimento => "mai-partita",
    });
    assert.equal(esito.stato, "nessuna-immagine");
  });
});

describe("ottenuti i byte, NIENTE può far partire una seconda generazione", () => {
  it("il conteggio solleva: la chiamata fallisce e il ripiego resta a ZERO", async () => {
    const { fonti, dipendenze, chiamate } = banco({
      principale: "riesce",
      conta: async () => {
        throw new Error("database irraggiungibile");
      },
    });
    await assert.rejects(() => generaEConsegna(fonti, richiesta, dipendenze));
    // ⚠️ È la riga per cui esiste questo file. Con la consegna dentro il `try`
    // del fornitore, questo numero sarebbe 1: una seconda immagine generata e
    // pagata per colpa di un errore che non c'entrava niente col fornitore.
    assert.equal(chiamate.ripiego, 0);
    assert.equal(chiamate.principale, 1);
  });

  it("la conservazione solleva: stessa cosa, ripiego a ZERO", async () => {
    const { fonti, dipendenze, chiamate } = banco({
      principale: "riesce",
      conserva: async () => {
        throw new Error("lo spazio non risponde");
      },
    });
    await assert.rejects(() => generaEConsegna(fonti, richiesta, dipendenze));
    assert.equal(chiamate.ripiego, 0);
  });

  it("la misura non riesce: 422 e ripiego a ZERO (scelta A)", async () => {
    const chiamate = { ripiego: 0 };
    const esito = await generaEConsegna(
      {
        principale: async () => ({
          dati: Buffer.from("non sono un'immagine", "utf8"),
          type: "image/png",
        }),
        ripiego: async () => {
          chiamate.ripiego += 1;
          return { dati: await immagineVera(1216, 688), type: "image/webp" };
        },
        // Anche col ripiego DICHIARATO lecito il contatore resta a zero: qui i
        // byte ci sono già, e questo ramo non passa nemmeno dal classificatore.
        motivoDelFallimento: (): MotivoFallimento => "mai-partita",
      },
      richiesta,
      {
        misura: misuraImmagine,
        conserva: async () => ({ stato: "non-prevista" as const }),
        conta: async () => {},
        firmaRicevuta: () => "RICEVUTA-FINTA",
      },
    );
    assert.equal(esito.stato, "non-misurabile");
    assert.equal(esito.codice, 422);
    assert.equal(chiamate.ripiego, 0);
  });

  it("la proporzione è sbagliata: 422 e ripiego a ZERO (scelta A)", async () => {
    // ⚠️ QUESTA È LA SCELTA A, provata invece che dichiarata. Il fornitore ha
    // consegnato un quadrato per una richiesta 16:9: si rifiuta e basta, non si
    // tenta la seconda strada sperando che vada meglio. Un'immagine, un costo.
    const { fonti, dipendenze, chiamate } = banco({
      principale: "riesce",
      larghezza: 1024,
      altezza: 1024,
    });
    const esito = await generaEConsegna(fonti, richiesta, dipendenze);
    assert.equal(esito.stato, "proporzione-sbagliata");
    assert.equal(esito.codice, 422);
    assert.equal(chiamate.ripiego, 0);
    // Rifiutata, quindi non conservata — ma contata: il fornitore ha lavorato.
    assert.equal(chiamate.conserva, 0);
    assert.equal(chiamate.conta, 1);
  });

  it("e nemmeno la strada del ripiego può innescarne una terza", async () => {
    // Il ripiego ha prodotto i byte, poi la conservazione salta: non deve
    // esistere nessun giro ulteriore.
    const { fonti, dipendenze, chiamate } = banco({
      principale: "cade",
      conserva: async () => {
        throw new Error("lo spazio non risponde");
      },
    });
    await assert.rejects(() => generaEConsegna(fonti, richiesta, dipendenze));
    assert.equal(chiamate.principale, 1);
    assert.equal(chiamate.ripiego, 1);
  });
});

describe("quando non c'è nessuna immagine la rotta risponde come prima", () => {
  it("200 con l'errore dentro, non un codice nuovo", async () => {
    // ⚠️ Non è il posto per cambiare il contratto della rotta: il browser legge
    // già `{data: "", error}` con stato 200, e cambiarlo qui avrebbe rotto la
    // gestione dell'errore senza che questa voce c'entrasse niente.
    const { fonti, dipendenze, chiamate } = banco({ principale: "cade" });
    const esito = await generaEConsegna(
      {
        principale: fonti.principale,
        ripiego: async () => null,
        motivoDelFallimento: (): MotivoFallimento => "mai-partita",
      },
      richiesta,
      dipendenze,
    );
    assert.equal(esito.stato, "nessuna-immagine");
    assert.equal(esito.codice, 200);
    assert.equal(esito.corpo.data, "");
    assert.equal((esito.corpo as { error: string }).error, "crediti esauriti");
    // E soprattutto: non si conta niente, perché nessuna immagine è stata
    // prodotta. È il confine della regola «una risposta immagine, un conteggio».
    assert.equal(chiamate.conta, 0);
  });
});
