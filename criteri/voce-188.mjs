// Voce 188 — la libreria delle forme, da 8 a oltre 40
export const voce = 188;
export const titolo = "La libreria delle forme, da 8 a oltre 40";
export const criterio =
  "BASE_FRAMES in frame-shapes.ts conta piu' di 40 forme (le lettere A-Z e le cifre non contano: sono gia' le 36 di frame-letters.json)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile("src/features/editor/utils/frame-shapes.ts", "utf8");
  const blocco = src.match(/BASE_FRAMES: FrameDef\[\] = \[([\s\S]*?)\];/);
  if (!blocco) {
    return { esito: "rosso", prova: "BASE_FRAMES non trovato in frame-shapes.ts: la libreria e' cambiata forma, criterio da riscrivere" };
  }
  const forme = (blocco[1].match(/\{ id: "/g) ?? []).length;
  if (forme > 40) {
    return { esito: "verde", prova: `frame-shapes.ts — BASE_FRAMES conta ${forme} forme (> 40)` };
  }
  return {
    esito: "rosso",
    prova: `frame-shapes.ts:66 — BASE_FRAMES conta ${forme} forme (circle, rounded, blob, brush, arch, star, heart, hexagon): l'obiettivo e' oltre 40, e la strada LidoJS resta bloccata dalla licenza assente (regola 7)`,
  };
};
