"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { buildPlannerPageMap, type PlannerSpec } from "./planner-spec";
import { createPlannerDocument, parsePlannerDocument, type PlannerDocumentV1 } from "./planner-document";
import {
  PlannerDocumentApiError,
  canUsePlannerDocumentOfflineFallback,
  plannerDocumentApi,
  type PlannerCloudDocument,
  type PlannerCloudDocumentMetadata,
  type PlannerDocumentApiErrorCode,
} from "./planner-document-api";
import {
  PLANNER_DOCUMENT_LIBRARY_KEY,
  clearPlannerDocumentRecovery,
  createLocalPlannerDocument,
  deleteLocalPlannerDocument,
  duplicateLocalPlannerDocument,
  emptyPlannerDocumentLibrary,
  loadPlannerDocumentLibrary,
  readPlannerDocumentRecovery,
  restoreLocalPlannerDocument,
  savePlannerDocumentLibrary,
  updateLocalPlannerDocument,
  writePlannerDocumentRecovery,
  type PlannerDocumentLibraryV1,
  type PlannerDocumentMutationResult,
  type PlannerDocumentRecoveryV1,
  type PlannerDocumentSource,
  type PlannerDocumentStorageErrorCode,
  type PlannerLocalDocument,
} from "./planner-document-storage";

const CHANGE_EVENT = "immaginia:planner-documents";
const hasAccount = () => typeof document !== "undefined" && document.body?.dataset.auth === "1";
const newId = () => `planner_${crypto.randomUUID()}`;

export interface PlannerDocumentListItem {
  id: string;
  source: Exclude<PlannerDocumentSource, "new">;
  name: string;
  revision: number;
  pageCount: number;
  profile: string;
  format: string;
  family: string;
  thumbnailUrl: string | null;
  deletedAt: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface PlannerOpenDocument extends PlannerDocumentListItem {
  document: PlannerDocumentV1;
}

export type PlannerDocumentSyncState = "local" | "loading" | "cloud" | "offline" | "conflict";
export type PlannerDocumentAction = "open" | "save" | "rename" | "duplicate" | "delete" | "restore";
export type PlannerDocumentHookError = PlannerDocumentApiErrorCode | PlannerDocumentStorageErrorCode;

export interface PlannerDocumentActionResult {
  ok: boolean;
  document?: PlannerOpenDocument;
  error?: PlannerDocumentHookError;
  recoveryKept?: boolean;
}

const localItem = (row: PlannerLocalDocument): PlannerOpenDocument => ({
  id: row.id,
  source: "local",
  name: row.name,
  revision: row.revision,
  document: row.document,
  pageCount: buildPlannerPageMap(row.document.spec).pages.length,
  profile: row.document.spec.profile,
  format: row.document.spec.format,
  family: row.document.spec.family,
  thumbnailUrl: null,
  deletedAt: row.deletedAt,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const cloudItem = (row: PlannerCloudDocument): PlannerOpenDocument => ({
  ...row,
  source: "cloud",
});

const cloudListItem = (row: PlannerCloudDocumentMetadata): PlannerDocumentListItem => ({
  ...row,
  source: "cloud",
});

export function usePlannerDocuments(enabled = true, localLimit = 50) {
  const [library, setLibrary] = useState<PlannerDocumentLibraryV1>(emptyPlannerDocumentLibrary);
  const [items, setItems] = useState<PlannerDocumentListItem[]>([]);
  const [active, setActive] = useState<PlannerOpenDocument | null>(null);
  const [recovery, setRecovery] = useState<PlannerDocumentRecoveryV1 | null>(null);
  const [showTrash, setShowTrash] = useState(false);
  const [syncState, setSyncState] = useState<PlannerDocumentSyncState>("local");
  const [error, setError] = useState<PlannerDocumentHookError | null>(null);
  const [pendingAction, setPendingAction] = useState<PlannerDocumentAction | null>(null);
  const libraryRef = useRef(library);
  const showTrashRef = useRef(showTrash);

  useEffect(() => { libraryRef.current = library; }, [library]);
  useEffect(() => { showTrashRef.current = showTrash; }, [showTrash]);

  const localItems = useCallback((nextLibrary: PlannerDocumentLibraryV1, trash: boolean) =>
    nextLibrary.documents
      .filter((item) => trash ? item.deletedAt !== null : item.deletedAt === null)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map(localItem), []);

  const readRecovery = useCallback(() => {
    const result = readPlannerDocumentRecovery(window.localStorage);
    if (result.ok) setRecovery(result.recovery);
    else setError(result.code);
  }, []);

  const reload = useCallback(async (signal?: AbortSignal) => {
    if (typeof window === "undefined") return;
    const local = loadPlannerDocumentLibrary(window.localStorage);
    const nextLibrary = local.library;
    setLibrary(nextLibrary);
    libraryRef.current = nextLibrary;
    const deviceItems = localItems(nextLibrary, showTrashRef.current);
    if (!local.ok) setError(local.code);
    readRecovery();
    if (!hasAccount()) {
      setItems(deviceItems);
      setSyncState("local");
      return;
    }
    setSyncState("loading");
    try {
      const cloudItems: PlannerDocumentListItem[] = [];
      let page = 1;
      let nextPage: number | null = 1;
      let accountLimit = 50;
      do {
        const cloud = await plannerDocumentApi.list({
          trash: showTrashRef.current,
          page,
          limit: 50,
          signal,
        });
        cloudItems.push(...cloud.data.map(cloudListItem));
        accountLimit = cloud.limit;
        nextPage = cloud.nextPage;
        page = nextPage ?? page;
      } while (
        nextPage !== null
        && cloudItems.length < (showTrashRef.current ? 500 : accountLimit)
        && page <= 10
      );
      if (signal?.aborted) return;
      const cloudIds = new Set(cloudItems.map((item) => item.id));
      setItems([...cloudItems, ...deviceItems.filter((item) => !cloudIds.has(item.id))]);
      setSyncState("cloud");
      setError(null);
    } catch (caught) {
      if (signal?.aborted) return;
      setItems(deviceItems);
      setSyncState("offline");
      setError(caught instanceof PlannerDocumentApiError ? caught.code : "network");
    }
  }, [localItems, readRecovery]);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void reload(controller.signal);
    const onStorage = (event: StorageEvent) => {
      if (event.key === PLANNER_DOCUMENT_LIBRARY_KEY) void reload();
    };
    const onChange = () => void reload();
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => {
      controller.abort();
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHANGE_EVENT, onChange);
    };
  }, [enabled, reload, showTrash]);

  const run = useCallback(async (
    action: PlannerDocumentAction,
    task: () => Promise<PlannerDocumentActionResult>,
  ) => {
    setPendingAction(action);
    try {
      return await task();
    } finally {
      setPendingAction(null);
    }
  }, []);

  const commitLocal = useCallback((result: PlannerDocumentMutationResult, expectedRevision: number) => {
    if (!result.ok) {
      setError(result.code);
      return { ok: false as const, error: result.code };
    }
    const saved = savePlannerDocumentLibrary(window.localStorage, result.library, expectedRevision);
    if (!saved.ok) {
      setError(saved.code);
      if (saved.code === "revision-conflict") void reload();
      return { ok: false as const, error: saved.code };
    }
    setLibrary(saved.library);
    libraryRef.current = saved.library;
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return { ok: true as const, document: result.document ? localItem(result.document) : undefined };
  }, [reload]);

  const open = useCallback((item: PlannerDocumentListItem) => run("open", async () => {
    try {
      let opened: PlannerOpenDocument | undefined;
      if (item.source === "cloud") {
        opened = cloudItem(await plannerDocumentApi.get(item.id));
        setSyncState("cloud");
      } else {
        const current = libraryRef.current.documents.find((entry) => entry.id === item.id);
        if (current) opened = localItem(current);
      }
      if (!opened) return { ok: false, error: "not-found" };
      setActive(opened);
      setError(null);
      return { ok: true, document: opened };
    } catch (caught) {
      const code = caught instanceof PlannerDocumentApiError ? caught.code : "network";
      setError(code);
      return { ok: false, error: code };
    }
  }), [run]);

  const clearRecovery = useCallback(() => {
    clearPlannerDocumentRecovery(window.localStorage);
    setRecovery(null);
  }, []);

  const startNew = useCallback(() => {
    setActive(null);
    clearRecovery();
    setError(null);
  }, [clearRecovery]);

  const recordRecovery = useCallback((spec: PlannerSpec, name: string, composition?: unknown) => {
    if (typeof window === "undefined") return;
    const document = createPlannerDocument(spec, { composition });
    const parsed = parsePlannerDocument(document);
    if (!parsed.ok) {
      setError(parsed.code);
      return;
    }
    const cleanName = name.replace(/\s+/g, " ").trim().slice(0, 100) || parsed.document.spec.title;
    if (
      recovery
      && recovery.source === (active?.source ?? "new")
      && recovery.id === (active?.id ?? null)
      && recovery.baseRevision === (active?.revision ?? null)
      && recovery.name === cleanName
      && JSON.stringify(recovery.document) === parsed.json
    ) {
      return;
    }
    if (
      active &&
      active.name === cleanName &&
      JSON.stringify(active.document) === parsed.json
    ) {
      clearRecovery();
      return;
    }
    const written = writePlannerDocumentRecovery(window.localStorage, {
      source: active?.source ?? "new",
      id: active?.id ?? null,
      baseRevision: active?.revision ?? null,
      name: cleanName,
      document: parsed.document,
      updatedAt: Date.now(),
    });
    if (written.ok) setRecovery(written.recovery);
    else setError(written.code);
  }, [active, clearRecovery, recovery]);

  const recover = useCallback((): PlannerOpenDocument | null => {
    if (!recovery) return null;
    if (recovery.source === "new" || !recovery.id || !recovery.baseRevision) {
      setActive(null);
      return null;
    }
    const listed = items.find((item) => item.id === recovery.id && item.source === recovery.source);
    const opened: PlannerOpenDocument = {
      id: recovery.id,
      source: recovery.source,
      name: recovery.name,
      revision: recovery.baseRevision,
      document: recovery.document,
      pageCount: buildPlannerPageMap(recovery.document.spec).pages.length,
      profile: recovery.document.spec.profile,
      format: recovery.document.spec.format,
      family: recovery.document.spec.family,
      thumbnailUrl: listed?.thumbnailUrl ?? null,
      deletedAt: listed?.deletedAt ?? null,
      createdAt: listed?.createdAt ?? recovery.updatedAt,
      updatedAt: listed?.updatedAt ?? recovery.updatedAt,
    };
    setActive(opened);
    return opened;
  }, [items, recovery]);

  const save = useCallback((spec: PlannerSpec, name: string, composition?: unknown) => run("save", async () => {
    const document = createPlannerDocument(spec, { composition });
    const parsed = parsePlannerDocument(document);
    if (!parsed.ok) {
      setError(parsed.code);
      return { ok: false, error: parsed.code };
    }
    const cleanName = name.replace(/\s+/g, " ").trim().slice(0, 100) || parsed.document.spec.title;
    writePlannerDocumentRecovery(window.localStorage, {
      source: active?.source ?? "new",
      id: active?.id ?? null,
      baseRevision: active?.revision ?? null,
      name: cleanName,
      document: parsed.document,
      updatedAt: Date.now(),
    });

    if (hasAccount() && active?.source !== "local") {
      try {
        const saved = active
          ? await plannerDocumentApi.update(active.id, active.revision, { document: parsed.document, name: cleanName })
          : await plannerDocumentApi.create(parsed.document, cleanName);
        const opened = cloudItem(saved);
        setActive(opened);
        clearRecovery();
        setSyncState("cloud");
        setError(null);
        await reload();
        return { ok: true, document: opened };
      } catch (caught) {
        const apiError = caught instanceof PlannerDocumentApiError ? caught : new PlannerDocumentApiError("network");
        if (apiError.code === "revision-conflict") {
          setSyncState("conflict");
          setError(apiError.code);
        } else if (canUsePlannerDocumentOfflineFallback(apiError)) {
          setSyncState("offline");
          setError(apiError.code);
        } else {
          setError(apiError.code);
        }
        return { ok: false, error: apiError.code, recoveryKept: true };
      }
    }

    const currentLibrary = libraryRef.current;
    if (
      active?.source !== "local"
      && currentLibrary.documents.filter((item) => item.deletedAt === null).length >= localLimit
    ) {
      setError("limit-reached");
      return { ok: false, error: "limit-reached", recoveryKept: true };
    }
    const mutation = active?.source === "local"
      ? updateLocalPlannerDocument(currentLibrary, active.id, { document: parsed.document, name: cleanName }, Date.now(), {
          expectedLibraryRevision: currentLibrary.revision,
          expectedDocumentRevision: active.revision,
        })
      : createLocalPlannerDocument(currentLibrary, { id: newId(), name: cleanName, document: parsed.document }, Date.now());
    const committed = commitLocal(mutation, currentLibrary.revision);
    if (!committed.ok || !committed.document) {
      return { ok: false, error: committed.error, recoveryKept: true };
    }
    setActive(committed.document);
    clearRecovery();
    setSyncState(hasAccount() ? "offline" : "local");
    setError(null);
    return { ok: true, document: committed.document };
  }), [active, clearRecovery, commitLocal, localLimit, reload, run]);

  const rename = useCallback((name: string) => run("rename", async () => {
    if (!active) return { ok: false, error: "not-found" };
    try {
      let renamed: PlannerOpenDocument | undefined;
      if (active.source === "cloud") {
        renamed = cloudItem(await plannerDocumentApi.update(active.id, active.revision, { name }));
      } else {
        const currentLibrary = libraryRef.current;
        const mutation = updateLocalPlannerDocument(currentLibrary, active.id, { name }, Date.now(), {
          expectedLibraryRevision: currentLibrary.revision,
          expectedDocumentRevision: active.revision,
        });
        const committed = commitLocal(mutation, currentLibrary.revision);
        if (committed.ok) renamed = committed.document;
        else return { ok: false, error: committed.error };
      }
      if (!renamed) return { ok: false, error: "not-found" };
      setActive(renamed);
      setError(null);
      await reload();
      return { ok: true, document: renamed };
    } catch (caught) {
      const code = caught instanceof PlannerDocumentApiError ? caught.code : "network";
      setError(code);
      return { ok: false, error: code, recoveryKept: !!recovery };
    }
  }), [active, commitLocal, recovery, reload, run]);

  const duplicate = useCallback(() => run("duplicate", async () => {
    if (!active) return { ok: false, error: "not-found" };
    try {
      let duplicated: PlannerOpenDocument | undefined;
      if (active.source === "cloud") {
        duplicated = cloudItem(await plannerDocumentApi.duplicate(active.id, active.revision, `${active.name} copia`));
      } else {
        const currentLibrary = libraryRef.current;
        if (currentLibrary.documents.filter((item) => item.deletedAt === null).length >= localLimit) {
          setError("limit-reached");
          return { ok: false, error: "limit-reached" };
        }
        const mutation = duplicateLocalPlannerDocument(currentLibrary, active.id, newId(), Date.now(), {
          expectedLibraryRevision: currentLibrary.revision,
          expectedDocumentRevision: active.revision,
          name: `${active.name} copia`,
        });
        const committed = commitLocal(mutation, currentLibrary.revision);
        if (committed.ok) duplicated = committed.document;
        else return { ok: false, error: committed.error };
      }
      if (!duplicated) return { ok: false, error: "not-found" };
      setActive(duplicated);
      clearRecovery();
      await reload();
      return { ok: true, document: duplicated };
    } catch (caught) {
      const code = caught instanceof PlannerDocumentApiError ? caught.code : "network";
      setError(code);
      return { ok: false, error: code };
    }
  }), [active, clearRecovery, commitLocal, localLimit, reload, run]);

  const remove = useCallback(() => run("delete", async () => {
    if (!active) return { ok: false, error: "not-found" };
    try {
      let deleted: PlannerOpenDocument | undefined;
      if (active.source === "cloud") {
        deleted = cloudItem(await plannerDocumentApi.remove(active.id, active.revision));
      } else {
        const currentLibrary = libraryRef.current;
        const mutation = deleteLocalPlannerDocument(currentLibrary, active.id, Date.now(), {
          expectedLibraryRevision: currentLibrary.revision,
          expectedDocumentRevision: active.revision,
        });
        const committed = commitLocal(mutation, currentLibrary.revision);
        if (committed.ok) deleted = committed.document;
        else return { ok: false, error: committed.error };
      }
      clearRecovery();
      setActive(null);
      await reload();
      return deleted ? { ok: true, document: deleted } : { ok: false, error: "not-found" };
    } catch (caught) {
      const code = caught instanceof PlannerDocumentApiError ? caught.code : "network";
      setError(code);
      return { ok: false, error: code };
    }
  }), [active, clearRecovery, commitLocal, reload, run]);

  const restore = useCallback((item: PlannerDocumentListItem) => run("restore", async () => {
    try {
      let restored: PlannerOpenDocument | undefined;
      if (item.source === "cloud") {
        restored = cloudItem(await plannerDocumentApi.restore(item.id, item.revision));
      } else {
        const currentLibrary = libraryRef.current;
        if (currentLibrary.documents.filter((entry) => entry.deletedAt === null).length >= localLimit) {
          setError("limit-reached");
          return { ok: false, error: "limit-reached" };
        }
        const mutation = restoreLocalPlannerDocument(currentLibrary, item.id, Date.now(), {
          expectedLibraryRevision: currentLibrary.revision,
          expectedDocumentRevision: item.revision,
        });
        const committed = commitLocal(mutation, currentLibrary.revision);
        if (committed.ok) restored = committed.document;
        else return { ok: false, error: committed.error };
      }
      setShowTrash(false);
      setActive(restored ?? null);
      await reload();
      return restored ? { ok: true, document: restored } : { ok: false, error: "not-found" };
    } catch (caught) {
      const code = caught instanceof PlannerDocumentApiError ? caught.code : "network";
      setError(code);
      return { ok: false, error: code };
    }
  }), [commitLocal, localLimit, reload, run]);

  const activeKey = active ? `${active.source}:${active.id}` : "new";
  const dirty = recovery !== null;

  return useMemo(() => ({
    items,
    active,
    activeKey,
    recovery,
    dirty,
    showTrash,
    syncState,
    error,
    pendingAction,
    open,
    startNew,
    save,
    rename,
    duplicate,
    remove,
    restore,
    recover,
    recordRecovery,
    clearRecovery,
    setShowTrash,
    reload,
  }), [
    active, activeKey, clearRecovery, dirty, duplicate, error, items, open,
    pendingAction, recordRecovery, recover, recovery, reload, remove, rename,
    restore, save, showTrash, startNew, syncState,
  ]);
}
