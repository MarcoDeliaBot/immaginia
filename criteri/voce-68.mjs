// Voce 68 — il gemello si verifica senza aprire il browser.
// L'ostacolo dichiarato insormontabile («può farlo solo Marco, dal browser»)
// era già risolto il 2/8: *Protection Bypass for Automation* è gratuito sul
// piano Hobby e passa dall'intestazione `x-vercel-protection-bypass`.
// Oggi verifica-deploy.mjs interroga /api/health SOLO in produzione; del
// bypass per il gemello restano zero occorrenze nel codice (solo una citazione
// in docs/DOVE-SIAMO.md). Il criterio cerca uno script che usi il bypass.
export const voce = 68;
export const titolo = "Il gemello si verifica senza aprire il browser";
export const criterio =
  "uno script in scripts/ o e2e/ raggiunge il sito di prova con x-vercel-protection-bypass (o VERCEL_AUTOMATION_BYPASS_SECRET) e legge /api/health";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const file = [];
  for (const dir of ["scripts", "e2e"]) {
    for (const f of await readdir(dir, { recursive: true })) {
      if (/\.(mjs|mts|ts|js)$/.test(f) || !f.includes(".")) file.push(`${dir}/${f}`);
    }
  }
  const conBypass = [];
  for (const f of file) {
    let testo;
    try {
      testo = await readFile(f, "utf8");
    } catch {
      continue; // cartelle o file non leggibili
    }
    if (/x-vercel-protection-bypass|VERCEL_AUTOMATION_BYPASS/i.test(testo)) {
      conBypass.push(f);
    }
  }
  if (conBypass.length > 0) {
    return {
      esito: "verde",
      prova: `il bypass di protezione è usato in: ${conBypass.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `zero occorrenze di x-vercel-protection-bypass/VERCEL_AUTOMATION_BYPASS nei ${file.length} file di scripts/ ed e2e/; scripts/local-linux/verifica-deploy.mjs legge /api/health ma solo dalla produzione — il gemello resta verificabile solo a mano dal browser`,
  };
};
