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

export function usePlannerStyles(enabled = true, localLimit = 24) {
  const [library, setLibrary] = useState<PlannerStyleLibraryV1>(emptyPlannerStyleLibrary);
  const [cloudStyles, setCloudStyles] = useState<PlannerCloudStyle[]>([]);
  const [community, setCommunity] = useState<PlannerStylePublication[]>([]);
  const [syncState, setSyncState] = useState<PlannerStyleSyncState>("local");
  const [error, setError] = useState<PlannerStyleLibraryErrorCode | PlannerStyleApiError["code"] | null>(null);
  const [pendingAction, setPendingAction] = useState<PlannerStyleAction | null>(null);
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
      const result = await plannerStyleApi.listMine(signal);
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
      const result = await plannerStyleApi.listCommunity(1, 24, "", signal);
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

  const reconcileCloudError = useCallback(async (caught: unknown) => {
    if (!(caught instanceof PlannerStyleApiError)) return;
    if (caught.code === "revision-conflict" && caught.current) {
      replaceCloudStyle(caught.current);
      setSyncState("cloud");
      return;
    }
    if (caught.code === "revision-conflict" || caught.code === "not-found") {
      await reloadCloud();
    }
  }, [reloadCloud, replaceCloudStyle]);

  const persistCloudDraft = useCallback(async (draft: PlannerCustomStyle) => {
    const current = cloudRef.current.find((item) => item.id === draft.id);
    const saved = current
      ? isPlannerStyleDraftDirty(draft, current.style)
        ? await plannerStyleApi.update(current.id, draft, current.revision)
        : current
      : await plannerStyleApi.create(draft);
    if (libraryRef.current.styles.some((item) => item.id === draft.id)) removeLocal(draft.id);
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
          await reconcileCloudError(caught);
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
        const saved = await plannerStyleApi.create(draft);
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
        await plannerStyleApi.remove(id, cloud.revision);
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
      const publication = await plannerStyleApi.publish(saved.id, saved.revision, saved.style.name);
      const published = { ...saved, published: publication };
      replaceCloudStyle(published);
      await reloadCommunity();
      return { ok: true, style: saved.style, cloud: published, publication };
    } catch (caught) {
      await reconcileCloudError(caught);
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
      await plannerStyleApi.withdraw(cloud.id, cloud.published.revision);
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
        const copied = await plannerStyleApi.copyCommunity(publication.id);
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
