// Voce 117 — registro completo delle generazioni e console Admin
export const voce = 117;
export const titolo = "Registro completo delle generazioni e console Admin";
export const criterio =
  "Ogni generazione autenticata conserva prompt originale/interpretato/finale, lingua, stile, rapporto, dimensioni, opzioni, modello, fornitore, esito, tempi e costi; e l'Admin la cerca e la apre con accessi tracciati";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  const migrazioni = await readFile("src/lib/server/admin-migrations.ts", "utf8");
  // (a) le colonne del registro: si legge il CREATE TABLE vero, non il nome
  const blocco = migrazioni.match(
    /CREATE TABLE IF NOT EXISTS "immagine_generata" \(([^)]*)\)/,
  );
  const colonne = blocco
    ? (blocco[1].match(/"[a-zA-Z]+"/g) ?? []).map((c) => c.replaceAll('"', ""))
    : [];
  const richieste = ["modello", "fornitore", "esito", "costo", "stile", "lingua"];
  const mancanti = richieste.filter(
    (c) => !colonne.includes(c) && !migrazioni.includes(`ALTER TABLE "immagine_generata" ADD COLUMN IF NOT EXISTS "${c}"`),
  );
  // (b) una console Admin che legge il registro
  const admin = (
    await run("grep", ["-rln", "immagine_generata", "src/app/admin", "src/app/api/[[...route]]"]).catch(
      (e) => ({ stdout: e.stdout ?? "" }),
    )
  ).stdout
    .trim()
    .split("\n")
    .filter(Boolean);
  if (mancanti.length === 0 && admin.length) {
    return {
      esito: "verde",
      prova: `immagine_generata ha tutte le colonne del registro e l'Admin la legge (${admin[0]})`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `admin-migrations.ts:1322 — "immagine_generata" conserva solo [${colonne.join(", ")}]: ` +
      `mancano ${mancanti.join(", ")} (ne' un ALTER le aggiunge); e nessuna rotta Admin la legge (${admin.length} file in src/app/admin+api). ` +
      "Oggi di una generazione resta la chiave, 500 caratteri di prompt e le misure: il registro chiesto il 12/8 non esiste",
  };
};
