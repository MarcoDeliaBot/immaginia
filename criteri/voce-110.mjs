// Voce 110 — qualità verificabile del preset Render 3D
export const voce = 110;
export const titolo = "Qualità verificabile del preset Render 3D";
export const criterio =
  "esiste un banco di prova fisso: scene immutabili, i criteri di giudizio (geometria, materiali, luce, profondità, fedeltà, proporzioni del soggetto, misure dell'immagine) e un'impronta degli assi che rifiuta i confronti non confrontabili";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const rigaDi = (testo, ago) => {
    const i = testo.indexOf(ago);
    return i < 0 ? null : testo.slice(0, i).split("\n").length;
  };
  const banco = await readFile("src/lib/banco-render-3d.ts", "utf8").catch(() => null);
  if (banco === null) {
    return { esito: "rosso", prova: "src/lib/banco-render-3d.ts non esiste: nessun banco di prova del preset" };
  }
  const rScene = rigaDi(banco, "export const SCENE_RENDER_3D");
  const criteri = ["geometria", "materiali", "luce", "profondita", "fedelta", "proporzioni-soggetto", "misure-immagine"];
  const mancanti = criteri.filter((c) => !banco.includes(`"${c}"`));
  const rImpronta = rigaDi(banco, "export const improntaAssi");
  const esiste = async (p) => (await readFile(p, "utf8").catch(() => null)) !== null;
  const esito = await esiste("src/lib/banco-render-3d-esito.ts");
  const corsa = await esiste("scripts/banco-render-3d.ts");

  if (rScene && mancanti.length === 0 && rImpronta && esito && corsa) {
    return {
      esito: "verde",
      prova:
        `banco-render-3d.ts:${rScene} (SCENE_RENDER_3D) con i sette criteri per id, :${rImpronta} (improntaAssi) — ` +
        `regole di verdetto in banco-render-3d-esito.ts, corsa in scripts/banco-render-3d.ts`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `scene: ${rScene ?? "assenti"}, criteri mancanti: [${mancanti.join(", ")}], impronta assi: ${rImpronta ?? "assente"}, ` +
      `esito: ${esito}, script di corsa: ${corsa}`,
  };
};
