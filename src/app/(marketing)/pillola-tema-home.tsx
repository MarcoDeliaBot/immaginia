"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import { SelettoreTema, type EtichetteTema } from "@/components/tema/selettore-tema";
import { useTema } from "@/components/tema/fornitore-tema";
import type { SceltaTema } from "@/lib/tema/nucleo";

// ─────────────────────────────────────────────────────────────────────────────
// L'ISOLA DELLA PILLOLA DEL TEMA SULLA HOME (voce 132-C, lettera 376/379).
//
// La home è UNA stringa di HTML server-render (`localized-landing.tsx` la
// restituisce con `dangerouslySetInnerHTML`): dentro quella stringa React non
// può mettere figli. Il posto esiste però: il template porta il segnaposto
// `[data-pillola-tema="posto"]` nel topnav, e questa isola, montata come
// FRATELLA del div, ci porta dentro il comando con un portale — la strada che
// la MISURA-376 (§2) indicava come punto d'aggancio unico.
//
// ── L'ANTI-LAMPO NON È QUI ──
// Il colore della pagina lo scrivono il cookie (lato server, su `<html>`) e lo
// script d'avvio, PRIMA del primo disegno. Lo stato evidenziato della pillola
// non lo dipinge React: lo dipinge il foglio della landing leggendo
// `:root[data-scelta-tema="…"]` — un attributo che a quel punto esiste già.
// Il comando nasce sul colore giusto anche prima dell'idratazione; `aria-
// checked` e il `tabIndex` si assestano dopo, e nessuno li «vede».
//
// ── SU TELEFONO SOLO ICONE (§4.2 della lettera) ──
// Sotto 640px la voce «Automatico» lascia il posto all'icona (mezzo sole e
// mezza luna): la traduzione più lunga («Автоматически») non ci sta nella
// barra a 390px accanto al brand e al CTA. Le parole non si perdono: restano
// `aria-label` e `title`. Misurato in passeggiata, non a occhio.
// ─────────────────────────────────────────────────────────────────────────────

/** L'ordine del riferimento di Marco: Auto · ☀︎ · ☾. */
const ORDINE_PILLOLA: readonly SceltaTema[] = ["sistema", "giorno", "notte"];

export const PillolaTemaHome = ({ etichette }: { etichette: EtichetteTema }) => {
  const { scelta, imposta } = useTema();
  const [posto, setPosto] = useState<HTMLElement | null>(null);
  const [stretto, setStretto] = useState(false);

  useEffect(() => {
    setPosto(document.querySelector<HTMLElement>('[data-pillola-tema="posto"]'));
    const domanda = window.matchMedia("(max-width: 640px)");
    const ascolta = () => setStretto(domanda.matches);
    ascolta();
    domanda.addEventListener("change", ascolta);
    return () => domanda.removeEventListener("change", ascolta);
  }, []);

  if (!posto) return null;
  return createPortal(
    <SelettoreTema
      className="pillola-tema"
      valore={scelta}
      onCambia={imposta}
      etichette={etichette}
      pittura="css"
      ordine={ORDINE_PILLOLA}
      iconaSu={stretto ? ORDINE_PILLOLA : ["giorno", "notte"]}
    />,
    posto,
  );
};
