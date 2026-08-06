"use client";

import { useCallback, useState } from "react";

import type { Piano } from "@/features/subscriptions/piani";

import { adminHeaders } from "./admin-types";
import type { PianoAssegnatoVista } from "./admin-piano-cell";

// ─────────────────────────────────────────────────────────────────────────────
// ASSEGNARE I PIANI, DAL LATO DEL PANNELLO (voce 66)
//
// ⚠️ STA QUI E NON IN `page.tsx` PERCHÉ IL TETTO NON SI ALZA (regola 18).
// Quel file ha un budget di 674 righe e questa funzione lo portava a 735: la
// stessa cosa era già successa il 1/8 con la scheda delle proposte, e la
// risposta fu la stessa — `use-report-actions.ts`, `use-feedback-actions.ts`.
// Una funzione nuova paga il suo posto.
//
// ── PERCHÉ LE ASSEGNAZIONI SI LEGGONO A PARTE ──
// Il piano di una persona **non** arriva con la tabella utenti: aggiungerlo lì
// avrebbe voluto dire toccare `admin.ts`, che è esattamente al suo tetto di
// 1108 righe. Quindi una lettura sola per tutta la pagina (`DISTINCT ON` lato
// server), unita per id — non una query per riga, che il 26/7 ha esaurito la
// quota del database.
// ─────────────────────────────────────────────────────────────────────────────

export interface AzioniPiani {
  piani: Record<string, PianoAssegnatoVista>;
  caricaPiani: (ids: string[]) => Promise<void>;
  assegnaPiano: (
    userId: string,
    piano: Piano,
    motivo: string,
    scadeIl: string | null,
  ) => Promise<boolean>;
}

export const usePiani = (key: string): AzioniPiani => {
  const [piani, setPiani] = useState<Record<string, PianoAssegnatoVista>>({});

  const caricaPiani = useCallback(
    async (ids: string[]) => {
      if (!ids.length) return;
      try {
        const r = await fetch("/api/admin/piani/correnti", {
          method: "POST",
          headers: adminHeaders(key, true),
          body: JSON.stringify({ userIds: ids }),
        });
        if (!r.ok) return;
        const j = (await r.json()) as {
          righe?: (PianoAssegnatoVista & { userId: string })[];
        };
        const m: Record<string, PianoAssegnatoVista> = {};
        for (const x of j.righe ?? []) {
          m[x.userId] = { piano: x.piano, motivo: x.motivo, scadeIl: x.scadeIl };
        }
        setPiani(m);
      } catch {
        // Il pannello si apre lo stesso: senza queste righe la colonna dice
        // «nessuna assegnazione», che è la verità quando non lo sappiamo.
      }
    },
    [key],
  );

  const assegnaPiano = useCallback(
    async (userId: string, piano: Piano, motivo: string, scadeIl: string | null) => {
      try {
        const r = await fetch("/api/admin/piani", {
          method: "POST",
          headers: adminHeaders(key, true),
          body: JSON.stringify({ userId, piano, motivo, scadeIl }),
        });
        if (!r.ok) return false;
        // Si aggiorna in loco: rifare la lettura per una riga sola sarebbe una
        // query in più a ogni clic, e chi ha appena assegnato deve **vedere**
        // l'esito, non ricordarselo.
        setPiani((m) => ({ ...m, [userId]: { piano, motivo, scadeIl } }));
        return true;
      } catch {
        return false;
      }
    },
    [key],
  );

  return { piani, caricaPiani, assegnaPiano };
};
