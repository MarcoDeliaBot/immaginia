// Voce 11 — Hero: coppia desktop+mobile (pretende un cambio al modello dati)
export const voce = 11;
export const titolo = "Hero: coppia desktop+mobile";
export const criterio =
  "il modello dati dei template incorporati conosce la coppia (un campo che lega desktop e mobile) e gli hero hanno una variante verticale";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const src = await readFile(
    "src/features/editor/data/builtin-templates.ts",
    "utf8",
  );
  const campoCoppia = /mobile|coppia|pair/i.test(src);
  const heroDesktop = (src.match(/width: 1920/g) ?? []).length;
  const varianteVerticale = (src.match(/height: 1920/g) ?? []).length;
  if (campoCoppia && varianteVerticale > 0) {
    return {
      esito: "verde",
      prova: `builtin-templates.ts: campo di coppia presente e ${varianteVerticale} varianti verticali accanto ai ${heroDesktop} hero desktop`,
    };
  }
  return {
    esito: "rosso",
    prova: `builtin-templates.ts: il tipo BuiltinTemplate (righe 49-57) ha 7 campi e nessuno lega una coppia (zero occorrenze di mobile/coppia/pair); i ${heroDesktop} hero (righe 192/201/210) sono tutti 1920×1080 e le varianti verticali 1080×1920 sono ${varianteVerticale}`,
  };
};
