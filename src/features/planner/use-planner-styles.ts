"use client";

import { useCallback, useEffect, useState } from "react";

import type { PlannerCustomStyle } from "./planner-style";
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

export function usePlannerStyles(enabled = true) {
  const [library, setLibrary] = useState<PlannerStyleLibraryV1>(emptyPlannerStyleLibrary);
  const [error, setError] = useState<PlannerStyleLibraryErrorCode | null>(null);

  const reload = useCallback(() => {
    if (typeof window === "undefined") return;
    const result = loadPlannerStyleLibrary(window.localStorage);
    setLibrary(result.library);
    setError(result.ok ? null : result.code);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    reload();
    const onStorage = (event: StorageEvent) => {
      if (event.key === PLANNER_STYLE_STORAGE_KEY) reload();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener(CHANGE_EVENT, reload);
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(CHANGE_EVENT, reload);
    };
  }, [enabled, reload]);

  const commit = useCallback((result: PlannerStyleLibraryMutationResult, expectedRevision: number) => {
    if (!result.ok) {
      setError(result.code);
      if (result.code === "revision-conflict") reload();
      return { ok: false as const };
    }
    const saved = savePlannerStyleLibrary(window.localStorage, result.library, expectedRevision);
    if (!saved.ok) {
      setError(saved.code);
      if (saved.code === "revision-conflict") reload();
      return { ok: false as const };
    }
    setLibrary(saved.library);
    setError(null);
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return { ok: true as const, style: result.style };
  }, [reload]);

  const create = useCallback((draft: PlannerCustomStyle) => {
    const id = library.styles.some((style) => style.id === draft.id) ? newId() : draft.id;
    const result = createPlannerStyle(library, { ...draft, id }, Date.now(), { expectedLibraryRevision: library.revision });
    const saved = commit(result, library.revision);
    return saved.ok ? saved.style : undefined;
  }, [commit, library]);

  const update = useCallback((draft: PlannerCustomStyle) => {
    const result = updatePlannerStyle(library, draft.id, draft, Date.now(), {
      expectedLibraryRevision: library.revision,
      expectedStyleRevision: library.styles.find((style) => style.id === draft.id)?.revision,
    });
    const saved = commit(result, library.revision);
    return saved.ok ? saved.style : undefined;
  }, [commit, library]);

  const duplicate = useCallback((style: PlannerCustomStyle) => {
    const result = duplicatePlannerStyle(library, style.id, newId(), `${style.name} copia`, Date.now(), {
      expectedLibraryRevision: library.revision,
      expectedStyleRevision: library.styles.find((item) => item.id === style.id)?.revision,
      resolveBuiltIn: () => style,
      isBuiltInId: (id) => id === style.id && !library.styles.some((item) => item.id === id),
    });
    const saved = commit(result, library.revision);
    return saved.ok ? saved.style : undefined;
  }, [commit, library]);

  const remove = useCallback((id: string) => {
    const result = deletePlannerStyle(library, id, {
      expectedLibraryRevision: library.revision,
      expectedStyleRevision: library.styles.find((style) => style.id === id)?.revision,
    });
    return commit(result, library.revision).ok;
  }, [commit, library]);

  return { library, error, create, update, duplicate, remove, reload };
}
