// ─────────────────────────────────────────────────────────────────────────────
// I SEGNAPOSTO DELLE CORNICI A RICHIESTA (lettera 464).
//
// La cura: il disegno del segnaposto viaggia col modulo pesante delle cornici
// (scaricato alla prima cornice), la parte leggera (dieci colori, il tipo, il
// predicato) resta nel pacchetto principale, e il caricatore DIMENTICA un
// fallimento invece di serbarlo per sempre. Qui si provano le cinque cose che
// la lettera comanda, con un caricatore finto e una tela finta:
//
//   (a) addPictureFrame: 1 aggiunta alla tela e 1 disegno, SULLO STESSO
//       OGGETTO e IN QUEST'ORDINE, dopo che il caricatore risponde;
//   (b) addCollage 2×2: 4 celle aggiunte e 4 disegni, alternati;
//   (c) il caricatore fallisce: ZERO aggiunte (nessun gesto a metà), e la
//       chiamata dopo RICHIEDE DI NUOVO l'import — l'oblio del fallimento;
//   (d) il caricatore riesce: N chiamate, UN solo import;
//   (e) haSegnaposto risponde come prima, e i colori hanno gli STESSI VALORI
//       ai due indirizzi (`cornici-leggero` e `frame-placeholder`).
//
// Le prove di mutazione (temporanee, NON committate, dichiarate in ricevuta):
//   · togli l'oblio del fallimento → (c) diventa rossa;
//   · metti il disegno PRIMA dell'aggiunta → (a) diventa rossa.
// ─────────────────────────────────────────────────────────────────────────────

import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { creaCaricatore, haSegnaposto } from "@/features/editor/utils/cornici-leggero";
import {
  SEGNAPOSTO_BORDO,
  SEGNAPOSTO_INCHIOSTRO,
  SEGNAPOSTO_PIU,
  SEGNAPOSTO_RIPIENO,
  SEGNAPOSTO_SFONDO,
  SEGNAPOSTO_SFONDO_ALTO,
  SEGNAPOSTO_SFONDO_BASSO,
  SEGNAPOSTO_STELLA,
  SEGNAPOSTO_TESTO_FORTE,
  SEGNAPOSTO_TESTO_MUTO,
} from "@/features/editor/utils/cornici-leggero";
import {
  haSegnaposto as haSegnapostoPesante,
  SEGNAPOSTO_BORDO as BORDO_PESANTE,
  SEGNAPOSTO_INCHIOSTRO as INCHIOSTRO_PESANTE,
  SEGNAPOSTO_PIU as PIU_PESANTE,
  SEGNAPOSTO_RIPIENO as RIPIENO_PESANTE,
  SEGNAPOSTO_SFONDO as SFONDO_PESANTE,
  SEGNAPOSTO_SFONDO_ALTO as SFONDO_ALTO_PESANTE,
  SEGNAPOSTO_SFONDO_BASSO as SFONDO_BASSO_PESANTE,
  SEGNAPOSTO_STELLA as STELLA_PESANTE,
  SEGNAPOSTO_TESTO_FORTE as TESTO_FORTE_PESANTE,
  SEGNAPOSTO_TESTO_MUTO as TESTO_MUTO_PESANTE,
} from "@/features/editor/utils/frame-placeholder";
import { createShapeFactories } from "@/features/editor/utils/editor-shape-factories";

// ── LE FINTE ─────────────────────────────────────────────────────────────────

type Evento = { che: "aggiunta" | "disegno"; oggetto: unknown };

/** La tela finta: registra le aggiunte nel diario, insieme ai disegni, così
 *  l'ORDINE dei due gesti si legge in un unico nastro. */
const telaFinta = () => {
  const diario: Evento[] = [];
  return {
    diario,
    add: (o: unknown): void => void diario.push({ che: "aggiunta", oggetto: o }),
    discardActiveObject: (): void => {},
    setActiveObject: (): void => {},
    requestRenderAll: (): void => {},
  };
};

/** Il segnaposto finto: fa ESATTAMENTE quello che il vero fa di osservabile —
 *  marca l'oggetto e scrive il disegno nel diario — senza canvas e senza
 *  Fabric. */
const disegnoFinto = (diario: Evento[]) => (frame: unknown): void => {
  (frame as { framePlaceholder?: boolean }).framePlaceholder = true;
  void diario.push({ che: "disegno", oggetto: frame });
};

const dipendenze = (tela: ReturnType<typeof telaFinta>) => ({
  canvas: tela as unknown as Parameters<typeof createShapeFactories>[0]["canvas"],
  addToCanvas: (o: unknown): void =>
    void tela.diario.push({ che: "aggiunta", oggetto: o }),
  getWorkspace: () =>
    ({ width: 900, height: 1200, left: 0, top: 0 }) as never,
  fillColor: "#000000",
  strokeColor: "#000000",
  strokeWidth: 1,
  strokeDashArray: [],
});

// ── LE PROVE ─────────────────────────────────────────────────────────────────

describe("i segnaposto delle cornici a richiesta (lettera 464)", () => {
  it("(a) addPictureFrame: aggiunta e disegno, stesso oggetto, in quest'ordine", async () => {
    const tela = telaFinta();
    const fabbriche = createShapeFactories({
      ...dipendenze(tela),
      caricaCornici: creaCaricatore(async () => ({
        mettiSegnapostoFoto: disegnoFinto(tela.diario) as never,
      })),
    });

    await fabbriche.addPictureFrame("circle");

    const disegni = tela.diario.filter((e) => e.che === "disegno");
    const aggiunte = tela.diario.filter((e) => e.che === "aggiunta");
    assert.equal(aggiunte.length, 1, "una cornice sola, non di più");
    assert.equal(disegni.length, 1, "un disegno solo");
    assert.equal(aggiunte[0].oggetto, disegni[0].oggetto, "stesso oggetto");
    assert.deepEqual(
      tela.diario.map((e) => e.che),
      ["aggiunta", "disegno"],
      "prima si aggiunge alla tela, poi si disegna",
    );
    // Il segno del segnaposto è sull'oggetto, come lo mette il vero disegno.
    assert.ok(haSegnaposto(aggiunte[0].oggetto));
  });

  it("(b) addCollage 2×2: 4 celle aggiunte e 4 disegni, a coppie", async () => {
    const tela = telaFinta();
    const fabbriche = createShapeFactories({
      ...dipendenze(tela),
      caricaCornici: creaCaricatore(async () => ({
        mettiSegnapostoFoto: disegnoFinto(tela.diario) as never,
      })),
    });

    await fabbriche.addCollage({ layoutId: "2x2" });

    const disegni = tela.diario.filter((e) => e.che === "disegno");
    const aggiunte = tela.diario.filter((e) => e.che === "aggiunta");
    assert.equal(aggiunte.length, 4, "quattro celle");
    assert.equal(disegni.length, 4, "quattro disegni");
    assert.deepEqual(
      tela.diario.map((e) => e.che),
      ["aggiunta", "disegno", "aggiunta", "disegno", "aggiunta", "disegno", "aggiunta", "disegno"],
      "ogni cella nasce e subito riceve il suo segnaposto",
    );
    aggiunte.forEach((a, i) =>
      assert.equal(a.oggetto, disegni[i].oggetto, `cella ${i}: disegno sull'oggetto giusto`),
    );
  });

  it("(c) il caricatore fallisce: zero aggiunte, e il giro dopo RICHIEDE l'import di nuovo", async () => {
    const tela = telaFinta();
    let importazioni = 0;
    const carica = creaCaricatore(async () => {
      importazioni += 1;
      if (importazioni === 1) throw new Error("rete caduta");
      return { mettiSegnapostoFoto: disegnoFinto(tela.diario) as never };
    });
    const fabbriche = createShapeFactories({ ...dipendenze(tela), caricaCornici: carica });

    await assert.rejects(
      fabbriche.addPictureFrame("circle"),
      /rete caduta/,
      "il rigetto arriva a chi chiama, non viene ingoiato",
    );
    assert.equal(
      tela.diario.filter((e) => e.che === "aggiunta").length,
      0,
      "niente a metà: il modulo non è arrivato, la tela non si tocca",
    );

    // L'oblio: la seconda chiamata NON si aggancia alla promessa rifiutata.
    await fabbriche.addPictureFrame("circle");
    assert.equal(importazioni, 2, "il fallimento è stato dimenticato: l'import torna");
    assert.equal(tela.diario.filter((e) => e.che === "aggiunta").length, 1);
  });

  it("(d) il caricatore riesce: N gesti, un solo import", async () => {
    const tela = telaFinta();
    let importazioni = 0;
    const fabbriche = createShapeFactories({
      ...dipendenze(tela),
      caricaCornici: creaCaricatore(async () => {
        importazioni += 1;
        return { mettiSegnapostoFoto: disegnoFinto(tela.diario) as never };
      }),
    });

    await fabbriche.addPictureFrame("circle");
    await fabbriche.addPictureFrame("circle");
    await fabbriche.addPictureFrame("circle");

    assert.equal(importazioni, 1, "il modulo pesante si scarica una volta sola");
    assert.equal(tela.diario.filter((e) => e.che === "aggiunta").length, 3);
  });

  it("(e) haSegnaposto e i dieci colori: stessi valori ai due indirizzi", () => {
    const acceso = { framePlaceholder: true };
    const spento = { framePlaceholder: false };
    for (const predetto of [haSegnaposto, haSegnapostoPesante]) {
      assert.equal(predetto(acceso as never), true);
      assert.equal(predetto(spento as never), false);
      assert.equal(predetto(null), false);
      assert.equal(predetto(undefined), false);
    }
    const coppie = [
      [SEGNAPOSTO_SFONDO_ALTO, SFONDO_ALTO_PESANTE],
      [SEGNAPOSTO_SFONDO_BASSO, SFONDO_BASSO_PESANTE],
      [SEGNAPOSTO_SFONDO, SFONDO_PESANTE],
      [SEGNAPOSTO_BORDO, BORDO_PESANTE],
      [SEGNAPOSTO_INCHIOSTRO, INCHIOSTRO_PESANTE],
      [SEGNAPOSTO_TESTO_FORTE, TESTO_FORTE_PESANTE],
      [SEGNAPOSTO_TESTO_MUTO, TESTO_MUTO_PESANTE],
      [SEGNAPOSTO_RIPIENO, RIPIENO_PESANTE],
      [SEGNAPOSTO_PIU, PIU_PESANTE],
      [SEGNAPOSTO_STELLA, STELLA_PESANTE],
    ] as const;
    for (const [leggero, pesante] of coppie) {
      assert.equal(leggero, pesante, `${leggero} vale lo stesso da entrambi i lati`);
    }
  });
});
