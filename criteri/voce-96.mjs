// Voce 96 — i limiti veri sulla pagina di confronto
export const voce = 96;
export const titolo = "I limiti veri sulla pagina di confronto";
export const criterio =
  "Il ritmo vive in UNA costante (RITMO_GENERAZIONE in image-prompt.ts) e da li' derivano l'enforcement della rotta, la pagina di confronto, la pagina della generazione e la prova; «al minuto» non si scrive piu' su nessuna superficie pubblica";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const fonte = await readFile("src/lib/image-prompt.ts", "utf8");
  const rotta = await readFile("src/app/api/[[...route]]/ai.ts", "utf8");
  const confronto = await readFile("src/app/(marketing)/immaginia-vs-canva/page.tsx", "utf8");
  const genera = await readFile("src/app/(marketing)/genera-immagini/genera-client.tsx", "utf8");
  const prova = await readFile("tests/image-prompt.test.ts", "utf8");
  const costante = fonte.includes("export const RITMO_GENERAZIONE");
  // l'enforcement usa la STESSA costante del testo pubblico
  const applicato = rotta.includes('enforceAiRateLimit(c, "generate-image", RITMO_GENERAZIONE.quante)');
  const superfici =
    confronto.includes("RITMO_GENERAZIONE") && genera.includes("RITMO_GENERAZIONE");
  // il test pretende la frase DERIVATA, non un numero ricopiato a mano
  const provaDerivata = prova.includes(
    "${RITMO_GENERAZIONE.quante} immagini ogni ${RITMO_GENERAZIONE.ogniMinuti} minuti",
  );
  // la bugia vecchia («8 al minuto») non deve ricomparire sulle superfici
  const bugiaSpenta = !confronto.includes("al minuto") && !genera.includes("al minuto");
  if (costante && applicato && superfici && provaDerivata && bugiaSpenta) {
    return {
      esito: "verde",
      prova:
        "image-prompt.ts:40 (RITMO_GENERAZIONE, unica fonte) → ai.ts:390 e :571 (enforcement con la stessa costante), " +
        "immaginia-vs-canva/page.tsx:197 e genera-client.tsx:463 (numero derivato, zero «al minuto»), " +
        "tests/image-prompt.test.ts:121 (la prova pretende la frase derivata): numero scritto e numero applicato non possono divergere",
    };
  }
  return {
    esito: "rosso",
    prova: `costante unica: ${costante}; enforcement derivato: ${applicato}; confronto+generazione derivati: ${superfici}; prova derivata: ${provaDerivata}; «al minuto» assente: ${bugiaSpenta}`,
  };
};
