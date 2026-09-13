"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA VISTA DEL PANNELLO ELEMENTI (lettera 375 — decisione di Marco, 13/9).
//
// «La soluzione che c'era prima era più semplice, era più user-friendly» —
// la LISTA SEMPLICE torna a essere il DEFAULT per tutti; la vista Canva
// (usati di recente, consigliati, categorie a card) resta per chi la vuole e
// si sceglie dalle Impostazioni dell'editor. Il default è la cosa semplice,
// la potenza si scopre.
//
// ── L'IDIOMA È QUELLO DELLE PREFERENZE DELL'EDITOR ──
// Stessa strada di `use-rail-prefs`: lettura SINCRONA da `localStorage` (il
// primo disegno del pannello è già quello giusto, senza lampeggi), un evento
// custom per il cambio al volo (Impostazioni e pannello sono due componenti
// fratelli: l'evento è il filo, niente ricarica), e la copia DUREVOLE
// sull'account — la chiave `elementi-vista` è dichiarata nell'elenco chiuso
// di `lib/server/preferenze-utente.ts`, che è una decisione e non una
// formalità. Chi non ha un account (la `/demo`) non manda nulla: la scelta
// resta nel browser, come per la barra.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";

/** Le due viste del pannello Elementi. */
export type VistaElementiScelta = "lista" | "canva";

// 14/9, decisione di Marco vedendo il pannello pubblicato: il DEFAULT torna
// la vista con le categorie (com'era una settimana fa). La lista semplice
// resta come scelta dalle Impostazioni.
export const VISTA_ELEMENTI_DEFAULT: VistaElementiScelta = "canva";

const STORAGE_KEY = "imm-elementi-vista";
const EVENT = "imm-elementi-vista-changed";

const SCELTE: readonly VistaElementiScelta[] = ["lista", "canva"];

/** La chiave `elementi-vista` è dichiarata in `lib/server/preferenze-utente.ts`. */
const URL_ACCOUNT = "/api/preferenze/elementi-vista";

/** C'è una sessione? Lo dice il DOM, non `next-auth` — vedi `use-rail-prefs`. */
const haUnAccount = () => document.body?.dataset.auth === "1";

/**
 * Ciò che arriva dall'account (o dal browser) lo ha scritto un'altra versione
 * dell'applicazione: ciò che non si riconosce ripiega sul default — «lista».
 */
export const ripulisciScelta = (g: unknown): VistaElementiScelta =>
  SCELTE.includes(g as VistaElementiScelta)
    ? (g as VistaElementiScelta)
    : VISTA_ELEMENTI_DEFAULT;

/** Lettura sincrona: `typeof window` per il server, `try` per il dolore. */
export function leggeElementiVista(): VistaElementiScelta {
  if (typeof window === "undefined") return VISTA_ELEMENTI_DEFAULT;
  try {
    return ripulisciScelta(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return VISTA_ELEMENTI_DEFAULT;
  }
}

/** Scrive nel browser e avvisa i componenti. Non tocca la rete. */
export const salvaElementiVista = (v: VistaElementiScelta) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, v);
  } catch {}
  window.dispatchEvent(new Event(EVENT));
};

export function useElementiVista() {
  const [vista, setVista] = useState<VistaElementiScelta>(leggeElementiVista);

  useEffect(() => {
    const sync = () => setVista(leggeElementiVista());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync); // altre schede
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // ── L'ACCOUNT VINCE, UNA VOLTA SOLA, ALL'APERTURA ─────────────────────────
  // Stessa ragione di `use-rail-prefs`: se rileggesse a ogni cambio la scelta
  // appena fatta tornerebbe indietro mentre la scrittura è in volo; e si
  // fotografa il valore di partenza per lasciare l'ultima parola a chi sta
  // guardando lo schermo. La GET parte anche senza account e torna 401: è la
  // stessa forma di `/api/preferenze/barra-editor` (già nei rifiuti previsti
  // del fumo demo).
  useEffect(() => {
    let vivo = true;
    const partenza = (() => {
      try {
        return window.localStorage.getItem(STORAGE_KEY);
      } catch {
        return null;
      }
    })();
    void (async () => {
      try {
        const r = await fetch(URL_ACCOUNT);
        const body = r.ok ? await r.json() : null;
        if (!vivo || !body?.data) return;
        let adesso: string | null = null;
        try {
          adesso = window.localStorage.getItem(STORAGE_KEY);
        } catch {}
        if (adesso !== partenza) return;
        const dallAccount = ripulisciScelta(String(body.data));
        if (dallAccount !== leggeElementiVista()) salvaElementiVista(dallAccount);
      } catch {}
    })();
    return () => {
      vivo = false;
    };
  }, []);

  const imposta = (v: VistaElementiScelta) => {
    salvaElementiVista(v);
    // La scelta è già salvata qui sopra: senza account non si manda niente —
    // una PUT a ogni clic verso un account inesistente non è un fallback, è
    // rumore (vedi `use-rail-prefs`).
    if (!haUnAccount()) return;
    void fetch(URL_ACCOUNT, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ valore: v }),
    }).catch(() => {});
  };

  return { vista, imposta };
}
