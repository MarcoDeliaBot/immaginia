import { fabric } from "fabric";
import { t } from "@/lib/i18n";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): raggiunto con import() a
// runtime, cosi' worker/kernel E la logica leggera del confine restano FUORI
// dal budget dell'apertura editor. Le semantiche (await/errore/atomicita')
// restano quelle del modulo.
const caricaJsonSenzaCongelare = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaJsonSenzaCongelare"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaJsonSenzaCongelare(...a));

export interface PageState {
  id: string;
  name: string;
  // JSON serializzato di canvas.toJSON(JSON_KEYS) per QUESTA pagina.
  // "" = pagina vuota (nessun contenuto salvato ancora) — stessa
  // convenzione già usata per i progetti nuovi (vedi banner.tsx).
  json: string;
}

interface ProjectPagesEnvelope {
  v: 2;
  activePageId: string;
  pages: PageState[];
  /**
   * VOCE 229 — fin dove la storia della collaborazione (registro `seq` delle
   * operazioni) era GIÀ riflessa in questo json quando è stato salvato. Chi
   * riapre la usa per non farsi contraddire dalla storia vecchia: un oggetto
   * assente da qui ma «vivo» per operazioni fino a questo cursore è un
   * `elimina` perso per strada, non una nascita. Assente nei progetti salvati
   * prima della voce 229: si legge 0, cioè «riapplica tutto», come prima.
   */
  collabCursore?: number;
}

export const newPageId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `p_${Date.now()}_${Math.random().toString(36).slice(2)}`;

const newId = newPageId;

/**
 * VOCE 229 (seconda metà) — l'id della pagina di un progetto SENZA busta
 * (json vuoto, o foglio nudo pre-16/7) è DETERMINISTICO, non casuale: la
 * collaborazione scrive la pagina dentro la chiave delle operazioni
 * (`p::<pagina>::<oggetto>`, vedi progetto-collaborativo.ts), e due sessioni
 * che aprono lo stesso progetto mai salvato in forma v2 devono chiamare la
 * stanza allo stesso modo — con un id inventato per sessione non
 * convergerebbero mai. L'unicità serve solo DENTRO il progetto (le stanze
 * sono per progetto): la pagina sola non collide con niente, e le pagine
 * aggiunte dopo prendono id casuali come sempre.
 */
export const ID_PAGINA_SOLA = "pagina-1";

// Limite di sicurezza: evita JSON enormi e strisce pagina ingestibili.
// Nessun piano Pro dietro, solo un tetto ragionevole (Canva free ne mette
// uno anche più basso su alcuni progetti).
export const MAX_PAGES = 30;

// ── Nomi pagina automatici e localizzati (fix lingua mista, 17/7) ────────
// Un nome è "automatico" se è vuoto O se combacia col vecchio default
// salvato nei progetti esistenti ("Pagina 3", "Page 3"): in quel caso la
// UI mostra l'etichetta nella lingua CORRENTE, calcolata dalla posizione.
// Un nome scritto dall'utente (qualsiasi altra stringa) resta intoccato.
// Effetto collaterale voluto: se un utente rinomina una pagina proprio
// "Page 2", torna un'etichetta automatica — comportamento auto-sanante.
export const isAutoPageName = (name: string | null | undefined): boolean =>
  !name || !name.trim() || /^(pagina|page)\s*\d*$/i.test(name.trim());

/** Nome da MOSTRARE per una pagina: quello custom, o l'etichetta
 *  localizzata "Page N"/"Pagina N" in base alla posizione corrente. */
export const pageDisplayName = (
  name: string | null | undefined,
  index: number,
): string =>
  isAutoPageName(name) ? `${t("pages.page")} ${index + 1}` : (name as string).trim();

/**
 * MULTI-PAGINA (#35) — NESSUNA migrazione del database. Il campo esistente
 * `project.json` (text, NOT NULL) continua a essere l'UNICA fonte: qui lo
 * leggiamo e lo normalizziamo SEMPRE nella forma multi-pagina, qualunque
 * sia il formato con cui è stato salvato:
 *   1. ""  → progetto nuovo/mai salvato (banner.tsx crea sempre json:"") →
 *      1 pagina vuota.
 *   2. JSON grezzo di un canvas fabric (TUTTI i progetti creati prima del
 *      16/7, formato pre-esistente: {version, objects, ...}) → avvolto
 *      com'è come pagina singola "Pagina 1". Zero rischio di perdita dati:
 *      la stringa originale non viene toccata, solo incapsulata.
 *   3. Busta {v:2, activePageId, pages:[...]} (nuovo formato multi-pagina)
 *      → usata così com'è.
 * La retrocompatibilità vive SOLO qui, in lettura — mai un batch/migrazione
 * da eseguire sul DB di produzione.
 */
export function normalizeProjectJson(raw: string | undefined): {
  pages: PageState[];
  activePageId: string;
} {
  const soloPage = (json: string) => {
    // id deterministico, MAI casuale: vedi ID_PAGINA_SOLA qui sopra.
    const id = ID_PAGINA_SOLA;
    // name vuoto = nome AUTOMATICO: l'etichetta localizzata ("Page 1" /
    // "Pagina 1") viene calcolata al render da pageDisplayName, così il
    // cambio lingua si riflette subito e nessuna stringa localizzata
    // finisce baked nel JSON salvato.
    return { pages: [{ id, name: "", json }], activePageId: id };
  };

  if (!raw || !raw.trim()) {
    return soloPage("");
  }

  let parsed: any;
  try {
    parsed = JSON.parse(raw);
  } catch {
    // stringa non-JSON valida: non far esplodere l'editor, trattala come vuota
    return soloPage("");
  }

  if (
    parsed &&
    typeof parsed === "object" &&
    parsed.v === 2 &&
    Array.isArray(parsed.pages) &&
    parsed.pages.length > 0
  ) {
    const pages: PageState[] = parsed.pages.map((p: any) => ({
      id: typeof p?.id === "string" && p.id ? p.id : newId(),
      // il nome salvato si conserva tale e quale; se manca resta ""
      // (= automatico, localizzato al render da pageDisplayName)
      name: typeof p?.name === "string" ? p.name : "",
      json: typeof p?.json === "string" ? p.json : "",
    }));
    const activePageId = pages.some((p) => p.id === parsed.activePageId)
      ? parsed.activePageId
      : pages[0].id;
    return { pages, activePageId };
  }

  // Formato vecchio (pre 16/7): canvas grezzo, non una busta {pages:[...]}
  return soloPage(raw);
}

/**
 * La busta di progetto — cioè `{v:2, pages:[…]}` — oppure `null` se questa
 * stringa è soltanto un foglio (il formato di `canvas.toJSON`).
 *
 * ── PERCHE' NON BASTA `normalizeProjectJson` (voce 108) ──
 * Quella funzione risponde sempre: un foglio nudo glielo si dà e lei lo
 * avvolge come pagina unica, che in lettura dal database è la cosa giusta —
 * i progetti di prima del 16/7 sono fatti così. Ma «File → Apri» deve
 * **distinguere**: un foglio va caricato sul canvas, una busta va rimessa
 * pagina per pagina. Con una funzione che dice sempre di sì, aprire una copia
 * di soccorso di cinque pagine ne avrebbe rimessa una — e senza un errore.
 *
 * ⚠️ Non duplica il riconoscimento: quando la busta c'è, la normalizzazione
 * (id mancanti, nomi automatici, pagina attiva che non esiste più) resta
 * quella di `normalizeProjectJson`. Qui si aggiunge solo la domanda.
 */
export function bustaProgetto(raw: string | undefined): {
  pages: PageState[];
  activePageId: string;
} | null {
  if (!raw || !raw.trim()) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const forse = parsed as Partial<ProjectPagesEnvelope> | null;
  if (
    !forse ||
    typeof forse !== "object" ||
    forse.v !== 2 ||
    !Array.isArray(forse.pages) ||
    forse.pages.length === 0
  ) {
    return null;
  }
  return normalizeProjectJson(raw);
}

export function serializePages(
  pages: PageState[],
  activePageId: string,
  collabCursore?: number,
): string {
  const envelope: ProjectPagesEnvelope = { v: 2, activePageId, pages };
  // Solo un cursore vero (> 0): scrivere 0 sporcherebbe le buste dei progetti
  // che la collaborazione non l'hanno mai vista.
  if (
    typeof collabCursore === "number" &&
    Number.isFinite(collabCursore) &&
    collabCursore > 0
  ) {
    envelope.collabCursore = Math.floor(collabCursore);
  }
  return JSON.stringify(envelope);
}

/**
 * Il cursore della collaborazione scritto nella busta, o 0 se non c'è (busta
 * vecchia, foglio nudo pre-16/7, json malformato). Vedi `collabCursore` qui
 * sopra: 0 significa «la storia si riapplica tutta», il comportamento di
 * prima della voce 229.
 */
export function cursoreCollaborazioneSalvato(raw: string | undefined): number {
  if (!raw || !raw.trim()) return 0;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return 0;
  }
  const forse = parsed as Partial<ProjectPagesEnvelope> | null;
  if (!forse || typeof forse !== "object" || forse.v !== 2) return 0;
  const cursore = forse.collabCursore;
  return typeof cursore === "number" && Number.isFinite(cursore) && cursore > 0
    ? Math.floor(cursore)
    : 0;
}

/**
 * Ricostruisce il rettangolo "clip" (il foglio bianco con ombra) esattamente
 * come use-editor.ts fa al primo montaggio — estratto qui per essere riusato
 * anche per creare pagine vuote e per le miniature offscreen, senza
 * duplicare la stessa logica in tre posti diversi.
 */
export function createWorkspace(
  canvas: fabric.StaticCanvas,
  width: number,
  height: number,
) {
  const workspace = new fabric.Rect({
    width,
    height,
    name: "clip",
    fill: "white",
    selectable: false,
    hasControls: false,
    shadow: new fabric.Shadow({
      color: "rgba(0,0,0,0.8)",
      blur: 5,
    }),
  });

  canvas.add(workspace);
  canvas.centerObject(workspace);
  (canvas as fabric.Canvas).clipPath = workspace;

  return workspace;
}

/**
 * PARACADUTE (18/7): garantisce che sul canvas esista un workspace "clip"
 * con dimensioni sane. Un json avvelenato (salvato senza foglio o con
 * foglio 0×0 — vedi progetto rotto di Marco) prima uccideva l'editor con
 * la pagina bianca "Application error"; ora il foglio viene ricreato e si
 * continua a lavorare. Usato da: caricamento iniziale, Apri JSON,
 * cambio pagina.
 */
export function ensureWorkspace(
  canvas: fabric.StaticCanvas,
  width = 900,
  height = 1200,
) {
  const ws = (canvas.getObjects() as fabric.Object[]).find(
    (o) => o.name === "clip",
  ) as fabric.Rect | undefined;
  if (ws && ws.width && ws.height) return ws;
  if (ws) canvas.remove(ws);
  return createWorkspace(canvas, width, height);
}

/**
 * Miniatura (data URL PNG) di UNA pagina a partire dal suo JSON, con un
 * fabric.StaticCanvas offscreen (mai montato nel DOM, mai visibile) —
 * pattern trovato nell'analisi di muhammadusman/react-editor (16/7).
 * Stessa tecnica di ritaglio/scala già in uso in generateSaveOptions/
 * savePng (crop via left/top/width/height + multiplier), solo applicata a
 * un canvas offscreen invece che a quello live.
 */
export function renderPageThumbnail(
  json: string,
  projectWidth: number,
  projectHeight: number,
  maxDim = 200,
): Promise<string> {
  return new Promise((resolve) => {
    let staticCanvas: fabric.StaticCanvas | null = null;
    let settled = false;
    const done = (url: string) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      try {
        staticCanvas?.dispose();
      } catch {
        // il canvas potrebbe essere già stato smontato dal timeout
      }
      resolve(url);
    };
    // Immagini remote irraggiungibili non devono lasciare una card in attesa
    // per sempre. La pagina fallita resta un placeholder; le altre proseguono.
    const timeout = setTimeout(() => done(""), 4_000);
    try {
      staticCanvas = new fabric.StaticCanvas(document.createElement("canvas"));
    } catch {
      done("");
      return;
    }

    const finish = (ws?: {
      left?: number;
      top?: number;
      width?: number;
      height?: number;
    }) => {
      const width = ws?.width || projectWidth;
      const height = ws?.height || projectHeight;
      const multiplier = Math.min(maxDim / width, maxDim / height, 1);

      try {
        const url = staticCanvas.toDataURL({
          format: "png",
          quality: 0.7,
          multiplier,
          width,
          height,
          left: ws?.left ?? 0,
          top: ws?.top ?? 0,
        } as any);
        done(url);
      } catch {
        done("");
      }
    };

    if (!json) {
      const ws = createWorkspace(staticCanvas, projectWidth, projectHeight);
      staticCanvas.renderAll();
      finish(ws);
      return;
    }

    try {
      const data = JSON.parse(json);
      void caricaJsonSenzaCongelare(staticCanvas, data)
        .then(() => {
          if (!staticCanvas || settled) return;
          normalizeWatermarkStack(staticCanvas);
          staticCanvas.renderAll();
          const ws = staticCanvas
            .getObjects()
            .find((o: any) => o.name === "clip") as fabric.Rect | undefined;
          finish(ws);
        })
        .catch((e) => { console.error("[miniatura] carica", e); finish(); });
    } catch {
      finish();
    }
  });
}

// Riesportato per comodità: chi crea/duplica pagine serializza sempre con
// le stesse chiavi custom usate dal resto dell'editor (undo/redo incluso).
export { JSON_KEYS };
