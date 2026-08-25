// Voce 219 — due pull request in bozza dimenticate su GitHub
export const voce = 219;
export const titolo = "Due pull request in bozza dimenticate su GitHub";
export const criterio =
  "le PR #18 (agent/immaginia-master-plan, 9/8) e #7 (agent/immaginia-operating-system, 31/7) non restano bozze aperte e dimenticate: o chiuse, o riprese (non più draft) — contengono documenti su economia e costi";
export const esegui = async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  // Misura lo stato VERO su GitHub via gh; se gh non risponde il criterio
  // esce grigio (esecuzione fallita), non finge un esito.
  const leggi = async (n) => {
    const { stdout } = await run(
      "gh",
      ["pr", "view", String(n), "--json", "state,isDraft,title"],
      { timeout: 30000 },
    );
    return JSON.parse(stdout);
  };
  const pr18 = await leggi(18);
  const pr7 = await leggi(7);
  const descrivi = (n, p) => `#${n} ${p.state}${p.isDraft ? " DRAFT" : ""}`;
  const dimenticate = [
    [18, pr18],
    [7, pr7],
  ].filter(([, p]) => p.state === "OPEN" && p.isDraft === true);

  if (dimenticate.length === 0) {
    return {
      esito: "verde",
      prova: `su GitHub: ${descrivi(18, pr18)}, ${descrivi(7, pr7)} — nessuna bozza aperta dimenticata`,
    };
  }
  return {
    esito: "rosso",
    prova:
      `su GitHub restano ${dimenticate.length} bozze aperte: ${dimenticate.map(([n, p]) => descrivi(n, p)).join(", ")} — ⛔ chiuderle o riprenderle è un gesto di Marco (contengono documenti su economia e costi)`,
  };
};
