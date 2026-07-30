"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL PONTE FRA IL LINK E L'ACCOUNT (30/7 — punto 3).
//
// Due mestieri in un componente invisibile:
//   1. su `/sign-up?invito=…` **ricorda** il codice, perché in quel momento non
//      esiste ancora nessuno a cui attribuirlo;
//   2. appena c'è una sessione, lo **usa** e lo dimentica.
//
// ── PERCHÉ NON CHIEDE NIENTE A NESSUNO ──
// Chi arriva da un link di invito ha già fatto la sua scelta cliccando. Una
// finestra «vuoi usare il codice di Marco?» dopo l'iscrizione è un passo in
// più su una decisione già presa, ed è il passo dove la gente si ferma.
//
// ── SI PROVA UNA VOLTA SOLA ──
// Il codice si cancella **prima** di sapere com'è andata. Se il server
// rifiutasse — codice tuo, già usato, non sei nuovo — riprovarlo a ogni
// caricamento sarebbe una richiesta inutile per sempre, e il rifiuto non
// cambierebbe idea.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect } from "react";

import { eventoPixel } from "@/features/marketing/consenso";
import { EVENTI } from "@/features/marketing/pixel";
import {
  CHIAVE_INVITO,
  daRicordare,
  invitoDaQuery,
  invitoValido,
} from "./invito-ricordato";

/** Il segno che l'iscrizione e' gia' stata contata su questo browser. */
const SEGNO_ISCRITTO = "immaginia.iscritto.contato";

export const RicordaInvito = ({ loggato }: { loggato: boolean }) => {
  useEffect(() => {
    // Tutto dentro l'effetto: `window` non esiste sul server, e leggerlo
    // durante il disegno è il difetto #418 — pagato tre volte in un giorno.
    try {
      const dallaQuery = invitoDaQuery(window.location.search);
      if (dallaQuery) {
        localStorage.setItem(CHIAVE_INVITO, daRicordare(dallaQuery, Date.now()));
      }
      if (!loggato) return;

      // ── «SI E' ISCRITTO», UNA VOLTA SOLA ──
      // Questo componente sta in Dashboard, cioe' nel primo posto dove esiste
      // una sessione: mandarlo da `/sign-up` sarebbe sbagliato, li'
      // l'iscrizione non e' ancora avvenuta. Ma senza il segno qui sotto
      // partirebbe a OGNI apertura della Dashboard — cioe' cento conversioni
      // per una persona sola. Un numero gonfiato non e' un numero ottimista:
      // e' quello su cui Meta decide a chi mostrare gli annunci, e lo
      // manderebbe a cercare gente che si iscrive e non torna piu'.
      if (!localStorage.getItem(SEGNO_ISCRITTO)) {
        localStorage.setItem(SEGNO_ISCRITTO, "1");
        eventoPixel(EVENTI.iscritto);
      }

      const codice = invitoValido(localStorage.getItem(CHIAVE_INVITO), Date.now());
      if (!codice) return;
      // Si dimentica PRIMA di provare: un rifiuto non cambia idea, e riprovare
      // a ogni caricamento sarebbe una richiesta inutile per sempre.
      localStorage.removeItem(CHIAVE_INVITO);
      void fetch("/api/premi/usa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codice }),
      }).catch(() => {});
    } catch {}
  }, [loggato]);

  return null;
};
