"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import { SCELTA_PREDEFINITA, type SceltaTema, type TemaRisolto } from "@/lib/tema/nucleo";
import { avviaMotoreTema } from "@/lib/tema/motore";

// ─────────────────────────────────────────────────────────────────────────────
// LA FASCETTA REACT SOPRA IL MOTORE DEL TEMA (voce 132)
//
// ── PERCHÉ NON C'È UN `createContext` ──
// Sembrerebbe l'ovvio, e sarebbe di troppo. Il tema non è uno stato di React:
// è uno stato del DOCUMENTO, e lo script d'avvio lo ha già scritto prima che
// React esistesse. Un contesto aggiungerebbe un secondo posto dove la verità
// può stare, e la domanda «chi dei due ha ragione durante l'idratazione?» è
// proprio la domanda che non deve esistere. `useSyncExternalStore` legge il
// motore, che legge il documento: una verità sola.
//
// ── ⚠️ L'ISTANTANEA È UNA STRINGA, E NON UN OGGETTO ──
// `useSyncExternalStore` confronta l'istantanea con `Object.is`. Tornando un
// oggetto nuovo a ogni chiamata React lo vedrebbe sempre diverso e rirenderebbe
// all'infinito («The result of getSnapshot should be cached»). Una stringa si
// confronta per valore, quindi il problema non esiste.
//
// ── ⚠️ L'ISTANTANEA DEL SERVER NON MENTE ──
// Sul server non c'è né `matchMedia` né `localStorage`, quindi si dichiara la
// scelta predefinita. Non è un ripiego pigro: il colore vero della pagina lo
// mettono il cookie (lato server, in `layout.tsx`) e lo script d'avvio, non
// questo valore — che serve solo a far combaciare il primo rendering.
// ─────────────────────────────────────────────────────────────────────────────

const SEPARATORE = "|";
const ISTANTANEA_SERVER = `${SCELTA_PREDEFINITA}${SEPARATORE}giorno`;

const sottoscrivi = (avviso: () => void) => {
  if (typeof window === "undefined") return () => {};
  return avviaMotoreTema(window).sottoscrivi(avviso);
};

const istantanea = () => {
  if (typeof window === "undefined") return ISTANTANEA_SERVER;
  const { scelta, tema } = avviaMotoreTema(window).stato();
  return `${scelta}${SEPARATORE}${tema}`;
};

const istantaneaDelServer = () => ISTANTANEA_SERVER;

export interface TemaCorrente {
  /** Che cosa ha chiesto la persona: Giorno, Notte o Sistema. */
  scelta: SceltaTema;
  /** Di che colore è la pagina adesso: solo giorno o notte. */
  tema: TemaRisolto;
  imposta: (scelta: SceltaTema) => void;
}

export const useTema = (): TemaCorrente => {
  const chiave = useSyncExternalStore(sottoscrivi, istantanea, istantaneaDelServer);
  const [scelta, tema] = chiave.split(SEPARATORE) as [SceltaTema, TemaRisolto];
  const imposta = useCallback((nuova: SceltaTema) => {
    if (typeof window === "undefined") return;
    avviaMotoreTema(window).imposta(nuova);
  }, []);
  return { scelta, tema, imposta };
};

/**
 * Accende il motore per tutta la vita del documento.
 *
 * ⚠️ Serve anche sulle pagine SENZA nessun comando del tema: è quello che
 * tiene viva la scelta «Sistema». Senza, il sito seguirebbe il sistema
 * operativo solo dove per caso c'è un interruttore montato.
 */
export const FornitoreTema = ({ children }: { children: React.ReactNode }) => {
  useEffect(() => {
    const motore = avviaMotoreTema(window);
    return () => motore.ferma();
  }, []);
  return <>{children}</>;
};
