// Voce 109 — salvataggio visibile su Google Drive
export const voce = 109;
export const titolo = "Salvataggio visibile su Google Drive";
export const criterio =
  "deve esistere un'integrazione Drive vera: consenso separato con lo scope drive.file e chiamate alle API Drive che scrivono il progetto in una cartella scelta dall'utente";
export const esegui = async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  const cerca = async (pattern) => {
    try {
      const { stdout } = await run("grep", ["-rln", "-E", pattern, "src", "--include=*.ts", "--include=*.tsx"]);
      return stdout.trim().split("\n").filter(Boolean);
    } catch {
      return [];
    }
  };
  const scope = await cerca("drive\\.file|auth/drive");
  const api = await cerca("googleapis\\.com/(drive|upload/drive)|from \"googleapis\"");

  if (scope.length > 0 && api.length > 0) {
    return {
      esito: "verde",
      prova: `scope Drive in ${scope[0]}, chiamate API Drive in ${api[0]}`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `in tutto src non c'è nessuna integrazione Drive: scope drive.file trovato in ${scope.length} file, ` +
      `chiamate alle API Drive in ${api.length} file — Google oggi serve solo per l'accesso (NextAuth), come dice la voce stessa`,
  };
};
