// Voce 218 — trentadue rami doppioni da archiviare (censimento del 24/8)
export const voce = 218;
export const titolo = "Trentadue rami doppioni da archiviare";
export const criterio =
  "sul canonico i doppioni del censimento 24/8 sono prima etichettati (tag archivio/censimento-24-8/<nome>, che rende la cancellazione reversibile) e poi cancellati: la lista dei rami non fusi scende da 44 a 12";
export const esegui = async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  // Il criterio misura il CANONICO, non il cantiere: i rami vivono lì.
  const GITDIR = "/home/immaginia/workspace/immaginia/.git";
  const { stdout: rami } = await run("git", ["--git-dir", GITDIR, "branch", "--no-merged", "main"]);
  const nonFusi = rami.split("\n").filter((r) => r.trim()).length;
  const { stdout: tags } = await run("git", ["--git-dir", GITDIR, "tag", "-l", "archivio/censimento-24-8/*"]);
  const etichette = tags.split("\n").filter((r) => r.trim()).length;

  if (etichette >= 32 && nonFusi <= 12) {
    return {
      esito: "verde",
      prova: `canonico: ${etichette} tag archivio/censimento-24-8/* e ${nonFusi} rami non fusi su main — l'archivio c'è e la lista è scesa sotto i 12`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `canonico: ${nonFusi} rami non fusi su main (il censimento ne lascia 12: 7 DA GUARDARE + 5 VIVI) e ${etichette} tag archivio/censimento-24-8/* (ne servono ≥32 PRIMA del branch -D) — ⛔ la cancellazione è un gesto di Marco, è lo stesso comando che il 9/8 costò 184 righe`,
  };
};
