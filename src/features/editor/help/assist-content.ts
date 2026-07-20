// ─────────────────────────────────────────────────────────────────────────────
// ASSISTENTE "COME FUNZIONA" (Marco 20/7) — contenuti. Ogni argomento ha titolo,
// passi scritti (che l'assistente legge anche ad ALTA VOCE) e una "scena" per
// la demo animata. I testi vivono QUI (it + en, con ripiego su en per le altre
// lingue) e NON nei 32 dizionari i18n: sono paragrafi, gonfierebbero i file.
// ─────────────────────────────────────────────────────────────────────────────

import type { LucideIcon } from "lucide-react";
import {
  Type,
  Shapes,
  Palette,
  ImagePlus,
  Sparkles,
  Baseline,
  Layers,
  LayoutTemplate,
  Download,
  Globe,
  Keyboard,
} from "lucide-react";

export type Loc = { it: string; en: string };
export const loc = (l: Loc, lang: string): string => (lang === "it" ? l.it : l.en);

export type DemoScene =
  | "text"
  | "shapes"
  | "color"
  | "upload"
  | "sparkle"
  | "font"
  | "layers"
  | "template"
  | "download"
  | "publish"
  | "keys";

export interface HelpTopic {
  id: string;
  icon: LucideIcon;
  scene: DemoScene;
  /** parole chiave (it+en) per la ricerca */
  keywords: string;
  title: Loc;
  steps: Loc[];
}

export const HELP_TOPICS: HelpTopic[] = [
  {
    id: "add-text",
    icon: Type,
    scene: "text",
    keywords: "testo text scritta parola aggiungere scrivere titolo",
    title: { it: "Aggiungere del testo", en: "Add text" },
    steps: [
      { it: "Clicca «Testo» nella barra a sinistra.", en: "Click “Text” in the left sidebar." },
      { it: "Scegli un titolo, un sottotitolo o un corpo di testo: appare sul foglio.", en: "Pick a heading, subheading or body text: it appears on the canvas." },
      { it: "Fai doppio clic per scriverci dentro e trascina per spostarlo.", en: "Double-click to type into it, and drag to move it." },
    ],
  },
  {
    id: "shapes",
    icon: Shapes,
    scene: "shapes",
    keywords: "forme elementi shape quadrato cerchio icone frecce adesivi",
    title: { it: "Aggiungere forme ed elementi", en: "Add shapes and elements" },
    steps: [
      { it: "Apri «Elementi» a sinistra.", en: "Open “Elements” on the left." },
      { it: "Cerca (es. «quadrato», «cuore») oppure sfoglia le categorie.", en: "Search (e.g. “square”, “heart”) or browse the categories." },
      { it: "Clicca una forma per aggiungerla; poi ridimensionala dagli angoli.", en: "Click a shape to add it, then resize it from the corners." },
    ],
  },
  {
    id: "colors",
    icon: Palette,
    scene: "color",
    keywords: "colore colori riempimento bordo tinta palette color fill",
    title: { it: "Cambiare i colori", en: "Change colors" },
    steps: [
      { it: "Seleziona un oggetto: a destra appare «Colore riempimento».", en: "Select an object: “Fill color” appears on the right." },
      { it: "Scegli un campione rapido o apri il selettore per qualsiasi tinta.", en: "Pick a quick swatch or open the picker for any color." },
      { it: "Nella sezione «Bordo» aggiungi spessore e colore del contorno.", en: "In the “Border” section add outline thickness and color." },
    ],
  },
  {
    id: "image",
    icon: ImagePlus,
    scene: "upload",
    keywords: "immagine foto caricare upload picture photo carica",
    title: { it: "Caricare un'immagine", en: "Upload an image" },
    steps: [
      { it: "Clicca «Immagini» a sinistra, poi «Carica».", en: "Click “Images” on the left, then “Upload”." },
      { it: "Scegli un file dal computer (oppure incolla con Ctrl+V).", en: "Choose a file from your computer (or paste with Ctrl+V)." },
      { it: "Trascinala sul foglio e ridimensionala come vuoi.", en: "Drag it onto the canvas and resize as you like." },
    ],
  },
  {
    id: "remove-bg",
    icon: Sparkles,
    scene: "sparkle",
    keywords: "sfondo rimuovere scontornare background remove ai magia trasparente",
    title: { it: "Rimuovere lo sfondo (AI)", en: "Remove the background (AI)" },
    steps: [
      { it: "Seleziona un'immagine sul foglio.", en: "Select an image on the canvas." },
      { it: "Nel pannello a destra clicca «Rimuovi sfondo».", en: "In the right panel click “Remove background”." },
      { it: "L'AI ritaglia il soggetto: lo sfondo diventa trasparente. È gratis.", en: "The AI cuts out the subject: the background becomes transparent. It's free." },
    ],
  },
  {
    id: "fonts",
    icon: Baseline,
    scene: "font",
    keywords: "font carattere tipo scrittura typeface famiglia",
    title: { it: "Cambiare font", en: "Change the font" },
    steps: [
      { it: "Seleziona un testo: in alto compare il nome del font.", en: "Select a text: its font name shows in the top bar." },
      { it: "Cliccalo per aprire l'elenco (79 famiglie) e scegline una.", en: "Click it to open the list (79 families) and pick one." },
      { it: "Con «Stili» applichi in un clic una coppia titolo+corpo abbinata.", en: "With “Styles” you can apply a matched heading+body pair in one click." },
    ],
  },
  {
    id: "layers",
    icon: Layers,
    scene: "layers",
    keywords: "livelli ordine sopra sotto primo piano layers avanti indietro",
    title: { it: "Ordinare i livelli (davanti/dietro)", en: "Order layers (front/back)" },
    steps: [
      { it: "Clic destro su un oggetto → scegli «Sposta avanti/indietro».", en: "Right-click an object → choose “Bring forward / Send backward”." },
      { it: "Oppure usa le scorciatoie Ctrl+] e Ctrl+[ (con Alt = primo/ultimo).", en: "Or use Ctrl+] and Ctrl+[ (with Alt = front/back)." },
      { it: "Con «Mostra livelli» (Alt+1) vedi e riordini tutta la pila.", en: "With “Show layers” (Alt+1) you see and reorder the whole stack." },
    ],
  },
  {
    id: "templates",
    icon: LayoutTemplate,
    scene: "template",
    keywords: "template modello partenza esempio pronto start",
    title: { it: "Partire da un template", en: "Start from a template" },
    steps: [
      { it: "Clicca «Template» a sinistra.", en: "Click “Templates” on the left." },
      { it: "Scegline uno: si apre già pronto da personalizzare.", en: "Pick one: it opens ready to customize." },
      { it: "Cambia testi, colori e immagini — resta tutto modificabile.", en: "Change text, colors and images — everything stays editable." },
    ],
  },
  {
    id: "export",
    icon: Download,
    scene: "download",
    keywords: "esportare scaricare download png jpg pdf salva export",
    title: { it: "Scaricare il progetto", en: "Download your design" },
    steps: [
      { it: "In alto a destra clicca «Esporta».", en: "Top-right, click “Export”." },
      { it: "Scegli il formato: PNG, JPG, PDF, SVG…", en: "Choose the format: PNG, JPG, PDF, SVG…" },
      { it: "Il file si scarica sul tuo computer. Il salvataggio è automatico.", en: "The file downloads to your computer. Saving is automatic." },
    ],
  },
  {
    id: "publish",
    icon: Globe,
    scene: "publish",
    keywords: "pubblicare profilo social galleria condividere publish share",
    title: { it: "Pubblicare nel profilo (Social)", en: "Publish to your profile (Social)" },
    steps: [
      { it: "Prima scegli il tuo @handle in Impostazioni account.", en: "First choose your @handle in Account settings." },
      { it: "Apri «Condividi» (in alto) → «Pubblica nel profilo».", en: "Open “Share” (top) → “Publish to profile”." },
      { it: "Il design appare sul tuo profilo e nella Galleria pubblica.", en: "Your design appears on your profile and in the public Gallery." },
    ],
  },
  {
    id: "shortcuts",
    icon: Keyboard,
    scene: "keys",
    keywords: "scorciatoie tasti tastiera shortcut keyboard rapidi",
    title: { it: "Scorciatoie da tastiera", en: "Keyboard shortcuts" },
    steps: [
      { it: "Annulla/Ripeti: Ctrl+Z / Ctrl+Y. Copia/Incolla: Ctrl+C / Ctrl+V.", en: "Undo/Redo: Ctrl+Z / Ctrl+Y. Copy/Paste: Ctrl+C / Ctrl+V." },
      { it: "Duplica: Ctrl+D. Raggruppa: Ctrl+G. Seleziona tutto: Ctrl+A.", en: "Duplicate: Ctrl+D. Group: Ctrl+G. Select all: Ctrl+A." },
      { it: "Livelli: Ctrl+] / Ctrl+[. Strumenti: V, T, R, C, L. Livelli: Alt+1.", en: "Layers: Ctrl+] / Ctrl+[. Tools: V, T, R, C, L. Layers panel: Alt+1." },
    ],
  },
];

/** testo unico (per la lettura vocale): titolo + passi numerati */
export const topicSpeech = (t: HelpTopic, lang: string): string =>
  `${loc(t.title, lang)}. ` + t.steps.map((s) => loc(s, lang)).join(" ");
