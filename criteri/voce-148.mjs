// Voce 148 — Magic Start: dal foglio bianco a una prima proposta
export const voce = 148;
export const titolo = "Magic Start";
export const criterio =
  "Il nucleo di Magic Start esiste E una superficie del prodotto (componente, pagina o rotta) lo importa: un modulo puro che nessuna interfaccia monta lascia l'utente sulle pagine bianche";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { cercaImportatori } = await import("./lib-importatori.mjs");

  let modulo;
  try {
    modulo = await readFile("src/features/editor/utils/magic-start.ts", "utf8");
  } catch {
    return { esito: "rosso", prova: "src/features/editor/utils/magic-start.ts non esiste" };
  }
  const nucleo =
    modulo.includes("ScelteMagicStart") && modulo.includes("OggettoProposto");

  const superfici = await cercaImportatori("magic-start");
  if (nucleo && superfici.length > 0) {
    return {
      esito: "verde",
      prova: `magic-start.ts (nucleo puro con ScelteMagicStart/OggettoProposto) montato da: ${superfici.join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `magic-start.ts esiste (192 righe, nucleo puro: ${nucleo}) ma nessun componente, pagina o rotta lo importa — l'unico importatore è utils/ai-canvas.ts:13, a sua volta orfano: chi apre l'editor parte ancora dalle pagine bianche`,
  };
};
