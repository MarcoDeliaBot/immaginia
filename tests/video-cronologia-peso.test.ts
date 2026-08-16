import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  HISTORY_BYTE_MAX,
  HISTORY_LIMIT,
  HISTORY_MIN_PASSI,
  canRedo,
  canUndo,
  initHistory,
  peso,
  pushHistory,
  redo,
  undo,
} from "@/features/video/history";
import { documentoDa, type ClipSalvabile } from "@/features/video/documento";
import { newTextOverlay } from "@/features/video/types";

// ─────────────────────────────────────────────────────────────────────────────
// LA CRONOLOGIA HA UN TETTO IN BYTE, NON SOLO IN PASSI (15/8, voce 6).
//
// ── PERCHE' IL TETTO A 60 PASSI NON BASTAVA PIU' ──
// Fino al 15/8 un'istantanea conteneva i soli TESTI: `docOf` scriveva
// `clips: []` a mano. Adesso contiene anche le clip, con ritagli e keyframe, e
// il costo di un passo dipende da quanto e' grande il montaggio. Misurato su
// questa stessa serializzazione:
//
//   documento vuoto                         112 B
//   una clip senza keyframe                 364 B
//   un keyframe                            79,5 B
//   un testo                                286 B
//
//   5 clip, nessun keyframe, 3 testi      2.796 B  → 61 passi ≈   0,17 MB
//   30 clip × 8 keyframe, 20 testi       37.290 B  → 61 passi ≈   2,27 MB
//   100 clip × 20 keyframe, 20 testi    201.520 B  → 61 passi ≈  12,29 MB
//
// ── DA DOVE VIENE IL TETTO DI 8 MB ──
// Non e' un numero tondo scelto a occhio: e' l'unico valore, fra quelli
// misurati, che lascia INTATTO ogni progetto plausibile e morde solo quello
// pesante. Col medio (2,27 MB) restano tutti e 60 i passi; col pesante il
// tetto taglia intorno al quarantesimo, che e' ancora una cronologia vera.
// Un tetto a 4 MB avrebbe accorciato anche il medio; uno a 16 MB non avrebbe
// protetto il telefono dal caso pesante.
//
// ── E IL PAVIMENTO ──
// Un tetto in byte, da solo, su un progetto enorme lascerebbe due passi: una
// cronologia che non annulla e' peggio di nessuna cronologia, perche' il
// pulsante c'e' e non fa quello che promette. Sotto `HISTORY_MIN_PASSI` non si
// scende, e il costo massimo resta comunque limitato — quel numero di
// istantanee, non tutte.
// ─────────────────────────────────────────────────────────────────────────────

const clip = (i: number, keyframes: number): ClipSalvabile => ({
  id: `clip-${i}-abcdef`,
  kind: "video",
  assetId: `asset-${i}-abcdef`,
  name: `un-filmato-abbastanza-lungo-${i}.mp4`,
  mediaDur: 12.345678,
  start: 1.234567,
  end: 9.876543,
  imgDur: 3,
  filter: "vintage",
  muted: false,
  fade: true,
  rotate: 90,
  volume: 1,
  speed: 1.5,
  transition: { tipo: "dissolvenza", durata: 0.4 },
  inquadratura: { x: 0.123456, y: 0.234567, w: 0.5, h: 0.654321 },
  keyframes: Array.from({ length: keyframes }, (_, k) => ({
    t: k * 0.37,
    v: { x: 0.1 + k * 0.001, y: 0.2, w: 0.5, h: 0.6 },
    easing: (k % 2 ? "morbido" : "lineare") as "morbido" | "lineare",
  })),
});

// ⚠️ I TESTI SI COSTRUISCONO UNA VOLTA SOLA, e non e' un dettaglio di stile:
// `newTextOverlay` genera un `id` casuale, quindi due chiamate producono due
// documenti diversi. Con i testi rifatti a ogni chiamata, il confronto fra lo
// stato annullato e quello atteso falliva sugli id — e avrebbe potuto passare
// per un difetto della cronologia, che invece non c'entrava niente.
const TESTI = Array.from({ length: 40 }, (_, i) =>
  newTextOverlay({ id: `testo-${i}`, text: "Un titolo di prova" }),
);

const progetto = (nClip: number, nKf: number, nOv: number, marcatore: number) =>
  documentoDa(
    "video",
    "16:9",
    Array.from({ length: nClip }, (_, i) => ({
      ...clip(i, nKf),
      // Ogni stato dev'essere DIVERSO, o `pushHistory` non registra niente e la
      // prova misurerebbe una cronologia vuota credendola leggera.
      start: 1.234567 + marcatore / 10000,
    })),
    TESTI.slice(0, nOv),
    null,
  );

describe("cronologia · il tetto in byte", () => {
  it("il tetto dei passi non e' cambiato", () => {
    assert.equal(HISTORY_LIMIT, 60);
  });

  it("un progetto leggero non viene toccato dal tetto", () => {
    let h = initHistory(progetto(5, 0, 3, 0));
    for (let i = 1; i <= 80; i++) h = pushHistory(h, progetto(5, 0, 3, i));
    assert.equal(h.past.length, HISTORY_LIMIT, "il tetto in byte ha morso dove non doveva");
  });

  it("100 clip × 20 keyframe restano sotto il tetto", () => {
    let h = initHistory(progetto(100, 20, 20, 0));
    for (let i = 1; i <= 80; i++) h = pushHistory(h, progetto(100, 20, 20, i));
    const totale = peso(h);
    console.log(
      `      misurato: ${h.past.length} passi · ${(totale / 1e6).toFixed(2)} MB · ` +
        `${Math.round(totale / (h.past.length + 1)).toLocaleString("it-IT")} B a istantanea`,
    );
    assert.ok(
      totale <= HISTORY_BYTE_MAX,
      `${totale} byte oltre il tetto di ${HISTORY_BYTE_MAX}`,
    );
  });

  it("…e conservano comunque un numero di passi utilizzabile", () => {
    let h = initHistory(progetto(100, 20, 20, 0));
    for (let i = 1; i <= 80; i++) h = pushHistory(h, progetto(100, 20, 20, i));
    assert.ok(
      h.past.length >= HISTORY_MIN_PASSI,
      `restano ${h.past.length} passi, sotto il minimo di ${HISTORY_MIN_PASSI}`,
    );
  });

  it("il pavimento vince sul tetto: non si scende mai sotto il minimo", () => {
    // Un progetto in cui una sola istantanea supera gia' il tetto. Il tetto non
    // puo' svuotare la cronologia: il pulsante «Annulla» resta e deve fare
    // qualcosa.
    let h = initHistory(progetto(400, 40, 40, 0));
    for (let i = 1; i <= 30; i++) h = pushHistory(h, progetto(400, 40, 40, i));
    assert.equal(h.past.length, HISTORY_MIN_PASSI);
  });

  it("ANNULLA RIPORTA ESATTAMENTE LO STATO PRECEDENTE, anche dopo il taglio", () => {
    // Il taglio in byte toglie i piu' VECCHI. Se togliesse dalla parte
    // sbagliata, «Annulla» salterebbe indietro di dieci gesti senza dirlo.
    let h = initHistory(progetto(100, 20, 20, 0));
    for (let i = 1; i <= 80; i++) h = pushHistory(h, progetto(100, 20, 20, i));
    const indietro = undo(h)!;
    assert.deepEqual(
      indietro.project,
      JSON.parse(JSON.stringify({ ...progetto(100, 20, 20, 79), updatedAt: 0 })),
    );
  });

  it("undo e redo non fanno crescere il peso: spostano, non copiano", () => {
    // E' l'invariante che rende sufficiente misurare al momento della scrittura:
    // `past + presente + futuro` e' lo stesso insieme di stringhe, permutato.
    let h = initHistory(progetto(30, 8, 20, 0));
    for (let i = 1; i <= 40; i++) h = pushHistory(h, progetto(30, 8, 20, i));
    const prima = peso(h);
    let x = h;
    for (let i = 0; i < 20; i++) x = undo(x)?.state ?? x;
    assert.equal(peso(x), prima, "annullando il peso e' cambiato");
    for (let i = 0; i < 20; i++) x = redo(x)?.state ?? x;
    assert.equal(peso(x), prima, "ripetendo il peso e' cambiato");
  });

  it("annulla e ripeti continuano a funzionare dopo il taglio", () => {
    let h = initHistory(progetto(100, 20, 20, 0));
    for (let i = 1; i <= 80; i++) h = pushHistory(h, progetto(100, 20, 20, i));
    assert.equal(canUndo(h), true);
    const a = undo(h)!;
    assert.equal(canRedo(a.state), true);
    const b = redo(a.state)!;
    assert.deepEqual(b.project, JSON.parse(JSON.stringify({ ...progetto(100, 20, 20, 80), updatedAt: 0 })));
  });

  it("la fusione di un gesto non fa crescere la cronologia", () => {
    let h = initHistory(progetto(100, 20, 20, 0));
    for (let i = 1; i <= 40; i++) h = pushHistory(h, progetto(100, 20, 20, i), "gesto:uno");
    assert.equal(h.past.length, 1, `passi registrati: ${h.past.length}`);
  });
});
