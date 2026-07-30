"use client";

// ─────────────────────────────────────────────────────────────────────────────
// I DUE GESTI SUI FEEDBACK (estratti da `page.tsx` il 30/7).
//
// Estratti insieme perché condividono la stessa forma: **ottimistici, e con il
// ripristino se il server rifiuta**. Qui il ripristino non è un dettaglio —
// «accettata» vale dei soldi (due accettate = tre mesi di Pro, cinque = dodici),
// e una spunta verde su una scrittura mai avvenuta è un premio promesso a vuoto.
//
// L'estrazione l'ha imposta il budget di qualità: aggiungere «accetta» portava
// `page.tsx` a 942 righe contro un tetto di 918.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback } from "react";
import type { Dispatch, SetStateAction } from "react";

import { adminHeaders } from "./admin-types";
import type { FeedbackRow } from "./admin-types";

export const useFeedbackActions = (
  key: string,
  setRows: Dispatch<SetStateAction<FeedbackRow[]>>,
) => {
  /** Scrive un campo su una riga, e lo rimette com'era se il server rifiuta. */
  const scrivi = useCallback(
    async (id: string, coda: string, applica: (r: FeedbackRow) => FeedbackRow, disfa: (r: FeedbackRow) => FeedbackRow) => {
      setRows((rs) => rs.map((r) => (r.id === id ? applica(r) : r)));
      try {
        const risposta = await fetch(
          `/api/admin/feedback/${encodeURIComponent(id)}/${coda}`,
          { method: "POST", headers: adminHeaders(key) },
        );
        if (!risposta.ok) throw new Error("failed");
      } catch {
        setRows((rs) => rs.map((r) => (r.id === id ? disfa(r) : r)));
      }
    },
    [key, setRows],
  );

  const toggleFeedbackRead = useCallback(
    (id: string, on: boolean) => {
      const stamp = on ? new Date().toISOString() : null;
      return scrivi(
        id,
        `read?on=${on ? 1 : 0}`,
        (r) => ({ ...r, readAt: stamp }),
        (r) => ({ ...r, readAt: on ? null : new Date().toISOString() }),
      );
    },
    [scrivi],
  );

  const toggleFeedbackAccetta = useCallback(
    (id: string, on: boolean) =>
      scrivi(
        id,
        `accetta?on=${on ? 1 : 0}`,
        (r) => ({ ...r, accettato: on }),
        (r) => ({ ...r, accettato: !on }),
      ),
    [scrivi],
  );

  return { toggleFeedbackRead, toggleFeedbackAccetta };
};
