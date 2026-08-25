// Voce 176 — riordino del pannello Elementi: Numeri consegnati, blocchi sotto i Testi no
export const voce = 176;
export const titolo = "Riordino del pannello Elementi";
export const criterio =
  "I Numeri hanno categoria e chiave tradotta (fatto); la voce resta aperta finché i blocchi non passano sotto il pannello Testi";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const shapes = await readFile("src/features/editor/components/shape-sidebar.tsx", "utf8");
  const testi = await readFile("src/features/editor/components/text-sidebar.tsx", "utf8");
  // Parte consegnata: la categoria «Numeri» con chiave tradotta ovunque.
  const numeriCategoria = shapes.includes('k: "numbers"') && shapes.includes("shapes.cat.numbers");
  const fileLingue = (await readdir("src/lib/i18n")).filter((f) => /^[a-z]{2}(-[a-z]+)?\.ts$/.test(f));
  let lingueConChiave = 0;
  for (const f of fileLingue) {
    const t = await readFile(`src/lib/i18n/${f}`, "utf8");
    if (t.includes("shapes.cat.numbers")) lingueConChiave += 1;
  }
  // Parte restante: i blocchi devono stare sotto i Testi, non più come
  // categoria del pannello Elementi.
  const blocchiInElementi = shapes.includes('k: "blocks"');
  const blocchiNeiTesti = /[Bb]locks/.test(testi);
  if (numeriCategoria && lingueConChiave >= 30 && !blocchiInElementi && blocchiNeiTesti) {
    return {
      esito: "verde",
      prova: `Numeri: shape-sidebar.tsx (k: "numbers") + chiave in ${lingueConChiave} lingue; blocchi spostati sotto i Testi (text-sidebar.tsx)`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `parte consegnata OK — categoria Numeri a shape-sidebar.tsx:860, chiave shapes.cat.numbers in ${lingueConChiave} file i18n; ` +
      `parte restante NO — i blocchi sono ancora una categoria di Elementi (shape-sidebar.tsx:857, k: "blocks") e text-sidebar.tsx non li nomina (blocchiNeiTesti: ${blocchiNeiTesti})`,
  };
};
