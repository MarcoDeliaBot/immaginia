// Voce 69 — il bilancio previsionale copre i primi dodici mesi (30/7).
// Marco ha dettato i numeri («il primo mese sono 1.000 €, il secondo 3.000,
// massima esposizione al sesto mese con 6.000») e il rimando della roadmap
// punta a «la pagina condivisa il 30/7», che su disco NON esiste. Il
// deliverable è un documento nel repository: la sua assenza si misura.
export const voce = 69;
export const titolo = "Il bilancio previsionale copre i primi dodici mesi";
export const criterio =
  "esiste in docs/ un documento dedicato al bilancio previsionale che copre dodici mesi (non una citazione dentro DOVE-SIAMO o la roadmap)";
export const esegui = async () => {
  const { readFile, readdir } = await import("node:fs/promises");
  const file = (await readdir("docs", { recursive: true })).filter((f) =>
    /bilancio|previsional|piano-econom|finanz/i.test(f),
  );
  for (const f of file) {
    const testo = await readFile(`docs/${f}`, "utf8");
    if (/dodici mesi|12 mesi|mese 12/i.test(testo)) {
      return {
        esito: "verde",
        prova: `docs/${f} è il documento dedicato e nomina i dodici mesi`,
      };
    }
  }
  const citazione = (await readFile("docs/DOVE-SIAMO.md", "utf8")).includes(
    "bilancio previsionale",
  );
  return {
    esito: "rosso",
    prova: `nessun file in docs/ col bilancio nel nome (bilancio/previsionale/piano-economico/finanza: ${file.length} trovati); la richiesta del 30/7 vive solo citata${citazione ? " in docs/DOVE-SIAMO.md:475" : ""} — il documento coi numeri dei dodici mesi non è mai stato scritto`,
  };
};
