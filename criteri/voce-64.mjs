// Voce 64 — l'OCR riconosce anche il font originale (chiesta il 29/7).
// La funzione è in produzione e consegna metà del valore: il blocco estratto
// (MagicLayerBlock in src/lib/magic-layers.ts) porta testo, posizione,
// dimensioni e COLORE — ma nessun campo per il carattere. Un testo riestratto
// col font sbagliato va rifatto a mano. Il criterio guarda la struttura dati:
// finché il blocco non trasporta un fontFamily, l'editor non può riceverlo.
export const voce = 64;
export const titolo = "L'OCR riconosce anche il font originale";
export const criterio =
  "la filiera OCR (magic-layers/ocr-engine/paddle-ocr) stima e trasporta il font del testo estratto (campo fontFamily nei blocchi)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const moduli = [
    "src/lib/magic-layers.ts",
    "src/lib/ocr-engine.ts",
    "src/lib/paddle-ocr.ts",
  ];
  const conFont = [];
  for (const m of moduli) {
    const testo = await readFile(m, "utf8");
    if (/fontFamily/.test(testo)) conFont.push(m);
  }
  if (conFont.includes("src/lib/magic-layers.ts")) {
    return {
      esito: "verde",
      prova: `il font viaggia nella filiera OCR: fontFamily in ${conFont.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `MagicLayerBlock (src/lib/magic-layers.ts:15) porta text, x, y, w, h, color — nessun campo font; «fontFamily» non compare in nessuno dei tre moduli della filiera OCR (${moduli.join(", ")}): il carattere originale non viene né stimato né trasportato`,
  };
};
