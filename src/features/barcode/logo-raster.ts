"use client";

// ─────────────────────────────────────────────────────────────────────────────
// BARCODE — DA UN FILE (O DA UN TRACCIATO) ALLA GRIGLIA DI COPERTURA (2/8).
//
// È l'unico file di questa funzione che tocca il browser: qui vivono `canvas`,
// `Image` e `FileReader`. Tutto il resto è puro, e questa separazione è ciò che
// permette di provare il motore senza aprire una pagina.
//
// ── UNA STRADA SOLA PER TRE COSE ──
// Le ventuno sagome predefinite, un SVG caricato dall'utente e un PNG caricato
// dall'utente **passano tutti di qui** e ne escono nella stessa forma: una
// griglia di copertura. Da lì in poi il codice che disegna non sa più da dove
// venissero. Il giorno in cui il ritaglio avrà un difetto, si correggerà in un
// posto solo.
//
// ── ⚠️ IL RITAGLIO STRETTO SI FA QUI, ED È IL POSTO GIUSTO ──
// Il capitolato dice di non fidarsi del `viewBox`: un logo può dichiarare un
// riquadro enorme con dentro un disegno in un angolo, e la sagoma uscirebbe
// quasi vuota. Calcolare il riquadro vero da un tracciato vorrebbe dire
// interpretare i comandi di `path`, curve comprese. Qui invece è **gratis**:
// la griglia c'è già, e le righe e colonne vuote si contano.
//
// ── NIENTE VA FUORI DAL COMPUTER ──
// Nessuna richiesta di rete, nessun servizio. Il file viene letto, disegnato in
// memoria e buttato: quello che resta nel progetto è la griglia, non l'immagine.
// ─────────────────────────────────────────────────────────────────────────────

import {
  MASCHERA_ALTEZZA,
  MASCHERA_LARGHEZZA_MAX,
  clamp,
  type Adattamento,
  type MascheraCompatta,
} from "./tipi";
import {
  mascheraDaBase64,
  mascheraInBase64,
  type MascheraCopertura,
} from "./maschera";

export type MotivoScarto =
  | "formato-non-supportato"
  | "troppo-grande"
  | "illeggibile"
  | "vuoto";

export type EsitoCarica =
  | { ok: true; maschera: MascheraCopertura }
  | { ok: false; motivo: MotivoScarto };

const canvasVuoto = (larghezza: number, altezza: number) => {
  const c = document.createElement("canvas");
  c.width = larghezza;
  c.height = altezza;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  return ctx ? { c, ctx } : null;
};

/**
 * Ritaglia le righe e le colonne completamente vuote.
 *
 * ⚠️ Senza questo, un logo con molto spazio attorno produce una sagoma
 * minuscola al centro del barcode, e chi l'ha caricato conclude che «il mio
 * logo non funziona». Con questo, il disegno riempie l'area comunque sia stato
 * esportato il file.
 */
const stringi = (m: MascheraCopertura, soglia: number): MascheraCopertura => {
  let su = m.altezza;
  let giu = -1;
  let sinistra = m.larghezza;
  let destra = -1;
  for (let r = 0; r < m.altezza; r += 1) {
    for (let c = 0; c < m.larghezza; c += 1) {
      if (m.celle[r * m.larghezza + c] < soglia) continue;
      if (r < su) su = r;
      if (r > giu) giu = r;
      if (c < sinistra) sinistra = c;
      if (c > destra) destra = c;
    }
  }
  if (giu < 0 || destra < 0) return m; // tutto vuoto: lo dirà la diagnosi
  const larghezza = destra - sinistra + 1;
  const altezza = giu - su + 1;
  const celle = new Uint8Array(larghezza * altezza);
  for (let r = 0; r < altezza; r += 1) {
    for (let c = 0; c < larghezza; c += 1) {
      celle[r * larghezza + c] = m.celle[(r + su) * m.larghezza + (c + sinistra)];
    }
  }
  return { larghezza, altezza, celle };
};

/** Legge i pixel e ne ricava la copertura. */
const dallaImmagine = (
  img: CanvasImageSource,
  larghezzaSorgente: number,
  altezzaSorgente: number,
  opzioni: { soglia: number; rimuoviSfondoChiaro: boolean },
): MascheraCopertura | null => {
  const scala = Math.min(
    1,
    MASCHERA_LARGHEZZA_MAX / Math.max(1, larghezzaSorgente),
    (MASCHERA_ALTEZZA * 3) / Math.max(1, altezzaSorgente),
  );
  const larghezza = Math.max(2, Math.round(larghezzaSorgente * scala));
  const altezza = Math.max(2, Math.round(altezzaSorgente * scala));
  const superficie = canvasVuoto(larghezza, altezza);
  if (!superficie) return null;
  superficie.ctx.drawImage(img, 0, 0, larghezza, altezza);
  const dati = superficie.ctx.getImageData(0, 0, larghezza, altezza).data;

  const celle = new Uint8Array(larghezza * altezza);
  // ⚠️ SI GUARDA PRIMA L'ALPHA. Un logo con trasparenza porta già la sagoma
  // che il suo autore ha disegnato: ricavarla dalla luminosità sarebbe
  // buttare via l'informazione migliore per usarne una peggiore.
  let haTrasparenza = false;
  for (let i = 3; i < dati.length; i += 4) {
    if (dati[i] < 250) {
      haTrasparenza = true;
      break;
    }
  }
  for (let i = 0, p = 0; i < dati.length; i += 4, p += 1) {
    const alpha = dati[i + 3];
    if (haTrasparenza) {
      celle[p] = alpha;
      continue;
    }
    // Senza trasparenza: la sagoma è ciò che è SCURO, perché un logo su fondo
    // bianco ha il disegno scuro. `removeLightBackground` è la stessa cosa
    // detta dall'interfaccia, e serve quando il fondo non è bianco puro.
    const luminanza = 0.299 * dati[i] + 0.587 * dati[i + 1] + 0.114 * dati[i + 2];
    const scuro = 255 - luminanza;
    celle[p] = opzioni.rimuoviSfondoChiaro && luminanza > 240 ? 0 : clamp(scuro, 0, 255);
  }
  return stringi({ larghezza, altezza, celle }, opzioni.soglia);
};

const caricaImmagine = (src: string): Promise<HTMLImageElement> =>
  new Promise((risolvi, rifiuta) => {
    const img = new Image();
    img.onload = () => risolvi(img);
    img.onerror = () => rifiuta(new Error("immagine illeggibile"));
    img.src = src;
  });

/**
 * Da un SVG **già sanificato** alla griglia.
 *
 * ⚠️ Si passa da un `data:` URL con l'SVG sanificato, non dal file originale.
 * È la ragione per cui la sanificazione viene prima: qui dentro il markup
 * finisce dentro un `<img>`, e un `<img>` che carica un SVG con uno script non
 * lo esegue — ma con un `<image href="https://…">` sì, farebbe una richiesta.
 * Quel rischio è già stato tolto a monte.
 */
export const mascheraDaSvg = async (
  svgSanificato: string,
  opzioni: { larghezza: number; altezza: number },
): Promise<EsitoCarica> => {
  try {
    const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgSanificato)}`;
    const img = await caricaImmagine(url);
    // Il riquadro dichiarato serve solo a dare una misura al disegno: quello
    // vero lo trova `stringi`.
    const larghezza = img.naturalWidth || opzioni.larghezza || 512;
    const altezza = img.naturalHeight || opzioni.altezza || 512;
    const m = dallaImmagine(img, larghezza, altezza, {
      soglia: 8,
      rimuoviSfondoChiaro: false,
    });
    return m ? { ok: true, maschera: m } : { ok: false, motivo: "illeggibile" };
  } catch {
    return { ok: false, motivo: "illeggibile" };
  }
};

/** Da un tracciato del registro (riquadro 100×100) alla griglia. */
export const mascheraDaTracciato = async (path: string): Promise<EsitoCarica> => {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<path d="${path}" fill="#000"/></svg>`;
  return mascheraDaSvg(svg, { larghezza: 512, altezza: 512 });
};

/** Da un file raster (PNG, JPG, WebP) alla griglia. */
export const mascheraDaRaster = async (
  dataUrl: string,
  opzioni: { soglia: number; rimuoviSfondoChiaro: boolean },
): Promise<EsitoCarica> => {
  try {
    const img = await caricaImmagine(dataUrl);
    const m = dallaImmagine(img, img.naturalWidth, img.naturalHeight, opzioni);
    return m ? { ok: true, maschera: m } : { ok: false, motivo: "illeggibile" };
  } catch {
    return { ok: false, motivo: "illeggibile" };
  }
};

/**
 * Colloca la griglia dentro l'area artistica secondo adattamento, scala,
 * spostamento e margine — e restituisce una griglia **già collocata**.
 *
 * Farlo qui e non al momento del disegno ha un motivo: il renderer resta puro e
 * ignaro di che cosa sia un adattamento, e questa funzione si può provare
 * confrontando due griglie.
 */
export const collocaMaschera = (
  sorgente: MascheraCopertura,
  opzioni: {
    fit: Adattamento;
    scale: number;
    offsetX: number;
    offsetY: number;
    padding: number;
    preserveAspectRatio: boolean;
    proporzioneArea: number;
  },
): MascheraCopertura | null => {
  const L = MASCHERA_LARGHEZZA_MAX;
  const A = MASCHERA_ALTEZZA;
  const superficie = canvasVuoto(L, A);
  if (!superficie) return null;
  const { ctx } = superficie;

  const margine = clamp(opzioni.padding, 0, 0.4);
  const areaL = L * (1 - margine * 2);
  const areaA = A * (1 - margine * 2);
  const rapportoArea = areaL / Math.max(1, areaA);
  // ── ⚠️ LA GRIGLIA NON HA LE PROPORZIONI DEL DISEGNO, e va compensato (3/8) ──
  // Qui `proporzioneArea` arrivava e **non veniva mai usata**: la sagoma veniva
  // adattata alla griglia 512×160 (rapporto 3,2) invece che all'area vera, e
  // quella griglia viene poi stirata sul disegno. Risultato misurato: un gatto
  // occupava il 24% della larghezza del codice e sembrava un errore del
  // tracciato. Era un parametro accettato e ignorato — il tipo di difetto che
  // non dà nessun errore e resiste a una correzione a monte, come infatti è
  // successo: passare la proporzione giusta non aveva cambiato niente.
  //
  // La griglia verrà schiacciata di `rapportoArea / proporzioneArea`, quindi la
  // forma ci va dentro DEFORMATA della stessa quantità: solo così arriva sul
  // disegno con le proporzioni che ha davvero.
  const compensazione =
    opzioni.proporzioneArea > 0 ? rapportoArea / opzioni.proporzioneArea : 1;
  const rapportoSorgente =
    (sorgente.larghezza / Math.max(1, sorgente.altezza)) * compensazione;

  let larghezza = areaL;
  let altezza = areaA;
  if (opzioni.preserveAspectRatio && opzioni.fit !== "stretch") {
    const contieni = opzioni.fit === "contain";
    const piuLargo = rapportoSorgente > rapportoArea;
    if (contieni === piuLargo) {
      altezza = larghezza / rapportoSorgente;
    } else {
      larghezza = altezza * rapportoSorgente;
    }
  }
  const scala = clamp(opzioni.scale, 0.1, 2);
  larghezza *= scala;
  altezza *= scala;

  const x = (L - larghezza) / 2 + clamp(opzioni.offsetX, -1, 1) * (L / 2);
  const y = (A - altezza) / 2 + clamp(opzioni.offsetY, -1, 1) * (A / 2);

  // La griglia sorgente diventa un'immagine per poterla scalare col motore del
  // browser: riscriverne l'interpolazione a mano darebbe bordi a scaletta.
  const temp = canvasVuoto(sorgente.larghezza, sorgente.altezza);
  if (!temp) return null;
  const dati = temp.ctx.createImageData(sorgente.larghezza, sorgente.altezza);
  for (let i = 0, p = 0; p < sorgente.celle.length; i += 4, p += 1) {
    dati.data[i] = 0;
    dati.data[i + 1] = 0;
    dati.data[i + 2] = 0;
    dati.data[i + 3] = sorgente.celle[p];
  }
  temp.ctx.putImageData(dati, 0, 0);
  ctx.clearRect(0, 0, L, A);
  ctx.drawImage(temp.c, x, y, larghezza, altezza);

  const finale = ctx.getImageData(0, 0, L, A).data;
  const celle = new Uint8Array(L * A);
  for (let i = 3, p = 0; p < celle.length; i += 4, p += 1) celle[p] = finale[i];
  return { larghezza: L, altezza: A, celle };
};

// ── PERSISTENZA ─────────────────────────────────────────────────────────────
export const comprimiMaschera = (m: MascheraCopertura): MascheraCompatta => ({
  larghezza: m.larghezza,
  altezza: m.altezza,
  celle: mascheraInBase64(m.celle),
});

export const espandiMaschera = (c: MascheraCompatta): MascheraCopertura => ({
  larghezza: c.larghezza,
  altezza: c.altezza,
  celle: mascheraDaBase64(c.celle, c.larghezza * c.altezza),
});

/** Legge un file come `data:` URL, senza mandarlo da nessuna parte. */
export const leggiComeDataUrl = (file: File): Promise<string> =>
  new Promise((risolvi, rifiuta) => {
    const lettore = new FileReader();
    lettore.onload = () => risolvi(String(lettore.result ?? ""));
    lettore.onerror = () => rifiuta(new Error("file illeggibile"));
    lettore.readAsDataURL(file);
  });

export const leggiComeTesto = (file: File): Promise<string> =>
  new Promise((risolvi, rifiuta) => {
    const lettore = new FileReader();
    lettore.onload = () => risolvi(String(lettore.result ?? ""));
    lettore.onerror = () => rifiuta(new Error("file illeggibile"));
    lettore.readAsText(file);
  });
