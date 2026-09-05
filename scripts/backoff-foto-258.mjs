// ─────────────────────────────────────────────────────────────────────────────
// IL RITMO DELLA SONDA DELLE FOTO (voce 258, cura 192) — pura, senza orologio.
//
// Storia misurata: 60 giri ogni 5' (5 ore) e poi 24 giri ogni 15' (6 ore) NON
// hanno visto la finestra anonima di ZeroGPU riaprirsi nemmeno una volta:
// martellare il servizio non la anticipa. Quindi l'attesa CRESCE a ogni
// finestra chiusa di fila e torna corta al primo segno di vita, con numeri
// dichiarati:
//   · base 15 minuti (900.000 ms) — la prima attesa, quella già decisa;
//   · raddoppio per finestra chiusa consecutiva: 15' → 30' → 60' → 120';
//   · tetto 2 ore (7.200.000 ms) — oltre, la sonda esita una volta ogni due
//     ore invece di sparire: se la finestra si apre, la cattura al giro dopo;
//   · reset al primo progresso (una foto nuova = finestra aperta): la coda
//     torna alla base, pronta se il tetto orario di HF la richiude subito.
//
// `prima` e `dopo` sono le foto ancora mancanti PRIMA e DOPO il giro. Nessuna
// prova dorme ore vere: il ritmo si prova in tests/sonda-foto-backoff-192.test.ts
// con la sola funzione, senza toccare la rete né l'orologio.
// ─────────────────────────────────────────────────────────────────────────────

export const ATTESA_BASE_MS = 900_000;
export const ATTESA_MAX_MS = 7_200_000;

export const prossimaAttesa = (
  prima,
  dopo,
  chiusi,
  baseMs = ATTESA_BASE_MS,
  maxMs = ATTESA_MAX_MS,
) => {
  if (dopo < prima) return { chiusi: 0, attesa: baseMs };
  // al primo fallimento si aspetta la BASE: il raddoppio arriva dal secondo
  const attesa = Math.min(maxMs, baseMs * 2 ** chiusi);
  return { chiusi: chiusi + 1, attesa };
};
