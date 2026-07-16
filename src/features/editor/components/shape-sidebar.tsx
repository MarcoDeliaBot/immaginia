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

import { useState } from "react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { parseChartData, ChartType } from "@/features/editor/utils/charts";
import { ShapeTool } from "@/features/editor/components/shape-tool";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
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

export const ShapeSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: ShapeSidebarProps) => {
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
  // Grafici (#62)
  const [chartType, setChartType] = useState<ChartType>("bar");
  const [chartText, setChartText] = useState("Gen: 40\nFeb: 65\nMar: 52\nApr: 80");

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
        title="Forme"
        description="Aggiungi forme al tuo foglio"
      />
      <ScrollArea>
        <div className="grid grid-cols-3 gap-4 p-4">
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
        </div>

        {/* ── Libreria icone (#63) ── */}
        <div className="px-4 pt-2 pb-1">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground">
            Icone
          </p>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Vettoriali: cambiale colore dal pannello a destra.
          </p>
        </div>
        <div className="grid grid-cols-6 gap-2 p-4 pt-2">
          {ICONS.map((Icon, i) => (
            <button
              key={i}
              onClick={() => addIcon(Icon)}
              className="aspect-square border rounded-md p-2.5 hover:border-primary/60 hover:bg-primary/5 transition text-[#453F5C]"
            >
              <Icon className="h-full w-full" />
            </button>
          ))}
        </div>

        {/* ── Grafici (#62): forme vere, separabili e colorabili ── */}
        <div className="px-4 pt-2 pb-4 space-y-2 border-t">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground pt-3">
            Grafici
          </p>
          <div className="grid grid-cols-3 gap-1">
            {([
              ["bar", "Barre"],
              ["pie", "Torta"],
              ["line", "Linee"],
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
            placeholder={"Etichetta: valore\nGen: 40"}
          />
          <button
            type="button"
            onClick={addChart}
            className="w-full rounded-md bg-primary text-white text-sm py-2 hover:brightness-105 transition"
          >
            Aggiungi grafico
          </button>
          <p className="text-[10.5px] text-muted-foreground">
            Una riga per voce (&quot;Gen: 40&quot;). Il grafico arriva come gruppo di
            forme: Ctrl+Shift+G per separarlo e modificare ogni pezzo.
          </p>
        </div>

        {/* ── Tabelle (#73) ── */}
        <div className="px-4 pt-2 pb-4 space-y-2 border-t">
          <p className="text-[10.5px] font-mono uppercase tracking-wider text-muted-foreground pt-3">
            Tabella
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
            <span className="text-xs text-muted-foreground">righe ×</span>
            <input
              type="number"
              min={1}
              max={8}
              value={tCols}
              onChange={(e) => setTCols(parseInt(e.target.value, 10) || 3)}
              className="w-16 text-sm border rounded-md p-1.5 text-center outline-none focus:border-primary/60"
            />
            <span className="text-xs text-muted-foreground">colonne</span>
          </div>
          <button
            type="button"
            onClick={() => editor?.addTable(tRows, tCols)}
            className="w-full rounded-md bg-primary text-white text-sm py-2 hover:brightness-105 transition"
          >
            Aggiungi tabella
          </button>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
