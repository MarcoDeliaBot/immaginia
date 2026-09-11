// ─────────────────────────────────────────────────────────────────────────────
// IL TEMPO DEL LETTORE MUSICA (voce 278, lettera 237) — regole pure.
//
// Nessun riferimento a React o al browser: formattare un secondo e decidere
// dove porta un salto sono decisioni, e le decisioni si provano con un array.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * I secondi in «m:ss», con i decimi troncati (non arrotondati): 65.7 non può
 * diventare «1:06», perché la barra direbbe una posizione e l'audio un'altra.
 * Un valore che non è un tempo (NaN, negativo, Infinity) torna a «0:00» —
 * l'inizio del brano è l'unico verso in cui sbagliare non costa a chi ascolta.
 */
export const formattaTempo = (secondi: number): string => {
  if (!Number.isFinite(secondi) || secondi < 0) return "0:00";
  const interi = Math.floor(secondi);
  const minuti = Math.floor(interi / 60);
  const restanti = interi % 60;
  return `${minuti}:${String(restanti).padStart(2, "0")}`;
};

/**
 * Dove porta il salto di `delta` secondi, restando DENTRO il brano: prima
 * dell'inizio è l'inizio, dopo la fine è la fine. Un valore spuro di
 * `currentTime` non deve poter mandare l'audio in un tempo che non esiste.
 */
export const salta = (
  currentTime: number,
  duration: number,
  delta: number,
): number => {
  // Un brano senza metadati (duration NaN: stream senza Content-Length) non
  // ha un tetto noto: resta il pavimento, e l'audio deciderà da solo ciò che
  // gli spetta — un NaN su currentTime sarebbe un no-op silenzioso.
  if (!Number.isFinite(duration)) return Math.max(0, currentTime + delta);
  return Math.min(duration, Math.max(0, currentTime + delta));
};
