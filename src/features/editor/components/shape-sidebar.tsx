"use client";

import { enAnimate } from "@/lib/i18n/en-animate";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enAnimate);

// ─────────────────────────────────────────────────────────────────────────────
// ELEMENTI V2 (18/7, richiesta Marco con screenshot Canva): il pannello si
// chiama "Elementi" e raggruppa TUTTO come Canva — in ordine: ricerca,
// "Usati di recente" (localStorage), "Consigliati per te", e le categorie
// a card (Forme, Frecce e linee, Icone, Decori, Adesivi, Cornici, Grafici,
// Tabelle) con navigazione dentro/indietro. REGOLA PERMANENTE (Marco:
// "fai più grande le scritte, non te lo far ripetere"): titoli sezione
// ≥14px semibold, etichette ≥13px — mai più micro-testo mono-uppercase.
// ─────────────────────────────────────────────────────────────────────────────

import { IoTriangle } from "react-icons/io5";
import { FaDiamond } from "react-icons/fa6";
import { renderToStaticMarkup } from "react-dom/server";
import {
  FaCircle,
  FaSquare,
  FaSquareFull,
  FaStar,
  FaHeart,
  FaArrowRight,
  FaMinus,
  // Libreria icone (#63) — tutte vettoriali, colorabili sul foglio
  FaInstagram,
  FaFacebookF,
  FaTwitter,
  FaYoutube,
  FaWhatsapp,
  FaLinkedinIn,
  FaBolt,
  FaFire,
  FaGift,
  FaTag,
  FaShoppingCart,
  FaShoppingBag,
  FaStore,
  FaPercent,
  FaCrown,
  FaGem,
  FaTrophy,
  FaMedal,
  FaThumbsUp,
  FaSmile,
  FaCamera,
  FaMusic,
  FaPlay,
  FaMapMarkerAlt,
  FaPhone,
  FaEnvelope,
  FaGlobe,
  FaCalendarAlt,
  FaClock,
  FaCheckCircle,
  FaQuoteLeft,
  FaLightbulb,
  FaLeaf,
  FaSun,
  FaMoon,
  FaCloud,
  FaUmbrella,
  FaCoffee,
  FaPizzaSlice,
  FaIceCream,
  FaCar,
  FaPlane,
  FaHome,
  FaPaw,
  FaDumbbell,
  FaCut,
  FaWrench,
  FaPaintBrush,
} from "react-icons/fa";
import {
  ArrowBigRight,
  BarChart3,
  ChevronLeft,
  Hexagon,
  Pentagon,
  Frame,
  Hash,
  LayoutGrid,
  QrCode,
  Shapes,
  Sparkles,
  Star,
  Sticker,
  Table,
  MousePointerClick,
} from "lucide-react";

import { useEffect, useRef, useState } from "react";
import type { ComponentType } from "react";
import type { IconType } from "react-icons";

import { ActiveTool, Editor } from "@/features/editor/types";
import { SegnapostoSvg } from "@/features/editor/components/segnaposto-svg";
import type { LoopKind } from "@/features/editor/utils/animation";
import {
  parseChartInput,
  type ChartDataError,
  type ChartLabels,
  type ChartType,
} from "@/features/editor/utils/charts";
import {
  SHAPE_CATALOG,
  LINE_CATALOG,
  LineStyle,
  LineMarker,
  toSvgPoints,
  CATEGORIE_FORME,
  FORME_BASE,
  testidDi,
  senzaAccenti,
} from "@/features/editor/utils/shapes";
import {
  DECOR_CATALOG,
  DecorDef,
} from "@/features/editor/utils/decor";
import {
  BUTTON_CATALOG,
  BUTTON_KEYWORDS,
  ButtonDef,
  arrowRightPath,
} from "@/features/editor/utils/buttons";
import {
  ARROW_CATALOG,
  ARROW_KEYWORDS,
  ArrowDef,
} from "@/features/editor/utils/arrows";
import { STICKERS } from "@/features/editor/data/stickers";
import {
  vistaHa,
  type VistaElementi,
} from "@/features/editor/data/sottocategorie-elementi";
import { useElementiVista } from "@/features/editor/hooks/use-elementi-vista";
import {
  ORDINE_ELEMENTI,
  type VoceOrdineElementi,
} from "@/features/editor/data/ordine-elementi";
import {
  ELENCO_LICENZE_ICONE,
  TOTALE_ICONE,
} from "@/features/editor/utils/icone-licenze";type ModuloIconify = typeof import("@/features/editor/utils/icone-iconify");

import {
  FRAME_CATALOG,
} from "@/features/editor/utils/frame-shapes";
import { ShapeTool } from "@/features/editor/components/shape-tool";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { ElementActionMenu } from "@/features/editor/components/element-action-menu";

import { cn } from "@/lib/utils";
import { useI18n, TranslationKey, type Lang } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ShapeSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

const CHART_HINT_KEYS: Record<ChartType, TranslationKey> = {
  bar: "shapes.charts.singleHint",
  "grouped-bar": "shapes.charts.multiHint",
  "stacked-bar": "shapes.charts.multiHint",
  line: "shapes.charts.multiHint",
  area: "shapes.charts.multiHint",
  pie: "shapes.charts.singleHint",
  donut: "shapes.charts.singleHint",
  scatter: "shapes.charts.scatterHint",
  radar: "shapes.charts.multiHint",
};

const CHART_ERROR_KEYS: Record<ChartDataError, TranslationKey> = {
  empty: "shapes.charts.error.empty",
  invalid: "shapes.charts.error.invalid",
  "length-mismatch": "shapes.charts.error.lengthMismatch",
  "single-series": "shapes.charts.error.singleSeries",
  "scatter-series": "shapes.charts.error.scatterSeries",
  "scatter-extra-series": "shapes.charts.error.scatterExtraSeries",
  "non-negative": "shapes.charts.error.nonNegative",
  "radar-min-categories": "shapes.charts.error.radarMinCategories",
  "positive-total-required": "shapes.charts.error.positiveTotal",
};

/**
 * Quante icone della libreria si mostrano per ricerca.
 *
 * Il numero era sepolto in uno `slice(0, 48)` in mezzo a un filtro. Sta qui
 * perché è una **scelta di prodotto** — quante ne può guardare una persona
 * senza perdersi — e perché la frase sotto la sezione adesso lo cita: dire
 * «primi 48 di 130» invece di «48 risultati» pretende che i due numeri
 * vengano dallo stesso posto.
 */
const LIB_MOSTRATE = 48;

/**
 * DALL'ITALIANO ALL'INGLESE, PRIMA DI CERCARE (10/8).
 *
 * ── IL DIFETTO MISURATO ──
 * La libreria ha 12.294 icone, ma le etichette sono **inglesi**: il 10/8, in
 * browser, «nuvola» «stampante» «telefono» «cuore» trovavano **zero**, e
 * «rete» due. Chi scrive in italiano — cioè chi usa un prodotto italiano —
 * concludeva che la libreria non avesse quelle icone.
 *
 * ── PERCHÉ UNA MAPPA E NON UNA FILA DI PULSANTI ──
 * La prima versione era una fila di sette parole cliccabili. Funzionava, ma è
 * costata **151 byte compressi** sul peso iniziale dell'editor contro un
 * margine di **64** — misurato dai controlli su GitHub, non stimato. La regola
 * 18 dice che il tetto non si alza: si paga il posto. E pagando è venuta fuori
 * la soluzione migliore, non solo quella più leggera: sette pulsanti aiutano
 * sette casi, questa mappa fa funzionare **la ricerca** — che è la cosa che
 * una persona usa comunque, e in cui può scrivere quello che vuole.
 *
 * Le icone che trova ogni termine, contate sulle 12.294 etichette:
 * cloud 130 · network 23 · device 239 · printer 5 · phone (in `mobile`) ·
 * shield 58 · lock 183 · folder 63. ⚠️ **`firewall` non esiste** — zero
 * risultati — e per questo non è mappato: mandare a un termine che non trova
 * niente è peggio che non mappare.
 */
const SINONIMI: Record<string, string> = {
  nuvola: "cloud",
  nuvole: "cloud",
  rete: "network",
  dispositivo: "device",
  dispositivi: "device",
  stampante: "printer",
  telefono: "mobile",
  cartella: "folder",
  lucchetto: "lock",
  scudo: "shield",
  sicurezza: "shield",
  server: "server",
  database: "database",
};

const ICONS = [
  FaInstagram, FaFacebookF, FaTwitter, FaYoutube, FaWhatsapp, FaLinkedinIn,
  FaBolt, FaFire, FaGift, FaTag, FaShoppingCart, FaShoppingBag,
  FaStore, FaPercent, FaCrown, FaGem, FaTrophy, FaMedal,
  FaThumbsUp, FaSmile, FaCamera, FaMusic, FaPlay, FaMapMarkerAlt,
  FaPhone, FaEnvelope, FaGlobe, FaCalendarAlt, FaClock, FaCheckCircle,
  FaQuoteLeft, FaLightbulb, FaLeaf, FaSun, FaMoon, FaCloud,
  FaUmbrella, FaCoffee, FaPizzaSlice, FaIceCream, FaCar, FaPlane,
  FaHome, FaPaw, FaDumbbell, FaCut, FaWrench, FaPaintBrush,
];

// Etichette ricercabili (stesso ordine di ICONS) — EN+IT
const ICON_LABELS = [
  "instagram social", "facebook social", "twitter x social", "youtube video social", "whatsapp chat social", "linkedin social",
  "bolt lightning fulmine", "fire fuoco flame", "gift regalo present", "tag etichetta prezzo", "cart carrello shop", "bag borsa shopping",
  "store negozio shop", "percent sconto sale", "crown corona king", "gem diamante diamond", "trophy trofeo coppa cup", "medal medaglia",
  "thumbs like pollice", "smile sorriso face", "camera foto photo", "music musica note", "play video start", "map pin posizione place",
  "phone telefono call", "envelope mail email lettera", "globe mondo world web", "calendar calendario date", "clock orologio time", "check spunta ok done",
  "quote citazione virgolette", "idea lampadina bulb light", "leaf foglia nature eco", "sun sole summer", "moon luna night", "cloud nuvola sky",
  "umbrella ombrello rain", "coffee caffè cup tazza", "pizza food cibo", "ice cream gelato", "car auto macchina", "plane aereo travel viaggio",
  "home casa house", "paw zampa pet animali", "dumbbell palestra gym fitness", "scissors forbici cut taglio", "wrench chiave tool attrezzi", "brush pennello paint arte",
];

// ── "Usati di recente": memoria locale del browser (max 10) ─────────────────
type RecentKind = "basic" | "shape" | "line" | "icon" | "decor" | "sticker" | "arrowel";
type RecentItem = { k: RecentKind; id: string };
const RECENT_KEY = "imm-recent-elements";
const loadRecents = (): RecentItem[] => {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
};

// Anteprima decoro (stessa geometria dell'oggetto fabric)
const DecorPrev = ({ def }: { def: DecorDef }) => (
  <svg
    viewBox={`-6 -6 ${def.w + 12} ${def.h + 12}`}
    className="h-full w-full"
    preserveAspectRatio="xMidYMid meet"
  >
    {def.paths.map((p, i) => (
      <path key={i} d={p.d} fill={p.fill ?? def.defaultFill} />
    ))}
  </svg>
);

// Anteprima freccia (Marco 19/7) — currentColor: eredita il colore del testo
const ArrowPrev = ({ def }: { def: ArrowDef }) => (
  <svg
    viewBox={`-6 -6 ${def.w + 12} ${def.h + 12}`}
    className="h-full w-full"
    preserveAspectRatio="xMidYMid meet"
  >
    <path d={def.d} fill="currentColor" />
  </svg>
);

// Anteprima BUTTON (Marco 23/7): stessa geometria dell'oggetto fabric.
const ButtonPrev = ({ def }: { def: ButtonDef }) => {
  const gid = `imm-btn-grad-${def.id}`;
  return (
    <svg
      viewBox={`-10 -16 ${def.w + 20} ${def.h + 32}`}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      {def.gradient && (
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={def.gradient[0]} />
            <stop offset="1" stopColor={def.gradient[1]} />
          </linearGradient>
        </defs>
      )}
      <rect
        x="0"
        y="0"
        width={def.w}
        height={def.h}
        rx={def.r}
        ry={def.r}
        fill={def.gradient ? `url(#${gid})` : (def.fill ?? "none")}
        stroke={def.stroke ?? "none"}
        strokeWidth={def.strokeWidth ?? 0}
      />
      {def.arrow === "right" && (
        <path
          d={arrowRightPath(def.w - 46, def.h / 2, 14)}
          stroke={def.arrowColor ?? "#fff"}
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {def.arrow === "circle" && (
        <>
          <circle cx={def.w - 52} cy={def.h / 2} r={24} fill="#ffffff" />
          <path
            d={arrowRightPath(def.w - 52, def.h / 2, 10)}
            stroke={def.fill ?? "#000"}
            strokeWidth={4}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
    </svg>
  );
};

// ── Anteprime SVG dal catalogo (#75): stessa geometria dell'oggetto fabric ──
const CatalogShapePreview = ({ id }: { id: string }) => {
  const def = SHAPE_CATALOG.find((s) => s.id === id);
  if (!def) return null;
  return (
    <svg
      viewBox={`-8 -8 ${def.w + 16} ${def.h + 16}`}
      className="h-full w-full"
      preserveAspectRatio="xMidYMid meet"
    >
      {def.points ? (
        <polygon points={toSvgPoints(def.points)} fill="currentColor" />
      ) : (
        <path d={def.path} fill="currentColor" />
      )}
    </svg>
  );
};

// La tessera-immagine degli adesivi (recenti e riga «Adesivi», voce 299):
// un posto solo con la disabilitazione — l'anteprima è un PNG piccolo del
// public, next/image non aggiungerebbe niente.
const ImgSticker = ({ file, alt }: { file: string; alt: string }) => (
  <>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={`/stickers/${file}`} alt={alt} loading="lazy" className="h-full w-full object-contain" />
  </>
);

// Anteprima cornice porta-foto (#76)
const FramePrev = ({ id }: { id: string }) => {
  const f = FRAME_CATALOG.find((x) => x.id === id);
  if (!f) return null;
  return (
    <SegnapostoSvg path={f.path} w={f.w} h={f.h} />
  );
};

// Anteprima di uno stile linea: replica in miniatura linea + terminali
const LinePreview = ({ def }: { def: LineStyle }) => {
  const LEN = 420;
  const SW = 12;
  const s = 30;
  const marker = (type: LineMarker, at: "start" | "end") => {
    const dir = at === "end" ? 1 : -1;
    const x = at === "end" ? LEN : 0;
    switch (type) {
      case "arrow":
        return (
          <path
            d={`M ${x - dir * s} ${-s * 0.62} L ${x} 0 L ${x - dir * s} ${s * 0.62}`}
            fill="none"
            stroke="currentColor"
            strokeWidth={SW}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case "bar":
        return (
          <line
            x1={x}
            y1={-s * 0.55}
            x2={x}
            y2={s * 0.55}
            stroke="currentColor"
            strokeWidth={SW}
          />
        );
      case "circle":
      case "circle-outline":
        return (
          <circle
            cx={x}
            cy={0}
            r={s * 0.42}
            fill={type === "circle" ? "currentColor" : "white"}
            stroke="currentColor"
            strokeWidth={type === "circle" ? 0 : SW - 3}
          />
        );
      case "square":
      case "square-outline":
        return (
          <rect
            x={x - s * 0.4}
            y={-s * 0.4}
            width={s * 0.8}
            height={s * 0.8}
            fill={type === "square" ? "currentColor" : "white"}
            stroke="currentColor"
            strokeWidth={type === "square" ? 0 : SW - 3}
          />
        );
      case "diamond":
      case "diamond-outline": {
        const half = s * 0.58;
        return (
          <polygon
            points={`${x},${-half} ${x + half},0 ${x},${half} ${x - half},0`}
            fill={type === "diamond" ? "currentColor" : "white"}
            stroke="currentColor"
            strokeWidth={type === "diamond" ? 0 : SW - 3}
          />
        );
      }
      default:
        return null;
    }
  };
  const startInset = def.start === "none" || def.start === "bar" ? 0 : s * 0.5;
  const endInset = def.end === "none" || def.end === "bar" ? 0 : s * 0.5;
  return (
    <svg viewBox={`-22 -30 ${LEN + 44} 60`} className="w-full h-6">
      <line
        x1={startInset}
        y1={0}
        x2={LEN - endInset}
        y2={0}
        stroke="currentColor"
        strokeWidth={SW}
        strokeDasharray={def.dash ? def.dash.map((d) => d * 2).join(",") : undefined}
      />
      {marker(def.start, "start")}
      {marker(def.end, "end")}
    </svg>
  );
};

// Titolo di sezione — GRANDE (regola permanente di Marco)
const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <p className="text-nota font-semibold text-foreground">{children}</p>
);

type ElemView =
  | null
  | "shapes"
  | "buttons"
  | "lines"
  | "icons"
  | "decor"
  | "stickers"
  | "charts"
  | "tables"
  // Voce 176 (26/8): "blocks" NON e' piu' una vista di questo pannello. I
  // blocchi di contenuto stanno sotto i Testi (decisione di Marco): qui non
  // resta ne' la card ne' la vista, cosi' non c'e' un secondo posto dove
  // cercarli.
  | "numbers";

const ICON_MOTIONS: {
  value: LoopKind;
  label: TranslationKey;
}[] = [
  { value: "nessuno", label: "animate.loop.nessuno" },
  { value: "pulsa", label: "animate.loop.pulsa" },
  { value: "ondeggia", label: "animate.loop.ondeggia" },
  { value: "ruota", label: "animate.loop.ruota" },
];

const CHART_TYPES: { value: ChartType; label: TranslationKey }[] = [
  { value: "bar", label: "shapes.charts.bar" },
  { value: "grouped-bar", label: "shapes.charts.groupedBar" },
  { value: "stacked-bar", label: "shapes.charts.stackedBar" },
  { value: "line", label: "shapes.charts.line" },
  { value: "area", label: "shapes.charts.area" },
  { value: "pie", label: "shapes.charts.pie" },
  { value: "donut", label: "shapes.charts.donut" },
  { value: "scatter", label: "shapes.charts.scatter" },
  { value: "radar", label: "shapes.charts.radar" },
];

type IconMotionPickerProps = {
  value: LoopKind;
  onChange: (value: LoopKind) => void;
  translate: (key: TranslationKey) => string;
  /** La lingua attiva, passata esplicitamente: qui non si legge nessuna
   *  globale, cosi' il componente resta rendibile e misurabile da solo. */
  locale: Lang;
};

/** Resta stabile mentre si scrive nella ricerca delle icone. */
const IconMotionPicker = ({
  value,
  onChange,
  translate,
  locale,
}: IconMotionPickerProps) => (
  <section
    data-testid="icon-motion-picker"
    aria-labelledby="icon-motion-title"
    className="mx-4 mt-3 rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-violet-50/50 to-fuchsia-50/60 p-3.5 shadow-[0_10px_28px_-22px_rgba(76,29,149,0.75)]"
  >
    <div className="mb-3 flex items-center justify-between gap-3">
      <div>
        <h3 id="icon-motion-title" className="text-[14px] font-semibold text-foreground">
          {translate("animate.loop")}
        </h3>
        {/* ── IL TOTALE VIENE DAL MANIFEST, E SI LEGGE NELLA LINGUA ATTIVA ──
            Prima era scritto a mano, col punto all'italiana: poteva restare
            fermo mentre il pacchetto cambiava, e per chi legge in inglese quel
            punto e' una virgola decimale — diceva «dodici virgola due-nove-
            quattro». Erano 23 lingue su 36 con il numero nel formato sbagliato.
            ⚠️ Il numero NON si riscrive qui, nemmeno in un commento: la guardia
            in `tests/icone-animate.test.ts` cerca il testo nel sorgente e non
            sa distinguere il codice dalla prosa. */}
        <p className="mt-0.5 text-[12px] text-muted-foreground">
          {TOTALE_ICONE.toLocaleString(locale)} · SVG
        </p>
      </div>
      <span className="grid size-9 place-items-center rounded-xl bg-violet-100 text-violet-600">
        <Sparkles className="size-[18px]" aria-hidden="true" />
      </span>
    </div>
    <div className="grid grid-cols-2 gap-2">
      {ICON_MOTIONS.map((motion) => (
        <button
          key={motion.value}
          type="button"
          data-testid={`icon-motion-${motion.value}`}
          aria-pressed={value === motion.value}
          onClick={() => onChange(motion.value)}
          className={cn(
            "min-h-11 rounded-xl border px-3 py-2 text-[13px] font-medium transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2",
            value === motion.value
              ? "border-primary bg-primary text-primary-foreground shadow-sm"
              : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/10",
          )}
        >
          {translate(motion.label)}
        </button>
      ))}
    </div>
  </section>
);

export const ShapeSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: ShapeSidebarProps) => {
  const { t, lang } = useI18n();
  const [iconMotion, setIconMotion] = useState<LoopKind>("nessuno");

  const onClose = () => {
    onChangeActiveTool("select");
  };

  // Icona → SVG → gruppo Fabric sul foglio, colorabile come una forma
  const addIcon = (Icon: React.ElementType, label?: string) => {
    const svg = renderToStaticMarkup(<Icon color="#1A1533" size={140} />);
    editor?.addSvg(svg, {
      label: label ?? t("shapes.cat.icons"),
      meta: { name: iconMotion === "nessuno" ? "icon" : "animated-icon" },
      animation:
        iconMotion === "nessuno"
          ? undefined
          : {
              entry: "ingrandisci",
              exit: "dissolvenza",
              loop: iconMotion,
              duration: 0.6,
            },
    });
  };

  // L'inserimento passa dallo stesso `addSvg` delle icone locali: SVG →
  // gruppo vettoriale colorabile. ⚠️ Silenzioso anche qui: un click che non
  // inserisce perche' la rete e' caduta resta un click senza effetto, non un
  // alert — la stessa scelta di `addSticker`.
  const addIconaIconify = async (id: string) => {
    if (!modIconify) return;
    const url = modIconify.urlSvgIconify(id);
    if (!url) return;
    try {
      const res = await fetch(url);
      if (!res.ok) return;
      const svg = await res.text();
      editor?.addSvg(svg, {
        label: modIconify.nomeIconaIconify(id),
        meta: { name: iconMotion === "nessuno" ? "icon" : "animated-icon" },
        animation:
          iconMotion === "nessuno"
            ? undefined
            : {
                entry: "ingrandisci",
                exit: "dissolvenza",
                loop: iconMotion,
                duration: 0.6,
              },
      });
    } catch {}
  };

  // Tabelle (#73)
  // Statistiche (27/7, C4): percentuale e didascalia si scelgono PRIMA di
  // mettere la forma nel foglio, cosi' nasce gia' giusta invece di doverla
  // aprire e correggere.
  const [statPercent, setStatPercent] = useState(75);
  const [statLabel, setStatLabel] = useState("");
  const [tRows, setTRows] = useState(3);
  const [tCols, setTCols] = useState(3);
  // Ricerca (richiesta Marco 18/7)
  const [q, setQ] = useState("");
  // Voce 188: la domanda della ricerca perde gli accenti PRIMA di cercare —
  // «giu» trova «giù», «perche» trova «perché». Le parole chiave sono
  // normalizzate allo stesso modo qui sotto.
  const qq = senzaAccenti(q.trim().toLowerCase());
  // Vista categoria (null = home con card, stile Canva)
  const [view, setView] = useState<ElemView>(null);
  // 375: quale vista apre il pannello — lista semplice (DEFAULT) o Canva.
  // La scelta vive in `use-elementi-vista`; il cambio dalle Impostazioni
  // arriva qui per evento, senza ricaricare.
  const { vista: vistaElementi } = useElementiVista();
  // Usati di recente
  const [recents, setRecents] = useState<RecentItem[]>(loadRecents);
  const rec = (k: RecentKind, id: string) => {
    setRecents((prev) => {
      const next = [{ k, id }, ...prev.filter((r) => !(r.k === k && r.id === id))].slice(0, 10);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Azioni base (riusate da home/consigliati/categorie/recenti)
  const BASIC: Record<string, { icon: ComponentType<{ className?: string }>; cls?: string; add: () => void }> = {
    circle: { icon: FaCircle, add: () => editor?.addCircle() },
    "soft-rect": { icon: FaSquare, add: () => editor?.addSoftRectangle() },
    rect: { icon: FaSquareFull, add: () => editor?.addRectangle() },
    triangle: { icon: IoTriangle, add: () => editor?.addTriangle() },
    "triangle-down": { icon: IoTriangle, cls: "rotate-180", add: () => editor?.addInverseTriangle() },
    diamond: { icon: FaDiamond, add: () => editor?.addDiamond() },
    star: { icon: FaStar, add: () => editor?.addStar() },
    pentagon: { icon: Pentagon, add: () => editor?.addPentagon() },
    hexagon: { icon: Hexagon, add: () => editor?.addHexagon() },
    arrow: { icon: FaArrowRight, add: () => editor?.addArrow() },
    line: { icon: FaMinus, add: () => editor?.addLine() },
    heart: { icon: FaHeart, add: () => editor?.addHeart() },
  };
  const addBasic = (id: string) => {
    BASIC[id]?.add();
    rec("basic", id);
  };
  // Parole chiave IT+EN delle forme BASE — così cercando "quadrato" o
  // "square" compare il quadrato, "cerchio"/"circle" il cerchio, ecc.
  // (Marco 19/7: la ricerca prima ignorava le forme base). Ogni voce
  // elenca i sinonimi nelle due lingue.
  const BASIC_KEYWORDS: Record<string, string> = {
    circle: "circle cerchio tondo rotondo cerchi palla pallino",
    "soft-rect":
      "square quadrato arrotondato rounded rectangle rettangolo riquadro box smussato",
    rect: "square quadrato rettangolo rectangle riquadro box quadro",
    triangle: "triangle triangolo",
    "triangle-down":
      "triangle triangolo down rovesciato inverso capovolto giu inverted",
    diamond: "diamond rombo diamante rhombus losanga",
    star: "star stella asterisco",
    pentagon: "pentagon pentagono",
    hexagon: "hexagon esagono",
    arrow: "arrow freccia direzione",
    line: "line linea riga tratto",
    heart: "heart cuore amore love",
  };
  // I titoli dei gruppi della libreria forme (voce 188): chiavi dicizionate,
  // mai costruite a runtime — il tipo TranslationKey non si negozia.
  const TITOLO_GRUPPO_FORME = {
    base: "shapes.gruppo.base",
    frecce: "shapes.gruppo.frecce",
    "stelle-poligoni": "shapes.gruppo.stelle-poligoni",
    "onde-archi": "shapes.gruppo.onde-archi",
    cornici: "shapes.gruppo.cornici",
    separatrici: "shapes.gruppo.separatrici",
  } as const;
  const basicMatches = Object.keys(BASIC).filter(
    (id) =>
      !qq ||
      senzaAccenti(id.replace(/-/g, " ")).includes(qq) ||
      (BASIC_KEYWORDS[id] !== undefined &&
        senzaAccenti(BASIC_KEYWORDS[id]).includes(qq)),
  );
  const addShape = (id: string) => {
    editor?.addCatalogShape(id);
    rec("shape", id);
  };
  const addLine = (id: string) => {
    editor?.addStyledLine(id);
    rec("line", id);
  };
  const addIconAt = (i: number) => {
    addIcon(ICONS[i]);
    rec("icon", String(i));
  };
  const addDecor = (id: string) => {
    editor?.addDecorElement(id);
    rec("decor", id);
  };
  const addButton = (id: string) => {
    editor?.addButtonElement(id);
  };
  const addArrowEl = (id: string) => {
    editor?.addArrowElement(id);
    rec("arrowel", id);
  };
  const addSticker = async (file: string) => {
    try {
      const res = await fetch(`/stickers/${file}`);
      const svg = await res.text();
      editor?.addSvg(svg);
      rec("sticker", file);
    } catch {}
  };

  // DB di shape: tre librerie complete via react-icons. Nomi, licenze e
  // conteggi stanno in `utils/icone-licenze.ts`, letti nei pacchetti
  // installati: 5.237 + 2.716 + 4.341 = 12.294. I numeri che stavano qui
  // (~4.600 + ~2.000 + ~4.300) erano di una versione precedente del pacchetto
  // e contraddicevano il 12.294 gia’ scritto e gia’ provato piu’ sotto.
  // Caricate SOLO alla prima ricerca (chunk separati: il bundle
  // dell'editor resta magro). Richiesta Marco 18/7: "pack icone extra".
  const [iconLib, setIconLib] = useState<[string, IconType][] | null>(null);
  useEffect(() => {
    if (qq.length < 2 || iconLib) return;
    let alive = true;
    const collect = (mod: any, prefix: string) =>
      Object.entries(mod)
        .filter(([k, v]) => k.startsWith(prefix) && typeof v === "function")
        .map(([k, v]) => {
          const label = k
            .slice(prefix.length)
            .replace(/([A-Z0-9])/g, " $1")
            .trim()
            .toLowerCase();
          return [label, v as IconType] as [string, IconType];
        });
    Promise.all([
      import("react-icons/tb"),
      import("react-icons/bs"),
      import("react-icons/md"),
    ]).then(([tb, bs, md]) => {
      if (!alive) return;
      setIconLib([
        ...collect(tb, "Tb"),
        ...collect(bs, "Bs"),
        ...collect(md, "Md"),
      ]);
    });
    return () => {
      alive = false;
    };
  }, [qq, iconLib]);
  // ⚠️ SI CONTANO TUTTE, E SE NE MOSTRANO 48 (10/8).
  // Prima si tagliava a 48 e si scriveva «48 risultati»: su «cloud», che di
  // icone ne ha 130, quella frase era **falsa** — e chi cercava credeva di
  // aver visto tutto. Adesso il totale vero resta e la frase lo dice.
  // ⚠️ Si cerca con la parola tradotta se esiste, altrimenti con la sua: così
  // «nuvola» trova le 130 icone di `cloud` e «cloud» continua a funzionare.
  const qLib = SINONIMI[qq] ?? qq;
  const libTutte =
    qq.length >= 2 && iconLib ? iconLib.filter(([label]) => label.includes(qLib)) : [];
  const libMatches = libTutte.slice(0, LIB_MOSTRATE);
  // ── ICONIFY: il catalogo lungo arriva dalla rete (censimento bucket 1) ──
  // La libreria locale (12.294 icone) risponde anche offline; questa cerca
  // su ~219mila icone di collezioni con licenza aperta. La chiamata parte
  // solo a ricerca fermo da 400ms — una per battuta e` un attacco al CDN,
  // non una ricerca — e SI DEGRADA IN SILENZIO: se la rete manca la sezione
  // non compare e la libreria locale resta. ⚠️ `null` copre tre casi che la
  // UI NON distingue (query corta, zero risultati, rete assente): per un
  // arricchimento opzionale un messaggio d'errore e` rumore, non onesta`.
  const [iconifyId, setIconifyId] = useState<string[] | null>(null);
  // Cache delle ricerche recenti (voce 246): la stessa parola non rimanda la
  // stessa richiesta. In memoria per la vita del pannello, con un tetto che
  // nessuna sessione di ricerca reale raggiunge.
  const cacheIconify = useRef(new Map<string, string[]>());
  // ⚠️ IL CATALOGO LUNGO ENTRA ALLA PRIMA RICERCA, NON ALL'APERTURA (regola
  // 18): l'elenco delle 87 collezioni e i costruttori d'URL sono ~2 kB gzip
  // che servono solo a chi cerca. Stessa strada della libreria locale qui
  // sopra: import() differito, un modulo per tutta la vita del pannello.
  const serveIconify = qq.length >= 2;
  // Le DUE fonti in due tab: la libreria locale è la prima (funziona sempre),
  // Iconify è accanto — stessa stanza, non una sezione in fondo alla pagina.
  const [vistaIcone, setVistaIcone] = useState<"locale" | "iconify">("locale");
  const [modIconify, setModIconify] = useState<ModuloIconify | null>(null);
  useEffect(() => {
    if (!serveIconify || modIconify) return;
    let alive = true;
    import("@/features/editor/utils/icone-iconify").then((m) => {
      if (alive) setModIconify(m);
    });
    return () => {
      alive = false;
    };
  }, [serveIconify, modIconify]);
  useEffect(() => {
    if (!serveIconify) {
      setIconifyId(null);
      return;
    }
    if (!modIconify) return;
    const governo = new AbortController();
    const attesa = setTimeout(() => {
      // Voce 246: prima la cache, poi la rete. Una ricerca già fatta torna
      // istantanea e non consuma il limite dell'API.
      const inCache = cacheIconify.current.get(qLib);
      if (inCache) {
        setIconifyId(inCache);
        return;
      }
      fetch(modIconify.urlRicercaIconify(qLib), { signal: governo.signal })
        .then((res) => (res.ok ? res.json() : Promise.reject(new Error("rete"))))
        .then((dati: { icons?: unknown }) => {
          const ids = Array.isArray(dati?.icons) ? dati.icons : [];
          const pulite = modIconify.filtraRisultatoIconify(
            ids.filter((i): i is string => typeof i === "string"),
          );
          cacheIconify.current.set(qLib, pulite);
          if (cacheIconify.current.size > 30) {
            const prima = cacheIconify.current.keys().next().value;
            if (prima) cacheIconify.current.delete(prima);
          }
          setIconifyId(pulite);
        })
        .catch(() => {
          // Una richiesta ABORTITA non deve cancellare i risultati di prima:
          // l'abort e` il cleanup di una ricerca nuova, che ha gia` i suoi.
          if (!governo.signal.aborted) setIconifyId(null);
        });
    }, 300);
    return () => {
      clearTimeout(attesa);
      governo.abort();
    };
  }, [qLib, serveIconify, modIconify]);

  const shapeMatches = SHAPE_CATALOG.filter(
    (s) =>
      !qq ||
      senzaAccenti(s.id.replace(/-/g, " ")).includes(qq) ||
      (s.keywords ?? []).some((k) => senzaAccenti(k).includes(qq)),
  );
  const lineMatches = LINE_CATALOG.filter(
    (l) =>
      !qq ||
      l.id.replace(/-/g, " ").includes(qq) ||
      ["linea", "linee", "line", "lines", "freccia", "frecce"].some((w) =>
        w.startsWith(qq),
      ),
  );
  const iconMatches = ICONS.map((Icon, i) => ({ Icon, i })).filter(
    ({ i }) => !qq || ICON_LABELS[i].includes(qq),
  );
  const decorWords: Record<string, string> = {
    blobs: "blob macchia",
    waves: "wave onda onde",
    confetti: "confetti coriandoli festa party",
    badges: "badge nastro ribbon sigillo seal scudo shield burst stella",
    splash: "splash schizzo schizzi",
    corners: "corner angolo angoli",
  };
  const decorMatches = DECOR_CATALOG.filter(
    (d) =>
      !qq ||
      d.id.replace(/-/g, " ").includes(qq) ||
      decorWords[d.category].includes(qq) ||
      "decor decori decoration".includes(qq),
  );
  const buttonMatches = BUTTON_CATALOG.filter(
    (b) =>
      !qq ||
      b.id.replace(/-/g, " ").includes(qq) ||
      b.keywords.some((k) => k.includes(qq)) ||
      BUTTON_KEYWORDS.some((k) => k.includes(qq)),
  );
  const arrowMatches = ARROW_CATALOG.filter(
    (a) =>
      !qq ||
      a.id.replace(/-/g, " ").includes(qq) ||
      ARROW_KEYWORDS.includes(qq),
  );
  const stickerMatches = STICKERS.filter(
    (s) =>
      !qq ||
      s.label.toLowerCase().includes(qq) ||
      s.keywords.some((k) => k.toLowerCase().includes(qq)),
  );
  // Grafici (#62)
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [chartText, setChartText] = useState(() => t("shapes.charts.sample"));
  const [chartError, setChartError] = useState<ChartDataError | null>(null);

  // TUTTE le etichette visibili di riserva le decide il chiamante con t: il
  // motore dei grafici resta puro e non conosce la lingua. Sono quattro perche'
  // quattro sono i testi che il motore altrimenti inventerebbe — e i primi due
  // si vedono PRIMA degli altri: il nome della categoria finisce disegnato
  // sull'asse e dentro `chartData` nel progetto salvato, il nome del grafico e'
  // quello che il pannello Livelli mostra.
  const chartLabels: ChartLabels = {
    categoryName: (n) => t("shapes.charts.categoryName").replace("{n}", String(n)),
    seriesName: (n) => t("shapes.charts.seriesName").replace("{n}", String(n)),
    total: t("shapes.charts.total"),
    chartName: t("shapes.charts.chartName"),
  };

  const aggiornaErroreGrafico = (type: ChartType, text: string) => {
    if (!chartError) return;
    const validation = parseChartInput(type, text, chartLabels);
    setChartError(validation.ok ? null : validation.error);
  };

  const addChart = () => {
    const validation = parseChartInput(chartType, chartText, chartLabels);
    if (!validation.ok) {
      setChartError(validation.error);
      return;
    }
    setChartError(null);
    editor?.addChart(chartType, validation.data, chartLabels);
  };

  // Card categorie (home) — colori pastello alla Canva
  const CATS: {
    k: Exclude<ElemView, null>;
    label: TranslationKey;
    icon: any;
    tile: string;
    count?: string;
  }[] = [
    { k: "shapes", label: "shapes.cat.shapes", icon: Shapes, tile: "bg-teal-100 text-teal-700" },
    { k: "buttons", label: "shapes.cat.buttons", icon: MousePointerClick, tile: "bg-orange-100 text-orange-700" },
    // Frecce UNITE dentro "Linee e frecce" (Marco 19/7): una card sola
    { k: "lines", label: "shapes.cat.lines", icon: ArrowBigRight, tile: "bg-sky-100 text-sky-700" },
    { k: "icons", label: "shapes.cat.icons", icon: Star, tile: "bg-amber-100 text-amber-700", count: "12k+" },
    { k: "decor", label: "shapes.cat.decor", icon: Sparkles, tile: "bg-fuchsia-100 text-fuchsia-700" },
    { k: "stickers", label: "elements.cat.stickers", icon: Sticker, tile: "bg-emerald-100 text-emerald-700", count: String(STICKERS.length) },
    { k: "charts", label: "shapes.cat.charts", icon: BarChart3, tile: "bg-violet-100 text-violet-700", count: "9" },
    { k: "tables", label: "shapes.cat.tables", icon: Table, tile: "bg-rose-100 text-rose-700" },
    // ⚠️ NIENTE CARD «Blocchi» QUI (voce 176, 26/8). La 144-A gliene aveva
    // data una in questo pannello; Marco ha deciso diversamente: un blocco di
    // contenuto e' un'intestazione, una citazione, un elenco — cioe' testo
    // impaginato, non una forma. Adesso vive nel pannello Testi, in un posto
    // solo. Chi cerca di rimetterla qui riapre la 144-A dalla parte sbagliata.
    // Voce 176 (19/8): i numeri con una categoria loro — una statistica
    // dichiara, un grafico confronta: posti diversi, come i blocchi.
    { k: "numbers", label: "shapes.cat.numbers", icon: Hash, tile: "bg-lime-100 text-lime-700" },
  ];

  // ── VOCE 299 (incarico 202): «Vedi tutto» delle righe. Lo stesso gesto
  // delle card di ieri (setView / strumento / ricerca), più lo scorrimento
  // per le stelle: la vista `shapes` si monta al render successivo, quindi
  // l'ancora la cerca un effetto e poi si spegne da sola. ──
  const [scorrimentoA, setScorrimentoA] = useState<string | null>(null);
  useEffect(() => {
    if (!scorrimentoA) return;
    const gruppo = document.querySelector(`[data-testid="${scorrimentoA}"]`);
    gruppo?.scrollIntoView({ behavior: "smooth", block: "start" });
    setScorrimentoA(null);
  }, [scorrimentoA, view]);

  const vediTuttoDi = (voce: VoceOrdineElementi) => {
    if (voce.ricerca) {
      setQ(voce.ricerca);
      return;
    }
    if (voce.vediTutto === "frames") {
      (window as unknown as { __corniciVista?: string }).__corniciVista = voce.id === "collage" ? "collage" : "cornici";
      onChangeActiveTool("frames");
      return;
    }
    if (voce.vediTutto === "qr") {
      onChangeActiveTool("qr");
      return;
    }
    setView(voce.vediTutto);
    if (voce.scorrimentoA) setScorrimentoA(voce.scorrimentoA);
  };

  const home = !qq && view === null;
  // ── VOCE 144-B: L'APPARTENENZA ALLA VISTA È UN DATO ──
  // Chi può stare in che vista lo dice la mappa `SOTTOCATEGORIE`
  // (sottocategorie-elementi.ts), non più ternari sparsi. In ricerca la
  // mappa non veto: cercare attraversa le categorie di proposito (Canva).
  const inVista = (id: string): boolean =>
    qq ? true : vistaHa(view, id);
  const inVistaSenzaRicerca = (id: string): boolean =>
    !qq && vistaHa(view, id);

  // Render di un elemento "usato di recente"
  const RecentTile = ({ r }: { r: RecentItem }) => {
    const cls =
      "aspect-square border rounded-xl p-2 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C] shrink-0 w-[68px]";
    if (r.k === "basic" && BASIC[r.id]) {
      const B = BASIC[r.id];
      const I = B.icon;
      return (
        <button className={cls} onClick={() => addBasic(r.id)} aria-label={r.id}>
          <I className={cn("h-full w-full", B.cls)} />
        </button>
      );
    }
    if (r.k === "shape")
      return (
        <button className={cls} onClick={() => addShape(r.id)} aria-label={r.id}>
          <CatalogShapePreview id={r.id} />
        </button>
      );
    if (r.k === "line") {
      const def = LINE_CATALOG.find((l) => l.id === r.id);
      if (!def) return null;
      return (
        <button
          className={cn(cls, "flex items-center")}
          onClick={() => addLine(r.id)}
          aria-label={r.id}
        >
          <LinePreview def={def} />
        </button>
      );
    }
    if (r.k === "icon") {
      const I = ICONS[parseInt(r.id, 10)];
      if (!I) return null;
      return (
        <button className={cls} onClick={() => addIconAt(parseInt(r.id, 10))}>
          <I className="h-full w-full" />
        </button>
      );
    }
    if (r.k === "decor") {
      const def = DECOR_CATALOG.find((d) => d.id === r.id);
      if (!def) return null;
      return (
        <button className={cls} onClick={() => addDecor(r.id)} aria-label={r.id}>
          <DecorPrev def={def} />
        </button>
      );
    }
    if (r.k === "arrowel") {
      const def = ARROW_CATALOG.find((a) => a.id === r.id);
      if (!def) return null;
      return (
        <button className={cls} onClick={() => addArrowEl(r.id)} aria-label={r.id}>
          <ArrowPrev def={def} />
        </button>
      );
    }
    if (r.k === "sticker")
      return (
        <button className={cls} onClick={() => addSticker(r.id)} aria-label={r.id}>
          <ImgSticker file={r.id} alt="" />
        </button>
      );
    return null;
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "shapes" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("shapes.title")}
        description={t("shapes.desc")}
      />
      <div className="px-4 pt-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("shapes.search")}
          // Un `placeholder` non e' un nome: sparisce appena si scrive, e chi
          // naviga a voce trovava un campo muto. Stessa chiave gia' tradotta in
          // 36 lingue, nessuna stringa nuova.
          aria-label={t("shapes.search")}
          data-testid="shapes-search"
          className="w-full h-10 rounded-xl border px-3.5 text-[14px] outline-none focus:border-primary/50 bg-muted focus:bg-card transition"
        />
      </div>

      {/* Barra categoria aperta: indietro + titolo GRANDE */}
      {!qq && view !== null && (
        <div className="flex items-center gap-1.5 px-3 pt-3">
          <button
            type="button"
            data-testid="elements-back"
            onClick={() => setView(null)}
            className="size-9 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground transition"
            aria-label={t("elements.back")}
          >
            <ChevronLeft className="size-5" />
          </button>
          <p className="text-[16px] font-semibold text-foreground">
            {t(CATS.find((c) => c.k === view)!.label)}
          </p>
        </div>
      )}

      <ScrollArea>
        {/* ── HOME CANVA: recenti → consigliati → categorie. Dalla 375 NON
            è più il default: apre solo a chi l'ha scelta nelle Impostazioni
            (Elementi → Vista Canva). Il blocco resta INTATTO: zero tolte. ── */}
        {home && vistaElementi === "canva" && (
          // contain:inline-size: lo scroll-area del pannello è un `display:
          // table` che si lascia allargare dal contenuto — senza questo il
          // contenuto delle strisce sporge oltre il bordo (voce 299: la
          // misura a 1440/390 l'ha portata alla luce, il «recenti» di ieri
          // sforava già di alcuni pixel, mai misurato prima).
          <div data-testid="elements-home" className="[contain:inline-size]">
            {recents.length > 0 && (
              <>
                <div className="px-4 pt-4 pb-2">
                  <SectionTitle>{t("elements.recent")}</SectionTitle>
                </div>
                <div
                  className="flex gap-2 px-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  data-testid="elements-recent"
                >
                  {recents.map((r) => (
                    <RecentTile key={`${r.k}-${r.id}`} r={r} />
                  ))}
                </div>
              </>
            )}

            <div className="px-4 pt-4 pb-2">
              <SectionTitle>{t("elements.suggested")}</SectionTitle>
            </div>
            <div
              className="flex gap-2 px-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              data-testid="elements-suggested"
            >
              {(["circle", "soft-rect", "star", "arrow", "heart"] as const).map(
                (id) => {
                  const B = BASIC[id];
                  const I = B.icon;
                  return (
                    <button
                      key={id}
                      onClick={() => addBasic(id)}
                      aria-label={id}
                      className="aspect-square border rounded-xl p-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C] shrink-0 w-[68px]"
                    >
                      <I className={cn("h-full w-full", B.cls)} />
                    </button>
                  );
                },
              )}
              {DECOR_CATALOG.filter((d) => d.category === "badges")
                .slice(0, 2)
                .map((def) => (
                  <button
                    key={def.id}
                    onClick={() => addDecor(def.id)}
                    aria-label={def.id}
                    className="aspect-square border rounded-xl p-2 hover:border-primary/60 hover:bg-primary/5 transition shrink-0 w-[68px]"
                  >
                    <DecorPrev def={def} />
                  </button>
                ))}
              {STICKERS.slice(0, 2).map((s) => (
                <button
                  key={s.file}
                  onClick={() => addSticker(s.file)}
                  aria-label={s.label}
                  className="aspect-square border rounded-xl p-1.5 hover:border-primary/60 hover:bg-primary/5 transition shrink-0 w-[68px]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/stickers/${s.file}`} alt="" className="h-full w-full object-contain" />
                </button>
              ))}
            </div>

            <div className="px-4 pt-5 pb-2">
              <SectionTitle>{t("elements.browse")}</SectionTitle>
            </div>
            {/* ── VOCE 299 (incarico 202): la home a RIGHE, nell'ordine di
                Marco. L'ordine è un dato (ordine-elementi.ts): le sette voci
                sue per prime, poi le altre — nessuna categoria orfana. Ogni
                riga: titolo + «Vedi tutto» (che porta il testid `cat-card-*`
                di oggi e fa lo stesso gesto della card: le 11 prove che
                entrano dalle card non cambiano) + striscia orizzontale di
                anteprime con i gestori che esistono. ── */}
            <div data-testid="elements-cats" className="pb-6">
              {ORDINE_ELEMENTI.map((voce) => (
                <div key={voce.id} data-testid={voce.testid}>
                  <div className="flex items-center justify-between gap-2 px-4 pt-4 pb-2">
                    <SectionTitle>{t(voce.etichetta)}</SectionTitle>
                    <button
                      type="button"
                      data-testid={voce.catCard}
                      onClick={() => vediTuttoDi(voce)}
                      className="shrink-0 text-[12px] font-medium text-primary hover:underline"
                    >
                      {t("elements.seeAll")}
                    </button>
                  </div>
                  <div className="flex gap-2 px-4 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {voce.id === "forme" && (
                      <>
                        {Object.keys(BASIC).slice(0, 5).map((id) => {
                          const B = BASIC[id];
                          const I = B.icon as ComponentType<{ className?: string }>;
                          return (
                            <button
                              key={id}
                              onClick={() => addBasic(id)}
                              aria-label={id}
                              className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                            >
                              <I className={cn("h-full w-full", B.cls)} />
                            </button>
                          );
                        })}
                        {SHAPE_CATALOG.slice(0, 3).map((s) => (
                          <button
                            key={s.id}
                            onClick={() => addShape(s.id)}
                            aria-label={s.id}
                            data-testid={testidDi(s.id)}
                            className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2.5 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                          >
                            <span className="grid h-full w-full place-items-center">
                              <CatalogShapePreview id={s.id} />
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                    {voce.id === "cornici" && FRAME_CATALOG.slice(0, 6).map((f) => (
                      <button
                        key={f.id}
                        aria-label={f.id}
                        onClick={() => {
                          (window as unknown as { __corniciVista?: string }).__corniciVista = "cornici";
                          onChangeActiveTool("frames");
                        }}
                        className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2 hover:border-primary/60 hover:bg-primary/5 transition [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:max-w-full"
                      >
                        <FramePrev id={f.id} />
                      </button>
                    ))}
                    {(voce.id === "tabelle" || voce.id === "grafici" || voce.id === "numeri") && (
                      <button
                        aria-label={t(voce.etichetta)}
                        onClick={() => setView(voce.vediTutto as VistaElementi)}
                        className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl hover:border-primary/60 hover:bg-primary/5 transition"
                      >
                        {voce.id === "tabelle" && <Table className="size-7" />}
                        {voce.id === "grafici" && <BarChart3 className="size-7" />}
                        {voce.id === "numeri" && <Hash className="size-7" />}
                      </button>
                    )}
                    {voce.id === "icone" && ICONS.slice(0, 8).map((Icon, i) => (
                      <button
                        key={i}
                        title={ICON_LABELS[i]}
                        aria-label={ICON_LABELS[i]}
                        data-testid={`icon-${i}`}
                        onClick={() => addIconAt(i)}
                        className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2.5 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                      >
                        <Icon className="h-full w-full" />
                      </button>
                    ))}
                    {voce.id === "stelle" && SHAPE_CATALOG.filter((f) => f.categoria === "stelle-poligoni").slice(0, 8).map((s) => (
                      <button
                        key={s.id}
                        onClick={() => addShape(s.id)}
                        aria-label={s.id}
                        data-testid={testidDi(s.id)}
                        className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2.5 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                      >
                        <span className="grid h-full w-full place-items-center">
                          <CatalogShapePreview id={s.id} />
                        </span>
                      </button>
                    ))}
                    {voce.id === "frecce" && arrowMatches.slice(0, 8).map((def) => (
                      <button
                        key={def.id}
                        type="button"
                        aria-label={def.id}
                        data-arrow-id={def.id}
                        onClick={() => addArrowEl(def.id)}
                        className="grid h-[68px] w-[96px] shrink-0 place-items-center border rounded-xl p-2.5 text-[#1A1533] hover:border-primary/60 hover:bg-primary/5 transition items-center"
                      >
                        <ArrowPrev def={def} />
                      </button>
                    ))}
                    {voce.id === "nuvole" && (
                      <button
                        aria-label={t(voce.etichetta)}
                        onClick={() => setQ(voce.ricerca ?? "nuvola")}
                        className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                      >
                        <FaCloud className="h-full w-full" />
                      </button>
                    )}
                    {voce.id === "bottoni" && buttonMatches.slice(0, 6).map((def) => (
                      <button
                        key={def.id}
                        type="button"
                        aria-label={def.id}
                        onClick={() => addButton(def.id)}
                        className="grid h-[68px] w-[104px] shrink-0 place-items-center border rounded-xl p-2 bg-card hover:border-primary/40 hover:bg-muted transition"
                      >
                        <ButtonPrev def={def} />
                      </button>
                    ))}
                    {voce.id === "decori" && decorMatches.slice(0, 8).map((def) => (
                      <button
                        key={def.id}
                        type="button"
                        aria-label={def.id}
                        onClick={() => addDecor(def.id)}
                        className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2 bg-card hover:border-primary/40 hover:bg-muted transition"
                      >
                        <DecorPrev def={def} />
                      </button>
                    ))}
                    {voce.id === "adesivi" && STICKERS.slice(0, 8).map((s) => (
                      <button
                        key={s.file}
                        type="button"
                        aria-label={s.label}
                        title={s.label}
                        onClick={() => addSticker(s.file)}
                        className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-1.5 bg-card hover:border-primary/40 hover:bg-muted transition"
                      >
                    <ImgSticker file={s.file} alt={s.label} />
                      </button>
                    ))}
                    {voce.id === "collage" && (
                      <button
                        aria-label={t(voce.etichetta)}
                        onClick={() => {
                          (window as unknown as { __corniciVista?: string }).__corniciVista = "collage";
                          onChangeActiveTool("frames");
                        }}
                        className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl hover:border-primary/60 hover:bg-primary/5 transition text-cyan-700 bg-cyan-100"
                      >
                        <LayoutGrid className="size-7" />
                      </button>
                    )}
                    {voce.id === "qr" && (
                      <button
                        aria-label={t(voce.etichetta)}
                        onClick={() => onChangeActiveTool("qr")}
                        className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl hover:border-primary/60 hover:bg-primary/5 transition text-foreground bg-muted"
                      >
                        <QrCode className="size-7" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── LISTA SEMPLICE (375 — il DEFAULT di Marco): ricerca + una
            lista unica scorribile, raggruppata da piccoli titoli di
            categoria. Niente card, niente usati di recente, niente
            consigliati, niente «Vedi tutto». I titoli sono le stesse voci
            dell'ordine (dato di ordine-elementi.ts) e le tessere usano GLI
            STESSI gesti della vista Canva — stessa azione, stessi testid
            degli elementi. Le voci «porta» (tabelle, grafici, numeri,
            collage, qr, nuvole) restano una tessera: la loro configurazione
            vive nel posto di sempre, qui si apre solo la porta. ── */}
        {home && vistaElementi === "lista" && (
          <div data-testid="elements-simple" className="pb-6">
            {ORDINE_ELEMENTI.map((voce) => (
              <div key={voce.id} data-testid={`semplice-${voce.id}`}>
                <div className="px-4 pt-4 pb-1.5">
                  <SectionTitle>{t(voce.etichetta)}</SectionTitle>
                </div>
                <div className="flex flex-wrap gap-2 px-4">
                  {voce.id === "forme" && (
                    <>
                      {Object.keys(BASIC).map((id) => {
                        const B = BASIC[id];
                        const I = B.icon as ComponentType<{ className?: string }>;
                        return (
                          <button
                            key={id}
                            onClick={() => addBasic(id)}
                            aria-label={id}
                            data-testid={`basic-${id}`}
                            className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                          >
                            <I className={cn("h-full w-full", B.cls)} />
                          </button>
                        );
                      })}
                      {SHAPE_CATALOG.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => addShape(s.id)}
                          aria-label={s.id}
                          data-testid={testidDi(s.id)}
                          className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2.5 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                        >
                          <span className="grid h-full w-full place-items-center">
                            <CatalogShapePreview id={s.id} />
                          </span>
                        </button>
                      ))}
                    </>
                  )}
                  {voce.id === "cornici" && FRAME_CATALOG.map((f) => (
                    <button
                      key={f.id}
                      aria-label={f.id}
                      onClick={() => {
                        (window as unknown as { __corniciVista?: string }).__corniciVista = "cornici";
                        onChangeActiveTool("frames");
                      }}
                      className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2 hover:border-primary/60 hover:bg-primary/5 transition [&_svg]:h-auto [&_svg]:max-h-full [&_svg]:max-w-full"
                    >
                      <FramePrev id={f.id} />
                    </button>
                  ))}
                  {(voce.id === "tabelle" || voce.id === "grafici" || voce.id === "numeri") && (
                    <button
                      aria-label={t(voce.etichetta)}
                      onClick={() => setView(voce.vediTutto as VistaElementi)}
                      className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl hover:border-primary/60 hover:bg-primary/5 transition"
                    >
                      {voce.id === "tabelle" && <Table className="size-7" />}
                      {voce.id === "grafici" && <BarChart3 className="size-7" />}
                      {voce.id === "numeri" && <Hash className="size-7" />}
                    </button>
                  )}
                  {voce.id === "icone" && ICONS.map((Icon, i) => (
                    <button
                      key={i}
                      title={ICON_LABELS[i]}
                      aria-label={ICON_LABELS[i]}
                      data-testid={`icon-${i}`}
                      onClick={() => addIconAt(i)}
                      className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2.5 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                    >
                      <Icon className="h-full w-full" />
                    </button>
                  ))}
                  {voce.id === "stelle" && SHAPE_CATALOG.filter((f) => f.categoria === "stelle-poligoni").map((s) => (
                    <button
                      key={s.id}
                      onClick={() => addShape(s.id)}
                      aria-label={s.id}
                      data-testid={testidDi(s.id)}
                      className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2.5 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                    >
                      <span className="grid h-full w-full place-items-center">
                        <CatalogShapePreview id={s.id} />
                      </span>
                    </button>
                  ))}
                  {voce.id === "frecce" && (
                    <>
                      {lineMatches.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          aria-label={l.id}
                          onClick={() => addLine(l.id)}
                          className="grid h-[68px] w-[96px] shrink-0 place-items-center border rounded-xl p-2 text-[#1A1533] hover:border-primary/60 hover:bg-primary/5 transition items-center"
                        >
                          <LinePreview def={l} />
                        </button>
                      ))}
                      {arrowMatches.map((def) => (
                        <button
                          key={def.id}
                          type="button"
                          aria-label={def.id}
                          data-arrow-id={def.id}
                          onClick={() => addArrowEl(def.id)}
                          className="grid h-[68px] w-[96px] shrink-0 place-items-center border rounded-xl p-2.5 text-[#1A1533] hover:border-primary/60 hover:bg-primary/5 transition items-center"
                        >
                          <ArrowPrev def={def} />
                        </button>
                      ))}
                    </>
                  )}
                  {voce.id === "nuvole" && (
                    <button
                      aria-label={t(voce.etichetta)}
                      onClick={() => setQ(voce.ricerca ?? "nuvola")}
                      className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                    >
                      <FaCloud className="h-full w-full" />
                    </button>
                  )}
                  {voce.id === "bottoni" && buttonMatches.map((def) => (
                    <button
                      key={def.id}
                      type="button"
                      aria-label={def.id}
                      onClick={() => addButton(def.id)}
                      className="grid h-[68px] w-[104px] shrink-0 place-items-center border rounded-xl p-2 bg-card hover:border-primary/40 hover:bg-muted transition"
                    >
                      <ButtonPrev def={def} />
                    </button>
                  ))}
                  {voce.id === "decori" && decorMatches.map((def) => (
                    <button
                      key={def.id}
                      type="button"
                      aria-label={def.id}
                      onClick={() => addDecor(def.id)}
                      className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-2 bg-card hover:border-primary/40 hover:bg-muted transition"
                    >
                      <DecorPrev def={def} />
                    </button>
                  ))}
                  {voce.id === "adesivi" && STICKERS.map((s) => (
                    <button
                      key={s.file}
                      type="button"
                      aria-label={s.label}
                      title={s.label}
                      onClick={() => addSticker(s.file)}
                      className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl p-1.5 bg-card hover:border-primary/40 hover:bg-muted transition"
                    >
                      <ImgSticker file={s.file} alt={s.label} />
                    </button>
                  ))}
                  {voce.id === "collage" && (
                    <button
                      aria-label={t(voce.etichetta)}
                      onClick={() => {
                        (window as unknown as { __corniciVista?: string }).__corniciVista = "collage";
                        onChangeActiveTool("frames");
                      }}
                      className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl hover:border-primary/60 hover:bg-primary/5 transition text-cyan-700 bg-cyan-100"
                    >
                      <LayoutGrid className="size-7" />
                    </button>
                  )}
                  {voce.id === "qr" && (
                    <button
                      aria-label={t(voce.etichetta)}
                      onClick={() => onChangeActiveTool("qr")}
                      className="grid h-[68px] w-[68px] shrink-0 place-items-center border rounded-xl hover:border-primary/60 hover:bg-primary/5 transition text-foreground bg-muted"
                    >
                      <QrCode className="size-7" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── FORME ── */}
        {inVista("forme") &&
          (!qq || basicMatches.length > 0 || shapeMatches.length > 0) && (
          <div data-testid="shapes-section">
            {qq !== "" && (basicMatches.length > 0 || shapeMatches.length > 0) && (
              <div className="px-4 pt-3 pb-1">
                <SectionTitle>{t("shapes.cat.shapes")}</SectionTitle>
              </div>
            )}
            {/* VOCE 188: in ricerca la griglia resta UNA (si cerca fra TUTTE
                le forme, le categorie non filtrano); a riposo la libreria si
                mostra per gruppi, come dichiara la mappa CATEGORIE_FORME —
                dato, non condizioni sparse (la legge della 144-B). */}
            {qq !== "" && (
              <div className="grid grid-cols-3 gap-4 p-4">
                {/* forme base: tutte a riposo, solo quelle che combaciano in ricerca */}
                {basicMatches.map((id) => {
                  const B = BASIC[id];
                  const I = B.icon;
                  return (
                    <ShapeTool
                      key={id}
                      onClick={() => addBasic(id)}
                      icon={I}
                      iconClassName={B.cls}
                      testid={`basic-${id}`}
                      label={id}
                    />
                  );
                })}
                {shapeMatches.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => addShape(s.id)}
                    className="aspect-square border rounded-md p-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                    aria-label={s.id}
                    data-testid={testidDi(s.id)}
                  >
                    <CatalogShapePreview id={s.id} />
                  </button>
                ))}
              </div>
            )}
            {qq === "" &&
              CATEGORIE_FORME.map((c) => {
                const voci =
                  c.id === "base"
                    ? []
                    : SHAPE_CATALOG.filter((f) => f.categoria === c.id);
                return (
                  <div key={c.id} data-testid={c.testid}>
                    <div className="px-4 pt-3 pb-1">
                      <SectionTitle>{t(TITOLO_GRUPPO_FORME[c.id])}</SectionTitle>
                    </div>
                    <div className="grid grid-cols-3 gap-4 p-4">
                      {c.id === "base" &&
                        Object.keys(BASIC).map((id) => {
                          const B = BASIC[id];
                          const I = B.icon;
                          return (
                            <ShapeTool
                              key={id}
                              onClick={() => addBasic(id)}
                              icon={I}
                              iconClassName={B.cls}
                              testid={`basic-${id}`}
                              label={id}
                            />
                          );
                        })}
                      {voci.map((s) => (
                        <button
                          key={s.id}
                          onClick={() => addShape(s.id)}
                          className="aspect-square border rounded-md p-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                          aria-label={s.id}
                          data-testid={testidDi(s.id)}
                        >
                          <CatalogShapePreview id={s.id} />
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
          </div>
        )}

        {/* ── FRECCE (23 vettoriali originali) — UNITE a "Linee e frecce"
            su richiesta Marco 19/7: una sola categoria, prima le frecce
            piene, sotto le linee coi terminali ── */}
        {(qq ? arrowMatches.length > 0 : vistaHa(view, "frecce")) && (
          <div data-testid="arrows-section">
            <div className="px-4 pt-3 pb-1">
              <SectionTitle>{t("shapes.cat.arrows")}</SectionTitle>
            </div>
            <div className="grid grid-cols-3 gap-2 p-4 pt-2">
              {arrowMatches.map((def) => (
                <button
                  key={def.id}
                  type="button"
                  aria-label={def.id}
                  data-arrow-id={def.id}
                  onClick={() => addArrowEl(def.id)}
                  className="aspect-square rounded-md border bg-card hover:bg-muted hover:border-primary/40 transition p-2.5 text-[#1A1533] flex items-center"
                >
                  <ArrowPrev def={def} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── LINEE E FRECCE ── */}
        {inVista("linee") && lineMatches.length > 0 && (
          <div data-testid="lines-section">
            <div className="px-4 pt-3 pb-1">
              <SectionTitle>{t("shapes.cat.lines")}</SectionTitle>
            </div>
            <div className="grid grid-cols-2 gap-2 p-4 pt-2">
              {lineMatches.map((l) => (
                <button
                  key={l.id}
                  onClick={() => addLine(l.id)}
                  className="border rounded-md px-2 py-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C] flex items-center"
                  aria-label={l.id}
                  data-testid={`line-${l.id}`}
                >
                  <LinePreview def={l} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── ICONE: le stesse 12k+ forme possono nascere ferme o animate ── */}
        {!home &&
          ((view === "icons" && !qq) ||
            (qq.length >= 2 &&
              (iconMatches.length > 0 || libMatches.length > 0))) && (
            <IconMotionPicker
              value={iconMotion}
              onChange={setIconMotion}
              translate={t}
              locale={lang}
            />
          )}

        {inVista("locale") && iconMatches.length > 0 && (
          <div data-testid="icons-section">
            <div className="px-4 pt-3 pb-1">
              <SectionTitle>{t("shapes.cat.icons")}</SectionTitle>
              {!qq && (
                <p className="text-min text-muted-foreground mt-0.5">
                  {t("shapes.icons.desc")}
                </p>
              )}
            </div>
            <div className="grid grid-cols-6 gap-2 p-4 pt-2">
              {iconMatches.map(({ Icon, i }) => (
                <button
                  key={i}
                  // ⚠️ SENZA QUESTO, UN LETTORE DI SCHERMO DICE «pulsante» 48 VOLTE.
                  // Il pulsante contiene solo un disegno: niente testo, niente
                  // nome. La griglia della LIBRERIA, due sezioni piu' sotto, il
                  // nome lo dava gia' (`title={label}`) — stessa forma, stesso
                  // punto della pagina, esito opposto. `ICON_LABELS` esiste gia'
                  // ed e' allineato a `ICONS`: si usa quello, senza inventare
                  // stringhe nuove ne' chiederne la traduzione in 36 lingue.
                  title={ICON_LABELS[i]}
                  data-testid={`icon-${i}`}
                  data-motion={iconMotion}
                  onClick={() => addIconAt(i)}
                  className="aspect-square border rounded-md p-2.5 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                >
                  <Icon className="h-full w-full" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── LIBRERIA Tabler + Bootstrap + Material: appare cercando ── */}
        {qq.length >= 2 && (vistaIcone === "locale" || !modIconify) && (
          <div data-testid="library-section">
            <div className="px-4 pt-2 pb-1">
              <SectionTitle>{t("shapes.library")}</SectionTitle>
              <p className="text-min text-muted-foreground mt-0.5">
                {!iconLib
                  ? t("shapes.library.loading")
                  : libTutte.length > libMatches.length
                    ? t("shapes.library.count.parziale", {
                        n: libMatches.length,
                        tot: libTutte.length,
                      })
                    : t("shapes.library.count", { n: libMatches.length })}
              </p>
              {/* ── L’ATTRIBUZIONE NON E’ UNA FRASE, E’ UN ELENCO ──
                  Era cablata in italiano: la leggevano cosi’ anche le altre 35
                  lingue. E accorpava Tabler e Bootstrap sotto un solo «MIT»,
                  che e’ una cosa diversa da due licenze omonime. I nomi e i
                  token SPDX vengono da `icone-licenze.ts` (letti nei pacchetti
                  installati); la frase intorno vive nei 36 dizionari. */}
              <p
                data-testid="icon-library-licenses"
                role="note"
                aria-label={t("shapes.library.licenses.aria")}
                className="mt-1 text-[11px] leading-4 text-muted-foreground"
              >
                {t("shapes.library.licenses", { famiglie: ELENCO_LICENZE_ICONE })}
              </p>
            </div>
            <div className="grid grid-cols-6 gap-2 p-4 pt-2">
              {libMatches.map(([label, Icon]) => (
                <button
                  key={label}
                  title={label}
                  data-testid="lib-icon"
                  data-motion={iconMotion}
                  onClick={() => addIcon(Icon, label)}
                  className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                >
                  <Icon className="h-full w-full" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── LE DUE TAB DELLE ICONE (voce 246): locale e Iconify ── */}
        {qq.length >= 2 && (
          <div className="flex gap-1.5 px-4 pt-3" data-testid="icone-tabs">
            {(["locale", "iconify"] as const).map((v) => (
              <button
                key={v}
                type="button"
                data-testid={`icone-tab-${v}`}
                aria-pressed={vistaIcone === v}
                onClick={() => setVistaIcone(v)}
                className={cn(
                  "min-h-9 rounded-full border px-3 text-[13px] font-medium transition",
                  vistaIcone === v
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-muted-foreground hover:border-primary/50",
                )}
              >
                {v === "locale" ? t("shapes.library") : t("shapes.iconify")}
              </button>
            ))}
          </div>
        )}

        {/* ── ICONIFY (censimento bucket 1): il catalogo lungo, dalla rete ──
            Sotto la libreria locale, NON mescolata: due fonti, due contratti.
            Quella locale non ha mai bisogno di rete; da qui ogni icona dice
            nel titolo da dove viene (`prefisso · Nome · SPDX`). Se la sezione
            non compare, la rete non c'era: degrado previsto, non difetto. */}
        {serveIconify && vistaIcone === "iconify" && modIconify !== null && iconifyId !== null && iconifyId.length > 0 && (
          <div data-testid="iconify-section">
            <div className="px-4 pt-2 pb-1">
              <SectionTitle>{t("shapes.iconify")}</SectionTitle>
              <p className="text-min text-muted-foreground mt-0.5">
                {t("shapes.iconify.count", { n: iconifyId.length })}
              </p>
              <p className="text-min text-muted-foreground">
                {t(
                  "shapes.iconify.desc",
                  { tot: modIconify!.TOTALE_ICONE_ICONIFY.toLocaleString(lang) },
                )}
              </p>
              <p
                data-testid="iconify-licenses"
                role="note"
                aria-label={t("shapes.iconify.licenses.aria")}
                className="mt-1 text-[11px] leading-4 text-muted-foreground"
              >
                {t(
                  "shapes.iconify.licenses",
                  { licenze: modIconify!.LICENZE_DISTINTE_ICONIFY },
                )}
              </p>
            </div>
            <div className="grid grid-cols-6 gap-2 p-4 pt-2">
              {iconifyId.map((id) => (
                <button
                  key={id}
                  title={modIconify!.descrizioneIconify(id)}
                  data-testid="iconify-icon"
                  data-motion={iconMotion}
                  onClick={() => addIconaIconify(id)}
                  className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                >
                  {/* Anteprime SVG minuscole da CDN: next/image non ha
                      nulla da ottimizzare, e le regole del pannello vogliono
                      la stessa resa immediata delle tile vicine. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      modIconify!.urlSvgIconify(id, modIconify.coloreAnteprimaIconify) ??
                      undefined
                    }
                    alt=""
                    loading="lazy"
                    className="h-full w-full"
                  />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── DECORI ── */}
        {inVista("pulsanti") && buttonMatches.length > 0 && (
          <div data-testid="buttons-section">
            <div className="px-4 pt-3 pb-1">
              <SectionTitle>{t("shapes.cat.buttons")}</SectionTitle>
              {!qq && (
                <p className="text-min text-muted-foreground mt-0.5">
                  {t("buttons.desc")}
                </p>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 p-4 pt-2">
              {buttonMatches.map((def) => (
                <div key={def.id} className="group relative">
                  <button
                    type="button"
                    aria-label={def.id}
                    data-button-id={def.id}
                    onClick={() => addButton(def.id)}
                    className="grid h-16 w-full place-items-center rounded-md border bg-card p-2 transition hover:border-primary/40 hover:bg-muted"
                  >
                    <ButtonPrev def={def} />
                  </button>
                  <ElementActionMenu
                    label={def.id}
                    tags={def.keywords}
                    onFindSimilar={() =>
                      setQ(
                        def.keywords.find(
                          (k) => !["button", "bottone", "pulsante", "cta"].includes(k),
                        ) ?? "button",
                      )
                    }
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {inVista("decors") && decorMatches.length > 0 && (
          <div data-testid="decor-section">
            <div className="px-4 pt-3 pb-1">
              <SectionTitle>{t("shapes.cat.decor")}</SectionTitle>
              {!qq && (
                <p className="text-min text-muted-foreground mt-0.5">
                  {t("decor.desc")}
                </p>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 p-4 pt-2">
              {decorMatches.map((def) => {
                const decorTags = (decorWords[def.category] ?? def.category).split(" ");
                return (
                  <div key={def.id} className="group relative">
                    <button
                      type="button"
                      aria-label={def.id}
                      data-decor-id={def.id}
                      onClick={() => addDecor(def.id)}
                      className="aspect-square w-full rounded-md border bg-card p-2 transition hover:border-primary/40 hover:bg-muted"
                    >
                      <DecorPrev def={def} />
                    </button>
                    <ElementActionMenu
                      label={def.id}
                      tags={decorTags}
                      onFindSimilar={() => setQ(decorTags[0] ?? def.category)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── ADESIVI (101 illustrazioni MIT, #69) ── */}
        {inVista("adesivi") && stickerMatches.length > 0 && (
          <div data-testid="stickers-section">
            <div className="px-4 pt-3 pb-1">
              <SectionTitle>{t("elements.cat.stickers")}</SectionTitle>
            </div>
            <div className="grid grid-cols-3 gap-2 p-4 pt-2">
              {(qq ? stickerMatches.slice(0, 24) : stickerMatches).map((s) => (
                <div key={s.file} className="group relative">
                  <button
                    type="button"
                    aria-label={s.label}
                    title={s.label}
                    onClick={() => addSticker(s.file)}
                    className="aspect-square w-full rounded-md border bg-card p-1.5 transition hover:border-primary/40 hover:bg-muted"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/stickers/${s.file}`}
                      alt={s.label}
                      loading="lazy"
                      className="h-full w-full object-contain"
                    />
                  </button>
                  <ElementActionMenu
                    label={s.label}
                    tags={[s.label, ...s.keywords]}
                    onFindSimilar={() => setQ(s.keywords[0] ?? s.label)}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── GRAFICI (#62) ── */}
        {vistaHa(view, "grafici") && !qq && (
          <div className="px-4 pb-5 pt-3" data-testid="charts-section">
            <section
              aria-labelledby="chart-builder-title"
              className="space-y-3 rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70 p-3.5 shadow-[0_12px_30px_-24px_rgba(15,23,42,0.65)]"
            >
              <div>
                <h3 id="chart-builder-title" className="text-[14px] font-semibold text-foreground">
                  {t("shapes.cat.charts")}
                </h3>
                <p className="mt-0.5 text-min leading-5 text-muted-foreground">
                  {t(CHART_HINT_KEYS[chartType])}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2" data-testid="chart-types">
                {CHART_TYPES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    data-testid={`chart-type-${value}`}
                    aria-pressed={chartType === value}
                    onClick={() => {
                      setChartType(value);
                      aggiornaErroreGrafico(value, chartText);
                    }}
                    className={cn(
                      "min-h-12 rounded-xl border px-2 py-2 text-min font-medium leading-tight transition duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2",
                      chartType === value
                        ? "border-primary bg-primary text-primary-foreground shadow-sm"
                        : "border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/10",
                    )}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
              <label className="block">
                <span className="sr-only">{t("shapes.charts.hint")}</span>
                <textarea
                  data-testid="chart-data"
                  value={chartText}
                  onChange={(e) => {
                    setChartText(e.target.value);
                    aggiornaErroreGrafico(chartType, e.target.value);
                  }}
                  aria-invalid={chartError ? true : undefined}
                  aria-describedby={chartError ? "chart-error" : undefined}
                  rows={5}
                  className="w-full resize-y rounded-xl border border-border bg-card p-3 font-mono text-[13px] leading-5 outline-none transition placeholder:text-muted-foreground focus:border-violet-500 focus:ring-2 focus:ring-violet-200"
                  placeholder={t("shapes.charts.placeholder")}
                />
              </label>
              {chartError && (
                <p
                  id="chart-error"
                  data-testid="chart-error"
                  role="alert"
                  aria-live="polite"
                  className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-min font-medium leading-5 text-rose-800"
                >
                  {t(CHART_ERROR_KEYS[chartError])}
                </p>
              )}
              <div className="flex flex-wrap gap-1.5" data-testid="chart-formats">
                {["A: 40", "CSV", "TSV", "JSON"].map((formato) => (
                  <span
                    key={formato}
                    className="rounded-full border border-violet-200/80 bg-violet-50 px-2.5 py-1 text-[11.5px] font-medium text-violet-700"
                  >
                    {formato}
                  </span>
                ))}
              </div>
              <button
                type="button"
                data-testid="chart-add"
                onClick={addChart}
                className="min-h-11 w-full rounded-xl bg-primary px-4 py-2.5 text-[14px] font-semibold text-primary-foreground shadow-sm transition hover:brightness-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
              >
                {t("shapes.charts.add")}
              </button>
              <p className="text-min leading-5 text-muted-foreground">
                {t("shapes.charts.hint")}
              </p>
            </section>
          </div>
        )}

        {/* ── TABELLE (#73) ── */}
        {vistaHa(view, "tabelle") && !qq && (
          <div className="px-4 pt-3 pb-4 space-y-2.5" data-testid="tables-section">
            <SectionTitle>{t("shapes.cat.tables")}</SectionTitle>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={12}
                value={tRows}
                data-testid="table-rows"
                onChange={(e) => setTRows(parseInt(e.target.value, 10) || 3)}
                className="w-16 text-[14px] border rounded-md p-1.5 text-center outline-none focus:border-primary/60"
              />
              <span className="text-[13px] text-muted-foreground">{t("shapes.table.rows")}</span>
              <input
                type="number"
                min={1}
                max={8}
                value={tCols}
                data-testid="table-cols"
                onChange={(e) => setTCols(parseInt(e.target.value, 10) || 3)}
                className="w-16 text-[14px] border rounded-md p-1.5 text-center outline-none focus:border-primary/60"
              />
              <span className="text-[13px] text-muted-foreground">{t("shapes.table.cols")}</span>
            </div>
            <button
              type="button"
              data-testid="table-add"
              onClick={() => editor?.addTable(tRows, tCols)}
              className="w-full rounded-md bg-primary text-primary-foreground text-[14px] py-2.5 hover:brightness-105 transition"
            >
              {t("shapes.table.add")}
            </button>
          </div>
        )}

        {/* ── NUMERI E STATISTICHE (27/7, voce C4; categoria propria il 19/8,
            voce 176) ── Un grafico confronta, una statistica dichiara. Sta
            solo nella sua vista, raggiungibile dalla card in home. */}
        {inVista("statistiche") && (
        <section className="border-t px-4 py-4" data-testid="stats-section">
          <h3 className="text-nota font-semibold text-foreground">{t("stats.title")}</h3>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{t("stats.hint")}</p>

          <label className="mt-3 block text-[13px] font-medium text-muted-foreground">
            {t("stats.percent")}: {statPercent}%
          </label>
          <input
            type="range"
            min={0}
            max={100}
            value={statPercent}
            data-testid="stat-percent"
            onChange={(e) => setStatPercent(Number(e.target.value))}
            className="mt-1 w-full accent-primary"
          />

          <label className="mt-2 block text-[13px] font-medium text-muted-foreground">
            {t("stats.label")}
          </label>
          <input
            type="text"
            value={statLabel}
            data-testid="stat-label"
            onChange={(e) => setStatLabel(e.target.value)}
            className="mt-1 w-full rounded-lg border border-border px-2.5 py-1.5 text-[14px]"
          />

          <div className="mt-3 grid grid-cols-3 gap-2">
            {([
              ["ring", "stats.ring"],
              ["bar", "stats.bar"],
              ["pictogram", "stats.pictogram"],
            ] as const).map(([kind, chiave]) => (
              <button
                key={kind}
                type="button"
                data-testid={`stat-${kind}`}
                onClick={() =>
                  editor?.addStatWidget({ kind, percent: statPercent, label: statLabel })
                }
                className="rounded-lg border border-border px-2 py-2.5 text-[13px] transition hover:border-primary/60 hover:bg-primary/5"
              >
                {t(chiave)}
              </button>
            ))}
          </div>
        </section>
        )}
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
