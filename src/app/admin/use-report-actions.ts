"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL GESTO SUI COMMENTI SEGNALATI (estratto da `page.tsx` il 1/8).
//
// Stessa forma dei due gesti sui feedback, e stessa ragione per stare fuori:
// aggiungendo la scheda delle proposte (voci 20 e 21) `page.tsx` è passato a
// 918 righe contro un tetto di 911. La regola del progetto è che una funzione
// nuova **paga il suo posto** invece di alzare il limite.
//
// È **ottimistico con ripristino**: la riga sparisce dalla coda subito, e se il
// server rifiuta torna dov'era. Senza il ripristino un commento segnalato
// sparirebbe dallo schermo restando in coda nel database — e nessuno lo
// guarderebbe più, perché per chi modera è già stato deciso.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback } from "react";
import type { Dispatch, SetStateAction } from "react";

import { adminHeaders } from "./admin-types";
import type { ReportRow } from "./admin-types";

export const useReportActions = (
  key: string,
  reports: ReportRow[],
  setReports: Dispatch<SetStateAction<ReportRow[]>>,
) =>
  useCallback(
    async (commentId: string, action: "delete" | "dismiss") => {
      const prima = reports;
      setReports((rs) => rs.filter((r) => r.id !== commentId));
      try {
        const r = await fetch(
          `/api/admin/reports/${encodeURIComponent(commentId)}/resolve?action=${action}`,
          { method: "POST", headers: adminHeaders(key) },
        );
        if (!r.ok) throw new Error("failed");
      } catch {
        setReports(prima);
      }
    },
    [key, reports, setReports],
  );
