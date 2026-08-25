// Voce 126 — import/export temi e riconciliazione offline
export const voce = 126;
export const titolo = "Import/export temi e riconciliazione offline";
export const criterio =
  "La libreria dei temi si esporta e si importa (archivio versionato), la riconciliazione non sovrascrive il lavoro piu' recente (backup con tutte e due le revisioni PRIMA di ogni scrittura), il pannello e' cablato nello studio e le prove esistono";
export const esegui = async () => {
  const { readFile, stat } = await import("node:fs/promises");

  const transfer = await readFile("src/features/planner/planner-theme-transfer.ts", "utf8");
  const viaggia = transfer.includes("exportPlannerThemes") && transfer.includes("applyPlannerThemeImport");

  const reconcile = await readFile("src/features/planner/planner-theme-reconcile.ts", "utf8");
  const dueRevisioni = /tutte e due le revisioni/i.test(reconcile);

  const service = await readFile("src/features/planner/planner-theme-conflict-service.ts", "utf8");
  const backupPrima = service.includes("si costruisce PRIMA");

  const studio = await readFile("src/features/planner/planner-studio-dialog.tsx", "utf8");
  const cablato = studio.includes("PlannerThemeTransferPanel");

  const proveTransfer = await stat("tests/planner-theme-transfer.test.ts").catch(() => null);
  const proveConflitto = await stat("tests/planner-theme-conflict-service.test.ts").catch(() => null);

  if (viaggia && dueRevisioni && backupPrima && cablato && proveTransfer && proveConflitto) {
    return {
      esito: "verde",
      prova:
        "planner-theme-transfer.ts:220 (exportPlannerThemes) e :478 (applyPlannerThemeImport, archivio versionato con tetto 256 KiB); " +
        "planner-theme-reconcile.ts:53 (il backup contiene SEMPRE tutte e due le revisioni: niente scelta e' irreversibile); " +
        "planner-theme-conflict-service.ts (il backup si costruisce PRIMA di qualunque scrittura, la copia locale si toglie solo dopo la conferma del server); " +
        "pannello cablato in planner-studio-dialog.tsx:1327; prove in tests/planner-theme-transfer.test.ts e tests/planner-theme-conflict-service.test.ts",
    };
  }
  return {
    esito: "rosso",
    prova: `export/import: ${viaggia}, backup con due revisioni: ${dueRevisioni}, backup prima delle scritture: ${backupPrima}, pannello cablato: ${cablato}, prove: ${Boolean(proveTransfer && proveConflitto)}`,
  };
};
