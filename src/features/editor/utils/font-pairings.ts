// Coppie tipografiche curate: non sono altre font da scaricare, ma buone
// partenze costruite con famiglie OFL gia self-hosted da Immaginia.
//
// ⚠️ I PESI SI SCEGLIONO FRA QUELLI DICHIARATI, non fra quelli che la
// famiglia avrebbe. Ogni peso costa una riga di `@import "@fontsource/<fam>/
// <peso>.css"` in `fonts.css`/`fonts-design.css`, e caricarli tutti costerebbe
// megabyte: il caricamento pigro dei pesi e' una decisione, non una svista.
// Chiedere un peso non dichiarato non da' errore — il browser prende il piu'
// vicino e all'occorrenza lo ispessisce da solo (`faux bold`) — quindi la
// coppia somiglia a quella promessa senza esserlo. `tests/font-pairings.test.ts`
// lega i due capi: se qui compare un peso che il CSS non dichiara, diventa rossa.
// Caveat e' self-hosted nel solo 600; Fraunces in 400/500; Nunito e Instrument
// Sans in 400/700.

export type FontPairing = {
  id: string;
  titleFont: string;
  bodyFont: string;
  titleWeight: number;
  bodyWeight: number;
  titleColor: string;
  bodyColor: string;
  accent: string;
  align: "left" | "center";
};

const COPPIE_BASE: FontPairing[] = [
  { id: "modern", titleFont: "Space Grotesk", bodyFont: "Inter", titleWeight: 700, bodyWeight: 400, titleColor: "#111827", bodyColor: "#475569", accent: "#7C3AED", align: "left" },
  { id: "editorial", titleFont: "Playfair Display", bodyFont: "Source Serif 4", titleWeight: 700, bodyWeight: 400, titleColor: "#1C1917", bodyColor: "#57534E", accent: "#C2410C", align: "left" },
  { id: "elegant", titleFont: "Cormorant Garamond", bodyFont: "Manrope", titleWeight: 700, bodyWeight: 400, titleColor: "#312E81", bodyColor: "#475569", accent: "#A78BFA", align: "center" },
  { id: "bold", titleFont: "Anton", bodyFont: "Roboto", titleWeight: 400, bodyWeight: 400, titleColor: "#18181B", bodyColor: "#52525B", accent: "#F59E0B", align: "left" },
  { id: "friendly", titleFont: "Fredoka", bodyFont: "Nunito", titleWeight: 700, bodyWeight: 400, titleColor: "#0F766E", bodyColor: "#475569", accent: "#2DD4BF", align: "center" },
  { id: "tech", titleFont: "Sora", bodyFont: "IBM Plex Mono", titleWeight: 700, bodyWeight: 400, titleColor: "#0F172A", bodyColor: "#334155", accent: "#38BDF8", align: "left" },
  { id: "luxury", titleFont: "Bodoni Moda", bodyFont: "DM Sans", titleWeight: 700, bodyWeight: 400, titleColor: "#422006", bodyColor: "#57534E", accent: "#D97706", align: "center" },
  { id: "organic", titleFont: "Fraunces", bodyFont: "Work Sans", titleWeight: 500, bodyWeight: 400, titleColor: "#14532D", bodyColor: "#4B5563", accent: "#84CC16", align: "left" },
  { id: "minimal", titleFont: "Instrument Sans", bodyFont: "Inter", titleWeight: 700, bodyWeight: 400, titleColor: "#111827", bodyColor: "#6B7280", accent: "#D1D5DB", align: "left" },
  { id: "classic", titleFont: "Libre Baskerville", bodyFont: "Lato", titleWeight: 700, bodyWeight: 400, titleColor: "#1E293B", bodyColor: "#475569", accent: "#64748B", align: "center" },
  { id: "creative", titleFont: "Syne", bodyFont: "Figtree", titleWeight: 700, bodyWeight: 400, titleColor: "#701A75", bodyColor: "#52525B", accent: "#E879F9", align: "left" },
  { id: "handmade", titleFont: "Caveat", bodyFont: "Nunito", titleWeight: 600, bodyWeight: 400, titleColor: "#7C2D12", bodyColor: "#57534E", accent: "#FB923C", align: "center" },
];

// ─────────────────────────────────────────────────────────────────────────────
// LA GRIGLIA CURATA (voce 244, 28/8 — Marco: «minimo centinaia»).
//
// Le 12 coppie base cambiano VESTE, non voce: 8 palette di colore curate
// (notte, foresta, bordeaux, oceano, terracotta, grafite, viola, ambra)
// moltiplicate per le famiglie. Font e PESI restano quelli già self-hosted —
// è il vincolo del test dei pesi, e qui non si negozia: nessun peso nuovo,
// nessun byte nuovo di font. Il risultato: 12 × 8 coppie, meno le variants
// identiche alle base, tutte cercabili nel pannello.
// ─────────────────────────────────────────────────────────────────────────────
export interface PaletteCoppia {
  chiave: string;
  nome: string;
  titleColor: string;
  bodyColor: string;
  accent: string;
}

export const PALETTE_COPPIE: PaletteCoppia[] = [
  { chiave: "notte", nome: "Notte", titleColor: "#111827", bodyColor: "#4B5563", accent: "#6B7280" },
  { chiave: "foresta", nome: "Foresta", titleColor: "#14532D", bodyColor: "#4B5563", accent: "#16A34A" },
  { chiave: "bordeaux", nome: "Bordeaux", titleColor: "#7F1D1D", bodyColor: "#6B5555", accent: "#DC2626" },
  { chiave: "oceano", nome: "Oceano", titleColor: "#0C4A6E", bodyColor: "#475569", accent: "#0284C7" },
  { chiave: "terracotta", nome: "Terracotta", titleColor: "#7C2D12", bodyColor: "#6B5555", accent: "#EA580C" },
  { chiave: "grafite", nome: "Grafite", titleColor: "#18181B", bodyColor: "#71717A", accent: "#A1A1AA" },
  { chiave: "viola", nome: "Viola", titleColor: "#4C1D95", bodyColor: "#52525B", accent: "#7C3AED" },
  { chiave: "ambra", nome: "Ambra", titleColor: "#422006", bodyColor: "#6B5555", accent: "#D97706" },
];

const uguali = (a: FontPairing, p: PaletteCoppia): boolean =>
  a.titleColor === p.titleColor && a.bodyColor === p.bodyColor && a.accent === p.accent;

const varianti: FontPairing[] = COPPIE_BASE.flatMap((base) =>
  PALETTE_COPPIE.filter((p) => !uguali(base, p)).map((p) => ({
    id: `${base.id}-${p.chiave}`,
    titleFont: base.titleFont,
    bodyFont: base.bodyFont,
    titleWeight: base.titleWeight,
    bodyWeight: base.bodyWeight,
    titleColor: p.titleColor,
    bodyColor: p.bodyColor,
    accent: p.accent,
    align: base.align,
  })),
);

/** La lista COMPLETA del pannello: 12 coppie base + tutte le varianti di palette. */
export const FONT_PAIRINGS: FontPairing[] = [...COPPIE_BASE, ...varianti];

/** Le 12 coppie originarie, identiche a quelle curate a mano il 14/8. */
export const COPPIE_ORIGINALI = COPPIE_BASE;

export const fontPairingById = (id: string): FontPairing | undefined =>
  FONT_PAIRINGS.find((pairing) => pairing.id === id);

// ── LA COPPIA DEVE STARE DENTRO IL FOGLIO (#138) ─────────────────────────────
// Il conto era `max(300, min(680, foglio * 0,72))`: il 680 e' un tetto, lo 0,72
// la proporzione, e il 300 un PAVIMENTO SENZA SOFFITTO. Su un foglio da 240px
// dava 300, cioe' sessanta pixel di testo fuori dal foglio — invisibili
// nell'esportazione. Non e' un caso di laboratorio: i formati verticali stretti
// (storia, banner laterale, segnalibro) stanno sotto i 400px, e li' il pavimento
// vinceva sempre sulla proporzione.
//
// Il pavimento serve — su un foglio largo e basso una colonna larga 0,72 resta
// leggibile — ma non puo' superare il foglio: vale FINCHE' CI STA. Sui fogli
// larghi il risultato non cambia di un pixel, quindi le coppie gia' create sui
// formati normali restano dove sono.
export const larghezzaCoppia = (larghezzaFoglio: number): number =>
  Math.min(
    larghezzaFoglio,
    Math.max(300, Math.min(680, larghezzaFoglio * 0.72)),
  );
