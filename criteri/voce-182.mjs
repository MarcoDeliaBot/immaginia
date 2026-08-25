// Voce 182 — il registro delle corse di pubblicazione
export const voce = 182;
export const titolo = "Il registro delle corse di pubblicazione";
export const criterio = "Il generatore di report esiste, redige le credenziali con SCHEMI espliciti, e classifica";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const reportPath = "scripts/local-linux/publish-run-report.mjs";
  try {
    const report = await readFile(reportPath, "utf8");
    // ⚠️ AND, non OR: il criterio 182 era verde per costruzione perché un OR
    // con [NASCOSTO] passava anche senza redigiTesto. Vista rossa il 24/8.
    const redige = report.includes("redigiTesto") && report.includes("SCHEMI");
    const classifica = report.includes("classificaCorsa");
    const rotazione = report.includes("MAX_LOG_TENUTI");
    if (redige && classifica && rotazione) {
      return { esito: "verde", prova: `${reportPath}: redigiTesto con SCHEMI (AND non OR) + classificaCorsa + MAX_LOG_TENUTI` };
    }
    return { esito: "rosso", prova: `redige: ${redige}, classifica: ${classifica}, rotazione: ${rotazione}` };
  } catch {
    return { esito: "grigio", prova: `${reportPath} non trovato` };
  }
};
