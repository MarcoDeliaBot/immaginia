// ─────────────────────────────────────────────────────────────────────────────
// CONNETTORI — collegamento al canvas Fabric (25/7).
//
// La geometria sta in `connectors.ts` ed è pura. Qui c'è la parte che tocca
// Fabric: creare il legame, ridisegnarlo quando le caselle si muovono, e
// toglierlo quando una delle due sparisce.
//
// Un connettore è **due** oggetti con lo stesso `connectorId`: la linea (senza
// riempimento) e la punta (piena). Sono nature diverse — un path non può
// essere insieme pieno e vuoto — ma vivono e muoiono insieme.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import {
  arrowHeadPath,
  connectorGeometry,
  partiDaTogliere,
  type Box,
  type ConnectorPart,
  type ConnectorStyle,
} from "@/features/editor/utils/connectors";
import { direzioneDelTesto } from "@/features/editor/utils/testo-nella-forma";
import {
  ensureEditorObjectId,
  getEditorObjectId,
  newEditorObjectId,
} from "@/features/editor/utils/object-id";
import {
  layoutDiagram,
  midpointOf,
  type LayoutEdge,
  type LayoutNode,
} from "@/features/editor/utils/diagram-layout";

export interface ConnectorLink {
  id: string;
  from: string;
  to: string;
  style: ConnectorStyle;
  kind: "line" | "head" | "label";
}

export const getConnectorLink = (object: fabric.Object): ConnectorLink | null => {
  const link = (object as unknown as { connector?: ConnectorLink }).connector;
  return link && typeof link.from === "string" && typeof link.to === "string" ? link : null;
};

export const isConnector = (object: fabric.Object): boolean => !!getConnectorLink(object);

/** Il riquadro dell'oggetto in coordinate del foglio (zoom escluso). */
export const boxOf = (object: fabric.Object): Box => {
  const rect = object.getBoundingRect(true, true);
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
};

/**
 * Riscrive il tracciato di un path esistente.
 * Si aggiorna l'oggetto invece di ricrearlo: ricrearlo a ogni movimento
 * perderebbe la selezione, la posizione nella pila dei livelli e la cronologia.
 */
const applyPath = (object: fabric.Path, d: string): void => {
  const next = new fabric.Path(d);
  object.set({
    path: (next as unknown as { path: unknown }).path,
    width: next.width,
    height: next.height,
    pathOffset: (next as unknown as { pathOffset: fabric.Point }).pathOffset,
    left: next.left,
    top: next.top,
  } as Partial<fabric.Path>);
  object.setCoords();
};

const findById = (canvas: fabric.Canvas, id: string): fabric.Object | undefined =>
  canvas.getObjects().find((object) => getEditorObjectId(object) === id);

/**
 * Il foglio torna l'ultimo in fondo.
 *
 * ⚠️ **PERCHE' ESISTE, E COSA COSTAVA NON AVERLA (misurato il 13/8).**
 * `sendToBack` manda il connettore sotto le caselle — che e' l'intento — ma
 * anche **sotto la PAGINA**, e la pagina e' `evented`. Fabric cerca il
 * bersaglio di un clic dall'alto verso il basso: trovava la pagina (indice 2)
 * prima del connettore (indice 1), e siccome la pagina e' `selectable: false`
 * il clic non selezionava niente. Censimento sul punto cliccato:
 *
 *     [0] connector:head   contiene=false
 *     [1] connector:line   contiene=TRUE      ← il clic era sulla linea
 *     [2] clip             contiene=true      ← ma vinceva questo
 *
 * Conseguenza: **un connettore non si poteva selezionare**. Non e' solo il
 * doppio clic della voce 43 — e' anche il motivo per cui le etichette dal
 * pannello, scritte il 26/7, non le poteva applicare nessuno: `Applica`
 * chiede un connettore selezionato, e selezionarlo era impossibile. La
 * funzione c'era e non era raggiungibile, che dall'esterno e' identico al non
 * averla.
 *
 * L'indice si controlla prima di riordinare: durante un trascinamento questa
 * funzione gira a ogni fotogramma, e a regime non fa niente.
 */
const fogliInFondo = (canvas: fabric.Canvas): void => {
  const oggetti = canvas.getObjects();
  const clip = oggetti.find((object) => object.name === "clip");
  if (clip && oggetti.indexOf(clip) !== 0) canvas.sendToBack(clip);
};

export interface CreateConnectorOptions {
  canvas: fabric.Canvas;
  from: fabric.Object;
  to: fabric.Object;
  style?: ConnectorStyle;
  color?: string;
  width?: number;
  /** Con la punta si legge la direzione; senza, è un semplice legame. */
  arrow?: boolean;
}

/** Crea il legame fra due oggetti. Torna gli oggetti aggiunti al canvas. */
export const createConnector = ({
  canvas,
  from,
  to,
  style = "spezzato",
  color = "#1A1533",
  width = 2,
  arrow = true,
}: CreateConnectorOptions): fabric.Object[] => {
  const fromId = getEditorObjectId(from);
  const toId = getEditorObjectId(to);
  if (!fromId || !toId || fromId === toId) return [];

  const connectorId = newEditorObjectId("conn");
  const geometry = connectorGeometry({ from: boxOf(from), to: boxOf(to), style });

  const common = {
    // Il connettore si seleziona (per colore e spessore) ma non si trascina:
    // trascinarlo lo staccherebbe dalle caselle, che è esattamente ciò che un
    // connettore non deve poter fare.
    lockMovementX: true,
    lockMovementY: true,
    hasControls: false,
    objectCaching: false,
    name: "connector",
  } as const;

  const line = new fabric.Path(geometry.d, {
    ...common,
    fill: "",
    stroke: color,
    strokeWidth: width,
    strokeLineJoin: "round",
    strokeLineCap: "round",
  });
  (line as unknown as { objectId: string }).objectId = newEditorObjectId();
  (line as unknown as { connector: ConnectorLink }).connector = {
    id: connectorId,
    from: fromId,
    to: toId,
    style,
    kind: "line",
  };

  const objects: fabric.Object[] = [line];

  if (arrow) {
    const head = new fabric.Path(arrowHeadPath(geometry.tip, geometry.angle, 6 + width * 3), {
      ...common,
      fill: color,
      stroke: "",
    });
    (head as unknown as { objectId: string }).objectId = newEditorObjectId();
    (head as unknown as { connector: ConnectorLink }).connector = {
      id: connectorId,
      from: fromId,
      to: toId,
      style,
      kind: "head",
    };
    objects.push(head);
  }

  for (const object of objects) canvas.add(object);
  // I connettori stanno SOTTO le caselle: una linea che passa sopra il testo
  // rende il diagramma illeggibile. Ma non sotto la PAGINA: vedi `fogliInFondo`.
  for (const object of objects) canvas.sendToBack(object);
  fogliInFondo(canvas);
  canvas.requestRenderAll();
  return objects;
};

/**
 * Ridisegna tutti i connettori dalle posizioni attuali delle caselle.
 * Se una delle due estremità non c'è più, il connettore si toglie: una freccia
 * appesa al vuoto è peggio di nessuna freccia.
 */
export const refreshConnectors = (canvas: fabric.Canvas): number => {
  let updated = 0;
  const orphans: fabric.Object[] = [];

  for (const object of canvas.getObjects()) {
    const link = getConnectorLink(object);
    if (!link) continue;
    const from = findById(canvas, link.from);
    const to = findById(canvas, link.to);
    if (!from || !to) {
      orphans.push(object);
      continue;
    }
    const geometry = connectorGeometry({
      from: boxOf(from),
      to: boxOf(to),
      style: link.style,
    });
    // Riapplica i vincoli: dopo un caricamento da JSON l'oggetto torna un path
    // qualunque, e un connettore trascinabile si staccherebbe dalle caselle.
    object.set({ lockMovementX: true, lockMovementY: true, hasControls: false });

    // L'etichetta (26/7) non è un path: si sposta, non si ridisegna. Sta sul
    // punto medio misurato LUNGO la linea, perché su un gomito il punto medio
    // fra gli estremi cadrebbe fuori dal tracciato.
    if (link.kind === "label") {
      const mid = midpointOf(geometry.points);
      object.set({ left: mid.x, top: mid.y, originX: "center", originY: "center" });
      object.setCoords();
      updated++;
      continue;
    }
    try {
      applyPath(
        object as fabric.Path,
        link.kind === "head"
          ? arrowHeadPath(geometry.tip, geometry.angle, 6 + (object.strokeWidth ?? 2) * 3)
          : geometry.d,
      );
      updated++;
    } catch {
      // un path che non si aggiorna resta com'era: meglio una linea vecchia
      // che un canvas rotto
    }
  }

  for (const object of orphans) canvas.remove(object);
  // Anche qui, e non solo alla creazione: i progetti salvati PRIMA di oggi
  // hanno i connettori sotto la pagina, e riaprendoli resterebbero
  // inselezionabili per sempre. Cosi' si raddrizzano da soli.
  if (updated) fogliInFondo(canvas);
  if (updated || orphans.length) canvas.requestRenderAll();
  return updated;
};

/**
 * Il connettore che sta sotto il puntatore, quando Fabric non lo vede.
 *
 * ⚠️ **PERCHE' SERVE (misurato il 13/8, con controllo positivo).** Facendo
 * doppio clic su una CASELLA l'evento arriva con `target=diagram` e tutto
 * funziona; facendo lo stesso gesto su una LINEA arriva con `target=clip` —
 * la pagina — anche col foglio rimesso all'indice 0 e anche quando
 * `findTarget`, chiamata a mano nello stesso punto, risponde `connector:line`.
 * Il risultato pratico e' che **un connettore non si poteva ne' selezionare
 * ne' aprire**: le etichette dal pannello, scritte il 26/7, non le poteva
 * applicare nessuno, perche' «Applica» chiede un connettore selezionato.
 *
 * Qui non si insegue oltre il perche' dentro Fabric. Si stabilisce una regola
 * che vale per una persona: **se il puntatore e' sulla freccia, il gesto e'
 * della freccia**, e un rettangolo trasparente grande quanto il foglio non
 * glielo toglie.
 *
 * Due dettagli che sono costati un giro ciascuno:
 *  · il confronto e' in coordinate della VISTA (`getPointer(e, true)` con
 *    `containsPoint`, che legge `lineCoords`). Mescolarle con quelle del
 *    foglio da' sempre «no».
 *  · la tolleranza di 6px non e' pigrizia: un connettore e' spesso 2px, e
 *    pretendere il pixel esatto vuol dire una funzione che sulla carta c'e' e
 *    in mano a una persona non si prende mai.
 */
const connettoreSotto = (
  canvas: fabric.Canvas,
  event: fabric.IEvent,
): { oggetto: fabric.Object; link: ConnectorLink } | null => {
  // Se sotto il puntatore c'e' un oggetto vero — una casella, un testo — il
  // gesto e' suo e non si tocca. Si interviene solo sul vuoto e sulla pagina.
  const nome = (event.target as { name?: string } | undefined)?.name;
  if (event.target && nome !== "clip") return null;
  const nativo = event.e as MouseEvent | undefined;
  if (!nativo) return null;
  const punto = canvas.getPointer(nativo, true);
  const T = 6;
  const intorno: Array<[number, number]> = [
    [0, 0], [T, 0], [-T, 0], [0, T], [0, -T],
    [T, T], [T, -T], [-T, T], [-T, -T],
  ];
  for (const [dx, dy] of intorno) {
    const dove = new fabric.Point(punto.x + dx, punto.y + dy);
    for (const oggetto of canvas.getObjects()) {
      const link = getConnectorLink(oggetto);
      if (link && link.kind !== "label" && oggetto.containsPoint(dove)) {
        return { oggetto, link };
      }
    }
  }
  return null;
};

/**
 * Tiene i connettori attaccati mentre si trascina.
 * Il ridisegno passa da requestAnimationFrame: durante un trascinamento
 * `object:moving` arriva decine di volte al secondo e ricalcolare a ogni
 * evento farebbe scattare il movimento.
 */
/** I pezzi di connettore che stanno sul foglio, ridotti a ciò che decide. */
const partiSulFoglio = (canvas: fabric.Canvas): ConnectorPart[] => {
  const parti: ConnectorPart[] = [];
  for (const oggetto of canvas.getObjects()) {
    const link = getConnectorLink(oggetto);
    const id = getEditorObjectId(oggetto);
    // Senza identità stabile il pezzo non si ritrova: si lascia stare invece
    // di inventarne una, che accoppierebbe fra loro oggetti senza id.
    if (link && id) parti.push({ objectId: id, connectorId: link.id, kind: link.kind });
  }
  return parti;
};

export const attachConnectorSync = (canvas: fabric.Canvas): (() => void) => {
  let pending = false;
  const schedule = () => {
    if (pending) return;
    pending = true;
    const run = () => {
      pending = false;
      refreshConnectors(canvas);
    };
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(run);
    else setTimeout(run, 16);
  };

  // ── L'ETICHETTA SI SCRIVE SULLA FRECCIA (voce 43, 13/8) ───────────────
  // Sta qui, accanto al ridisegno, per la stessa ragione dei connettori: e' il
  // GESTO, e deve valere anche col pannello chiuso.
  const onDoppioClic = (event: fabric.IEvent) => {
    const diretto = event.target ? getConnectorLink(event.target) : null;
    if (diretto) {
      apriEtichettaConnettore(canvas, diretto.id);
      return;
    }
    // ── ⚠️ LA PAGINA RUBA IL GESTO, E NON BASTA METTERLA IN FONDO ──────────
    // Misurato il 13/8 con un controllo positivo: facendo doppio clic su una
    // CASELLA l'evento arriva con `target=diagram` e funziona; facendo doppio
    // clic sulla LINEA arriva con `target=clip` — la pagina — anche col foglio
    // rimesso all'indice 0 e anche quando `findTarget`, chiamata a mano nello
    // stesso punto, risponde `connector:line`.
    //
    // Non si insegue oltre il perche' dentro Fabric: quello che conta e' che
    // **chi fa doppio clic su una freccia ha fatto doppio clic su una
    // freccia**, e un rettangolo trasparente grande quanto il foglio non deve
    // potergli togliere il gesto. Quindi quando il bersaglio e' la pagina si
    // guarda che cosa c'e' davvero sotto il puntatore.
    //
    // Il confronto e' in coordinate della VISTA (`getPointer(e, true)` e
    // `containsPoint`, che legge `lineCoords`): mescolarle con quelle del
    // foglio da' sempre «no», ed e' l'errore che mi ha fatto perdere due giri.
    const sotto = connettoreSotto(canvas, event);
    if (sotto) apriEtichettaConnettore(canvas, sotto.link.id);
  };

  // Il clic SELEZIONA la freccia, per la stessa ragione per cui il doppio clic
  // la apre: senza selezione il pannello «Etichetta» non ha su che cosa
  // lavorare, e il pulsante «Applica» risponde sempre «nessun connettore
  // selezionato». Era il caso fino al 13/8.
  const onGiu = (event: fabric.IEvent) => {
    // Una selezione multipla in corso non si tocca: chi ha appena preso due
    // caselle non voleva la freccia.
    if (canvas.getActiveObjects().length > 1) return;
    const sotto = connettoreSotto(canvas, event);
    if (!sotto || canvas.getActiveObject() === sotto.oggetto) return;
    canvas.setActiveObject(sotto.oggetto);
    canvas.requestRenderAll();
  };
  // mentre si scrive, l'etichetta si allarga con le parole e resta centrata
  // sul punto medio della linea
  const onTestoCambiato = (event: fabric.IEvent) => {
    const target = event.target;
    if (!target || getConnectorLink(target)?.kind !== "label") return;
    adattaEtichetta(target as fabric.Textbox);
    schedule();
  };
  // etichetta lasciata vuota → si toglie: un oggetto invisibile che si
  // seleziona per sbaglio e' peggio di nessuna etichetta
  const onUscitaDalTesto = (event: fabric.IEvent) => {
    const target = event.target;
    if (!target || getConnectorLink(target)?.kind !== "label") return;
    if (!String((target as fabric.Textbox).text ?? "").trim()) {
      canvas.remove(target);
      canvas.requestRenderAll();
    }
  };
  // ── UNA FRECCIA SE NE VA TUTTA INTERA (voce 43) ───────────────────────
  // Fabric toglie l'oggetto selezionato e basta: senza questa regola, Canc su
  // una freccia lascia sul foglio la punta (o la linea) e la sua etichetta,
  // appese al vuoto. Il riaggancio non le vede — lui toglie i legami a cui
  // manca una CASELLA, e qui le caselle ci sono ancora tutte e due.
  //
  // ⚠️ `object:removed` arriva DOPO che l'oggetto è uscito dalla lista: il suo
  // pezzo va aggiunto a mano, altrimenti `partiDaTogliere` non lo trova e la
  // regola non scatta mai.
  let staTogliendo = false;
  const onRimosso = (event: fabric.IEvent) => {
    if (staTogliendo || !event.target) return;
    const link = getConnectorLink(event.target);
    const id = getEditorObjectId(event.target);
    if (!link || !id) return;
    const via = partiDaTogliere(
      [...partiSulFoglio(canvas), { objectId: id, connectorId: link.id, kind: link.kind }],
      id,
    );
    if (!via.length) return;
    // La bandierina rende evidente che il giro finisce: togliendo i fratelli
    // arrivano altri `object:removed`, e senza si rientrerebbe qui a ogni giro.
    staTogliendo = true;
    try {
      for (const idFratello of via) {
        const fratello = findById(canvas, idFratello);
        if (fratello) canvas.remove(fratello);
      }
    } finally {
      staTogliendo = false;
    }
  };

  canvas.on("object:removed", onRimosso);
  canvas.on("mouse:dblclick", onDoppioClic);
  canvas.on("mouse:down", onGiu);
  canvas.on("text:changed", onTestoCambiato);
  canvas.on("text:editing:exited", onUscitaDalTesto);

  const events = [
    // `object:added` copre il caricamento di un progetto salvato: i connettori
    // si riagganciano da soli, senza che nessuno debba toccarli.
    "object:added",
    "object:moving",
    "object:scaling",
    "object:rotating",
    "object:modified",
    "object:removed",
  ] as const;
  for (const event of events) canvas.on(event, schedule);

  return () => {
    for (const event of events) canvas.off(event, schedule);
    canvas.off("object:removed", onRimosso);
    canvas.off("mouse:dblclick", onDoppioClic);
    canvas.off("mouse:down", onGiu);
    canvas.off("text:changed", onTestoCambiato);
    canvas.off("text:editing:exited", onUscitaDalTesto);
  };
};


/**
 * Sistema il diagramma: dispone le caselle a livelli seguendo le frecce e
 * ridisegna i connettori. Torna quante caselle ha spostato.
 *
 * La geometria sta in `diagram-layout.ts` (puro, con test): qui c'è solo il
 * passaggio da e verso Fabric.
 */
export const autoLayoutDiagram = (canvas: fabric.Canvas): number => {
  const shapes = canvas
    .getObjects()
    .filter((object) => !isConnector(object) && (object as { name?: string }).name === "diagram");
  if (shapes.length < 2) return 0;

  // Serve un'identità stabile: senza, il legame non si può ritrovare.
  const used = new Set(
    canvas
      .getObjects()
      .map((object) => getEditorObjectId(object))
      .filter((id): id is string => !!id),
  );
  for (const shape of shapes) ensureEditorObjectId(shape, used);

  const nodes: LayoutNode[] = shapes.map((shape) => {
    const rect = boxOf(shape);
    return {
      id: getEditorObjectId(shape) as string,
      width: rect.width,
      height: rect.height,
    };
  });
  const edges: LayoutEdge[] = [];
  const seen = new Set<string>();
  for (const object of canvas.getObjects()) {
    const link = getConnectorLink(object);
    // linea e punta sono due oggetti dello stesso legame: conta una volta
    if (!link || seen.has(link.id)) continue;
    seen.add(link.id);
    edges.push({ from: link.from, to: link.to });
  }

  // L'angolo in alto a sinistra di ciò che c'è già: il diagramma si riordina
  // dov'era, non salta in un altro punto del foglio.
  const originX = Math.min(...nodes.map((_, index) => boxOf(shapes[index]).left));
  const originY = Math.min(...nodes.map((_, index) => boxOf(shapes[index]).top));

  const placed = layoutDiagram(nodes, edges, { originX, originY });
  const byId = new Map(placed.map((entry) => [entry.id, entry]));

  let moved = 0;
  for (const shape of shapes) {
    const target = byId.get(getEditorObjectId(shape) as string);
    if (!target) continue;
    const current = boxOf(shape);
    // `boxOf` è il riquadro reale (bordo compreso): si sposta di quel delta,
    // invece di scrivere left/top, così una forma con stroke non slitta.
    shape.set({
      left: (shape.left ?? 0) + (target.left - current.left),
      top: (shape.top ?? 0) + (target.top - current.top),
    });
    shape.setCoords();
    moved++;
  }

  refreshConnectors(canvas);
  canvas.requestRenderAll();
  return moved;
};


/** Oltre questa larghezza l'etichetta va a capo invece di attraversare il
 *  diagramma: una riga lunghissima sopra una freccia copre le caselle. */
export const LARGHEZZA_ETICHETTA = 220;

/**
 * L'etichetta cresce con quello che ci si scrive.
 *
 * ⚠️ La larghezza NON si stima dal numero di caratteri (era
 * `clean.length * 10`): «si» e «見積もり» hanno la stessa lunghezza e larghezze
 * molto diverse, e questa etichetta esiste in 36 lingue. La misura la fa
 * Fabric: si toglie l'a capo dando una larghezza enorme, si legge la riga piu'
 * larga davvero disegnata, poi si stringe sul risultato.
 */
const adattaEtichetta = (label: fabric.Textbox): void => {
  // ⚠️ Il verso PRIMA della misura: cambia l'a capo, e misurare con un verso e
  // disegnare con l'altro darebbe una larghezza plausibile e sbagliata. Su una
  // freccia si scrive «نعم» come si scrive «sì».
  label.set({ direction: direzioneDelTesto(label.text) });
  label.set({ width: 4000 });
  label.initDimensions();
  let naturale = 0;
  for (let i = 0; i < (label.textLines?.length ?? 1); i++) {
    naturale = Math.max(naturale, label.getLineWidth(i));
  }
  label.set({
    width: Math.max(40, Math.min(LARGHEZZA_ETICHETTA, Math.ceil(naturale) + 8)),
  });
  label.initDimensions();
  label.setCoords();
};

/** L'oggetto etichetta di un connettore, se c'e'. */
const etichettaDi = (
  canvas: fabric.Canvas,
  connectorId: string,
): fabric.Textbox | undefined =>
  canvas.getObjects().find((object) => {
    const link = getConnectorLink(object);
    return link?.id === connectorId && link.kind === "label";
  }) as fabric.Textbox | undefined;

/** Il testo dell'etichetta di un connettore. Stringa vuota se non ce n'e'. */
export const getConnectorLabel = (canvas: fabric.Canvas, connectorId: string): string =>
  String(etichettaDi(canvas, connectorId)?.text ?? "");

/** Crea l'etichetta vuota o piena e la aggancia al legame. */
const creaEtichetta = (
  canvas: fabric.Canvas,
  link: ConnectorLink,
  testo: string,
): fabric.Textbox => {
  const label = new fabric.Textbox(testo, {
    fontSize: 16,
    fill: "#1A1533",
    // Sfondo pieno: un'etichetta sopra la linea, senza fondo, si legge male
    // proprio nel punto in cui la linea passa.
    backgroundColor: "#ffffff",
    textAlign: "center",
    width: 60,
    originX: "center",
    originY: "center",
    // Non si trascina — sta sul punto medio della linea e ci resta — ma si
    // MODIFICA: `editable` e' quello che rende vero il doppio clic.
    lockMovementX: true,
    lockMovementY: true,
    hasControls: false,
    editable: true,
    objectCaching: false,
    name: "connector-label",
    // ⚠️ obbligatorio, non decorativo: senza, il Textbox rientra rotto dal
    // JSON del progetto (CLAUDE.md, gotcha Fabric). Mancava: un'etichetta
    // scritta oggi poteva non riaprirsi domani.
    styles: {},
  });
  (label as unknown as { objectId: string }).objectId = newEditorObjectId();
  (label as unknown as { connector: ConnectorLink }).connector = { ...link, kind: "label" };
  adattaEtichetta(label);
  canvas.add(label);
  return label;
};

/**
 * Apre l'etichetta di un connettore per scriverci dentro, creandola se non
 * c'e'. E' il gesto — doppio clic sulla freccia, o F2 con la freccia
 * selezionata — e non passa dal pannello: scrivere «si» su una biforcazione
 * e' la cosa che si fa piu' spesso in un diagramma, e mandare a cercare un
 * campo di testo a trecento pixel di distanza per una parola di due lettere e'
 * il modo di non farla fare a nessuno.
 *
 * Nasce vuota, non con un segnaposto: se chi l'ha aperta non scrive niente,
 * uscendo l'etichetta si toglie da sola e sul foglio non resta nulla.
 */
export const apriEtichettaConnettore = (
  canvas: fabric.Canvas,
  connectorId: string,
): boolean => {
  let label = etichettaDi(canvas, connectorId);
  if (!label) {
    const parte = canvas
      .getObjects()
      .find((object) => getConnectorLink(object)?.id === connectorId);
    const link = parte ? getConnectorLink(parte) : null;
    if (!link) return false;
    label = creaEtichetta(canvas, link, "");
    refreshConnectors(canvas);
  }
  canvas.setActiveObject(label);
  label.enterEditing();
  label.selectAll();
  // ⚠️ Come per il testo dentro le forme: su un telefono è il fuoco sulla
  // casella nascosta a far uscire la tastiera. Senza, l'etichetta si apre in
  // scrittura e non ci si può scrivere — cioè la funzione c'è e non si usa.
  (label as unknown as { hiddenTextarea?: HTMLTextAreaElement | null })
    .hiddenTextarea?.focus?.();
  canvas.requestRenderAll();
  return true;
};

/**
 * Scrive (o cancella) l'etichetta di un connettore: è il «sì» e il «no» che
 * escono da una decisione, e senza di essi un diagramma con biforcazioni non
 * si legge.
 *
 * Testo vuoto = si toglie. Non si lascia un'etichetta vuota sul foglio: è un
 * oggetto invisibile che si seleziona per sbaglio.
 */
export const setConnectorLabel = (
  canvas: fabric.Canvas,
  connectorId: string,
  text: string,
): boolean => {
  const parts = canvas
    .getObjects()
    .filter((object) => getConnectorLink(object)?.id === connectorId);
  if (!parts.length) return false;

  const existing = parts.find((object) => getConnectorLink(object)?.kind === "label");
  const clean = text.trim();

  if (!clean) {
    if (existing) {
      canvas.remove(existing);
      canvas.requestRenderAll();
    }
    return true;
  }

  if (existing) {
    (existing as fabric.Textbox).set({ text: clean });
    adattaEtichetta(existing as fabric.Textbox);
    canvas.requestRenderAll();
    return true;
  }

  const line = parts.find((object) => getConnectorLink(object)?.kind === "line");
  const link = line ? getConnectorLink(line) : null;
  if (!link) return false;

  creaEtichetta(canvas, link, clean);
  refreshConnectors(canvas);
  return true;
};

/** L'id del connettore a cui appartiene l'oggetto selezionato, se ce n'è uno. */
export const selectedConnectorId = (canvas: fabric.Canvas): string | null => {
  for (const object of canvas.getActiveObjects()) {
    const link = getConnectorLink(object);
    if (link) return link.id;
  }
  return null;
};

/** Toglie i connettori che riguardano un oggetto (usato quando lo si elimina). */
export const removeConnectorsOf = (canvas: fabric.Canvas, objectId: string): number => {
  const targets = canvas
    .getObjects()
    .filter((object) => {
      const link = getConnectorLink(object);
      return link ? link.from === objectId || link.to === objectId : false;
    });
  for (const object of targets) canvas.remove(object);
  if (targets.length) canvas.requestRenderAll();
  return targets.length;
};
