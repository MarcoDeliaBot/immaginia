import type { fabric } from "fabric";

import type { GanciCaricamento } from "@/features/editor/utils/carica-async";
import { normalizzaSfondoPagina } from "@/features/editor/utils/page-background";
import { createWorkspace, ensureWorkspace } from "@/features/editor/utils/pages";
import {
  normalizzaFormeTesto,
  senzaTracciatiDelTesto,
} from "@/features/editor/utils/text-effects";

// ------------------------------------------------------------
// ORCHESTRAZIONE DEL CAMBIO PAGINA, FUORI DA use-editor (voce 95, sotto-fase
// budget). `switchPage` in use-editor congela la pagina uscente e prepara
// `finish`; poi DELEGA qui il caricamento della pagina entrante, restando un
// chiamante sottile.
//
// Qui vive l'unica logica delicata del cambio pagina:
//  - si PARSA e NORMALIZZA il JSON PRIMA di armare la transizione o svuotare la
//    tela: un JSON malformato non deve appendere `pageTransitionRef` ne' lasciare
//    la pagina in BIANCO;
//  - al SUCCESSO: ensureWorkspace, normalizzaSfondoPagina, normalizzaFormeTesto,
//    poi `finish` (che salva/centra), solo a pagina davvero caricata;
//  - al FALLIMENTO: NIENTE `finish` (la tela e' gia' vuota: salverebbe una
//    pagina VUOTA), si rilascia solo `pageTransitionRef.current = false`.
//
// Il confine di caricamento (`carica-async`) resta DIFFERITO con import() a
// runtime: worker/kernel e la logica leggera restano FUORI dal budget
// dell'apertura editor, e nessun `applyFilters` gira sul thread.
// ------------------------------------------------------------

// Confine di caricamento DIFFERITO: raggiunto con import() a runtime.
const caricaEProsegui = (
  ...a: Parameters<typeof import("@/features/editor/utils/carica-async")["caricaEProsegui"]>
) => import("@/features/editor/utils/carica-async").then((m) => m.caricaEProsegui(...a));

// Il caricatore vero e' il confine differito; il parametro `carica` di
// `TransizionePaginaDeps` e' un seam iniettabile SOLO per i test deterministici.
type Caricatore = (canvas: fabric.Canvas, json: unknown, ganci: GanciCaricamento) => Promise<void>;

export interface TransizionePaginaDeps {
  canvas: fabric.Canvas;
  json: string;
  w: number;
  h: number;
  pageTransitionRef: { current: boolean };
  finish: () => void;
  carica?: Caricatore;
}

/**
 * Carica la pagina entrante. Ritorna `false` se il JSON e' malformato: in quel
 * caso la tela e `pageTransitionRef` restano INTATTI (il chiamante non ha ancora
 * svuotato nulla). Con `true` la transizione e' armata e il caricamento e' in
 * volo (o la pagina vuota e' gia' stata creata).
 */
export const eseguiTransizionePagina = ({
  canvas,
  json,
  w,
  h,
  pageTransitionRef,
  finish,
  carica,
}: TransizionePaginaDeps): boolean => {
  // 1) PARSE/NORMALIZZA PRIMA di armare la transizione o svuotare la tela.
  let datiPagina: unknown = null;
  if (json) {
    try {
      datiPagina = senzaTracciatiDelTesto(JSON.parse(json) as unknown);
    } catch (e) {
      console.error("[pagina] JSON malformato: transizione annullata", e);
      return false; // la tela NON viene svuotata, `pageTransitionRef` NON viene armato
    }
  }

  // 2) da qui la tela viene svuotata: la transizione e' armata.
  pageTransitionRef.current = true;
  canvas.discardActiveObject();
  canvas.clear();

  if (datiPagina) {
    const load = carica ?? caricaEProsegui;
    // ⚠️ UN SOLO gestore di fallimento, condiviso da `suErrore` e dal `.catch`
    // esterno. Il fallimento puo' arrivare in DUE modi:
    //  - dentro il caricamento: `caricaEProsegui` invoca `suErrore` e poi RILANCIA
    //    l'errore originale, quindi `suErrore` e il `.catch` scattano entrambi;
    //  - PRIMA del caricamento: se il `import(carica-async)` del confine differito
    //    fallisce, `suErrore` non scatta mai e SOLO il `.catch` esterno lo vede.
    // Senza il `.catch` che ripristina, un import fallito lascerebbe
    // `pageTransitionRef` appeso (tela svuotata, autosave sospeso). `gestita`
    // rende reset e log IDEMPOTENTI: mai doppio log quando entrambi i percorsi
    // scattano. NIENTE `finish()`: salverebbe una pagina VUOTA.
    let gestita = false;
    const fallita = (e: unknown) => {
      if (gestita) return;
      gestita = true;
      console.error("[pagina] cambio", e);
      pageTransitionRef.current = false;
    };
    void load(canvas, datiPagina, {
      suSuccesso: () => {
        ensureWorkspace(canvas, w, h); // paracadute pagina avvelenata (18/7)
        normalizzaSfondoPagina(canvas); // vedi loadJson: i blocchi non sono nel JSON
        normalizzaFormeTesto(canvas);
        finish(); // salva/centra SOLO a pagina caricata davvero
      },
      suErrore: fallita,
    }).catch(fallita);
  } else {
    createWorkspace(canvas, w, h);
    finish();
  }
  return true;
};
