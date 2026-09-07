// ─────────────────────────────────────────────────────────────────────────────
// LE COMPOSIZIONI DI TESTO (voce 277, TRANCHE 1).
//
// Un mini-logo o un titolo composto: più righe di testo, ognuna con il suo
// stile (font, peso, colore, effetto), la sua rotazione e la sua posizione
// RELATIVA alla prima riga. Il modello viaggia sugli stessi binari degli
// stili di testo (TextPreset): niente formati nuovi.
//
// ── PURA ──
// Validazione e geometria sono funzioni senza side-effect: si provano senza
// browser, senza fabric, senza database.
// ─────────────────────────────────────────────────────────────────────────────

/** Una riga della composizione. */
export interface RigaComposizione {
  /** Il testo della riga. */
  testo: string;
  /** Il font (deve essere nel catalogo dell'editor). */
  fontFamily: string;
  /** Il corpo in px. */
  fontSize: number;
  /** Il colore del testo. */
  fill: string;
  /** La rotazione in gradi (anche negativi). */
  rotazione: number;
  /** La posizione relativa alla prima riga (in px). */
  offset: { x: number; y: number };
  /** Il peso del font (100–900). Opzionale: le composizioni salvate prima
   * dell'incarico 86 non lo portano, e restano valide identiche. */
  peso?: number;
  /** L'ombra della riga. Opzionale, stesso patto di retrocompatibilità. */
  ombra?: { colore: string; blur: number; offsetY: number };
  /** Il bordo (stroke) della riga. Opzionale, stesso patto. */
  bordo?: { colore: string; spessore: number };
}

/** La composizione completa: id, nome, righe. */
export interface Composizione {
  id: string;
  nome: string;
  righe: RigaComposizione[];
}

/** Limiti che una composizione rispetta. */
export const LIMITI = {
  rotazioneMin: -180,
  rotazioneMax: 180,
  offsetMin: -2000,
  offsetMax: 2000,
  righeMin: 1,
  righeMax: 10,
  testoMin: 1,
  testoMax: 200,
  fontSizeMin: 8,
  fontSizeMax: 400,
  pesoMin: 100,
  pesoMax: 900,
  ombraBlurMin: 0,
  ombraBlurMax: 100,
  ombraOffsetMin: -100,
  ombraOffsetMax: 100,
  bordoSpessoreMin: 0,
  bordoSpessoreMax: 40,
} as const;

/**
 * Valida una riga di composizione. Torna `null` se è valida, altrimenti il
 * motivo del rifiuto (una stringa leggibile per l'Admin).
 */
export const validaRiga = (riga: RigaComposizione): string | null => {
  if (!riga.testo || !riga.testo.trim()) return "testo vuoto";
  if (riga.testo.length > LIMITI.testoMax)
    return `testo troppo lungo (max ${LIMITI.testoMax})`;
  if (!riga.fontFamily) return "font mancante";
  if (!(riga.fontSize >= LIMITI.fontSizeMin && riga.fontSize <= LIMITI.fontSizeMax))
    return `fontSize fuori range (${LIMITI.fontSizeMin}–${LIMITI.fontSizeMax})`;
  if (
    riga.rotazione < LIMITI.rotazioneMin ||
    riga.rotazione > LIMITI.rotazioneMax
  )
    return `rotazione fuori range (${LIMITI.rotazioneMin}–${LIMITI.rotazioneMax})`;
  if (
    riga.offset.x < LIMITI.offsetMin ||
    riga.offset.x > LIMITI.offsetMax ||
    riga.offset.y < LIMITI.offsetMin ||
    riga.offset.y > LIMITI.offsetMax
  )
    return `offset fuori range (${LIMITI.offsetMin}–${LIMITI.offsetMax})`;
  if (riga.peso !== undefined && !(riga.peso >= LIMITI.pesoMin && riga.peso <= LIMITI.pesoMax))
    return `peso fuori range (${LIMITI.pesoMin}–${LIMITI.pesoMax})`;
  if (riga.ombra) {
    if (typeof riga.ombra.colore !== "string" || !riga.ombra.colore)
      return "ombra senza colore";
    if (!(riga.ombra.blur >= LIMITI.ombraBlurMin && riga.ombra.blur <= LIMITI.ombraBlurMax))
      return `ombra: blur fuori range (${LIMITI.ombraBlurMin}–${LIMITI.ombraBlurMax})`;
    if (
      riga.ombra.offsetY < LIMITI.ombraOffsetMin ||
      riga.ombra.offsetY > LIMITI.ombraOffsetMax
    )
      return `ombra: offsetY fuori range (${LIMITI.ombraOffsetMin}–${LIMITI.ombraOffsetMax})`;
  }
  if (riga.bordo) {
    if (typeof riga.bordo.colore !== "string" || !riga.bordo.colore)
      return "bordo senza colore";
    if (
      !(riga.bordo.spessore >= LIMITI.bordoSpessoreMin &&
        riga.bordo.spessore <= LIMITI.bordoSpessoreMax)
    )
      return `bordo: spessore fuori range (${LIMITI.bordoSpessoreMin}–${LIMITI.bordoSpessoreMax})`;
  }
  return null;
};

/**
 * Valida una composizione intera. Torna una lista di errori (vuota = valida).
 */
export const validaComposizione = (
  righe: readonly RigaComposizione[],
): string[] => {
  if (righe.length < LIMITI.righeMin) return ["nessuna riga"];
  if (righe.length > LIMITI.righeMax) return [`troppe righe (max ${LIMITI.righeMax})`];
  const errori: string[] = [];
  for (let i = 0; i < righe.length; i++) {
    const motivo = validaRiga(righe[i]);
    if (motivo) errori.push(`riga ${i + 1}: ${motivo}`);
  }
  return errori;
};

/**
 * Prova a leggere un JSON come lista di RigaComposizione. Torna `null` se il
 * JSON è rotto o non rispetta la forma — l'Admin mostra «JSON non valido» e
 * non crassa.
 */
export const leggiComposizione = (
  json: string,
): RigaComposizione[] | null => {
  try {
    const d = JSON.parse(json);
    if (!Array.isArray(d)) return null;
    return d
      .filter(
        (r: any) =>
          r &&
          typeof r.testo === "string" &&
          typeof r.fontFamily === "string" &&
          typeof r.fontSize === "number" &&
          typeof r.fill === "string" &&
          typeof r.rotazione === "number" &&
          r.offset &&
          typeof r.offset.x === "number" &&
          typeof r.offset.y === "number",
      )
      .map((r: any) => ({
        testo: r.testo,
        fontFamily: r.fontFamily,
        fontSize: r.fontSize,
        fill: r.fill,
        rotazione: r.rotazione,
        offset: { x: r.offset.x, y: r.offset.y },
        ...(typeof r.peso === "number" ? { peso: r.peso } : {}),
        ...(r.ombra && typeof r.ombra === "object"
          ? {
              ombra: {
                colore: String(r.ombra.colore ?? ""),
                blur: Number(r.ombra.blur ?? 0),
                offsetY: Number(r.ombra.offsetY ?? 0),
              },
            }
          : {}),
        ...(r.bordo && typeof r.bordo === "object"
          ? {
              bordo: {
                colore: String(r.bordo.colore ?? ""),
                spessore: Number(r.bordo.spessore ?? 0),
              },
            }
          : {}),
      }));
  } catch {
    return null;
  }
};

/**
 * La geometria di fabric: per ogni riga, left e top ASSOLUTI (sommando gli
 * offset alla posizione della prima riga) e l'angolo in gradi. La prima riga
 * sta a (0, 0) e le altre sono relative a lei.
 */
export interface GeometriaRiga {
  testo: string;
  fontFamily: string;
  fontSize: number;
  fill: string;
  left: number;
  top: number;
  angle: number;
  peso?: number;
  ombra?: { colore: string; blur: number; offsetY: number };
  bordo?: { colore: string; spessore: number };
}

export const geometriaComposizione = (
  righe: readonly RigaComposizione[],
  x0: number,
  y0: number,
): GeometriaRiga[] => {
  if (!righe.length) return [];
  const origine = righe[0];
  const deltaX = origine.offset.x;
  const deltaY = origine.offset.y;
  return righe.map((r) => ({
    testo: r.testo,
    fontFamily: r.fontFamily,
    fontSize: r.fontSize,
    fill: r.fill,
    left: x0 + (r.offset.x - deltaX),
    top: y0 + (r.offset.y - deltaY),
    angle: r.rotazione,
      ...(r.peso !== undefined ? { peso: r.peso } : {}),
    ...(r.ombra ? { ombra: r.ombra } : {}),
    ...(r.bordo ? { bordo: r.bordo } : {}),
  }));
};


/**
 * Il corpo dell'API dell'Admin (voce 277, tranche 2a): una composizione
 * viaggia come `{ righe: [...] }` — un OGGETTO, perché `validaJsonStile`
 * (giusto per i preset) rifiuta gli array e le stesse righe devono poter
 * stare in `text_style` accanto a preset e coppie. Torna le righe, o null
 * se il corpo non ha la forma — senza mai crassare.
 */
export const leggiRigheDaCorpo = (json: string): RigaComposizione[] | null => {
  try {
    const d: unknown = JSON.parse(json);
    if (!d || typeof d !== "object" || Array.isArray(d)) return null;
    const righe = (d as { righe?: unknown }).righe;
    if (!Array.isArray(righe)) return null;
    return leggiComposizione(JSON.stringify(righe));
  } catch {
    return null;
  }
};

/**
 * La riga di `text_style` con tipo «composizione» rivista per chi la deve
 * usare (pannello Testo, tabella Admin). `null` = riga rotta o non è una
 * composizione: chi riceve la salta e basta — il ripiego sul json rotto è
 * lo stesso delle voci 192/264, senza incidenti.
 */
export const composizioneDaRiga = (
  riga: { id?: unknown; nome?: unknown; json?: unknown } | null | undefined,
): Composizione | null => {
  if (!riga) return null;
  if (typeof riga.id !== "string" || !riga.id) return null;
  if (typeof riga.nome !== "string" || !riga.nome) return null;
  if (typeof riga.json !== "string") return null;
  const righe = leggiRigheDaCorpo(riga.json);
  if (!righe || righe.length === 0) return null;
  return { id: riga.id, nome: riga.nome, righe };
};
