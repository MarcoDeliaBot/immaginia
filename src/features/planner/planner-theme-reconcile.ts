// ─────────────────────────────────────────────────────────────────────────────
// RICONCILIAZIONE LOCALE/CLOUD DEI TEMI PLANNER (voce 126).
//
// ── ⚠️ IL DIFETTO CHE QUESTO MODULO ESISTE PER CHIUDERE ──
// `use-planner-styles.ts` salvava cosi': se un tema con lo stesso id esisteva
// gia' nel cloud, spingeva la copia locale SOPRA quella remota e poi
// CANCELLAVA la copia locale. Se la revisione remota era piu' recente veniva
// persa senza che nessuno lo dicesse; e sul conflitto di revisione il gancio
// adottava in silenzio la versione remota. Sono due sovrascritture travestite
// da sincronizzazione.
//
// Qui non si decide niente: si confrontano le due revisioni e si prepara
// l'esito della scelta che l'utente ha fatto. Ogni esito lascia un backup
// ripristinabile con TUTTE E DUE le revisioni dentro, e non tocca mai la
// bozza in lavorazione.
// ─────────────────────────────────────────────────────────────────────────────
import type { PlannerCustomStyle } from "./planner-style";
import {
  PLANNER_STYLE_LIBRARY_SCHEMA,
  type PlannerStyleLibraryV1,
} from "./planner-style-storage";
import {
  createPlannerThemeBackup,
  type PlannerThemeBackup,
  type PlannerThemeChange,
} from "./planner-theme-transfer";

export type PlannerThemeSide = "local" | "cloud";
export type PlannerThemeConflictChoice = "keep-local" | "keep-cloud" | "keep-both";

export interface PlannerThemeRevision {
  source: PlannerThemeSide;
  theme: PlannerCustomStyle;
  revision: number;
  updatedAt: number;
}

export interface PlannerThemeConflict {
  id: string;
  local: PlannerThemeRevision;
  cloud: PlannerThemeRevision;
  differences: PlannerThemeChange[];
  identical: boolean;
  newer: PlannerThemeSide | "same";
}

export interface PlannerThemeConflictResolution {
  choice: PlannerThemeConflictChoice;
  /** Revisione che prende il posto dell'originale. */
  keep: PlannerCustomStyle;
  /** Copia affiancata, solo quando si tengono tutte e due. */
  copy?: PlannerCustomStyle;
  /** Contiene SEMPRE tutte e due le revisioni: niente scelta e' irreversibile. */
  backup: PlannerThemeBackup;
  /** Restituita identica: la scelta non tocca il lavoro non salvato. */
  draft?: PlannerCustomStyle;
}

const COMPARED = [
  "name",
  "baseFamily",
  "baseTheme",
  "displayFont",
  "bodyFont",
  "headingWeight",
  "cover",
  "background",
  "motif",
  "border",
  "header",
  "footer",
  "tabs",
  "monthLayout",
  "weekLayout",
  "dayLayout",
  "moduleLayout",
  "notesPattern",
] as const;

export const comparePlannerThemeRevisions = (
  local: PlannerThemeRevision,
  cloud: PlannerThemeRevision,
): PlannerThemeConflict => {
  const differences: PlannerThemeChange[] = [];
  for (const field of COMPARED) {
    if (local.theme[field] !== cloud.theme[field]) {
      differences.push({
        field,
        kind: "differs",
        from: String(local.theme[field]),
        to: String(cloud.theme[field]),
      });
    }
  }
  for (const key of Object.keys(local.theme.palette) as (keyof PlannerCustomStyle["palette"])[]) {
    if (local.theme.palette[key] !== cloud.theme.palette[key]) {
      differences.push({
        field: `palette.${key}`,
        kind: "differs",
        from: local.theme.palette[key],
        to: cloud.theme.palette[key],
      });
    }
  }
  const newer =
    local.updatedAt === cloud.updatedAt
      ? "same"
      : local.updatedAt > cloud.updatedAt
        ? "local"
        : "cloud";
  return {
    id: local.theme.id,
    local,
    cloud,
    differences,
    identical: differences.length === 0,
    newer: differences.length === 0 && local.updatedAt === cloud.updatedAt ? "same" : newer,
  };
};

/** Libreria fittizia usata solo per confezionare il backup delle due revisioni. */
const bothRevisions = (conflict: PlannerThemeConflict): PlannerStyleLibraryV1 => ({
  schema: PLANNER_STYLE_LIBRARY_SCHEMA,
  schemaVersion: 1,
  revision: 0,
  styles: [conflict.local.theme, { ...conflict.cloud.theme, id: `${conflict.cloud.theme.id}.cloud` }],
});

export function resolvePlannerThemeConflict(
  conflict: PlannerThemeConflict,
  choice: PlannerThemeConflictChoice,
  options: { now: number; newId: string; copyName: string; draft?: PlannerCustomStyle },
): PlannerThemeConflictResolution {
  // ⚠️ Nessun ripiego: una scelta che non conosciamo e' un difetto del
  // chiamante, e tirare a indovinare qui sarebbe di nuovo una sovrascrittura
  // automatica travestita.
  if (choice !== "keep-local" && choice !== "keep-cloud" && choice !== "keep-both") {
    throw new Error(`scelta di riconciliazione non riconosciuta: ${String(choice)}`);
  }
  // Fail-closed: senza un nome gia tradotto dal chiamante non si prosegue.
  if (choice === "keep-both" && !options.copyName?.trim()) {
    throw new Error("keep-both richiede copyName gia localizzato dal chiamante");
  }
  const backup = createPlannerThemeBackup(bothRevisions(conflict), "merge", options.now);

  if (choice === "keep-local") {
    return { choice, keep: conflict.local.theme, backup, draft: options.draft };
  }
  if (choice === "keep-cloud") {
    return { choice, keep: conflict.cloud.theme, backup, draft: options.draft };
  }
  return {
    choice,
    keep: conflict.cloud.theme,
    copy: {
      ...conflict.local.theme,
      id: options.newId,
      name: options.copyName.slice(0, 48),
      revision: 1,
      createdAt: options.now,
      updatedAt: options.now,
    },
    backup,
    draft: options.draft,
  };
}

// ─── PIANO DI SINCRONIZZAZIONE ───────────────────────────────────────────────

export type PlannerThemeSyncPlan =
  | { action: "create" }
  | { action: "noop" }
  | { action: "update"; expectedRevision: number }
  | { action: "conflict"; conflict: PlannerThemeConflict };

const sameContent = (a: PlannerCustomStyle, b: PlannerCustomStyle) => {
  for (const field of COMPARED) {
    if (a[field] !== b[field]) return false;
  }
  for (const key of Object.keys(a.palette) as (keyof PlannerCustomStyle["palette"])[]) {
    if (a.palette[key] !== b.palette[key]) return false;
  }
  return true;
};

/**
 * ⚠️ Decide che cosa fare di una bozza rispetto alla copia nel cloud, e in
 * particolare QUANDO FERMARSI. Prima questa scelta stava dentro il gancio
 * React e finiva sempre con «spingi la locale»: se la revisione remota era
 * andata avanti, il lavoro fatto da un altro dispositivo spariva.
 *
 * La discendenza si legge dalla revisione: una bozza che dichiara la stessa
 * revisione della copia remota e' figlia di quella copia, e allora aggiornare
 * e' legittimo. Se il cloud e' piu' avanti, non si sceglie: si apre un
 * conflitto e decide chi sta davanti allo schermo.
 */
export const planPlannerThemeSync = (
  draft: PlannerCustomStyle,
  cloud: PlannerThemeRevision | undefined,
): PlannerThemeSyncPlan => {
  if (!cloud) return { action: "create" };
  if (sameContent(draft, cloud.theme)) return { action: "noop" };
  if (draft.revision >= cloud.revision) {
    return { action: "update", expectedRevision: cloud.revision };
  }
  return {
    action: "conflict",
    conflict: comparePlannerThemeRevisions(
      { source: "local", theme: draft, revision: draft.revision, updatedAt: draft.updatedAt },
      cloud,
    ),
  };
};
