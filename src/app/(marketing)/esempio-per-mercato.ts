// VOCE 25 (incarico 4, tranche 2) — il contenuto dell'EC-PROMO per mercato.
//
// La stessa forma della tranche 1 (foto-campagna-per-lingua): PURA, senza fs,
// con il ripiego che è la resa di oggi (l'italiano che c'è adesso). Se per un
// mercato non c'è contenuto dedicato, non cambia niente — e non si inventa
// mai una promozione falsa.
//
// ⚠️ I campi sono gli stessi che il _landing.html rende oggi: kick, big,
// cta, fine. Il `big` è HTML (ha un <br> e un <b>): i mercati che lo
// personalizzano lo riscrivono intero.

export interface EsempioPromo {
  kick: string;
  big: string;
  cta: string;
  fine: string;
}

/** La resa di oggi, per qualunque mercato senza contenuto dedicato. */
const RIPIEGO: EsempioPromo = {
  kick: "Solo online",
  big: "SALDI<br>FINO AL<br><b>-40%</b>",
  cta: "Acquista ora",
  fine: "Offerta valida fino al 30/06",
};

/** I mercati con contenuto dedicato. La chiave è il locale completo
 * (`it_it`, `en_us`, …), non il codice lingua corto: due mercati che parlano
 * la stessa lingua possono avere promozioni diverse. */
const PER_MERCATO: Record<string, EsempioPromo> = {
  en_us: {
    kick: "Online only",
    big: "SALE<br>UP TO<br><b>-40%</b>",
    cta: "Shop now",
    fine: "Offer valid until 30/06",
  },
};

/**
 * Il contenuto dell'esempio per il mercato richiesto. Il ripiego è la resa di
 * oggi: senza contenuto dedicato non cambia niente, al pixel.
 */
export const esempioPromoPerMercato = (locale: string): EsempioPromo =>
  PER_MERCATO[locale] ?? RIPIEGO;
