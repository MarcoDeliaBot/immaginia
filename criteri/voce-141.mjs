// Voce 141 — Template Studio e presentazioni ricche, senza pagine bianche
export const voce = 141;
export const titolo = "Template Studio e presentazioni ricche, senza pagine bianche";
export const criterio =
  "il catalogo arriva ai numeri della voce: almeno 60 layout riutilizzabili e 200 template modificabili — oggi si contano i template incorporati (builtin-templates.ts), i tipi di slide e gli stili del deck (deck.ts)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");

  const builtin = await readFile("src/features/editor/data/builtin-templates.ts", "utf8");
  const template = (builtin.match(/^import \w+ from "\.\/templates\//gm) ?? []).length;

  const deck = await readFile("src/features/editor/utils/deck.ts", "utf8");
  const tipiSlide = (deck.match(/"(title|content|section|closing|two-col|quote|stats)"/g) ?? [])
    .filter((v, i, a) => a.indexOf(v) === i).length;
  const stili = (deck.match(/"(corporate|vibrant|editorial)"/g) ?? [])
    .filter((v, i, a) => a.indexOf(v) === i).length;

  // I «layout» oggi sono la combinazione tipi × stili del deck: il massimo
  // di fogli diversi che una presentazione può produrre senza ripetersi.
  const layout = tipiSlide * stili;

  if (layout >= 60 && template >= 200) {
    return { esito: "verde", prova: `${layout} layout (${tipiSlide} tipi × ${stili} stili) e ${template} template incorporati` };
  }
  return {
    esito: "rosso",
    prova: `misurato: ${template} template incorporati (builtin-templates.ts), ${tipiSlide} tipi di slide × ${stili} stili = ${layout} layout (deck.ts:25,56) — la voce chiede ≥60 layout e ≥200 template`,
  };
};
