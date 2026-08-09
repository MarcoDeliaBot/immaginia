import { fabric } from "fabric";

import { indirizzoInterno } from "@/lib/storage/indirizzo-interno";

// ─────────────────────────────────────────────────────────────────────────────
// L'IMMAGINE DI SFONDO NON SI TOCCA (7/8)
//
// Marco: «devo poter impostare anche un'immagine come sfondo e quando
// l'immagine è impostata come sfondo non può essere toccata o spostata, come fa
// Canva. Il fondo non è solo un colore, può essere anche un'immagine».
//
// ── COSA C'ERA PRIMA, MISURATO IN BROWSER ──
// Mettere una foto come sfondo funzionava gia' — `setBackgroundImage` la
// posiziona a coprire e la manda in fondo. Ma l'oggetto che ne usciva era un
// oggetto qualunque: `selectable: true`, `evented: true`, con le maniglie, e si
// spostava. Bastava un clic distratto sul foglio per prendere lo sfondo invece
// del disegno, e trascinarlo. In tutto il progetto `isPageBackground` compariva
// in tre punti — dove nasce, nell'elenco delle proprieta' salvate, e nel
// pannello Livelli che lo legge per scrivere «· immagine» — e **non lo bloccava
// nessuno**.
//
// ── PERCHE' `evented: false` E NON IL BLOCCO NORMALE ──
// Nel progetto esiste gia' `applyLockProps` (voce #60), che e' il blocco «alla
// Canva» per un elemento qualsiasi: resta cliccabile — apposta, per poterlo
// sbloccare — ma non si muove. Per lo sfondo non basta, e la differenza e'
// tutta nell'esperienza: lo sfondo copre **tutto il foglio**, quindi se resta
// cliccabile diventa il bersaglio predefinito di ogni clic a vuoto. Si
// vorrebbe deselezionare e invece si seleziona lui. Canva infatti non lo
// seleziona affatto: il clic gli passa attraverso.
//
// Da qui `evented: false` — la stessa scelta gia' fatta per il livello di
// ritocco del timbro clone (26/7, «Un livello sopra la foto ruba i clic»), e
// per la stessa ragione. E come li', **resta raggiungibile dal pannello**:
// `setActiveObject` funziona anche su un oggetto non cliccabile.
//
// ⚠️ I BLOCCHI DI MOVIMENTO CI SONO LO STESSO, e non sono ridondanti: se un
// giorno qualcosa lo rendesse attivo (il pannello Livelli, un comando, una
// selezione multipla), senza di loro tornerebbe trascinabile — e il difetto
// rientrerebbe dalla finestra senza che nessuno abbia toccato questa riga.
//
// ── E VA RIAPPLICATO AL CARICAMENTO ──
// `isPageBackground` viaggia nel JSON (sta in `JSON_KEYS`), ma `selectable` e
// `evented` no: Fabric ricostruisce l'immagine coi suoi valori predefiniti.
// Senza `normalizzaSfondoPagina` sui due percorsi di caricamento, il blocco
// varrebbe **solo nella sessione in cui hai messo la foto**: riaprendo il
// progetto domani sarebbe di nuovo trascinabile. E' il tipo di difetto che non
// si vede provando subito dopo aver scritto il codice.
// ─────────────────────────────────────────────────────────────────────────────

export type OggettoSfondo = fabric.Object & { isPageBackground?: boolean };

/** Vero se questo oggetto e' l'immagine di sfondo della pagina. */
export const eSfondoPagina = (o?: fabric.Object | null): boolean =>
  !!o && !!(o as OggettoSfondo).isPageBackground;

/** L'immagine di sfondo della pagina, se c'e'. Ce n'e' al massimo una. */
export const trovaSfondoPagina = (
  canvas: fabric.Canvas,
): fabric.Object | undefined => canvas.getObjects().find(eSfondoPagina);

/**
 * Rende l'oggetto uno sfondo vero: invisibile al mouse e immobile.
 *
 * Non tocca posizione ne' scala — quelle le decide chi lo crea, e ricalcolarle
 * qui vorrebbe dire spostare lo sfondo di qualcuno a ogni caricamento.
 */
export const applicaPropSfondoPagina = (o: fabric.Object) => {
  (o as OggettoSfondo).isPageBackground = true;
  o.set({
    // il clic gli passa attraverso: e' questa la riga che Marco ha chiesto
    selectable: false,
    evented: false,
    hasControls: false,
    hasBorders: false,
    // ⚠️ cintura E bretelle: vedi il commento in cima
    lockMovementX: true,
    lockMovementY: true,
    lockRotation: true,
    lockScalingX: true,
    lockScalingY: true,
    // ⚠️ Lo sfondo ENTRA nell'esportazione: e' la foto della pagina, non un
    // oggetto di servizio. (Il commento che stava qui parlava della selezione a
    // rettangolo, che pero' la esclude per un'altra ragione — `evented: false`.
    // Riga giusta, targhetta sbagliata: corretta il 9/8.)
    excludeFromExport: false,
  });
  o.setCoords();
};

// ─────────────────────────────────────────────────────────────────────────────
// AGGIUSTARE LO SFONDO (9/8)
//
// Marco: «quando e' impostata come sfondo, voglio poterla aggiustare, spostare,
// modificare, allargare, e poi, dopo una volta impostata come sfondo, non si
// puo' toccare come a un altro tipo di livello».
//
// Il blocco del 7/8 non era sbagliato: era **senza porta d'ingresso**. Aveva una
// via d'uscita («Togli la foto di sfondo») e nessun modo di correggere
// l'inquadratura — una foto entrata storta si poteva solo buttare e rimettere.
// Adesso il blocco resta il comportamento normale, e si apre a richiesta.
//
// ⚠️ LO STATO STA IN UNA WeakMap LEGATA AL CANVAS, non in una chiusura.
// `buildEditor` viene ricostruito a ogni salvataggio, quindi una variabile
// dichiarata li' si azzera al primo `save()`: la modalita' si chiuderebbe da
// sola nel fotogramma dopo, senza nessun errore e con i test unitari verdi.
// E' la trappola gia' pagata dal timbro clone il 26/7, e la casa giusta e'
// questa — la stessa scelta di `utils/editor-stamp.ts`.
// ─────────────────────────────────────────────────────────────────────────────
const inModifica = new WeakMap<fabric.Canvas, true>();

/** Vero se lo sfondo di questo foglio e' momentaneamente sbloccato. */
export const sfondoInModifica = (canvas: fabric.Canvas): boolean => inModifica.has(canvas);

/**
 * Sblocca lo sfondo e lo seleziona: da qui si sposta, si allarga, si ritaglia
 * con le maniglie vere, come un oggetto qualsiasi.
 */
export const apriModificaSfondo = (canvas: fabric.Canvas): boolean => {
  const sfondo = trovaSfondoPagina(canvas);
  if (!sfondo) return false;
  sfondo.set({
    selectable: true,
    evented: true,
    hasControls: true,
    hasBorders: true,
    lockMovementX: false,
    lockMovementY: false,
    lockRotation: false,
    lockScalingX: false,
    lockScalingY: false,
  });
  sfondo.setCoords();
  inModifica.set(canvas, true);
  canvas.setActiveObject(sfondo);
  canvas.requestRenderAll();
  return true;
};

/**
 * Richiude: i blocchi tornano, la selezione si scioglie. Idempotente.
 *
 * ⚠️ NON tocca posizione ne' scala: quello che la persona ha appena aggiustato
 * e' il punto di tutta la modalita'. Rimettere l'inquadratura «a posto» qui
 * sarebbe cancellare il suo lavoro nel momento in cui lo conferma.
 */
export const chiudiModificaSfondo = (canvas: fabric.Canvas): boolean => {
  if (!inModifica.has(canvas)) return false;
  inModifica.delete(canvas);
  const sfondo = trovaSfondoPagina(canvas);
  if (sfondo) {
    applicaPropSfondoPagina(sfondo);
    if (canvas.getActiveObject() === sfondo) canvas.discardActiveObject();
  }
  canvas.requestRenderAll();
  return true;
};

/**
 * Richiude la modifica quando la selezione se ne va altrove.
 *
 * ⚠️ Sta qui e si aggancia agli eventi del foglio — non a un pulsante — per la
 * stessa ragione dei connettori e del timbro: e' il **gesto**. Una modalita'
 * che si chiude solo premendo «Fatto» resterebbe aperta a chi clicca altrove,
 * e da quel momento lo sfondo sarebbe di nuovo trascinabile per sbaglio: cioe'
 * esattamente il difetto che il blocco esiste per impedire.
 */
export const attachSfondoModifica = (canvas: fabric.Canvas, save: () => void) => {
  const chiudiSeUscito = () => {
    if (!inModifica.has(canvas)) return;
    const attivo = canvas.getActiveObject();
    // se sto ancora lavorando proprio su di lui, non e' un'uscita
    if (attivo && eSfondoPagina(attivo)) return;
    chiudiModificaSfondo(canvas);
    save();
  };
  canvas.on("selection:cleared", chiudiSeUscito);
  canvas.on("selection:updated", chiudiSeUscito);
  canvas.on("selection:created", chiudiSeUscito);
  return () => {
    canvas.off("selection:cleared", chiudiSeUscito);
    canvas.off("selection:updated", chiudiSeUscito);
    canvas.off("selection:created", chiudiSeUscito);
  };
};

/**
 * Rimette lo sfondo in ordine dopo un caricamento: blocchi riapplicati e
 * posizione nella pila subito sopra il foglio.
 *
 * Idempotente: chiamarla due volte non cambia niente, quindi si puo' mettere in
 * ogni percorso di caricamento senza doversi chiedere se un altro l'ha gia'
 * fatto.
 */
export const normalizzaSfondoPagina = (canvas: fabric.Canvas) => {
  const sfondo = trovaSfondoPagina(canvas);
  if (!sfondo) return;
  applicaPropSfondoPagina(sfondo);
  // ⚠️ Anche la POSIZIONE nella pila si ristabilisce. Un JSON puo' arrivare da
  // una versione vecchia, da un import, o da una sessione in cui l'oggetto e'
  // stato spostato in avanti quando ancora si poteva: uno «sfondo» davanti al
  // disegno non e' uno sfondo, e' un velo che copre il lavoro.
  const foglio = canvas.getObjects().find((o) => o.name === "clip");
  if (foglio) sfondo.moveTo(canvas.getObjects().indexOf(foglio) + 1);
  else sfondo.moveTo(0);
};

/**
 * Il pezzo che le DUE strade hanno in comune: geometria, marchio, posizione
 * nella pila. L'oggetto deve essere GIA' sul canvas.
 *
 * ⚠️ Esiste perche' fino al 9/8 le strade erano due e facevano cose diverse.
 * Dal pannello «Sfondo» usciva uno sfondo vero; dal menu del tasto destro
 * («Imposta immagine come sfondo») usciva un'immagine grande messa in fondo —
 * senza `isPageBackground`, quindi ancora trascinabile, ancora nell'elenco dei
 * livelli, e la riga «Sfondo» del pannello continuava a mostrare il colore.
 * Segnalato da Marco con uno scatto: «l'immagine del gelato colorato non e'
 * andata nello sfondo». Adesso c'e' una funzione sola, e due strade che la
 * chiamano: due strade non possono piu' divergere se il lavoro lo fa una.
 */
const sistemaComeSfondo = (
  canvas: fabric.Canvas,
  img: fabric.Object,
  foglio: fabric.Object,
) => {
  const fw = foglio.width ?? 0;
  const fh = foglio.height ?? 0;
  const iw = img.width ?? 1;
  const ih = img.height ?? 1;
  // `max` e non `min`: si COPRE il foglio, non ci si sta dentro. Con `min`
  // resterebbero due bande vuote sui lati, che come sfondo non ha senso.
  const scala = Math.max(fw / iw, fh / ih);
  // ⚠️ Di sfondi ce n'e' UNO per pagina: l'eventuale precedente esce. Il
  // confronto `o !== img` serve al caso in cui si promuova a sfondo una foto
  // che sfondo lo e' gia' — senza, si cancellerebbe proprio quella.
  canvas
    .getObjects()
    .filter((o) => eSfondoPagina(o) && o !== img)
    .forEach((o) => canvas.remove(o));
  img.set({
    left: (foglio.left ?? 0) + fw / 2 - (iw * scala) / 2,
    top: (foglio.top ?? 0) + fh / 2 - (ih * scala) / 2,
    scaleX: scala,
    scaleY: scala,
    angle: 0,
    name: "Sfondo",
  });
  applicaPropSfondoPagina(img);
  // una foto nuova chiude l'eventuale modifica in corso: si stava aggiustando
  // un'immagine che da qui in poi non e' piu' lo sfondo
  inModifica.delete(canvas);
  img.moveTo(canvas.getObjects().indexOf(foglio) + 1);
  // ⚠️ Va deselezionato per forza: da qui in poi `evented: false` lo rende
  // invisibile al mouse, quindi una selezione lasciata attiva mostrerebbe le
  // maniglie di un oggetto che non risponde piu' a nessun gesto.
  canvas.discardActiveObject();
  canvas.requestRenderAll();
};

/**
 * Promuove a sfondo un'immagine **gia' sul foglio** — la strada del menu del
 * tasto destro e del pulsante nella barra dell'immagine.
 *
 * Torna `false` (e non tocca niente) se non c'e' una selezione, se non e'
 * un'immagine o se il foglio non c'e': chi chiama decide se e cosa dire.
 */
export const promuoviASfondoPagina = (
  canvas: fabric.Canvas,
  oggetto: fabric.Object | undefined | null,
  foglio: fabric.Object | undefined | null,
): boolean => {
  if (!oggetto || oggetto.type !== "image" || !foglio) return false;
  sistemaComeSfondo(canvas, oggetto, foglio);
  return true;
};

/** Toglie l'immagine di sfondo. Il colore o il gradiente sotto restano. */
export const togliSfondoPagina = (canvas: fabric.Canvas): boolean => {
  const sfondo = trovaSfondoPagina(canvas);
  if (!sfondo) return false;
  inModifica.delete(canvas);
  canvas.remove(sfondo);
  canvas.requestRenderAll();
  return true;
};

/**
 * Mette una foto come sfondo della pagina: coprente, centrata, dietro a tutto e
 * gia' bloccata.
 *
 * ⚠️ Stava dentro `use-editor.ts` fino al 7/8, e si e' spostata qui perche' quel
 * file ha sfondato il suo tetto (2269 righe su 2245) proprio con questo lavoro.
 * Il tetto NON e' stato alzato: si e' pagato il posto. Ed e' anche la casa
 * giusta, visto che qui c'e' gia' tutto il resto dello sfondo.
 */
export const impostaSfondoPagina = (
  canvas: fabric.Canvas,
  url: string,
  foglio: fabric.Object,
  fatto: () => void,
) => {
  fabric.Image.fromURL(
    indirizzoInterno(url),
    (img) => {
      // ⚠️ Prima sul canvas, poi sistemata: `sistemaComeSfondo` la colloca
      // nella pila con `moveTo`, e per farlo deve trovarcela gia' dentro.
      canvas.add(img);
      sistemaComeSfondo(canvas, img, foglio);
      fatto();
    },
    { crossOrigin: "anonymous" },
  );
};
