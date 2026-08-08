// ─────────────────────────────────────────────────────────────────────────────
// APRIRE L'EDITOR CON UNO STRUMENTO GIÀ APERTO (27/7, punto 14 della coda).
//
// `?strumento=<id>` su `/demo` o `/editor/<id>`. Serve alle pagine-strumento
// (`/collage`, `/diagrammi`, `/rimuovi-sfondo`…): chi arriva da una ricerca per
// «collage online gratis» deve trovarsi davanti il collage, non l'editor vuoto
// con ventiquattro pannelli chiusi e nessun indizio su quale aprire.
//
// Il nome del parametro è in italiano come le pagine che lo usano: sono URL
// pubbliche, le legge una persona.
//
// PERCHÉ NON VALE PER TUTTI GLI STRUMENTI — e perché il filtro sta qui e non
// nella pagina che costruisce il link:
//
// · gli strumenti con `requiresSelection` (riempimento, filtro, bacchetta,
//   timbro…) vengono **richiusi immediatamente** da `onClearSelection`
//   nell'editor: senza niente di selezionato non hanno su cosa lavorare.
//   Un link a `?strumento=clone-stamp` aprirebbe un pannello che sparisce
//   nello stesso fotogramma — cioè un link rotto che non dà errore.
// · gli strumenti senza pannello (`select`) non hanno niente da mostrare.
//
// Un valore non riconosciuto NON è un errore: si ignora e l'editor si apre
// normalmente. Una URL storpiata in una chat non deve mai lasciare una pagina
// bianca.
// ─────────────────────────────────────────────────────────────────────────────

import {
  EDITOR_PLUGIN_MANIFEST,
  getEditorPlugin,
} from "@/features/editor/plugins/editor-plugin-manifest";
import type { ActiveTool } from "@/features/editor/types";

// Vive in un file suo (`editor-tool-param.ts`) e qui si ri-esporta: la
// Dashboard la importava da qui, e per una costante di dieci caratteri si
// tirava dietro il manifesto dei quaranta strumenti dell'editor.
import { TOOL_PARAM } from "@/features/editor/plugins/editor-tool-param";

export { TOOL_PARAM };

/**
 * Gli strumenti che si possono aprire da un link: hanno un pannello e non
 * dipendono da una selezione. Derivato dal manifesto, non riscritto a mano —
 * uno strumento nuovo entra o resta fuori da solo, senza che nessuno se ne
 * ricordi.
 */
export const LINKABLE_TOOLS: readonly ActiveTool[] = EDITOR_PLUGIN_MANIFEST
  .filter(
    (plugin) =>
      plugin.panel && !("requiresSelection" in plugin && plugin.requiresSelection),
  )
  .map((plugin) => plugin.id);

export const isLinkableTool = (value: unknown): value is ActiveTool => {
  if (typeof value !== "string") return false;
  const plugin = getEditorPlugin(value as ActiveTool);
  return Boolean(plugin?.panel) && plugin?.requiresSelection !== true;
};

/**
 * Legge lo strumento da una query string (o da un oggetto di parametri, come
 * quello che Next passa alle pagine server). Torna `null` se non c'è o se non
 * si può aprire da un link.
 */
export const readToolFromParams = (
  params:
    | URLSearchParams
    | Record<string, string | string[] | undefined>
    | null
    | undefined,
): ActiveTool | null => {
  if (!params) return null;
  const raw =
    params instanceof URLSearchParams ? params.get(TOOL_PARAM) : params[TOOL_PARAM];
  // `?strumento=a&strumento=b`: si prende il primo, non si indovina.
  const value = Array.isArray(raw) ? raw[0] : raw;
  return isLinkableTool(value) ? value : null;
};

/** Costruisce il link a una pagina dell'editor con lo strumento già aperto. */
export const toolLink = (base: string, tool: ActiveTool): string =>
  `${base}?${TOOL_PARAM}=${encodeURIComponent(tool)}`;
