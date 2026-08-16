import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { avvisiEsportazione, bloccaEsportazione } from "@/features/video/avvisi";

// ─────────────────────────────────────────────────────────────────────────────
// QUALE FRASE ESCE, E PERCHE' NON PUO' ESSERE QUELLA SBAGLIATA (15/8, voce 6).
//
// ── IL DIFETTO ──
// Un ritaglio caduto in esportazione mostrava `video.transJoinFailed`, cioe'
// «Le transizioni non sono state applicate: le clip sono state unite con tagli
// netti». Non era generico: era FALSO. Chi perdeva l'inquadratura leggeva che
// si erano rotte le transizioni, e andava a cercare il guasto dalla parte
// sbagliata. E se capitavano tutti e due, la stessa frase compariva due volte
// di fila attaccata a se stessa.
//
// ── PERCHE' UNA FUNZIONE PURA E NON UN CONTROLLO SUL SORGENTE ──
// Cercare «transJoinFailed» in `page.tsx` direbbe solo che la stringa non
// c'e'. Non direbbe che nel caso «ritaglio perso» esce la frase GIUSTA. La
// scelta del messaggio e' una decisione, quindi si estrae e si misura: la
// pagina resta a stampare quello che questa funzione decide.
// ─────────────────────────────────────────────────────────────────────────────

describe("avvisi · ogni guasto ha la sua frase", () => {
  it("nessun guaio, nessun avviso", () => {
    assert.deepEqual(
      avvisiEsportazione({ transizioniFallite: false, ritagliPersi: [], clipSenzaFile: [] }),
      [],
    );
  });

  it("le transizioni fallite dicono delle transizioni", () => {
    const a = avvisiEsportazione({
      transizioniFallite: true,
      ritagliPersi: [],
      clipSenzaFile: [],
    });
    assert.equal(a.length, 1);
    assert.equal(a[0].chiave, "video.transJoinFailed");
  });

  it("UN RITAGLIO PERSO NON PARLA MAI DI TRANSIZIONI", () => {
    // La prova che chiude il difetto.
    const a = avvisiEsportazione({
      transizioniFallite: false,
      ritagliPersi: ["prova.mp4"],
      clipSenzaFile: [],
    });
    assert.equal(a.length, 1);
    assert.equal(a[0].chiave, "video.inquadraturaPersa");
    assert.deepEqual(a[0].clip, ["prova.mp4"]);
    assert.ok(
      !a.some((x) => x.chiave === "video.transJoinFailed"),
      "e' uscita la frase delle transizioni per un ritaglio",
    );
  });

  it("tutti e due insieme restano DUE avvisi distinti", () => {
    // Prima uscivano come una frase sola, ripetuta: «…tagli netti · …tagli
    // netti prova.mp4».
    const a = avvisiEsportazione({
      transizioniFallite: true,
      ritagliPersi: ["a.mp4"],
      clipSenzaFile: [],
    });
    assert.equal(a.length, 2);
    assert.deepEqual(a.map((x) => x.chiave).sort(), [
      "video.inquadraturaPersa",
      "video.transJoinFailed",
    ]);
  });

  it("una clip senza file ha la sua frase, ed e' GRAVE", () => {
    const a = avvisiEsportazione({
      transizioniFallite: false,
      ritagliPersi: [],
      clipSenzaFile: ["persa.mp4"],
    });
    assert.equal(a.length, 1);
    assert.equal(a[0].chiave, "video.clipSenzaFile");
    assert.equal(a[0].grave, true, "un file che manca non e' una nota di servizio");
  });

  it("gli avvisi non gravi non si spacciano per errori", () => {
    for (const chiave of ["video.transJoinFailed", "video.inquadraturaPersa"] as const) {
      const a = avvisiEsportazione({
        transizioniFallite: chiave === "video.transJoinFailed",
        ritagliPersi: chiave === "video.inquadraturaPersa" ? ["x"] : [],
        clipSenzaFile: [],
      });
      assert.equal(a[0].grave, false, `${chiave} segnata come grave`);
    }
  });

  it("i nomi non si ripetono e hanno un ordine stabile", () => {
    // Lo stesso nome puo' arrivare due volte: una dalla classificazione e una
    // dal ripiego. Ripeterlo nell'elenco fa sembrare due clip rotte invece di
    // una.
    const a = avvisiEsportazione({
      transizioniFallite: false,
      ritagliPersi: ["b.mp4", "a.mp4", "b.mp4"],
      clipSenzaFile: [],
    });
    assert.deepEqual(a[0].clip, ["a.mp4", "b.mp4"]);
  });

  it("l'ordine mette per primo cio' che impedisce di andare avanti", () => {
    const a = avvisiEsportazione({
      transizioniFallite: true,
      ritagliPersi: ["x"],
      clipSenzaFile: ["y"],
    });
    assert.equal(a[0].chiave, "video.clipSenzaFile");
  });
});

describe("avvisi · quando l'esportazione non deve nemmeno partire", () => {
  it("una clip senza byte ferma tutto PRIMA di accendere ffmpeg", () => {
    // Partire e morire a meta' lascerebbe un errore che parla di ffmpeg invece
    // che del file che manca; saltare la clip consegnerebbe un montaggio che
    // nessuno ha chiesto.
    assert.equal(bloccaEsportazione(["persa.mp4"]), true);
    assert.equal(bloccaEsportazione([]), false);
  });
});
