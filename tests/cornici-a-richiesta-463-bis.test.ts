import assert from "node:assert/strict";
import test from "node:test";

import { cablaCornici } from "../src/features/editor/utils/cornici-leggero";
import type { fabric } from "fabric";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 463-BIS — IL CABLAGGIO DELLE CORNICI A RICHIESTA.
//
// I tre difetti chiusi qui:
//   · difetto 3: N cornici aggiunte nello stesso ciclo devono agganciare il
//     pan UNA volta sola (la guardia si alza in modo sincrono, non nel .then);
//   · difetto 2: cornice spostata o ruotata senza ridimensionarla
//     (`bakeFrameResize` = false) deve passare la mano alla CODA, che salva;
//   · difetto 3, seconda parte: `smonta` prima che il caricatore risponda →
//     nessun aggancio tardivo; `smonta` dopo → stacca una volta sola.
// E il contratto (e): un progetto senza cornici non chiama mai il caricatore.
//
// La tela è FINTA (il minimo che `attachFramePan` non tocca: la logica qui
// sotto usa solo `getObjects`), il modulo pesante è FINTO e CONTA le chiamate:
// `bakeFrameResize` e `attachFramePan` rispondono quello che la prova decide.
// ─────────────────────────────────────────────────────────────────────────────

type FintoOggetto = { isFrame?: boolean; type?: string };

const telaFinta = (oggetti: FintoOggetto[]) => ({
  getObjects: () => oggetti,
});

const moduloFinto = (opzioni: {
  bake: boolean;
  registro: { agganci: number; stacca: number };
}) => ({
  attachFramePan: () => {
    opzioni.registro.agganci += 1;
    return () => {
      opzioni.registro.stacca += 1;
    };
  },
  bakeFrameResize: () => opzioni.bake,
  assorbiFotoNellaCella: () => false,
});

const eventoFinto = (bersaglio: unknown) =>
  ({ target: bersaglio }) as unknown as fabric.IEvent;

test("il cablaggio delle cornici a richiesta", async (t) => {
  await t.test("3 cornici aggiunte nello stesso ciclo → il modulo è richiesto 1 volta e il pan 1", async () => {
    const registro = { agganci: 0, stacca: 0 };
    let richieste = 0;
    const oggetti: FintoOggetto[] = [];
    const tela = telaFinta(oggetti);
    const gancio = cablaCornici(
      tela as never,
      () => {},
      () => {},
      () => {
        // È il contatore che morde la guardia sincrona: se la guardia si
        // alzasse nel `.then`, tre object:added nello stesso ciclo farebbero
        // TRE richieste (contratto a).
        richieste += 1;
        return (async () => moduloFinto({ bake: true, registro }))();
      },
    );
    gancio.avvia(); // il progetto arriva vuoto: nessun aggancio
    // Tre cornici entrano nello stesso ciclo sincrono di loadFromJSON:
    // tre object:added prima che qualunque `.then` abbia voce.
    for (let i = 0; i < 3; i++) {
      oggetti.push({ isFrame: true });
      gancio.suAggiunto(eventoFinto(oggetti[oggetti.length - 1]));
    }
    await new Promise((r) => setTimeout(r, 0)); // i `.then` trovano la guardia già alzata
    assert.equal(richieste, 1, "il modulo è richiesto UNA volta sola (guardia sincrona)");
    assert.equal(registro.agganci, 1, "il pan si aggancia UNA volta sola");
    assert.equal(registro.stacca, 0, "finché il gancio vive, nessuno stacca");
  });

  await t.test("cornice modificata: bake false → coda 1 volta; true → 0 volte", async (t2) => {
    await t2.test("bake false (spostata o ruotata): la coda salva", async () => {
      const registro = { agganci: 0, stacca: 0 };
      let code = 0;
      const oggetti = [{ isFrame: true }];
      const gancio = cablaCornici(
        telaFinta(oggetti) as never,
        () => {},
        () => {
          code += 1;
        },
        async () => moduloFinto({ bake: false, registro }),
      );
      gancio.avvia(); // il progetto HA una cornice: il pan si aggancia
      await new Promise((r) => setTimeout(r, 0));
      const presa = gancio.suModificato(eventoFinto(oggetti[0]));
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(presa, true, "l'evento è roba delle cornici");
      assert.equal(code, 1, "bake false → la coda gira e salva");
    });
    await t2.test("bake true (ridimensionata): bake salva da sé, coda 0", async () => {
      const registro = { agganci: 0, stacca: 0 };
      let code = 0;
      const oggetti = [{ isFrame: true }];
      const gancio = cablaCornici(
        telaFinta(oggetti) as never,
        () => {},
        () => {
          code += 1;
        },
        async () => moduloFinto({ bake: true, registro }),
      );
      gancio.avvia();
      await new Promise((r) => setTimeout(r, 0));
      gancio.suModificato(eventoFinto(oggetti[0]));
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(code, 0, "bake true → la coda non gira");
    });
  });

  await t.test("smonta: prima del caricatore 0 agganci, dopo 1 solo stacca", async (t2) => {
    await t2.test("smonta PRIMA che il caricatore risponda → 0 agganci", async () => {
      const registro = { agganci: 0, stacca: 0 };
      const oggetti = [{ isFrame: true }];
      const gancio = cablaCornici(
        telaFinta(oggetti) as never,
        () => {},
        () => {},
        async () => moduloFinto({ bake: true, registro }),
      );
      gancio.avvia(); // la richiesta parte...
      gancio.smonta(); // ...ma il gancio si smonta prima della risposta
      await new Promise((r) => setTimeout(r, 0));
      // E un gesto tardivo non riaggancia: la bandierina «smontato» guarda.
      gancio.suAggiunto(eventoFinto(oggetti[0]));
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(registro.agganci, 0, "nessun aggancio tardivo dopo lo smontaggio");
      assert.equal(registro.stacca, 0, "e niente da staccare");
    });
    await t2.test("smonta DOPO l'aggancio → stacca 1 volta sola", async () => {
      const registro = { agganci: 0, stacca: 0 };
      const oggetti = [{ isFrame: true }];
      const gancio = cablaCornici(
        telaFinta(oggetti) as never,
        () => {},
        () => {},
        async () => moduloFinto({ bake: true, registro }),
      );
      gancio.avvia();
      await new Promise((r) => setTimeout(r, 0));
      assert.equal(registro.agganci, 1, "agganciato");
      gancio.smonta();
      assert.equal(registro.stacca, 1, "staccato una volta sola");
    });
  });

  await t.test("progetto senza cornici: aggiungere e modificare non chiama il caricatore", async () => {
    const registro = { agganci: 0, stacca: 0 };
    let caricatore = 0;
    const oggetti: FintoOggetto[] = [];
    const gancio = cablaCornici(
      telaFinta(oggetti) as never,
      () => {},
      () => {},
      () => {
        caricatore += 1;
        return (async () => moduloFinto({ bake: true, registro }))();
      },
    );
    gancio.avvia(); // vuoto
    oggetti.push({ type: "image" }); // arriva una FOTO (non cornice)
    gancio.suAggiunto(eventoFinto(oggetti[0]));
    gancio.suModificato(eventoFinto(oggetti[0])); // e viene modificata
    oggetti.push({ type: "rect" }); // una forma qualsiasi
    gancio.suModificato(eventoFinto(oggetti[1]));
    await new Promise((r) => setTimeout(r, 0));
    assert.equal(caricatore, 0, "il caricatore non è mai stato chiamato");
    assert.equal(registro.agganci, 0, "e il pan non si è mai agganciato");
  });
});
