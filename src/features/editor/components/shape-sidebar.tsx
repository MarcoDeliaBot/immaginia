"use client";

import { IoTriangle } from "react-icons/io5";
import { FaDiamond } from "react-icons/fa6";
import { BsHexagonFill, BsPentagonFill } from "react-icons/bs";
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

import { useEffect, useState } from "react";
import type { IconType } from "react-icons";

import { ActiveTool, Editor } from "@/features/editor/types";
import { parseChartData, ChartType } from "@/features/editor/utils/charts";
import {
  SHAPE_CATALOG,
  LINE_CATALOG,
  LineStyle,
  LineMarker,
  toSvgPoints,
} from "@/features/editor/utils/shapes";
import {
  DECOR_CATALOG,
  DECOR_CATEGORIES,
  DecorDef,
} from "@/features/editor/utils/decor";
import { ShapeTool } from "@/features/editor/components/shape-tool";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";

interface ShapeSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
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

export const ShapeSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: ShapeSidebarProps) => {
  const { t } = useI18n();

  const onClose = () => {
    onChangeActiveTool("select");
  };

  // Icona → SVG → gruppo Fabric sul foglio, colorabile come una forma
  const addIcon = (Icon: React.ElementType) => {
    const svg = renderToStaticMarkup(<Icon color="#1A1533" size={140} />);
    editor?.addSvg(svg);
  };

  // Tabelle (#73)
  const [tRows, setTRows] = useState(3);
  const [tCols, setTCols] = useState(3);
  // Ricerca nelle shape (richiesta Marco 18/7)
  const [q, setQ] = useState("");
  const qq = q.trim().toLowerCase();
  // CATEGORIE navigabili (richiesta Marco 18/7: "dentro elementi metti le
  // categorie") — chip bar stile Canva: "Tutte" mostra ogni sezione,
  // una categoria mostra solo la sua.
  type ElemCat = "all" | "shapes" | "lines" | "icons" | "decor" | "charts" | "tables";
  const [cat, setCat] = useState<ElemCat>("all");
  const CATS: [ElemCat, string][] = [
    ["all", t("shapes.cat.all")],
    ["shapes", t("shapes.cat.shapes")],
    ["lines", t("shapes.cat.lines")],
    ["icons", t("shapes.cat.icons")],
    ["decor", t("shapes.cat.decor")],
    ["charts", t("shapes.cat.charts")],
    ["tables", t("shapes.cat.tables")],
  ];
  const show = (c: Exclude<ElemCat, "all">) => cat === "all" || cat === c;

  // DB di shape (richiesta 4 di Marco): l'intera libreria Tabler (~4.600
  // icone, MIT) via react-icons, caricata SOLO alla prima ricerca (chunk
  // separato: il bundle dell'editor resta magro).
  const [iconLib, setIconLib] = useState<[string, IconType][] | null>(null);
  useEffect(() => {
    if (qq.length < 2 || iconLib) return;
    let alive = true;
    import("react-icons/tb").then((mod) => {
      if (!alive) return;
      const entries = Object.entries(mod)
        .filter(([k, v]) => k.startsWith("Tb") && typeof v === "function")
        .map(([k, v]) => {
          // TbRocketOff → "rocket off"
          const label = k
            .slice(2)
            .replace(/([A-Z0-9])/g, " $1")
            .trim()
            .toLowerCase();
          return [label, v as IconType] as [string, IconType];
        });
      setIconLib(entries);
    });
    return () => {
      alive = false;
    };
  }, [qq, iconLib]);
  const libMatches =
    qq.length >= 2 && iconLib
      ? iconLib.filter(([label]) => label.includes(qq)).slice(0, 48)
      : [];
  const shapeMatches = SHAPE_CATALOG.filter(
    (s) => !qq || s.id.replace(/-/g, " ").includes(qq),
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
  // Decori dentro Shapes (richiesta Marco 18/7) — ricercabili per id+categoria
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
  // Grafici (#62)
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [chartText, setChartText] = useState(() => t("shapes.charts.sample"));

  const addChart = () => {
    const data = parseChartData(chartText);
    if (!data.values.length) return;
    editor?.addChart(chartType, data);
  };

  return (
    <aside
      className={cn(
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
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
          data-testid="shapes-search"
          className="w-full h-9 rounded-md border px-3 text-sm outline-none focus:border-primary/50 bg-slate-50 focus:bg-white transition"
        />
      </div>
      {/* ── Categorie (Marco 18/7): chip bar navigabile come Canva ── */}
      <div
        className="flex gap-1.5 px-4 pt-2.5 pb-1 overflow-x-auto shrink-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        data-testid="shapes-cats"
      >
        {CATS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            data-testid={`cat-${key}`}
            onClick={() => setCat(key)}
            className={cn(
              "shrink-0 rounded-full border px-3 h-8 text-[12.5px] font-medium transition",
              cat === key
                ? "bg-primary border-primary text-white"
                : "text-slate-600 hover:border-primary/50 hover:text-primary",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <ScrollArea>
        {show("shapes") && (
        <div className="grid grid-cols-3 gap-4 p-4">
          {!qq && (<>
          <ShapeTool
            onClick={() => editor?.addCircle()}
            icon={FaCircle}
          />
          <ShapeTool
            onClick={() => editor?.addSoftRectangle()}
            icon={FaSquare}
          />
          <ShapeTool
            onClick={() => editor?.addRectangle()}
            icon={FaSquareFull}
          />
          <ShapeTool
            onClick={() => editor?.addTriangle()}
            icon={IoTriangle}
          />
          <ShapeTool
            onClick={() => editor?.addInverseTriangle()}
            icon={IoTriangle}
            iconClassName="rotate-180"
          />
          <ShapeTool
            onClick={() => editor?.addDiamond()}
            icon={FaDiamond}
          />
          <ShapeTool
            onClick={() => editor?.addStar()}
            icon={FaStar}
          />
          <ShapeTool
            onClick={() => editor?.addPentagon()}
            icon={BsPentagonFill}
          />
          <ShapeTool
            onClick={() => editor?.addHexagon()}
            icon={BsHexagonFill}
          />
          <ShapeTool
            onClick={() => editor?.addArrow()}
            icon={FaArrowRight}
          />
          <ShapeTool
            onClick={() => editor?.addLine()}
            icon={FaMinus}
          />
          <ShapeTool
            onClick={() => editor?.addHeart()}
            icon={FaHeart}
          />
          </>)}
          {/* ── Forme dal catalogo esteso (#75) ── */}
          {shapeMatches.map((s) => (
            <button
              key={s.id}
              onClick={() => editor?.addCatalogShape(s.id)}
              className="aspect-square border rounded-md p-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
              aria-label={s.id}
              data-testid={`shape-${s.id}`}
            >
              <CatalogShapePreview id={s.id} />
            </button>
          ))}
        </div>
        )}

        {/* ── Linee e frecce (#75) ── */}
        {show("lines") && (<>
        <div className="px-4 pt-2 pb-1">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
            {t("shapes.lines")}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2 p-4 pt-2">
          {lineMatches.map((l) => (
            <button
              key={l.id}
              onClick={() => editor?.addStyledLine(l.id)}
              className="border rounded-md px-2 py-3 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C] flex items-center"
              aria-label={l.id}
              data-testid={`line-${l.id}`}
            >
              <LinePreview def={l} />
            </button>
          ))}
        </div>
        </>)}

        {/* ── Libreria icone (#63) ── */}
        {show("icons") && (<>
        <div className="px-4 pt-2 pb-1">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
            {t("shapes.icons")}
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {t("shapes.icons.desc")}
          </p>
        </div>
        <div className="grid grid-cols-6 gap-2 p-4 pt-2">
          {iconMatches.map(({ Icon, i }) => (
            <button
              key={i}
              data-testid={`icon-${i}`}
              onClick={() => addIcon(Icon)}
              className="aspect-square border rounded-md p-2.5 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
            >
              <Icon className="h-full w-full" />
            </button>
          ))}
        </div>
        </>)}

        {/* ── LIBRERIA (Tabler ~4.600 icone MIT): appare cercando ── */}
        {show("icons") && qq.length >= 2 && (
          <div data-testid="library-section">
            <div className="px-4 pt-2 pb-1">
              <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                {t("shapes.library")}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {iconLib
                  ? t("shapes.library.count", { n: libMatches.length })
                  : t("shapes.library.loading")}
              </p>
            </div>
            <div className="grid grid-cols-6 gap-2 p-4 pt-2">
              {libMatches.map(([label, Icon]) => (
                <button
                  key={label}
                  title={label}
                  data-testid="lib-icon"
                  onClick={() => addIcon(Icon)}
                  className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
                >
                  <Icon className="h-full w-full" />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Decori (fusi qui su richiesta di Marco, 18/7) ── */}
        {show("decor") && decorMatches.length > 0 && (
          <div data-testid="decor-section">
            <div className="px-4 pt-2 pb-1">
              <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
                {t("decor.title")}
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {t("decor.desc")}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-2 p-4 pt-2">
              {decorMatches.map((def) => (
                <button
                  key={def.id}
                  type="button"
                  aria-label={def.id}
                  data-decor-id={def.id}
                  onClick={() => editor?.addDecorElement(def.id)}
                  className="aspect-square rounded-md border bg-white hover:bg-slate-50 hover:border-primary/40 transition p-2"
                >
                  <DecorPrev def={def} />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Grafici (#62): forme vere, separabili e colorabili ── */}
        {show("charts") && (
        <div className="px-4 pt-2 pb-4 space-y-2 border-t">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground pt-3">
            {t("shapes.charts")}
          </p>
          <div className="grid grid-cols-3 gap-1">
            {([
              ["bar", t("shapes.charts.bar")],
              ["pie", t("shapes.charts.pie")],
              ["line", t("shapes.charts.line")],
            ] as [ChartType, string][]).map(([v, l]) => (
              <button
                key={v}
                type="button"
                onClick={() => setChartType(v)}
                className={
                  "text-[11px] rounded-md border px-1 py-1.5 transition " +
                  (chartType === v
                    ? "border-primary bg-primary text-white"
                    : "hover:border-primary/50")
                }
              >
                {l}
              </button>
            ))}
          </div>
          <textarea
            value={chartText}
            onChange={(e) => setChartText(e.target.value)}
            rows={4}
            className="w-full text-[12.5px] border rounded-md p-2 font-mono outline-none focus:border-primary/60"
            placeholder={t("shapes.charts.placeholder")}
          />
          <button
            type="button"
            onClick={addChart}
            className="w-full rounded-md bg-primary text-white text-sm py-2 hover:brightness-105 transition"
          >
            {t("shapes.charts.add")}
          </button>
          <p className="text-[10.5px] text-muted-foreground">
            {t("shapes.charts.hint")}
          </p>
        </div>
        )}

        {/* ── Tabelle (#73) ── */}
        {show("tables") && (
        <div className="px-4 pt-2 pb-4 space-y-2 border-t">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground pt-3">
            {t("shapes.table")}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={12}
              value={tRows}
              onChange={(e) => setTRows(parseInt(e.target.value, 10) || 3)}
              className="w-16 text-sm border rounded-md p-1.5 text-center outline-none focus:border-primary/60"
            />
            <span className="text-xs text-muted-foreground">{t("shapes.table.rows")}</span>
            <input
              type="number"
              min={1}
              max={8}
              value={tCols}
              onChange={(e) => setTCols(parseInt(e.target.value, 10) || 3)}
              className="w-16 text-sm border rounded-md p-1.5 text-center outline-none focus:border-primary/60"
            />
            <span className="text-xs text-muted-foreground">{t("shapes.table.cols")}</span>
          </div>
          <button
            type="button"
            onClick={() => editor?.addTable(tRows, tCols)}
            className="w-full rounded-md bg-primary text-white text-sm py-2 hover:brightness-105 transition"
          >
            {t("shapes.table.add")}
          </button>
        </div>
        )}
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
