// ─────────────────────────────────────────────────────────────────────────────
// APPLICARE UN EFFETTO PRESET, FUORI DAL THREAD — MODULO DIFFERITO (voce 95).
//
// `use-editor` lo raggiunge con `import()`, quindi ne' questo modulo ne' il runner
// pesante entrano nel budget dell'apertura editor. `preparaCatena` costruisce la
// catena (PREPARE-ONLY: niente `applyFilters` sul thread); il RUNNER possiede i tre
// stati, il mutex, «Riprova», il worker, il render e UN salvataggio atteso.
//
// ⚠️ IL CONFRONTO PRIMA/DOPO VIVE QUI (voce 114, cablato il 18/8): dentro il
// modulo differito, così `use-editor` resta sottile e la tenda si accende da
// qualunque pannello accenda il filtro. L'esito della corsa esce dalla
// chiusura; l'imbuto riceve il bersaglio e gestisce lui l'istantanea.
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
  const { conConfronto } = await import("@/features/editor/utils/editor-confronto");
  let esito: EsitoFiltro = "fallito";
  await conConfronto(canvas, ancora, "confronto.op.filtro", async () => {
    esito = await applicaFiltriFuoriThread({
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
    // ⚠️ LA TENDA SOLO SE LA CORSA E' `fatto`: `fallito`, `occupato` e
    // `annullato` non hanno un «dopo» da confrontare, e una tenda accesa
    // sull'errore nasconderebbe proprio la UI che deve raccontarlo (trovato
    // dalla smoke dell'elaborazione, iniezione d'errore). undefined = tenda
    // sul bersaglio; null = niente tenda e istantanea revocata.
    return esito === "fatto" ? undefined : null;
  });
  return esito;
};
