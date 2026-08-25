// Voce 142 — Template professionali, community e contributori (programma integrale)
export const voce = 142;
export const titolo = "Template professionali, community e contributori";
export const criterio =
  "oltre alla base gia' viva (template incorporati e «Usa come modello» del layer social) esiste la pipeline dei contributori: una rotta con cui un utente propone un template per il catalogo ufficiale, con revisione — oggi il catalogo e' un elenco statico nel codice e la proposta non esiste";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");

  const builtin = await readFile("src/features/editor/data/builtin-templates.ts", "utf8");
  const nTemplate = (builtin.match(/^import \w+ from "\.\/templates\//gm) ?? []).length;
  const usaComeModello = (await readFile("src/features/social/use-template.ts", "utf8"))
    .includes("Usa come modello");

  // la pipeline dei contributori: una rotta API che accetta la proposta di un template
  const apiDir = "src/app/api/[[...route]]";
  let pipeline = [];
  for (const f of await readdir(apiDir)) {
    if (!f.endsWith(".ts")) continue;
    const testo = await readFile(`${apiDir}/${f}`, "utf8");
    if (/proponi.*template|template.*(proposta|candidatura|submission)|contributor/i.test(testo)) pipeline.push(f);
  }

  if (nTemplate > 0 && usaComeModello && pipeline.length > 0) {
    return { esito: "verde", prova: `${nTemplate} template incorporati + Usa come modello + pipeline contributori in ${pipeline[0]}` };
  }
  return {
    esito: "rosso",
    prova:
      `la base c'e': ${nTemplate} template incorporati (builtin-templates.ts, elenco statico nel codice) e «Usa come modello» (use-template.ts:1, ${usaComeModello}); ` +
      `la pipeline dei contributori no: nessuna delle rotte API accetta la proposta di un template per il catalogo (${pipeline.length} hit) — il programma community/contributori resta sulla carta (la tappa di prodotto e' misurata dalla voce 141, anch'essa rossa)`,
  };
};
