// ─────────────────────────────────────────────────────────────────────────────
// APPLICARE UN EFFETTO PRESET, FUORI DAL THREAD — MODULO DIFFERITO (voce 95).
//
// `use-editor` lo raggiunge con `import()`, quindi ne' questo modulo ne' il runner
// pesante entrano nel budget dell'apertura editor. `preparaCatena` costruisce la
// catena (PREPARE-ONLY: niente `applyFilters` sul thread); il RUNNER possiede i tre
// stati, il mutex, «Riprova», il worker, il render e UN salvataggio atteso.
// ─────────────────────────────────────────────────────────────────────────────
import { fabric } from "fabric";

import { t } from "@/lib/i18n";
import { costruisciCatenaFiltri } from "@/features/editor/utils/editor-object-helpers";
import type { EsitoFiltro } from "@/features/editor/utils/filtri-fuori-thread";

type ImmagineConFiltro = fabric.Image & { filterName?: string };

export const applicaEffettoPreset = async (
  canvas: fabric.Canvas,
  save: () => void,
  value: string,
): Promise<EsitoFiltro> => {
  const ancora = canvas.getActiveObject();
  const immagini = canvas
    .getActiveObjects()
    .filter((o) => o.type === "image") as fabric.Image[];
  const { applicaFiltriFuoriThread } = await import(
    "@/features/editor/utils/filtri-fuori-thread"
  );
  return applicaFiltriFuoriThread({
    canvas,
    ancora,
    immagini,
    messaggio: "elab.generico",
    testoErrore: t("toast.genericError"),
    riprova: () => {
      void applicaEffettoPreset(canvas, save, value);
    },
    preparaCatena: () => {
      for (const image of immagini) {
        (image as ImmagineConFiltro).filterName = value;
        costruisciCatenaFiltri(image);
      }
    },
    salva: () => save(),
  });
};
