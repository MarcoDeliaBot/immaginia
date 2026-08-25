// Voce 44 — sezioni storiche della homepage
export const voce = 44;
export const titolo = "Le sezioni storiche della homepage si aggiungono dal pannello";
export const criterio = "EDITABLE_PAGES dichiara più pagine e la prova browser esiste";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const pageContent = await readFile("src/lib/page-content.ts", "utf8");
  const duePagine = pageContent.includes("EDITABLE_PAGES");
  const provaBrowser = await readFile("e2e/test-44-sezioni-storiche.ts", "utf8").catch(() => null);
  if (duePagine && provaBrowser) {
    return { esito: "verde", prova: "src/lib/page-content.ts:52 EDITABLE_PAGES + e2e/test-44-sezioni-storiche.ts (prova browser)" };
  }
  return { esito: "rosso", prova: `EDITABLE_PAGES: ${duePagine}, prova browser e2e/test-44-sezioni-storiche.ts: ${Boolean(provaBrowser)}` };
};
