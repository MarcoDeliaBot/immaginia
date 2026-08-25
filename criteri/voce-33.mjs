// Voce 33 — «e ne nascono ogni giorno»: la frase resta (Marco, 4/8), quindi
// il criterio non giudica il testo — verifica che la promessa abbia l'INGRESSO
// (l'endpoint da cui n8n sforna template) e il METRO (freschezza.ts, che dice
// da quanti giorni non ne nasce uno). Se nascano DAVVERO ogni giorno lo dice
// il pannello Admin in produzione, col database: da qui non si misura.
export const voce = 33;
export const titolo = "«e ne nascono ogni giorno»";
export const criterio =
  "la frase resta su /immaginia-vs-canva e la promessa ha l'ingresso (POST /ingest protetto da x-admin-key, per n8n) e il metro (freschezza.ts, GIORNI_PROMESSA)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const pagina = await readFile(
    "src/app/(marketing)/immaginia-vs-canva/page.tsx",
    "utf8",
  );
  const frase = pagina.includes("ne nascono ogni giorno");
  const api = await readFile("src/app/api/[[...route]]/templates.ts", "utf8");
  const ingresso =
    api.includes('.post("/ingest"') && api.includes("x-admin-key");
  const metro = (
    await readFile("src/features/templates/freschezza.ts", "utf8")
  ).includes("GIORNI_PROMESSA");
  if (frase && ingresso && metro) {
    return {
      esito: "verde",
      prova:
        "immaginia-vs-canva/page.tsx:185 (la frase, che resta) + api/[[...route]]/templates.ts:67 (POST /ingest per n8n, chiave a riga 25) + features/templates/freschezza.ts:28 (GIORNI_PROMESSA=2). Se i modelli nascano davvero ogni giorno lo misura il pannello Admin col database, non questo criterio.",
    };
  }
  return {
    esito: "rosso",
    prova: `frase sulla pagina: ${frase}, POST /ingest con x-admin-key: ${ingresso}, GIORNI_PROMESSA in freschezza.ts: ${metro}`,
  };
};
