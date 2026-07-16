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

import { ActiveTool, Editor } from "@/features/editor/types";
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
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
