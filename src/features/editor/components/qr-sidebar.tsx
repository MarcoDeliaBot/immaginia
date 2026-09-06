"use client";

import { ChevronLeft } from "lucide-react";
import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Barcode, ImagePlus, Loader, QrCode, X } from "lucide-react";
import type { DotType } from "qr-code-styling";
import type { fabric } from "fabric";

import { ActiveTool, Editor } from "@/features/editor/types";
import { bloccaInDemo } from "@/features/editor/utils/demo-blocco";
import { annunciaDopoInserimento } from "@/features/editor/utils/editor-annuncio";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

// ⚠️ IL MOTORE ARTISTICO SI CARICA A RICHIESTA, e non è un vezzo.
// Con l'importazione statica il budget del peso dell'editor è andato in rosso
// di 1.862 B: ventinove sagome, il sanificatore SVG e il rasterizzatore
// finivano nel pacchetto di CHIUNQUE apra l'editor, anche di chi non tocca mai
// il codice a barre. La regola del progetto è che una funzione nuova si paga
// **estraendo**, non alzando il tetto — e qui l'estrazione è ovvia, perché
// questo codice serve solo dopo aver premuto «Artistico».
// Stessa strada già usata per `jsbarcode`, `qr-code-styling` e `jszip`.
const BarcodeArtistico = lazy(() =>
  import("@/features/editor/components/barcode-artistico").then((m) => ({
    default: m.BarcodeArtistico,
  })),
);
import {
  NOME_OGGETTO_BARCODE,
  SCHEMA_BARCODE,
  configPredefinita,
  type ConfigBarcode,
  type ModoBarcode,
} from "@/features/barcode/tipi";

import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enBarcode } from "@/lib/i18n/en-barcode";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CollapsibleSection } from "@/features/editor/components/collapsible-section";

registraDizionarioExtra(enBarcode);

interface QrSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const STYLES: { labelKey: TranslationKey; type: DotType; color: string }[] = [
  { labelKey: "qr.style.classic", type: "square", color: "#1A1533" },
  { labelKey: "qr.style.dots", type: "dots", color: "#7C3AED" },
  { labelKey: "qr.style.rounded", type: "extra-rounded", color: "#C026D3" },
  { labelKey: "qr.style.classy", type: "classy-rounded", color: "#1A1533" },
];

// Cornici grafiche attorno al QR (#78, parità LidoJS)
type QrFrame = "none" | "card" | "badge";

const FRAME_OPTIONS: { value: QrFrame; labelKey: TranslationKey }[] = [
  { value: "none", labelKey: "qr.frame.none" },
  { value: "card", labelKey: "qr.frame.card" },
  { value: "badge", labelKey: "qr.frame.badge" },
];

type CodeMode = "qr" | "barcode";
type BarcodeFormat = "CODE128" | "EAN13" | "EAN8" | "UPC" | "CODE39" | "ITF14";

const BARCODE_FORMATS: { value: BarcodeFormat; label: string }[] = [
  { value: "CODE128", label: "Code 128" },
  { value: "EAN13", label: "EAN-13" },
  { value: "EAN8", label: "EAN-8" },
  { value: "UPC", label: "UPC-A" },
  { value: "CODE39", label: "Code 39" },
  { value: "ITF14", label: "ITF-14" },
];

const BARCODE_EXAMPLES: Record<BarcodeFormat, string> = {
  CODE128: "IMMAGINIA-2026",
  EAN13: "5901234123457",
  EAN8: "96385074",
  UPC: "012345678905",
  CODE39: "IMMAGINIA",
  ITF14: "10012345000017",
};

// Mini-anteprime disegnate in CSS/SVG per i 3 layout
const QrFramePreview = ({ value }: { value: QrFrame }) => {
  if (value === "none") {
    return (
      <svg viewBox="0 0 60 74" className="h-14 mx-auto">
        <rect x="10" y="17" width="40" height="40" rx="3" fill="#1A1533" />
        <rect x="16" y="23" width="28" height="28" rx="2" fill="#fff" />
        <rect x="20" y="27" width="8" height="8" fill="#1A1533" />
        <rect x="32" y="27" width="8" height="8" fill="#1A1533" />
        <rect x="20" y="39" width="8" height="8" fill="#1A1533" />
        <rect x="34" y="41" width="6" height="6" fill="#1A1533" />
      </svg>
    );
  }
  if (value === "card") {
    return (
      <svg viewBox="0 0 60 74" className="h-14 mx-auto">
        <rect x="8" y="4" width="44" height="66" rx="6" fill="#0B0B0F" />
        <rect x="12" y="8" width="36" height="36" rx="3" fill="#fff" />
        <rect x="17" y="13" width="10" height="10" fill="#0B0B0F" />
        <rect x="33" y="13" width="10" height="10" fill="#0B0B0F" />
        <rect x="17" y="29" width="10" height="10" fill="#0B0B0F" />
        <text x="30" y="60" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="sans-serif">SCAN ME</text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 60 74" className="h-14 mx-auto">
      <rect x="8" y="4" width="44" height="66" rx="8" fill="#0B0B0F" />
      <rect x="14" y="10" width="32" height="32" rx="2" fill="none" stroke="#fff" strokeWidth="2" />
      <rect x="19" y="15" width="8" height="8" fill="#fff" />
      <rect x="33" y="15" width="8" height="8" fill="#fff" />
      <rect x="19" y="29" width="8" height="8" fill="#fff" />
      <path d="M 27 50 L 33 50 L 30 46 Z" fill="#fff" />
      <text x="30" y="62" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold" fontFamily="sans-serif">SCAN ME</text>
    </svg>
  );
};

export const QrSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: QrSidebarProps) => {
  const { t } = useI18n();
  const [mode, setMode] = useState<CodeMode>("qr");
  const [content, setContent] = useState("https://immaginia.com");
  const [style, setStyle] = useState(0);
  const [frame, setFrame] = useState<QrFrame>("none");
  const [label, setLabel] = useState("SCAN ME");
  const [loading, setLoading] = useState(false);
  const [logo, setLogo] = useState<string | null>(null);
  const [barcodeValue, setBarcodeValue] = useState(BARCODE_EXAMPLES.CODE128);
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat>("CODE128");
  const [barcodeColor, setBarcodeColor] = useState("#1a1533");
  const [barcodeText, setBarcodeText] = useState(true);
  const [barcodeError, setBarcodeError] = useState(false);
  // ── BARCODE ARTISTICO (2/8) ──
  // La configurazione vive in un oggetto solo: e' la stessa cosa che finisce
  // nei metadata dell'elemento, quindi non c'e' un secondo stato da tenere
  // allineato fra il pannello e il foglio.
  const [bcMode, setBcMode] = useState<ModoBarcode>("standard");
  const [bcConfig, setBcConfig] = useState<ConfigBarcode>(() => ({
    ...configPredefinita("CODE128", BARCODE_EXAMPLES.CODE128),
    mode: "artistic",
    styleId: "onda",
    category: "geometric",
  }));
  const [artSvg, setArtSvg] = useState<string | null>(null);
  const [artAvviso, setArtAvviso] = useState<TranslationKey | null>(null);
  const [artBloccante, setArtBloccante] = useState(false);
  const [artCompletato, setArtCompletato] = useState<string | null>(null);
  const [copiato, setCopiato] = useState(false);
  /** L'oggetto che stiamo modificando: se c'e', il pulsante dice «Aggiorna». */
  const [inModifica, setInModifica] = useState<fabric.Object | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const barcodePreviewRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (mode !== "barcode" || !barcodePreviewRef.current) return;
    let cancelled = false;
    const svg = barcodePreviewRef.current;
    svg.replaceChildren();
    void import("jsbarcode")
      .then(({ default: JsBarcode }) => {
        if (cancelled || !barcodePreviewRef.current) return;
        let valid = true;
        try {
          JsBarcode(svg, barcodeValue.trim(), {
            format: barcodeFormat,
            width: 2,
            height: 64,
            margin: 8,
            lineColor: barcodeColor,
            background: "#ffffff",
            displayValue: barcodeText,
            font: "Arial",
            fontSize: 14,
            textMargin: 4,
            valid: (isValid) => {
              valid = isValid;
            },
          });
        } catch {
          valid = false;
        }
        if (!cancelled) setBarcodeError(!valid || !svg.childNodes.length);
      })
      .catch(() => {
        if (!cancelled) setBarcodeError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, barcodeValue, barcodeFormat, barcodeColor, barcodeText]);

  // ── L'ANTEPRIMA ARTISTICA ──
  // Passa dalla STESSA funzione che usa l'inserimento (`generaBarcode`): non
  // esiste un secondo posto dove si disegni un barcode, quindi quello che si
  // vede e' quello che finisce nel foglio.
  useEffect(() => {
    if (mode !== "barcode" || bcMode !== "artistic") return;
    let annullato = false;
    const config: ConfigBarcode = {
      ...bcConfig,
      value: barcodeValue,
      format: barcodeFormat,
      displayValue: barcodeText,
    };
    const timer = setTimeout(() => {
      void import("@/features/barcode/genera")
        .then(({ generaBarcode }) => generaBarcode(config))
        .then(async (esito) => {
        if (annullato) return;
        const { contrastoInsufficiente } = await import("@/features/barcode/disegna");
        const contrastoBasso = contrastoInsufficiente(config.colors, config.backgroundColor);
        if (!esito.ok) {
          setArtSvg(null);
          setBarcodeError(true);
          setArtAvviso(null);
          return;
        }
        setBarcodeError(false);
        setArtSvg(esito.svg);
        setArtBloccante(esito.bloccante);
        setArtCompletato(esito.completato ? esito.normalizzato : null);
        setArtAvviso(
          esito.diagnosi === "vuota"
            ? "bc.warn.vuota"
            : esito.diagnosi === "piena"
              ? "bc.warn.piena"
              : esito.diagnosi === "troppo-sottile"
                ? "bc.warn.sottile"
                : esito.diagnosi === "frammentata"
                  ? "bc.warn.frammentata"
                  : contrastoBasso
                    ? "bc.warn.contrasto"
                    : null,
        );
      });
    }, 120); // respiro leggero: la sagoma si rasterizza a ogni cambio
    return () => {
      annullato = true;
      clearTimeout(timer);
    };
  }, [mode, bcMode, bcConfig, barcodeValue, barcodeFormat, barcodeText]);

  // ── MODIFICARE UN BARCODE GIA' INSERITO ──
  // Aprendo il pannello con un barcode selezionato, la configurazione salvata
  // torna nei controlli. Senza, l'elemento inserito sarebbe morto: si potrebbe
  // solo cancellarlo e rifarlo da capo.
  // ⚠️ LE DIPENDENZE SONO `[canvas, activeTool]`, NON `[editor]`.
  // L'oggetto `editor` viene ricostruito a ogni salvataggio (CLAUDE.md,
  // costato tre consegne col timbro clone): agganciarsi a lui rimonterebbe
  // l'effetto in continuazione, staccando e riattaccando i gestori mentre
  // qualcuno sta lavorando. Il `canvas` invece è lo stesso oggetto per tutta
  // la vita dell'editor.
  //
  // E si ascoltano gli eventi di SELEZIONE, non solo il cambio di strumento:
  // la prima versione caricava la configurazione soltanto riaprendo il
  // pannello, quindi selezionare un barcode con il pannello già aperto non
  // faceva niente. Trovato dalla prova in browser.
  const canvasEditor = editor?.canvas;
  useEffect(() => {
    if (activeTool !== "qr" || !canvasEditor) {
      setInModifica(null);
      return;
    }
    const leggi = () => {
      const attivo = canvasEditor.getActiveObject();
      const salvata = (attivo as unknown as { barcodeConfig?: ConfigBarcode })?.barcodeConfig;
      if (!attivo || !salvata) {
        setInModifica(null);
        return;
      }
      setInModifica(attivo);
      setMode("barcode");
      setBarcodeValue(salvata.value ?? "");
      setBarcodeFormat(salvata.format ?? "CODE128");
      setBarcodeText(salvata.displayValue ?? true);
      // ⚠️ RETROCOMPATIBILITA': un barcode salvato prima del 2/8 non ha `mode`.
      // Si legge come «standard», non si rifiuta e non si migra niente.
      setBcMode(salvata.mode === "artistic" ? "artistic" : "standard");
      if (salvata.mode === "artistic") {
        setBcConfig({ ...configPredefinita(salvata.format, salvata.value), ...salvata });
      }
    };
    leggi();
    canvasEditor.on("selection:created", leggi);
    canvasEditor.on("selection:updated", leggi);
    canvasEditor.on("selection:cleared", leggi);
    return () => {
      canvasEditor.off("selection:created", leggi);
      canvasEditor.off("selection:updated", leggi);
      canvasEditor.off("selection:cleared", leggi);
    };
  }, [activeTool, canvasEditor]);

  const onPickLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // permette di ricaricare lo stesso file una seconda volta
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setLogo(reader.result as string);
    reader.readAsDataURL(file);
  };

  const onGenerate = async () => {
    setLoading(true);
    try {
      // import dinamico: qr-code-styling usa il DOM (solo lato client)
      const QRCodeStyling = (await import("qr-code-styling")).default;
      const s = STYLES[style];
      // Nel badge scuro il QR va in "negativo" (moduli chiari su fondo nero)
      const dark = frame === "badge";
      const qr = new QRCodeStyling({
        width: 600,
        height: 600,
        margin: 24,
        data: content.trim() || "https://immaginia.com",
        dotsOptions: { color: dark ? "#ffffff" : s.color, type: s.type },
        cornersSquareOptions: { color: dark ? "#ffffff" : s.color },
        backgroundOptions: { color: dark ? "#0B0B0F" : "#ffffff" },
        // Con un logo sopra serve la correzione d'errore più alta ("H", ~30%
        // dei moduli recuperabili): senza, coprire il centro col logo può
        // rendere il codice illeggibile agli scanner.
        ...(logo && {
          image: logo,
          qrOptions: { errorCorrectionLevel: "H" as const },
          imageOptions: { hideBackgroundDots: true, imageSize: 0.35, margin: 6 },
        }),
      });
      const blob = await qr.getRawData("png");
      if (blob) {
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = reader.result as string;
          if (frame === "none") {
            // Voce 180: nemmeno il QR entra in silenzio. Il corridoio mostra
            // il toast SOLO se l'inserimento non riesce.
            if (editor) {
              void annunciaDopoInserimento({
                inserisci: () => editor.addImage(dataUrl),
                riuscito: () => {},
                fallito: async (errore) => {
                  console.error("[qr]", errore);
                  const { toast } = await import("sonner");
                  toast.error(t("toast.errorRetry"));
                },
              });
            }
          } else {
            editor?.addQrComposition({
              qrDataUrl: dataUrl,
              style: frame,
              label: label.trim() || "SCAN ME",
            });
          }
        };
        reader.readAsDataURL(blob as Blob);
      }
    } finally {
      setLoading(false);
    }
  };

  const chooseBarcodeFormat = (format: BarcodeFormat) => {
    setBarcodeFormat(format);
    setBarcodeValue(BARCODE_EXAMPLES[format]);
    setBarcodeError(false);
  };

  /**
   * Inserisce (o aggiorna) il barcode artistico sul foglio.
   *
   * ⚠️ Aggiornare NON crea un duplicato e non sposta niente: si legge la
   * posizione dell'elemento vecchio, si toglie quello e si mette il nuovo dove
   * stava. Passa dalla cronologia come una modifica sola.
   */
  const onArtistico = async () => {
    const config: ConfigBarcode = {
      ...bcConfig,
      schemaVersion: SCHEMA_BARCODE,
      value: barcodeValue,
      format: barcodeFormat,
      displayValue: barcodeText,
      mode: "artistic",
    };
    const { generaBarcode } = await import("@/features/barcode/genera");
    const esito = await generaBarcode(config);
    if (!esito.ok || esito.bloccante) {
      setBarcodeError(!esito.ok);
      return;
    }
    const canvas = editor?.canvas;
    const vecchio = inModifica;
    const posa = vecchio
      ? { left: vecchio.left, top: vecchio.top, angle: vecchio.angle, scaleX: vecchio.scaleX }
      : null;
    editor?.addSvg(esito.svg, {
      width: 360,
      label: `Barcode ${barcodeFormat}`,
      meta: {
        name: NOME_OGGETTO_BARCODE,
        barcodeConfig: { ...config, normalizedValue: esito.normalizzato },
      },
    });
    if (vecchio && canvas && posa) {
      // `addSvg` e' asincrona (il parser di Fabric richiama piu' tardi): il
      // nuovo oggetto e' l'ultimo aggiunto, e si aspetta un fotogramma.
      setTimeout(() => {
        const oggetti = canvas.getObjects();
        const nuovo = oggetti[oggetti.length - 1];
        if (!nuovo) return;
        if (posa.scaleX) nuovo.scaleToWidth((vecchio.width ?? 360) * posa.scaleX);
        nuovo.set({ left: posa.left, top: posa.top, angle: posa.angle });
        nuovo.setCoords();
        canvas.remove(vecchio);
        canvas.setActiveObject(nuovo);
        canvas.requestRenderAll();
      }, 80);
    }
  };

  const onCopiaSvg = async () => {
    if (!artSvg) return;
    // ⚠️ COPIARE E' PORTARE FUORI (voce 105). Questa era la via piu'
    // silenziosa di tutte: non produce un file, non tocca il disco, non
    // compare in nessun elenco di download — mette il sorgente SVG
    // completo negli appunti, da cui si incolla dove si vuole. Un
    // inventario fatto sui `download` non l'avrebbe mai trovata.
    if (bloccaInDemo("esporta")) return;
    try {
      await navigator.clipboard.writeText(artSvg);
      setCopiato(true);
      setTimeout(() => setCopiato(false), 2200);
    } catch {
      setCopiato(false);
    }
  };

  const onScaricaSvg = () => {
    if (!artSvg) return;
    if (bloccaInDemo("esporta")) return;
    const blob = new Blob([artSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `immaginia-barcode-${barcodeFormat.toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onGenerateBarcode = async () => {
    const value = barcodeValue.trim();
    if (!value) {
      setBarcodeError(true);
      return;
    }
    setLoading(true);
    setBarcodeError(false);
    try {
      // SVG vettoriale: resta nitido in stampa e, una volta importato in
      // Fabric, ogni barra e il testo sono oggetti vettoriali ricolorabili.
      const barcodeLibrary = await import("jsbarcode");
      const JsBarcode = barcodeLibrary.default;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      let valid = true;
      JsBarcode(svg, value, {
        format: barcodeFormat,
        width: 3,
        height: 120,
        margin: 14,
        lineColor: barcodeColor,
        background: "#ffffff",
        displayValue: barcodeText,
        font: "Arial",
        fontSize: 24,
        textMargin: 8,
        valid: (isValid) => {
          valid = isValid;
        },
      });
      if (!valid || !svg.childNodes.length) {
        setBarcodeError(true);
        return;
      }
      const markup = new XMLSerializer().serializeToString(svg);
      editor?.addSvg(markup, {
        width: 360,
        label: `Barcode ${barcodeFormat}`,
      });
    } catch {
      setBarcodeError(true);
    } finally {
      setLoading(false);
    }
  };

  const onClose = () => onChangeActiveTool("select");

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "qr" ? "visible" : "hidden",
      )}
    >
      {/* Torna a Elementi: la card QR apre questo pannello, ma una porta senza indietro
          sembrava una pagina diversa (segnalato da Marco il 6/9). Stesso
          gesto della vista interne di Elementi. */}
      <div className="px-3 pt-3">
        <button
          type="button"
          data-testid="qr-back-elements"
          onClick={() => onChangeActiveTool("shapes")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          aria-label={t("elements.back")}
        >
          <ChevronLeft className="size-4" />
          {t("elements.back")}
        </button>
      </div>

      <ToolSidebarHeader
        title={mode === "qr" ? t("qr.title") : t("barcode.title")}
        description={mode === "qr" ? t("qr.desc") : t("barcode.desc")}
      />
      <ScrollArea>
        <div className="p-4 space-y-5">
          <div
            role="tablist"
            aria-label={t("barcode.mode")}
            className="grid grid-cols-2 rounded-xl bg-muted p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "qr"}
              data-testid="code-mode-qr"
              onClick={() => setMode("qr")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition",
                mode === "qr" ? "bg-card text-marchio-testo shadow-sm" : "text-muted-foreground",
              )}
            >
              <QrCode className="size-4" />
              {t("qr.title")}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "barcode"}
              data-testid="code-mode-barcode"
              onClick={() => setMode("barcode")}
              className={cn(
                "flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition",
                mode === "barcode"
                  ? "bg-card text-marchio-testo shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              <Barcode className="size-4" />
              {t("barcode.title")}
            </button>
          </div>

          {mode === "qr" ? (
            <div key="qr" className="space-y-5">
          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">
              {t("qr.content")}
            </label>
            <Input
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="https://…"
            />
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">{t("qr.style")}</label>
            <div className="grid grid-cols-2 gap-2">
              {STYLES.map((s, i) => (
                <button
                  key={s.labelKey}
                  onClick={() => setStyle(i)}
                  className={cn(
                    "text-sm rounded-lg border px-3 py-2 transition text-left",
                    style === i
                      ? "border-primary bg-primary/5 text-marchio-testo font-medium"
                      : "hover:border-primary/40",
                  )}
                >
                  <span
                    className="inline-block size-2.5 rounded-sm mr-2 align-middle"
                    style={{ background: s.color }}
                  />
                  {t(s.labelKey)}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">{t("qr.frame")}</label>
            <div className="grid grid-cols-3 gap-2">
              {FRAME_OPTIONS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setFrame(f.value)}
                  data-testid={`qr-frame-${f.value}`}
                  className={cn(
                    "rounded-lg border px-1 py-2 transition",
                    frame === f.value
                      ? "border-primary bg-primary/5"
                      : "hover:border-primary/40",
                  )}
                >
                  <QrFramePreview value={f.value} />
                  <span className="block text-min mt-1 text-center text-muted-foreground">
                    {t(f.labelKey)}
                  </span>
                </button>
              ))}
            </div>
            {frame !== "none" && (
              <Input
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="SCAN ME"
                maxLength={16}
                aria-label={t("qr.frame.label")}
              />
            )}
          </div>

          <div className="space-y-2">
            <label className="text-xs text-muted-foreground">
              {t("qr.logo")}
            </label>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onPickLogo}
            />
            {logo ? (
              <div className="flex items-center gap-3 rounded-lg border p-2">
{/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logo}
                  alt="Logo"
                  className="size-10 rounded object-contain bg-muted"
                />
                <span className="text-xs text-muted-foreground flex-1">
                  {t("qr.logo.hint")}
                </span>
                <button
                  type="button"
                  onClick={() => setLogo(null)}
                  aria-label={t("qr.logo.remove")}
                  className="size-7 grid place-items-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground hover:border-primary/40 hover:text-marchio-testo transition"
              >
                <ImagePlus className="size-4" />
                {t("qr.logo.upload")}
              </button>
            )}
          </div>

          <Button
            onClick={onGenerate}
            disabled={loading}
            className="w-full grad-magia text-primary-foreground hover:brightness-105"
          >
            {loading ? (
              <Loader className="size-4 animate-spin" />
            ) : (
              t("qr.add")
            )}
          </Button>
            </div>
          ) : (
            <div key="barcode" className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="barcode-content"
                  className="text-[13px] font-medium text-foreground"
                >
                  {t("barcode.content")}
                </label>
                <Input
                  id="barcode-content"
                  data-testid="barcode-content"
                  value={barcodeValue}
                  maxLength={80}
                  aria-invalid={barcodeError}
                  onChange={(event) => setBarcodeValue(event.target.value)}
                />
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  {t("barcode.hint")}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[13px] font-medium text-foreground">
                  {t("barcode.format")}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {BARCODE_FORMATS.map((format) => (
                    <button
                      key={format.value}
                      type="button"
                      data-testid={`barcode-format-${format.value}`}
                      onClick={() => chooseBarcodeFormat(format.value)}
                      className={cn(
                        "rounded-lg border px-3 py-2.5 text-left text-[13px] font-medium transition",
                        barcodeFormat === format.value
                          ? "border-primary bg-primary/5 text-marchio-testo"
                          : "hover:border-primary/40",
                      )}
                    >
                      {format.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* ── ⚠️ L'ANTEPRIMA STA QUI, subito sotto il formato (3/8).
                  Chiesto da Marco, e il motivo si vede appena si prova: era in
                  fondo al pannello artistico, quindi per guardare l'effetto di
                  un cursore bisognava scorrere OLTRE tutti gli altri cursori.
                  Si cambiava un valore e non si vedeva niente — che è il modo
                  esatto in cui un controllo sembra rotto. Adesso è la prima
                  cosa sotto le due scelte obbligatorie, e tutto quello che sta
                  sotto la modifica sotto i tuoi occhi. */}
              <div className="space-y-2">
                <div className="text-[13px] font-medium text-foreground">
                  {t("barcode.preview")}
                </div>
                <div
                  className={cn(
                    "overflow-hidden rounded-xl border p-3 grid place-items-center",
                    // ⚠️ In artistico il disegno è ALTO: con l'altezza di prima
                    // (112px) un gatto veniva rimpicciolito fino a sembrare una
                    // striscia, e sembrava un difetto del disegno invece che
                    // della finestrella che lo conteneva.
                    bcMode === "artistic" ? "min-h-64" : "min-h-28",
                    // Lo scacchiere dietro il trasparente: senza, un barcode
                    // scuro su fondo trasparente sembra su fondo bianco, e la
                    // differenza si scopre dopo averlo messo su una foto.
                    bcMode === "artistic" && !bcConfig.backgroundColor
                      ? "bg-[repeating-conic-gradient(#e5e7eb_0_25%,#fff_0_50%)] bg-[length:16px_16px]"
                      // ⚠️ `carta-codice` e NON una superficie del tema: e' la
                      // carta su cui il codice viene letto. `JsBarcode` disegna
                      // gia' sul bianco pieno (`background`, riga 183) e il
                      // riquadro attorno deve
                      // CONTINUARE quel bianco: se seguisse il tema, di notte
                      // l'anteprima sarebbe un rettangolo bianco incollato su un
                      // fondo scuro e non direbbe piu' come viene il codice sulla
                      // carta. E' lo stesso motivo per cui lo scacchiere qui
                      // sopra esiste — distinguere «trasparente» da «bianco».
                      : "bg-carta-codice",
                  )}
                >
                  {bcMode === "artistic" ? (
                    artSvg ? (
                      <div
                        data-testid="barcode-preview-art"
                        className="[&>svg]:max-h-60 [&>svg]:max-w-full"
                        role="img"
                        aria-label={t("barcode.preview")}
                        // ⚠️ Il markup NON viene da fuori: lo compone
                        // `disegna.ts`, che emette solo `<rect>`, `<text>` e
                        // `<g>` con valori gia' passati da `esc`. Nessun input
                        // dell'utente finisce qui non sfuggito, e un logo
                        // caricato e' gia' passato dalla sanificazione.
                        dangerouslySetInnerHTML={{ __html: artSvg }}
                      />
                    ) : (
                      <span className="text-[13px] text-muted-foreground">{t("barcode.preview")}</span>
                    )
                  ) : (
                    <svg
                      ref={barcodePreviewRef}
                      data-testid="barcode-preview"
                      className="max-h-28 max-w-full"
                      aria-label={t("barcode.preview")}
                    />
                  )}
                </div>
                {bcMode === "artistic" && artCompletato && (
                  <p data-testid="barcode-completato" className="text-[13px] leading-5 text-muted-foreground">
                    {t("bc.completed", { valore: artCompletato })}
                  </p>
                )}
                {bcMode === "artistic" && artAvviso && (
                  <p data-testid="barcode-avviso" className="text-[13px] leading-5 text-amber-700">
                    {t(artAvviso)}
                  </p>
                )}
                {barcodeError && (
                  <p role="alert" className="text-[13px] text-destructive">
                    {t("barcode.invalid")}
                  </p>
                )}
              </div>

              {/* ── Standard / Artistico ──
                  Stesso stile del selettore QR/Codice a barre in cima: e' la
                  stessa domanda («quale delle due?»), e due aspetti diversi per
                  la stessa domanda si imparano due volte. */}
              <div className="grid grid-cols-2 gap-2" data-testid="barcode-mode">
                {([
                  ["standard", "bc.mode.standard"],
                  ["artistic", "bc.mode.artistic"],
                ] as const).map(([valore, chiave]) => (
                  <button
                    key={valore}
                    type="button"
                    role="tab"
                    aria-selected={bcMode === valore}
                    data-testid={`barcode-mode-${valore}`}
                    onClick={() => setBcMode(valore)}
                    className={cn(
                      "min-h-11 rounded-lg border px-3 text-[14px] font-medium transition",
                      bcMode === valore
                        ? "border-primary bg-primary text-primary-foreground"
                        : "hover:border-primary/40",
                    )}
                  >
                    {t(chiave)}
                  </button>
                ))}
              </div>

              {bcMode === "artistic" && (
                <Suspense
                  fallback={
                    <div className="grid min-h-24 place-items-center">
                      <Loader className="size-4 animate-spin text-muted-foreground" aria-hidden />
                    </div>
                  }
                >
                  <BarcodeArtistico
                    config={bcConfig}
                    onChange={(patch) => setBcConfig((c) => ({ ...c, ...patch }))}
                  />
                </Suspense>
              )}

              <CollapsibleSection
                id="bc-aspetto"
                testid="bc-sez-aspetto"
                title={t("barcode.color")}
                defaultOpen={false}
                sommario={barcodeText ? t("barcode.showText") : undefined}
              >
                <div className="grid grid-cols-[1fr_auto] items-center gap-3 rounded-xl border p-3">
                  {/* ⚠️ In modalita' artistica il colore lo decide la PALETTE.
                      Lasciare qui un secondo comando per la stessa cosa —
                      inerte, per giunta — e' il modo in cui un pannello insegna
                      che i suoi controlli non contano. Ma «Mostra il valore»
                      resta: quello agisce in tutte e due le modalita'. */}
                  {bcMode === "standard" && (
                    <>
                      <label htmlFor="barcode-color" className="text-[13px] font-medium">
                        {t("barcode.color")}
                      </label>
                      <input
                        id="barcode-color"
                        data-testid="barcode-color"
                        type="color"
                        value={barcodeColor}
                        onChange={(event) => setBarcodeColor(event.target.value)}
                        className="h-9 w-12 cursor-pointer rounded border bg-card p-1"
                      />
                    </>
                  )}
                  <label htmlFor="barcode-text" className="text-[13px] font-medium">
                    {t("barcode.showText")}
                  </label>
                  <input
                    id="barcode-text"
                    data-testid="barcode-show-text"
                    type="checkbox"
                    checked={barcodeText}
                    onChange={(event) => setBarcodeText(event.target.checked)}
                    className="size-4 accent-primary"
                  />
                </div>
              </CollapsibleSection>

              {bcMode === "artistic" && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="barcode-copia-svg"
                    onClick={onCopiaSvg}
                    disabled={!artSvg}
                    className="min-h-10 rounded-lg border px-2 text-[13px] font-medium text-foreground transition hover:border-primary/50 disabled:opacity-50"
                  >
                    {copiato ? t("bc.copied") : t("bc.copySvg")}
                  </button>
                  <button
                    type="button"
                    data-testid="barcode-scarica-svg"
                    onClick={onScaricaSvg}
                    disabled={!artSvg}
                    className="min-h-10 rounded-lg border px-2 text-[13px] font-medium text-foreground transition hover:border-primary/50 disabled:opacity-50"
                  >
                    {t("bc.downloadSvg")}
                  </button>
                </div>
              )}

              <Button
                data-testid="barcode-add"
                onClick={bcMode === "artistic" ? onArtistico : onGenerateBarcode}
                disabled={loading || barcodeError || (bcMode === "artistic" && artBloccante)}
                className="w-full grad-magia text-primary-foreground hover:brightness-105"
              >
                {loading ? (
                  <Loader className="size-4 animate-spin" />
                ) : inModifica ? (
                  t("bc.update")
                ) : (
                  t("barcode.add")
                )}
              </Button>
            </div>
          )}
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
