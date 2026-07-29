// Prove del CODIFICATORE GIF (29/7, voce 3 della coda).
//
// ── PERCHE' QUESTA SUITE E' FATTA COSI' ──
// La roadmap teneva la GIF in coda con una ragione precisa: «a metà darebbe
// file che certi programmi aprono e altri no». Una prova che controlli solo
// «esce qualche byte» non dice niente su quel rischio: sarebbe verde anche su un
// file corrotto.
//
// Quindi qui dentro c'e' un DECODIFICATORE LZW scritto per l'occasione, e la
// prova principale e' un giro completo — indici → compressi → riletti — piu' la
// lettura della struttura del file byte per byte. Se il flusso e' sfasato di un
// bit, il giro non torna e la prova diventa rossa: e' l'unico modo di sapere che
// un decodificatore vero lo aprirebbe.
import assert from "node:assert/strict";
import { test } from "node:test";

import {
  bitPerTavolozza,
  codificaGif,
  comprimiLzw,
  inSottoBlocchi,
  quantizza,
  type Colore,
} from "../src/lib/gif-encoder";

// ═══ IL DECODIFICATORE DI PROVA ═══════════════════════════════════════════════
// Legge un flusso LZW nella variante GIF. Scritto solo per queste prove: e'
// l'unico modo di verificare la compressione senza fidarsi di se stessi.
const decomprimiLzw = (dati: number[], minCodeSize: number): number[] => {
  const clear = 1 << minCodeSize;
  const fine = clear + 1;
  let lunghezza = minCodeSize + 1;
  let dizionario: number[][] = [];
  const azzera = () => {
    dizionario = [];
    for (let i = 0; i < clear; i += 1) dizionario[i] = [i];
    dizionario[clear] = [];
    dizionario[fine] = [];
  };
  azzera();

  const fuori: number[] = [];
  let bitPos = 0;
  const leggi = (n: number): number | null => {
    let valore = 0;
    for (let i = 0; i < n; i += 1) {
      const byte = dati[bitPos >> 3];
      if (byte === undefined) return null;
      valore |= ((byte >> (bitPos & 7)) & 1) << i;
      bitPos += 1;
    }
    return valore;
  };

  let precedente: number[] | null = null;
  for (;;) {
    const codice = leggi(lunghezza);
    if (codice === null || codice === fine) break;
    if (codice === clear) {
      azzera();
      lunghezza = minCodeSize + 1;
      precedente = null;
      continue;
    }
    let voce: number[];
    if (dizionario[codice]) {
      voce = dizionario[codice];
    } else if (precedente) {
      voce = [...precedente, precedente[0]];
    } else {
      break;
    }
    fuori.push(...voce);
    if (precedente) {
      dizionario.push([...precedente, voce[0]]);
      if (dizionario.length === 1 << lunghezza && lunghezza < 12) lunghezza += 1;
    }
    precedente = voce;
  }
  return fuori;
};

// ═══ LZW ══════════════════════════════════════════════════════════════════════

test("il giro completo torna identico: indici → compressi → riletti", () => {
  const indici = new Uint8Array([0, 1, 1, 2, 2, 2, 3, 0, 1, 1, 2, 2, 2, 3, 0, 0, 0]);
  const compressi = comprimiLzw(indici, 2);
  assert.deepEqual(decomprimiLzw(compressi, 2), Array.from(indici));
});

test("torna identico anche su dati lunghi e ripetitivi", () => {
  // La ripetizione e' il caso in cui il dizionario cresce e la lunghezza dei
  // codici cambia: e' li' che un errore di un passo produce «file corrotto».
  const indici = new Uint8Array(5_000);
  for (let i = 0; i < indici.length; i += 1) indici[i] = (i % 7) as number;
  const compressi = comprimiLzw(indici, 3);
  assert.deepEqual(decomprimiLzw(compressi, 3), Array.from(indici));
});

test("torna identico anche con dati casuali (dizionario che si riempie)", () => {
  // Dati poco comprimibili: il dizionario arriva a 4096 e si azzera. Senza il
  // Clear il flusso diventa illeggibile dopo quel punto — e sarebbe un difetto
  // che si vede solo su immagini grandi.
  const indici = new Uint8Array(20_000);
  let seme = 12345;
  for (let i = 0; i < indici.length; i += 1) {
    seme = (seme * 1103515245 + 12345) & 0x7fffffff;
    indici[i] = (seme >> 16) & 255;
  }
  const compressi = comprimiLzw(indici, 8);
  assert.deepEqual(decomprimiLzw(compressi, 8), Array.from(indici));
});

test("un solo pixel non rompe niente", () => {
  const compressi = comprimiLzw(new Uint8Array([5]), 3);
  assert.deepEqual(decomprimiLzw(compressi, 3), [5]);
});

test("i sotto-blocchi non superano mai 255 byte e finiscono con lo zero", () => {
  const blocchi = inSottoBlocchi(new Array(600).fill(7));
  // 255 + 255 + 90, piu' un byte di lunghezza ciascuno, piu' il terminatore.
  assert.equal(blocchi[0], 255);
  assert.equal(blocchi[256], 255);
  assert.equal(blocchi[512], 90);
  assert.equal(blocchi[blocchi.length - 1], 0);
});

// ═══ TAVOLOZZA ════════════════════════════════════════════════════════════════

test("i bit per tavolozza stanno fra 1 e 8", () => {
  assert.equal(bitPerTavolozza(2), 1);
  assert.equal(bitPerTavolozza(4), 2);
  assert.equal(bitPerTavolozza(5), 3);
  assert.equal(bitPerTavolozza(256), 8);
  // Oltre 256 non esiste nel formato: si tiene 8 invece di scrivere un valore
  // che nessun decodificatore sa leggere.
  assert.equal(bitPerTavolozza(1000), 8);
  assert.equal(bitPerTavolozza(1), 1);
});

test("pochi colori si tengono ESATTI, senza quantizzare", () => {
  // E' il caso piu' comune sui disegni fatti in un editor — tinte piatte — e
  // quantizzarli sarebbe un danno gratuito.
  const rgba = new Uint8ClampedArray([
    255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 255, 0, 0, 255,
  ]);
  const q = quantizza(rgba);
  assert.equal(q.tavolozza.length, 3);
  const esatti = q.tavolozza.map((c: Colore) => c.join(","));
  assert.ok(esatti.includes("255,0,0"));
  assert.ok(esatti.includes("0,255,0"));
  assert.ok(esatti.includes("0,0,255"));
  // E gli indici puntano al colore giusto: il primo e l'ultimo pixel sono
  // entrambi rossi, quindi lo stesso indice.
  assert.equal(q.indici[0], q.indici[3]);
});

test("oltre 256 colori si riduce a 256, non oltre", () => {
  const pixel = 5_000;
  const rgba = new Uint8ClampedArray(pixel * 4);
  for (let i = 0; i < pixel; i += 1) {
    rgba[i * 4] = i % 256;
    rgba[i * 4 + 1] = (i * 7) % 256;
    rgba[i * 4 + 2] = (i * 13) % 256;
    rgba[i * 4 + 3] = 255;
  }
  const q = quantizza(rgba);
  assert.ok(q.tavolozza.length <= 256, `tavolozza ${q.tavolozza.length}`);
  assert.ok(q.tavolozza.length > 1, "e non collassa a un colore solo");
  // Ogni indice deve esistere nella tavolozza: un indice fuori gamma produce un
  // file che si apre e mostra colori sbagliati, che e' peggio di uno rotto.
  for (const i of q.indici) assert.ok(i < q.tavolozza.length, `indice ${i} fuori gamma`);
});

test("i pixel quasi trasparenti diventano trasparenti, con un posto riservato", () => {
  const rgba = new Uint8ClampedArray([255, 0, 0, 255, 0, 0, 0, 0, 0, 255, 0, 255]);
  const q = quantizza(rgba);
  assert.equal(typeof q.indiceTrasparente, "number");
  assert.equal(q.indici[1], q.indiceTrasparente);
  // E il posto trasparente non viene mai scelto come «colore piu' vicino»:
  // altrimenti pezzi di immagine opachi diventerebbero buchi.
  assert.notEqual(q.indici[0], q.indiceTrasparente);
  assert.notEqual(q.indici[2], q.indiceTrasparente);
});

// ═══ IL FILE ══════════════════════════════════════════════════════════════════

const fotogrammaSemplice = (ritardoMs = 100) => ({
  indici: new Uint8Array([0, 1, 1, 0]),
  tavolozza: [
    [255, 0, 0],
    [0, 0, 255],
  ] as Colore[],
  ritardoMs,
});

test("il file comincia con GIF89a e finisce col terminatore", () => {
  const gif = codificaGif({ larghezza: 2, altezza: 2, fotogrammi: [fotogrammaSemplice()] });
  assert.equal(String.fromCharCode(...gif.slice(0, 6)), "GIF89a");
  assert.equal(gif[gif.length - 1], 0x3b);
});

test("le misure sono little-endian, come vuole il formato", () => {
  const gif = codificaGif({ larghezza: 300, altezza: 200, fotogrammi: [fotogrammaSemplice()] });
  assert.equal(gif[6] | (gif[7] << 8), 300);
  assert.equal(gif[8] | (gif[9] << 8), 200);
});

test("c'e' la tavolozza GLOBALE, anche se a noi non serve", () => {
  // Alcuni lettori vecchi rifiutano un GIF senza tavolozza globale. E' il
  // prezzo di due righe per non produrre «file che certi programmi non aprono».
  const gif = codificaGif({ larghezza: 2, altezza: 2, fotogrammi: [fotogrammaSemplice()] });
  assert.equal(gif[10] & 0x80, 0x80, "il bit della tavolozza globale e' acceso");
});

test("c'e' l'estensione NETSCAPE, altrimenti la GIF non ripete", () => {
  const gif = codificaGif({ larghezza: 2, altezza: 2, fotogrammi: [fotogrammaSemplice()] });
  const testo = String.fromCharCode(...gif);
  assert.ok(testo.includes("NETSCAPE2.0"), "senza, scorre una volta e si ferma");
});

test("il ritardo non e' MAI zero", () => {
  // 0 vuol dire «il piu' veloce possibile» e i browser lo reinterpretano a 10:
  // l'animazione scaricata andrebbe a una velocita' diversa dall'anteprima.
  const gif = codificaGif({
    larghezza: 2,
    altezza: 2,
    fotogrammi: [fotogrammaSemplice(3)], // 3ms → 0 centesimi se arrotondato
  });
  // Si cerca l'estensione di controllo grafico: 0x21 0xF9 0x04.
  let i = 0;
  while (i < gif.length - 6 && !(gif[i] === 0x21 && gif[i + 1] === 0xf9)) i += 1;
  const centesimi = gif[i + 4] | (gif[i + 5] << 8);
  assert.ok(centesimi >= 1, `ritardo ${centesimi}, mai zero`);
});

test("piu' fotogrammi producono piu' blocchi d'immagine", () => {
  const uno = codificaGif({ larghezza: 2, altezza: 2, fotogrammi: [fotogrammaSemplice()] });
  const tre = codificaGif({
    larghezza: 2,
    altezza: 2,
    fotogrammi: [fotogrammaSemplice(), fotogrammaSemplice(), fotogrammaSemplice()],
  });
  const conta = (b: Uint8Array) => {
    let n = 0;
    for (let i = 0; i < b.length - 2; i += 1) if (b[i] === 0x21 && b[i + 1] === 0xf9) n += 1;
    return n;
  };
  assert.equal(conta(uno), 1);
  assert.equal(conta(tre), 3);
  assert.ok(tre.length > uno.length);
});

test("i dati del fotogramma si rileggono e tornano gli indici di partenza", () => {
  // La prova che conta: si ritrova il flusso LZW dentro al file, lo si
  // decomprime e si confrontano gli indici. Se la struttura del file fosse
  // sfasata di un byte, qui non tornerebbe niente.
  const indici = new Uint8Array([0, 1, 1, 0, 1, 0, 0, 1, 1]);
  const gif = codificaGif({
    larghezza: 3,
    altezza: 3,
    fotogrammi: [{ indici, tavolozza: [[9, 9, 9], [200, 10, 10]] as Colore[], ritardoMs: 80 }],
  });

  // Si cerca il descrittore d'immagine (0x2C), si salta la tavolozza locale, si
  // legge minCodeSize e poi i sotto-blocchi.
  let i = gif.indexOf(0x2c, 13);
  assert.ok(i > 0, "descrittore d'immagine trovato");
  const packed = gif[i + 9];
  const bitLocale = (packed & 0x07) + 1;
  let p = i + 10 + (packed & 0x80 ? 3 * (1 << bitLocale) : 0);
  const minCodeSize = gif[p];
  p += 1;
  const dati: number[] = [];
  for (;;) {
    const lunghezza = gif[p];
    p += 1;
    if (!lunghezza) break;
    for (let k = 0; k < lunghezza; k += 1) dati.push(gif[p + k]);
    p += lunghezza;
  }
  assert.deepEqual(decomprimiLzw(dati, minCodeSize), Array.from(indici));
});

test("misure non valide e zero fotogrammi si rifiutano, non producono spazzatura", () => {
  assert.throws(() => codificaGif({ larghezza: 0, altezza: 2, fotogrammi: [fotogrammaSemplice()] }));
  assert.throws(() => codificaGif({ larghezza: 2, altezza: 2, fotogrammi: [] }));
});
