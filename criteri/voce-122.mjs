// Voce 122 — chiudere test lunghi e Community autenticata
export const voce = 122;
export const titolo = "Chiudere test lunghi e Community autenticata";
export const criterio =
  "Il cancello raster permanente esiste (e2e/test-raster.mjs), qualcuno lo lancia, e le quattro basi in e2e/raster-basi hanno un consumatore";
export const esegui = async () => {
  const { readFile, readdir, stat } = await import("node:fs/promises");

  const basi = await readdir("e2e/raster-basi").catch(() => []);
  const png = basi.filter((f) => f.endsWith(".png"));

  const gate = await stat("e2e/test-raster.mjs").catch(() => null);
  if (!gate) {
    return {
      esito: "rosso",
      prova:
        `e2e/test-raster.mjs non esiste: il cancello e' nato il 17/8 (commit 663b89b0, con ${png.length} basi in e2e/raster-basi) ` +
        "ed e' stato rimosso con b7def10d («torna nella prossima sessione») senza mai tornare — le basi sono orfane; " +
        "l'altro residuo (E2E con database e due account reali) vuole un ramo Neon, decisione di Marco",
    };
  }

  // Il file c'e': deve anche essere agganciato — un cancello che nessuno lancia
  // non e' permanente.
  const pkg = await readFile("package.json", "utf8");
  const gruppi = await readFile("e2e/suite-groups.mjs", "utf8").catch(() => "");
  const agganciato = pkg.includes("test-raster") || gruppi.includes("test-raster");
  if (!agganciato) {
    return {
      esito: "rosso",
      prova: "e2e/test-raster.mjs esiste ma nessuno lo lancia: zero riferimenti in package.json e in e2e/suite-groups.mjs",
    };
  }
  return {
    esito: "verde",
    prova: `e2e/test-raster.mjs agganciato (package.json/suite-groups) con ${png.length} basi in e2e/raster-basi`,
  };
};
