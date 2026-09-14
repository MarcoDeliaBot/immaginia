// ─────────────────────────────────────────────────────────────────────────────
// IL TETTO DI USO EQUO DELL'AI PRO (voce 93) — la parte PURA.
//
// Marco: «vorrei metterci delle intelligenze a pagamento per il PRO». Lo studio
// dei costi (`docs/COSTI-MODELLI-AI-PRO.md`) è fatto; il rischio scritto lì è
// una sola frase: *un solo utente può costare più di quanto paga*. Il tetto è
// la difesa, e il ripiego sul modello gratuito è ciò che rende il tetto
// onesto: chi lo raggiunge NON riceve un errore, riceve il risultato del
// motore gratuito e SA PERCHÉ.
//
// ── PURA ──
// La decisione e il conto dei costi non toccano né database né rete: si
// provano come tutto il resto di casa. Il lato server (il cancello vero) sta
// in `lib/server/tetto-ai.ts`; i numeri del tetto NON stanno qui — stanno
// nella configurazione governata dall'Admin (`limiti-piani`, voce 133) e si
// cambiano senza un rilascio.
// ─────────────────────────────────────────────────────────────────────────────

import type { OperazioneAi } from "@/features/ai/quota";

/**
 * Il costo STIMATO per operazione, in euro — i numeri vengono da
 * `docs/COSTI-MODELLI-AI-PRO.md` (scelta Pro revisionata, §6):
 *
 *   · `generate-image`  → FLUX.2 pro, il default Pro del documento: $0,015;
 *   · `remove-bg`       → PhotoRoom, il fallback "qualità premium": $0,02;
 *   · `magic-eraser`    → editing immagine, classe FLUX.2 pro: $0,015;
 *   · `trascrivi-audio` → motore self-hosted (voce 256): **$0** — conta per
 *     visto, non pesa sul conto.
 *
 * ⚠️ Sono STIME di costo, non il tetto: il tetto vive in configurazione e lo
 * decide Marco. Se il fornitore cambia prezzo, il numero si aggiorna qui con
 * una riga e una ricevuta che lo dichiari — è la lista dei prezzi dei
 * modelli, non una costante nascosta.
 */
export const COSTI_STIMATI_EURO: Record<OperazioneAi, number> = {
  "generate-image": 0.015,
  "remove-bg": 0.02,
  "magic-eraser": 0.015,
  "trascrivi-audio": 0,
  // 286: traduzione immagini via OpenRouter modelli :free — zero costo, stesso freno
  "traduzione-immagine": 0,
  // 119: prezzi misurati alla connessione fal (dbe195ae): FLUX Fill 0,05 $/MP
  // (stima per chiamata a estensione tipica), SAM 2 0,0008 $. — 
  "outpaint": 0.05,
  "segmenta": 0.0008,
  // 147: Real-ESRGAN, ~0,001\$ al secondo di calcolo — una chiamata tipica ~0,01.
  "ingrandisci": 0.01,
  // 149: 0,02 \$ ogni 1.000 caratteri (fal-ai/kokoro/italian); una chiamata
  // e al massimo 2.000 caratteri.
  voce: 0.04,
  // 60: Recraft v3 con stile vector_illustration — 0,08 $/immagine, misurato
  // sul catalogo fal il 6/9 (le immagini raster senza stile vettoriale sono a
  // 0,04 $; qui lo stile è quello, il prezzo è quello).
  "vettoriale": 0.08,
  // 295: sketch-to-image — STIMA PROVVISORIA 0,03 $ (i candidati misurati
  // stanno fra 0,004 $ ControlNet SDXL e 0,04 $/MP FLUX Control LoRA); il
  // numero diventa definitivo quando Marco sceglie il modello.
  "schizzo": 0.03,
  // 340: livelli magici — UNA ricostruzione FLUX Fill Pro (~0,05 $/MP, stima
  // per chiamata tipica) per N soggetti: il conto non scala con gli oggetti.
  "livelli": 0.06,
  // 387: il canvas generativo via OpenRouter catena gratuita — zero costo
  // per noi, come la 286. La QUOTA è il limite, non il denaro.
  "canvas-ai": 0,
};

/** Il motore che ha risposto: quello a pagamento o quello gratuito. */
export type MotoreAi = "premium" | "gratuito";

/** Il motivo onesto del ripiego: il tetto di uso equo è stato raggiunto. */
export type MotivoRipiego = "tetto-di-uso";

/** Ciò che torna da una richiesta passata per il tetto. */
export interface EsitoTetto<T> {
  /** Il risultato: identico in forma sia col premium sia col gratuito. */
  dato: T;
  /** Quale motore ha davvero risposto. */
  motore: MotoreAi;
  /** Vero se il motore premium NON è stato usato perché il tetto è pieno. */
  ripiego: boolean;
  /** Perché c'è il ripiego — l'interfaccia porta la frase al client. */
  motivo?: MotivoRipiego;
  /** Il costo stimato, presente solo quando il motore premium ha risposto. */
  costoStimatoEuro?: number;
}

/**
 * LA DECISIONE. Al confine (`usate === tetto`) si va sul gratuito: il tetto è
 * un tetto, non una soglia aspirazionale — e sforare di uno nel conto è l'
 * errore giusto da fare, perché protegge il margine e non tocca nessuno.
 */
export const decidiTetto = (usate: number, tetto: number): MotoreAi =>
  usate >= tetto ? "gratuito" : "premium";

/**
 * Il costo stimato di un mese, dalle stime per operazione sopra. Il contatore
 * (`consumo_ai`) tiene le operazioni per tipo: il costo è una derivazione —
 * nessuna migrazione, nessun numero scritto due volte.
 */
export const costoStimatoEuro = (
  uso: Partial<Record<OperazioneAi, number>>,
): number => {
  let totale = 0;
  for (const [op, quante] of Object.entries(uso)) {
    const costo = COSTI_STIMATI_EURO[op as OperazioneAi];
    if (!costo) continue; // operazione sconosciuta: non inventa costi
    if (!Number.isFinite(quante)) continue;
    totale += costo * Math.max(0, quante as number);
  }
  // Quattro decimali: i centesimi non bastano a una stima peroperazione.
  return Math.round(totale * 10000) / 10000;
};
