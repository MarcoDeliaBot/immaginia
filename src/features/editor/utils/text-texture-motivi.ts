import { parametriMotivo, type TextTexture } from "@/features/editor/utils/text-effects";

// ─────────────────────────────────────────────────────────────────────────────
// IL DISEGNO DEI MOTIVI (voce 62, 8/8) — e perché sta in un file suo.
//
// Non è organizzazione: è **budget**. Tenendolo dentro `text-effects.ts` il
// «Peso totale per aprire l'editor» saliva a 1.678.813 su 1.676.000 — sforato
// di 2.813 byte. Il tetto non si alza: si paga il posto.
//
// E il posto qui si paga bene, perché questo codice serve **solo a chi applica
// una texture**: chi apre l'editor e non la usa non lo scarica affatto. Arriva
// con un `import()` alla prima applicazione, come il motore della penna Bézier
// e i 77 generatori di carta della voce 56.
//
// ⚠️ Conseguenza dichiarata: `applyTextTexture` è **asincrona** e nessuno la
// aspetta. Su un progetto che si riapre con una texture il testo compare a
// tinta unita per un lampo e poi si riempie. È il prezzo del caricamento
// differito, ed è preferibile a far pagare questi byte a tutti.
// ─────────────────────────────────────────────────────────────────────────────

/** Il quadratino che si ripete dentro le lettere. Vuole un browser. */
export const creaMotivo = (
  tipo: TextTexture,
  base: string,
  inchiostro: string,
  scala = 1,
): HTMLCanvasElement | null => {
  if (typeof document === "undefined") return null;
  const { lato, passo, spessore } = parametriMotivo(tipo, scala);
  const tela = document.createElement("canvas");
  tela.width = lato;
  tela.height = lato;
  const ctx = tela.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, lato, lato);
  ctx.fillStyle = ctx.strokeStyle = inchiostro;
  ctx.lineWidth = spessore;
  if (tipo === "righe") {
    // due tratti fuori bordo perché il motivo combaci quando si ripete
    for (let i = -lato; i < lato * 2; i += passo) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + lato, lato);
      ctx.stroke();
    }
  } else if (tipo === "quadretti") {
    for (let i = 0; i < lato; i += passo) {
      ctx.fillRect(i, 0, spessore, lato);
      ctx.fillRect(0, i, lato, spessore);
    }
  } else {
    // Puntini e grana stanno sulla STESSA griglia: cambia solo la forma della
    // cella (tonda o quadra) e il fatto che la grana ne salti alcune.
    // ⚠️ Il salto è REGOLARE, non casuale: `Math.random()` darebbe una grana
    // diversa a ogni ridisegno, cioè un testo che «formicola» mentre lo si
    // sposta. Dipende solo dalla posizione.
    const tondo = tipo === "puntini";
    for (let x = 0; x < lato; x += passo)
      for (let y = 0; y < lato; y += passo) {
        if (!tondo && ((x * 7 + y * 13) | 0) % 5 >= 2) continue;
        if (tondo) {
          ctx.beginPath();
          ctx.arc(x + passo / 2, y + passo / 2, spessore, 0, 6.284);
          ctx.fill();
        } else ctx.fillRect(x, y, spessore, spessore);
      }
  }
  return tela;
};
