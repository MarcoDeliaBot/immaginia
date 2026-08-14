// ─────────────────────────────────────────────────────────────────────────────
// IL PUNTEGGIO DI UN LAVORO NEL FEED — E LA RIGA CHE LO SPIEGA (voce 38).
//
// Stessa forma della reputazione (`lib/reputation.ts`), e per lo stesso motivo:
// ogni punto ha una riga che dice da dove viene. Un punteggio che non si puo'
// spiegare non si puo' nemmeno contestare — e un feed che non si puo'
// contestare e' esattamente la scatola nera che la voce 38 chiede di evitare.
//
// ── LE TRE COSE CHE QUI DENTRO IMPEDISCONO ALLA POPOLARITA' DI AUTOALIMENTARSI ──
// 1. **Tutto e' un tasso per impression, mai un totale.** Un lavoro visto dieci
//    volte e uno visto centomila non si confrontano sui numeri grezzi.
// 2. **Le aperture sono corrette per la posizione in cui il lavoro e' stato
//    mostrato.** Chi e' stato messo primo riceve clic anche per il posto che
//    occupava: quel vantaggio glielo si toglie. E' il pezzo che rompe il
//    circolo «sono in alto → mi cliccano → salgo».
// 3. **L'opportunita' scende con l'esposizione gia' ottenuta dall'autore.**
//
// ── CHE COSA NON ENTRA QUI ──
// Nessun attributo della persona, nessuna deduzione su di lei. Entrano solo
// fatti del contenuto e l'esposizione gia' ricevuta. I segnali arrivano gia'
// ripuliti da chi li ha letti dal database: questo modulo NON conosce le regole
// anti-abuso e non deve conoscerle (vedi `spiegaPunteggio`).
// ─────────────────────────────────────────────────────────────────────────────

import { improntaStabile } from "@/lib/social-ranking";

import type { PriorTasso, RegoleFeed } from "@/lib/feed/regole-feed";

export interface SegnaliFeed {
  id: string;
  autoreId: string;
  larghezza: number;
  altezza: number;
  /** Primo hashtag dichiarato dall'autore, se c'e'. Serve solo alla varieta' di tema. */
  tema: string | null;
  /** Volte in cui il lavoro e' comparso in galleria (finestra di misura). */
  impression: number;
  /** Aperture del dettaglio. */
  aperture: number;
  /** Posizione media in cui e' comparso; `null` se non registrata. */
  posizioneMedia: number | null;
  /** Persone diverse che l'hanno usato come modello. */
  remix: number;
  /** Persone diverse che hanno commentato. */
  commenti: number;
  /** Mi piace GIA' RIPULITI da chi ha letto il database. Qui arrivano solo numeri. */
  gradimenti: number;
  /** Giorni dalla pubblicazione. */
  giorni: number;
  /** Impression totali dell'autore nella finestra di misura. */
  impressionAutore: number;
  /** Cura della tela, 0..1, calcolata alla pubblicazione. 0 = non disponibile. */
  cura: number;
  /** `false` quando la cura non e' stata calcolata: 0 «non misurato» ≠ 0 «brutto». */
  curaDisponibile: boolean;
}

export interface VocePunteggio {
  chiave: string;
  etichetta: string;
  /** Il valore normalizzato 0..1 del segnale. */
  valore: number;
  /** I punti che quel segnale ha portato. */
  punti: number;
  /** Perche' quei punti, in una riga leggibile. */
  perche: string;
}

export interface PunteggioFeed {
  id: string;
  totale: number;
  voci: VocePunteggio[];
  /** Quanta prova del pubblico c'e' dietro il numero, 0..1. */
  evidenza: number;
  /** Sotto questa soglia il punteggio e' un'ipotesi, non un giudizio. */
  datiSufficienti: boolean;
  /** `true` se la correzione per posizione ha potuto agire. */
  posizioneNota: boolean;
  /** La parte di punteggio che NON dipende dal pubblico: serve alla quota di scoperta. */
  qualitaSenzaPubblico: number;
}

const finito = (valore: number): number =>
  Number.isFinite(valore) ? valore : 0;

const nonNegativo = (valore: number): number => Math.max(0, finito(valore));

const unita = (valore: number): number => Math.min(1, nonNegativo(valore));

/**
 * Il tasso stimato: cio' che si e' osservato, tirato verso l'assunzione di
 * partenza tanto piu' forte quanto meno prove ci sono. Senza nessuna prova
 * vale esattamente l'assunzione.
 *
 * `correzione` divide **solo la parte osservata** — ed e' un dettaglio che una
 * simulazione ha reso visibile: correggere anche l'assunzione voleva dire
 * regalare un premio di posizione a chi non era mai comparso da nessuna parte.
 */
const tassoStimato = (
  osservati: number,
  prove: number,
  prior: PriorTasso,
  correzione = 1,
): number => {
  const n = nonNegativo(prove);
  if (n <= 0) return prior.media;
  const osservato = nonNegativo(osservati) / n / (correzione || 1);
  return (n * osservato + prior.peso * prior.media) / (n + prior.peso);
};

/**
 * Da «quante volte il tasso di riferimento» a un contributo fra 0 e 1.
 *
 * ⚠️ **Non e' un taglio a 1, ed e' il motivo per cui esiste.** Con un taglio
 * netto tutto cio' che supera il riferimento vale identico: due lavori bravi
 * diventano indistinguibili, e — misurato da `feed-qualita-diversita.test.ts` —
 * la correzione per posizione smetteva di funzionare proprio sui contenuti
 * migliori, che sono quelli su cui la popolarita' si autoalimenta. Questa curva
 * si avvicina a 1 senza toccarlo mai: una differenza resta sempre una
 * differenza, e il tetto del peso resta comunque rispettato.
 */
export const saturazione = (volte: number): number =>
  1 - Math.exp(-nonNegativo(volte));

/**
 * L'attenzione che una posizione riceve **per il solo fatto di essere quella
 * posizione**. Il primo elemento di una fila viene guardato da quasi tutti; il
 * ventesimo da pochi. Dividere il tasso di apertura per questo numero e' cio'
 * che toglie a un lavoro il merito di essere stato messo in alto.
 *
 * `attesaMinima` mette un pavimento: senza, una sola apertura arrivata dalla
 * posizione 500 varrebbe come un trionfo.
 */
export const attesaDiPosizione = (
  posizione: number | null,
  regole: RegoleFeed,
): number => {
  if (posizione === null || !Number.isFinite(posizione) || posizione < 1) {
    return 1;
  }
  const attesa = 1 / (1 + regole.posizione.decadimento * Math.log(posizione));
  return Math.max(regole.posizione.attesaMinima, Math.min(1, attesa));
};

const arrotonda = (valore: number): number => Math.round(valore * 1e6) / 1e6;

/**
 * Il punteggio, voce per voce.
 *
 * ⚠️ **Le voci NON nominano l'anti-abuso.** `segnali.gradimenti` arriva gia'
 * pesato da chi ha letto il database (un mi piace a se stessi vale zero, uno da
 * un account nato da poche ore vale meno), ma qui quel meccanismo non e'
 * visibile e la spiegazione non lo racconta: una spiegazione che dicesse «hai
 * perso punti perche' tre mi piace sono stati scartati» sarebbe un manuale per
 * aggirare il controllo. Il pannello Admin mostra i totali aggregati altrove.
 */
export const calcolaPunteggio = (
  segnali: SegnaliFeed,
  regole: RegoleFeed,
  seme = "",
): PunteggioFeed => {
  const impression = nonNegativo(segnali.impression);
  const aperture = Math.min(nonNegativo(segnali.aperture), impression || Infinity);
  const evidenza = impression / (impression + regole.impressionDiProva);
  const voci: VocePunteggio[] = [];

  const aggiungi = (
    chiave: string,
    etichetta: string,
    valore: number,
    peso: number,
    perche: string,
  ) => {
    const v = unita(valore);
    voci.push({
      chiave,
      etichetta,
      valore: arrotonda(v),
      punti: arrotonda(v * peso),
      perche,
    });
    return v * peso;
  };

  // ── Riuso: qualcuno ci ha costruito sopra ──
  const tassoRiuso = tassoStimato(segnali.remix, impression, regole.prior.riuso);
  const riuso = aggiungi(
    "riuso",
    "Riuso",
    saturazione(tassoRiuso / regole.riferimenti.riuso),
    regole.pesi.riuso,
    `${nonNegativo(segnali.remix)} persone l'hanno usato come modello su ${impression} volte che e' comparso`,
  );

  // ── Apertura, corretta per la posizione in cui e' comparso ──
  const attesa = attesaDiPosizione(segnali.posizioneMedia, regole);
  const posizioneNota =
    segnali.posizioneMedia !== null &&
    Number.isFinite(segnali.posizioneMedia) &&
    (segnali.posizioneMedia as number) >= 1;
  const tassoApertura = tassoStimato(
    aperture,
    impression,
    regole.prior.apertura,
    attesa,
  );
  const apertura = aggiungi(
    "apertura",
    "Aperture",
    saturazione(tassoApertura / regole.riferimenti.apertura),
    regole.pesi.apertura,
    posizioneNota
      ? `${aperture} aperture su ${impression} viste, corrette per la posizione media ${Math.round(segnali.posizioneMedia as number)}`
      : `${aperture} aperture su ${impression} viste (posizione non registrata: nessuna correzione)`,
  );

  // ── Conversazione ──
  const tassoCommenti = tassoStimato(
    segnali.commenti,
    impression,
    regole.prior.conversazione,
  );
  const conversazione = aggiungi(
    "conversazione",
    "Conversazione",
    saturazione(tassoCommenti / regole.riferimenti.conversazione),
    regole.pesi.conversazione,
    `${nonNegativo(segnali.commenti)} persone diverse hanno commentato`,
  );

  // ── Cura della tela: conta di piu' quando il pubblico non si e' ancora espresso ──
  const pesoCura = regole.pesi.cura * (1 - regole.scontoCuraSuProva * evidenza);
  const cura = segnali.curaDisponibile
    ? aggiungi(
        "cura",
        "Cura della tela",
        segnali.cura,
        pesoCura,
        `composizione letta alla pubblicazione; pesa meno via via che il pubblico si esprime (${Math.round(evidenza * 100)}% di prova)`,
      )
    : aggiungi(
        "cura",
        "Cura della tela",
        0,
        pesoCura,
        "non calcolata per questo lavoro: vale zero, e zero qui vuol dire «non misurata»",
      );

  // ── Opportunita': quanta esposizione NON ha ancora avuto l'autore ──
  const impressionAutore = nonNegativo(segnali.impressionAutore);
  const opportunita = aggiungi(
    "opportunita",
    "Opportunita'",
    Math.max(
      regole.pavimentoOpportunita,
      1 /
        (1 +
          Math.log(1 + impressionAutore / regole.impressionAutoreDiRiferimento)),
    ),
    regole.pesi.opportunita,
    `l'autore ha gia' ricevuto ${impressionAutore} visualizzazioni nella finestra di misura`,
  );

  // ── Freschezza ──
  const giorni = nonNegativo(segnali.giorni);
  const freschezza = aggiungi(
    "freschezza",
    "Freschezza",
    Math.exp(-giorni / regole.tauFreschezzaGiorni),
    regole.pesi.freschezza,
    `pubblicato ${Math.round(giorni)} giorni fa`,
  );

  // ── Gradimento: l'unico termine di pura popolarita', ed e' il piu' leggero ──
  const tassoGradimento = tassoStimato(
    segnali.gradimenti,
    impression,
    regole.prior.gradimento,
  );
  const gradimento = aggiungi(
    "gradimento",
    "Gradimento",
    saturazione(tassoGradimento / regole.riferimenti.gradimento),
    regole.pesi.gradimento,
    `${Math.round(nonNegativo(segnali.gradimenti))} mi piace rapportati alle ${impression} volte che e' comparso`,
  );

  // ── Varieta': uno scarto stabile per persona, con tetto ──
  const varieta = aggiungi(
    "varieta",
    "Varieta'",
    seme ? (improntaStabile(`${seme}:${segnali.id}`) % 1000) / 1000 : 0,
    regole.pesi.varieta,
    seme
      ? "scarto stabile per visitatore: due persone non vedono la stessa identica fila"
      : "nessuno scarto: ordinamento neutro (replay o confronto offline)",
  );

  const totale =
    riuso + apertura + conversazione + cura + opportunita + freschezza +
    gradimento + varieta;

  return {
    id: segnali.id,
    totale: arrotonda(totale),
    voci,
    evidenza: arrotonda(evidenza),
    datiSufficienti: impression >= regole.impressionDiProva / 2,
    posizioneNota,
    // Cura + freschezza + opportunita': cio' che si puo' dire di un lavoro
    // PRIMA che qualcuno lo veda. E' il pavimento della quota di scoperta.
    qualitaSenzaPubblico: arrotonda(cura + freschezza + opportunita),
  };
};

/**
 * La spiegazione pronta per il pannello Admin: le stesse voci, ordinate per
 * peso, senza nessun riferimento all'anti-abuso.
 */
export const spiegaPunteggio = (punteggio: PunteggioFeed) => ({
  id: punteggio.id,
  totale: punteggio.totale,
  evidenza: punteggio.evidenza,
  datiSufficienti: punteggio.datiSufficienti,
  posizioneNota: punteggio.posizioneNota,
  voci: [...punteggio.voci].sort((a, b) => b.punti - a.punti),
});
