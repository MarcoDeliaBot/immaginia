// Voce 9 — SDK plugin interno (permessi e sandbox) e workflow n8n esportabili
export const voce = 9;
export const titolo = "SDK plugin e workflow n8n";
export const criterio =
  "Le due meta': il giro n8n (template-factory.json + generatore + rotta /ingest) E l'SDK plugin con permessi e sandbox";
export const esegui = async () => {
  const { readFile, readdir, access } = await import("node:fs/promises");
  const esiste = (p) => access(p).then(() => true, () => false);
  const fabbrica = await esiste("n8n/template-factory.json");
  const generatore = await esiste("scripts/build-n8n-workflow.mjs");
  const rotte = await readFile("src/app/api/[[...route]]/templates.ts", "utf8");
  const ingest = rotte.includes('"/ingest"') || rotte.includes("'/ingest'");
  const metaN8n = fabbrica && generatore && ingest;

  const cartella = "src/features/editor/plugins";
  const files = (await readdir(cartella)).filter((f) => /\.(ts|tsx)$/.test(f));
  const conSandbox = [];
  for (const f of files) {
    const testo = await readFile(`${cartella}/${f}`, "utf8");
    if (/sandbox|permessi|permission/i.test(testo)) conSandbox.push(f);
  }
  const metaSdk = conSandbox.length > 0;

  if (metaN8n && metaSdk) {
    return {
      esito: "verde",
      prova: `n8n/template-factory.json + build-n8n-workflow.mjs + /ingest in templates.ts; sandbox/permessi in ${conSandbox.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `meta' n8n ${metaN8n ? "CHIUSA (n8n/template-factory.json, scripts/build-n8n-workflow.mjs, /ingest in templates.ts)" : `APERTA (fabbrica:${fabbrica}, generatore:${generatore}, ingest:${ingest})`}; meta' SDK APERTA: nei ${files.length} file di ${cartella} zero occorrenze di sandbox/permessi — il manifesto dei plugin e' interno, senza confini di sicurezza`,
  };
};
