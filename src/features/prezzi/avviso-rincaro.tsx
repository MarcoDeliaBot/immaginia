"use client";

// ─────────────────────────────────────────────────────────────────────────────
// L'AVVISO DEL RINCARO SI VEDA — VOCE 102, lettera 483.
//
// La matematica esisteva dal 17/8 (`preavviso.ts`, provata) e la risposta di
// `/subscriptions/current` porta il preavviso dal 17/8 (lettera 222): ma
// nessuna superficie lo mostrava — il criterio 102 era rosso perché il
// «checkout, /account, email» era solo promessa. Qui c'è la superficie:
// un avviso che dice LA DATA e IL PREZZO NUOVO, e quando non c'è preavviso
// non mostra niente (oggi, con le vendite chiuse, è lo stato normale).
//
// Il prezzo nuovo NON si scrive a mano: arriva da `preavviso.prossimo`, che
// `preavviso.ts` legge dalla stessa tavola del listino (voce 100). Il formato
// euro è `euroDaCentesimi`, la stessa funzione di /prezzi.
// ─────────────────────────────────────────────────────────────────────────────
import * as React from "react";

import type { PreavvisoAumento } from "@/features/prezzi/preavviso";
import { euroDaCentesimi } from "@/features/prezzi/listino";
import { useI18n } from "@/lib/i18n";
import { useGetSubscription } from "@/features/subscriptions/api/use-get-subscription";

/** Il preavviso come arriva dal JSON: la `quando` è una data e viaggia
 *  stringa. I campi contati restano numeri. */
export type PreavvisoRicostruito = Omit<PreavvisoAumento, "quando"> & {
  quando: string | Date;
};

/** Le parole dell'avviso, già tradotte da chi le conosce (il dizionario
 *  dell'account). La parte che disegna le riceve pronte: è solo props, e la
 *  prova la renderizza in Node (renderToStaticMarkup, come la 181). */
export interface EtichetteAvviso {
  titolo: string;
  /** La frase con i segnaposto {data}, {vecchio}, {nuovo}. */
  riga: string;
}

/**
 * L'avviso, puro: con un preavviso mostra data e prezzo nuovo; senza,
 * non mostra NIENTE — nessun segnaposto, nessuna riga vuota.
 */
export const AvvisoRincaro = ({
  preavviso,
  etichette,
  lingua,
}: {
  preavviso: PreavvisoRicostruito | null;
  etichette: EtichetteAvviso;
  lingua: string;
}): JSX.Element | null => {
  if (!preavviso) return null;
  const dataTesto = new Intl.DateTimeFormat(lingua, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(preavviso.quando));
  const riga = etichette.riga
    .replace("{data}", dataTesto)
    .replace("{vecchio}", euroDaCentesimi(preavviso.attuale))
    .replace("{nuovo}", euroDaCentesimi(preavviso.prossimo));
  return (
    <p
      data-testid="avviso-rincaro"
      role="note"
      className="rounded-xl border border-amber-400/50 bg-amber-50 px-3 py-2 text-[13px] leading-snug text-amber-950 dark:border-amber-400/30 dark:bg-amber-950/40 dark:text-amber-100"
    >
      <strong className="font-semibold">{etichette.titolo}. </strong>
      {riga}
    </p>
  );
};

/**
 * Il guscio dal vivo: il preavviso arriva dalla risposta di
 * `/subscriptions/current` (già c'è, nessuna richiesta nuova — react-query
 * deduplica con la stessa chiave che usa /account) e le parole dal
 * dizionario dell'account, nella lingua dell'utente.
 */
export const AvvisoRincaroDalVivo = () => {
  const { t, lang } = useI18n();
  const { data } = useGetSubscription();
  // La risposta ha due forme (la variante beta aperta non porta il campo):
  // il restringimento con `in` evita sia l'undefined sia un `as any`.
  const preavviso =
    data && "preavviso" in data
      ? (data.preavviso as PreavvisoRicostruito | null)
      : null;
  return (
    <AvvisoRincaro
      preavviso={preavviso}
      etichette={{
        titolo: t("account.preavviso.titolo"),
        riga: t("account.preavviso.riga"),
      }}
      lingua={lang}
    />
  );
};
