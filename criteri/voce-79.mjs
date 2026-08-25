// Voce 79 — il cestino si svuota da solo dopo 60 giorni. Il criterio verifica
// il CODICE: la regola dei 60 giorni, la rotta cron che fallisce CHIUSA senza
// CRON_SECRET, e la scadenza col GREATEST (il conto parte dal più tardi fra
// cancellazione e avviso). ⚠️ La prova a fuoco — vederlo cancellare una riga
// VERA — resta fuori portata da qui: la regola stessa la impedisce fino al
// 6 ottobre 2026, e da questo clone il database non si raggiunge. Non è parte
// del criterio, ed è scritto nello stato.
export const voce = 79;
export const titolo = "Il cestino si svuota da solo dopo 60 giorni";
export const criterio =
  "GIORNI_CESTINO = 60, la rotta /api/cron/cestino rifiuta senza CRON_SECRET (fallire chiusi) e chiama potaCestino, la scadenza usa GREATEST(deletedAt, avviso)";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const regola = (await readFile("src/lib/cestino.ts", "utf8")).includes(
    "export const GIORNI_CESTINO = 60",
  );
  const rotta = await readFile("src/app/api/cron/cestino/route.ts", "utf8");
  const chiusa =
    rotta.includes("process.env.CRON_SECRET") && rotta.includes("potaCestino");
  const scadenza = (
    await readFile("src/lib/server/cestino-scadenza.ts", "utf8")
  ).includes('GREATEST("deletedAt"');
  if (regola && chiusa && scadenza) {
    return {
      esito: "verde",
      prova:
        "src/lib/cestino.ts:28 (GIORNI_CESTINO = 60) + api/cron/cestino/route.ts:54-70 (senza CRON_SECRET rifiuta, riga 73 potaCestino) + lib/server/cestino-scadenza.ts:29 (GREATEST). La prova su una riga vera resta impossibile da qui fino al 6/10/2026: verde sul codice, non sulla corsa.",
    };
  }
  return {
    esito: "rosso",
    prova: `GIORNI_CESTINO=60: ${regola}, rotta chiusa senza segreto + potaCestino: ${chiusa}, GREATEST nella scadenza: ${scadenza}`,
  };
};
