"use client";

import { useEffect, useState } from "react";
import { getProviders } from "next-auth/react";

// ── Provider OAuth realmente attivi (#52) ────────────────────────────────
// auth.config.ts carica GitHub/Google SOLO se le rispettive credenziali
// sono impostate e diverse da "placeholder". getProviders() interroga
// /api/auth/providers e restituisce esattamente i provider montati: così
// la UI mostra i bottoni Google/GitHub SOLO quando funzionano davvero
// (niente bottone morto che manda in errore) e si accende da sé nel momento
// in cui le chiavi vengono aggiunte su Vercel — zero deploy di codice.
export const useOAuthProviders = () => {
  const [providers, setProviders] = useState<{
    google: boolean;
    github: boolean;
  }>({ google: false, github: false });
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    getProviders()
      .then((p) => {
        if (!alive) return;
        setProviders({
          google: !!p?.google,
          github: !!p?.github,
        });
      })
      .catch(() => {
        /* offline o endpoint non raggiungibile: restano nascosti */
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  return { ...providers, ready, any: providers.google || providers.github };
};
