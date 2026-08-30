// ─────────────────────────────────────────────────────────────────────────────
// LA DIAPOSITIVA TORNA MODIFICABILE (voce 115, 30/8)
//
// Un'immagine di diapositiva importata (PPTX esportato come immagine, o una
// foto di slide) è piatta: il testo dentro non si può toccare. Questa funzione
// prende l'output dell'OCR (tesseract.js, già self-hostato) e lo converte in
// definizioni di TEXTBOX fabric posizionate sul foglio.
//
// ── L'ONESTÀ DICHIARATA ──
// L'immagine resta sul foglio come fondo. I textbox vanno SOPRA, ognuno con
// il testo estratto alla posizione rilevata. Ciò che l'OCR non ha letto con
// abbastanza confidenza NON diventa textbox — resta nell'immagine di fondo.
// Nessun oggetto viene cancellato.
//
// ── PERCHÉ UN MODULO PURO ──
// La conversione da righe OCR a definizioni di textbox è matematica: scala le
// coordinate dall'immagine rasterizzata alle misure del foglio e filtra per
// confidenza. Si prova senza browser e senza OCR, con dati finti.
// ─────────────────────────────────────────────────────────────────────────────

/** Una riga di testo rilevata dall'OCR, con coordinate sul raster. */
export interface RigaOcr {
  testo: string;
  confidenza: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** La definizione di una textbox fabric da creare sul foglio. */
export interface RigaEditabile {
  testo: string;
  left: number;
  top: number;
  width: number;
  fontSize: number;
}

/** La posizione dell'immagine sul foglio (canvas coordinates). */
export interface PosizioneImmagine {
  left: number;
  top: number;
  /** Larghezza dell'immagine SUL FOGLIO (già scalata). */
  width: number;
  /** Altezza dell'immagine SUL FOGLIO (già scalata). */
  height: number;
}

/** Estrae le righe di testo dalla gerarchia tesseract.js v5 (blocks→lines). */
// ⚠️ null/undefined sono input legittimi (nessun OCR, OCR fallito): la
// funzione li gestisce con ?? [] e torna a lista vuota, mai un crash.
export const estraiRighe = (blocks: any[] | null | undefined): RigaOcr[] => {
  const righe: RigaOcr[] = [];
  for (const blocco of blocks ?? []) {
    for (const paragrafo of blocco.paragraphs ?? []) {
      for (const linea of paragrafo.lines ?? []) {
        const bbox = linea.bbox ?? {};
        if (typeof linea.text !== "string" || !linea.text.trim()) continue;
        righe.push({
          testo: linea.text.trim(),
          confidenza: linea.confidence ?? 0,
          x0: bbox.x0 ?? 0,
          y0: bbox.y0 ?? 0,
          x1: bbox.x1 ?? 0,
          y1: bbox.y1 ?? 0,
        });
      }
    }
  }
  return righe;
};

/**
 * Converte le righe OCR in definizioni di textbox, scalando le coordinate
 * dal raster OCR alle misure del foglio.
 *
 * ⚠️ La confidenza minima (60) è la stessa soglia che il pannello proprietà
 * usa per "estrai testo": sotto, l'OCR spesso inventa lettere.
 */
export const ocrARigheEditabili = (
  righeOcr: RigaOcr[],
  rasterW: number,
  rasterH: number,
  immagine: PosizioneImmagine,
  confidenzaMinima = 60,
): RigaEditabile[] => {
  if (rasterW <= 0 || rasterH <= 0) return [];
  const scalaX = immagine.width / rasterW;
  const scalaY = immagine.height / rasterH;

  return righeOcr
    .filter((r) => r.confidenza >= confidenzaMinima && r.testo.trim())
    .map((r) => {
      const w = (r.x1 - r.x0) * scalaX;
      const h = (r.y1 - r.y0) * scalaY;
      const fontSize = Math.max(10, Math.round(h * 0.75));
      return {
        testo: r.testo,
        left: immagine.left + r.x0 * scalaX,
        top: immagine.top + r.y0 * scalaY,
        width: Math.max(40, w),
        fontSize,
      };
    });
};

/**
 * Da un elemento immagine fabric: le informazioni che la conversione serve.
 * Le misure sul foglio (già scalate) e la posizione.
 */
export const posizioneDaOggetto = (obj: any): PosizioneImmagine => ({
  left: obj.left ?? 0,
  top: obj.top ?? 0,
  width: (obj.width ?? 1) * (obj.scaleX ?? 1),
  height: (obj.height ?? 1) * (obj.scaleY ?? 1),
});
