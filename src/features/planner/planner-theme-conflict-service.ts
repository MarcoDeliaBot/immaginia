// ─────────────────────────────────────────────────────────────────────────────
// APPLICAZIONE DELLA SCELTA SUL CONFLITTO (voce 126).
//
// ── ⚠️ IL DIFETTO CHE QUESTO MODULO CHIUDE ──
// Il motore puro calcolava la scelta e il gancio la BUTTAVA VIA: keep-local e
// keep-cloud chiudevano l'avviso senza scrivere niente, keep-both salvava solo
// la copia, e il backup non veniva trattenuto da nessuno. Le prove pure erano
// verdi perche' provavano il calcolo, non l'applicazione.
//
// ── LE REGOLE, IN ORDINE ──
// 1. Il backup si costruisce PRIMA di qualunque scrittura e torna indietro
//    SEMPRE, anche quando la scelta fallisce.
// 2. La copia locale che collide si toglie SOLO DOPO la conferma del server.
// 3. `settled` e' vero solo se ogni passo richiesto e' riuscito: finche' e'
//    falso il conflitto resta aperto e la scelta si puo' ritentare.
// ─────────────────────────────────────────────────────────────────────────────
import type { PlannerCustomStyle } from "./planner-style";
import { PlannerStyleApiError, type PlannerCloudStyle } from "./planner-style-api";
import {
  PLANNER_STYLE_LIBRARY_SCHEMA,
  type PlannerStyleLibraryErrorCode,
  type PlannerStyleLibraryV1,
} from "./planner-style-storage";
import {
  resolvePlannerThemeConflict,
  type PlannerThemeConflict,
  type PlannerThemeConflictChoice,
} from "./planner-theme-reconcile";
import { createPlannerThemeBackup, type PlannerThemeBackup } from "./planner-theme-transfer";

/** Un solo vocabolario di errori, condiviso con il resto della libreria. */
export type PlannerThemeConflictErrorCode =
  | PlannerStyleLibraryErrorCode
  | PlannerStyleApiError["code"]
  /** Un passo remoto e gia atterrato: le altre scelte non sono piu libere. */
  | "choice-locked";

export interface PlannerThemeConflictDeps {
  updateCloud: (
    id: string,
    style: PlannerCustomStyle,
    expectedRevision: number,
  ) => Promise<PlannerCloudStyle>;
  createCloud: (style: PlannerCustomStyle) => Promise<PlannerCloudStyle>;
  removeLocal: (id: string) => { ok: boolean; error?: PlannerThemeConflictErrorCode };
  hasLocal: (id: string) => boolean;
}

/**
 * ⚠️ Progresso di UN tentativo. Senza, un successo parziale (remoto fatto,
 * pulizia locale fallita) al ritentativo rifarebbe il passo remoto: per
 * keep-local con la revisione attesa ormai vecchia — quindi rifiutato per
 * sempre — e per keep-both creando una SECONDA copia.
 */
export interface PlannerThemeConflictProgress {
  conflictId: string;
  choice: PlannerThemeConflictChoice;
  /** Congelato al primo tentativo: il ritentativo non genera un id nuovo. */
  copyId: string;
  /** Passo remoto gia concluso: non si ripete. */
  cloudDone: boolean;
  serverCloud?: PlannerCloudStyle;
}

export interface PlannerThemeConflictOptions {
  now: number;
  newId: string;
  /** Nome gia' tradotto: il motore non inventa parole. */
  copyName: string;
  library: PlannerStyleLibraryV1;
  /** Progresso del tentativo precedente, se questa e una ripresa. */
  progress?: PlannerThemeConflictProgress;
}

export interface PlannerThemeConflictOutcome {
  /** Vero solo a scelta interamente conclusa. Se falso il conflitto resta. */
  settled: boolean;
  error?: PlannerThemeConflictErrorCode;
  backup: PlannerThemeBackup;
  keep: PlannerCustomStyle;
  copy?: PlannerCustomStyle;
  /** Come risulta il cloud dopo la scelta (informativo). */
  cloud?: PlannerCloudStyle;
  /** Valorizzato solo quando il server ha davvero risposto a una scrittura. */
  serverCloud?: PlannerCloudStyle;
  /** Da ripassare al ritentativo. Il chiamante lo scarta solo a scelta conclusa. */
  progress: PlannerThemeConflictProgress;
}

/**
 * Fa entrare la revisione scelta nella vista locale conservando l identita
 * della voce che c era gia: per esempio userId, che il conflitto non porta.
 */
export const adoptPlannerCloudRevision = (
  current: readonly PlannerCloudStyle[],
  adopted: PlannerCloudStyle,
): PlannerCloudStyle[] => {
  const esistente = current.find((item) => item.id === adopted.id);
  const unita: PlannerCloudStyle = esistente
    ? { ...esistente, name: adopted.name, revision: adopted.revision, style: adopted.style, updatedAt: adopted.updatedAt }
    : adopted;
  return [unita, ...current.filter((item) => item.id !== adopted.id)];
};

const CLOUD_SUFFIX = ".cloud";

/**
 * Libreria di sicurezza: quella locale di partenza PIU' la revisione remota,
 * cosi' il ripristino riporta lo stato di prima e nessuna delle due copie
 * puo' sparire per effetto della scelta.
 */
const backupLibrary = (
  conflict: PlannerThemeConflict,
  library: PlannerStyleLibraryV1,
): PlannerStyleLibraryV1 => ({
  schema: PLANNER_STYLE_LIBRARY_SCHEMA,
  schemaVersion: 1,
  revision: library.revision,
  styles: [
    ...library.styles,
    { ...conflict.cloud.theme, id: `${conflict.cloud.theme.id}${CLOUD_SUFFIX}` },
  ],
});

/** Vista del cloud quando non c'e' stata nessuna scrittura da cui leggerla. */
const cloudView = (conflict: PlannerThemeConflict): PlannerCloudStyle => ({
  id: conflict.id,
  // Non è noto su questo percorso e la vista locale non lo usa.
  userId: "",
  name: conflict.cloud.theme.name,
  revision: conflict.cloud.revision,
  style: conflict.cloud.theme,
  createdAt: conflict.cloud.theme.createdAt,
  updatedAt: conflict.cloud.updatedAt,
});

export async function applyPlannerThemeConflictChoice(
  conflict: PlannerThemeConflict,
  choice: PlannerThemeConflictChoice,
  deps: PlannerThemeConflictDeps,
  options: PlannerThemeConflictOptions,
): Promise<PlannerThemeConflictOutcome> {
  // Il progresso vale solo se parla dello STESSO conflitto e della STESSA
  // scelta: altrimenti e roba di un tentativo diverso e si riparte pulito.
  const ripresa =
    options.progress &&
    options.progress.conflictId === conflict.id &&
    options.progress.choice === choice
      ? options.progress
      : undefined;
  const copyId = ripresa?.copyId ?? options.newId;

  const resolution = resolvePlannerThemeConflict(conflict, choice, {
    now: options.now,
    newId: copyId,
    copyName: options.copyName,
  });
  const backup = createPlannerThemeBackup(
    backupLibrary(conflict, options.library),
    "merge",
    options.now,
  );
  let serverCloud = ripresa?.serverCloud;
  let cloudDone = ripresa?.cloudDone ?? false;
  const progresso = (): PlannerThemeConflictProgress => ({
    conflictId: conflict.id,
    choice,
    copyId,
    cloudDone,
    serverCloud,
  });
  const base = { backup, keep: resolution.keep, copy: resolution.copy };

  // ⚠️ INVARIANTE. Se un passo remoto e gia riuscito, cambiare scelta
  // aggiungerebbe un SECONDO effetto remoto sopra il primo, e nessuno dei due
  // si annulla. Si rifiuta qui, nel puro, non solo disabilitando i pulsanti.
  if (
    options.progress &&
    options.progress.conflictId === conflict.id &&
    options.progress.cloudDone &&
    options.progress.choice !== choice
  ) {
    return { ...base, settled: false, error: "choice-locked", progress: options.progress };
  }

  try {
    if (cloudDone) {
      // Passo remoto gia concluso in un tentativo precedente: NON si ripete.
    } else if (choice === "keep-local") {
      // La revisione attesa e' quella remota corrente: se nel frattempo e'
      // cambiata ancora, il server rifiuta e qui non si tocca niente.
      serverCloud = await deps.updateCloud(
        conflict.id,
        conflict.local.theme,
        conflict.cloud.revision,
      );
    } else if (choice === "keep-both") {
      if (!resolution.copy) return { ...base, settled: false, error: "invalid-style", progress: progresso() };
      serverCloud = await deps.createCloud(resolution.copy);
    }
    cloudDone = true;
    // keep-cloud non scrive: quella revisione sul server esiste gia'.
  } catch (error) {
    return {
      ...base,
      settled: false,
      error: error instanceof PlannerStyleApiError ? error.code : "network",
      progress: progresso(),
    };
  }

  if (deps.hasLocal(conflict.id)) {
    const removed = deps.removeLocal(conflict.id);
    if (!removed.ok) {
      return {
        ...base,
        settled: false,
        error: removed.error ?? "storage-write-failed",
        serverCloud,
        progress: progresso(),
      };
    }
  }

  return {
    ...base,
    settled: true,
    serverCloud,
    cloud: serverCloud ?? cloudView(conflict),
    progress: progresso(),
  };
}
