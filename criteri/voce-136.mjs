// Voce 136 — Immaginia PhotoBook: da fotografie a un libro già bello
export const voce = 136;
export const titolo = "Immaginia PhotoBook: da fotografie a un libro già bello";
export const criterio =
  "esiste un modulo PhotoBook che dall'upload propone un libro già impaginato, con le dieci famiglie promesse (Minimal, Editorial, Wedding, Travel, Family, Baby, Luxury, Portfolio, Scrapbook, Polaroid)";
export const esegui = async () => {
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const { readFile } = await import("node:fs/promises");
  const run = promisify(execFile);

  // Dove si parla di photobook in tutto src, e COSA c'è in quei file.
  let file = [];
  try {
    const { stdout } = await run("grep", ["-rli", "photobook", "src", "--include=*.ts", "--include=*.tsx"]);
    file = stdout.trim().split("\n").filter(Boolean);
  } catch {
    file = [];
  }

  const FAMIGLIE = ["Minimal", "Editorial", "Wedding", "Travel", "Family", "Baby", "Luxury", "Portfolio", "Scrapbook", "Polaroid"];
  for (const f of file) {
    const testo = await readFile(f, "utf8");
    const trovate = FAMIGLIE.filter((n) => testo.includes(n));
    // Un modulo vero definisce le famiglie; un commento che rimanda alla
    // voce (com'è oggi modello-raccolte.ts:10) non ne nomina nessuna.
    if (trovate.length >= 6) {
      return { esito: "verde", prova: `${f} nomina ${trovate.length}/10 famiglie PhotoBook (${trovate.slice(0, 4).join(", ")}…)` };
    }
  }
  return {
    esito: "rosso",
    prova: file.length
      ? `«photobook» in src compare solo in ${file.join(", ")} — nessuno definisce le famiglie (0/10 nomi trovati): oggi è un commento (modello-raccolte.ts:10), non un modulo`
      : "in tutto src non esiste nessun file che parli di photobook: il prodotto non è iniziato",
  };
};
