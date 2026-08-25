// Voce 123 — completare calendario internazionale e fonti Pro
export const voce = 123;
export const titolo = "Completare calendario internazionale e fonti Pro";
export const criterio =
  "Il pannello del calendario parla il dizionario delle 32 lingue (t/i18n), non un ternario a due lingue it/en";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const file = "src/features/planner/planner-calendar-settings.tsx";
  const src = await readFile(file, "utf8");

  const ternari = (src.match(/\bit\s*\?/g) ?? []).length;
  const usaDizionario =
    src.includes('from "@/lib/i18n') || src.includes("useTranslation") || src.includes("TranslationKey");

  if (usaDizionario && ternari === 0) {
    return {
      esito: "verde",
      prova: `${file} passa dal dizionario i18n e non ha piu' ternari it/en; restano vive (non misurabili da qui) attivazione v58/OAuth e prova con due account`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `${file}:33 (const it = locale.startsWith("it")) — ${ternari} ternari a due lingue (es. riga 224 «Regione / provincia») e zero import dal dizionario i18n: ` +
      "la «copertura linguistica completa» chiesta dalla voce si ferma a it/en su 32 lingue; " +
      "paese, primo giorno, durata, festivita' e selezione regionale invece ci sono (planner-calendar-settings.tsx:36, VOCE 123), " +
      "e attivazione v58/OAuth + prova con due account restano vive, non misurabili da qui",
  };
};
