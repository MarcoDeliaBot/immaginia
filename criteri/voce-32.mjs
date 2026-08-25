// Voce 32 — spezzare src/lib/i18n/en.ts. Il criterio scritto nella roadmap:
// «la prova non è compila, è che il numero scenda». Partiva da 99.608 byte;
// la coda dichiarata il 9/8 (37.891 byte di gruppi che l'editor non usa, il
// più grosso `quest`) risulta pagata: si misura il peso, i gruppi estratti,
// e che `quest` sia USCITO da en.ts, non solo copiato altrove.
export const voce = 32;
export const titolo = "Spezzare src/lib/i18n/en.ts";
export const criterio =
  "en.ts sotto i 45.000 byte (era 99.608), almeno 20 gruppi en-*.ts fra cui en-quest.ts, zero chiavi quest.* rimaste in en.ts, e TranslationKey ricomposto in chiavi.ts";
export const esegui = async () => {
  const { readFile, readdir, stat } = await import("node:fs/promises");
  const peso = (await stat("src/lib/i18n/en.ts")).size;
  const gruppi = (await readdir("src/lib/i18n")).filter(
    (f) => f.startsWith("en-") && f.endsWith(".ts"),
  );
  const en = await readFile("src/lib/i18n/en.ts", "utf8");
  const questFuori = !en.includes('"quest.');
  const chiavi = (await readFile("src/lib/i18n/chiavi.ts", "utf8")).includes(
    "export type TranslationKey",
  );
  const ok =
    peso <= 45000 &&
    gruppi.length >= 20 &&
    gruppi.includes("en-quest.ts") &&
    questFuori &&
    chiavi;
  if (ok) {
    return {
      esito: "verde",
      prova: `src/lib/i18n/en.ts = ${peso} byte (era 99.608), ${gruppi.length} gruppi en-*.ts fra cui en-quest.ts, zero chiavi "quest." residue; chiavi.ts:47 (TranslationKey)`,
    };
  }
  return {
    esito: "rosso",
    prova: `en.ts = ${peso} byte (tetto 45.000), gruppi en-*.ts: ${gruppi.length} (minimo 20), en-quest.ts: ${gruppi.includes("en-quest.ts")}, quest fuori da en.ts: ${questFuori}, TranslationKey in chiavi.ts: ${chiavi}`,
  };
};
