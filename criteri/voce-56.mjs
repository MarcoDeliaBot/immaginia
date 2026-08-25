// Voce 56 — carta e griglie stampabili (i 77 generatori CC0 via display list)
export const voce = 56;
export const titolo = "Carta e griglie stampabili";
export const criterio =
  "Esiste nel sorgente la funzione gemella display-list→Fabric (dlToFabric) o un modulo dei generatori di carta (features/carta): senza, i 77 generatori non sono entrati";
export const esegui = async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const files = (await readdir("src", { recursive: true })).filter((f) =>
    /\.(ts|tsx)$/.test(f)
  );
  const trovati = [];
  for (const f of files) {
    const testo = await readFile(`src/${f}`, "utf8");
    if (/dlToFabric|dlToPdf|cartaMillimetrata|graphPaperGenerator/i.test(testo)) {
      trovati.push(`src/${f}`);
    }
  }
  const cartellaCarta = files.some((f) => /^features\/carta\//.test(f));
  if (trovati.length > 0 || cartellaCarta) {
    return {
      esito: "verde",
      prova: `ponte display-list trovato in: ${trovati.slice(0, 3).join(", ")}${cartellaCarta ? " + cartella features/carta" : ""}`,
    };
  }
  return {
    esito: "rosso",
    prova: `${files.length} file .ts/.tsx in src scanditi: zero occorrenze di dlToFabric/dlToPdf e nessuna cartella features/carta — i 77 generatori CC0 (sette primitive L/P/D/C/T/R/S) non sono mai stati portati dentro`,
  };
};
