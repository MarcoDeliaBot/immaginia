import { fabric } from "fabric";
import { JSON_KEYS } from "../serialization-keys";
import { ensureWorkspace } from "./pages";
import { normalizeWatermarkStack } from "./watermark";
import type { CampaignPage } from "./campaign-data";
const caricaJsonSenzaCongelare = (...args: Parameters<typeof import("./carica-async")["caricaJsonSenzaCongelare"]>) =>
  import("./carica-async").then((m) => m.caricaJsonSenzaCongelare(...args));

/** Visiting a generated page adds Fabric defaults. Compare its hydrated form,
 * without accepting a changed field, page name, page order or page count. */
export async function sameCampaignContent(expected: CampaignPage[], actual: CampaignPage[]) {
  if (expected.length !== actual.length) return false;
  const normalize = async (json: string) => {
    const canvas = new fabric.StaticCanvas(document.createElement("canvas"), { renderOnAddRemove: false });
    try {
      await caricaJsonSenzaCongelare(canvas, json);
      ensureWorkspace(canvas); normalizeWatermarkStack(canvas);
      return JSON.stringify(canvas.toJSON(JSON_KEYS));
    } finally { canvas.dispose(); }
  };
  for (let i = 0; i < expected.length; i++) {
    const a = expected[i], b = actual[i];
    if (a.id !== b.id || a.name !== b.name) return false;
    if (a.json !== b.json && await normalize(a.json) !== await normalize(b.json)) return false;
  }
  return true;
}
