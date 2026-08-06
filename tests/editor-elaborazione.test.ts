import assert from "node:assert/strict";
import test from "node:test";

import {
  SOGLIA_MOSTRA_MS,
  SOGLIA_RASSICURA_MS,
  avviaElaborazione,
  chiudiErrore,
  elaborazioneInCorso,
  erroreElaborazione,
  faseVisibile,
  fineElaborazione,
  leggiElaborazione,
} from "../src/features/editor/utils/editor-elaborazione";

// ─────────────────────────────────────────────────────────────────────────────
// LO STATO DI ELABORAZIONE (5/8, voce 55 — chiesta da Marco).
//
// Le prove stanno sulla parte PURA — le soglie e la macchina a stati — perché è
// lì che vivono le decisioni. L'aspetto (la banda che scorre, la pulsazione)
// è CSS e si guarda; quello che si può sbagliare in silenzio è *quando* si
// mostra qualcosa, e a chi.
//
// ⚠️ Il tempo si passa come argomento, non si legge dall'orologio: un test che
// aspetta davvero mezzo secondo è lento e ogni tanto è rosso per il carico
// della macchina — la stessa trappola già pagata il 5/8 con l'opacità della
// barra rapida, dove la CI leggeva `0.966996` e scriveva rosso.
// ─────────────────────────────────────────────────────────────────────────────

// Un canvas finto: al modulo serve solo un'identità per la `WeakMap`.
const canvas = () => ({}) as never;
const oggetto = () => ({ getBoundingRect: () => ({ left: 0, top: 0, width: 10, height: 10 }) }) as never;

test("sotto la soglia non si mostra NIENTE: un lampo dice «guasto», non «sto lavorando»", () => {
  const stato = { oggetto: oggetto(), messaggio: "elab.sfondo" as never, da: 1000 };
  assert.equal(faseVisibile(stato, 1000), "niente");
  assert.equal(faseVisibile(stato, 1000 + SOGLIA_MOSTRA_MS - 1), "niente");
  // Al millisecondo esatto della soglia si mostra: il confine è incluso.
  assert.equal(faseVisibile(stato, 1000 + SOGLIA_MOSTRA_MS), "in-corso");
});

test("oltre la seconda soglia il messaggio rassicura, invece di ripetersi", () => {
  const stato = { oggetto: oggetto(), messaggio: "elab.sfondo" as never, da: 0 };
  assert.equal(faseVisibile(stato, SOGLIA_RASSICURA_MS - 1), "in-corso");
  assert.equal(faseVisibile(stato, SOGLIA_RASSICURA_MS), "rassicura");
});

test("l'errore vince su qualunque tempo: non si aspetta una soglia per dirlo", () => {
  const stato = { oggetto: oggetto(), messaggio: "elab.sfondo" as never, da: 0, errore: "rotto" };
  assert.equal(faseVisibile(stato, 0), "errore");
  assert.equal(faseVisibile(stato, 999_999), "errore");
});

test("niente stato, niente da mostrare", () => {
  assert.equal(faseVisibile(null, 0), "niente");
});

test("una seconda elaborazione NON parte mentre la prima è in corso", () => {
  const c = canvas();
  assert.equal(avviaElaborazione(c, oggetto(), "elab.sfondo" as never, 0), true);
  // ⚠️ È la difesa vera contro il doppio clic: i comandi partono da quattro
  // superfici e disabilitare un pulsante ne lascia aperte tre.
  assert.equal(avviaElaborazione(c, oggetto(), "elab.migliora" as never, 10), false);
  assert.equal(leggiElaborazione(c)?.messaggio, "elab.sfondo");
  fineElaborazione(c);
  assert.equal(avviaElaborazione(c, oggetto(), "elab.migliora" as never, 20), true);
  fineElaborazione(c);
});

test("dopo un errore si può ripartire: l'errore non blocca per sempre", () => {
  const c = canvas();
  avviaElaborazione(c, oggetto(), "elab.sfondo" as never, 0);
  erroreElaborazione(c, "non riuscito");
  assert.equal(elaborazioneInCorso(c), false, "in errore non è «in corso»");
  assert.equal(avviaElaborazione(c, oggetto(), "elab.sfondo" as never, 100), true);
  fineElaborazione(c);
});

test("l'errore conserva l'oggetto e porta con sé il modo di rifare", () => {
  const c = canvas();
  let rifatto = 0;
  avviaElaborazione(c, oggetto(), "elab.sfondo" as never, 0);
  erroreElaborazione(c, "non riuscito", () => { rifatto += 1; });
  const s = leggiElaborazione(c);
  assert.equal(s?.errore, "non riuscito");
  assert.ok(s?.oggetto, "l'oggetto resta: il messaggio va mostrato SU di lui");
  s?.riprova?.();
  assert.equal(rifatto, 1);
  chiudiErrore(c);
  assert.equal(leggiElaborazione(c), null);
});

test("senza canvas o senza oggetto non parte niente, e non esplode", () => {
  assert.equal(avviaElaborazione(null, oggetto(), "elab.sfondo" as never), false);
  assert.equal(avviaElaborazione(canvas(), null, "elab.sfondo" as never), false);
  assert.equal(elaborazioneInCorso(null), false);
  assert.equal(leggiElaborazione(undefined), null);
});

test("due canvas diversi non si disturbano", () => {
  const a = canvas();
  const b = canvas();
  avviaElaborazione(a, oggetto(), "elab.sfondo" as never, 0);
  assert.equal(elaborazioneInCorso(a), true);
  assert.equal(elaborazioneInCorso(b), false, "l'altro progetto non deve vedere niente");
  fineElaborazione(a);
});
