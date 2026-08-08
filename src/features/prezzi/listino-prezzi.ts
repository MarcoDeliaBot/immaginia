import {
  type FasePro,
  type Periodicita,
  type Piano,
  NOMI_VARIABILI_PREZZO,
  VARIABILI_PREZZO,
  prezzoCentesimi,
} from "@/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// LE REGOLE DEGLI IDENTIFICATIVI DI PREZZO, SENZA `process.env` (8/8, blocco 4)
//
// ── PERCHÉ QUESTO FILE ESISTE ──
// Le stesse quattro funzioni vivevano in `listino-server.ts`, che comincia con
// `import "server-only"`. Quella riga è giusta e resta dov'è — impedisce che un
// identificativo di prezzo finisca nel JavaScript che chiunque può leggere — ma
// ha un effetto collaterale che si è visto solo provando a scrivere una prova:
// **`server-only` non si risolve fuori da Next**, quindi nessun test poteva
// importare quel modulo. Misurato: `Cannot find module 'server-only'`.
//
// Il risultato era che le funzioni che decidono **quanto paga un cliente**
// avevano zero prove, e l'unica rete era un controllo che confronta il testo
// del sorgente. Per una cosa che tocca i soldi non basta.
//
// ── LA FORMA ──
// Qui dentro non si legge `process.env`: l'ambiente **arriva come argomento**.
// È l'unica differenza, ed è quella che rende le regole provabili iniettando
// una tabella finta — la stessa idea per cui `risolviPiano` prende `adesso`
// invece di chiamare l'orologio.
//
// ── ⚠️ E `listino-server.ts` NON C'È PIÙ ──
// Per un giorno è esistito come guscio: teneva `server-only` e passava
// `process.env`. Non ha funzionato, e la ragione è misurata: **qualunque** file
// del server che lo importasse trascinava `server-only` dentro il grafo dei
// test, e due suite esistenti sono cadute con «Cannot find module». Non era una
// suite mal scritta: `oauth-endpoint.test.ts` monta l'API vera, ed è giusto che
// lo faccia. Tenerlo avrebbe voluto dire scegliere fra la protezione e le
// prove — e con zero chiamanti rimasti sarebbe stato per giunta codice morto,
// il difetto che questo progetto ha già pagato con `PIANI_A_PAGAMENTO_ATTIVI`.
//
// La protezione non è sparita: è diventata **strutturale invece che
// dichiarata**. Il marchio serviva contro un modulo che legge `process.env` con
// chiavi **scritte nel codice**, perché quelle un impacchettatore le sostituisce
// e finiscono nel JavaScript che chiunque può leggere. Qui la chiave è
// **calcolata a runtime** (`env[nome]`): non c'è niente da sostituire, e in un
// pacchetto del browser `process.env` è vuoto, quindi la risposta è `null`.
// A guardia del resto c'è un cancello in `check-roadmap-consistency.mjs`: nessun
// componente del browser importa questo file.
// ─────────────────────────────────────────────────────────────────────────────

/** Come si legge l'ambiente: una tabella di stringhe, vera o finta che sia. */
export type Ambiente = Record<string, string | undefined>;

/** Un prezzo pronto per Stripe: l'identificativo e quanto vale, per il controllo. */
export interface PrezzoRisolto {
  priceId: string;
  centesimi: number;
  /** Da quale variabile è arrivato. Serve ai messaggi d'errore, non al client. */
  variabile: string;
}

const leggi = (env: Ambiente, nome: string): string | undefined => {
  const v = env[nome]?.trim();
  return v ? v : undefined;
};

/** Quali degli otto identificativi sono configurati. Torna i NOMI, mai i valori. */
export const prezziConfiguratiIn = (env: Ambiente): { pronti: string[]; mancanti: string[] } => {
  const pronti: string[] = [];
  const mancanti: string[] = [];
  for (const nome of NOMI_VARIABILI_PREZZO) {
    (leggi(env, nome) ? pronti : mancanti).push(nome);
  }
  return { pronti, mancanti };
};

/**
 * Due variabili con lo **stesso** identificativo dentro.
 *
 * ⚠️ Non è un caso di scuola: gli otto valori li incolla una persona, a mano,
 * dentro il pannello di Vercel, otto righe che si somigliano tutte. Sbagliarne
 * una copia-incolla è la cosa più probabile di tutta la procedura — e sarebbe
 * **muta**: il checkout aprirebbe una sessione perfettamente valida che addebita
 * la cifra di un'altra fascia. Nessun errore, nessun log, solo un cliente che
 * paga 8,90 dove aveva letto 5,90.
 *
 * Torna i gruppi di nomi che condividono lo stesso valore. Vuoto = tutto a
 * posto. Non guarda i valori: li usa come chiave e restituisce solo i **nomi**,
 * perché un identificativo in un log è un identificativo in mano a chi legge.
 */
export const prezziDuplicatiIn = (env: Ambiente): string[][] => {
  const perValore = new Map<string, string[]>();
  for (const nome of NOMI_VARIABILI_PREZZO) {
    const v = leggi(env, nome);
    if (!v) continue;
    perValore.set(v, [...(perValore.get(v) ?? []), nome]);
  }
  return [...perValore.values()].filter((nomi) => nomi.length > 1);
};

/**
 * Da una scelta semantica all'identificativo Stripe.
 *
 * Torna `null` quando quel prezzo non è configurato — e chi chiama deve
 * **rifiutare**, non ripiegare su un altro: un ripiego qui vuol dire far pagare
 * a qualcuno una cifra diversa da quella che ha letto.
 */
export const risolviPrezzoIn = (
  env: Ambiente,
  piano: Piano,
  periodicita: Periodicita,
  fase: FasePro = "primoAnno",
): PrezzoRisolto | null => {
  if (piano === "gratis") return null;
  const variabile =
    piano === "ultra"
      ? VARIABILI_PREZZO.ultra[periodicita]
      : VARIABILI_PREZZO.pro[fase][periodicita];
  const priceId = leggi(env, variabile);
  if (!priceId) return null;
  return { priceId, centesimi: prezzoCentesimi(piano, periodicita, fase), variabile };
};

/** Vero se questo identificativo è **uno dei nostri**. La porta stretta. */
export const eUnNostroPrezzoIn = (env: Ambiente, priceId: string): boolean => {
  if (!priceId) return false;
  return NOMI_VARIABILI_PREZZO.some((nome) => leggi(env, nome) === priceId);
};

/** Da un `price.id` che arriva da Stripe, che piano, periodicità e fase sono. */
export const fasciaDaPriceIdIn = (
  env: Ambiente,
  priceId: string,
): { piano: Piano; periodicita: Periodicita; fase: FasePro } | null => {
  if (!priceId) return null;
  for (const periodicita of ["mensile", "annuale"] as const) {
    if (leggi(env, VARIABILI_PREZZO.ultra[periodicita]) === priceId) {
      return { piano: "ultra", periodicita, fase: "rinnovo" };
    }
    for (const fase of ["primi500", "primoAnno", "rinnovo"] as const) {
      if (leggi(env, VARIABILI_PREZZO.pro[fase][periodicita]) === priceId) {
        return { piano: "pro", periodicita, fase };
      }
    }
  }
  return null;
};

/**
 * Che piano dà questo identificativo, con la rete per le righe vecchie.
 *
 * ⚠️ Fino all'8/8 il webhook scriveva nella colonna `priceId` il **prodotto**
 * (`prod_…`) invece del prezzo. La colonna è stata corretta, ma le righe già in
 * produzione contengono ancora il prodotto: cancellare l'abbonamento di chi
 * paga per far tornare i conti a una funzione nuova sarebbe il baratto
 * sbagliato. Quindi prima il riconoscimento vero, poi il ripiego di prima.
 *
 * Il ripiego è **volutamente generoso** e va tolto quando le righe vecchie
 * saranno migrate: finché c'è, un prezzo creato per sbaglio nella dashboard di
 * Stripe risulta «pro». `eUnNostroPrezzoIn` resta la porta stretta per chi
 * vuole rifiutare invece di indovinare.
 */
export const pianoDaPrezzoIn = (env: Ambiente, priceId: string | null | undefined): Piano | null => {
  if (!priceId) return null;
  const fascia = fasciaDaPriceIdIn(env, priceId);
  if (fascia) return fascia.piano;
  if (leggi(env, "STRIPE_PRICE_ID_ULTRA") === priceId) return "ultra";
  return "pro";
};
