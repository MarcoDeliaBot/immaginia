// ─────────────────────────────────────────────────────────────────────────────
// GLI STILI PER CARATTERE, SENZA UNA PROPRIETÀ (voce 310 — incarico 238).
//
// Fabric tiene gli stili di testo come {riga: {carattere: {…}}}. Il tasto
// Sottolineato legge e scrive la proprietà dell'OGGETTO, ma Fabric 5.3 dà
// precedenza allo stile del carattere: se nei caratteri resta `underline`,
// il testo è sottolineato anche col tasto che dice OFF. Questa funzione toglie
// una proprietà da OGNI carattere e conserva tutto il resto intatto.
//
// Pura: niente fabric, niente canvas — una mappa in, una mappa fuori.
// Prova: tests/testo-stili-310.test.ts.
// ─────────────────────────────────────────────────────────────────────────────

export type StiliTesto = Record<string, Record<string, Record<string, unknown>>>;

export const stiliSenza = (
  styles: unknown,
  proprieta: string,
): StiliTesto => {
  const risultato: StiliTesto = {};
  if (typeof styles !== "object" || styles === null) return risultato;
  for (const [riga, caratteri] of Object.entries(
    styles as Record<string, unknown>,
  )) {
    if (typeof caratteri !== "object" || caratteri === null) continue;
    const rigaPulita: Record<string, Record<string, unknown>> = {};
    for (const [carattere, stile] of Object.entries(
      caratteri as Record<string, unknown>,
    )) {
      if (typeof stile !== "object" || stile === null) {
        // non è un oggetto stile: si conserva com'è, qui non si butta nulla
        rigaPulita[carattere] = stile as Record<string, unknown>;
        continue;
      }
      const { [proprieta]: _via, ...resto } = stile as Record<string, unknown>;
      rigaPulita[carattere] = resto;
    }
    risultato[riga] = rigaPulita;
  }
  return risultato;
};
