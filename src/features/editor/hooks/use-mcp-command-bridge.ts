import { useEffect, useRef } from "react";

import type { Editor } from "@/features/editor/types";

interface UseMcpCommandBridgeOptions {
  editor: Editor | undefined;
  projectId: string;
  enabled: boolean;
  waitForPersistence: () => Promise<boolean>;
}

const getClientId = () => {
  const fallback = `editor_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  if (typeof window === "undefined") return fallback;
  try {
    const key = "immaginia.mcp.client-id";
    const current = window.sessionStorage.getItem(key);
    if (current) return current;
    const created = `editor_${crypto.randomUUID?.() ?? fallback}`;
    window.sessionStorage.setItem(key, created);
    return created;
  } catch {
    return fallback;
  }
};

/**
 * Reclama i batch MCP soltanto quando il progetto è aperto in un editor
 * autenticato. Un solo tab possiede il claim; l'esito viene confermato dopo
 * che l'autosave del progetto è stato realmente accettato dal server.
 */
export const useMcpCommandBridge = ({
  editor,
  projectId,
  enabled,
  waitForPersistence,
}: UseMcpCommandBridgeOptions) => {
  const editorRef = useRef(editor);
  const persistenceRef = useRef(waitForPersistence);
  const clientIdRef = useRef(getClientId());

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);
  useEffect(() => {
    persistenceRef.current = waitForPersistence;
  }, [waitForPersistence]);

  useEffect(() => {
    if (!enabled || !projectId) return;
    let disposed = false;
    let busy = false;
    let configured = false;
    let timer: number | undefined;
    const controller = new AbortController();

    const complete = async (id: string, result: unknown) => {
      await fetch(
        `/api/mcp/projects/${encodeURIComponent(projectId)}/commands/${encodeURIComponent(id)}/complete`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientId: clientIdRef.current, result }),
          signal: controller.signal,
        },
      ).catch(() => null);
    };

    const poll = async () => {
      if (disposed || busy || document.visibilityState === "hidden") return;
      const currentEditor = editorRef.current;
      if (!currentEditor) return;
      busy = true;
      try {
        const response = await fetch(
          `/api/mcp/projects/${encodeURIComponent(projectId)}/commands/claim`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ clientId: clientIdRef.current }),
            signal: controller.signal,
          },
        );
        if (!response.ok) return;
        const payload = await response.json();
        const items = Array.isArray(payload?.data) ? payload.data : [];
        for (const item of items) {
          if (disposed || !item?.id || !item?.batch) break;
          const result = await currentEditor.executeCommands(item.batch);
          if (!result.ok) {
            await complete(item.id, result);
            continue;
          }
          const persisted = await persistenceRef.current();
          await complete(
            item.id,
            persisted
              ? result
              : {
                  ok: false,
                  batchId: result.batchId,
                  error: {
                    code: "PERSISTENCE_TIMEOUT",
                    message: "Il canvas è stato modificato ma il salvataggio non è stato confermato.",
                  },
                },
          );
        }
      } catch {
        // Offline, tab chiuso o sessione scaduta: il claim scade e può essere
        // ripreso senza mostrare errori invasivi nell'editor.
      } finally {
        busy = false;
      }
    };

    // Un utente senza PAT non genera polling: un solo controllo all'apertura
    // evita traffico e query inutili per la grande maggioranza della beta.
    const startIfConfigured = async () => {
      try {
        const response = await fetch("/api/mcp/tokens", {
          signal: controller.signal,
        });
        if (!response.ok) return;
        const payload = await response.json();
        if (!Array.isArray(payload?.data) || payload.data.length === 0) return;
        configured = true;
        await poll();
        if (!disposed) timer = window.setInterval(() => void poll(), 3_000);
      } catch {}
    };
    void startIfConfigured();
    const onVisible = () => {
      if (configured && document.visibilityState === "visible") void poll();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      disposed = true;
      controller.abort();
      if (timer !== undefined) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [enabled, projectId]);
};
