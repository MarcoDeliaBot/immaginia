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
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";

export type RailKey =
  | "templates"
  | "images"
  | "text"
  | "shapes"
  | "styles"
  | "frames"
  | "stickers"
  | "draw"
  | "layers"
  | "qr"
  | "ai";

const STORAGE_KEY = "imm-rail-prefs";
const EVENT = "imm-rail-prefs-changed";

// Ordine = ordine delle voci nella barra (usato anche dai toggle in Impostazioni)
export const RAIL_KEYS: RailKey[] = [
  "templates",
  "images",
  "text",
  "shapes",
  "styles",
  "frames",
  "stickers",
  "draw",
  "layers",
  "qr",
  "ai",
];

const DEFAULTS: Record<RailKey, boolean> = {
  templates: true,
  images: true,
  text: true,
  shapes: true,
  styles: true, // pannello Stili (19/7, idea VistaCreate)
  frames: false, // dentro Elementi
  stickers: false, // dentro Elementi
  draw: true,
  layers: true,
  qr: false, // dentro Elementi
  ai: true,
};

export function readRailPrefs(): Record<RailKey, boolean> {
  if (typeof window === "undefined") return { ...DEFAULTS };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...DEFAULTS, ...raw };
  } catch {
    return { ...DEFAULTS };
  }
}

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

  const setPref = (key: RailKey, visible: boolean) => {
    const next = { ...readRailPrefs(), [key]: visible };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
    window.dispatchEvent(new Event(EVENT));
  };

  return { prefs, setPref };
}
