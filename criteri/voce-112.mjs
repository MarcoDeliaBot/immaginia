// Voce 112 — ritocco del ritratto ed effetti «cartone» (proposta, da studiare)
export const voce = 112;
export const titolo = "Ritocco del ritratto ed effetti «cartone»";
export const criterio =
  "un modello per ritratto/cartone entra nel registro dei modelli a licenza verificata (verified-models.ts) e un effetto cartone/ritocco volto esiste nell'editor — oggi il registro contiene solo rimozione sfondo e trascrizione audio";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const registro = await readFile("src/lib/verified-models.ts", "utf8");

  const modelli = (registro.match(/^  "[^"]+": \{/gm) ?? []).map((r) => r.slice(3, r.indexOf('"', 3)));
  const modelloVolto = modelli.filter((id) => /cartoon|anime|gfpgan|portrait|face|toon/i.test(id));

  // e nell'editor: uno strumento che nomini l'effetto
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const hits = await promisify(execFile)("grep", [
    "-rliE", "cartoon|effetto cartone|ritocco.?(del)?.?volto|face.?retouch",
    "src/features/editor", "src/lib",
  ]).then((r) => r.stdout.trim().split("\n").filter(Boolean), () => []);

  if (modelloVolto.length > 0 && hits.length > 0) {
    return { esito: "verde", prova: `modello ${modelloVolto[0]} nel registro + strumento in ${hits[0]}` };
  }
  return {
    esito: "rosso",
    prova:
      `verified-models.ts:12 elenca ${modelli.length} modelli (${modelli.join(", ")}): nessuno e' un modello volto/cartone (${modelloVolto.length}); ` +
      `zero file in src/features/editor e src/lib nominano un effetto cartone o un ritocco del volto (${hits.length} hit) — ` +
      `come dice la voce, nessun modello entra finche' licenze di codice, pesi e dati non risultano commercialmente compatibili, e lo studio non e' ancora nel codice`,
  };
};
