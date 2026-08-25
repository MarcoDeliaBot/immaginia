// Voce 213 — la trama del testo non torna riaprendo il progetto (Marco, 22/8).
// Il nome si salva (serialization-keys.ts) e il ripristino è agganciato ai due
// percorsi di apertura, ma è un fire-and-forget dichiarato («Non si aspetta»,
// text-effects.ts) e NESSUNA prova percorre il giro salva → chiudi → riapri.
export const voce = 213;
export const titolo = "La trama del testo non torna riaprendo il progetto";
export const criterio =
  "una prova riapre un progetto salvato col motivo (textTexture) e verifica che il motivo torni — oggi smoke-forme-testo.mjs salva il nome e non lo ricarica mai";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const { join } = await import("node:path");

  const smoke = await readFile("e2e/smoke-forme-testo.mjs", "utf8");
  // il JSON col motivo (salvatoConMotivo) viene mai ripassato a un caricamento?
  const giroNelloSmoke = /load(Json|FromJSON)\(\s*salvatoConMotivo/.test(smoke);

  // oppure: un'altra prova che abbia INSIEME il motivo e un ricaricamento.
  const altre = [];
  for (const dir of ["tests", "e2e"]) {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      if (!e.isFile() || !/\.(mjs|ts)$/.test(e.name)) continue;
      const p = join(dir, e.name);
      if (p === "e2e/smoke-forme-testo.mjs") continue;
      const testo = await readFile(p, "utf8");
      if (testo.includes("textTexture") && /load(Json|FromJSON)\(/.test(testo)) {
        altre.push(p);
      }
    }
  }

  if (giroNelloSmoke || altre.length > 0) {
    return {
      esito: "verde",
      prova: giroNelloSmoke
        ? "e2e/smoke-forme-testo.mjs ricarica salvatoConMotivo: il giro salva → riapri della trama è coperto"
        : `il giro è coperto da ${altre.join(", ")}`,
    };
  }
  const effetti = (await readFile("src/features/editor/utils/text-effects.ts", "utf8")).split("\n");
  const rigaVoid = effetti.findIndex((r) => r.includes("void applyTextTexture")) + 1;
  return {
    esito: "rosso",
    prova: `e2e/smoke-forme-testo.mjs:385-394 salva il nome del motivo (salvatoConMotivo) e non lo ricarica mai, e nessun'altra prova in tests/ o e2e/ ha insieme textTexture e un loadJson/loadFromJSON; il ripristino all'apertura è un fire-and-forget dichiarato (text-effects.ts:${rigaVoid || "?"}, «void applyTextTexture» con commento «Non si aspetta»): il giro salva → chiudi → riapri segnalato da Marco il 22/8 non ha una prova`,
  };
};
