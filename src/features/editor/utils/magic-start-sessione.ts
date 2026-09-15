// ─────────────────────────────────────────────────────────────────────────────
// IL PROMPT DI MAGIC START SOPRAVVIVE AL CAMBIO STRUMENTO (voce 148, collaudo
// 15/9 — difetto a).
//
// Perché spariva: il pannello AI è uno dei pannelli pigri dell'editor
// (editor-tool-panels.tsx) — cambiare strumento lo SMONTA, e lo useState del
// prompt muoveva con lui. Il deposito qui sotto è sessionStorage: il testo
// ritorna finché la schede vive, e SPARISCE chiudendola — è quello che
// chiede la lettera («in sessione basta»): niente server, niente database,
// niente altra decisione da chiedere.
//
// Il deposito è iniettabile perché le prove girano in Node, dove
// sessionStorage non esiste.
// ─────────────────────────────────────────────────────────────────────────────

export const CHIAVE_PROMPT_MAGIC_START = "immaginia.magic-start.prompt";

type Deposito = {
  getItem: (chiave: string) => string | null;
  setItem: (chiave: string, valore: string) => void;
};

const depositoDi = (): Deposito | null => {
  try {
    if (typeof window === "undefined") return null;
    return window.sessionStorage;
  } catch {
    return null;
  }
};

export const leggiPromptSessione = (deposito: Deposito | null = depositoDi()): string => {
  if (!deposito) return "";
  try {
    return deposito.getItem(CHIAVE_PROMPT_MAGIC_START) ?? "";
  } catch {
    return "";
  }
};

export const salvaPromptSessione = (
  testo: string,
  deposito: Deposito | null = depositoDi(),
): void => {
  if (!deposito) return;
  try {
    deposito.setItem(CHIAVE_PROMPT_MAGIC_START, testo);
  } catch {
    /* navigazione privata o deposito pieno: il prompt si perde, non si rompe */
  }
};
