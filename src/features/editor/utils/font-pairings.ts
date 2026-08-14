// Coppie tipografiche curate: non sono altre font da scaricare, ma buone
// partenze costruite con famiglie OFL gia self-hosted da Immaginia.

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

export const FONT_PAIRINGS: FontPairing[] = [
  { id: "modern", titleFont: "Space Grotesk", bodyFont: "Inter", titleWeight: 700, bodyWeight: 400, titleColor: "#111827", bodyColor: "#475569", accent: "#7C3AED", align: "left" },
  { id: "editorial", titleFont: "Playfair Display", bodyFont: "Source Serif 4", titleWeight: 700, bodyWeight: 400, titleColor: "#1C1917", bodyColor: "#57534E", accent: "#C2410C", align: "left" },
  { id: "elegant", titleFont: "Cormorant Garamond", bodyFont: "Manrope", titleWeight: 700, bodyWeight: 400, titleColor: "#312E81", bodyColor: "#475569", accent: "#A78BFA", align: "center" },
  { id: "bold", titleFont: "Anton", bodyFont: "Roboto", titleWeight: 400, bodyWeight: 400, titleColor: "#18181B", bodyColor: "#52525B", accent: "#F59E0B", align: "left" },
  { id: "friendly", titleFont: "Fredoka", bodyFont: "Nunito", titleWeight: 700, bodyWeight: 500, titleColor: "#0F766E", bodyColor: "#475569", accent: "#2DD4BF", align: "center" },
  { id: "tech", titleFont: "Sora", bodyFont: "IBM Plex Mono", titleWeight: 700, bodyWeight: 400, titleColor: "#0F172A", bodyColor: "#334155", accent: "#38BDF8", align: "left" },
  { id: "luxury", titleFont: "Bodoni Moda", bodyFont: "DM Sans", titleWeight: 700, bodyWeight: 400, titleColor: "#422006", bodyColor: "#57534E", accent: "#D97706", align: "center" },
  { id: "organic", titleFont: "Fraunces", bodyFont: "Work Sans", titleWeight: 700, bodyWeight: 400, titleColor: "#14532D", bodyColor: "#4B5563", accent: "#84CC16", align: "left" },
  { id: "minimal", titleFont: "Instrument Sans", bodyFont: "Inter", titleWeight: 600, bodyWeight: 400, titleColor: "#111827", bodyColor: "#6B7280", accent: "#D1D5DB", align: "left" },
  { id: "classic", titleFont: "Libre Baskerville", bodyFont: "Lato", titleWeight: 700, bodyWeight: 400, titleColor: "#1E293B", bodyColor: "#475569", accent: "#64748B", align: "center" },
  { id: "creative", titleFont: "Syne", bodyFont: "Figtree", titleWeight: 700, bodyWeight: 400, titleColor: "#701A75", bodyColor: "#52525B", accent: "#E879F9", align: "left" },
  { id: "handmade", titleFont: "Caveat", bodyFont: "Nunito", titleWeight: 700, bodyWeight: 400, titleColor: "#7C2D12", bodyColor: "#57534E", accent: "#FB923C", align: "center" },
];

export const fontPairingById = (id: string): FontPairing | undefined =>
  FONT_PAIRINGS.find((pairing) => pairing.id === id);
