"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PERSONALIZZAZIONE BARRA LATERALE (18/7 + 19/7, richieste Marco): l'utente
// sceglie in Impostazioni quali voci vedere nella barra — TUTTE le voci sono
// attivabili/disattivabili, non solo Adesivi/Cornici/QR ("nella sidebar items
// metti anche gli altri elementi da poter rendere visibili", 19/7).
// · Default VISIBILI: Modelli, Immagini, Testo, Elementi, Disegna, Livelli, AI.
// · Default NASCOSTI: Adesivi, Cornici, QR (vivono già dentro ELEMENTI).
// · IMPOSTAZIONI non è spegnibile: è la via di rientro — senza, chi nasconde
//   tutto resterebbe chiuso fuori per sempre.
// Preferenze in localStorage, sincronizzate tra i componenti con un evento
// custom (niente context/prop-drilling).
//
// ── ⚠️ E DAL 9/8 SEGUONO L'ACCOUNT, NON IL BROWSER ──
// Marco cercava questa schermata e non la trovava; ritrovandola è saltato fuori
// il limite vero: la scelta viveva in `localStorage`, cioè in quel browser su
// quel computer. Cambi macchina, o svuoti i dati del sito, e la barra torna
// com'era. Una preferenza che non segue la persona non è una preferenza, è
// un'impostazione della finestra.
//
// ⚠️ **`localStorage` RESTA LA RISPOSTA IMMEDIATA**, e non è pigrizia: la
// lettura è **sincrona**, quindi al primo disegno la barra è già quella giusta.
// Farla diventare asincrona vorrebbe dire mostrare la barra predefinita per un
// istante a ogni apertura dell'editor — su ogni computer, non solo sul primo.
// L'account è la copia DUREVOLE: arriva poco dopo, vince se c'è, e viene
// **riscritta in `localStorage`** — così dalla seconda apertura su quella
// macchina non c'è più nessuno scarto da vedere.
//
// ⚠️ Chi non ha un account (l'editor di `/demo`) non cambia di una virgola: la
// chiamata risponde 401, si ignora, e resta il comportamento di prima.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";
import {
  EDITOR_CONFIGURABLE_RAIL_PLUGINS,
  type RailKey,
} from "@/features/editor/plugins/editor-plugin-manifest";

export type { RailKey } from "@/features/editor/plugins/editor-plugin-manifest";

const STORAGE_KEY = "imm-rail-prefs";
const EVENT = "imm-rail-prefs-changed";
/** La chiave `barra-editor` e' dichiarata in `lib/server/preferenze-utente.ts`. */
const URL_ACCOUNT = "/api/preferenze/barra-editor";

// Ordine = ordine delle voci nella barra (usato anche dai toggle in Impostazioni)
export const RAIL_KEYS = EDITOR_CONFIGURABLE_RAIL_PLUGINS.map(
  ({ rail }) => rail.key,
);

const DEFAULTS = Object.fromEntries(
  EDITOR_CONFIGURABLE_RAIL_PLUGINS.map(({ rail }) => [
    rail.key,
    rail.defaultVisible,
  ]),
) as Record<RailKey, boolean>;

export function readRailPrefs(): Record<RailKey, boolean> {
  if (typeof window === "undefined") return { ...DEFAULTS };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...DEFAULTS, ...raw };
  } catch {
    return { ...DEFAULTS };
  }
}

/** Scrive nel browser e avvisa i componenti. Non tocca la rete. */
const salvaInLocale = (next: Record<RailKey, boolean>) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
};

/**
 * Tiene solo le chiavi che conosciamo, e solo i booleani.
 *
 * ⚠️ Il valore arriva dal database come testo scritto da un altro browser, che
 * puo' avere una versione diversa dell'applicazione — con una voce in piu' o in
 * meno. Quello che non si riconosce prende il valore predefinito.
 *
 * ⚠️ Scritta compatta apposta: sta nel pacchetto che si scarica per aprire
 * l'editor, e quel peso ha un tetto che il 9/8 questa funzione ha fatto sforare
 * di 129 byte compressi. Il tetto non si alza: si paga il posto.
 */
export const ripuliscePreferenze = (g: unknown) => {
  const d = (g ?? {}) as Record<string, unknown>;
  return Object.fromEntries(
    RAIL_KEYS.filter((k) => typeof d[k] === "boolean").map((k) => [k, d[k]]),
  ) as Partial<Record<RailKey, boolean>>;
};
export function useRailPrefs() {
  const [prefs, setPrefs] = useState<Record<RailKey, boolean>>(readRailPrefs);

  useEffect(() => {
    const sync = () => setPrefs(readRailPrefs());
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync); // altre schede
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  // ── L'ACCOUNT VINCE, UNA VOLTA SOLA, ALL'APERTURA ─────────────────────────
  // ⚠️ Una volta sola e all'apertura: se rileggesse a ogni cambio, il valore
  // appena scelto tornerebbe indietro mentre la scrittura è ancora in volo.
  // E se la risposta arriva dopo che l'utente ha già toccato un pulsante, non
  // si applica: chi sta guardando lo schermo ha ragione su chi ha risposto
  // dalla rete.
  useEffect(() => {
    // ⚠️ Si fotografa quello che c'era PRIMA e lo si riconfronta alla risposta:
    // se nel frattempo e' cambiato, l'ha cambiato qualcuno — questa persona o
    // un'altra scheda — e chi guarda lo schermo ha ragione su chi risponde dalla
    // rete. Una riga al posto di un flag e di due `addEventListener`, e vede
    // anche il caso dell'altra scheda che quelli non vedevano.
    let vivo = true;
    const partenza = localStorage.getItem(STORAGE_KEY);
    void (async () => {
      try {
        const r = await fetch(URL_ACCOUNT);
        const body = r.ok ? await r.json() : null;
        if (!vivo || !body?.data) return;
        if (localStorage.getItem(STORAGE_KEY) !== partenza) return;
        const dallAccount = ripuliscePreferenze(JSON.parse(String(body.data)));
        if (Object.keys(dallAccount).length) {
          salvaInLocale({ ...readRailPrefs(), ...dallAccount });
        }
      } catch {}
    })();
    return () => {
      vivo = false;
    };
  }, []);
  const setPref = (key: RailKey, visible: boolean) => {
    const next = { ...readRailPrefs(), [key]: visible };
    salvaInLocale(next);
    // ⚠️ Si scrive e non si aspetta. Una spunta che gira dopo mezzo secondo di
    // rete è una spunta rotta; e se la scrittura fallisce, la scelta resta
    // valida su questo computer — che è dove la persona sta lavorando adesso.
    void fetch(URL_ACCOUNT, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ valore: JSON.stringify(next) }),
    }).catch(() => {});
  };

  return { prefs, setPref };
}
