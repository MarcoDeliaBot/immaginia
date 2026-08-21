// ==========================================================================
// IL NOME DEL COLORE, IN PAROLE — «bianco», non «#FFFFFF»
// ==========================================================================
// Serve alla riga chiusa del pannello proprieta': accanto a «Colore
// riempimento» compare il valore, e il valore deve essere una parola che si
// legge di sfuggita. Un codice esadecimale non e' un colore per chi guarda:
// e' un numero da decifrare, ed e' esattamente il gergo che la regola 11
// vieta.
//
// Prima si cercano i colori della tavolozza di Immaginia — quelli hanno un
// nome scelto. Per tutti gli altri il nome si CALCOLA dalla tinta, cosi' un
// colore preso col contagocce da una fotografia dice comunque «verde
// chiaro» invece di «#8FD694».
//
// Sta in `catalogs/` perche' e' una tabella di dati: i codici scritti qui
// dentro sono l'ELENCO DEI COLORI, non lo stile della pagina.
// ==========================================================================

/** I colori con un nome scelto: la tavolozza del pannello e quella dei bordi. */
const NOMI_SCELTI: Record<string, string> = {
  "#ffffff": "bianco",
  "#000000": "nero",
  "#1a1533": "blu notte",
  "#7c3aed": "viola",
  "#ffb13d": "arancione",
  "#c026d3": "fucsia",
  "#2bc48a": "verde",
  "#ef4444": "rosso",
  "#3b82f6": "azzurro",
  "#94a3b8": "grigio",
};

/** Le tinte, in ordine di gradi sulla ruota dei colori. */
const TINTE: [number, string][] = [
  [15, "rosso"],
  [45, "arancione"],
  [70, "giallo"],
  [160, "verde"],
  [200, "verde acqua"],
  [240, "azzurro"],
  [265, "blu"],
  [290, "viola"],
  [330, "fucsia"],
  [360, "rosso"],
];

/** Da qualsiasi scrittura del colore ai tre numeri. `null` se non si capisce. */
const aRgb = (css: string): [number, number, number] | null => {
  const testo = css.trim().toLowerCase();

  const rgb = testo.match(
    /^rgba?\(\s*([0-9.]+)[\s,]+([0-9.]+)[\s,]+([0-9.]+)/,
  );
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];

  let esa = testo.startsWith("#") ? testo.slice(1) : "";
  if (esa.length === 3 || esa.length === 4) {
    esa = esa
      .slice(0, 3)
      .split("")
      .map((c) => c + c)
      .join("");
  }
  if (esa.length === 8) esa = esa.slice(0, 6);
  if (esa.length !== 6 || /[^0-9a-f]/.test(esa)) return null;
  return [
    parseInt(esa.slice(0, 2), 16),
    parseInt(esa.slice(2, 4), 16),
    parseInt(esa.slice(4, 6), 16),
  ];
};

/**
 * Il nome in parole del colore, o stringa vuota se non si riesce a leggere.
 *
 * ⚠️ Vuota e non «sconosciuto»: la riga chiusa mostra il valore solo quando
 * ha qualcosa da dire. Una parola inventata accanto al titolo sarebbe
 * peggio del silenzio.
 */
export const nomeColore = (css?: string | null): string => {
  if (!css) return "";
  const rgb = aRgb(css);
  if (!rgb) return "";
  const [r, g, b] = rgb;

  const chiave = `#${[r, g, b]
    .map((n) => Math.round(n).toString(16).padStart(2, "0"))
    .join("")}`;
  const scelto = NOMI_SCELTI[chiave];
  if (scelto) return scelto;

  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const luce = (max + min) / 2;
  const delta = max - min;

  // Senza tinta: e' un grigio, e il nome lo dice la sola luminosita'.
  if (delta < 0.08) {
    if (luce > 0.94) return "bianco";
    if (luce > 0.7) return "grigio chiaro";
    if (luce > 0.32) return "grigio";
    if (luce > 0.08) return "grigio scuro";
    return "nero";
  }

  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  let gradi: number;
  if (max === rn) gradi = ((gn - bn) / delta) % 6;
  else if (max === gn) gradi = (bn - rn) / delta + 2;
  else gradi = (rn - gn) / delta + 4;
  gradi = (gradi * 60 + 360) % 360;

  const tinta = TINTE.find(([limite]) => gradi < limite)?.[1] ?? "rosso";
  if (luce > 0.78) return `${tinta} chiaro`;
  if (luce < 0.24) return `${tinta} scuro`;
  return tinta;
};
