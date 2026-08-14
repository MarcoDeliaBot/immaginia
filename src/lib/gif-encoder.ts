// ─────────────────────────────────────────────────────────────────────────────
// LA GIF ANIMATA (29/7 — voce 3 della coda autonoma).
//
// ── PERCHÉ NON C'ERA, E PERCHÉ ADESSO C'È ──
// Le animazioni e l'export video esistono dal 27/7 (rel. 35). La GIF no, e il
// motivo era scritto invece di essere nascosto sotto un verde: «vuole un
// codificatore LZW e la riduzione a 256 colori, e a metà darebbe file che certi
// programmi non aprono». Quella frase è stata la specifica: qui c'è il
// codificatore intero, e la prova che lo accompagna **rilegge** il file che
// produce invece di fidarsi.
//
// ── ZERO DIPENDENZE, ED È UNA SCELTA MISURATA ──
// `gif.js` è MIT e si potrebbe usare, ma porta un worker e decine di kB in un
// editor il cui pacchetto iniziale è a 396 kB su un tetto di 420. Questo modulo
// è **puro**: nessun DOM, nessun worker, e arriva a richiesta soltanto a chi
// scarica una GIF. Un formato di trent'anni non cambierà: è codice che si scrive
// una volta.
//
// ── LE TRE DECISIONI CHE RENDONO IL FILE APRIBILE DA TUTTI ──
// 1. **Tavolozza locale su ogni fotogramma.** Ogni fotogramma si quantizza per
//    conto suo: una tavolozza globale sola costringerebbe a scegliere 256 colori
//    buoni per tutta l'animazione, e su una transizione di colore darebbe
//    bandeggio. Costa 768 byte per fotogramma, che è niente.
// 2. **C'è anche una tavolozza GLOBALE**, copiata dal primo fotogramma, pur
//    essendo inutile a noi: alcuni lettori vecchi rifiutano un GIF senza. È il
//    prezzo di due righe per non produrre file «che certi programmi non aprono».
// 3. **Il ritardo si scrive in centesimi di secondo**, come vuole il formato, e
//    non si arrotonda mai a zero: 0 significa «il più veloce possibile» e i
//    browser lo reinterpretano a 10, cioè un'animazione che va a scatti diversi
//    da quella che si è vista nell'anteprima.
// ─────────────────────────────────────────────────────────────────────────────

/** Un colore della tavolozza: tre canali 0-255. */
export type Colore = [number, number, number];

export interface FotogrammaIndicizzato {
  /** Un indice di tavolozza per pixel, in ordine di lettura. */
  indici: Uint8Array;
  tavolozza: Colore[];
  /** Millisecondi. Si converte in centesimi, con il minimo di 1. */
  ritardoMs: number;
  /** L'indice trasparente, se il fotogramma ne ha uno. */
  indiceTrasparente?: number;
}

// ═════════════════════════════════════════════════════════════════════════════
// 1 · LA RIDUZIONE A 256 COLORI (median cut)
// ═════════════════════════════════════════════════════════════════════════════

interface Scatola {
  colori: number[];
  /** Somma dei canali e conteggio: la media si calcola una volta sola. */
}

/** `0xRRGGBB` da tre canali: la chiave con cui si contano i colori distinti. */
const impacchetta = (r: number, g: number, b: number) => (r << 16) | (g << 8) | b;

const canali = (packed: number): Colore => [
  (packed >> 16) & 255,
  (packed >> 8) & 255,
  packed & 255,
];

/**
 * Divide una scatola di colori sull'asse più esteso, alla mediana.
 *
 * Mediana e non punto medio: su un'immagine con novanta sfumature di blu e tre
 * pixel rossi, il punto medio dedicherebbe metà tavolozza a quei tre pixel.
 */
const dividi = (colori: number[]): [number[], number[]] => {
  let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
  for (const c of colori) {
    const [r, g, b] = canali(c);
    if (r < minR) minR = r;
    if (r > maxR) maxR = r;
    if (g < minG) minG = g;
    if (g > maxG) maxG = g;
    if (b < minB) minB = b;
    if (b > maxB) maxB = b;
  }
  const dr = maxR - minR;
  const dg = maxG - minG;
  const db = maxB - minB;
  const asse = dr >= dg && dr >= db ? 16 : dg >= db ? 8 : 0;
  const ordinati = [...colori].sort(
    (a, b) => ((a >> asse) & 255) - ((b >> asse) & 255),
  );
  const meta = ordinati.length >> 1;
  return [ordinati.slice(0, meta), ordinati.slice(meta)];
};

export interface EsitoQuantizzazione {
  indici: Uint8Array;
  tavolozza: Colore[];
  indiceTrasparente?: number;
}

/**
 * Da RGBA a indici di tavolozza.
 *
 * `alpha < 128` diventa trasparente: una GIF non ha mezze trasparenze, quindi
 * la scelta è fra dentro e fuori e la soglia va dichiarata invece di essere
 * scoperta guardando i bordi sfrangiati.
 */
export const quantizza = (
  rgba: Uint8ClampedArray | Uint8Array,
  massimo = 256,
): EsitoQuantizzazione => {
  const pixel = Math.floor(rgba.length / 4);
  const conteggi = new Map<number, number>();
  let haTrasparenti = false;

  for (let i = 0; i < pixel; i += 1) {
    if (rgba[i * 4 + 3] < 128) {
      haTrasparenti = true;
      continue;
    }
    const p = impacchetta(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]);
    conteggi.set(p, (conteggi.get(p) ?? 0) + 1);
  }

  // Un posto in tavolozza va riservato al trasparente, se serve.
  const disponibili = Math.max(2, haTrasparenti ? massimo - 1 : massimo);
  const distinti = [...conteggi.keys()];

  let tavolozza: Colore[];
  if (distinti.length <= disponibili) {
    // Pochi colori: si tengono TUTTI, esatti. È il caso più comune sui disegni
    // fatti in un editor — tinte piatte — e quantizzare qui sarebbe un danno
    // gratuito.
    tavolozza = distinti.map(canali);
  } else {
    let scatole: number[][] = [distinti];
    while (scatole.length < disponibili) {
      // Si divide sempre la scatola più popolosa: dà più risoluzione dove ci
      // sono più colori.
      let indice = -1;
      let massimoColori = 1;
      for (let i = 0; i < scatole.length; i += 1) {
        if (scatole[i].length > massimoColori) {
          massimoColori = scatole[i].length;
          indice = i;
        }
      }
      if (indice < 0) break;
      const [a, b] = dividi(scatole[indice]);
      if (!a.length || !b.length) break;
      scatole = [...scatole.slice(0, indice), a, b, ...scatole.slice(indice + 1)];
    }
    tavolozza = scatole.map((scatola) => {
      let r = 0, g = 0, b = 0, peso = 0;
      for (const c of scatola) {
        const n = conteggi.get(c) ?? 1;
        const [cr, cg, cb] = canali(c);
        r += cr * n;
        g += cg * n;
        b += cb * n;
        peso += n;
      }
      return [
        Math.round(r / peso),
        Math.round(g / peso),
        Math.round(b / peso),
      ] as Colore;
    });
  }

  if (!tavolozza.length) tavolozza = [[0, 0, 0]];
  let indiceTrasparente: number | undefined;
  if (haTrasparenti) {
    indiceTrasparente = tavolozza.length;
    tavolozza = [...tavolozza, [0, 0, 0]];
  }

  // La mappatura pixel→indice si fa una volta per COLORE, non per pixel: su
  // un'immagine da due megapixel con quattro tinte sono quattro ricerche invece
  // di due milioni.
  const cache = new Map<number, number>();
  const vicino = (p: number): number => {
    const trovato = cache.get(p);
    if (trovato !== undefined) return trovato;
    const [r, g, b] = canali(p);
    let migliore = 0;
    let distanza = Infinity;
    for (let i = 0; i < tavolozza.length; i += 1) {
      if (i === indiceTrasparente) continue;
      const dr = tavolozza[i][0] - r;
      const dg = tavolozza[i][1] - g;
      const db = tavolozza[i][2] - b;
      const d = dr * dr + dg * dg + db * db;
      if (d < distanza) {
        distanza = d;
        migliore = i;
      }
    }
    cache.set(p, migliore);
    return migliore;
  };

  const indici = new Uint8Array(pixel);
  for (let i = 0; i < pixel; i += 1) {
    if (rgba[i * 4 + 3] < 128) {
      indici[i] = indiceTrasparente ?? 0;
      continue;
    }
    indici[i] = vicino(impacchetta(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2]));
  }

  return { indici, tavolozza, indiceTrasparente };
};

// ═════════════════════════════════════════════════════════════════════════════
// 2 · LZW, nella variante del GIF
// ═════════════════════════════════════════════════════════════════════════════

/** Scrive codici di lunghezza variabile, bit meno significativo per primo. */
class FlussoBit {
  private byte: number[] = [];
  private accumulatore = 0;
  private bit = 0;

  scrivi(codice: number, lunghezza: number): void {
    this.accumulatore |= codice << this.bit;
    this.bit += lunghezza;
    while (this.bit >= 8) {
      this.byte.push(this.accumulatore & 255);
      this.accumulatore >>= 8;
      this.bit -= 8;
    }
  }

  chiudi(): number[] {
    if (this.bit > 0) {
      this.byte.push(this.accumulatore & 255);
      this.accumulatore = 0;
      this.bit = 0;
    }
    return this.byte;
  }
}

/**
 * Comprime gli indici. Torna il flusso GREZZO, senza i sotto-blocchi.
 *
 * `minCodeSize` è il numero di bit che serve per la tavolozza, minimo 2: il
 * formato non ammette 1, e con una tavolozza da due colori si scrive comunque 2.
 */
export const comprimiLzw = (indici: Uint8Array, minCodeSize: number): number[] => {
  const codiceClear = 1 << minCodeSize;
  const codiceFine = codiceClear + 1;
  let lunghezza = minCodeSize + 1;
  let prossimo = codiceFine + 1;

  const flusso = new FlussoBit();
  flusso.scrivi(codiceClear, lunghezza);

  // Dizionario: `(prefisso << 8) | byte` → codice. Una mappa piatta invece di
  // un albero: meno oggetti, e la chiave è un numero.
  let dizionario = new Map<number, number>();
  let prefisso = -1;

  for (let i = 0; i < indici.length; i += 1) {
    const byte = indici[i];
    if (prefisso < 0) {
      prefisso = byte;
      continue;
    }
    const chiave = (prefisso << 8) | byte;
    const trovato = dizionario.get(chiave);
    if (trovato !== undefined) {
      prefisso = trovato;
      continue;
    }
    flusso.scrivi(prefisso, lunghezza);
    if (prossimo < 4096) {
      dizionario.set(chiave, prossimo);
      prossimo += 1;
      // La lunghezza cresce QUANDO il prossimo codice non ci sta più: farlo un
      // passo prima o un passo dopo produce un flusso che i decodificatori
      // leggono sfasato — il tipo di difetto che dà «file corrotto» invece di
      // un errore utile.
      if (prossimo - 1 === 1 << lunghezza && lunghezza < 12) lunghezza += 1;
    } else {
      // Dizionario pieno: si azzera. Senza questo, oltre 4096 voci il flusso
      // diventa illeggibile.
      flusso.scrivi(codiceClear, lunghezza);
      dizionario = new Map();
      prossimo = codiceFine + 1;
      lunghezza = minCodeSize + 1;
    }
    prefisso = byte;
  }

  if (prefisso >= 0) flusso.scrivi(prefisso, lunghezza);
  flusso.scrivi(codiceFine, lunghezza);
  return flusso.chiudi();
};

/** Il flusso compresso spezzato in sotto-blocchi da 255, terminatore compreso. */
export const inSottoBlocchi = (dati: number[]): number[] => {
  const fuori: number[] = [];
  for (let i = 0; i < dati.length; i += 255) {
    const pezzo = dati.slice(i, i + 255);
    fuori.push(pezzo.length, ...pezzo);
  }
  fuori.push(0);
  return fuori;
};

// ═════════════════════════════════════════════════════════════════════════════
// 3 · IL FILE
// ═════════════════════════════════════════════════════════════════════════════

/** Numero di bit per indicizzare `n` colori: fra 1 e 8, come vuole il formato. */
export const bitPerTavolozza = (n: number): number =>
  Math.max(1, Math.min(8, Math.ceil(Math.log2(Math.max(2, n)))));

const tavolozzaInByte = (tavolozza: Colore[], bit: number): number[] => {
  const voci = 1 << bit;
  const fuori: number[] = [];
  for (let i = 0; i < voci; i += 1) {
    const c = tavolozza[i] ?? [0, 0, 0];
    fuori.push(c[0] & 255, c[1] & 255, c[2] & 255);
  }
  return fuori;
};

const due = (n: number): [number, number] => [n & 255, (n >> 8) & 255];

export interface OpzioniGif {
  larghezza: number;
  altezza: number;
  fotogrammi: FotogrammaIndicizzato[];
  /** 0 = per sempre, che è quello che si aspetta chi fa una GIF. */
  ripetizioni?: number;
}

/** Il file GIF89a completo. Puro: nessun DOM, nessun worker. */
// ── ⚠️ `<ArrayBuffer>` NON È DECORAZIONE (prerequisito, 14/8) ─────────────
// Da TypeScript 5.7 `Uint8Array` è generico sul tipo di buffer e il suo
// default è `ArrayBufferLike`, che comprende anche `SharedArrayBuffer`. Le
// firme del DOM — `Blob`, `ImageData`, `crypto.subtle.digest` — vogliono un
// `ArrayBuffer` vero, quindi il tipo di default non ci passa e `next build`
// si ferma sul controllo dei tipi.
// ⚠️ La correzione NON è un cast: è dire la verità. Questa funzione alloca
// il suo buffer con `new`, quindi restituisce **sempre** un `ArrayBuffer`
// normale — l'annotazione larga prometteva una genericità che il codice non
// ha mai avuto. Nessuna copia in più, nessun `any`, nessun comportamento
// cambiato: cambia solo cosa il tipo dichiara.
export const codificaGif = ({
  larghezza,
  altezza,
  fotogrammi,
  ripetizioni = 0,
}: OpzioniGif): Uint8Array<ArrayBuffer> => {
  if (larghezza <= 0 || altezza <= 0) throw new Error("misure non valide");
  if (!fotogrammi.length) throw new Error("nessun fotogramma");

  const byte: number[] = [];
  // Firma: 89a e non 87a, perché servono le estensioni (ritardo e ciclo).
  byte.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);

  const bitGlobale = bitPerTavolozza(fotogrammi[0].tavolozza.length);
  byte.push(...due(larghezza), ...due(altezza));
  // Bit 7: c'è la tavolozza globale · bit 6-4: risoluzione · bit 2-0: misura.
  byte.push(0x80 | ((bitGlobale - 1) & 0x07));
  byte.push(0, 0); // colore di fondo, proporzione del pixel
  byte.push(...tavolozzaInByte(fotogrammi[0].tavolozza, bitGlobale));

  // Estensione NETSCAPE 2.0: è l'unico modo di dire «ripeti». Senza, la GIF
  // scorre una volta e si ferma — e nessuno la chiamerebbe animata.
  byte.push(0x21, 0xff, 0x0b);
  for (const ch of "NETSCAPE2.0") byte.push(ch.charCodeAt(0));
  byte.push(0x03, 0x01, ...due(ripetizioni), 0x00);

  for (const f of fotogrammi) {
    const bit = bitPerTavolozza(f.tavolozza.length);
    // Centesimi di secondo, MAI zero: 0 vuol dire «il più veloce possibile» e i
    // browser lo reinterpretano a 10, cioè un'animazione diversa da quella vista
    // nell'anteprima.
    const ritardo = Math.max(1, Math.round(f.ritardoMs / 10));
    const trasparente = f.indiceTrasparente;

    // Estensione di controllo grafico: bit 0 = c'è un colore trasparente,
    // bit 3-1 = cosa fare del fotogramma dopo (2 = ripristina il fondo).
    byte.push(0x21, 0xf9, 0x04);
    byte.push((trasparente === undefined ? 0 : 1) | (2 << 2));
    byte.push(...due(ritardo));
    byte.push(trasparente ?? 0, 0x00);

    // Descrittore d'immagine: tutto il fotogramma, con la SUA tavolozza.
    byte.push(0x2c, ...due(0), ...due(0), ...due(larghezza), ...due(altezza));
    byte.push(0x80 | ((bit - 1) & 0x07));
    byte.push(...tavolozzaInByte(f.tavolozza, bit));

    const minCodeSize = Math.max(2, bit);
    byte.push(minCodeSize);
    byte.push(...inSottoBlocchi(comprimiLzw(f.indici, minCodeSize)));
  }

  byte.push(0x3b); // fine
  return new Uint8Array(byte);
};
