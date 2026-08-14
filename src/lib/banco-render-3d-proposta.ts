// ─────────────────────────────────────────────────────────────────────────────
// LA PROPOSTA SUL PRESET «RENDER 3D» — che vive SOLO nel banco (voce 110).
//
// ⚠️ QUESTO FILE NON TOCCA LA PRODUZIONE, ED È IL PUNTO.
// Il preset che ricevono le persone sta in `lib/image-prompt.ts` e resta
// esattamente com'era: `IMAGE_STYLES` non si modifica, `buildImagePrompt` non
// si modifica. Qui c'è una **variante da mettere alla prova**, e finché non
// esistono due corse complete e un giudizio umano non entra da nessuna parte.
// Il motivo è quello di sempre: cambiare la cosa e misurarla nello stesso
// momento vuol dire non avere più il «prima» con cui confrontarsi.
//
// ⚠️ **Solo il 3D.** Fotografia, Illustrazione, Acquerello, Minimalista e
// Disegno a matita non passano di qui e non cambiano di una virgola: sono fuori
// dall'esperimento, e allargarlo «già che ci siamo» toglierebbe il senso al
// confronto — non si saprebbe più che cosa ha prodotto la differenza.
//
// ── CHE COSA PROPONE, E PERCHÉ ──────────────────────────────────────────────
// Il suggerimento in produzione è `3d render, soft studio lighting, subtle
// depth of field`. Due osservazioni, non due verdetti:
//   1. «studio lighting» non è un modo di rendere: è un **posto e una luce**.
//      Chi chiede un soggiorno con la finestra a sinistra, o un faro al
//      tramonto, riceve la propria scena più la richiesta di una luce da
//      studio, e quale delle due vinca lo decide il modello.
//   2. Dei sei criteri su cui il preset viene giudicato (geometria, materiali,
//      luce, profondità, fedeltà, proporzioni) il testo ne nomina uno e mezzo.
// La proposta nomina i criteri e non nomina nessun luogo. **Che produca
// immagini migliori è l'ipotesi da misurare**, non un risultato.
// ─────────────────────────────────────────────────────────────────────────────

import { IMAGE_STYLES, buildImagePrompt } from "@/lib/image-prompt";

/** L'id del preset in prova: uno solo, e dichiarato. */
export const STILE_IN_PROVA = "3d";

/**
 * Il suggerimento in vigore, **letto dalla produzione** invece che ricopiato.
 *
 * Ricopiarlo avrebbe prodotto il difetto classico: qualcuno cambia il preset
 * vero, il banco continua a confrontarsi con una stringa morta e dichiara
 * «nessuna differenza» misurando due volte la stessa cosa.
 */
export const SUGGERIMENTO_BASE_3D: string =
  IMAGE_STYLES.find((stile) => stile.id === STILE_IN_PROVA)?.hint ?? "";

/** La proposta: un pezzo per criterio, e nessun luogo. */
export const SUGGERIMENTO_PROPOSTO_3D =
  "3d render, clean geometry, accurate proportions, physically based materials, soft global illumination, subtle depth of field";

// ── LA SUBORDINAZIONE, e perché è dentro la proposta e non fuori ─────────────
// Mettere lo stile in coda gli dà meno peso; non basta, perché un pezzo che
// **contraddice** il testo non perde, litiga. «al tramonto» + «soft global
// illumination» sono due luci chieste nella stessa frase.
//
// La regola: se la persona ha già deciso una cosa, il suggerimento su quella
// cosa non si aggiunge. Non si riscrive niente di suo, non si toglie niente di
// suo — si tace su quel punto.
//
// ⚠️ Vale **solo per il preset in prova**. Applicarla a tutti gli stili sarebbe
// stato un secondo esperimento dentro il primo.
//
// ⚠️ Le espressioni girano sul testo normalizzato (minuscolo, senza accenti)
// perché in JavaScript `\b` non considera lettera una «à»: `/\bprofondità\b/`
// non combacia mai, e sarebbe una regola spenta che sembra accesa.

const normalizza = (testo: string): string =>
  testo.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

interface TemaSuggerimento {
  readonly tema: string;
  /** Riconosce il pezzo di suggerimento che parla di questo argomento. */
  readonly nelSuggerimento: RegExp;
  /** Riconosce che la persona ha già deciso questo argomento (it/en). */
  readonly nelTesto: RegExp;
}

export const TEMI_PROPOSTA: readonly TemaSuggerimento[] = [
  {
    tema: "luce",
    nelSuggerimento: /\b(light|lighting|lit|illumination)\b/,
    nelTesto:
      /\b(luce|luci|illuminazione|illuminat\w*|tramonto|alba|crepuscolo|notte|notturn\w*|controluce|penombra|buio|ombra|ombre|neon|candela|candele|sole|soleggiat\w*|nuvolos\w*|light|lighting|lit|illumination|sunset|sunrise|dusk|dawn|night|backlit|shadow|shadows|candlelit|overcast|sunny|sunlight)\b/,
  },
  {
    tema: "profondita",
    nelSuggerimento: /\b(focus|bokeh)\b|\bdepth of field\b/,
    nelTesto:
      /\b(sfocat\w*|sfocatura|bokeh|a fuoco|macro|primo piano|nitid\w*|blurred|blurry|sharp|focus|depth of field|close-?up)\b/,
  },
];

/** Il suggerimento proposto, ripulito dei pezzi che la persona ha già deciso. */
export const subordina3d = (suggerimento: string, testo: string): string => {
  if (!suggerimento) return "";
  const scritto = normalizza(testo);
  return suggerimento
    .split(/\s*,\s*/)
    .filter((pezzo) => {
      const tema = TEMI_PROPOSTA.find((t) => t.nelSuggerimento.test(normalizza(pezzo)));
      return !tema || !tema.nelTesto.test(scritto);
    })
    .join(", ");
};

export type VarianteId = "base" | "proposta";

export interface VarianteBanco {
  readonly id: VarianteId;
  /** Il testo esatto del suggerimento: entra nell'impronta della corsa. */
  readonly testo: string;
  readonly descrizione: string;
}

export const VARIANTI: readonly VarianteBanco[] = [
  {
    id: "base",
    testo: SUGGERIMENTO_BASE_3D,
    descrizione:
      "Il preset come lo ricevono le persone oggi: passa dalla vera buildImagePrompt, senza nessuna modifica.",
  },
  {
    id: "proposta",
    testo: SUGGERIMENTO_PROPOSTO_3D,
    descrizione:
      "La proposta della voce 110: un pezzo per criterio, nessun luogo, e i pezzi già decisi dal testo non si aggiungono.",
  },
];

export const varianteDi = (id: string): VarianteBanco | undefined =>
  VARIANTI.find((v) => v.id === id);

/**
 * Il testo finale mandato al modello per una scena e una variante.
 *
 * ⚠️ La variante `base` passa dalla **vera** `buildImagePrompt` della
 * produzione: se passasse da una copia, il «prima» del confronto sarebbe una
 * nostra imitazione del prodotto, non il prodotto.
 */
export const costruisciPromptBanco = (testo: string, variante: VarianteId): string => {
  const pulito = testo.trim().replace(/\s+/g, " ");
  if (variante === "base") return buildImagePrompt(pulito, STILE_IN_PROVA);
  const suggerimento = subordina3d(SUGGERIMENTO_PROPOSTO_3D, pulito);
  return suggerimento ? `${pulito}, ${suggerimento}` : pulito;
};
