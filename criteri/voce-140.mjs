// Voce 140 — icone e adesivi animati con provenienza
export const voce = 140;
export const titolo = "Icone e adesivi animati con provenienza";
export const criterio =
  "oltre ai 4 movimenti dell'icona (ICON_MOTIONS in shape-sidebar.tsx) devono esistere i pezzi dichiarati mancanti: la velocità del movimento, il rispetto di «riduci movimento» nel motore delle animazioni e adesivi animati esterni con provenienza";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");

  const sidebar = await readFile("src/features/editor/components/shape-sidebar.tsx", "utf8");
  const movimenti = (sidebar.match(/animate\.loop\./g) ?? []).length;
  const tranche = sidebar.includes("ICON_MOTIONS") && movimenti >= 4;

  const motore = await readFile("src/features/editor/utils/animation.ts", "utf8");
  const velocita = /velocit|speed/i.test(motore) || /velocit|speed/i.test(sidebar);
  const riduci = /prefers-reduced-motion|reducedMotion/i.test(motore);

  const stickers = await readFile("src/features/editor/data/stickers.ts", "utf8");
  // ⚠️ Non /anim/i: pescherebbe la categoria «animali» (trappola del 24/8).
  const animatiEsterni =
    /lottie|\.gif|animated|animato|animazione/i.test(stickers) &&
    /licen|provenienza/i.test(stickers);

  if (tranche && velocita && riduci && animatiEsterni) {
    return { esito: "verde", prova: `ICON_MOTIONS (${movimenti} movimenti) + velocità + riduci movimento in animation.ts + adesivi animati con provenienza in stickers.ts` };
  }
  return {
    esito: "rosso",
    prova: tranche
      ? `i 4 movimenti ci sono (shape-sidebar.tsx:485 ICON_MOTIONS) ma velocità: ${velocita}, «riduci movimento» in animation.ts: ${riduci}, adesivi animati esterni: ${animatiEsterni} (stickers.ts dichiara la licenza MIT ma gli adesivi sono statici)`
      : "mancano perfino i 4 movimenti dell'icona in shape-sidebar.tsx",
  };
};
