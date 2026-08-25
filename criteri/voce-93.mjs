// Voce 93 — l'AI a pagamento dentro il Pro
export const voce = 93;
export const titolo = "I modelli AI commerciali dentro il Pro";
export const criterio =
  "Un modello AI a pagamento e' acceso per il piano Pro nella generazione immagini: un fornitore commerciale condizionato dal piano, col conteggio e il ripiego sul gratuito a tetto raggiunto";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { access } = await import("node:fs/promises");
  const ai = await readFile("src/app/api/[[...route]]/ai.ts", "utf8");
  const studio = await access("docs/COSTI-MODELLI-AI-PRO.md").then(() => true).catch(() => false);
  // Il percorso immagini oggi: solo lo Space gratuito di FLUX, e il ripiego e'
  // sigillato a null per costruzione (voce 106) — nessun fornitore a consumo
  // puo' nemmeno entrare. Se un giorno un modello a pagamento per il Pro viene
  // acceso, questa riga sparisce o si affianca a un fornitore condizionato dal piano.
  const ripiegoSigillato = ai.includes("ripiego: () => Promise.resolve(null)");
  const fornitorePro =
    /piano.*===.*"pro"|pianoPagante/.test(ai) &&
    /REPLICATE|FAL_|OPENAI|fal-ai/.test(ai);
  if (fornitorePro && !ripiegoSigillato) {
    return { esito: "verde", prova: "in ai.ts un fornitore a pagamento e' condizionato dal piano Pro" };
  }
  return {
    esito: "rosso",
    prova:
      `i pezzi preparatori esistono — lo studio dei costi (docs/COSTI-MODELLI-AI-PRO.md: ${studio ? "c'e'" : "SPARITO"}) e la quota mensile per piano (features/ai/quota.ts, quotaMensile) — ma nessun modello commerciale e' acceso per il Pro: la generazione immagini usa solo lo Space gratuito con ripiego sigillato a null (ai.ts:270, scelta della voce 106), e l'unico fornitore a pagamento nel codice (Replicate per la musica) si accende con l'interruttore globale MUSICA_PAGA, non col piano. Da Marco resta aprire e pagare l'accesso al fornitore`,
  };
};
