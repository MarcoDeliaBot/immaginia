// Voce 200 — il testo di «Continua» sparisce sull'hover (misurata il 22/8: 6,11 → 1,09 di giorno)
export const voce = 200;
export const titolo = "Il testo di «Continua» sparisce sull'hover";
export const criterio =
  "la pastiglia chiara del cruscotto (resume-card, quest-panel) non deve avere un hover che sostituisce il fondo con un velo trasparente: hover:bg-primary/10 sopra la carta viola porta la scritta a 1,09";
export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const file = [
    "src/app/(dashboard)/cockpit/resume-card.tsx",
    "src/app/(dashboard)/quest-panel.tsx",
  ];
  const rotti = [];
  for (const f of file) {
    const righe = (await readFile(f, "utf8")).split("\n");
    righe.forEach((riga, i) => {
      // la pastiglia è il fondo chiaro (bg-su-scuro, ex bg-primary-foreground);
      // il difetto è l'hover che lo SOSTITUISCE con un velo viola al 10%.
      if (
        /bg-(su-scuro|primary-foreground)/.test(riga) &&
        /hover:bg-primary\/10/.test(riga)
      ) {
        rotti.push(`${f}:${i + 1}`);
      }
    });
  }
  if (rotti.length === 0) {
    return {
      esito: "verde",
      prova:
        "nessuna pastiglia chiara con hover:bg-primary/10 nelle due carte del cruscotto: l'hover non cancella più il fondo",
    };
  }
  return {
    esito: "rosso",
    prova: `${rotti.join(" e ")} — la pastiglia bg-su-scuro ha ancora hover:bg-primary/10: sull'hover il fondo bianco sparisce e la scritta viola resta su carta viola (1,09 di giorno, misura 22/8). Il colore lo decide Marco (DOVE-SIAMO.md, scheda 145)`,
  };
};
