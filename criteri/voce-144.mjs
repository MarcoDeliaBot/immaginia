// Voce 144 — Sei difetti di navigazione e scrittura nell'editor (A–F)
export const voce = 144;
export const titolo = "Sei difetti di navigazione e scrittura nell'editor";
export const criterio =
  "A: categoria «Blocchi» viva nel pannello Elementi; E: il dizionario italiano contiene i plurali della tranche (elettricisti); F: esiste una vista «tutti i formati» — finché F manca la voce resta aperta";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const { join } = await import("node:path");

  // A — la categoria «Blocchi» sta nel pannello Forme/Elementi con la sua vista
  const sidebar = await readFile(
    "src/features/editor/components/shape-sidebar.tsx",
    "utf8",
  );
  const aBlocchi =
    sidebar.includes('"shapes.cat.blocks"') &&
    sidebar.includes("<BlocksSection");

  // E — la tranche dei plurali è nel dizionario servito al correttore
  let ePlurali = false;
  let righeDict = 0;
  try {
    const dict = await readFile("public/dict/it.txt", "utf8");
    righeDict = dict.split("\n").length;
    ePlurali = dict.includes("\nelettricisti\n");
  } catch {
    ePlurali = false;
  }

  // F — una vista «tutti i formati» nell'editor. Il comando «campaign» del
  // command palette è un EXPORT multi-formato (voce 1b, campaign-export.ts),
  // non una vista: qui si cerca un componente che la monti davvero.
  const trovaVista = async (dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) {
        if (await trovaVista(p)) return true;
      } else if (/\.(ts|tsx)$/.test(e.name)) {
        const c = await readFile(p, "utf8");
        if (/tuttiIFormati|allFormatsView|vista.{0,10}tutti i formati/i.test(c))
          return true;
      }
    }
    return false;
  };
  const fVista = await trovaVista("src/features/editor/components");

  if (aBlocchi && ePlurali && fVista) {
    return {
      esito: "verde",
      prova: `shape-sidebar.tsx (categoria blocks + BlocksSection), dict/it.txt (${righeDict} righe, «elettricisti» presente), vista tutti-i-formati trovata`,
    };
  }
  return {
    esito: "rosso",
    prova: `A consegnata: ${aBlocchi} (shape-sidebar.tsx:857 categoria «blocks», :1579 monta BlocksSection); E tranche 1: ${ePlurali} (public/dict/it.txt, ${righeDict} righe, «elettricisti» c'è); F vista «tutti i formati»: ${fVista} — nessun componente la monta, il comando «campaign» (command-palette-shell.tsx:55) è solo l'export della voce 1b. Restano C (caret con font lazy/ridimensionamento/riapertura), E verbi, F`,
  };
};
