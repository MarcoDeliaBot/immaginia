// ─────────────────────────────────────────────────────────────────────────────
// LE STRINGHE DELLA SCHERMATA D'ORDINE, FUORI DAL PACCHETTO INIZIALE (8/8)
//
// ── PERCHE' UN GRUPPO ESTRATTO E NON `en.ts` ──
// `en.ts` e' l'unico dizionario che sta nel pacchetto iniziale: e' il fallback
// SINCRONO di `t()`, quindi non si puo' caricare pigramente come gli altri 31.
// Ogni chiave che vive li' dentro la pagano TUTTE le pagine, editor compreso —
// e le nove chiavi del paywall messe li' l'8/8 sono costate +564 byte a ognuna,
// lasciando 1.916 byte di margine sul tetto della dashboard.
//
// Queste stringhe le vede UNA superficie sola, `/acquista`, e solo chi sta
// comprando. Non c'e' nessuna ragione per cui l'editor debba scaricarle.
//
// ── PERCHE' TRADOTTE E NON IN ITALIANO FISSO ──
// Il criterio del progetto non e' «pubblica o privata»: e' che lingua parla il
// guscio intorno. `/prezzi` e `/termini` montano il telaio del sito e sono in
// italiano; questa schermata e' la coda del flusso che parte dal paywall, che
// e' gia' tradotto. Scriverla in italiano fisso vorrebbe dire far cambiare
// lingua a meta' pagamento a chi ha l'interfaccia in polacco.
//
// ⚠️ I TESTI QUI SOTTO NON SONO SLOGAN: due di loro sono formule di legge.
// `ordine.pulsante` e' la formula dell'art. 51 comma 2 del Codice del Consumo,
// e se il pulsante non dice che si paga **il consumatore non e' vincolato dal
// contratto**. `ordine.spunta.attivazione` deve contenere DUE cose — la
// richiesta di partire subito e il riconoscimento che a prestazione completata
// il recesso si perde. Tradurle a orecchio le rompe.
// ─────────────────────────────────────────────────────────────────────────────
export const enOrdine = {
  "ordine.titolo": "Confirm your order",
  "ordine.sottotitolo": "Check what you are buying. Nothing is charged until you confirm.",
  "ordine.cosa": "What you are buying",
  "ordine.totale": "What you pay",
  "ordine.totale.mensile": "{importo} € per month, VAT included",
  "ordine.totale.annuale": "{importo} € per year, VAT included",
  "ordine.durata": "Duration and renewal",
  "ordine.durata.mensile":
    "One month. It renews by itself every month at the same price, until you cancel.",
  "ordine.durata.annuale":
    "One year. It renews by itself every year at the same price, until you cancel.",
  "ordine.disdetta":
    "You can cancel whenever you like from your account settings, with one click and no reason needed. Cancelling takes effect at the end of the period you have paid for.",
  "ordine.nessunVincolo": "No minimum term: you are not tied in for any length of time.",
  "ordine.cambia": "Change plan or billing period",
  "ordine.termini": "Read the Terms of Service",
  "ordine.spunta.pagare":
    "I understand that this order carries an obligation to pay {importo} €.",
  "ordine.spunta.attivazione":
    "Start Immaginia immediately, before the 14 days to change my mind are over. I understand that once the service has been fully supplied I lose the right to withdraw, and that if I withdraw earlier I pay for the days I have used.",
  "ordine.spunta.mancante": "To place the order you have to tick the first box.",
  "ordine.pulsante": "Order with obligation to pay",
  "ordine.attesa": "Opening the payment page…",
  "ordine.errore": "We could not open the payment page. Nothing has been charged.",
  "ordine.nonAttivo":
    "Paid plans are not switched on yet: right now nothing can be bought. Everything is free during the open beta.",
  "ordine.senzaScelta": "Choose a plan on the pricing page first.",
} as const;
