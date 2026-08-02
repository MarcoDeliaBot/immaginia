// ─────────────────────────────────────────────────────────────────────────────
// HERO: L'ANTEPRIMA RESPONSIVE (2/8, voce 14).
//
// ── ⚠️ IL CONFINE, dalla richiesta: L'ANTEPRIMA NON TOCCA IL PROGETTO ──
// È l'unica regola che conta qui dentro. Un'anteprima che per mostrare il
// telefono cambia la misura del foglio — anche solo un istante, anche
// rimettendola a posto — fa scattare il salvataggio automatico, entra nella
// cronologia e sporca il progetto di qualcuno per fargli vedere un'anteprima.
// Quindi questo modulo è **puro**: calcola rettangoli e percentuali. Il
// pannello disegna una fotografia già scattata, con CSS, e il foglio non lo
// sfiora nessuno.
//
// ── I NUMERI CHE SI MOSTRANO SONO QUELLI PERSI, NON QUELLI VISTI ──
// «Su un telefono resta il 42%» e «su un telefono perdi il 58%» sono la stessa
// informazione, ma la seconda è quella che fa guardare il disegno. Chi apre
// questa anteprima lo fa perché teme un taglio: gli si risponde sul taglio.
// ─────────────────────────────────────────────────────────────────────────────

import { ritaglioCentrato, type Riquadro } from "@/features/hero/zone-sicure";

import type { MisuraHero } from "@/features/hero/formati-hero";
import type { TranslationKey } from "@/lib/i18n";

export interface SchermoAnteprima {
  id: string;
  /** Chiave i18n del nome leggibile. */
  key: TranslationKey;
  /** Il rapporto che il contenitore impone all'immagine. */
  rapporto: number;
}

/**
 * Gli schermi su cui si guarda. Non sono tutti i dispositivi del mondo: sono
 * **i quattro casi che cambiano il verdetto**, dal più largo al più stretto.
 * Aggiungerne dodici renderebbe l'anteprima uno scorrimento in cui non si
 * guarda più niente — e i ritagli intermedi stanno fra due che ci sono già.
 */
export const SCHERMI_ANTEPRIMA: SchermoAnteprima[] = [
  { id: "desktop", key: "hero.schermoDesktop", rapporto: 21 / 9 },
  { id: "laptop", key: "hero.schermoLaptop", rapporto: 16 / 9 },
  { id: "tablet", key: "hero.schermoTablet", rapporto: 4 / 3 },
  { id: "telefono", key: "hero.schermoTelefono", rapporto: 4 / 5 },
];

export interface RitaglioSchermo {
  schermo: SchermoAnteprima;
  visibile: Riquadro;
  /** Quanta area del disegno sparisce, in percentuale intera (0–99). */
  persaPercento: number;
}

/**
 * Quanto si perde su ogni schermo.
 *
 * La percentuale è sull'**area**, non su un lato: un ritaglio che toglie un
 * quarto della larghezza e niente dell'altezza toglie un quarto dell'immagine,
 * e dirlo come «25%» è più onesto che dire «−25% di larghezza», che chi legge
 * traduce comunque in area.
 *
 * Si arrotonda per difetto: dichiarare 60 quando sono 59,6 vorrebbe dire
 * annunciare un taglio più grande del vero, e la prima volta che qualcuno
 * misura si perde la fiducia in tutti gli altri numeri della pagina.
 */
export const ritagliPerSchermo = (misura: MisuraHero): RitaglioSchermo[] => {
  const areaPiena = misura.w * misura.h;
  return SCHERMI_ANTEPRIMA.map((schermo) => {
    const visibile = ritaglioCentrato(misura, schermo.rapporto);
    const area = visibile.width * visibile.height;
    return {
      schermo,
      visibile,
      persaPercento:
        areaPiena > 0 ? Math.floor(((areaPiena - area) / areaPiena) * 100) : 0,
    };
  });
};

/**
 * Lo schermo che taglia di più. Serve al riassunto in una riga: chi apre il
 * pannello vuole sapere subito **il caso peggiore**, non leggere quattro numeri
 * e fare il massimo a mente.
 *
 * A parità vince il primo dell'elenco, che è il più largo: un pareggio fra due
 * ritagli identici non ha un vincitore da scegliere, e prenderne uno a caso
 * farebbe cambiare la risposta fra due corse identiche.
 */
export const ritaglioPeggiore = (misura: MisuraHero): RitaglioSchermo =>
  ritagliPerSchermo(misura).reduce((peggio, corrente) =>
    corrente.persaPercento > peggio.persaPercento ? corrente : peggio,
  );

/**
 * Il rettangolo visibile espresso in percentuali, pronto per il CSS.
 *
 * Il pannello mostra la **fotografia intera** dentro un riquadro con il
 * rapporto dello schermo e `object-fit: cover`: il browser fa esattamente il
 * ritaglio centrato che calcoliamo qui, quindi l'anteprima e il numero non
 * possono divergere. Disegnare il ritaglio a mano sarebbe una seconda
 * implementazione della stessa cosa.
 */
export const stileRiquadro = (rapporto: number): { aspectRatio: string } => ({
  aspectRatio: String(rapporto),
});
