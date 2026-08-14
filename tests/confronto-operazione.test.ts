import assert from "node:assert/strict";
import test from "node:test";

import {
  chiudiConfronto,
  conConfronto,
  confrontoAncoraValido,
  giraConfronto,
  leggiConfronto,
  POSIZIONE_INIZIALE,
  spostaConfronto,
} from "../src/features/editor/utils/editor-confronto";

// ─────────────────────────────────────────────────────────────────────────────
// L'OPERAZIONE COL SUO CONFRONTO, PROVATA DAVVERO (voce 114)
//
// ── PERCHÉ QUESTO FILE ESISTE ──
// `confronto-prima-dopo.test.ts` prova la matematica; `smoke-confronto.mjs`
// prova che a schermo si veda. In mezzo restava scoperta la cosa che le quattro
// operazioni hanno in comune: **catturare il «prima», eseguire, e poi decidere
// se mostrare qualcosa**. Quel pezzo era «provato» leggendo il sorgente e
// cercandoci dentro `preparaConfronto(` — cioè non era provato affatto: una
// chiamata può esserci ed essere nel ramo sbagliato, o non essere mai raggiunta.
//
// Qui si eseguono le funzioni vere. Il conto dei `blob:` è la misura che conta:
// ogni istantanea non revocata è una copia dell'immagine che resta in memoria
// per tutta la vita della scheda, senza nessun errore a segnalarlo.
// ─────────────────────────────────────────────────────────────────────────────

/** I `blob:` vivi adesso. Se un percorso perde, questo insieme non torna a zero. */
const vivi = new Set<string>();
let progressivo = 0;

/**
 * Il minimo di browser che la cattura tocca: `document.createElement("canvas")`
 * e le due funzioni di `URL`. Sono avvolte, non simulate a metà: `createObjectURL`
 * registra e `revokeObjectURL` toglie, così il conto è quello vero.
 */
const montaAmbiente = () => {
  vivi.clear();
  progressivo = 0;
  const conUrl = URL as unknown as {
    createObjectURL: (b: unknown) => string;
    revokeObjectURL: (u: string) => void;
  };
  conUrl.createObjectURL = () => {
    const u = `blob:prova/${++progressivo}`;
    vivi.add(u);
    return u;
  };
  conUrl.revokeObjectURL = (u: string) => {
    vivi.delete(u);
  };
  (globalThis as { document?: unknown }).document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () => ({ drawImage: () => {} }),
      toBlob: (cb: (b: unknown) => void) => cb({}),
    }),
  };
};

/** Un oggetto Fabric ridotto a quello che il confronto legge davvero. */
interface OggettoFinto {
  width: number;
  height: number;
  scaleX: number;
  scaleY: number;
  _element: { width: number; height: number };
}

const creaOggetto = (largo = 200, alto = 100): OggettoFinto => ({
  width: largo,
  height: alto,
  scaleX: 1,
  scaleY: 1,
  _element: { width: largo, height: alto },
});

/** Un canvas ridotto a `getObjects()`, che è l'unica cosa che il modulo chiama. */
const creaCanvas = (oggetti: OggettoFinto[]) => {
  const dentro = [...oggetti];
  return {
    getObjects: () => dentro,
    /** Come `use-history`: `clear()` + ricostruzione, oggetti NUOVI. */
    ricostruisci: () => {
      dentro.splice(0, dentro.length, ...dentro.map(() => creaOggetto()));
    },
  };
};

// I doppioni sono strutture, non oggetti Fabric: il modulo tocca solo i campi
// qui sopra, e montare Fabric per provarli costerebbe un browser. Le due
// conversioni stanno in un punto solo, dichiarate, invece di essere sparse.
type Tela = Parameters<typeof leggiConfronto>[0];
type Oggetto = Parameters<typeof conConfronto>[1];
const comeTela = (c: ReturnType<typeof creaCanvas>) => c as unknown as Tela;
const comeOggetto = (o: OggettoFinto) => o as unknown as Oggetto;

test("il «prima» è lo stato di PRIMA, non quello che l'operazione ha appena scritto", async () => {
  // ⚠️ È il difetto che renderebbe la funzione una bugia silenziosa: catturando
  // dopo, le due immagini sarebbero identiche e la tenda mostrerebbe «nessuna
  // differenza» proprio dove la differenza c'è. Non si legge il sorgente: si
  // cambia la sorgente DENTRO l'operazione e si guarda che cosa è stato preso.
  montaAmbiente();
  const obj = creaOggetto(200, 100);
  const tela = creaCanvas([obj]);
  await conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.filtro", async () => {
    obj._element = { width: 400, height: 200 };
  });
  const stato = leggiConfronto(comeTela(tela));
  assert.ok(stato, "il confronto doveva accendersi");
  assert.equal(stato.prima.larghezza, 200, "il «prima» ha i pixel di dopo l'operazione");
  assert.equal(stato.prima.altezza, 100);
  assert.equal(vivi.size, 1);
});

test("un'operazione che fallisce non mostra un «dopo» che non esiste, e non perde l'istantanea", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);
  await assert.rejects(
    () =>
      conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.sfondo", async () => {
        throw new Error("il modello non risponde");
      }),
    /il modello non risponde/,
    "l'errore deve arrivare al chiamante, che ci mostra il suo avviso",
  );
  assert.equal(leggiConfronto(comeTela(tela)), null, "nessun confronto dopo un errore");
  assert.equal(vivi.size, 0, "l'istantanea è rimasta in memoria");
});

test("un'operazione annullata a metà non accende il confronto", async () => {
  // Chi annulla si aspetta che non sia successo niente. Un confronto acceso
  // direbbe il contrario, e mostrerebbe come «dopo» uno stato mai prodotto.
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);
  let annullato = false;
  const esito = await conConfronto(
    comeTela(tela),
    comeOggetto(obj),
    "confronto.op.ingrandisci",
    async () => {
      annullato = true;
    },
    { annullato: () => annullato },
  );
  assert.equal(esito, null);
  assert.equal(leggiConfronto(comeTela(tela)), null, "confronto acceso su un'operazione annullata");
  assert.equal(vivi.size, 0, "l'annullamento perde l'istantanea");
});

test("un'operazione che non produce niente non accende il confronto", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);
  const esito = await conConfronto(
    comeTela(tela),
    comeOggetto(obj),
    "confronto.op.sfondo",
    async () => null,
  );
  assert.equal(esito, null);
  assert.equal(leggiConfronto(comeTela(tela)), null);
  assert.equal(vivi.size, 0);
});

test("quando l'operazione crea un livello nuovo, la tenda va sopra QUELLO", async () => {
  // È la forma di «Rimuovi sfondo»: non sostituisce l'immagine, ne aggiunge
  // una. Posare la tenda sull'originale la lascerebbe sotto il risultato.
  montaAmbiente();
  const vecchio = creaOggetto();
  const tela = creaCanvas([vecchio]);
  const nuovo = creaOggetto();
  const esito = await conConfronto(
    comeTela(tela),
    comeOggetto(vecchio),
    "confronto.op.sfondo",
    async () => comeOggetto(nuovo),
  );
  assert.equal(esito, comeOggetto(nuovo));
  assert.equal(leggiConfronto(comeTela(tela))?.oggetto, comeOggetto(nuovo));
});

test("due operazioni di fila tengono UNA sola istantanea viva", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);
  await conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.gomma", async () => {});
  await conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.filtro", async () => {});
  assert.equal(vivi.size, 1, "ogni operazione lascia in memoria una copia dell'immagine");
  assert.equal(leggiConfronto(comeTela(tela))?.operazione, "confronto.op.filtro");
});

test("chiudere revoca, e chiudere due volte non fa danni", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);
  await conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.gomma", async () => {});
  chiudiConfronto(comeTela(tela));
  assert.equal(vivi.size, 0, "chiudendo il `blob:` resta vivo");
  assert.equal(leggiConfronto(comeTela(tela)), null);
  chiudiConfronto(comeTela(tela));
  assert.equal(vivi.size, 0);
});

test("chiudere e riaprire non lascia due istantanee", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);
  await conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.gomma", async () => {});
  chiudiConfronto(comeTela(tela));
  await conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.gomma", async () => {});
  assert.equal(vivi.size, 1);
  assert.equal(leggiConfronto(comeTela(tela))?.posizione, POSIZIONE_INIZIALE, "riaprendo si riparte da metà");
});

test("dopo un Annulla il confronto non descrive più niente", async () => {
  // `undo()` fa `clear()` + `loadFromJSON`: gli oggetti non vengono modificati,
  // vengono distrutti e ricostruiti. La tenda resterebbe appesa nel vuoto.
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);
  await conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.ingrandisci", async () => {});
  assert.equal(confrontoAncoraValido(comeTela(tela)), true);
  tela.ricostruisci();
  assert.equal(
    confrontoAncoraValido(comeTela(tela)),
    false,
    "il confronto sopravvive a un Annulla che ha cancellato il suo oggetto",
  );
});

test("il cursore resta fra 0 e 100 e l'asse si gira", async () => {
  montaAmbiente();
  const obj = creaOggetto();
  const tela = creaCanvas([obj]);
  await conConfronto(comeTela(tela), comeOggetto(obj), "confronto.op.filtro", async () => {});
  spostaConfronto(comeTela(tela), 999);
  assert.equal(leggiConfronto(comeTela(tela))?.posizione, 100);
  spostaConfronto(comeTela(tela), -50);
  assert.equal(leggiConfronto(comeTela(tela))?.posizione, 0);
  const prima = leggiConfronto(comeTela(tela))?.asse;
  giraConfronto(comeTela(tela));
  assert.notEqual(leggiConfronto(comeTela(tela))?.asse, prima);
});

test("senza canvas o senza oggetto l'operazione gira lo stesso", async () => {
  // ⚠️ Il confronto è un di più: se non può esistere, l'operazione deve
  // comunque succedere. Il contrario — un'operazione che fallisce perché il
  // confronto non si è potuto preparare — sarebbe un guasto vero.
  montaAmbiente();
  let eseguita = false;
  await conConfronto(null, null, "confronto.op.filtro", async () => {
    eseguita = true;
  });
  assert.equal(eseguita, true, "l'operazione non è stata eseguita");
  assert.equal(vivi.size, 0);
});
