// Voce 138 — libreria creativa unificata e piacevole
export const voce = 138;
export const titolo = "Libreria creativa unificata e piacevole";
export const criterio =
  "oltre alla prima tranche (ricerca e recenti nel pannello Elementi, già in shape-sidebar.tsx) devono esistere i pezzi che la voce dichiara mancanti: preferiti comuni della libreria e foglio vuoto guidato";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);

  const sidebar = await readFile("src/features/editor/components/shape-sidebar.tsx", "utf8");
  // Prima tranche: la ricerca (stato `q`) e gli usati di recente esistono.
  const tranche = sidebar.includes("Ricerca (richiesta Marco 18/7)") && sidebar.includes("loadRecents");

  // Preferiti: nel pannello della libreria non c'è nemmeno la parola.
  const preferiti = /preferit|favorit/i.test(sidebar);

  // Foglio vuoto guidato: si cerca in tutto l'editor un modulo che guidi
  // il foglio appena creato (non i commenti che usano la parola per altro).
  let guidato = [];
  try {
    const { stdout } = await run("grep", ["-rli", "foglio vuoto guidato", "src", "--include=*.ts", "--include=*.tsx"]);
    guidato = stdout.trim().split("\n").filter(Boolean);
  } catch {
    guidato = [];
  }

  if (tranche && preferiti && guidato.length > 0) {
    return { esito: "verde", prova: `shape-sidebar.tsx (ricerca+recenti+preferiti) + guida del foglio vuoto in ${guidato[0]}` };
  }
  return {
    esito: "rosso",
    prova: tranche
      ? `la prima tranche c'è (shape-sidebar.tsx:609 ricerca, :614 recenti) ma preferiti: ${preferiti ? "sì" : "zero occorrenze di «preferit/favorit» nel pannello"} e foglio vuoto guidato: ${guidato.length ? guidato[0] : "nessun file in src"}`
      : "manca perfino la prima tranche (ricerca/recenti) in shape-sidebar.tsx",
  };
};
