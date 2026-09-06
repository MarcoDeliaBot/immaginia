// Voce 72 — la fustella 3d si progetta e si stampa
export const voce = 72;
export const titolo = "La fustella 3d si progetta e si stampa";
export const criterio =
  "Esiste codice della fustella (fustella/dieline/die-cut) in src o una dipendenza dedicata; oggi non c'e' nulla";
export const esegui = async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  // grep ricorsivo confinato a src + package.json: esce 1 se non trova niente.
  const out = await run("grep", [
    "-rliE",
    "fustella|dieline|die.?cut",
    "src",
    "package.json",
  ]).catch((e) => ({ stdout: e.stdout ?? "" }));
  const file = out.stdout.trim().split("\n").filter(Boolean)
    // le 32 lingue citano parole simili per altri strumenti: si tengono fuori
    .filter((f) => !f.startsWith("src/lib/i18n/"))
    // le superfici di ANNUNCIO (la roadmap pubblica e i suoi testi) citano
    // «fustella» come promessa, non come codice: fuori dal conteggio
    .filter((f) => !f.startsWith("src/app/(marketing)/roadmap/"));
  if (file.length > 0) {
    return { esito: "verde", prova: `codice della fustella in: ${file.slice(0, 5).join(", ")}` };
  }
  return {
    esito: "rosso",
    prova:
      "zero file in src/ e nessuna dipendenza in package.json nominano fustella/dieline/die-cut: la voce (chiesta il 31/7) non e' mai stata costruita",
  };
};
