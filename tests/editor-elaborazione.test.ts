import assert from "node:assert/strict";
import test from "node:test";

import {
  SOGLIA_MOSTRA_MS,
  SOGLIA_RASSICURA_MS,
  SOGLIA_COMPLETATA_MS,
  completaElaborazione,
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
import { annunciaDopoInserimento } from "../src/features/editor/utils/editor-annuncio";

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

// ─────────────────────────────────────────────────────────────────────────────
// L'ANNUNCIO ARRIVA DOPO L'INSERIMENTO, ANCHE DOVE NON C'È UN'ANCORA (voce 95)
//
// `corsaConImmagine` qui sopra copre le operazioni che lavorano SU un oggetto
// già sul foglio: lì l'attesa ha un'ancora e l'effetto sta sull'immagine.
// «Importa immagine» e «Apri PDF» stanno nella barra in alto, e il pannello
// Immagini inserisce una foto remota: producono un'immagine che ancora non
// esiste, quindi nessuna ancora — il loro segnale è un avviso, non un effetto.
//
// ⚠️ MA LA PARTE CHE MENTIVA È LA STESSA, ED ERA RIMASTA FUORI DALLA VOCE 95.
// Quelle porte chiamavano `editor?.addImage(...)` SENZA aspettarla e poi
// annunciavano: `toast.dismiss` sull'attesa dell'import, `toast.success("PDF
// aggiunto al foglio")` sul PDF. Quindi:
//  · l'attesa si spegneva — o il successo compariva — col foglio ancora vuoto,
//    perché `addImage` rientra prima che Fabric abbia caricato l'URL;
//  · un inserimento **non avvenuto** — caricamento fallito, oppure nessun
//    foglio: i due casi in cui `addImage` risolve `false` — veniva comunque
//    dichiarato riuscito.
// È lo stesso difetto che la voce 95 aveva chiuso su «Rimuovi sfondo», sulle
// due porte che non passavano da nessuna corsa condivisa. Queste erano la
// terza, la quarta e la quinta.
//
// ⚠️ LE PROVE STANNO QUI E NON SU `navbar.tsx`: quel file è un componente React
// con la sessione, i menu e i dialoghi dentro, e non si monta senza un browser.
// Quello che si può sbagliare in silenzio è l'ORDINE — annunciare prima o dopo
// — e l'ordine vive tutto in questa funzione. Che le porte ci passino davvero
// lo prova il censimento in `elaborazione-manifesto.test.ts`, con la sua
// mutazione: due livelli, come per il resto della voce.
// ─────────────────────────────────────────────────────────────────────────────

test("ANNUNCIO: «fatto» si dice solo DOPO che l'immagine è entrata davvero", async () => {
  let sblocca: (entrata: boolean) => void = () => {};
  const detto: string[] = [];
  const corsa = annunciaDopoInserimento({
    inserisci: () =>
      new Promise<boolean>((r) => {
        sblocca = r;
      }),
    riuscito: () => detto.push("fatto"),
    fallito: () => detto.push("errore"),
  });
  // ⚠️ Si lasciano girare i turni, per la stessa ragione scritta nella prova
  // «INSERIMENTO ANCORA APPESO»: guardare troppo presto vuol dire non guardare
  // niente. Col difetto rimesso — l'annuncio prima dell'`await` — a questo
  // punto «fatto» sarebbe già stato detto, col foglio ancora vuoto.
  for (let giro = 0; giro < 10; giro += 1) await Promise.resolve();
  assert.deepEqual(detto, [], "l'annuncio non può precedere l'inserimento");
  sblocca(true);
  assert.equal(await corsa, true);
  assert.deepEqual(detto, ["fatto"], "e arriva solo quando l'immagine è entrata");
});

test("ANNUNCIO: un inserimento a vuoto è un errore, non un successo silenzioso", async () => {
  const detto: string[] = [];
  const esito = await annunciaDopoInserimento({
    // `false` = Fabric ha richiamato il callback con un'immagine senza `width`,
    // oppure non c'era un foglio. In tutti e due i casi sul foglio non è
    // entrato niente, e dichiararlo inserito è la bugia della voce 95.
    inserisci: async () => false,
    riuscito: () => detto.push("fatto"),
    fallito: () => detto.push("errore"),
  });
  assert.equal(esito, false);
  assert.deepEqual(detto, ["errore"]);
});

test("ANNUNCIO: senza editor non si dichiara niente di riuscito", async () => {
  const detto: string[] = [];
  // `editor?.addImage(...)` con l'editor non ancora pronto torna `undefined`:
  // è il caso «manca la tela», e non deve passare per riuscito.
  const esito = await annunciaDopoInserimento({
    inserisci: () => undefined,
    riuscito: () => detto.push("fatto"),
    fallito: () => detto.push("errore"),
  });
  assert.equal(esito, false);
  assert.deepEqual(detto, ["errore"]);
});

test("ANNUNCIO: se l'inserimento solleva, l'errore vero arriva a chi deve scriverlo", async () => {
  const detto: unknown[] = [];
  const esito = await annunciaDopoInserimento({
    inserisci: async () => {
      throw new Error("rete caduta");
    },
    riuscito: () => detto.push("fatto"),
    fallito: (err) => detto.push(err),
  });
  // ⚠️ Non risolleva: il chiamante è dentro un `input.onchange`, dove una
  // promessa rifiutata non la raccoglie nessuno — la stessa ragione per cui
  // `addImage` non rifiuta mai.
  assert.equal(esito, false);
  assert.equal((detto[0] as Error)?.message, "rete caduta");
});

// ─────────────────────────────────────────────────────────────────────────────
// UN ANNUNCIO CHE ESPLODE NON E' UN INSERIMENTO FALLITO (voce 95)
//
// ⚠️ IL COMMENTO PROMETTEVA UNA COSA CHE IL CODICE NON FACEVA. Diceva: «
// `riuscito()` sta FUORI dal `try`: se fosse dentro, un errore sollevato
// dall'annuncio stesso finirebbe in `fallito()`, e la persona vedrebbe tutti e
// due i messaggi». Stando fuori dal `try`, pero', quell'errore usciva dalla
// funzione: la promessa veniva **rifiutata**. E i due chiamanti della barra in
// alto avevano un `try/catch` intorno all'`await`, che il rifiuto lo
// riprendeva e chiamava `fallito(errore)` — cioe' esattamente i due messaggi
// insieme, per la strada opposta a quella descritta.
//
// E la seconda promessa — «NON RILANCIA … i chiamanti stanno dentro un
// `onchange` o un `onClick`, dove una promessa rifiutata non la raccoglie
// nessuno» — era falsa insieme alla prima: rilanciava, e i due chiamanti che
// usano `void …` sarebbero finiti in un rifiuto non gestito. Reggeva solo
// perche' quei due passavano un `riuscito` vuoto: una garanzia per combinazione
// dei chiamanti, non per costruzione — che e' il contrario di cio' che il
// commento affermava.
// ─────────────────────────────────────────────────────────────────────────────

test("NOTIFICATORE ROTTO: l'annuncio che esplode non chiama `fallito`", async () => {
  const chiamate: string[] = [];
  const rotture: unknown[] = [];
  const esito = await annunciaDopoInserimento({
    inserisci: async () => true,
    riuscito: () => {
      chiamate.push("riuscito");
      throw new Error("toast esploso");
    },
    fallito: () => chiamate.push("fallito"),
    avvisoRotto: (err) => rotture.push(err),
  });
  // L'immagine E' entrata: l'esito non puo' diventare falso perche' il toast
  // che lo raccontava e' andato storto.
  assert.equal(esito, true);
  assert.deepEqual(chiamate, ["riuscito"], "`fallito` non deve entrare in gioco");
  assert.equal(
    (rotture[0] as Error)?.message,
    "toast esploso",
    "la rottura dell'annuncio si registra a parte, non come inserimento fallito",
  );
});

test("NOTIFICATORE ROTTO: la promessa non viene MAI rifiutata", async () => {
  let rifiutata = false;
  await annunciaDopoInserimento({
    inserisci: async () => true,
    riuscito: () => {
      throw new Error("toast esploso");
    },
    fallito: () => assert.fail("`fallito` non deve entrare in gioco"),
    avvisoRotto: () => {},
  }).catch(() => {
    rifiutata = true;
  });
  assert.equal(
    rifiutata,
    false,
    "un rifiuto qui diventa `fallito(errore)` nei chiamanti col catch, e un rifiuto non gestito negli altri",
  );
});

test("NOTIFICATORE ROTTO: senza `avvisoRotto` la rottura si registra comunque", async () => {
  const originale = console.error;
  const righe: unknown[] = [];
  console.error = (...a: unknown[]) => {
    righe.push(a[0]);
  };
  try {
    const esito = await annunciaDopoInserimento({
      inserisci: async () => true,
      riuscito: () => {
        throw new Error("toast esploso");
      },
      fallito: () => assert.fail("`fallito` non deve entrare in gioco"),
    });
    assert.equal(esito, true);
    assert.ok(righe.length >= 1, "una rottura silenziosa e' una rottura che nessuno correggera'");
  } finally {
    console.error = originale;
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// I FILTRI COMPLESSI, ORA FUORI DAL THREAD (voce 95, confine canonico ROADMAP:768)
//
// Marco chiedeva tre stati visibili — in corso, completata, errore — ANCHE per i
// filtri complessi, e SENZA bloccare l'interfaccia. La vecchia corsa
// «paint-then-freeze» (`corsaSincronaVisibile`, `avviaElaborazioneBloccante`) e'
// stata RIMOSSA: i preset passano da `applicaFiltriFuoriThread`, che calcola nel
// worker e usa la stessa macchina a stati qui sotto. Restano da provare, di
// questo modulo, i due stati che i filtri usano: «completata» (il terzo stato,
// che non e' un inserimento) e la fila che si libera appena il lavoro finisce.
// Il comportamento del runner (mutex, tre stati, salvataggio, rollback) e'
// provato in `filtri-runner*.test.ts`; il cablaggio in `filtri-cablaggio.test.ts`.
// ─────────────────────────────────────────────────────────────────────────────

test("FILTRI (off-thread): «completata» e' uno stato visibile, e si spegne da solo", () => {
  const c = canvas();
  avviaElaborazione(c, oggetto(), "elab.generico" as never, 1000);
  completaElaborazione(c, 1200);
  assert.equal(faseVisibile(leggiElaborazione(c), 1200), "completata");
  assert.equal(
    faseVisibile(leggiElaborazione(c), 1200 + SOGLIA_COMPLETATA_MS - 1),
    "completata",
    "e resta visibile abbastanza da essere letta",
  );
  assert.equal(
    faseVisibile(leggiElaborazione(c), 1200 + SOGLIA_COMPLETATA_MS),
    "niente",
    "poi si spegne senza bisogno di un timer suo",
  );
  fineElaborazione(c);
});

test("FILTRI (off-thread): durante «completata» la fila e' libera, e un errore vince comunque", () => {
  const c = canvas();
  avviaElaborazione(c, oggetto(), "elab.generico" as never, 0);
  completaElaborazione(c, 0);
  assert.equal(elaborazioneInCorso(c), false, "un lavoro finito non blocca il successivo");
  assert.equal(
    avviaElaborazione(c, oggetto(), "elab.sfondo" as never, 10),
    true,
    "e infatti il successivo parte",
  );
  erroreElaborazione(c, "rotto");
  assert.equal(faseVisibile(leggiElaborazione(c), 10), "errore");
  chiudiErrore(c);
});


// ─────────────────────────────────────────────────────────────────────────────
// «NON RIFIUTA MAI», ANCHE QUANDO ESPLODE PURE `avvisoRotto` (voce 95, audit).
//
// Controesempio reale: se il notificatore pertinente (`riuscito` a inserimento
// avvenuto, `fallito` a inserimento mancato) solleva E ANCHE `avvisoRotto`
// solleva, `annunciaDopoInserimento` non deve rifiutare, e deve conservare
// l'esito VERO dell'inserimento (true se e' entrato, false se no). La
// segnalazione secondaria ricade in console, senza toccare l'esito.
// ─────────────────────────────────────────────────────────────────────────────
for (const inserito of [true, false]) {
  test(`annunciaDopoInserimento: doppio errore (${inserito ? "riuscito" : "fallito"} + avvisoRotto sollevano) non rifiuta e preserva l'esito`, async () => {
    let esito: boolean | undefined;
    await assert.doesNotReject(async () => {
      esito = await annunciaDopoInserimento({
        inserisci: () => Promise.resolve(inserito),
        riuscito: () => {
          throw new Error("riuscito rotto");
        },
        fallito: () => {
          throw new Error("fallito rotto");
        },
        avvisoRotto: () => {
          throw new Error("anche avvisoRotto rotto");
        },
      });
    });
    assert.equal(esito, inserito, "l'esito reale dell'inserimento resta quello vero");
  });
}
