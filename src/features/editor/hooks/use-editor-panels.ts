"use client";

// ─────────────────────────────────────────────────────────────────────────────
// I PANNELLI CHE SI NASCONDONO (voce 226, 26/8 — chiesta da Marco il 25/8:
// «barra pagine, note e cronologia, scorciatoie da tastiera»).
//
// UN modo solo per nascondere e riaprire, e la scelta RICORDATA: le chiavi in
// `localStorage` con lo stesso schema delle preferenze della barra
// (`use-rail-prefs`), sincronizzate col medesimo evento custom — nascondere
// dalla striscia pagine e riaprire da Impostazioni si vedono fra loro.
//
// ⚠️ LA VIA DI RIENTRO ESISTE SEMPRE, per costruzione: gli interruttori vivono
// in Impostazioni, che non si nasconde mai — è la stessa regola della barra
// laterale («chi nasconde tutto non resta chiuso fuori per sempre»).
//
// Tasti rapidi (e il pannello che si nasconde):
//   Alt+P  — la striscia delle pagine
//   Alt+N  — il dock Note + Cronologia
//   Alt+B  — la barra inferiore (strumenti rapidi)
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";

const STORAGE_KEY = "imm-editor-panels";
const EVENT = "imm-editor-panels-changed";

export type EditorPanelKey = "pagine" | "dock" | "barra";

type Prefs = Record<EditorPanelKey, boolean>;

const PREDEFINITI: Prefs = { pagine: true, dock: true, barra: true };

const leggi = (): Prefs => {
  if (typeof window === "undefined") return { ...PREDEFINITI };
  try {
    const grezzo = localStorage.getItem(STORAGE_KEY);
    if (!grezzo) return { ...PREDEFINITI };
    const letto = JSON.parse(grezzo) as Partial<Prefs>;
    return {
      pagine: letto.pagine ?? true,
      dock: letto.dock ?? true,
      barra: letto.barra ?? true,
    };
  } catch {
    return { ...PREDEFINITI };
  }
};

const scrivi = (prefs: Prefs): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
};

/** I tre interruttori, sincronizzati fra i componenti aperti. */
export function useEditorPanels(): {
  panels: Prefs;
  setPanel: (chiave: EditorPanelKey, visibile: boolean) => void;
} {
  const [panels, setPanels] = useState<Prefs>(() => leggi());

  useEffect(() => {
    const allinea = () => setPanels(leggi());
    window.addEventListener(EVENT, allinea);
    window.addEventListener("storage", allinea);
    return () => {
      window.removeEventListener(EVENT, allinea);
      window.removeEventListener("storage", allinea);
    };
  }, []);

  const setPanel = (chiave: EditorPanelKey, visibile: boolean) => {
    const next = { ...leggi(), [chiave]: visibile };
    scrivi(next);
    setPanels(next);
  };

  return { panels, setPanel };
}

/** La lettura puntuale per il tasto rapido, fuori da React. */
export const toggleEditorPanel = (chiave: EditorPanelKey): void => {
  const attuali = leggi();
  scrivi({ ...attuali, [chiave]: !attuali[chiave] });
};
