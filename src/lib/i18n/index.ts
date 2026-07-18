"use client";

// ── Immaginia i18n — motore minimale, zero dipendenze ────────────────────
// Inglese nativo (en.ts è la fonte di verità), italiano completo.
// - t(key) globale per il codice NON-React (toast nei hook API, utils);
// - useI18n() per i componenti: re-render al cambio lingua e t() legato
//   allo snapshot corrente (sicuro per l'hydration: il primo render usa
//   sempre "en" come il server, poi React riallinea da solo);
// - preferenza persistita in localStorage; al primo accesso si adotta la
//   lingua del browser (it → it, altrimenti en).

import { useCallback, useSyncExternalStore } from "react";

import { en, type TranslationKey } from "./en";
import { it } from "./it";
import { es } from "./es";
import { fr } from "./fr";
import { de } from "./de";
import { pt } from "./pt";
import { nl } from "./nl";
import { pl } from "./pl";
import { ro } from "./ro";
import { el } from "./el";
import { sv } from "./sv";
import { cs } from "./cs";
import { sq } from "./sq";
import { fi } from "./fi";
import { ru } from "./ru";
import { be } from "./be";
import { uk } from "./uk";
import { hu } from "./hu";
import { bg } from "./bg";
import { ca } from "./ca";
import { eu } from "./eu";
import { da } from "./da";

// Lingue UI (18/7, richiesta Marco: copertura europea). 22 lingue.
export type Lang =
  | "en" | "it" | "es" | "fr" | "de" | "pt" | "nl" | "pl"
  | "ro" | "el" | "sv" | "cs" | "sq" | "fi" | "ru" | "be"
  | "uk" | "hu" | "bg" | "ca" | "eu" | "da";
export type { TranslationKey };

const STORAGE_KEY = "immaginia.lang";
const DICTS: Record<Lang, Record<TranslationKey, string>> = {
  en, it, es, fr, de, pt, nl, pl,
  ro, el, sv, cs, sq, fi, ru, be,
  uk, hu, bg, ca, eu, da,
};
const SUPPORTED: Lang[] = [
  "en", "it", "es", "fr", "de", "pt", "nl", "pl",
  "ro", "el", "sv", "cs", "sq", "fi", "ru", "be",
  "uk", "hu", "bg", "ca", "eu", "da",
];

// Elenco per lo switch (endonimo + bandiera). ca/eu non hanno una bandiera
// emoji ufficiale (lingue regionali) → globo, l'etichetta le identifica.
export const LANGUAGES: { code: Lang; label: string; flag: string }[] = [
  { code: "en", label: "English", flag: "🇬🇧" },
  { code: "it", label: "Italiano", flag: "🇮🇹" },
  { code: "es", label: "Español", flag: "🇪🇸" },
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "de", label: "Deutsch", flag: "🇩🇪" },
  { code: "pt", label: "Português", flag: "🇵🇹" },
  { code: "nl", label: "Nederlands", flag: "🇳🇱" },
  { code: "pl", label: "Polski", flag: "🇵🇱" },
  { code: "ro", label: "Română", flag: "🇷🇴" },
  { code: "el", label: "Ελληνικά", flag: "🇬🇷" },
  { code: "sv", label: "Svenska", flag: "🇸🇪" },
  { code: "cs", label: "Čeština", flag: "🇨🇿" },
  { code: "sq", label: "Shqip", flag: "🇦🇱" },
  { code: "fi", label: "Suomi", flag: "🇫🇮" },
  { code: "ru", label: "Русский", flag: "🇷🇺" },
  { code: "be", label: "Беларуская", flag: "🇧🇾" },
  { code: "uk", label: "Українська", flag: "🇺🇦" },
  { code: "hu", label: "Magyar", flag: "🇭🇺" },
  { code: "bg", label: "Български", flag: "🇧🇬" },
  { code: "ca", label: "Català", flag: "🌐" },
  { code: "eu", label: "Euskara", flag: "🌐" },
  { code: "da", label: "Dansk", flag: "🇩🇰" },
];

const detectInitial = (): Lang => {
  if (typeof window === "undefined") return "en"; // SSR: neutro
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && (SUPPORTED as string[]).includes(saved)) return saved as Lang;
  } catch {
    /* storage inaccessibile */
  }
  // autodetect: prima corrispondenza tra le lingue del browser e le nostre
  const prefs =
    typeof navigator !== "undefined"
      ? [navigator.language, ...(navigator.languages ?? [])]
      : [];
  for (const p of prefs) {
    const code = p?.toLowerCase().slice(0, 2);
    if (code && (SUPPORTED as string[]).includes(code)) return code as Lang;
  }
  return "en";
};

let currentLang: Lang = detectInitial();
const listeners = new Set<() => void>();

const translate = (
  lang: Lang,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string => {
  let out: string = DICTS[lang][key] ?? en[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      out = out.replaceAll(`{${k}}`, String(v));
    }
  }
  return out;
};

export const getLang = (): Lang => currentLang;

export const setLang = (lang: Lang) => {
  if (lang === currentLang) return;
  currentLang = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* storage pieno/bloccato: vale comunque per la sessione */
  }
  listeners.forEach((fn) => fn());
};

/** Per codice non-React (toast, utils): usa la lingua corrente. */
export const t = (
  key: TranslationKey,
  params?: Record<string, string | number>,
): string => translate(currentLang, key, params);

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Hook per i componenti: si aggiorna al cambio lingua. */
export const useI18n = () => {
  const lang = useSyncExternalStore(
    subscribe,
    () => currentLang,
    () => "en" as Lang, // snapshot SSR/hydration stabile
  );
  const tBound = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(lang, key, params),
    [lang],
  );
  return { lang, setLang, t: tBound };
};
