// ─────────────────────────────────────────────────────────────────────────────
// UN PROGETTO COMPLETO IN UNA CHIAMATA SOLA (31/7, richiesta di Marco).
//
//   «Non voglio la necessità di aprire il progetto nel browser per svuotare una
//    coda, né una sequenza manuale upload → progetto → comandi. L'agente deve
//    poter creare un post completo in autonomia in una sola chiamata.»
//
// ── PERCHÉ UNA DESCRIZIONE E NON IL JSON DI FABRIC ──
// Lasciar scrivere il JSON di Fabric a un assistente sembra la strada corta, ed
// è la trappola: un campo sbagliato **non dà nessun errore**. Il progetto si
// salva, si apre, e il foglio è storto — un testo fuori pagina, un colore che
// non esiste, un'immagine stirata. Si scopre guardando, cioè tardi.
//
// Qui l'assistente descrive **cosa vuole** con parole verificabili, e il
// compilatore qui sotto produce il JSON. Ogni campo ha un tipo, un limite e un
// valore di riposo: ciò che non passa lo schema non arriva mai al documento.
//
// ── PERCHÉ IL COMPILATORE È PURO ──
// Costruire il JSON di Fabric **non richiede un canvas**: il canvas serve per
// *disegnarlo*. Questa distinzione è tutta la ragione per cui il progetto nasce
// già pieno dal server, senza aspettare che qualcuno lo apra nel browser — che
// era il difetto della strada coi comandi in coda.
//
// E puro vuol dire misurabile: la geometria di una grafica si verifica
// contando i pixel, non guardando lo schermo.
// ─────────────────────────────────────────────────────────────────────────────

import { z } from "zod";

import { BUTTON_CATALOG } from "@/features/editor/utils/buttons";
import {
  FRAME_CATALOG,
  FRAME_PLACEHOLDER_FILL,
  getFrameDef,
} from "@/features/editor/utils/frame-shapes";
import { CHART_PALETTE } from "@/features/editor/utils/charts";
import { NOMI_ICONE, type IconaRisolta } from "@/features/mcp/icone-mcp";
import {
  corseScure,
  MARGINE_QR,
  matriceQr,
  MAX_QR_TESTO,
  motivoQrIllegibile,
} from "@/features/mcp/qr-mcp";

/** Le cornici porta-foto vere del prodotto. */
export const ID_CORNICI = FRAME_CATALOG.map((f) => f.id) as unknown as [
  string,
  ...string[],
];

/** Gli id dei bottoni veri del prodotto: si scelgono, non si inventano. */
export const ID_BOTTONI = BUTTON_CATALOG.map((b) => b.id) as unknown as [
  string,
  ...string[],
];

// ── LIMITI ───────────────────────────────────────────────────────────────────
// Scelti per non impedire una grafica professionale vera: una locandina con
// sessanta elementi esiste, una con seicento è un errore di ciclo. I file: 8 MB
// l'uno perché una foto da telefono ci sta, 24 MB in tutto perché oltre non è
// più un post, è un archivio.
export const MAX_LIVELLI = 120;
/** Lo stesso tetto dell'editor (`pages.ts`): due limiti diversi per la stessa
 *  cosa sono due limiti di cui uno prima o poi si dimentica. */
export const MAX_PAGINE = 30;
export const MAX_ASSET = 24;
export const MAX_ASSET_BYTE = 8 * 1024 * 1024;
export const MAX_ASSET_TOTALE_BYTE = 24 * 1024 * 1024;
export const MAX_TESTO = 5_000;
export const LATO_MIN = 50;
export const LATO_MAX = 8_000;

/** Richiesta minima dell'app: il server decide tutto il resto. */
export const progettoDaBriefSchema = z.object({
  brief: z.string().trim().min(1).max(500),
  /** Vedi `progettoCompletoSchema`: la stessa protezione sulle due strade. */
  idempotencyKey: z.string().trim().min(1).max(200).optional(),
}).strict();

/** `#rgb`, `#rrggbb`, `#rrggbbaa` o `transparent`. Niente `red`, niente `rgb()`. */
const colore = z
  .string()
  .trim()
  .regex(
    /^(#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})|transparent)$/,
    "colore: usa #rgb, #rrggbb, #rrggbbaa o transparent",
  );

// I font sono quelli che il prodotto serve davvero (self-hosted `@fontsource`).
// Un nome inventato non dà errore: il browser ripiega su un font di sistema e
// la grafica esce diversa da come l'assistente la immaginava — in silenzio.
export const FONT_AMMESSI = [
  "Inter",
  "Space Grotesk",
  "Fraunces",
  "JetBrains Mono",
  "Playfair Display",
  "Montserrat",
  "Lora",
  "Oswald",
  "Raleway",
  "Poppins",
  "Bebas Neue",
  "Arial",
  "Georgia",
  "Times New Roman",
] as const;

const numeroFinito = (min: number, max: number) =>
  z.number().refine((n) => Number.isFinite(n), "numero non finito").pipe(z.number().min(min).max(max));

/** Le coordinate ammettono il fuori-foglio: un elemento a cavallo del bordo è
 *  una scelta grafica normale (una foto al vivo, un cerchio tagliato). */
const coordinata = numeroFinito(-20_000, 20_000);
const misura = numeroFinito(1, 20_000);

const comune = {
  x: coordinata,
  y: coordinata,
  angolo: numeroFinito(-360, 360).optional(),
  opacita: numeroFinito(0, 1).optional(),
  /** Nome mostrato nel pannello Livelli. Il campo `name` di Fabric è
   *  riservato (clip/guide/group…), quindi l'etichetta va in `label`. */
  etichetta: z.string().trim().max(120).optional(),
};

const livelloTesto = z.object({
  tipo: z.literal("testo"),
  ...comune,
  testo: z.string().min(1).max(MAX_TESTO),
  larghezza: misura,
  dimensione: numeroFinito(4, 800),
  font: z.enum(FONT_AMMESSI).optional(),
  colore: colore.optional(),
  allineamento: z.enum(["left", "center", "right", "justify"]).optional(),
  grassetto: z.boolean().optional(),
  corsivo: z.boolean().optional(),
  sottolineato: z.boolean().optional(),
  interlinea: numeroFinito(0.5, 4).optional(),
  spaziatura: numeroFinito(-200, 2000).optional(),
});

const livelloForma = z.object({
  tipo: z.literal("forma"),
  ...comune,
  forma: z.enum(["rettangolo", "ellisse", "triangolo", "linea", "freccia", "stella"]),
  larghezza: misura,
  altezza: misura,
  colore: colore.optional(),
  bordo: colore.optional(),
  spessoreBordo: numeroFinito(0, 200).optional(),
  /** Angoli arrotondati, solo per il rettangolo. */
  raggio: numeroFinito(0, 2000).optional(),
});

const livelloImmagine = z.object({
  tipo: z.literal("immagine"),
  ...comune,
  /** L'`id` di un asset mandato con la stessa chiamata, oppure… */
  asset: z.string().trim().min(1).max(64).optional(),
  /** …un indirizzo di un file già caricato su Immaginia. */
  url: z.string().trim().url().max(2_000).optional(),
  larghezza: misura,
  altezza: misura,
  /** Testo alternativo: serve a chi non vede l'immagine, e alla SEO. */
  descrizione: z.string().trim().max(300).optional(),
});

// ── BOTTONI (31/7, voce 18) ──────────────────────────────────────────────────
// Si scelgono **per nome dal catalogo vero** (`utils/buttons.ts`), non si
// descrivono: sono sedici stili disegnati apposta — pillole, gradienti, bordi,
// frecce, ombre — e lasciarli reinventare a un assistente darebbe pulsanti che
// somigliano a quelli di Immaginia senza esserlo. Il testo sopra è un normale
// livello di testo, esattamente come fa una persona nell'editor.
const livelloBottone = z.object({
  tipo: z.literal("bottone"),
  ...comune,
  stile: z.enum(ID_BOTTONI),
  /** Scritta dentro il pulsante. Senza, resta il pulsante nudo. */
  testo: z.string().trim().max(120).optional(),
  coloreTesto: colore.optional(),
  /** Il pulsante ha una misura sua (280×88): questa la scala, non la deforma. */
  scala: numeroFinito(0.2, 6).optional(),
});

// ── TABELLE ──────────────────────────────────────────────────────────────────
const livelloTabella = z.object({
  tipo: z.literal("tabella"),
  ...comune,
  /** Prima riga = intestazione, come nell'editor. */
  righe: z.array(z.array(z.string().max(200)).min(1).max(8)).min(1).max(30),
  larghezza: misura.optional(),
  coloreIntestazione: colore.optional(),
});

// ── ICONE (voce 18) ──────────────────────────────────────────────────────────
// Si chiedono per NOME e diventano tracciati veri, non immagini: un'icona
// incollata come immagine non si ricolora, non si ingrandisce senza sgranare e
// non si modifica.
const livelloIcona = z.object({
  tipo: z.literal("icona"),
  ...comune,
  nome: z.enum(NOMI_ICONE),
  /** Il lato del quadrato in cui sta. Le icone sono quadrate. */
  misura: numeroFinito(8, 4000),
  colore: colore.optional(),
});

// ── ADESIVI ──────────────────────────────────────────────────────────────────
// Le 101 illustrazioni di `public/stickers` (MIT, verificate il 16/7). Sono
// disegni complessi con decine di tracciati: entrano come **immagine** che
// punta al file, non ricostruiti a mano. Il limite è dichiarato nella
// descrizione dello strumento — non si ricolorano.
const livelloAdesivo = z.object({
  tipo: z.literal("adesivo"),
  ...comune,
  file: z.string().trim().regex(/^[a-z0-9-]+\.svg$/, "nome file dell'adesivo, es. day1-ipod.svg"),
  larghezza: misura,
  altezza: misura,
});

// ── CORNICI PORTA-FOTO ───────────────────────────────────────────────────────
// `frame-shapes.ts` è **puro** e dà il tracciato di ognuna. Senza foto dentro
// resta il grigio segnaposto, che è esattamente ciò che si vede nell'editor
// prima di trascinarci un'immagine.
const livelloCornice = z.object({
  tipo: z.literal("cornice"),
  ...comune,
  forma: z.enum(ID_CORNICI),
  larghezza: misura,
  altezza: misura,
  colore: colore.optional(),
});

// ── GRAFICI: BARRE, TORTA E LINEA ────────────────────────────────────────────
// Le barre sono della rel. 82; torta e linea arrivano con la rel. 84 e chiudono
// il pezzo che mancava. `stile` ha un valore di riposo: le chiamate scritte
// prima della rel. 84 non nominano il campo e devono continuare a dare la
// stessa identica grafica di allora — un valore predefinito diverso avrebbe
// cambiato in silenzio il risultato di chi non ha cambiato niente.
const livelloGrafico = z.object({
  tipo: z.literal("grafico"),
  ...comune,
  stile: z.enum(["barre", "torta", "linea"]).default("barre"),
  dati: z
    .array(z.object({ etichetta: z.string().trim().min(1).max(40), valore: numeroFinito(0, 1e9) }))
    .min(1)
    .max(12),
  larghezza: misura,
  altezza: misura,
  colori: z.array(colore).max(12).optional(),
});

// ── QR ───────────────────────────────────────────────────────────────────────
// Quadrato per costruzione: un QR schiacciato non si legge, quindi si chiede UN
// lato e non due. I colori si possono cambiare, ma non fino a rovinarlo — il
// controllo sta in `qr-mcp.ts` e il livello viene **saltato con un motivo**,
// non consegnato illeggibile.
const livelloQr = z.object({
  tipo: z.literal("qr"),
  ...comune,
  testo: z.string().trim().min(1).max(MAX_QR_TESTO),
  lato: misura,
  colore: colore.optional(),
  sfondo: colore.optional(),
  correzione: z.enum(["L", "M", "Q", "H"]).default("M"),
});

export const livelloSchema = z.discriminatedUnion("tipo", [
  livelloTesto,
  livelloForma,
  livelloImmagine,
  livelloBottone,
  livelloTabella,
  livelloIcona,
  livelloAdesivo,
  livelloCornice,
  livelloGrafico,
  livelloQr,
]);

export const assetSchema = z.object({
  id: z.string().trim().min(1).max(64),
  nome: z.string().trim().min(1).max(200),
  tipo: z.enum(["png", "jpg", "jpeg", "webp", "svg"]),
  /** Contenuto in base64, senza il prefisso `data:`. */
  base64: z.string().min(4),
});

export const progettoCompletoSchema = z
  .object({
    nome: z.string().trim().min(1).max(200),
    larghezza: z.number().int().min(LATO_MIN).max(LATO_MAX),
    altezza: z.number().int().min(LATO_MIN).max(LATO_MAX),
    template: z.boolean().optional(),
    /** Il tuo id per questa richiesta: mandarla due volte non crea due
     *  progetti, restituisce il primo. Vedi la voce 81 (7/8). */
    idempotencyKey: z.string().trim().min(1).max(200).optional(),
    sfondo: colore.optional(),
    asset: z.array(assetSchema).max(MAX_ASSET).optional(),
    /** I livelli della prima pagina. Resta il modo più semplice di dire
     *  «una pagina sola», che è il caso comune. */
    livelli: z.array(livelloSchema).max(MAX_LIVELLI).optional(),
    // ── PAGINE MULTIPLE (31/7, voce 18) ──
    // Un carosello o una presentazione sono più fogli della stessa misura:
    // `projects` ha UNA coppia `width`/`height`, quindi le pagine condividono
    // le misure del progetto — non è una semplificazione, è come è fatto il
    // modello dati, e dirlo qui evita che qualcuno provi a mandarne di diverse.
    pagine: z
      .array(
        z.object({
          nome: z.string().trim().max(120).optional(),
          livelli: z.array(livelloSchema).max(MAX_LIVELLI),
        }),
      )
      .max(MAX_PAGINE)
      .optional(),
  })
  .strict()
  .refine((v) => Boolean(v.livelli?.length) || Boolean(v.pagine?.length), {
    message: "serve almeno `livelli` o `pagine`: un progetto senza contenuto non e' un progetto",
  })
  .refine((v) => !(v.livelli?.length && v.pagine?.length), {
    message: "usa `livelli` (una pagina) OPPURE `pagine` (piu' pagine), non tutti e due",
  });

export type ProgettoCompleto = z.infer<typeof progettoCompletoSchema>;

/** Trasforma una frase nominale in un progetto vero con livelli separati. */
export const creaProgettoDaBrief = (briefGrezzo: string): ProgettoCompleto => {
  const brief = briefGrezzo.trim().replace(/\s+/g, " ");
  const titolo = brief.charAt(0).toLocaleUpperCase("it") + brief.slice(1);
  return progettoCompletoSchema.parse({
    nome: titolo.slice(0, 200),
    larghezza: 1080,
    altezza: 1350,
    sfondo: "#fffaf2",
    livelli: [
      { tipo: "forma", forma: "ellisse", x: 710, y: -120, larghezza: 520, altezza: 520, colore: "#f97316", etichetta: "Accento arancione" },
      { tipo: "forma", forma: "rettangolo", x: 70, y: 110, larghezza: 12, altezza: 170, colore: "#7c3aed", raggio: 6, etichetta: "Segno grafico" },
      { tipo: "testo", testo: titolo, x: 110, y: 150, larghezza: 820, dimensione: 78, font: "Space Grotesk", colore: "#1a1533", grassetto: true, interlinea: 1.04, etichetta: "Titolo" },
      { tipo: "testo", testo: "Idee, ispirazione e soluzioni pensate per te.", x: 110, y: 620, larghezza: 760, dimensione: 38, font: "Inter", colore: "#554d70", interlinea: 1.2, etichetta: "Sottotitolo" },
      { tipo: "forma", forma: "rettangolo", x: 110, y: 850, larghezza: 420, altezza: 112, colore: "#7c3aed", raggio: 56, etichetta: "Pulsante" },
      { tipo: "testo", testo: "Scopri di più", x: 110, y: 882, larghezza: 420, dimensione: 36, font: "Inter", colore: "#ffffff", allineamento: "center", grassetto: true, etichetta: "Testo pulsante" },
    ],
  });
};
export type LivelloSpec = z.infer<typeof livelloSchema>;

// ── IL COMPILATORE ───────────────────────────────────────────────────────────

export interface AssetRisolto {
  id: string;
  url: string;
  /** Misura intrinseca del bitmap, necessaria per calcolare la scala Fabric. */
  larghezza?: number;
  altezza?: number;
}

/** Un oggetto Fabric, nella forma che l'editor sa rileggere. */
type OggettoFabric = Record<string, unknown>;

const base = (l: { x: number; y: number; angolo?: number; opacita?: number; etichetta?: string }) => ({
  left: l.x,
  top: l.y,
  angle: l.angolo ?? 0,
  opacity: l.opacita ?? 1,
  // `name` è riservato da Fabric per clip/guide/group: l'etichetta dell'utente
  // va in `label`, altrimenti il pannello Livelli mostra il nome sbagliato e
  // certi strumenti smettono di riconoscere l'oggetto.
  ...(l.etichetta ? { label: l.etichetta } : {}),
  // `originX/Y` espliciti: il valore di riposo di Fabric è `left`/`top`, ma
  // scriverlo evita che una versione futura cambi la geometria sotto ai piedi.
  originX: "left",
  originY: "top",
});

const compilaTesto = (l: z.infer<typeof livelloTesto>): OggettoFabric => ({
  type: "textbox",
  ...base(l),
  text: l.testo,
  width: l.larghezza,
  fontSize: l.dimensione,
  fontFamily: l.font ?? "Inter",
  fill: l.colore ?? "#1a1533",
  textAlign: l.allineamento ?? "left",
  fontWeight: l.grassetto ? "bold" : "normal",
  fontStyle: l.corsivo ? "italic" : "normal",
  underline: Boolean(l.sottolineato),
  lineHeight: l.interlinea ?? 1.16,
  charSpacing: l.spaziatura ?? 0,
  // ⚠️ OBBLIGATORIO: un Textbox senza `styles` fa esplodere Fabric al
  // caricamento. È scritto in CLAUDE.md fra i difetti già pagati una volta.
  styles: {},
  editable: true,
});

const compilaForma = (l: z.infer<typeof livelloForma>): OggettoFabric => {
  const comuneForma = {
    ...base(l),
    fill: l.colore ?? "#7c3aed",
    stroke: l.bordo ?? null,
    strokeWidth: l.spessoreBordo ?? 0,
  };
  switch (l.forma) {
    case "ellisse":
      return {
        type: "ellipse",
        ...comuneForma,
        rx: l.larghezza / 2,
        ry: l.altezza / 2,
        width: l.larghezza,
        height: l.altezza,
      };
    case "triangolo":
      return { type: "triangle", ...comuneForma, width: l.larghezza, height: l.altezza };
    case "stella":
      return {
        type: "polygon",
        ...comuneForma,
        points: puntiStella(l.larghezza, l.altezza),
        width: l.larghezza,
        height: l.altezza,
      };
    case "linea":
    case "freccia": {
      // ⚠️ MAI `fabric.Line` dentro un gruppo stilizzato (non compensa lo
      // `strokeWidth`) — CLAUDE.md. Qui è un oggetto di primo livello, quindi
      // è sicuro; la freccia aggiunge una punta come poligono a parte.
      const linea: OggettoFabric = {
        type: "line",
        ...base(l),
        x1: 0,
        y1: 0,
        x2: l.larghezza,
        y2: 0,
        stroke: l.bordo ?? l.colore ?? "#1a1533",
        strokeWidth: l.spessoreBordo && l.spessoreBordo > 0 ? l.spessoreBordo : 2,
        fill: null,
      };
      return linea;
    }
    case "rettangolo":
    default:
      return {
        type: "rect",
        ...comuneForma,
        width: l.larghezza,
        height: l.altezza,
        rx: l.raggio ?? 0,
        ry: l.raggio ?? 0,
      };
  }
};

/** Punti di una stella a cinque punte dentro il riquadro dato. */
const puntiStella = (w: number, h: number) => {
  const punti: { x: number; y: number }[] = [];
  const cx = w / 2;
  const cy = h / 2;
  for (let i = 0; i < 10; i += 1) {
    const raggio = i % 2 === 0 ? 0.5 : 0.22;
    const ang = (Math.PI / 5) * i - Math.PI / 2;
    punti.push({ x: cx + Math.cos(ang) * w * raggio, y: cy + Math.sin(ang) * h * raggio });
  }
  return punti;
};

const compilaImmagine = (
  l: z.infer<typeof livelloImmagine>,
  asset: Omit<AssetRisolto, "id">,
): OggettoFabric => ({
  type: "image",
  ...base(l),
  src: asset.url,
  width: asset.larghezza ?? l.larghezza,
  height: asset.altezza ?? l.altezza,
  ...(asset.larghezza && asset.altezza
    ? {
        scaleX: l.larghezza / asset.larghezza,
        scaleY: l.altezza / asset.altezza,
      }
    : {}),
  // `crossOrigin` serve o l'esportazione «sporca» il canvas e il PNG non esce.
  crossOrigin: "anonymous",
  ...(l.descrizione ? { altText: l.descrizione } : {}),
});

// ── I GRUPPI, E LA TRAPPOLA DELLE COORDINATE ─────────────────────────────────
// Fabric serializza i figli di un gruppo **relativi al CENTRO del gruppo**, non
// al suo angolo. Costruire un gruppo a mano con coordinate assolute dà un
// oggetto che si apre **scomposto**, con le celle sparpagliate — e non dà
// nessun errore. Questa funzione fa la traduzione in un posto solo, così non
// c'è un secondo posto dove sbagliarla.
const gruppo = (
  figli: OggettoFabric[],
  larghezza: number,
  altezza: number,
  fuori: Record<string, unknown>,
): OggettoFabric => ({
  type: "group",
  width: larghezza,
  height: altezza,
  ...fuori,
  objects: figli.map((f) => ({
    ...f,
    left: (f.left as number) - larghezza / 2,
    top: (f.top as number) - altezza / 2,
  })),
});

const compilaBottone = (l: z.infer<typeof livelloBottone>): OggettoFabric | null => {
  const def = BUTTON_CATALOG.find((b) => b.id === l.stile);
  if (!def) return null;
  const { w, h, r } = def;
  const figli: OggettoFabric[] = [
    {
      type: "rect",
      left: 0,
      top: 0,
      width: w,
      height: h,
      rx: r,
      ry: r,
      // Il gradiente si serializza nella forma che Fabric rilegge: `type`,
      // `coords` e `colorStops`. Un gradiente scritto male non dà errore —
      // dà un pulsante nero.
      fill: def.gradient
        ? {
            type: "linear",
            gradientUnits: "pixels",
            coords: { x1: 0, y1: 0, x2: w, y2: h },
            colorStops: [
              { offset: 0, color: def.gradient[0] },
              { offset: 1, color: def.gradient[1] },
            ],
          }
        : (def.fill ?? ""),
      stroke: def.stroke ?? null,
      strokeWidth: def.strokeWidth ?? 0,
      originX: "left",
      originY: "top",
      ...(def.shadow
        ? { shadow: { color: "rgba(26,21,51,0.28)", blur: 16, offsetX: 0, offsetY: 8 } }
        : {}),
    },
  ];
  if (l.testo) {
    // Il testo si centra sul pulsante: un testo con `originX: left` messo a
    // metà larghezza uscirebbe dal bordo destro.
    figli.push({
      type: "textbox",
      left: 0,
      top: h / 2 - 16,
      width: w,
      text: l.testo,
      fontSize: 28,
      fontFamily: "Inter",
      fontWeight: "bold",
      fill: l.coloreTesto ?? (def.fill || def.gradient ? "#ffffff" : "#1a1533"),
      textAlign: "center",
      styles: {},
      originX: "left",
      originY: "top",
    });
  }
  const scala = l.scala ?? 1;
  return gruppo(figli, w, h, {
    ...base(l),
    scaleX: scala,
    scaleY: scala,
    ...(l.etichetta ? {} : { label: "Pulsante" }),
  });
};

// La tabella rispecchia `utils/tables.ts`: stessa altezza di riga, stessa
// intestazione viola, stesse righe alternate. Se le due divergessero, una
// tabella creata dall'assistente sarebbe riconoscibile a occhio da una fatta a
// mano — e sarebbe un difetto che nessun controllo vede.
const ALT_RIGA = 58;

const compilaTabella = (l: z.infer<typeof livelloTabella>): OggettoFabric => {
  const colonne = Math.max(...l.righe.map((r) => r.length));
  const larghezza = l.larghezza ?? 680;
  const largCol = larghezza / colonne;
  const altezza = l.righe.length * ALT_RIGA;
  const figli: OggettoFabric[] = [];
  l.righe.forEach((riga, r) => {
    for (let c = 0; c < colonne; c += 1) {
      const intestazione = r === 0;
      figli.push({
        type: "rect",
        left: c * largCol,
        top: r * ALT_RIGA,
        width: largCol,
        height: ALT_RIGA,
        fill: intestazione
          ? (l.coloreIntestazione ?? "#7C3AED")
          : r % 2
            ? "#F6F4FB"
            : "#FFFFFF",
        stroke: "#E7E2F3",
        strokeWidth: 1,
        originX: "left",
        originY: "top",
      });
      figli.push({
        type: "textbox",
        left: c * largCol + 12,
        top: r * ALT_RIGA + ALT_RIGA / 2 - (intestazione ? 11 : 10),
        width: largCol - 24,
        text: riga[c] ?? "",
        fontSize: intestazione ? 18 : 16,
        fontFamily: "Inter",
        fontWeight: intestazione ? 700 : 400,
        fill: intestazione ? "#FFFFFF" : "#1A1533",
        styles: {},
        originX: "left",
        originY: "top",
      });
    }
  });
  return gruppo(figli, larghezza, altezza, {
    ...base(l),
    // `name: "table"` è il marchio che l'editor usa per riconoscerla: senza,
    // il doppio clic non la separa in celle e resta un gruppo qualsiasi.
    name: "table",
    ...(l.etichetta ? {} : { label: "Tabella" }),
  });
};

const compilaIcona = (
  l: z.infer<typeof livelloIcona>,
  icona: IconaRisolta,
): OggettoFabric => ({
  type: "path",
  ...base(l),
  path: icona.path,
  fill: l.colore ?? "#1a1533",
  // Il tracciato nasce grande quanto il `viewBox` nativo (spesso 512): si
  // scala alla misura chiesta. Senza, un'icona da 512 in un riquadro da 64
  // esce dieci volte troppo grande — e non da' nessun errore.
  scaleX: l.misura / icona.lato,
  scaleY: l.misura / icona.lato,
  ...(l.etichetta ? {} : { label: `Icona ${l.nome}` }),
});

const compilaAdesivo = (l: z.infer<typeof livelloAdesivo>): OggettoFabric => ({
  type: "image",
  ...base(l),
  // Il file e' servito dal nostro dominio: nessun indirizzo esterno, nessuna
  // dipendenza da un sito che domani puo' toglierlo.
  src: `/stickers/${l.file}`,
  width: l.larghezza,
  height: l.altezza,
  crossOrigin: "anonymous",
  ...(l.etichetta ? {} : { label: "Adesivo" }),
});

const compilaCornice = (l: z.infer<typeof livelloCornice>): OggettoFabric | null => {
  const def = getFrameDef(l.forma);
  if (!def) return null;
  return {
    type: "path",
    ...base(l),
    path: def.path,
    // Il grigio segnaposto e' quello dell'editor: e' cosi' che si vede una
    // cornice prima di trascinarci dentro una foto.
    fill: l.colore ?? FRAME_PLACEHOLDER_FILL,
    scaleX: l.larghezza / def.w,
    scaleY: l.altezza / def.h,
    // `isFrame` e' il marchio con cui l'editor la riconosce come cornice
    // porta-foto: senza, resta un tracciato colorato e trascinarci una foto
    // non fa niente.
    isFrame: true,
    frameId: def.id,
    ...(l.etichetta ? {} : { label: def.label }),
  };
};

const compilaGraficoBarre = (l: z.infer<typeof livelloGrafico>): OggettoFabric[] => {
  const ALT_ETICHETTA = 28;
  const SPAZIO = 10;
  const massimo = Math.max(...l.dati.map((d) => d.valore), 1);
  const largBarra = (l.larghezza - SPAZIO * (l.dati.length - 1)) / l.dati.length;
  const altGrafico = Math.max(1, l.altezza - ALT_ETICHETTA);
  const figli: OggettoFabric[] = [];
  l.dati.forEach((d, i) => {
    // Una barra a zero resterebbe invisibile: si tiene un filo, cosi' si vede
    // che quel dato c'e' e vale zero — che e' un'informazione, non un buco.
    const alt = Math.max(2, (d.valore / massimo) * altGrafico);
    const x = i * (largBarra + SPAZIO);
    figli.push({
      type: "rect",
      left: x,
      top: altGrafico - alt,
      width: largBarra,
      height: alt,
      fill: l.colori?.[i] ?? CHART_PALETTE[i % CHART_PALETTE.length],
      rx: 4,
      ry: 4,
      originX: "left",
      originY: "top",
    });
    figli.push({
      type: "textbox",
      left: x,
      top: altGrafico + 6,
      width: largBarra,
      text: d.etichetta,
      fontSize: 14,
      fontFamily: "Inter",
      fill: "#1A1533",
      textAlign: "center",
      styles: {},
      originX: "left",
      originY: "top",
    });
  });
  return figli;
};

// ── TORTA ────────────────────────────────────────────────────────────────────
// ⚠️ PERCHÉ POLIGONI E NON ARCHI, che sarebbero la scelta ovvia.
// `charts.ts` usa `fabric.Path` con un comando `A` (arco). Qui non si può: un
// figlio di gruppo dev'essere scritto con `left`/`top` GIÀ CALCOLATI, e il
// riquadro di un tracciato con arco Fabric lo ricava **dopo** aver convertito
// l'arco in curve di Bézier. Il mio riquadro e il suo non coinciderebbero al
// pixel, e il difetto sarebbe del tipo peggiore: nessun errore, spicchi
// spostati di un capello, e uno se ne accorge guardando la torta stampata.
//
// Un poligono invece ha il riquadro esatto — è il minimo e il massimo dei suoi
// punti, la stessa cosa che calcola Fabric. Campionando l'arco ogni 2° lo
// scostamento dalla curva vera è **R·(1−cos 1°)**: su un raggio di 170 px fa
// 0,026 px. Sotto il pixel, e soprattutto **calcolabile** invece che sperato.
const PASSO_ARCO = (Math.PI / 180) * 2;

const puntiSpicchio = (
  cx: number,
  cy: number,
  raggio: number,
  da: number,
  a: number,
): { x: number; y: number }[] => {
  const punti = [{ x: cx, y: cy }];
  const passi = Math.max(1, Math.ceil((a - da) / PASSO_ARCO));
  for (let i = 0; i <= passi; i++) {
    const ang = da + ((a - da) * i) / passi;
    punti.push({ x: cx + Math.cos(ang) * raggio, y: cy + Math.sin(ang) * raggio });
  }
  return punti;
};

/** Un poligono figlio di gruppo: `left`/`top` sono il minimo dei suoi punti —
 *  è esattamente ciò che Fabric calcolerebbe da sé, quindi si sovrappongono. */
const poligono = (
  punti: { x: number; y: number }[],
  fuori: Record<string, unknown>,
): OggettoFabric => ({
  type: "polygon",
  points: punti,
  left: Math.min(...punti.map((p) => p.x)),
  top: Math.min(...punti.map((p) => p.y)),
  originX: "left",
  originY: "top",
  ...fuori,
});

const testoGrafico = (
  testo: string,
  x: number,
  y: number,
  larghezza: number,
  dimensione: number,
  fuori: Record<string, unknown> = {},
): OggettoFabric => ({
  type: "textbox",
  left: x,
  top: y,
  width: larghezza,
  text: testo,
  fontSize: dimensione,
  fontFamily: "Inter",
  fill: "#1A1533",
  textAlign: "center",
  styles: {},
  originX: "left",
  originY: "top",
  ...fuori,
});

const compilaGraficoTorta = (l: z.infer<typeof livelloGrafico>): OggettoFabric[] => {
  const RIGA = 30;
  const figli: OggettoFabric[] = [];
  // La legenda non è un ornamento: senza, uno spicchio da 3% è un colore senza
  // nome. Si prende il 42% della larghezza, la torta il resto.
  const largLegenda = Math.min(l.larghezza * 0.42, 240);
  const largTorta = l.larghezza - largLegenda;
  const raggio = Math.max(6, Math.min(largTorta, l.altezza) / 2 - 6);
  const cx = largTorta / 2;
  const cy = l.altezza / 2;
  const totale = l.dati.reduce((s, d) => s + d.valore, 0);

  // Tutti i valori a zero: nessuno spicchio, e va bene così. La legenda resta e
  // dice «0%» per ognuno — l'informazione c'è, la torta non la inventa.
  let angolo = -Math.PI / 2;
  l.dati.forEach((d, i) => {
    if (totale <= 0) return;
    const giro = (d.valore / totale) * Math.PI * 2;
    // Uno spicchio da zero non si disegna: un poligono largo zero non è una
    // fetta sottile, è un oggetto degenere che nel pannello Livelli non si
    // riesce nemmeno a prendere. Il dato resta nella legenda.
    if (giro <= 0) return;
    figli.push(
      poligono(puntiSpicchio(cx, cy, raggio, angolo, angolo + giro), {
        fill: l.colori?.[i] ?? CHART_PALETTE[i % CHART_PALETTE.length],
        stroke: "#FFFFFF",
        strokeWidth: 3,
      }),
    );
    angolo += giro;
  });

  const altLegenda = l.dati.length * RIGA;
  const yLegenda = Math.max(0, (l.altezza - altLegenda) / 2);
  l.dati.forEach((d, i) => {
    const y = yLegenda + i * RIGA;
    const x = largTorta + 8;
    figli.push({
      type: "rect",
      left: x,
      top: y,
      width: 16,
      height: 16,
      rx: 5,
      ry: 5,
      fill: l.colori?.[i] ?? CHART_PALETTE[i % CHART_PALETTE.length],
      originX: "left",
      originY: "top",
    });
    const pct = totale > 0 ? Math.round((d.valore / totale) * 100) : 0;
    figli.push(
      testoGrafico(`${d.etichetta} · ${pct}%`, x + 24, y, largLegenda - 32, 14, {
        textAlign: "left",
      }),
    );
  });
  return figli;
};

// ── LINEA ────────────────────────────────────────────────────────────────────
// Griglia con dei rettangoli sottili e non con `fabric.Line`: sta scritto in
// CLAUDE.md fra i difetti già pagati — dentro un gruppo la Line non compensa
// lo `strokeWidth` e la riga si sposta.
const compilaGraficoLinea = (l: z.infer<typeof livelloGrafico>): OggettoFabric[] => {
  const figli: OggettoFabric[] = [];
  const padT = Math.min(24, l.altezza * 0.14);
  const padB = Math.min(30, l.altezza * 0.18);
  const altUtile = Math.max(1, l.altezza - padT - padB);
  const massimo = Math.max(...l.dati.map((d) => d.valore));
  const minimo = Math.min(...l.dati.map((d) => d.valore), 0);
  const scala = massimo - minimo || 1;
  const n = l.dati.length;
  const passoX = n > 1 ? l.larghezza / (n - 1) : 0;
  const colore1 = l.colori?.[0] ?? CHART_PALETTE[0];
  const punto = (i: number) => ({
    // Con un dato solo il punto sta in mezzo, non incollato al bordo sinistro.
    x: n > 1 ? i * passoX : l.larghezza / 2,
    y: padT + altUtile * (1 - (l.dati[i].valore - minimo) / scala),
  });

  for (let g = 0; g <= 3; g++) {
    figli.push({
      type: "rect",
      left: 0,
      top: padT + (altUtile * g) / 3,
      width: l.larghezza,
      height: 1,
      fill: "#EBE6F5",
      originX: "left",
      originY: "top",
    });
  }

  const punti = l.dati.map((_, i) => punto(i));
  if (punti.length > 1) {
    figli.push(
      poligono(
        [
          ...punti,
          { x: punti[punti.length - 1].x, y: l.altezza - padB },
          { x: punti[0].x, y: l.altezza - padB },
        ],
        { fill: "rgba(124,58,237,0.10)" },
      ),
    );
    figli.push({
      type: "polyline",
      points: punti,
      left: Math.min(...punti.map((p) => p.x)),
      top: Math.min(...punti.map((p) => p.y)),
      stroke: colore1,
      strokeWidth: 4,
      // Una polilinea con `fill` pieno si chiude da sola e diventa una macchia:
      // qui il riempimento dev'essere vuoto.
      fill: "",
      strokeLineJoin: "round",
      strokeLineCap: "round",
      originX: "left",
      originY: "top",
    });
  }

  punti.forEach((p, i) => {
    figli.push({
      type: "circle",
      left: p.x - 6,
      top: p.y - 6,
      radius: 6,
      fill: "#FFFFFF",
      stroke: colore1,
      strokeWidth: 3,
      originX: "left",
      originY: "top",
    });
    figli.push(testoGrafico(String(l.dati[i].valore), p.x - 24, p.y - 30, 48, 13));
    figli.push(
      testoGrafico(l.dati[i].etichetta, p.x - 34, l.altezza - padB + 8, 68, 13, {
        fill: "#8B85A0",
      }),
    );
  });
  return figli;
};

/**
 * Il QR come rettangoli veri. `null` quando i colori lo renderebbero
 * illeggibile: il motivo torna a chi l'ha chiesto, invece di consegnare un
 * quadrato che il telefono non prende.
 */
const compilaQr = (
  l: z.infer<typeof livelloQr>,
): { oggetto: OggettoFabric } | { motivo: string } => {
  const coloreModuli = l.colore ?? "#1A1533";
  const coloreSfondo = l.sfondo ?? "#FFFFFF";
  const motivo = motivoQrIllegibile(coloreModuli, coloreSfondo);
  if (motivo) return { motivo };

  const m = matriceQr(l.testo, l.correzione);
  // La zona di silenzio fa parte del codice, non è un margine estetico: senza,
  // lo scanner non trova i bordi. Sta DENTRO il lato chiesto, così il livello
  // occupa esattamente lo spazio che l'assistente aveva previsto.
  const passo = l.lato / (m.lato + MARGINE_QR * 2);
  const off = passo * MARGINE_QR;
  const figli: OggettoFabric[] = [
    {
      type: "rect",
      left: 0,
      top: 0,
      width: l.lato,
      height: l.lato,
      fill: coloreSfondo,
      originX: "left",
      originY: "top",
    },
    ...corseScure(m).map((c) => ({
      type: "rect",
      left: off + c.colonna * passo,
      top: off + c.riga * passo,
      // Mezzo pixel in più: due rettangoli adiacenti lasciano altrimenti una
      // riga chiara di antialiasing fra un modulo e l'altro, e su una stampa
      // piccola quella riga basta a far fallire la lettura.
      width: c.lunghezza * passo + 0.5,
      height: passo + 0.5,
      fill: coloreModuli,
      originX: "left",
      originY: "top",
    })),
  ];
  return {
    oggetto: gruppo(figli, l.lato, l.lato, {
      ...base(l),
      ...(l.etichetta ? {} : { label: "QR" }),
    }),
  };
};

const compilaGrafico = (l: z.infer<typeof livelloGrafico>): OggettoFabric => {
  const figli =
    l.stile === "torta"
      ? compilaGraficoTorta(l)
      : l.stile === "linea"
        ? compilaGraficoLinea(l)
        : compilaGraficoBarre(l);
  return gruppo(figli, l.larghezza, l.altezza, {
    ...base(l),
    // Lo stesso marchio di `charts.ts`, o l'editor non lo riconosce.
    name: "chart",
    ...(l.etichetta ? {} : { label: "Grafico" }),
  });
};

export interface EsitoCompilazione {
  /** Il JSON pronto per la colonna `json` del progetto. */
  json: string;
  /** Quanti oggetti sono finiti sul foglio, workspace escluso. */
  oggetti: number;
  /** Livelli saltati e perché: si dicono, non si nascondono. */
  saltati: { indice: number; motivo: string }[];
}

/**
 * Compila la descrizione in JSON di progetto Immaginia.
 *
 * ── PERCHÉ SERVE IL RETTANGOLO `clip` ──
 * L'editor non disegna un foglio: usa un oggetto chiamato `clip` **come**
 * foglio, e come maschera di ritaglio. Un JSON senza quel rettangolo si apre
 * su una tela infinita, e `ensureWorkspace` ne ricrea uno di misura predefinita
 * — cioè il progetto nasce della grandezza sbagliata. Si costruisce qui con la
 * stessa forma di `createWorkspace`, che è l'unico posto dove è definita.
 *
 * ── PERCHÉ LA BUSTA `v: 2` ──
 * I progetti di Immaginia sono multipagina: la colonna `json` contiene una
 * busta `{ v: 2, activePageId, pages: [...] }`, non il canvas grezzo. Salvare
 * il canvas nudo funzionerebbe lo stesso (c'è il ripiego per i progetti vecchi)
 * ma nascerebbe già in un formato che il prodotto non usa più.
 */
export const compilaProgetto = (
  spec: ProgettoCompleto,
  asset: AssetRisolto[],
  idPagina: string | string[],
  // Iniettato invece di importato: rendere un'icona vuole React, e questo
  // modulo deve restare misurabile senza. Le prove passano una funzione finta.
  risolviIcona: (nome: string) => IconaRisolta | null = () => null,
): EsitoCompilazione => {
  const perId = new Map(asset.map((a) => [a.id, a]));
  const saltati: { indice: number; pagina?: number; motivo: string }[] = [];

  // Una pagina sola (`livelli`) o piu' (`pagine`): lo schema garantisce che ne
  // arrivi esattamente uno dei due.
  const fogli = spec.pagine?.length
    ? spec.pagine.map((p) => ({ nome: p.nome ?? "", livelli: p.livelli }))
    : [{ nome: "", livelli: spec.livelli ?? [] }];
  const idPagine = Array.isArray(idPagina) ? idPagina : [idPagina];

  const compilaFoglio = (
    livelli: LivelloSpec[],
    numeroPagina: number,
  ): OggettoFabric[] => {
  const oggetti: OggettoFabric[] = [
    {
      type: "rect",
      name: "clip",
      left: 0,
      top: 0,
      width: spec.larghezza,
      height: spec.altezza,
      fill: spec.sfondo ?? "white",
      selectable: false,
      hasControls: false,
      originX: "left",
      originY: "top",
    },
  ];

  livelli.forEach((l, indice) => {
    if (l.tipo === "testo") {
      oggetti.push(compilaTesto(l));
      return;
    }
    if (l.tipo === "forma") {
      oggetti.push(compilaForma(l));
      return;
    }
    if (l.tipo === "bottone") {
      const b = compilaBottone(l);
      if (!b) {
        saltati.push({ indice, motivo: `stile di bottone «${l.stile}» sconosciuto` });
        return;
      }
      oggetti.push(b);
      return;
    }
    if (l.tipo === "tabella") {
      oggetti.push(compilaTabella(l));
      return;
    }
    if (l.tipo === "icona") {
      const icona = risolviIcona(l.nome);
      if (!icona) {
        saltati.push({
          indice,
          ...(fogli.length > 1 ? { pagina: numeroPagina } : {}),
          motivo: `icona «${l.nome}» non disegnabile`,
        });
        return;
      }
      oggetti.push(compilaIcona(l, icona));
      return;
    }
    if (l.tipo === "adesivo") {
      oggetti.push(compilaAdesivo(l));
      return;
    }
    if (l.tipo === "cornice") {
      const c = compilaCornice(l);
      if (!c) {
        saltati.push({
          indice,
          ...(fogli.length > 1 ? { pagina: numeroPagina } : {}),
          motivo: `cornice «${l.forma}» sconosciuta`,
        });
        return;
      }
      oggetti.push(c);
      return;
    }
    if (l.tipo === "grafico") {
      oggetti.push(compilaGrafico(l));
      return;
    }
    if (l.tipo === "qr") {
      const esito = compilaQr(l);
      if ("motivo" in esito) {
        saltati.push({
          indice,
          ...(fogli.length > 1 ? { pagina: numeroPagina } : {}),
          motivo: esito.motivo,
        });
        return;
      }
      oggetti.push(esito.oggetto);
      return;
    }
    // Immagine: serve un indirizzo vero. Un livello che punta a un asset che
    // non è stato mandato NON diventa un rettangolo grigio: si salta e si
    // DICE. Un segnaposto silenzioso è una grafica sbagliata che sembra giusta.
    const risolto = l.asset ? perId.get(l.asset) : l.url ? { url: l.url } : undefined;
    if (!risolto) {
      saltati.push({
        indice,
        ...(fogli.length > 1 ? { pagina: numeroPagina } : {}),
        motivo: l.asset
          ? `asset «${l.asset}» non trovato fra quelli inviati`
          : "immagine senza `asset` né `url`",
      });
      return;
    }
    oggetti.push(compilaImmagine(l, risolto));
  });
    return oggetti;
  };

  let totale = 0;
  const pages = fogli.map((foglio, i) => {
    const oggetti = compilaFoglio(foglio.livelli, i);
    totale += oggetti.length - 1;
    return {
      id: idPagine[i] ?? `pagina-${i + 1}`,
      // Nome vuoto = automatico e localizzato al render: una stringa tradotta
      // cotta nel JSON tornerebbe in italiano anche a chi usa l'inglese.
      name: foglio.nome,
      json: JSON.stringify({
        version: "5.3.0",
        objects: oggetti,
        background: spec.sfondo ?? "white",
      }),
    };
  });

  const busta = { v: 2 as const, activePageId: pages[0].id, pages };
  return { json: JSON.stringify(busta), oggetti: totale, saltati };
};

// ── GLI ASSET ────────────────────────────────────────────────────────────────

const TIPO_MIME: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
};

export const mimeDi = (tipo: string): string => TIPO_MIME[tipo] ?? "application/octet-stream";

export interface AssetDecodificato {
  id: string;
  nome: string;
  mime: string;
  byte: Buffer;
}

/**
 * Decodifica gli asset in base64 e ne verifica il peso.
 *
 * Torna un errore invece di lanciare, perché chi chiama deve poter rispondere
 * `400` con scritto **quale** asset e **perché**: «richiesta non valida» non
 * dice a un assistente cosa cambiare, e lo fa riprovare identico.
 */
export const decodificaAsset = (
  asset: ProgettoCompleto["asset"],
): { ok: true; file: AssetDecodificato[] } | { ok: false; errore: string } => {
  const file: AssetDecodificato[] = [];
  let totale = 0;
  const visti = new Set<string>();
  for (const a of asset ?? []) {
    if (visti.has(a.id)) return { ok: false, errore: `asset «${a.id}»: id ripetuto` };
    visti.add(a.id);
    let byte: Buffer;
    try {
      // `base64` di Node ignora i caratteri non validi invece di protestare:
      // si ricodifica e si confronta, così un base64 corrotto viene visto qui
      // e non diventa un file illeggibile dentro il progetto.
      const pulito = a.base64.replace(/^data:[^,]*,/, "").trim();
      byte = Buffer.from(pulito, "base64");
      if (byte.length === 0) return { ok: false, errore: `asset «${a.id}»: base64 vuoto` };
    } catch {
      return { ok: false, errore: `asset «${a.id}»: base64 non decodificabile` };
    }
    if (byte.length > MAX_ASSET_BYTE) {
      return {
        ok: false,
        errore: `asset «${a.id}»: ${Math.round(byte.length / 1024)} kB, oltre il massimo di ${MAX_ASSET_BYTE / 1024 / 1024} MB`,
      };
    }
    totale += byte.length;
    if (totale > MAX_ASSET_TOTALE_BYTE) {
      return {
        ok: false,
        errore: `gli asset superano insieme i ${MAX_ASSET_TOTALE_BYTE / 1024 / 1024} MB`,
      };
    }
    file.push({ id: a.id, nome: a.nome, mime: mimeDi(a.tipo), byte });
  }
  return { ok: true, file };
};
