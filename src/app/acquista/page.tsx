import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { euroDaCentesimi } from "@/features/prezzi/listino";
import { modalitaVendite } from "@/lib/server/modalita-vendite";
import { venditaConsentitaA } from "@/lib/server/vendite-guardia";
import { risolviPrezzoIn } from "@/features/prezzi/listino-prezzi";
import { postiPromo } from "@/lib/server/promo";
import { AcquistaClient } from "./acquista-client";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCHERMATA CHE STA FRA IL CLIC E STRIPE (8/8)
//
// ── PERCHÉ ESISTE ──
// L'art. 51 comma 2 del Codice del Consumo pretende che, **direttamente prima**
// del pulsante che conclude l'acquisto, il cliente veda quattro cose in modo
// chiaro ed evidente — caratteristiche, prezzo totale IVA inclusa per periodo di
// fatturazione, durata con le condizioni per disdire, e l'eventuale durata
// minima — e riconosca espressamente che l'ordine comporta l'obbligo di pagare.
// Se manca, **il consumatore non è vincolato dal contratto**: è la sanzione più
// dura del Codice, e non si ripara dopo.
//
// L'art. 51 comma 8 aggiunge la seconda spunta, separata e mai prespuntata, per
// far partire il servizio dentro i 14 giorni di recesso.
//
// ⚠️ Nessuna delle due può stare sulla pagina di Stripe: lì il testo che si può
// aggiungere è decorativo, non registra un consenso e non torna indietro.
//
// ── I NUMERI LI CALCOLA IL SERVER, QUI ──
// Il prezzo mostrato e il prezzo addebitato devono essere lo **stesso** numero,
// e l'unico modo di garantirlo è che vengano dalla stessa funzione: quella che
// il checkout userà fra un istante. Il browser non riceve un prezzo da mandare
// indietro — riceve un numero da leggere, e manda solo la scelta.
//
// ⚠️ E la fascia («primi 500») la conta il server anche qui, non il client: è la
// stessa regola del checkout, e vale a maggior ragione su una schermata che
// mostra la cifra su cui la persona sta per impegnarsi.
// ─────────────────────────────────────────────────────────────────────────────

const PIANI = ["pro", "ultra"] as const;
const PERIODI = ["mensile", "annuale"] as const;

const leggi = <T extends string>(
  valore: string | string[] | undefined,
  ammessi: readonly T[],
): T | null => {
  const v = Array.isArray(valore) ? valore[0] : valore;
  return ammessi.includes(v as T) ? (v as T) : null;
};

export default async function AcquistaPage({
  searchParams,
}: {
  searchParams: Promise<{ piano?: string | string[]; periodicita?: string | string[] }>;
}) {
  const sp = await searchParams;
  const piano = leggi(sp.piano, PIANI);
  const periodicita = leggi(sp.periodicita, PERIODI);

  // ⚠️ Una scelta mancante o scritta a mano nella barra dell'indirizzo non
  // produce una pagina rotta né un ordine a caso: produce un rimando ai prezzi.
  if (!piano || !periodicita) {
    return <AcquistaClient stato="senza-scelta" />;
  }

  const promo = piano === "pro" ? await postiPromo() : null;
  const fase = promo?.attiva ? "primi500" : "primoAnno";
  const prezzo = risolviPrezzoIn(process.env, piano, periodicita, fase);

  // ── ⚠️ «NON SI PUÒ COMPRARE» SI DICE PRIMA DI CHIEDERE CHI SEI ───────────
  // Questo controllo sta **prima** dell'accesso di proposito, per due ragioni.
  // La prima è per chi legge: mandare qualcuno a registrarsi per poi dirgli che
  // non può comprare niente è una porta girevole. La seconda è che questa è
  // l'unica schermata dove le stringhe di questo gruppo si vedono, e la prova
  // che controlla le traduzioni la apre **senza account**: dietro l'accesso
  // sarebbe verde su una pagina che non ha mai guardato.
  //
  // ⚠️ In modalità `collaudo` un anonimo cade qui, ed è giusto: chi non ha un
  // nome non può essere l'amministratore. Chi ce l'ha passa oltre e viene
  // giudicato sotto, sul **ruolo letto dal database**.
  const modo = modalitaVendite();
  if (modo === "spente" || !prezzo) {
    return <AcquistaClient stato="non-attivo" />;
  }

  // Da qui in poi si ordina davvero, e ordinare vuole un nome: si accompagna
  // all'accesso e si torna qui, invece di mostrare un modulo che si
  // rifiuterebbe da solo al primo clic.
  const sessione = await auth();
  if (!sessione?.user) {
    if (modo !== "aperte") {
      // In collaudo non si manda nessuno ad accedere: la cassa non è per lui,
      // e spedirlo alla registrazione sarebbe promettergli un acquisto.
      return <AcquistaClient stato="non-attivo" />;
    }
    const q = new URLSearchParams({ piano, periodicita }).toString();
    redirect(`/sign-in?callbackUrl=${encodeURIComponent(`/acquista?${q}`)}`);
  }

  // ── ⚠️ LA STESSA REGOLA DELLA CASSA, NON UNA SOMIGLIANTE ─────────────────
  // `venditaConsentitaA` è la funzione che decide anche in
  // `POST /api/subscriptions/checkout`. Scritta due volte, prima o poi le due
  // dicono cose diverse — e la volta che diverge è quella in cui la pagina
  // mostra il modulo e la cassa lo rifiuta, o peggio il contrario.
  const permesso = await venditaConsentitaA(sessione.user.id, piano, modo);
  if (!permesso.ok) {
    return <AcquistaClient stato="non-attivo" />;
  }

  return (
    <AcquistaClient
      stato="pronto"
      piano={piano}
      periodicita={periodicita}
      importo={euroDaCentesimi(prezzo.centesimi)}
    />
  );
}
