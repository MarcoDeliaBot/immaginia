"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { PlannerCustomStyle } from "./planner-style";
import {
  canUsePlannerStyleOfflineFallback,
  PlannerStyleApiError,
  plannerStyleApi,
  type PlannerCloudStyle,
  type PlannerStylePublication,
} from "./planner-style-api";
import {
  comparePlannerThemeRevisions,
  planPlannerThemeSync,
  resolvePlannerThemeConflict,
  type PlannerThemeConflict,
  type PlannerThemeConflictChoice,
} from "./planner-theme-reconcile";
import {
  adoptPlannerCloudRevision,
  applyPlannerThemeConflictChoice,
  type PlannerThemeConflictProgress,
} from "./planner-theme-conflict-service";
import {
  createPlannerThemeBackup,
  restorePlannerThemeBackup,
  type PlannerThemeBackup,
} from "./planner-theme-transfer";
import {
  createPlannerStyle,
  deletePlannerStyle,
  duplicatePlannerStyle,
  emptyPlannerStyleLibrary,
  loadPlannerStyleLibrary,
  PLANNER_STYLE_STORAGE_KEY,
  savePlannerStyleLibrary,
  updatePlannerStyle,
  type PlannerStyleLibraryErrorCode,
  type PlannerStyleLibraryMutationResult,
  type PlannerStyleLibraryV1,
} from "./planner-style-storage";

const CHANGE_EVENT = "immaginia:planner-styles";
const newId = () => `style_${crypto.randomUUID()}`;
const hasAccount = () => document.body?.dataset.auth === "1";

const editableStyle = ({
  revision: _revision,
  createdAt: _createdAt,
  updatedAt: _updatedAt,
  ...style
}: PlannerCustomStyle) => style;

/** Compares the editable snapshot, excluding server-managed revision metadata. */
export const isPlannerStyleDraftDirty = (
  draft: PlannerCustomStyle,
  saved?: PlannerCustomStyle,
) => !saved || JSON.stringify(editableStyle(draft)) !== JSON.stringify(editableStyle(saved));

export type PlannerStyleSyncState = "local" | "loading" | "cloud" | "offline";
export type PlannerStyleAction = "save" | "duplicate" | "publish" | "withdraw" | "delete" | "copy";

export interface PlannerStyleActionResult {
  ok: boolean;
  style?: PlannerCustomStyle;
  cloud?: PlannerCloudStyle;
  publication?: PlannerStylePublication;
  fallback?: "local";
  error?: PlannerStyleApiError["code"] | PlannerStyleLibraryErrorCode;
}

/** Cucitura per le prove: senza, il gancio non e osservabile fuori dal browser. */
export interface PlannerStylesDeps {
  api?: Partial<typeof plannerStyleApi>;
}

export function usePlannerStyles(enabled = true, localLimit = 24, deps?: PlannerStylesDeps) {
  // ⚠️ Un ref, non un useMemo: il chiamante puo passare un oggetto nuovo a ogni
  // render, e come dipendenza farebbe rinascere ganci ed effetti a ogni giro.
  const apiRef = useRef({ ...plannerStyleApi, ...deps?.api });
  apiRef.current = { ...plannerStyleApi, ...deps?.api };
  const [library, setLibrary] = useState<PlannerStyleLibraryV1>(emptyPlannerStyleLibrary);
  const [cloudStyles, setCloudStyles] = useState<PlannerCloudStyle[]>([]);
  const [community, setCommunity] = useState<PlannerStylePublication[]>([]);
  const [syncState, setSyncState] = useState<PlannerStyleSyncState>("local");
  const [error, setError] = useState<PlannerStyleLibraryErrorCode | PlannerStyleApiError["code"] | null>(null);
  const [pendingAction, setPendingAction] = useState<PlannerStyleAction | null>(null);
  /** Conflitto aperto: finche' vive, nessuna delle due revisioni viene scelta. */
  const [conflict, setConflict] = useState<PlannerThemeConflict | null>(null);
  /** Ultima libreria locale prima di una migrazione verso il cloud. */
  const [localBackup, setLocalBackup] = useState<PlannerThemeBackup | null>(null);
  /** Trattenuto a OGNI scelta sul conflitto, anche se la scelta fallisce. */
  const [conflictBackup, setConflictBackup] = useState<PlannerThemeBackup | null>(null);
  /** Progresso del tentativo in corso: senza, un successo parziale si ripeterebbe. */
  const [conflictProgress, setConflictProgress] = useState<PlannerThemeConflictProgress | null>(null);
  const [conflictPending, setConflictPending] = useState(false);
  /**
   * ⚠️ Fermo SINCRONO. Uno stato React non basta: fra due clic ravvicinati non
   * ha ancora fatto in tempo a essere scritto, e partirebbero due giri.
   */
  const conflictPendingRef = useRef(false);
  /** Id della copia deciso quando il conflitto si apre: due tentativi concorrenti non ne allocano due. */
  const conflictCopyIdRef = useRef<string | null>(null);
  const libraryRef = useRef(library);
  const cloudRef = useRef(cloudStyles);

  useEffect(() => { libraryRef.current = library; }, [library]);
  useEffect(() => { cloudRef.current = cloudStyles; }, [cloudStyles]);

  const reloadLocal = useCallback(() => {
    if (typeof window === "undefined") return;
    const result = loadPlannerStyleLibrary(window.localStorage);
    setLibrary(result.library);
    if (!result.ok) setError(result.code);
  }, []);

  const reloadCloud = useCallback(async (signal?: AbortSignal) => {
    if (typeof document === "undefined" || !hasAccount()) {
      setSyncState("local");
      return;
    }
    setSyncState("loading");
    try {
      const result = await apiRef.current.listMine(signal);
      if (signal?.aborted) return;
      setCloudStyles(result.data);
      setSyncState("cloud");
      setError(null);
    } catch (caught) {
      if (signal?.aborted) return;
      setSyncState("offline");
      setError(caught instanceof PlannerStyleApiError ? caught.code : "network");
    }
  }, []);

  const reloadCommunity = useCallback(async (signal?: AbortSignal) => {
    try {
      const result = await apiRef.current.listCommunity(1, 24, "", signal);
      if (!signal?.aborted) setCommunity(result.data);
    } catch {
      if (!signal?.aborted) setCommunity([]);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    reloadLocal();
    const controller = new AbortController();
    void reloadCloud(controller.signal);
    void reloadCommunity(controller.signal);
    const onStorage = (event: StorageEvent) => {
      if (event.key === PLANNER_STYLE_STORAGE_KEY) reloadLocal();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHANGE_EVENT, reloadLocal);
    return () => {
      controller.abort();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHANGE_EVENT, reloadLocal);
    };
  }, [enabled, reloadCloud, reloadCommunity, reloadLocal]);

  /**
   * ⚠️ Confine di scrittura locale, e posto in cui il backup del conflitto
   * SCADE. Un annulla che sopravvive al lavoro successivo non e un annulla:
   * e un pulsante che butta via i temi creati dopo.
   *
   * La risoluzione del conflitto non ha bisogno di eccezioni: il gancio
   * riscrive il proprio backup DOPO che il servizio ha finito.
   */
  const commitLocal = useCallback((result: PlannerStyleLibraryMutationResult, expectedRevision: number) => {
    if (!result.ok) {
      setError(result.code);
      if (result.code === "revision-conflict") reloadLocal();
      return { ok: false as const, error: result.code };
    }
    const saved = savePlannerStyleLibrary(window.localStorage, result.library, expectedRevision);
    if (!saved.ok) {
      setError(saved.code);
      if (saved.code === "revision-conflict") reloadLocal();
      return { ok: false as const, error: saved.code };
    }
    setLibrary(saved.library);
    libraryRef.current = saved.library;
    setError(null);
    setConflictBackup(null);
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return { ok: true as const, style: result.style };
  }, [reloadLocal]);

  const createLocal = useCallback((draft: PlannerCustomStyle) => {
    const current = libraryRef.current;
    if (current.styles.length >= localLimit) {
      setError("limit-reached");
      return { ok: false as const, error: "limit-reached" as const };
    }
    const id = current.styles.some((style) => style.id === draft.id) ? newId() : draft.id;
    return commitLocal(createPlannerStyle(current, { ...draft, id }, Date.now(), { expectedLibraryRevision: current.revision }), current.revision);
  }, [commitLocal, localLimit]);

  const updateLocal = useCallback((draft: PlannerCustomStyle) => {
    const current = libraryRef.current;
    return commitLocal(updatePlannerStyle(current, draft.id, draft, Date.now(), {
      expectedLibraryRevision: current.revision,
      expectedStyleRevision: current.styles.find((style) => style.id === draft.id)?.revision,
    }), current.revision);
  }, [commitLocal]);

  const duplicateLocal = useCallback((style: PlannerCustomStyle) => {
    const current = libraryRef.current;
    if (current.styles.length >= localLimit) {
      setError("limit-reached");
      return { ok: false as const, error: "limit-reached" as const };
    }
    return commitLocal(duplicatePlannerStyle(current, style.id, newId(), `${style.name} copia`, Date.now(), {
      expectedLibraryRevision: current.revision,
      expectedStyleRevision: current.styles.find((item) => item.id === style.id)?.revision,
      resolveBuiltIn: () => style,
      isBuiltInId: (id) => id === style.id && !current.styles.some((item) => item.id === id),
    }), current.revision);
  }, [commitLocal, localLimit]);

  const removeLocal = useCallback((id: string) => {
    const current = libraryRef.current;
    return commitLocal(deletePlannerStyle(current, id, {
      expectedLibraryRevision: current.revision,
      expectedStyleRevision: current.styles.find((style) => style.id === id)?.revision,
    }), current.revision);
  }, [commitLocal]);

  const replaceCloudStyle = useCallback((next: PlannerCloudStyle) => {
    setCloudStyles((current) => {
      const merged = [next, ...current.filter((item) => item.id !== next.id)];
      cloudRef.current = merged;
      return merged;
    });
  }, []);

  /**
   * ⚠️ NON adotta piu' la revisione remota in silenzio. Prima, su
   * `revision-conflict`, questo gancio sostituiva la copia in memoria con
   * quella del server: chi stava scrivendo vedeva il proprio lavoro sparire
   * senza un messaggio e senza una scelta. Adesso il conflitto resta aperto.
   */
  const reconcileCloudError = useCallback(async (caught: unknown, draft?: PlannerCustomStyle) => {
    if (!(caught instanceof PlannerStyleApiError)) return;
    if (caught.code === "revision-conflict" && caught.current && draft) {
      // Conflitto nuovo: il progresso del precedente non vale piu.
      setConflictProgress(null);
      conflictCopyIdRef.current = newId();
      setConflict(
        comparePlannerThemeRevisions(
          { source: "local", theme: draft, revision: draft.revision, updatedAt: draft.updatedAt },
          {
            source: "cloud",
            theme: caught.current.style,
            revision: caught.current.revision,
            updatedAt: caught.current.updatedAt,
          },
        ),
      );
      setSyncState("cloud");
      return;
    }
    if (caught.code === "revision-conflict" || caught.code === "not-found") {
      await reloadCloud();
    }
  }, [reloadCloud]);

  const persistCloudDraft = useCallback(async (draft: PlannerCustomStyle) => {
    const current = cloudRef.current.find((item) => item.id === draft.id);
    const plan = planPlannerThemeSync(
      draft,
      current
        ? {
            source: "cloud",
            theme: current.style,
            revision: current.revision,
            updatedAt: current.updatedAt,
          }
        : undefined,
    );
    if (plan.action === "conflict") {
      // ⚠️ Qui ci si ferma: la copia remota e' andata avanti e sceglie l'utente.
      setConflictProgress(null);
      conflictCopyIdRef.current = newId();
      setConflict(plan.conflict);
      throw new PlannerStyleApiError("revision-conflict", 409, current);
    }
    const saved =
      plan.action === "noop" && current
        ? current
        : plan.action === "update" && current
          ? await apiRef.current.update(current.id, draft, plan.expectedRevision)
          : await apiRef.current.create(draft);
    // ⚠️ La copia locale si toglie solo DOPO la conferma del cloud, e lasciando
    // un backup: prima veniva cancellata comunque, anche a salvataggio fallito.
    if (libraryRef.current.styles.some((item) => item.id === draft.id)) {
      setLocalBackup(createPlannerThemeBackup(libraryRef.current, "merge", Date.now()));
      removeLocal(draft.id);
    }
    replaceCloudStyle(saved);
    setSyncState("cloud");
    setError(null);
    return saved;
  }, [removeLocal, replaceCloudStyle]);

  const run = useCallback(async (action: PlannerStyleAction, task: () => Promise<PlannerStyleActionResult>) => {
    setPendingAction(action);
    try {
      return await task();
    } finally {
      setPendingAction(null);
    }
  }, []);

  const save = useCallback((draft: PlannerCustomStyle) => run("save", async () => {
    if (hasAccount()) {
      try {
        const saved = await persistCloudDraft(draft);
        return { ok: true, style: saved.style, cloud: saved };
      } catch (caught) {
        if (!canUsePlannerStyleOfflineFallback(caught)) {
          await reconcileCloudError(caught, draft);
          const code = caught instanceof PlannerStyleApiError ? caught.code : "network";
          setError(code);
          return { ok: false, error: code };
        }
        setSyncState("offline");
      }
    }
    const local = libraryRef.current.styles.some((style) => style.id === draft.id)
      ? updateLocal(draft)
      : createLocal(draft);
    return local.ok
      ? { ok: true, style: local.style, fallback: "local" }
      : { ok: false, error: local.error };
  }), [createLocal, persistCloudDraft, reconcileCloudError, run, updateLocal]);

  const duplicate = useCallback((style: PlannerCustomStyle) => run("duplicate", async () => {
    const now = Date.now();
    const draft: PlannerCustomStyle = { ...style, id: newId(), name: `${style.name} copia`, revision: 1, createdAt: now, updatedAt: now };
    try {
      if (hasAccount()) {
        const saved = await apiRef.current.create(draft);
        replaceCloudStyle(saved);
        setSyncState("cloud");
        return { ok: true, style: saved.style, cloud: saved };
      }
    } catch (caught) {
      if (!canUsePlannerStyleOfflineFallback(caught)) {
        const code = caught instanceof PlannerStyleApiError ? caught.code : "network";
        setError(code);
        return { ok: false, error: code };
      }
      setSyncState("offline");
    }
    const local = createLocal(draft);
    return local.ok && local.style
      ? { ok: true, style: local.style, fallback: "local" }
      : { ok: false, error: local.error };
  }), [createLocal, replaceCloudStyle, run]);

  const remove = useCallback((id: string) => run("delete", async () => {
    const cloud = cloudRef.current.find((item) => item.id === id);
    if (cloud && hasAccount()) {
      try {
        await apiRef.current.remove(id, cloud.revision);
        setCloudStyles((current) => current.filter((item) => item.id !== id));
      } catch (caught) {
        const code = caught instanceof PlannerStyleApiError ? caught.code : "network";
        setError(code);
        return { ok: false, error: code };
      }
    }
    const local = libraryRef.current.styles.some((style) => style.id === id) ? removeLocal(id) : { ok: true as const };
    return local.ok ? { ok: true } : { ok: false, error: local.error };
  }), [removeLocal, run]);

  const publish = useCallback((style: PlannerCustomStyle) => run("publish", async () => {
    if (!hasAccount()) return { ok: false, error: "unauthorized" };
    let saved: PlannerCloudStyle | undefined;
    try {
      saved = await persistCloudDraft(style);
      const publication = await apiRef.current.publish(saved.id, saved.revision, saved.style.name);
      const published = { ...saved, published: publication };
      replaceCloudStyle(published);
      await reloadCommunity();
      return { ok: true, style: saved.style, cloud: published, publication };
    } catch (caught) {
      await reconcileCloudError(caught, style);
      const code = caught instanceof PlannerStyleApiError ? caught.code : "network";
      setError(code);
      return saved
        ? { ok: false, error: code, style: saved.style, cloud: saved }
        : { ok: false, error: code };
    }
  }), [persistCloudDraft, reconcileCloudError, reloadCommunity, replaceCloudStyle, run]);

  const withdraw = useCallback((style: PlannerCustomStyle) => run("withdraw", async () => {
    const cloud = cloudRef.current.find((item) => item.id === style.id);
    if (!cloud || !hasAccount()) return { ok: false, error: cloud ? "unauthorized" : "not-found" };
    try {
      if (!cloud.published) return { ok: false, error: "not-found" };
      await apiRef.current.withdraw(cloud.id, cloud.published.revision);
      const next = { ...cloud, published: undefined };
      replaceCloudStyle(next);
      await reloadCommunity();
      return { ok: true, style: next.style, cloud: next };
    } catch (caught) {
      const code = caught instanceof PlannerStyleApiError ? caught.code : "network";
      setError(code);
      return { ok: false, error: code };
    }
  }), [reloadCommunity, replaceCloudStyle, run]);

  const copyCommunity = useCallback((publication: PlannerStylePublication) => run("copy", async () => {
    if (hasAccount()) {
      try {
        const copied = await apiRef.current.copyCommunity(publication.id);
        replaceCloudStyle(copied);
        return { ok: true, style: copied.style, cloud: copied };
      } catch (caught) {
        if (!canUsePlannerStyleOfflineFallback(caught)) {
          const code = caught instanceof PlannerStyleApiError ? caught.code : "network";
          setError(code);
          return { ok: false, error: code };
        }
      }
    }
    const local = duplicateLocal({ ...publication.style, id: publication.id, name: publication.title });
    return local.ok
      ? { ok: true, style: local.style, fallback: "local" }
      : { ok: false, error: local.error };
  }), [duplicateLocal, replaceCloudStyle, run]);

  /**
   * Applica la scelta dell'utente. Non esiste un ramo «decidi tu»: senza una
   * scelta il conflitto resta aperto e nessuna delle due revisioni si perde.
   */
  /**
   * ⚠️ Asincrona e fail-safe: il conflitto si chiude SOLO a scelta conclusa.
   * Se una scrittura fallisce restano il conflitto, la bozza e tutte e due le
   * revisioni, e la stessa scelta si puo ritentare.
   */
  const resolveConflict = useCallback(
    async (choice: PlannerThemeConflictChoice, copyName: string) => {
      if (!conflict) return { ok: false as const, error: "not-found" as const };
      if (conflictPendingRef.current) return { ok: false as const, error: "busy" as const };
      conflictPendingRef.current = true;
      setConflictPending(true);
      try {
      const outcome = await applyPlannerThemeConflictChoice(
        conflict,
        choice,
        {
          updateCloud: (id, style, expectedRevision) => apiRef.current.update(id, style, expectedRevision),
          createCloud: (style) => apiRef.current.create(style),
          removeLocal: (id) => removeLocal(id),
          hasLocal: (id) => libraryRef.current.styles.some((item) => item.id === id),
        },
        {
          now: Date.now(),
          newId: conflictCopyIdRef.current ?? newId(),
          copyName,
          library: libraryRef.current,
          progress: conflictProgress ?? undefined,
        },
      );
      setConflictBackup(outcome.backup);
      if (!outcome.settled) {
        // Si TIENE il progresso: il passo remoto gia concluso non va rifatto.
        setConflictProgress(outcome.progress);
        // choice-locked non e un guasto: e la regola che protegge il passo
        // remoto gia atterrato. Non va mostrato come errore di sistema.
        if (outcome.error && outcome.error !== "choice-locked") setError(outcome.error);
        return { ok: false as const, error: outcome.error ?? "network" };
      }
      // ⚠️ Si adotta outcome.cloud, non solo serverCloud: con keep-cloud non
      // c e nessuna risposta del server e la vista locale resterebbe stantia.
      if (outcome.cloud) {
        const adottata = adoptPlannerCloudRevision(cloudRef.current, outcome.cloud);
        cloudRef.current = adottata;
        setCloudStyles(adottata);
      }
      setConflictProgress(null);
      setConflict(null);
      setError(null);
      return { ok: true as const, outcome };
      } finally {
        conflictPendingRef.current = false;
        setConflictPending(false);
      }
    },
    [conflict, conflictProgress, removeLocal],
  );

  // ⚠️ NON esiste una rinuncia pubblica. Cancellare il conflitto dopo che un
  // passo remoto e atterrato cancellerebbe l unica traccia di quell effetto,
  // che resta sul server. Non aveva nessun chiamante in produzione: era solo
  // superficie esposta, e una prova la dichiarava sicura per sbaglio.

  /** Scrive una libreria costruita altrove (import o ripristino) rispettando la revisione. */
  const applyLibrary = useCallback((next: PlannerStyleLibraryV1) => {
    const saved = savePlannerStyleLibrary(window.localStorage, next, libraryRef.current.revision);
    if (!saved.ok) {
      setError(saved.code);
      if (saved.code === "revision-conflict") reloadLocal();
      return { ok: false as const, error: saved.code };
    }
    setLibrary(saved.library);
    libraryRef.current = saved.library;
    setError(null);
    setConflictBackup(null);
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return { ok: true as const };
  }, [reloadLocal]);

  /** Riporta la libreria locale allo stato precedente alla scelta sul conflitto. */
  const restoreConflictBackup = useCallback(() => {
    if (!conflictBackup) return { ok: false as const, error: "not-found" as const };
    const tornata = restorePlannerThemeBackup(conflictBackup);
    if (!tornata.ok) return { ok: false as const, error: tornata.code };
    const applicata = applyLibrary(tornata.library);
    if (applicata.ok) setConflictBackup(null);
    return applicata;
  }, [applyLibrary, conflictBackup]);

  // Alias compatibili con l'API precedente: i nuovi componenti usano le azioni asincrone.
  const create = useCallback((draft: PlannerCustomStyle) => createLocal(draft).style, [createLocal]);
  const update = useCallback((draft: PlannerCustomStyle) => updateLocal(draft).style, [updateLocal]);

  return {
    library,
    cloudStyles,
    community,
    syncState,
    error,
    pendingAction,
    conflict,
    localBackup,
    conflictBackup,
    conflictProgress,
    conflictPending,
    restoreConflictBackup,
    applyLibrary,
    resolveConflict,
    save,
    duplicate,
    remove,
    publish,
    withdraw,
    copyCommunity,
    reload: reloadLocal,
    reloadCloud,
    reloadCommunity,
    create,
    update,
  };
}
