import type { fabric } from "fabric";
import type { MutableRefObject } from "react";

import { JSON_KEYS } from "@/features/editor/serialization-keys";
import {
  bustaProgetto,
  ensureWorkspace,
  type PageState,
  serializePages,
} from "@/features/editor/utils/pages";
import { downloadFile } from "@/features/editor/utils";
import { ensureCanvasObjectIds } from "@/features/editor/utils/object-id";
import { normalizeWatermarkStack } from "@/features/editor/utils/watermark";
import {
  normalizzaFormeTesto,
  senzaTracciatiDelTesto,
} from "@/features/editor/utils/text-effects";
import { normalizzaSfondoPagina } from "@/features/editor/utils/page-background";
import { jsonConIndirizziInterni } from "@/lib/storage/indirizzo-interno";

// ⚠️ Confine di caricamento DIFFERITO (voce 95): raggiunto con import() a
// runtime, cosi' worker/kernel E la logica leggera del confine restano FUORI
// dal budget dell'apertura editor. Le semantiche (await/errore/atomicita')
// restano quelle del modulo.
const caricaEProsegui = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaEProsegui"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaEProsegui(...a));

interface EsportaProgettoInteroArgs {
  canvas: fabric.Canvas;
  pages: readonly PageState[];
  activePageId: string;
  filename?: string;
}

/**
 * La copia di soccorso contiene la stessa busta multipagina inviata al server,
 * non soltanto il foglio Fabric attualmente visibile.
 */
export const esportaProgettoIntero = ({
  canvas,
  pages,
  activePageId,
  filename,
}: EsportaProgettoInteroArgs): void => {
  const jsonAttiva = JSON.stringify(canvas.toJSON(JSON_KEYS));
  const pagine = pages.map((pagina) =>
    pagina.id === activePageId ? { ...pagina, json: jsonAttiva } : pagina,
  );
  const busta = serializePages(pagine, activePageId);
  downloadFile(
    `data:text/json;charset=utf-8,${encodeURIComponent(busta)}`,
    "json",
    filename,
  );
};

interface CaricaJsonProgettoArgs {
  json: string;
  canvas: fabric.Canvas;
  sostituisciPagine: (pages: PageState[], activePageId: string) => void;
  azzeraCronologia: () => void;
  comunicaPagine: () => void;
  save: () => void;
  autoZoom: () => void;
  skipSave: MutableRefObject<boolean>;
  /**
   * VOCE 229 (revisione 26/8) — lo stesso ref che `switchPage` arma per tutta
   * la transizione (`pageTransitionRef`): finché è alto, il sondaggio della
   * collaborazione salta il giro. Senza, «File → Apri» lasciava un buco: fra
   * lo svuotamento del canvas e la fine del caricamento asincrono un giro
   * fotografava la tela vuota e spediva `elimina` VERI per tutta la pagina
   * (prova: tests/file-apri-sondaggio.test.ts). Opzionale solo per i banchi
   * di prova: l'editor lo passa sempre.
   */
  transizione?: MutableRefObject<boolean>;
}

/**
 * Riconosce e ripristina la busta del progetto intero; se riceve il JSON di un
 * singolo foglio, applica le stesse normalizzazioni usate dall'editor.
 */
export const caricaJsonProgetto = (args: CaricaJsonProgettoArgs): void => {
  const {
    json,
    canvas,
    sostituisciPagine,
    azzeraCronologia,
    comunicaPagine,
    save,
    autoZoom,
    skipSave,
    transizione,
  } = args;
  const busta = bustaProgetto(json);
  if (busta) {
    sostituisciPagine(busta.pages, busta.activePageId);
    azzeraCronologia();
    comunicaPagine();
    const attiva =
      busta.pages.find((pagina) => pagina.id === busta.activePageId) ??
      busta.pages[0];
    if (!attiva?.json?.trim()) {
      canvas.getObjects().forEach((oggetto) => canvas.remove(oggetto));
      ensureWorkspace(canvas);
      ensureCanvasObjectIds(canvas);
      canvas.renderAll();
      save();
      autoZoom();
      return;
    }
    caricaJsonProgetto({ ...args, json: attiva.json });
    return;
  }

  const data = senzaTracciatiDelTesto(
    JSON.parse(jsonConIndirizziInterni(json)),
  );
  const previousSkip = skipSave.current;
  skipSave.current = true;
  // La transizione si arma come in `switchPage`: il sondaggio non deve
  // fotografare la tela nel buco fra lo svuotamento e la fine del load.
  const previousTransizione = transizione?.current ?? false;
  if (transizione) transizione.current = true;
  void caricaEProsegui(canvas, data, {
    suSuccesso: () => {
      ensureWorkspace(canvas);
      ensureCanvasObjectIds(canvas);
      normalizeWatermarkStack(canvas);
      normalizzaSfondoPagina(canvas);
      normalizzaFormeTesto(canvas);
      // ⚠️ ORDINE: si ripristinano `skipSave` e la transizione PRIMA di
      // `save()`, altrimenti il salvataggio girerebbe soppresso.
      skipSave.current = previousSkip;
      if (transizione) transizione.current = previousTransizione;
      save();
      autoZoom();
    },
    // Fallback su fallimento: ripristina comunque lo stato (niente save).
    sempre: () => {
      skipSave.current = previousSkip;
      if (transizione) transizione.current = previousTransizione;
    },
  }).catch((e) => console.error("[busta] carica", e));
};
