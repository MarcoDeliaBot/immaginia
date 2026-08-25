// Voce 153 — AI canvas: l'AI che aiuta a comporre sulla tela mantenendo i livelli
export const voce = 153;
export const titolo = "AI canvas";
export const criterio =
  "Il nucleo dell'AI canvas (suggerisciPer, suggerimenti come livelli proposti da confermare) esiste E una superficie del prodotto lo importa: un suggeritore che nessuna interfaccia monta non aiuta nessuno a comporre";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { cercaImportatori } = await import("./lib-importatori.mjs");

  let modulo;
  try {
    modulo = await readFile("src/features/editor/utils/ai-canvas.ts", "utf8");
  } catch {
    return { esito: "rosso", prova: "src/features/editor/utils/ai-canvas.ts non esiste" };
  }
  const nucleo =
    modulo.includes("export function suggerisciPer") &&
    modulo.includes("SuggerimentoAI") &&
    modulo.includes("LivelloProposto");

  const superfici = await cercaImportatori("ai-canvas");
  if (nucleo && superfici.length > 0) {
    return {
      esito: "verde",
      prova: `ai-canvas.ts (suggerisciPer con LivelloProposto) montato da: ${superfici.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `ai-canvas.ts esiste (nucleo puro: ${nucleo} — suggerisciPer:82, LivelloProposto:31) ma ZERO componenti, pagine o rotte lo importano — è lo stesso orfano che tiene a terra la voce 148: importa magic-start (:13) e nessuno importa lui; l'AI genera immagini ma sulla tela non suggerisce niente`,
  };
};
