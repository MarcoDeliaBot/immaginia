// Voce 183 — URL localizzate per ogni pagina, non solo per la roadmap
export const voce = 183;
export const titolo = "URL localizzate per ogni pagina";
export const criterio =
  "Il middleware riscrive /{locale}/<pagina> per più pagine, non per la sola roadmap cablata";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const mw = await readFile("src/middleware.ts", "utf8");
  // La base c'è: riscrittura /{locale}/roadmap con cookie della lingua.
  const roadmapLocalizzata = mw.includes('parti[1] === "roadmap"') && mw.includes("immaginia.lang");
  // Il resto no: la riscrittura vale per UNA pagina cablata. Verde quando il
  // confronto secco sparisce a favore di un elenco (o una regola) di pagine.
  const soloRoadmap =
    mw.includes('parti[1] === "roadmap"') &&
    !/PAGINE|pagine\s*=|paths\s*=|\.includes\(parti\[1\]\)|has\(parti\[1\]\)/i.test(mw);
  if (roadmapLocalizzata && !soloRoadmap) {
    return {
      esito: "verde",
      prova: "src/middleware.ts: la riscrittura /{locale}/… copre un elenco di pagine, non la sola roadmap",
    };
  }
  return {
    esito: "rosso",
    prova:
      `roadmap localizzata: ${roadmapLocalizzata} (middleware.ts:83-96, riscrittura + cookie immaginia.lang); ` +
      "ma il confronto è cablato su UNA pagina — middleware.ts:83 «parti[1] === \"roadmap\"» — e nessun'altra rotta pubblica (prezzi, gallery, modelli, blog…) ha il prefisso /{locale}/",
  };
};
