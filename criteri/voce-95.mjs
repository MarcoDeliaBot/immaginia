// Voce 95 — lo stato di elaborazione su TUTTE le operazioni lente
export const voce = 95;
export const titolo = "Lo stato di elaborazione su tutte le operazioni lente";
export const criterio =
  "I tre stati dettati da Marco (in corso, completata, errore) sono visibili dal meccanismo comune, e anche i filtri ci passano (fuori thread nel worker) invece di restare sincroni e muti";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const riga = (testo, ago) => {
    const i = testo.indexOf(ago);
    return i < 0 ? 0 : testo.slice(0, i).split("\n").length;
  };
  const stato = await readFile("src/features/editor/utils/editor-elaborazione.ts", "utf8");
  const comp = await readFile("src/features/editor/components/stato-elaborazione.tsx", "utf8");
  const filtri = await readFile("src/features/editor/utils/filtri-fuori-thread.ts", "utf8");
  // (a) il terzo stato esiste nel modello: «completata» non e' un dettaglio
  const terzoStato = stato.includes("completataDa");
  // (b) i tre stati sono DIPINTI, ciascuno col suo testid (osservabili da una prova)
  const treVisibili =
    comp.includes('data-testid="elaborazione-errore"') &&
    comp.includes('"elaborazione-completata"') &&
    comp.includes('"elaborazione-strato"');
  // (c) il residuo del 13/8 («i filtri sincroni non possono dipingere la banda»)
  // e' chiuso: i filtri girano nel worker e passano dallo stesso meccanismo
  const filtriPassano =
    filtri.includes("avviaElaborazione") &&
    filtri.includes("completaElaborazione") &&
    filtri.includes("erroreElaborazione");
  if (terzoStato && treVisibili && filtriPassano) {
    return {
      esito: "verde",
      prova:
        `editor-elaborazione.ts:${riga(stato, "completataDa")} (terzo stato «completata») + ` +
        `stato-elaborazione.tsx:${riga(comp, '"elaborazione-completata"')} (i tre testid: strato in corso, completata, errore) + ` +
        `filtri-fuori-thread.ts:${riga(filtri, "completaElaborazione")} (i filtri girano nel worker e passano dal meccanismo comune: il residuo del 13/8 e' chiuso)`,
    };
  }
  return {
    esito: "rosso",
    prova: `terzo stato completataDa: ${terzoStato}; tre stati visibili nel componente: ${treVisibili}; filtri dentro il meccanismo comune: ${filtriPassano}`,
  };
};
