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

/** Stesso mestiere, per il caso in cui il file non si sia potuto misurare. */
export const spiegaProporzioneNonMisurabile = (
  chiesta: Misura & { readonly label?: string },
): string =>
  `Non siamo riusciti a misurare l'immagine arrivata dal servizio, quindi non ` +
  `possiamo garantirti le proporzioni che hai chiesto (${chiesta.label ?? "quelle scelte"}, ` +
  `${chiesta.width}×${chiesta.height}). Riprova fra qualche secondo.`;
