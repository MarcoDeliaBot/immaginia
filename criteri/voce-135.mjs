// Voce 135 — rimuovi dalla raccolta e conserva nell'archivio legale
export const voce = 135;
export const titolo = "Rimuovi dalla raccolta e conserva nell'archivio legale";
export const criterio =
  "togliere una generazione dalla raccolta deve conservare il record completo in un archivio separato ad accesso auditato — non distruggere l'oggetto";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const rigaDi = (testo, ago) => {
    const i = testo.indexOf(ago);
    return i < 0 ? null : testo.slice(0, i).split("\n").length;
  };
  const gen = await readFile("src/lib/server/immagini-generate.ts", "utf8");
  const rCancella = rigaDi(gen, "export const cancellaImmagineGenerata");
  // La distruzione si cerca DENTRO la funzione, non nel file intero: la prima
  // occorrenza sta in un'altra funzione e darebbe una riga sbagliata.
  const corpo = rCancella === null ? "" : gen.slice(gen.indexOf("export const cancellaImmagineGenerata"));
  const rDistruggi =
    rCancella === null || !corpo.includes("await distruggi(chiave)")
      ? null
      : rCancella - 1 + rigaDi(corpo, "await distruggi(chiave)");
  const archivia = /archivio|legal[_ -]?hold/i.test(gen);

  if (rCancella && archivia && !rDistruggi) {
    return {
      esito: "verde",
      prova: `immagini-generate.ts:${rCancella} — la rimozione passa da un archivio, non da una distruzione`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `immagini-generate.ts:${rCancella ?? "?"} (cancellaImmagineGenerata) chiama distruggi(chiave) alla riga ${rDistruggi ?? "?"}: ` +
      `l'oggetto viene distrutto dal bucket e nel modulo non esiste nessun archivio legale (cercati «archivio» e «legal hold»: assenti)`,
  };
};
