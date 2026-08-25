// Voce 134 — collaborazione simultanea come Google Docs/Canva
export const voce = 134;
export const titolo = "Collaborazione simultanea come Google Docs/Canva";
export const criterio =
  "oltre a link/ruoli/commenti/versioni (C1–C3, già in collaboration.ts) devono esistere presenza, cursori e modifiche concorrenti: un trasporto in tempo reale (WebSocket/awareness/CRDT) agganciato all'editor";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);

  const collab = await readFile("src/app/api/[[...route]]/collaboration.ts", "utf8");
  const c1c3 =
    collab.includes("projectShareLinks") && collab.includes("reviewComments");

  // Il tempo reale si cerca in tutto src: server o client, basta che esista.
  const cerca = async (pattern) => {
    try {
      const { stdout } = await run("grep", ["-rln", "-E", pattern, "src", "--include=*.ts", "--include=*.tsx"]);
      return stdout.trim().split("\n").filter(Boolean);
    } catch {
      return [];
    }
  };
  const tempoReale = await cerca("new WebSocket|WebSocketServer|awareness|yjs|Y\\.Doc|liveblocks|presenza in tempo reale");

  if (c1c3 && tempoReale.length > 0) {
    return {
      esito: "verde",
      prova: `collaboration.ts (C1–C3) + trasporto in tempo reale in: ${tempoReale.slice(0, 3).join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: c1c3
      ? "C1–C3 ci sono (collaboration.ts: projectShareLinks, reviewComments) ma in tutto src non esiste nessun trasporto in tempo reale: cercati WebSocket/awareness/yjs/Y.Doc/liveblocks, zero file — niente presenza, cursori o modifiche concorrenti"
      : "manca perfino la base C1–C3 in collaboration.ts",
  };
};
