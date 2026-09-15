// ─────────────────────────────────────────────────────────────────────────────
// VOCE 15, TRANCHE 1 — SEI MODELLI HERO PROFESSIONALI.
//
// ⚠️ RIUSO DICHIARATO (lettera: «se il generatore parametrico è riusabile qui,
// riusarlo — e dirlo»): questi modelli NON sono sei JSON scritti a mano. Sono
// `generaLayout` (voce 141, generatore parametrico del Template Studio) con
// formato 16:9, i pattern e le CINQUE PALETTE GIÀ VERIFICATE. Ogni modello
// nasce DENTRO il cancello di resa (`verificaLayout`: contrasto ≥ 4,5 contro
// il fondo effettivo, nessuna sovrapposizione di testo, tutto nei bordi): se
// una combinazione non passa, il modulo non si carica — il catalogo non può
// contenere un modello non rendibile.
//
// I testi sono segnaposto di professione (modificabili: sono textbox Fabric),
// gli oggetti sono LIVELLI SEPARATI (un oggetto per pezzo, nessun raster), e
// le miniature sono SVG generati dalla stessa geometria: niente immagini di
// terzi, niente font nuovi — le licenze non si conoscono, non si mettono in
// un catalogo pubblico (ARRESTO della lettera, non toccato).
// ─────────────────────────────────────────────────────────────────────────────
import {
  FORMATI,
  generaLayout,
  PALETTE_VERIFICATE,
  type PatternLayout,
} from "./generatore-layout";

export interface ModelloHero {
  id: string;
  nome: string;
  /** La fabric export della tela: la STESSA forma dei tre hero statici. */
  json: string;
  width: number;
  height: number;
  isPro: false;
  thumbnailUrl: string;
  /** Il verdetto del cancello di resa, portato pubblico per la prova. */
  cancello: { passa: boolean; violazioni: readonly string[] };
}

interface RicettaHero {
  slug: string;
  nome: string;
  pattern: PatternLayout;
  nomePalette: string;
  titolo: string;
  sottotitolo: string;
  contenuto: string;
}

const FORMATO = FORMATI.find((f) => f.nome === "Slide 16:9")!;

const RICETTE: readonly RicettaHero[] = [
  {
    slug: "lancio-prodotto",
    nome: "Hero — Lancio prodotto",
    pattern: "hero-testo",
    nomePalette: "scuro-e-bianco",
    titolo: "Il tuo prossimo lancio inizia qui",
    sottotitolo: "Una pagina che racconta il prodotto prima delle parole.",
    contenuto: "Disponibile ora — prova gratis",
  },
  {
    slug: "conferenza",
    nome: "Hero — Conferenza",
    pattern: "centrato",
    nomePalette: "notte-e-viola",
    titolo: "La conferenza di chi costruisce",
    sottotitolo: "Due giorni, quaranta relatori, una sola community.",
    contenuto: "Biglietti aperti",
  },
  {
    slug: "studio-creativo",
    nome: "Hero — Studio creativo",
    pattern: "tre-righe",
    nomePalette: "carta-e-inchiostro",
    titolo: "Studio di design e identità",
    sottotitolo: "Marchi, editoriali e siti per chi fa le cose sul serio.",
    contenuto: "Portfolio 2026",
  },
  {
    slug: "ristorante",
    nome: "Hero — Ristorante",
    pattern: "split-alto-basso",
    nomePalette: "verde-e-crema",
    titolo: "La cucina della stagione",
    sottotitolo: "Menu che cambia con il mercato, ogni settimana.",
    contenuto: "Prenota un tavolo",
  },
  {
    slug: "palestra",
    nome: "Hero — Palestra",
    pattern: "hero-testo",
    nomePalette: "verde-e-crema",
    titolo: "Allenati dove il risultato si misura",
    sottotitolo: "Coaching, gruppi piccoli e un piano per ogni livello.",
    contenuto: "Prima seduta gratuita",
  },
  {
    slug: "agenzia",
    nome: "Hero — Agenzia",
    pattern: "centrato",
    nomePalette: "panna-e-rosso",
    titolo: "Strategia, contenuti, risultati",
    sottotitolo: "L'agenzia che porta i brand dove i clienti sono.",
    contenuto: "Parliamone",
  },
];

/** La miniatura: SVG generato dalla STESSA geometria degli oggetti. */
const miniaturaDi = (
  oggetti: readonly { type: string; left: number; top: number; width: number; height: number; fill?: string; text?: string; fontSize?: number }[],
  larghezza: number,
  altezza: number,
): string => {
  const scala = 480 / larghezza;
  const pezzi = oggetti.map((o) => {
    const x = (o.left * scala).toFixed(1);
    const y = (o.top * scala).toFixed(1);
    const w = (o.width * scala).toFixed(1);
    const h = (o.height * scala).toFixed(1);
    if (o.type === "rect") {
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${o.fill ?? "#ddd"}"/>`;
    }
    const corpo = Math.max(6, Math.round((o.fontSize ?? 24) * scala));
    return `<text x="${x}" y="${(Number(y) + corpo).toFixed(1)}" font-size="${corpo}" fill="${o.fill ?? "#333"}" font-family="sans-serif">${(o.text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="${Math.round(altezza * scala)}" viewBox="0 0 ${larghezza} ${altezza}">${pezzi.join("")}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

export const MODELLI_HERO: readonly ModelloHero[] = RICETTE.map((ricetta) => {
  const palette = PALETTE_VERIFICATE.find((p) => p.nome === ricetta.nomePalette);
  if (!palette) throw new Error(`palette sconosciuta: ${ricetta.nomePalette}`);
  const layout = generaLayout(
    FORMATO,
    ricetta.pattern,
    palette,
    ricetta.titolo,
    ricetta.sottotitolo,
    ricetta.contenuto,
  );
  // ⚠️ IL CANCELLO È DI COSTRUZIONE: un modello che non passa non entra
  // nel catalogo, e il modulo intero rifiuta di caricarsi.
  if (!layout.cancello.passa) {
    throw new Error(
      `il modello hero «${ricetta.nome}» non passa il cancello di resa: ${layout.cancello.violazioni.join("; ")}`,
    );
  }
  return {
    id: `builtin-hero-modello-${ricetta.slug}`,
    nome: ricetta.nome,
    json: JSON.stringify({ version: "5.3.0", objects: layout.oggetti }),
    width: FORMATO.larghezza,
    height: FORMATO.altezza,
    isPro: false as const,
    thumbnailUrl: miniaturaDi(layout.oggetti, FORMATO.larghezza, FORMATO.altezza),
    cancello: layout.cancello,
  };
});
