import { fabric } from "fabric";

import { Editor } from "@/features/editor/types";

// ─────────────────────────────────────────────────────────────────────────────
// Magic Design v1 (#43) — "Fammi un post per un idraulico".
// L'AI (OpenRouter :free) restituisce una specifica JSON; questo modulo la
// trasforma in livelli veri sul foglio. Se l'AI non risponde (o siamo in
// demo), fallbackSpec genera comunque un design deterministico decente:
// la magia non lascia mai l'utente a mani vuote.
// ─────────────────────────────────────────────────────────────────────────────

export interface MagicSpec {
  headline: string;
  subhead: string;
  cta: string;
  palette: { bg: string; primary: string; accent: string; text: string };
  style: "bold" | "elegant" | "playful";
  imagePrompt?: string;
}

const PALETTES: MagicSpec["palette"][] = [
  { bg: "#1A1533", primary: "#7C3AED", accent: "#FFB13D", text: "#FFFFFF" },
  { bg: "#FFF7EC", primary: "#C2410C", accent: "#FFB13D", text: "#1A1533" },
  { bg: "#0E2A24", primary: "#2BC48A", accent: "#FFD98A", text: "#F2FBF7" },
  { bg: "#F4F1FB", primary: "#7C3AED", accent: "#C026D3", text: "#1A1533" },
  { bg: "#101828", primary: "#3B82F6", accent: "#67E8F9", text: "#F8FAFC" },
];

const STYLES: MagicSpec["style"][] = ["bold", "elegant", "playful"];

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Design deterministico dal prompt: sempre disponibile, anche offline. */
export const fallbackSpec = (prompt: string): MagicSpec => {
  const h = hash(prompt.toLowerCase().trim());
  const words = prompt.trim().split(/\s+/).slice(0, 5);
  return {
    headline: cap(words.join(" ")),
    subhead: "Qualità e passione, ogni giorno al tuo servizio.",
    cta: "Scopri di più",
    palette: PALETTES[h % PALETTES.length],
    style: STYLES[h % STYLES.length],
  };
};

/** Valida/ripara una specifica arrivata dall'AI. */
export const sanitizeSpec = (raw: any, prompt: string): MagicSpec => {
  const fb = fallbackSpec(prompt);
  if (!raw || typeof raw !== "object") return fb;
  const hex = (v: any, d: string) =>
    typeof v === "string" && /^#[0-9a-fA-F]{3,8}$/.test(v.trim()) ? v.trim() : d;
  return {
    headline: typeof raw.headline === "string" && raw.headline.trim() ? raw.headline.trim().slice(0, 60) : fb.headline,
    subhead: typeof raw.subhead === "string" && raw.subhead.trim() ? raw.subhead.trim().slice(0, 110) : fb.subhead,
    cta: typeof raw.cta === "string" && raw.cta.trim() ? raw.cta.trim().slice(0, 24) : fb.cta,
    palette: {
      bg: hex(raw.palette?.bg, fb.palette.bg),
      primary: hex(raw.palette?.primary, fb.palette.primary),
      accent: hex(raw.palette?.accent, fb.palette.accent),
      text: hex(raw.palette?.text, fb.palette.text),
    },
    style: STYLES.includes(raw.style) ? raw.style : fb.style,
    imagePrompt: typeof raw.imagePrompt === "string" ? raw.imagePrompt.slice(0, 160) : undefined,
  };
};

/** Costruisce il design sul foglio, livello per livello. */
export const buildMagicDesign = (editor: Editor, spec: MagicSpec) => {
  const canvas = editor.canvas;
  const ws = editor.getWorkspace();
  if (!ws) return;

  const L = ws.left ?? 0;
  const T = ws.top ?? 0;
  const W = ws.width ?? 1080;
  const H = ws.height ?? 1080;
  const p = spec.palette;

  editor.changeBackground(p.bg);

  const objs: fabric.Object[] = [];

  // — forme d'accento secondo lo stile
  if (spec.style === "bold") {
    objs.push(
      new fabric.Circle({
        left: L + W * 0.62, top: T - H * 0.18,
        radius: W * 0.42, fill: p.primary, opacity: 0.92, selectable: true,
      }),
      new fabric.Circle({
        left: L - W * 0.22, top: T + H * 0.72,
        radius: W * 0.3, fill: p.accent, opacity: 0.9,
      }),
    );
  } else if (spec.style === "elegant") {
    objs.push(
      new fabric.Rect({
        left: L + W * 0.1, top: T + H * 0.3,
        width: W * 0.16, height: 6, fill: p.accent,
      }),
      new fabric.Rect({
        left: L, top: T + H * 0.86,
        width: W, height: H * 0.14, fill: p.primary, opacity: 0.16,
      }),
    );
  } else {
    // playful: coriandoli di cerchi
    const spots: [number, number, number, string][] = [
      [0.12, 0.14, 0.05, p.accent],
      [0.85, 0.2, 0.04, p.primary],
      [0.78, 0.78, 0.06, p.accent],
      [0.16, 0.8, 0.045, p.primary],
      [0.5, 0.08, 0.03, p.accent],
    ];
    spots.forEach(([x, y, r, c]) =>
      objs.push(
        new fabric.Circle({
          left: L + W * x, top: T + H * y, radius: W * r, fill: c,
        }),
      ),
    );
  }

  // — tipografia secondo lo stile
  const headFont =
    spec.style === "elegant" ? "Fraunces" : spec.style === "playful" ? "Poppins" : "Space Grotesk";

  const headline = new fabric.Textbox(spec.headline, {
    left: L + W * 0.08,
    top: T + H * 0.34,
    width: W * 0.84,
    fontSize: Math.round(W * 0.085),
    fontFamily: headFont,
    fontWeight: 700,
    fill: p.text,
    textAlign: "center",
    // @ts-ignore — richiesto dal loader JSON
    styles: {},
  });

  // il sottotitolo si posiziona sotto l'altezza REALE del titolo (anche
  // quando va a capo su più righe)
  const headBottom = (headline.top ?? 0) + headline.getScaledHeight();
  const subhead = new fabric.Textbox(spec.subhead, {
    left: L + W * 0.14,
    top: headBottom + H * 0.03,
    width: W * 0.72,
    fontSize: Math.round(W * 0.034),
    fontFamily: "Inter",
    fill: p.text,
    opacity: 0.85,
    textAlign: "center",
    // @ts-ignore
    styles: {},
  });

  // — CTA a pillola
  const ctaFontSize = Math.round(W * 0.032);
  const ctaW = Math.max(W * 0.3, spec.cta.length * ctaFontSize * 0.62);
  const ctaH = ctaFontSize * 2.4;
  const cta = new fabric.Rect({
    left: L + (W - ctaW) / 2,
    top: T + H * 0.74,
    width: ctaW,
    height: ctaH,
    rx: ctaH / 2,
    ry: ctaH / 2,
    fill: p.accent,
  });
  const ctaText = new fabric.Textbox(spec.cta, {
    left: L + (W - ctaW) / 2,
    top: T + H * 0.74 + ctaH / 2 - ctaFontSize * 0.62,
    width: ctaW,
    fontSize: ctaFontSize,
    fontFamily: "Inter",
    fontWeight: 600,
    fill: p.bg,
    textAlign: "center",
    // @ts-ignore
    styles: {},
  });

  objs.push(headline, subhead, cta, ctaText);
  objs.forEach((o) => canvas.add(o));
  canvas.setActiveObject(headline);
  canvas.requestRenderAll();
};
