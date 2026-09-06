// ─────────────────────────────────────────────────────────────────────────────
// IL CONFINE LEGGERO DEL CARICAMENTO (voce 95).
//
// Un solo punto da cui passano i `loadFromJSON`/`enlivenObjects` che possono
// portare immagini filtrate. Si decide la strada con una classificazione PURA e
// conservativa:
//   · `nessuno`    → via NATIVA, niente import pesante;
//   · `solo-neutri`→ via LEGGERA: strip + rivivifica, NIENTE worker/kernel e
//     NIENTE applyFilters sincrono — i pixel non cambiano;
//   · `effettivi`  → chunk PESANTE via import(): strip + rivivifica + calcolo
//     FUORI dal thread (un tipo ignoto finisce qui e fallisce visibilmente).
//
// Accetta JSON oggetto O stringa: la stringa si parsa PRIMA di classificare, cosi'
// una stringa con filtri non finisce grezza in Fabric (che li applicherebbe in
// modo sincrono). La promise risolve a caricamento (e installazione) FINITO.
// ─────────────────────────────────────────────────────────────────────────────
import { classificaFiltri } from "@/features/editor/utils/carica-filtri-strip";
import {
  caricaNeutri,
  dipendenzeNeutri,
  dipendenzeEnlivenNeutri,
  enliveniNeutri,
} from "@/features/editor/utils/carica-neutri";
import { enliven } from "@/features/editor/utils/carica-riviva";
import { recuperaInterazioneTesto } from "@/features/editor/utils/text-interaction";

const normalizza = (json: any): any => (typeof json === "string" ? JSON.parse(json) : json);

export interface OpzioniCaricamento {
  caricaConFiltri?: (canvas: any, json: any) => Promise<void>;
  caricaNeutri?: (canvas: any, json: any) => Promise<void>;
}

export const caricaJsonSenzaCongelare = async (
  canvas: any,
  json: any,
  opts: OpzioniCaricamento = {},
): Promise<void> => {
  const originale = normalizza(json);
  const j = originale && Array.isArray(originale.objects)
    ? { ...originale, objects: originale.objects.map((o: any) => o && typeof o === "object" ? recuperaInterazioneTesto(o) : o) }
    : originale;
  const classe = classificaFiltri(j);

  if (classe === "nessuno") {
    await new Promise<void>((risolvi, rifiuta) => {
      try {
        canvas.loadFromJSON(j, () => risolvi());
      } catch (e) {
        rifiuta(e);
      }
    });
    return;
  }

  if (classe === "solo-neutri") {
    const neutra = opts.caricaNeutri ?? ((c: any, jj: any) => caricaNeutri(c, jj, dipendenzeNeutri()));
    await neutra(canvas, j);
    return;
  }

  const pesante =
    opts.caricaConFiltri ??
    (async (c: any, jj: any) => {
      const m = await import("@/features/editor/utils/carica-con-filtri");
      return m.caricaConFiltri(c, jj, m.dipendenzeCaricamento());
    });
  await pesante(canvas, j);
};

// ── LA GUARDIA DEI CALLSITE: prosegue solo dopo un install riuscito, e RILASCIA
//    SEMPRE lo stato (busy/skipSave/pageTransition) nel `finally`. ─────────────
export interface GanciCaricamento {
  /** Prima del caricamento (es. armare `busy`/`skipSave`). */
  prima?: () => void;
  /** Dopo un caricamento+installazione RIUSCITO: save/render/export. */
  suSuccesso: () => void | Promise<void>;
  /** Su fallimento: NON si prosegue. Puo' essere atteso. L'errore si PROPAGA
   *  comunque, cosi' chi attende (undo/redo/export) non vede un falso successo. */
  suErrore?: (e: unknown) => void | Promise<void>;
  /** SEMPRE, riuscito o no: rilascia lo stato. */
  sempre?: () => void;
}

export const caricaEProsegui = async (
  canvas: any,
  json: any,
  ganci: GanciCaricamento,
  carica: (canvas: any, json: any) => Promise<void> = caricaJsonSenzaCongelare,
): Promise<void> => {
  try {
    ganci.prima?.(); // protetto: se `prima` esplode, si tratta come un fallimento
    await carica(canvas, json);
    await ganci.suSuccesso(); // solo dopo che l'install e' riuscito
  } catch (e) {
    if (ganci.suErrore) {
      // ⚠️ Un `suErrore` (anche async) che RIFIUTA non deve rimpiazzare l'errore
      // originale: chi attende deve vedere la causa vera del fallimento.
      try {
        await ganci.suErrore(e);
      } catch (e2) {
        console.error("[carica] suErrore ha sollevato", e2);
      }
    }
    // ⚠️ SI PROPAGA l'errore ORIGINALE: mai un falso successo dopo un restore
    // fallito, e mai l'errore di suErrore al posto della causa vera.
    throw e;
  } finally {
    ganci.sempre?.(); // rilascio garantito, riuscito o no — mai save dopo un restore fallito
  }
};

// ── LA VARIANTE ENLIVEN (incolla, blocchi): stessa classificazione, ma reidrata
//    una LISTA di oggetti e torna gli oggetti vivi. ─────────────────────────────
export interface OpzioniEnliven {
  enliven?: (payload: any[]) => Promise<any[]>;
  enliveniNeutri?: (payload: any[]) => Promise<any[]>;
  enliveniConFiltri?: (payload: any[]) => Promise<any[]>;
}

const enlivenNativo = (payload: any[]): Promise<any[]> => enliven(payload);

export const enliveniSenzaCongelare = async (
  payload: any[],
  opts: OpzioniEnliven = {},
): Promise<any[]> => {
  payload = payload.map((o) => o && typeof o === "object" ? recuperaInterazioneTesto(o) : o);
  const classe = classificaFiltri({ objects: payload });

  if (classe === "nessuno") {
    return (opts.enliven ?? enlivenNativo)(payload);
  }
  if (classe === "solo-neutri") {
    const neutra = opts.enliveniNeutri ?? ((p: any[]) => enliveniNeutri(p, dipendenzeEnlivenNeutri()));
    return neutra(payload);
  }
  const pesante =
    opts.enliveniConFiltri ??
    (async (p: any[]) => {
      const m = await import("@/features/editor/utils/carica-con-filtri");
      return m.enliveniConFiltri(p, m.dipendenzeEnliven());
    });
  return pesante(payload);
};
