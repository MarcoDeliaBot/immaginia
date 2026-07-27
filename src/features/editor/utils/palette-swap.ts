// ─────────────────────────────────────────────────────────────────────────────
// RICOLORARE TUTTO IL DISEGNO IN UN CLIC (27/7, voce C5).
//
// Si cambia la tavolozza e l'intero documento la segue. Da noi si ricoloravaå
// un oggetto per volta: su un disegno da venti elementi è la differenza fra un
// minuto e un quarto d'ora, ed è il motivo per cui in Visme quella funzione si
// chiama «Theme Colors» e sta in cima alla barra.
//
// ── IL PROBLEMA VERO: LO STESSO COLORE SCRITTO IN QUATTRO MODI ──
// Nel JSON di un progetto lo stesso nero compare come `#000`, `#000000`,
// `rgb(0,0,0)` e `rgba(0,0,0,1)`. Senza normalizzare, la tavolozza mostrerebbe
// quattro voci per un colore solo, e cambiandone una il disegno resterebbe a
// chiazze — il difetto più fastidioso possibile, perché sembra che il comando
// funzioni «a metà».
//
// Quindi tutto passa da `normalizeColor`, e la mappa di sostituzione lavora
// sulle forme normalizzate.
//
// ── L'ALTRA COSA CHE SI SBAGLIA: LA TRASPARENZA ──
// `transparent`, `none` e le stringhe vuote NON sono colori: sono l'assenza di
// colore. Metterle in tavolozza e poi sostituirle riempirebbe di colore forme
// che l'utente aveva lasciato vuote di proposito.
//
// ── PERCHÉ IN ORDINE DI USO ──
// La tavolozza si ordina per quante volte un colore compare. Serve a due cose:
// l'elenco comincia dai colori che *fanno* il disegno invece che da quello di
// un bordo dimenticato, e l'abbinamento automatico può accoppiare il colore
// dominante col dominante della tavolozza nuova.
// ─────────────────────────────────────────────────────────────────────────────

/** I campi di un oggetto Fabric che contengono un colore. */
const CAMPI_COLORE = [
  "fill",
  "stroke",
  "backgroundColor",
  "textBackgroundColor",
  "effectBaseFill",
] as const;

const VUOTI = new Set(["", "transparent", "none", "rgba(0,0,0,0)"]);

/**
 * La stessa forma per lo stesso colore.
 *
 * Torna `null` per ciò che non è un colore: l'assenza di colore va lasciata
 * stare, non ricolorata.
 */
export const normalizeColor = (valore: unknown): string | null => {
  if (typeof valore !== "string") return null;
  const testo = valore.trim().toLowerCase();
  if (!testo || VUOTI.has(testo.replace(/\s+/g, ""))) return null;

  const esa = testo.match(/^#([0-9a-f]{3,8})$/);
  if (esa) {
    const c = esa[1];
    if (c.length === 3) return `#${c[0]}${c[0]}${c[1]}${c[1]}${c[2]}${c[2]}`;
    if (c.length === 4) return `#${c[0]}${c[0]}${c[1]}${c[1]}${c[2]}${c[2]}`;
    if (c.length === 6) return `#${c}`;
    // Otto cifre: le ultime due sono l'opacità. Se è zero è trasparente, e
    // trasparente non è un colore.
    if (c.length === 8) return c.slice(6) === "00" ? null : `#${c.slice(0, 6)}`;
    return null;
  }

  const rgb = testo.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/,
  );
  if (rgb) {
    if (rgb[4] !== undefined && Number(rgb[4]) === 0) return null;
    const due = (n: string) =>
      Math.max(0, Math.min(255, Math.round(Number(n))))
        .toString(16)
        .padStart(2, "0");
    return `#${due(rgb[1])}${due(rgb[2])}${due(rgb[3])}`;
  }

  // Nomi CSS e gradienti: non si toccano. Un gradiente è un oggetto, non una
  // stringa, e ricolorarlo a tentoni darebbe risultati peggiori del non farlo.
  return null;
};

export interface ColorUse {
  color: string;
  count: number;
}

/**
 * I colori del disegno, dal più usato al meno usato.
 *
 * `count` conta le occorrenze, non gli oggetti: una forma con riempimento e
 * bordo dello stesso colore lo conta due volte, ed è giusto — è quanto quel
 * colore *pesa* nell'aspetto del disegno.
 */
export const extractPalette = (albero: unknown): ColorUse[] => {
  const conta = new Map<string, number>();
  const visita = (nodo: unknown) => {
    if (Array.isArray(nodo)) {
      for (const figlio of nodo) visita(figlio);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    for (const campo of CAMPI_COLORE) {
      const colore = normalizeColor(record[campo]);
      if (colore) conta.set(colore, (conta.get(colore) ?? 0) + 1);
    }
    for (const valore of Object.values(record)) {
      if (valore && typeof valore === "object") visita(valore);
    }
  };
  visita(albero);
  return [...conta.entries()]
    .map(([color, count]) => ({ color, count }))
    // A parità di uso, ordine alfabetico: senza, due esecuzioni sullo stesso
    // disegno potrebbero dare due ordini diversi e la tavolozza «ballerebbe».
    .sort((a, b) => b.count - a.count || a.color.localeCompare(b.color));
};

/**
 * Applica una nuova tavolozza. Torna quante sostituzioni ha fatto.
 *
 * La mappa è da colore normalizzato a colore nuovo: chi chiama la costruisce
 * dalla tavolozza mostrata all'utente, quindi le chiavi combaciano sempre.
 */
export const applyPalette = (
  albero: unknown,
  mappa: Readonly<Record<string, string>>,
): number => {
  let fatte = 0;
  const visita = (nodo: unknown) => {
    if (Array.isArray(nodo)) {
      for (const figlio of nodo) visita(figlio);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    for (const campo of CAMPI_COLORE) {
      const colore = normalizeColor(record[campo]);
      if (colore && mappa[colore]) {
        record[campo] = mappa[colore];
        fatte++;
      }
    }
    for (const valore of Object.values(record)) {
      if (valore && typeof valore === "object") visita(valore);
    }
  };
  visita(albero);
  return fatte;
};

/**
 * Abbina la tavolozza vecchia a quella nuova, in ordine di uso.
 *
 * Il colore più usato del disegno prende il primo della tavolozza nuova. È la
 * scelta che dà il risultato più prevedibile: chi sceglie una tavolozza si
 * aspetta che il suo colore principale diventi il colore principale.
 *
 * Se la tavolozza nuova è più corta, si ricomincia da capo invece di lasciare
 * indietro dei colori: un disegno mezzo ricolorato è peggio di uno ricolorato
 * con una ripetizione.
 */
export const matchPalette = (
  attuale: readonly ColorUse[],
  nuova: readonly string[],
): Record<string, string> => {
  const mappa: Record<string, string> = {};
  if (!nuova.length) return mappa;
  attuale.forEach((uso, i) => {
    mappa[uso.color] = nuova[i % nuova.length];
  });
  return mappa;
};
