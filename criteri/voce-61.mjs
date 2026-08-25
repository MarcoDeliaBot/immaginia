// Voce 61 — un ingresso solo per l'AI, dentro l'editor
export const voce = 61;
export const titolo = "Un ingresso solo per l'AI, dentro l'editor";
export const criterio =
  "Oltre al ponte che RICEVE i batch (use-mcp-command-bridge), un componente dell'editor MANDA testo libero al motore comandi di api/mcp.ts";
export const esegui = async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const base = "src/features/editor";
  const files = (await readdir(base, { recursive: true })).filter((f) =>
    /\.(ts|tsx)$/.test(f)
  );
  const ponte = [];
  const superfici = [];
  for (const f of files) {
    const testo = await readFile(`${base}/${f}`, "utf8");
    if (!testo.includes("/api/mcp")) continue;
    if (f.includes("use-mcp-command-bridge")) ponte.push(`${base}/${f}`);
    else superfici.push(`${base}/${f}`);
  }
  if (superfici.length > 0) {
    return {
      esito: "verde",
      prova: `superficie verso il motore comandi: ${superfici.slice(0, 3).join(", ")}`,
    };
  }
  return {
    esito: "rosso",
    prova: `l'unico file dell'editor che parla a /api/mcp e' ${ponte.join(", ") || "nessuno"} (riceve i batch degli assistenti ESTERNI, /api/mcp/tokens); ${files.length} file scanditi: nessun componente manda testo dell'utente al motore — ai-sidebar.tsx chiama /api/ai/* (otto pulsanti), non il motore comandi`,
  };
};
