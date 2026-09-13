// Voce 321 (voce 94) — l'agente che pubblica sui social ogni giorno
// Lettera 294 (voce 365): la proposta consegnata dalla tranche 0
// (`docs/PROPOSTA-321-agente-social.md`) diventa verificabile a macchina.
export const voce = 321;
export const titolo = "Un agente che pubblica sui social ogni giorno, per Immaginia";
export const criterio =
  "L'architettura dell'agente e' scritta e misura il vivo: BRAND.md come voce vincolata, coda col cancello d'approvazione di Marco, Postiz self-hosted come pubblicatore, n8n come fattorino, il confine col clone dichiarato (il pezzo vive in C:\\content-os\\) e cosa gia' fa social.ts";

export const esegui = async () => {
  const { readFile } = await import("node:fs/promises");
  const percorso = "docs/PROPOSTA-321-agente-social.md";
  const testo = await readFile(percorso, "utf8");
  const righe = testo.split("\n");
  const rigaDi = (frammento) => righe.findIndex((r) => r.includes(frammento)) + 1;

  const pezzi = [
    ["BRAND.md voce vincolata", rigaDi("BRAND.md")],
    ["cancello d'approvazione di Marco", rigaDi("cancello d'approvazione")],
    ["Postiz self-hosted", rigaDi("Postiz")],
    ["n8n fattorino", rigaDi("n8n")],
    ["il confine del clone (C:\\content-os)", rigaDi("content-os")],
    ["cosa fa gia' social.ts (misurato)", rigaDi("social.ts")],
  ];
  const mancano = pezzi.filter(([, r]) => r <= 0);

  if (mancano.length === 0 && righe.length >= 90) {
    return {
      esito: "verde",
      prova:
        `${percorso}:1 (${righe.length} righe) — ${pezzi.map(([n, r]) => `${n} a riga ${r}`).join(", ")}. ` +
        `La macchina vive FUORI dal clone per decisione registrata: il criterio misura il documento e il confine, non la cartella esterna`,
    };
  }
  return {
    esito: "rosso",
    prova: `pezzi mancanti: ${mancano.map(([n]) => n).join(", ") || "nessuno"}; righe totali ${righe.length}`,
  };
};
