// Voce 201 — l'intestazione del pannello d'aiuto è cieca al tema (titolo a 1,01 di notte)
export const voce = 201;
export const titolo = "L'intestazione del pannello d'aiuto è cieca al tema";
export const criterio =
  "la fascia con testo sopra in help-assistant.tsx non deve usare from-violet-50 to-fuchsia-50 fissi senza variante scura: dentro un pannello bg-card di notte il titolo esce a 1,01";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const f = "src/features/editor/help/help-assistant.tsx";
  const righe = (await readFile(f, "utf8")).split("\n");
  const rotte = [];
  righe.forEach((riga, i) => {
    if (
      riga.includes("from-violet-50") &&
      riga.includes("to-fuchsia-50") &&
      !riga.includes("dark:")
    ) {
      rotte.push(i + 1);
    }
  });
  if (rotte.length === 0) {
    return {
      esito: "verde",
      prova: `${f}: il gradiente violet-50→fuchsia-50 non c'è più senza variante scura — l'intestazione segue il tema`,
    };
  }
  return {
    esito: "rosso",
    prova: `${f}:${rotte.join(",")} — from-violet-50 to-fuchsia-50 fissi, senza dark:, dentro un pannello bg-card che di notte è scuro: titolo a 1,01, secondario a 2,34 (misura 22/8). La coppia vive in 8 file: è una decisione sull'idioma (DOVE-SIAMO.md, scheda 146), non una riga`,
  };
};
