import type Stripe from "stripe";

import type { Lang } from "@/lib/i18n/lingue";

/**
 * ⚠️ Il tipo lo dà STRIPE, non noi.
 *
 * Con `string` questo file compilava e il rifiuto sarebbe arrivato in
 * produzione, dalla loro API, sotto forma di pagamento che non si apre. Col
 * tipo loro, un codice inventato è un errore di compilazione: il giorno in cui
 * qualcuno aggiunge una lingua e tira a indovinare il locale, se ne accorge qui.
 */
type LocaleStripe = Stripe.Checkout.SessionCreateParams.Locale;

// ─────────────────────────────────────────────────────────────────────────────
// LA LINGUA DELLA CASSA (9/8)
//
// ── PERCHE' NON BASTA PASSARE IL NOSTRO CODICE ──
// Perche' Stripe accetta il suo elenco, non il nostro, e una sessione creata
// con un locale che non conosce viene **rifiutata**: cioe' un pagamento che non
// si apre, che e' la stessa classe di guasto gia' pagata con `discounts` e
// `allow_promotion_codes` insieme. Per questo qui c'e' una LISTA DI PERMESSI e
// non una conversione: quello che non e' scritto non si passa.
//
// ── COSA SUCCEDE ALLE SETTE CHE MANCANO ──
// Albanese, bielorusso, ucraino, catalano, basco, irlandese e islandese non
// sono nell'elenco di Stripe. Per loro non si passa niente, e Stripe sceglie da
// se' guardando il browser: puo' indovinare meglio di noi, e comunque non
// rompe niente. ⚠️ Non si «avvicina» a una lingua simile — mandare un
// bielorusso su una cassa in russo e' una scelta che non tocca a noi fare.
//
// ── PERCHE' CONTA ──
// Senza, il cliente passa da una schermata d'ordine nella sua lingua a una
// cassa in inglese e torna a una conferma nella sua lingua: l'unico momento in
// inglese sarebbe quello in cui tira fuori la carta. E' il peggiore.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * I codici che Stripe Checkout riconosce, fra i nostri.
 *
 * ⚠️ `no` → `nb`: Stripe elenca il **bokmål**, non il norvegese generico.
 * Passargli `no` sarebbe un rifiuto.
 */
const PERMESSI: Partial<Record<Lang, LocaleStripe>> = {
  bg: "bg",
  cs: "cs",
  da: "da",
  de: "de",
  el: "el",
  en: "en",
  es: "es",
  et: "et",
  fi: "fi",
  fr: "fr",
  hr: "hr",
  hu: "hu",
  it: "it",
  lt: "lt",
  lv: "lv",
  mt: "mt",
  nl: "nl",
  no: "nb",
  pl: "pl",
  pt: "pt",
  ro: "ro",
  ru: "ru",
  sk: "sk",
  sl: "sl",
  sv: "sv",
  // 12/8: Stripe conosce giapponese, coreano e cinese; l'arabo NO.
  ja: "ja",
  ko: "ko",
  zh: "zh",
};

/** Le sette lingue per cui Stripe decide da sé. Esplicite, per le prove. */
export const SENZA_LOCALE_STRIPE: readonly Lang[] = [
  "sq",
  "be",
  "uk",
  "ca",
  "eu",
  "ga",
  "is",
 "ar",];

/** Il locale da passare a Stripe, o `null` se lasciar decidere a lui. */
export const localeStripe = (lingua: Lang): LocaleStripe | null =>
  PERMESSI[lingua] ?? null;
