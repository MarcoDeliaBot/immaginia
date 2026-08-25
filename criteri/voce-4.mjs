// Voce 4 — Reel automatici
export const voce = 4;
export const titolo = "Reel automatici";
export const criterio =
  "Esiste un modulo che GENERA reel (un file *reel* in src, o «reel» nel codice del motore video fuori dai commenti)";
export const esegui = async () => {
  const { readdir, readFile } = await import("node:fs/promises");
  const files = (await readdir("src", { recursive: true })).filter((f) =>
    /\.(ts|tsx)$/.test(f)
  );
  const fileReel = files.filter((f) => /reel/i.test(f));
  if (fileReel.length > 0) {
    return { esito: "verde", prova: `moduli reel: ${fileReel.slice(0, 3).join(", ")}` };
  }
  // Nel motore video: «reel» fuori dai commenti (righe che non iniziano con * o //)
  const videoFiles = files.filter((f) => f.startsWith("features/video/"));
  const righeCodice = [];
  for (const f of videoFiles) {
    const righe = (await readFile(`src/${f}`, "utf8")).split("\n");
    righe.forEach((r, i) => {
      const t = r.trim();
      if (/reel/i.test(r) && !t.startsWith("*") && !t.startsWith("//")) {
        righeCodice.push(`src/${f}:${i + 1}`);
      }
    });
  }
  if (righeCodice.length > 0) {
    return { esito: "verde", prova: `reel nel codice video: ${righeCodice.slice(0, 3).join(", ")}` };
  }
  return {
    esito: "rosso",
    prova: `zero file *reel* fra i ${files.length} .ts/.tsx di src; nei ${videoFiles.length} file di features/video «reel» compare solo in un commento (types.ts, «presentazioni e reel devono entrare qui») — il montaggio automatico non esiste, c'e' solo lo Studio Video manuale`,
  };
};
