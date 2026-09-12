// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA DEL PIANO SU /account: QUALE TITOLO, QUALE DESCRIZIONE, QUALE
// PULSANTE (26/8).
//
// È la decisione che stava scritta in due ternari e una condizione dentro
// `page.tsx`: estratta qui perché sia PROVABILE — il difetto del 26/8 (chi ha
// Ultra leggeva «Piano Pro») è vissuto mesi proprio perché nessuna prova
// poteva agganciare un ternario in mezzo al JSX.
//
// ⚠️ IL PIANO ARRIVA DALLA STESSA FONTE DELLA BARRA — `useQuotaAi`, una
// richiesta sola per tutta la pagina (24/8). È il principio scritto sopra
// `proDallaBeta`: finché la scheda del piano e il contatore leggono UNA
// risposta, non possono tornare a contraddirsi. Qui non si apre una fonte
// nuova: si legge di più dalla stessa.
//
// Se la quota non arriva (`piano` assente), resta il testo di sempre: la
// pagina non deve mentire nel guasto, e nemmeno contraddirsi.
// ─────────────────────────────────────────────────────────────────────────────
import type { FontePiano } from "@/features/subscriptions/piani";
import type { TranslationKey } from "@/lib/i18n/chiavi";

import type { QuotaAi } from "./use-quota-ai";
import { enDashboard } from "@/lib/i18n/en-dashboard";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// Voce 32 (lettera 263): chi le mostra le registra — fuori dal pacchetto iniziale.
registraDizionarioExtra(enDashboard);

export interface SchedaPiano {
  titolo: TranslationKey;
  descrizione: TranslationKey;
  /**
   * Vero: «Gestisci fatturazione» (portale Stripe). Falso: il pulsante per
   * passare a Pro. Al Pro della beta niente portale: non ha un cliente Stripe,
   * il portale fallirebbe.
   */
  fatturazione: boolean;
}

export const schedaPiano = (
  isPro: boolean,
  beta: boolean,
  piano?: QuotaAi["piano"],
  fonte?: FontePiano,
): SchedaPiano => {
  // Con la beta aperta /api/subscriptions/current dice «attivo» a CHIUNQUE:
  // a separare il regalo dal pagamento è il piano PAGANTE delle quote, dove
  // la beta non entra mai (anche l'Ultra regalato dalla beta qui vale
  // «gratis», ed è ciò che lo tiene lontano dal portale Stripe che non ha).
  const proDallaBeta = isPro && beta && piano === "gratis";
  if (proDallaBeta) {
    return {
      titolo: "account.planProBeta",
      descrizione: "account.proBetaDesc",
      fatturazione: false,
    };
  }
  // ── VOCE 92, TRANCHE 2: LA PROMESSA BETA HA IL SUO TITOLO ──
  // A beta chiusa un betaStorico arriva qui con `isPro` (il server lo dice ora,
  // via /current) e piano pagante «pro», ma SENZA cliente Stripe: il ramo Pro
  // qui sotto gli aprirebbe il portale di fatturazione che per lui non esiste
  // — lo stesso guasto scritto sopra `fatturazione`. Il ramo sta prima di
  // quello Ultra perché la fonte decide CHI è, prima di QUANTO ha.
  if (isPro && fonte === "beta-storica") {
    return {
      titolo: "account.planProBetaStorica",
      descrizione: "account.proBetaStoricaDesc",
      fatturazione: false,
    };
  }
  // Il difetto del 26/8: questo ramo non esisteva, e chi ha Ultra cadeva nel
  // ramo Pro qui sotto — l'admin diceva «Ultra», la pagina «Piano Pro».
  if (isPro && piano === "ultra") {
    return {
      titolo: "account.planUltra",
      descrizione: "account.ultraDesc",
      fatturazione: true,
    };
  }
  if (isPro) {
    return {
      titolo: "account.planPro",
      descrizione: "account.proDesc",
      fatturazione: true,
    };
  }
  return {
    titolo: "account.planFree",
    descrizione: "account.freeDesc",
    fatturazione: false,
  };
};
