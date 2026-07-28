// ─────────────────────────────────────────────────────────────────────────────
// I COLORI DEL BRAND, DA SOLI (28/7 — separati dal resto del kit).
//
// Perché un file a parte: l'editor ha bisogno **solo** di questi per disegnare
// la fila «Il tuo brand» nel selettore, mentre nome, logo, caratteri e contatti
// servono alla sola pagina. Tenendoli insieme, il pacchetto iniziale
// dell'editor si portava dietro anche la parte che non usa — e ha superato il
// budget bloccante di 115 byte.
//
// Non ho alzato il tetto: la regola del progetto è che una funzione nuova paga
// il suo posto. Centoquindici byte sono pochi, ma un tetto che si alza ogni
// volta che si sfora smette di essere un tetto.
// ─────────────────────────────────────────────────────────────────────────────

export const MAX_COLORI = 8;

export const normalizzaColore = (grezzo: string): string | null => {
  const testo = (grezzo ?? "").trim().toLowerCase();
  if (!testo) return null;

  const rgb = testo.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*[\d.]+\s*)?\)$/,
  );
  if (rgb) {
    const canali = [rgb[1], rgb[2], rgb[3]].map((n) => Number(n));
    // Fuori scala non si "aggiusta" in silenzio: `rgb(300,0,0)` non è un rosso
    // più intenso, è un errore di chi lo ha scritto, e va detto.
    if (canali.some((n) => n > 255)) return null;
    return `#${canali.map((n) => n.toString(16).padStart(2, "0")).join("")}`;
  }

  const esa = testo.replace(/^#/, "");
  if (/^[0-9a-f]{3}$/.test(esa)) {
    return `#${esa
      .split("")
      .map((c) => c + c)
      .join("")}`;
  }
  if (/^[0-9a-f]{6}$/.test(esa)) return `#${esa}`;
  return null;
};

/**
 * La tavolozza ripulita: colori validi, senza doppioni, al massimo otto.
 * L'ordine di inserimento è conservato — è l'ordine in cui compariranno
 * nell'editor, e riordinarlo da soli sarebbe una sorpresa.
 */
export const normalizzaTavolozza = (grezzi: unknown): string[] => {
  if (!Array.isArray(grezzi)) return [];
  const visti = new Set<string>();
  const fuori: string[] = [];
  for (const voce of grezzi) {
    if (typeof voce !== "string") continue;
    const colore = normalizzaColore(voce);
    if (!colore || visti.has(colore)) continue;
    visti.add(colore);
    fuori.push(colore);
    if (fuori.length >= MAX_COLORI) break;
  }
  return fuori;
};
