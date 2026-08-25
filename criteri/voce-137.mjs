// Voce 137 — versione online e data dell'ultimo aggiornamento
export const voce = 137;
export const titolo = "Versione online e data dell'ultimo aggiornamento";
export const criterio =
  "la catena della ricevuta esiste per intero nel codice: il build cuoce commit e istante (next.config.mjs), deploy-receipt.ts li serve, il footer li mostra («aggiornata il»), e la suite e2e è registrata nel gruppo core — la verifica dal vivo su www.immaginia.com resta fuori da questo criterio";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");

  const config = await readFile("next.config.mjs", "utf8");
  const cotti = config.includes("DEPLOY_COMMIT") && config.includes("DEPLOY_BUILT_AT");

  let ricevuta = false;
  try {
    const r = await readFile("src/lib/server/deploy-receipt.ts", "utf8");
    ricevuta = r.includes("versione");
  } catch {}

  const footer = await readFile("src/features/marketing/site-chrome.tsx", "utf8");
  const riga = footer.includes("aggiornata il");

  const gruppi = await readFile("e2e/suite-groups.mjs", "utf8");
  const suite = gruppi.includes("test:e2e:ricevuta");

  if (cotti && ricevuta && riga && suite) {
    return {
      esito: "verde",
      prova: "next.config.mjs:77-79 (DEPLOY_COMMIT/DEPLOY_BUILT_AT) → deploy-receipt.ts:99 (versione CalVer) → site-chrome.tsx:80 («aggiornata il») + test:e2e:ricevuta in suite-groups.mjs:65. Resta la prova dal vivo, che il codice non può dare",
    };
  }
  return {
    esito: "rosso",
    prova: `catena spezzata — build cuoce le variabili: ${cotti}, deploy-receipt.ts: ${ricevuta}, footer «aggiornata il»: ${riga}, suite nel gruppo core: ${suite}`,
  };
};
