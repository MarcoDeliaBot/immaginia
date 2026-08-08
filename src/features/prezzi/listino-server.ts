import "server-only";

import {
  type FasePro,
  type Periodicita,
  type Piano,
  NOMI_VARIABILI_PREZZO,
  VARIABILI_PREZZO,
  prezzoCentesimi,
} from "@/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// GLI IDENTIFICATIVI DI PREZZO — SOLO LATO SERVER (8/8)
//
// Marco: «il client può inviare esclusivamente una scelta semantica validata:
// `plan`, `interval`, eventuale codice. Mai Price ID, prezzo, percentuale o
// durata arbitraria. Usa una allowlist server-side».
//
// ── PERCHÉ `server-only` IN CIMA ──
// Non è una decorazione: è un errore di compilazione se qualcuno importa
// questo file da un componente del browser. Senza, la protezione dipenderebbe
// dal fatto che nessuno sbagli — e in un pacchetto client `process.env` viene
// **sostituito a compilazione**, quindi un identificativo di prezzo finirebbe
// dentro il JavaScript che chiunque può leggere e modificare.
//
// ── COSA IMPEDISCE DAVVERO ──
// Il difetto che questa forma chiude è concreto: se il checkout accettasse un
// `priceId` dal browser, chiunque potrebbe aprire gli strumenti di sviluppo,
// sostituire l'identificativo dell'Ultra annuale con quello del Pro
// promozionale mensile e comprare 149 € di prodotto per 5,90. Qui il client
// dice **cosa vuole** (`pro`, `annuale`); quale prezzo corrisponda lo decide
// il server, e solo fra questi otto.
//
// ⚠️ E la fase del Pro NON arriva mai dal client. `primi500` la assegna il
// server dopo aver contato i posti davvero occupati; chiederla al browser
// vorrebbe dire regalare la tariffa di lancio a chiunque sappia scrivere una
// parola in una richiesta.
// ─────────────────────────────────────────────────────────────────────────────

/** Un prezzo pronto per Stripe: l'identificativo e quanto vale, per il controllo. */
export interface PrezzoRisolto {
  priceId: string;
  centesimi: number;
  /** Da quale variabile è arrivato. Serve ai messaggi d'errore, non al client. */
  variabile: string;
}

/**
 * Quali degli otto identificativi sono configurati.
 *
 * ⚠️ Torna i NOMI, mai i valori: questa funzione la chiamano anche la
 * diagnostica e il pannello, e un identificativo in un log è un identificativo
 * in mano a chi legge i log.
 */
export const prezziConfigurati = (): { pronti: string[]; mancanti: string[] } => {
  const pronti: string[] = [];
  const mancanti: string[] = [];
  for (const nome of NOMI_VARIABILI_PREZZO) {
    (process.env[nome]?.trim() ? pronti : mancanti).push(nome);
  }
  return { pronti, mancanti };
};

/**
 * Da una scelta semantica all'identificativo Stripe.
 *
 * Torna `null` quando quel prezzo non è configurato — e chi chiama deve
 * **rifiutare**, non ripiegare su un altro: un ripiego qui vuol dire far
 * pagare a qualcuno una cifra diversa da quella che ha letto.
 */
export const risolviPrezzo = (
  piano: Piano,
  periodicita: Periodicita,
  fase: FasePro = "primoAnno",
): PrezzoRisolto | null => {
  if (piano === "gratis") return null;
  const variabile =
    piano === "ultra"
      ? VARIABILI_PREZZO.ultra[periodicita]
      : VARIABILI_PREZZO.pro[fase][periodicita];
  const priceId = process.env[variabile]?.trim();
  if (!priceId) return null;
  return { priceId, centesimi: prezzoCentesimi(piano, periodicita, fase), variabile };
};

/**
 * Vero se questo identificativo è **uno dei nostri**.
 *
 * ⚠️ È la seconda rete, e serve dove la prima non arriva: un webhook di Stripe
 * porta un `price.id` che noi non abbiamo scelto, e prima di trasformarlo in
 * un abbonamento va riconosciuto. Senza, un prezzo creato per sbaglio nella
 * dashboard di Stripe — o un evento di un altro progetto sullo stesso account
 * — diventerebbe un piano attivo da noi.
 */
export const eUnNostroPrezzo = (priceId: string): boolean => {
  if (!priceId) return false;
  return NOMI_VARIABILI_PREZZO.some((nome) => process.env[nome]?.trim() === priceId);
};

/**
 * Da un `price.id` che arriva da Stripe, che piano e che fase sono.
 *
 * ⚠️ Serve al webhook, e la fase è la parte che conta: due clienti possono
 * pagare 5,90 per motivi diversi — uno è fra i primi 500, l'altro ha uno
 * sconto — e al rinnovo devono succedere due cose diverse. Il prezzo da solo
 * non lo dice; l'identificativo sì, perché le fasce hanno prezzi Stripe
 * distinti apposta.
 */
export const fasciaDaPriceId = (
  priceId: string,
): { piano: Piano; periodicita: Periodicita; fase: FasePro } | null => {
  if (!priceId) return null;
  for (const periodicita of ["mensile", "annuale"] as const) {
    if (process.env[VARIABILI_PREZZO.ultra[periodicita]]?.trim() === priceId) {
      return { piano: "ultra", periodicita, fase: "rinnovo" };
    }
    for (const fase of ["primi500", "primoAnno", "rinnovo"] as const) {
      if (process.env[VARIABILI_PREZZO.pro[fase][periodicita]]?.trim() === priceId) {
        return { piano: "pro", periodicita, fase };
      }
    }
  }
  return null;
};
