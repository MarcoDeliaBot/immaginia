// ─────────────────────────────────────────────────────────────────────────────
// IL RAPPORTO CHIESTO E IL RAPPORTO RICEVUTO.
//
// Parte pura: date due misure, dice se il fornitore ha rispettato la
// proporzione richiesta. Nessun disco, nessuna rete, nessuna immagine.
//
// ── PERCHÉ LA TOLLERANZA È 5 % ──────────────────────────────────────────────
// Sta fra due limiti misurati, e non può uscirne:
//   · verso il basso, i lati dei preset sono multipli di 16 (FLUX li pretende),
//     quindi «Orizzontale 16:9» è 1216 × 688 = 1,7674 e non 1,7778. Lo scarto
//     che produciamo da soli arriva a 0,90 % («Ritratto 3:4»): con tolleranza
//     zero rifiuteremmo le nostre stesse misure;
//   · verso l'alto, due preset diversi distano al minimo 24,3 % (quadrato
//     chiesto, ritratto ricevuto). Una tolleranza più larga smetterebbe di
//     distinguerli, che è il difetto da cui nasce questo modulo.
// In pixel su 1216 × 688: accetta uno spostamento di 16 pixel su entrambi i
// lati (un quanto intero di quelli dichiarati da FLUX, 3,73 %) e rifiuta 32
// (7,6 %), dove il fornitore non sta più rispondendo alla richiesta.
//
// ⚠️ I due limiti non sono scritti a mano: `tests/proporzioni-immagine.test.ts`
// li ricalcola da `IMAGE_RATIOS` a ogni corsa. Un preset nuovo che li violi
// rende rossa la prova prima di arrivare in produzione.
// ─────────────────────────────────────────────────────────────────────────────

export interface Misura {
  readonly width: number;
  readonly height: number;
}

/** La tolleranza sul rapporto, **relativa** e non in pixel: vedi sopra. */
export const TOLLERANZA_RAPPORTO = 0.05;

/** Larghezza diviso altezza. Zero se una delle due non è un numero utile. */
export const rapportoDi = ({ width, height }: Misura): number =>
  Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
    ? width / height
    : 0;

/** Il rapporto come lo mostriamo: quattro decimali, senza code inventate. */
export const rapportoArrotondato = (misura: Misura): number =>
  Math.round(rapportoDi(misura) * 10_000) / 10_000;

export interface EsitoProporzione {
  /** Il fornitore ha rispettato la proporzione? */
  readonly ok: boolean;
  /** Scarto relativo fra rapporto ricevuto e rapporto chiesto (0,05 = 5 %). */
  readonly scarto: number;
  readonly tolleranza: number;
  readonly chiesto: number;
  readonly ricevuto: number;
}

/**
 * Confronta il rapporto ricevuto con quello chiesto.
 *
 * Lo scarto è relativo al rapporto, non ai pixel: due immagini di misure
 * diversissime possono essere entrambe 16:9, ed è la proporzione che la persona
 * ha scelto.
 *
 * ⚠️ Misure impossibili (zero, negative, non finite) tornano `ok: false` con
 * scarto infinito. Senza questo ramo il confronto produrrebbe `NaN`, e un `NaN`
 * scritto al rovescio sarebbe passato per buono.
 */
export const confrontaProporzioni = (
  chiesta: Misura,
  ricevuta: Misura,
  tolleranza: number = TOLLERANZA_RAPPORTO,
): EsitoProporzione => {
  const chiesto = rapportoDi(chiesta);
  const ricevuto = rapportoDi(ricevuta);
  if (chiesto <= 0 || ricevuto <= 0) {
    return {
      ok: false,
      scarto: Number.POSITIVE_INFINITY,
      tolleranza,
      chiesto,
      ricevuto,
    };
  }
  const scarto = Math.abs(ricevuto - chiesto) / chiesto;
  return { ok: scarto <= tolleranza, scarto, tolleranza, chiesto, ricevuto };
};

// ─────────────────────────────────────────────────────────────────────────────
// IL RAPPORTO NON BASTA: SERVE LA TAGLIA (14/8, P1 della rilettura di Marco).
//
// La tolleranza del 5 % qui sopra confronta le PROPORZIONI, ed è giusta per
// quello. Ma su un'immagine GENERATA noi non chiediamo una forma: chiediamo
// 1184 × 896, e il fornitore sa produrre esattamente quei pixel. Confrontare
// solo la forma lascia passare due cose che nessuno vuole:
//
//   · «Cartolina 4:3» chiesta 1184 × 896, ricevuta 1024 × 768 — scarto sul
//     rapporto 0,90 %, DENTRO la tolleranza. Un terzo di pixel in meno,
//     accettato in silenzio;
//   · e il caso che una tolleranza più stretta non può prendere nemmeno in
//     linea di principio: 592 × 448, cioè la metà esatta. Rapporto IDENTICO,
//     scarto ZERO, metà dell'immagine.
//
// Il secondo è la dimostrazione che il rimedio non è un numero più piccolo: è
// una domanda diversa. Sono i pixel chiesti, sì o no.
//
// ⚠️ Restano DUE esiti negativi e non uno, perché sono due fatti diversi da
// riferire: «forma diversa» vuol dire che il fornitore ha ignorato la richiesta;
// «taglia diversa» vuol dire che l'ha capita e ha consegnato un'altra misura.
// Chi legge i registri deve poterli separare senza rigenerare niente.
// ─────────────────────────────────────────────────────────────────────────────

export type EsitoMisura =
  | { readonly stato: "esatta" }
  | { readonly stato: "taglia-diversa"; readonly proporzione: EsitoProporzione }
  | { readonly stato: "forma-diversa"; readonly proporzione: EsitoProporzione };

/**
 * I pixel chiesti, sì o no — e se no, per quale dei due motivi.
 *
 * ⚠️ L'ordine dei rami conta: la forma si guarda per PRIMA. Un'immagine con la
 * forma sbagliata ha anche la taglia sbagliata, ma la cosa da dire è la prima.
 */
export const confrontaMisure = (
  chiesta: Misura,
  ricevuta: Misura,
): EsitoMisura => {
  const proporzione = confrontaProporzioni(chiesta, ricevuta);
  if (!proporzione.ok) return { stato: "forma-diversa", proporzione };
  if (chiesta.width === ricevuta.width && chiesta.height === ricevuta.height) {
    return { stato: "esatta" };
  }
  return { stato: "taglia-diversa", proporzione };
};

/**
 * Il messaggio per chi ha premuto il pulsante: che cosa è arrivato, che cosa
 * aveva chiesto, e che può riprovare.
 *
 * ⚠️ Non promette quanto è probabile che il prossimo tentativo vada bene: di
 * questi rifiuti non abbiamo misure, e una probabilità inventata è una bugia
 * gentile.
 */
export const spiegaProporzioneSbagliata = (
  chiesta: Misura & { readonly label?: string },
  ricevuta: Misura,
): string =>
  `Il servizio ha restituito un'immagine ${ricevuta.width}×${ricevuta.height}, ` +
  `che non ha le proporzioni che hai chiesto (${chiesta.label ?? "quelle scelte"}, ` +
  `${chiesta.width}×${chiesta.height}). Non te la consegniamo ritagliata né ` +
  `stirata: puoi riprovare.`;

/**
 * Stesso mestiere, per la misura giusta di forma e sbagliata di taglia.
 *
 * ⚠️ Non dice «proporzione sbagliata», perché la proporzione è giusta: dirlo
 * manderebbe a cercare un difetto che non c'è. Dice i due numeri, che sono la
 * cosa che si vede.
 */
export const spiegaTagliaSbagliata = (
  chiesta: Misura & { readonly label?: string },
  ricevuta: Misura,
): string =>
  `Il servizio ha restituito un'immagine ${ricevuta.width}×${ricevuta.height} ` +
  `invece dei ${chiesta.width}×${chiesta.height} che hai chiesto ` +
  `(${chiesta.label ?? "la misura scelta"}). La forma è quella giusta, la ` +
  `misura no: non te la consegniamo ingrandita né rimpicciolita, puoi riprovare.`;

/** Stesso mestiere, per il caso in cui il file non si sia potuto misurare. */
export const spiegaProporzioneNonMisurabile = (
  chiesta: Misura & { readonly label?: string },
): string =>
  `Non siamo riusciti a misurare l'immagine arrivata dal servizio, quindi non ` +
  `possiamo garantirti le proporzioni che hai chiesto (${chiesta.label ?? "quelle scelte"}, ` +
  `${chiesta.width}×${chiesta.height}). Riprova fra qualche secondo.`;
