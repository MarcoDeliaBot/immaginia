import { fabric } from "fabric";

import { Editor } from "@/features/editor/types";

// ─────────────────────────────────────────────────────────────────────────
// Presentazioni AI (#20) — "fammi una presentazione su X".
// Ispirato a presenton (Apache-2.0): prompt → deck strutturato. Ma qui è
// TUTTO nostro e gira nel nostro motore multi-pagina: ogni slide è una
// pagina 1920×1080 fatta di livelli fabric VERI e modificabili.
// L'AI (OpenRouter :free) restituisce l'outline; se non risponde (o siamo
// in demo) fallbackDeck genera comunque un deck deterministico decente.
// ─────────────────────────────────────────────────────────────────────────

export type SlideType = "title" | "content" | "section" | "closing";

export interface DeckSlide {
  type: SlideType;
  heading: string;
  subheading?: string;
  bullets?: string[];
}

export interface DeckSpec {
  title: string;
  subtitle: string;
  slides: DeckSlide[];
  palette: { bg: string; surface: string; primary: string; accent: string; text: string; muted: string };
  style: "corporate" | "vibrant" | "editorial";
}

const PALETTES: DeckSpec["palette"][] = [
  { bg: "#0E1533", surface: "#1B2450", primary: "#6C8CFF", accent: "#FFC24B", text: "#F5F7FF", muted: "#AEB8E8" },
  { bg: "#0E2A24", surface: "#14372F", primary: "#2BC48A", accent: "#FFD98A", text: "#F2FBF7", muted: "#9FC9B8" },
  { bg: "#FBF7F0", surface: "#F1E9DA", primary: "#B5432B", accent: "#E0A43B", text: "#241A12", muted: "#7A6A57" },
  { bg: "#12101F", surface: "#221C3A", primary: "#A855F7", accent: "#F472B6", text: "#F7F3FF", muted: "#C4B6E6" },
];

const STYLES: DeckSpec["style"][] = ["corporate", "vibrant", "editorial"];

const hash = (s: string) => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Font per stile
const fontFor = (style: DeckSpec["style"]) =>
  style === "editorial"
    ? { head: "Playfair Display", body: "Inter" }
    : style === "vibrant"
      ? { head: "Poppins", body: "Inter" }
      : { head: "Space Grotesk", body: "Inter" };

/** Outline deterministico dal prompt: sempre disponibile, anche offline. */
export const fallbackDeck = (prompt: string): DeckSpec => {
  const h = hash(prompt.toLowerCase().trim());
  const topic = cap(prompt.trim().replace(/\s+/g, " ").slice(0, 60)) || "La mia presentazione";
  const palette = PALETTES[h % PALETTES.length];
  const style = STYLES[h % STYLES.length];

  // struttura classica: titolo → intro → 3 punti → chiusura
  const slides: DeckSlide[] = [
    { type: "title", heading: topic, subheading: "Una presentazione di Immaginia" },
    {
      type: "content",
      heading: "Introduzione",
      bullets: [
        `Panoramica su “${topic}”`,
        "Obiettivi e contesto",
        "Cosa vedremo insieme",
      ],
    },
    {
      type: "content",
      heading: "Punti chiave",
      bullets: [
        "Primo aspetto fondamentale",
        "Secondo aspetto da considerare",
        "Terzo elemento distintivo",
      ],
    },
    {
      type: "section",
      heading: "In pratica",
      subheading: "Come applicarlo davvero",
    },
    {
      type: "content",
      heading: "Vantaggi",
      bullets: [
        "Più chiarezza e impatto",
        "Risparmio di tempo",
        "Risultati misurabili",
      ],
    },
    {
      type: "closing",
      heading: "Grazie",
      subheading: "Domande?",
    },
  ];

  return { title: topic, subtitle: "Una presentazione di Immaginia", slides, palette, style };
};

const asStr = (v: unknown, max: number, fb: string) =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fb;

/** Valida/ripara l'outline arrivato dall'AI. */
export const sanitizeDeck = (raw: any, prompt: string): DeckSpec => {
  const fb = fallbackDeck(prompt);
  if (!raw || typeof raw !== "object") return fb;

  const slidesRaw = Array.isArray(raw.slides) ? raw.slides : [];
  const slides: DeckSlide[] = slidesRaw
    .slice(0, 12)
    .map((s: any, i: number): DeckSlide => {
      const type: SlideType = ["title", "content", "section", "closing"].includes(s?.type)
        ? s.type
        : i === 0
          ? "title"
          : "content";
      const bullets = Array.isArray(s?.bullets)
        ? s.bullets
            .filter((b: unknown) => typeof b === "string" && b.trim())
            .slice(0, 6)
            .map((b: string) => b.trim().slice(0, 120))
        : undefined;
      return {
        type,
        heading: asStr(s?.heading, 70, `Slide ${i + 1}`),
        subheading: s?.subheading ? asStr(s.subheading, 120, "") : undefined,
        bullets: bullets && bullets.length ? bullets : undefined,
      };
    });

  if (!slides.length) return fb;
  // garantisci una slide titolo in testa
  if (slides[0].type !== "title") slides[0].type = "title";

  const hex = (v: any, d: string) =>
    typeof v === "string" && /^#[0-9a-fA-F]{3,8}$/.test(v.trim()) ? v.trim() : d;

  return {
    title: asStr(raw.title, 70, fb.title),
    subtitle: asStr(raw.subtitle, 120, fb.subtitle),
    slides,
    palette: {
      bg: hex(raw.palette?.bg, fb.palette.bg),
      surface: hex(raw.palette?.surface, fb.palette.surface),
      primary: hex(raw.palette?.primary, fb.palette.primary),
      accent: hex(raw.palette?.accent, fb.palette.accent),
      text: hex(raw.palette?.text, fb.palette.text),
      muted: hex(raw.palette?.muted, fb.palette.muted),
    },
    style: STYLES.includes(raw.style) ? raw.style : fb.style,
  };
};

// ── Costruzione di UNA slide sul canvas corrente (coord. del workspace) ──
const DECK_W = 1920;
const DECK_H = 1080;

const buildSlide = (
  editor: Editor,
  slide: DeckSlide,
  spec: DeckSpec,
  index: number,
  total: number,
) => {
  const canvas = editor.canvas;
  const ws = editor.getWorkspace();
  if (!ws) return;
  const L = ws.left ?? 0;
  const T = ws.top ?? 0;
  const W = ws.width ?? DECK_W;
  const H = ws.height ?? DECK_H;
  const p = spec.palette;
  const f = fontFor(spec.style);

  // sfondo pieno per tutte le slide (coerenza visiva del deck)
  editor.changeBackground(p.bg);

  const objs: fabric.Object[] = [];
  const tb = (text: string, o: Partial<fabric.ITextboxOptions>) =>
    new fabric.Textbox(text, {
      // @ts-ignore — richiesto dal loader JSON
      styles: {},
      fontFamily: f.body,
      fill: p.text,
      ...o,
    });

  // barra d'accento in alto a sinistra (firma visiva comune)
  if (slide.type === "content") {
    objs.push(
      new fabric.Rect({ left: L + W * 0.06, top: T + H * 0.12, width: W * 0.06, height: 10, fill: p.accent }),
    );
  }

  if (slide.type === "title") {
    objs.push(
      new fabric.Circle({ left: L + W * 0.66, top: T - H * 0.22, radius: W * 0.34, fill: p.primary, opacity: 0.9 }),
      new fabric.Circle({ left: L - W * 0.16, top: T + H * 0.66, radius: W * 0.2, fill: p.accent, opacity: 0.85 }),
    );
    const titleTb = tb(slide.heading, {
      left: L + W * 0.08, top: T + H * 0.32, width: W * 0.72,
      fontFamily: f.head, fontWeight: 700, fontSize: Math.round(W * 0.072), fill: p.text,
    });
    objs.push(titleTb);
    // il sottotitolo va SOTTO l'altezza reale del titolo (che può andare a capo)
    const subTop = (titleTb.top ?? 0) + titleTb.getScaledHeight() + H * 0.03;
    objs.push(
      tb(slide.subheading || spec.subtitle, {
        left: L + W * 0.08, top: subTop, width: W * 0.6,
        fontSize: Math.round(W * 0.026), fill: p.muted,
      }),
    );
  } else if (slide.type === "section") {
    objs.push(
      new fabric.Rect({ left: L, top: T + H * 0.44, width: W, height: H * 0.12, fill: p.primary, opacity: 0.18 }),
      new fabric.Rect({ left: L + W * 0.08, top: T + H * 0.4, width: W * 0.05, height: 12, fill: p.accent }),
    );
    const secTb = tb(slide.heading, {
      left: L + W * 0.08, top: T + H * 0.44, width: W * 0.84,
      fontFamily: f.head, fontWeight: 700, fontSize: Math.round(W * 0.06), fill: p.text, textAlign: "left",
    });
    objs.push(secTb);
    if (slide.subheading)
      objs.push(
        tb(slide.subheading, {
          left: L + W * 0.08, top: (secTb.top ?? 0) + secTb.getScaledHeight() + H * 0.02, width: W * 0.7,
          fontSize: Math.round(W * 0.024), fill: p.muted,
        }),
      );
  } else if (slide.type === "closing") {
    objs.push(
      new fabric.Circle({ left: L + W * 0.7, top: T + H * 0.5, radius: W * 0.34, fill: p.primary, opacity: 0.85 }),
    );
    const closeTb = tb(slide.heading, {
      left: L + W * 0.08, top: T + H * 0.38, width: W * 0.7,
      fontFamily: f.head, fontWeight: 700, fontSize: Math.round(W * 0.08), fill: p.text,
    });
    objs.push(closeTb);
    if (slide.subheading)
      objs.push(
        tb(slide.subheading, {
          left: L + W * 0.08, top: (closeTb.top ?? 0) + closeTb.getScaledHeight() + H * 0.03, width: W * 0.6,
          fontSize: Math.round(W * 0.03), fill: p.muted,
        }),
      );
  } else {
    // content: titolo + elenco puntato
    objs.push(
      tb(slide.heading, {
        left: L + W * 0.06, top: T + H * 0.16, width: W * 0.88,
        fontFamily: f.head, fontWeight: 700, fontSize: Math.round(W * 0.044), fill: p.text,
      }),
    );
    const bullets = slide.bullets ?? [];
    const startY = T + H * 0.32;
    const gap = H * 0.12;
    bullets.forEach((b, i) => {
      const y = startY + i * gap;
      objs.push(
        new fabric.Circle({ left: L + W * 0.07, top: y + H * 0.012, radius: W * 0.008, fill: p.accent }),
      );
      objs.push(
        tb(b, {
          left: L + W * 0.11, top: y, width: W * 0.8,
          fontSize: Math.round(W * 0.026), fill: p.text,
        }),
      );
    });
  }

  // numero pagina (tranne cover title)
  if (slide.type !== "title") {
    objs.push(
      tb(`${index + 1} / ${total}`, {
        left: L + W * 0.88, top: T + H * 0.92, width: W * 0.1,
        fontSize: Math.round(W * 0.016), fill: p.muted, textAlign: "right",
      }),
    );
  }

  objs.forEach((o) => canvas.add(o));
  canvas.requestRenderAll();
};

/**
 * Costruisce l'intero deck nel motore multi-pagina.
 * Sfrutta il fatto che switchPage verso una pagina VUOTA è sincrono
 * (ramo createWorkspace, niente loadFromJSON async): così addPage() dopo
 * ogni slide serializza la slide appena costruita e apre una pagina bianca
 * pronta per la successiva, tutto in modo deterministico.
 */
export const buildDeck = (editor: Editor, spec: DeckSpec) => {
  const canvas = editor.canvas;

  // 1) formato 16:9
  editor.changeSize({ width: DECK_W, height: DECK_H });

  // 1b) FIX allineamento slide (Marco 17/7): changeSize ridimensiona il
  // workspace ESISTENTE senza ricentrarlo, quindi la slide 1 resta
  // all'origine del vecchio formato; le slide successive nascono invece
  // da createWorkspace che le CENTRA (canvas.centerObject). Origini diverse
  // = slide 2..N sembrano spostate rispetto alla 1. Ricentriamo la slide 1
  // ESATTAMENTE come farà createWorkspace, così tutte le pagine condividono
  // la stessa origine.
  const ws0 = editor.getWorkspace() as fabric.Rect | undefined;
  if (ws0) {
    canvas.centerObject(ws0);
    ws0.setCoords();
  }

  // 2) svuota la pagina corrente → diventa la slide 1
  canvas
    .getObjects()
    .filter((o) => o.name !== "clip" && !(o as any).isGuide)
    .forEach((o) => canvas.remove(o));
  canvas.discardActiveObject();

  const total = spec.slides.length;
  buildSlide(editor, spec.slides[0], spec, 0, total);

  // 3) una pagina nuova per ogni slide successiva
  for (let i = 1; i < total; i++) {
    const ok = editor.addPage(); // sincrono per pagina vuota; serializza la precedente
    if (!ok) break; // raggiunto MAX_PAGES
    buildSlide(editor, spec.slides[i], spec, i, total);
  }

  // 4) torna alla prima slide
  const pages = editor.getPages();
  if (pages[0]) editor.switchPage(pages[0].id);
};
