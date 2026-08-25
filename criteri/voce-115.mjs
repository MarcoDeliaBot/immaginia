// Voce 115 — una diapositiva-immagine torna modificabile (import PowerPoint)
export const voce = 115;
export const titolo = "Una diapositiva-immagine torna modificabile";
export const criterio =
  "l'editor sa anche IMPORTARE un .pptx, non solo esportarlo — oggi savePptx/exportPagesToPptx esistono e nessun importer legge PowerPoint";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const exporters = await readFile("src/features/editor/utils/editor-exporters.ts", "utf8");
  const importers = await readFile("src/features/editor/utils/editor-layer-importers.ts", "utf8");

  const esporta = exporters.includes("savePptx") && exporters.includes("exportPagesToPptx");

  // un importer PPTX, ovunque viva dentro l'editor
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const importa = await promisify(execFile)("grep", [
    "-rliE", "import.*pptx|pptx.?import|loadPptx|fromPptx",
    "src/features/editor/utils", "src/features/editor/hooks",
  ]).then(
    (r) => r.stdout.split("\n").filter((f) => f && !/editor-exporters|pptx-export/.test(f)),
    () => [],
  );

  if (esporta && importa.length > 0) {
    return { esito: "verde", prova: `export (editor-exporters.ts) e import PPTX (${importa[0]}) entrambi presenti` };
  }
  return {
    esito: "rosso",
    prova:
      `l'export c'e' (editor-exporters.ts:265 savePptx → utils/pptx-export.ts con pptxgenjs: ${esporta}), ` +
      `l'import no: editor-layer-importers.ts legge SVG e PSD ma non nomina mai pptx, e nessun altro file dell'editor lo fa (${importa.length} hit) — chi arriva da PowerPoint non porta i suoi file`,
  };
};
