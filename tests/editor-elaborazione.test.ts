import assert from "node:assert/strict";
import test from "node:test";

import {
  SOGLIA_MOSTRA_MS,
  SOGLIA_RASSICURA_MS,
  avviaElaborazione,
  avviaSeLibero,
  chiudiErrore,
  corsaConImmagine,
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

// ─────────────────────────────────────────────────────────────────────────────
// LA CORSA INTERA (voce 95 — i due difetti trovati da Codex in revisione)
//
// Qui non si guarda più il testo del sorgente: si guarda il COMPORTAMENTO, ed è
// il punto. I due difetti erano invisibili a un controllo che legge il codice —
// il cablaggio c'era tutto, e sbagliava lo stesso:
//  1. `avviaElaborazione` torna `false` sia per «occupato» sia per «manca
//     l'ancora». La generazione AI leggeva un solo `false` e proseguiva:
//     scavalcava la fila globale e si sovrapponeva a «Rimuovi sfondo».
//  2. `addImage` rientra PRIMA che Fabric abbia caricato l'immagine. Il
//     completamento arrivava lì: l'attesa si spegneva sul foglio ancora vuoto,
//     e un caricamento fallito passava per riuscito.
// ─────────────────────────────────────────────────────────────────────────────

/** Gli ingredienti che non cambiano fra una prova e l'altra. */
const corsaBase = () => ({
  messaggio: "elab.generico" as never,
  testoErrore: () => "non riuscita",
  riprova: () => {},
});

test("OCCUPATO: la seconda operazione non parte, e non spedisce NIENTE", async () => {
  const c = canvas();
  // La prima tiene la fila: è «Rimuovi sfondo» che sta lavorando.
  avviaElaborazione(c, oggetto(), "elab.sfondo" as never, 0);
  let spedizioni = 0;
  const esito = await corsaConImmagine({
    ...corsaBase(),
    canvas: c,
    // ⚠️ L'ancora c'è, ed è valida: l'unico motivo per non partire è la fila.
    ancora: oggetto(),
    lavora: async () => {
      spedizioni += 1;
      return "immagine";
    },
    inserisci: async () => true,
  });
  assert.equal(esito, "occupato");
  assert.equal(spedizioni, 0, "occupato deve fermare PRIMA della richiesta, non dopo");
  assert.equal(
    leggiElaborazione(c)?.messaggio,
    "elab.sfondo",
    "e lo stato dell'operazione che stava già lavorando resta intatto",
  );
  fineElaborazione(c);
});

test("INSERIMENTO ANCORA APPESO: si è ancora in elaborazione, non «fatto»", async () => {
  const c = canvas();
  let sblocca: (entrata: boolean) => void = () => {};
  let vivaDurante: boolean | null = null;
  const corsa = corsaConImmagine({
    ...corsaBase(),
    canvas: c,
    ancora: oggetto(),
    lavora: async () => "immagine",
    inserisci: () => {
      // ⚠️ QUI STA LA PROVA: siamo dentro l'inserimento, l'immagine NON è
      // ancora sul foglio, e l'attesa deve essere ancora accesa.
      vivaDurante = elaborazioneInCorso(c);
      return new Promise<boolean>((r) => {
        sblocca = r;
      });
    },
  });
  // ⚠️ SI LASCIANO GIRARE I TURNI, e non è pignoleria: è ciò che rende questa
  // prova capace di vedere il difetto. Col codice giusto la corsa qui è FERMA
  // sull'inserimento; col difetto rimesso — `void o.inserisci(src)` invece di
  // aspettarlo — a questo punto avrebbe già dichiarato «fatto» e spento
  // l'attesa, con l'immagine ancora per strada. Guardare troppo presto voleva
  // dire non guardare niente: la prima stesura di questa prova restava verde
  // sul difetto, ed è stata la mutazione a dirlo.
  for (let giro = 0; giro < 10; giro += 1) await Promise.resolve();
  assert.equal(vivaDurante, true, "l'inserimento parte mentre l'attesa è accesa");
  assert.equal(
    elaborazioneInCorso(c),
    true,
    "e resta accesa finché l'inserimento non si è risolto",
  );
  sblocca(true);
  assert.equal(await corsa, "fatta");
  assert.equal(leggiElaborazione(c), null, "solo allora il foglio torna limpido");
});

test("INSERIMENTO RIUSCITO: completato, e il foglio torna limpido", async () => {
  const c = canvas();
  let inserite = 0;
  const esito = await corsaConImmagine({
    ...corsaBase(),
    canvas: c,
    ancora: oggetto(),
    lavora: async () => "immagine",
    inserisci: async () => {
      inserite += 1;
      return true;
    },
  });
  assert.equal(esito, "fatta");
  assert.equal(inserite, 1);
  assert.equal(leggiElaborazione(c), null, "a lavoro finito non resta niente addosso");
});

test("INSERIMENTO FALLITO: errore sull'immagine, e il «Riprova» rifà davvero", async () => {
  const c = canvas();
  let rifatto = 0;
  const esito = await corsaConImmagine({
    ...corsaBase(),
    canvas: c,
    ancora: oggetto(),
    lavora: async () => "immagine",
    // Fabric ha richiamato il callback con un'immagine senza `width`: il
    // caricamento è fallito e sul foglio non è entrato niente.
    inserisci: async () => false,
    riprova: () => {
      rifatto += 1;
    },
  });
  assert.equal(esito, "fallita");
  const s = leggiElaborazione(c);
  assert.equal(s?.errore, "non riuscita", "l'errore conserva un messaggio utile");
  assert.ok(s?.oggetto, "e resta SULL'immagine, non in un angolo");
  assert.equal(elaborazioneInCorso(c), false, "in errore l'editor non resta bloccato");
  s?.riprova?.();
  assert.equal(rifatto, 1, "il «Riprova» deve rifare davvero, non essere un ornamento");
  chiudiErrore(c);
});

test("il lavoro che solleva finisce anche lui sull'immagine", async () => {
  const c = canvas();
  const esito = await corsaConImmagine({
    ...corsaBase(),
    canvas: c,
    ancora: oggetto(),
    lavora: async () => {
      throw new Error("rete caduta");
    },
    inserisci: async () => true,
    testoErrore: (err) => `rotto: ${(err as Error).message}`,
  });
  assert.equal(esito, "fallita");
  assert.equal(leggiElaborazione(c)?.errore, "rotto: rete caduta");
  chiudiErrore(c);
});

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ QUI C'ERA UNA PROVA CHE DIFENDEVA UN DIFETTO (voce 95, trovata da Codex).
//
// Diceva: «senza ancora la generazione lavora lo stesso, solo senza
// animazione». Sembrava generosa e costava cara. Per la generazione AI l'ancora
// È IL FOGLIO, e `addImage` scala l'immagine su `foglio.width`: senza foglio la
// scalava a **zero per zero**, mentre `center()` si arrendeva e non la
// posizionava. Quindi la richiesta partiva, veniva **pagata**, e depositava sul
// canvas un oggetto invisibile — dichiarato inserito.
//
// Una prova che fotografa il comportamento sbagliato non è una rete: è il
// difetto scritto due volte, e la seconda con l'autorità di un controllo verde.
// Al suo posto, le due domande vere: senza foglio si spedisce? e basta davvero
// la mancanza di una SELEZIONE per fermare tutto?
// ─────────────────────────────────────────────────────────────────────────────

test("SENZA FOGLIO (o senza canvas): zero richieste, e lo stato non parte", async () => {
  for (const [caso, tela, ancora] of [
    ["manca il foglio", canvas(), null],
    ["manca il canvas/editor", null, oggetto()],
    ["non c'è niente", null, null],
  ] as const) {
    let spedizioni = 0;
    let inserimenti = 0;
    const esito = await corsaConImmagine({
      ...corsaBase(),
      canvas: tela,
      ancora,
      lavora: async () => {
        spedizioni += 1;
        return "immagine";
      },
      inserisci: async () => {
        inserimenti += 1;
        return true;
      },
    });
    assert.equal(esito, "senza-ancora", `${caso}: non deve risultare avviata`);
    assert.equal(spedizioni, 0, `${caso}: NIENTE richiesta, è quota pagata a vuoto`);
    assert.equal(inserimenti, 0, `${caso}: e niente da inserire`);
    if (tela) assert.equal(leggiElaborazione(tela), null, `${caso}: nessuno stato aperto`);
  }
});

test("SENZA SELEZIONE ma col foglio: si genera, e l'immagine entra davvero", async () => {
  // ⚠️ È l'altra metà, e senza di essa la correzione sarebbe una regressione:
  // la generazione NON lavora su un oggetto scelto, quindi pretendere una
  // selezione la spegnerebbe nel caso normale — foglio aperto, niente
  // selezionato, che è come si genera un'immagine il 99% delle volte.
  const c = canvas();
  const foglio = oggetto(); // il rettangolo `clip`: c'è, ed è l'ancora
  let spedizioni = 0;
  const inserite: string[] = [];
  const esito = await corsaConImmagine({
    ...corsaBase(),
    canvas: c,
    ancora: foglio,
    lavora: async () => {
      spedizioni += 1;
      return "immagine-generata";
    },
    inserisci: async (src) => {
      inserite.push(src);
      return true;
    },
  });
  assert.equal(esito, "fatta");
  assert.equal(spedizioni, 1, "col foglio la richiesta parte");
  assert.deepEqual(inserite, ["immagine-generata"], "e l'immagine entra sul serio");
  assert.equal(leggiElaborazione(c), null, "a lavoro finito il foglio torna limpido");
});

test("avviaSeLibero dice PERCHE' non è partita, e non è una seconda coda", () => {
  const c = canvas();
  assert.equal(avviaSeLibero(c, null, "elab.generico" as never, 0), "senza-ancora");
  assert.equal(avviaSeLibero(c, oggetto(), "elab.generico" as never, 0), "avviata");
  assert.equal(avviaSeLibero(c, oggetto(), "elab.sfondo" as never, 10), "occupato");
  // La fila resta quella del meccanismo: `avviaSeLibero` non ne tiene una sua.
  assert.equal(leggiElaborazione(c)?.messaggio, "elab.generico");
  erroreElaborazione(c, "rotto");
  // In errore la fila è libera: ci si può riprovare.
  assert.equal(avviaSeLibero(c, oggetto(), "elab.sfondo" as never, 20), "avviata");
  fineElaborazione(c);
});

test("due canvas diversi non si disturbano", () => {
  const a = canvas();
  const b = canvas();
  avviaElaborazione(a, oggetto(), "elab.sfondo" as never, 0);
  assert.equal(elaborazioneInCorso(a), true);
  assert.equal(elaborazioneInCorso(b), false, "l'altro progetto non deve vedere niente");
  fineElaborazione(a);
});
