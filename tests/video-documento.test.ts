import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { documentoDa, type ClipSalvabile } from "@/features/video/documento";
import { loadProjectDoc, saveProjectDoc } from "@/features/video/project-storage";
import {
  canRedo,
  canUndo,
  initHistory,
  pushHistory,
  redo,
  undo,
} from "@/features/video/history";
import { INQUADRATURA_PIENA } from "@/features/video/inquadratura";
import type { VideoProject } from "@/features/video/types";

// ─────────────────────────────────────────────────────────────────────────────
// IL DOCUMENTO: LE CLIP CI DEVONO ENTRARE (voce 6, condizione di chiusura).
//
// ── IL DIFETTO CHE QUESTE PROVE FISSANO ──
// `app/video/page.tsx:847` costruisce il documento con **`clips: []`** scritto
// a mano. Conseguenza doppia, e nessuna delle due e' un dettaglio:
//   · «Salva» salva i testi e NON le impostazioni delle clip;
//   · la cronologia fotografa quel documento, quindi **nessuna proprieta' di
//     clip e' annullabile** — ne' filtro, ne' rotazione, ne' velocita', ne'
//     taglio, ne' transizione. Lo e' sempre stato, e non se n'era accorto
//     nessuno perche' non c'era una prova che lo guardasse.
// Aggiungere il ritaglio la' dentro senza chiudere questo buco vorrebbe dire
// consegnare una funzione che si perde ricaricando e che «Annulla» non tocca.
//
// ── COSA NON E' IN QUESTA TRANCHE ──
// I BYTE dei filmati restano fuori: quelli sono la voce 91. Qui si pretende che
// il DOCUMENTO — cioe' le impostazioni, il ritaglio e i keyframe — sopravviva e
// che ogni clip porti con se' il proprio `assetId`, che e' il gancio con cui la
// voce 91 ricollegherа' i byte quando arriveranno.
// ─────────────────────────────────────────────────────────────────────────────

const clip = (p: Partial<ClipSalvabile> = {}): ClipSalvabile => ({
  id: "c1",
  kind: "video",
  assetId: "asset-1",
  name: "prova.mp4",
  mediaDur: 10,
  start: 1,
  end: 6,
  imgDur: 3,
  filter: "bw",
  muted: true,
  fade: true,
  rotate: 90,
  volume: 0.5,
  speed: 2,
  transition: { tipo: "dissolvenza", durata: 0.4 },
  inquadratura: { x: 0.25, y: 0.1, w: 0.5, h: 0.8 },
  keyframes: [
    { t: 0, v: { x: 0, y: 0, w: 1, h: 1 }, easing: "lineare" },
    { t: 2, v: { x: 0.25, y: 0.25, w: 0.5, h: 0.5 }, easing: "morbido" },
  ],
  ...p,
});

/** Un `localStorage` finto: `project-storage` parla con quello globale. */
const conLocalStorage = (fn: () => void) => {
  const dati = new Map<string, string>();
  const finto = {
    getItem: (k: string) => dati.get(k) ?? null,
    setItem: (k: string, v: string) => void dati.set(k, v),
    removeItem: (k: string) => void dati.delete(k),
  };
  const g = globalThis as unknown as { localStorage?: unknown };
  const prima = g.localStorage;
  g.localStorage = finto;
  try {
    fn();
  } finally {
    if (prima === undefined) delete g.localStorage;
    else g.localStorage = prima;
  }
};

describe("documento · le clip entrano nel documento", () => {
  it("il documento contiene le clip, non un array vuoto", () => {
    const doc = documentoDa("video", "16:9", [clip()], [], null);
    assert.equal(doc.clips.length, 1, "le clip non sono finite nel documento");
  });

  it("ogni impostazione della clip sopravvive al giro JSON", () => {
    // Il giro vero: oggetto → stringa → oggetto. E' quello che fa `localStorage`
    // e quello che fa la cronologia.
    const originale = clip();
    const doc = documentoDa("video", "16:9", [originale], [], null);
    const tornato = JSON.parse(JSON.stringify(doc)) as VideoProject;
    const c = tornato.clips[0] as unknown as ClipSalvabile;
    for (const campo of [
      "id", "kind", "assetId", "name", "mediaDur", "start", "end",
      "imgDur", "filter", "muted", "fade", "rotate", "volume", "speed",
    ] as const) {
      assert.deepEqual(c[campo], originale[campo], `campo perso: ${campo}`);
    }
    assert.deepEqual(c.transition, originale.transition, "transizione persa");
    assert.deepEqual(c.inquadratura, originale.inquadratura, "ritaglio perso");
    assert.deepEqual(c.keyframes, originale.keyframes, "keyframe persi");
  });

  it("il `File` non finisce nel documento", () => {
    // Un `File` non e' serializzabile: `JSON.stringify` lo riduce a `{}` e il
    // documento sembra salvato mentre non lo e'. E anche potendo, sarebbero
    // decine di megabyte dentro `localStorage`.
    const conFile = { ...clip(), file: { name: "x" }, url: "blob:x", thumb: "data:x" };
    const doc = documentoDa("video", "16:9", [conFile as unknown as ClipSalvabile], [], null);
    const testo = JSON.stringify(doc);
    assert.ok(!testo.includes("blob:"), "un URL blob e' finito nel documento");
    assert.ok(!testo.includes('"file"'), "il File e' finito nel documento");
    assert.ok(!testo.includes('"thumb"'), "la miniatura e' finita nel documento");
    assert.ok(doc.clips[0].assetId, "manca l'assetId, cioe' il gancio ai byte");
  });
});

describe("documento · salva e riapri", () => {
  it("le clip tornano dopo un salvataggio e una rilettura", () => {
    conLocalStorage(() => {
      const doc = documentoDa("video", "16:9", [clip()], [], null);
      assert.equal(saveProjectDoc(doc), true, "il salvataggio ha risposto falso");
      const riletto = loadProjectDoc();
      assert.ok(riletto, "niente riletto");
      assert.equal(riletto!.clips.length, 1, "le clip non sono tornate");
      const c = riletto!.clips[0] as unknown as ClipSalvabile;
      assert.deepEqual(c.inquadratura, clip().inquadratura);
      assert.deepEqual(c.keyframes, clip().keyframes);
    });
  });

  it("un progetto salvato PRIMA di questa voce si riapre lo stesso", () => {
    // Nessuna migrazione, nessun `version: 2`: i campi nuovi sono facoltativi.
    // Alzare la versione farebbe scartare in silenzio ogni progetto esistente,
    // perche' `loadProjectDoc` rifiuta le versioni che non conosce.
    conLocalStorage(() => {
      const vecchio = documentoDa("video", "16:9", [], [], null);
      assert.equal(vecchio.version, 1, "la versione dello schema e' cambiata");
      saveProjectDoc(vecchio);
      assert.ok(loadProjectDoc(), "un documento senza i campi nuovi non si riapre");
    });
  });

  it("una clip senza ritaglio non porta campi inutili nel documento", () => {
    // Un `inquadratura: {0,0,1,1}` scritto su ogni clip gonfia ogni
    // salvataggio e fa sembrare «modificato» un progetto che nessuno ha
    // toccato — che e' come si perde la fiducia in «Annulla».
    const doc = documentoDa("video", "16:9", [clip({ inquadratura: INQUADRATURA_PIENA, keyframes: [] })], [], null);
    const testo = JSON.stringify(doc.clips[0]);
    assert.ok(!testo.includes("inquadratura"), `ritaglio pieno serializzato: ${testo}`);
    assert.ok(!testo.includes("keyframes"), `keyframe vuoti serializzati: ${testo}`);
  });
});

describe("documento · un gesto, un passo di Annulla", () => {
  const doc = (inquadratura: { x: number; y: number; w: number; h: number }) =>
    documentoDa("video", "16:9", [clip({ inquadratura })], [], null);

  it("cambiare il ritaglio e' annullabile", () => {
    // Oggi non lo sarebbe: la cronologia fotografa un documento con
    // `clips: []`, quindi due ritagli diversi producono lo STESSO stato e
    // `pushHistory` non registra niente.
    const prima = doc({ x: 0, y: 0, w: 1, h: 1 });
    const dopo = doc({ x: 0.25, y: 0, w: 0.5, h: 1 });
    let h = initHistory(prima);
    h = pushHistory(h, dopo);
    assert.equal(canUndo(h), true, "il cambio di ritaglio non e' entrato in cronologia");
    const indietro = undo(h)!;
    assert.deepEqual(
      (indietro.project.clips[0] as unknown as ClipSalvabile).inquadratura,
      prima.clips[0] ? (prima.clips[0] as unknown as ClipSalvabile).inquadratura : undefined,
    );
  });

  it("UN trascinamento = UN passo, non quaranta", () => {
    // Trascinando un angolo del rettangolo arrivano decine di stati al secondo.
    // Senza la chiave di fusione servirebbero quaranta pressioni di «Annulla»
    // per disfare un movimento solo.
    let h = initHistory(doc({ x: 0, y: 0, w: 1, h: 1 }));
    for (let i = 1; i <= 40; i++) {
      h = pushHistory(h, doc({ x: i / 200, y: 0, w: 0.5, h: 1 }), "clip:c1:inquadratura");
    }
    assert.equal(h.past.length, 1, `passi registrati: ${h.past.length}`);
    const indietro = undo(h)!;
    assert.equal(canUndo(indietro.state), false, "resta altro da annullare dopo un gesto solo");
  });

  it("due gesti diversi restano due passi", () => {
    // Il primo movimento di un gesto non deve INGHIOTTIRE il passo precedente:
    // e' il difetto gia' pagato sui testi, dove «Annulla» cancellava il testo
    // invece di rimetterlo dov'era.
    let h = initHistory(doc({ x: 0, y: 0, w: 1, h: 1 }));
    h = pushHistory(h, doc({ x: 0.1, y: 0, w: 0.5, h: 1 }), "clip:c1:inquadratura");
    h = pushHistory(h, doc({ x: 0.1, y: 0.2, w: 0.5, h: 0.5 }), "clip:c1:altezza");
    assert.equal(h.past.length, 2, `passi registrati: ${h.past.length}`);
  });

  it("dopo Annulla si puo' Ripetere, e una nuova modifica taglia il futuro", () => {
    let h = initHistory(doc({ x: 0, y: 0, w: 1, h: 1 }));
    h = pushHistory(h, doc({ x: 0.25, y: 0, w: 0.5, h: 1 }));
    const indietro = undo(h)!;
    assert.equal(canRedo(indietro.state), true);
    const avanti = redo(indietro.state)!;
    assert.deepEqual(
      (avanti.project.clips[0] as unknown as ClipSalvabile).inquadratura,
      { x: 0.25, y: 0, w: 0.5, h: 1 },
    );
    const nuovo = pushHistory(indietro.state, doc({ x: 0.5, y: 0, w: 0.5, h: 1 }));
    assert.equal(canRedo(nuovo), false, "il ramo futuro e' sopravvissuto a una modifica nuova");
  });
});
