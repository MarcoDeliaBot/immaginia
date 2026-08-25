// Voce 129 — Gallery dei prompt migliori, privata all'origine
export const voce = 129;
export const titolo = "Gallery dei prompt migliori, privata all'origine";
export const criterio =
  "Esiste la proposta volontaria di immagine+prompt+ricetta con cura dell'Admin, e i consensi (pubblicazione, attribuzione, remix, addestramento, marketing) sono spunte separate, non una sola";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  const grep = async (pattern, ...dove) =>
    (
      await run("grep", ["-rln", "-E", pattern, ...dove]).catch((e) => ({
        stdout: e.stdout ?? "",
      }))
    ).stdout
      .trim()
      .split("\n")
      .filter(Boolean);
  // (a) i consensi separati vivono lato server/dati (in features/editor la parola
  // «addestramento» sta in un commento di stile-remix.ts e mentirebbe verde)
  const consensi = await grep("addestramento", "src/lib/server", "src/db", "src/app/api");
  // (b) una tabella per la proposta della ricetta (prompt + immagine) curata
  const migrazioni = await readFile("src/lib/server/admin-migrations.ts", "utf8");
  const tabella = /prompt_(proposta|gallery|galleria)|galleria_prompt/i.test(migrazioni);
  if (consensi.length && tabella) {
    return {
      esito: "verde",
      prova: `consensi separati in ${consensi[0]}, tabella della proposta in admin-migrations.ts`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `nessuna tabella di proposta prompt+ricetta in admin-migrations.ts (cercate prompt_proposta/gallery: ${tabella}); ` +
      `consenso «addestramento» in src/lib/server+src/db+src/app/api: ${consensi.length} file. ` +
      "L'unica cronologia delle ricette e' generation-history.ts, locale al browser e privata: nessuna proposta volontaria, nessuna cura Admin, nessuna spunta separata per pubblicazione/attribuzione/remix/addestramento/marketing",
  };
};
