"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PERSONALIZZAZIONE BARRA LATERALE (18/7, richiesta Marco): l'utente sceglie
// in Impostazioni quali voci vedere nella barra. DI DEFAULT Adesivi, Cornici
// e QR sono NASCOSTI (vivono già dentro ELEMENTI: griglie native + card QR),
// così la barra resta pulita. Preferenze in localStorage, sincronizzate tra
// i componenti con un evento custom (niente context/prop-drilling).
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";

export type RailKey = "stickers" | "frames" | "qr";

const STORAGE_KEY = "imm-rail-prefs";
const EVENT = "imm-rail-prefs-changed";

// default: nascosti (dentro Elementi ci sono già)
const DEFAULTS: Record<RailKey, boolean> = {
  stickers: false,
  frames: false,
  qr: false,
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
