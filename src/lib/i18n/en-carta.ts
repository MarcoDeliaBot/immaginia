// ── IL PEZZO DELLA CARTA (voce 56, lettera 495) ──
// Le chiavi del pannello Carta, in un pezzo separato per lo stesso motivo di
// en-diagram: il pannello è un chunk lazy, e le sue chiavi NON devono pagare
// l'apertura dell'editor. Chi lo usa registra il pezzo all'import del modulo
// lazy (pannello-carta.tsx).
export const enCarta = {
  "carta.titolo": "Printable paper",
  "carta.tipo": "Paper type",
  "carta.passo": "Step (mm)",
  "carta.applica": "Apply to page",
  "carta.applicata": "Paper applied: it fills the page, locked at the bottom.",
  "carta.quadretti": "Squared",
  "carta.puntinata": "Dotted",
  "carta.righe": "Lined",
  "carta.cornell": "Cornell",
  "carta.fonte": "Generators from incompetech.com/graphpaper · CC0 (public domain)",
} as const;
