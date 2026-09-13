"use client";

import { useEffect, useMemo, useRef, useState } from "react";
// voce 32: le chiavi delle impostazioni stanno in un scaffold loro
import { enSettings } from "@/lib/i18n/en-settings";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enSettings);
import {
  Check,
  ChevronDown,
  LayoutGrid,
  LayoutTemplate,
  List,
  Lock,
  LockOpen,
  Magnet,
  PanelBottom,
  Ruler,
  StickyNote,
  SpellCheck,
  Trash2,
} from "lucide-react";

import { ActiveTool, Editor, GridMode } from "@/features/editor/types";
import type { Lang } from "@/lib/i18n";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { ColorPicker } from "@/features/editor/components/color-picker";
import { WatermarkPanel } from "@/features/editor/components/watermark-panel";
import { useRailPrefs } from "@/features/editor/hooks/use-rail-prefs";
import {
  useEditorPanels,
  type EditorPanelKey,
} from "@/features/editor/hooks/use-editor-panels";
import { useElementiVista } from "@/features/editor/hooks/use-elementi-vista";
import { EDITOR_CONFIGURABLE_RAIL_PLUGINS } from "@/features/editor/plugins/editor-plugin-manifest";

import { CollapsibleSection } from "@/features/editor/components/collapsible-section";
import { isSpellEnabled, setSpellEnabled } from "@/lib/spell-engine";
import { SelettoreTema } from "@/components/tema/selettore-tema";
import { useTema } from "@/components/tema/fornitore-tema";
import { enDash } from "@/lib/i18n/en-dash";

// Le chiavi del tema vivono nel pezzo della Dashboard (voce 32): ora che le
// mostra anche il pannello Impostazioni, le registra — come fa l'header della
// Dashboard stessa.
registraDizionarioExtra(enDash);
import { cn } from "@/lib/utils";
import { useI18n, LANGUAGES } from "@/lib/i18n";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";

interface SettingsSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
};

const Toggle = ({
  on,
  onClick,
  children,
  icon: Icon,
  testId,
}: {
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
  icon: React.ElementType;
  testId?: string;
}) => (
  <Button
    type="button"
    variant="outline"
    onClick={onClick}
    data-testid={testId}
    className={cn(
      // whitespace-normal + h-auto: le etichette lunghe vanno a capo invece
      // di dettare la larghezza minima del pulsante (il whitespace-nowrap
      // di default del Button gonfiava il contenuto della sidebar oltre i
      // 360px — bug "box fuori misura" segnalato da Marco, 17/7)
      "w-full justify-start gap-2 font-normal whitespace-normal h-auto min-h-10 py-2 text-left",
      on && "border-primary/60 bg-primary/5 text-marchio-testo",
    )}
  >
    <Icon className="size-4 shrink-0" />
    <span className="flex-1 text-left min-w-0">{children}</span>
    {on && <Check className="size-4 shrink-0" />}
  </Button>
);

// VOCE 226: le icone dei tre pannelli nascosti (risolte qui, fuori dal JSX,
// per non importare lucide nel corpo del map).
const ICONE_PANNELLI: Record<string, React.ElementType> = {
  "layout-template": LayoutTemplate,
  "sticky-note": StickyNote,
  "panel-bottom": PanelBottom,
};

// Icone ed etichette dei toggle "Barra laterale" — stesso ordine della barra.
// Le etichette riusano le chiavi rail.* già tradotte in tutte le 22 lingue.
export const SettingsSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: SettingsSidebarProps) => {
  const { t, lang, setLang } = useI18n();
  // Barra laterale personalizzabile (Marco 18/7)
  const { prefs: railPrefs, setPref: setRailPref } = useRailPrefs();
  // VOCE 226: i pannelli che si nascondono — la via di rientro è qui
  const { panels: panelPrefs, setPanel: setPanelPref } = useEditorPanels();
  // 375: la vista del pannello Elementi — lista semplice (default) o Canva.
  const { vista: vistaElementi, imposta: impostaVistaElementi } = useElementiVista();
  const workspace = editor?.getWorkspace();

  const initialWidth = useMemo(() => `${workspace?.width ?? 0}`, [workspace]);
  const initialHeight = useMemo(() => `${workspace?.height ?? 0}`, [workspace]);
  const initialBackground = useMemo(() => workspace?.fill ?? "#ffffff", [workspace]);

  const [width, setWidth] = useState(initialWidth);
  const [height, setHeight] = useState(initialHeight);
  // correttore ortografico on/off (Marco 22/7)
  const [spellOn, setSpellOn] = useState(() => isSpellEnabled());
  const toggleSpell = () => {
    const next = !spellOn;
    setSpellEnabled(editor?.canvas, next);
    setSpellOn(next);
  };
  const [background, setBackground] = useState(initialBackground);
  const [magic, setMagic] = useState(true); // #47: adatta anche gli elementi

  // stato griglia/guide letto dal motore, ri-sincronizzato sull'evento
  const [, setTick] = useState(0);

  useEffect(() => {
    setWidth(initialWidth);
    setHeight(initialHeight);
    setBackground(initialBackground);
  },
  [
    initialWidth,
    initialHeight,
    initialBackground
  ]);

  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const bump = () => setTick((n) => n + 1);
    (canvas as any).on("gridguides:changed", bump);
    return () => {
      (canvas as any).off("gridguides:changed", bump);
    };
  }, [editor]);

  const grid = editor?.getGrid() ?? { mode: "off" as GridMode, size: 50, snap: true, unita: "px" as const, bleedMm: 0 };
  const smart = editor?.getSmartGuides() ?? true;
  const rulers = editor?.getRulersVisible() ?? true;
  const locked = editor?.getGuidesLocked() ?? false;

  // etichette modalità griglia: solo "squares" è testo da tradurre, le altre sono tecniche
  const GRID_MODES: { value: GridMode; label: string }[] = [
    { value: "off", label: "Off" },
    { value: "3x3", label: "3×3" },
    { value: "cols6", label: "6 col" },
    { value: "cols12", label: "12 col" },
    { value: "squares", label: t("settings.grid.squares") },
  ];

  const changeWidth = (value: string) => setWidth(value);
  const changeHeight = (value: string) => setHeight(value);
  const changeBackground = (value: string) => {
    setBackground(value);
    editor?.changeBackground(value);
  };

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const value = {
      width: parseInt(width, 10),
      height: parseInt(height, 10),
    };
    // Ridimensiona magico (#47): scala e riposiziona anche gli elementi
    if (magic) editor?.changeSizeMagic(value);
    else editor?.changeSize(value);
  }

  // VOCE 132, tranche 1 (incarico 209): l'editor entra nel tema unico.
  // Stesso provider, stessa memoria (cookie + localStorage + account), lo
  // STESSO componente della Dashboard — a parole, perché qui c'è posto per
  // loro; la variante a icone resta alla barra.
  const { scelta, imposta } = useTema();

  const onClose = () => {
    onChangeActiveTool("select");
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "settings" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("settings.title")}
        description={t("settings.desc")}
      />
      <ScrollArea>
        <CollapsibleSection id="sheet" title={t("settings.sheet")} className="p-4">
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label>
                {t("settings.height")}
              </Label>
              <Input
                placeholder={t("settings.height")}
                value={height}
                type="number"
                onChange={(e) => changeHeight(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>
                {t("settings.width")}
              </Label>
              <Input
                placeholder={t("settings.width")}
                value={width}
                type="number"
                onChange={(e) => changeWidth(e.target.value)}
              />
            </div>
            <Toggle on={magic} onClick={() => setMagic(!magic)} icon={Magnet}>
              {t("settings.magicResize")}: {t("settings.magicResize.desc")}
            </Toggle>
            <Button type="submit" className="w-full">
              {magic ? t("settings.magicResize") : t("settings.resize")}
            </Button>
          </form>
        </CollapsibleSection>

        <Separator />

        {/* ── Barra laterale personalizzabile (Marco 18/7 + 19/7): TUTTE
            le voci si accendono/spengono da qui. Solo Impostazioni è
            fissa — è la via di rientro se nascondi tutto il resto ── */}
        <CollapsibleSection
          id="rail"
          title={t("settings.rail")}
          testid="settings-rail"
          className="p-4"
        >
          <p className="text-min text-muted-foreground leading-snug">
            {t("settings.rail.desc")}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {EDITOR_CONFIGURABLE_RAIL_PLUGINS.map(({ rail }) => (
              <Toggle
                key={rail.key}
                on={railPrefs[rail.key]}
                onClick={() => setRailPref(rail.key, !railPrefs[rail.key])}
                icon={rail.icon}
                testId={`rail-toggle-${rail.key}`}
              >
                {t(rail.labelKey)}
              </Toggle>
            ))}
          </div>
        </CollapsibleSection>

        <Separator />

        {/* ── Giorno/Notte (voce 132, tranche 1 — incarico 209): l'editor
            entra nel tema unico. Lo STESSO componente della Dashboard, a
            parole (qui c'è posto per loro; la variante a icone resta alla
            barra). ── */}
        <CollapsibleSection
          id="aspetto"
          title={t("tema.aspetto")}
          testid="editor-tema"
          className="p-4"
        >
          <SelettoreTema
            valore={scelta}
            onCambia={imposta}
            etichette={{
              gruppo: t("tema.aspetto"),
              giorno: t("tema.chiaro"),
              notte: t("tema.scuro"),
              sistema: t("tema.automatico"),
            }}
          />
        </CollapsibleSection>

        <Separator />

        {/* ── VOCE 226 (Marco 25/8): i pannelli che si nascondono. UN posto
            solo per nascondere e RIAPRIRE — è la via di rientro: chi nasconde
            qui dentro non resta mai chiuso fuori, perché questa scheda non
            si nasconde mai. Tasti rapidi: Alt+P pagine, Alt+N note, Alt+B
            barra. La scelta è ricordata fra una sessione e l'altra. ── */}
        <CollapsibleSection
          id="pannelli"
          title={t("settings.pannelli")}
          testid="settings-pannelli"
          className="p-4"
        >
          <p className="text-min text-muted-foreground leading-snug">
            {t("settings.pannelli.desc")}
          </p>
          <div className="grid grid-cols-1 gap-2">
            {(
              [
                ["pagine", "layout-template"],
                ["dock", "sticky-note"],
                ["barra", "panel-bottom"],
              ] as [EditorPanelKey, string][]
            ).map(([chiave, icona]) => (
              <Toggle
                key={chiave}
                on={panelPrefs[chiave]}
                onClick={() => setPanelPref(chiave, !panelPrefs[chiave])}
                icon={ICONE_PANNELLI[icona]}
                testId={`panel-toggle-${chiave}`}
              >
                {t(`settings.pannello.${chiave}`)}
              </Toggle>
            ))}
          </div>
        </CollapsibleSection>

        <Separator />

        {/* ── ELEMENTI (lettera 375, decisione di Marco 13/9): la vista del
            pannello Elementi si sceglie qui. «Lista semplice» è il DEFAULT
            per tutti; la vista Canva (usati di recente, consigliati,
            categorie a card) resta per chi la vuole. Il cambio è immediato:
            l'evento della preferenza raggiunge il pannello senza ricaricare.
            ⚠️ La scelta NON è un terzo stato: le due voci sono l'intera
            scelta, una delle due è sempre accesa. ── */}
        <CollapsibleSection
          id="elementi"
          title={t("settings.elementi")}
          testid="settings-elementi"
          className="p-4"
        >
          <p className="text-min text-muted-foreground leading-snug">
            {t("settings.elementi.desc")}
          </p>
          <div className="grid grid-cols-1 gap-2">
            <Toggle
              on={vistaElementi === "lista"}
              onClick={() => impostaVistaElementi("lista")}
              icon={List}
              testId="settings-elementi-lista"
            >
              {t("settings.elementi.lista")}
            </Toggle>
            <Toggle
              on={vistaElementi === "canva"}
              onClick={() => impostaVistaElementi("canva")}
              icon={LayoutGrid}
              testId="settings-elementi-canva"
            >
              {t("settings.elementi.canva")}
            </Toggle>
          </div>
        </CollapsibleSection>

        <Separator />

        {/* ── Griglia / retina (#55) ── */}
        <CollapsibleSection id="grid" title={t("footer.grid")} className="p-4">
          <div className="grid grid-cols-5 gap-1">
            {GRID_MODES.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => editor?.setGrid({ mode: m.value })}
                className={cn(
                  "text-[13px] rounded-md border px-1 py-1.5 transition",
                  grid.mode === m.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "hover:border-primary/50",
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
          {grid.mode === "squares" && (
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground shrink-0">
                {t("settings.grid.squareSize")}
              </Label>
              <Input
                type="number"
                min={8}
                value={grid.size}
                onChange={(e) =>
                  editor?.setGrid({ size: parseInt(e.target.value, 10) || 50 })
                }
                className="h-8"
              />
              <span className="text-xs text-muted-foreground">px</span>
            </div>
          )}
          <Toggle
            on={grid.snap}
            onClick={() => editor?.setGrid({ snap: !grid.snap })}
            icon={Magnet}
          >
            {t("settings.grid.snap")}
          </Toggle>
        </CollapsibleSection>

        <Separator />

        {/* ── Correttore ortografico (Marco 22/7): abilita/disabilita ── */}
        <CollapsibleSection
          id="spellcheck"
          title={t("settings.spellcheck.title")}
          className="p-4"
        >
          <Toggle
            on={spellOn}
            onClick={toggleSpell}
            icon={SpellCheck}
            testId="settings-spellcheck"
          >
            {spellOn ? t("settings.spellcheck.on") : t("settings.spellcheck.off")}
          </Toggle>
          <p className="text-xs text-muted-foreground">
            {t("settings.spellcheck.desc")}
          </p>
        </CollapsibleSection>

        <Separator />

        {/* ── Guide (#55) ── */}
        <CollapsibleSection id="guides" title={t("footer.guides")} className="p-4">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => editor?.addGuide("v")}
            >
              {t("settings.guides.addV")}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => editor?.addGuide("h")}
            >
              {t("settings.guides.addH")}
            </Button>
          </div>
          <Toggle
            on={locked}
            onClick={() => editor?.setGuidesLocked(!locked)}
            icon={locked ? Lock : LockOpen}
          >
            {t("settings.guides.lock")}
          </Toggle>
          <Button
            type="button"
            variant="outline"
            onClick={() => editor?.clearGuides()}
            className="w-full justify-start gap-2 font-normal text-destructive hover:text-destructive"
          >
            <Trash2 className="size-4" />
            {t("settings.guides.clear")}
          </Button>
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            {t("settings.guides.hint")}
          </p>
        </CollapsibleSection>

        <Separator />

        {/* ── Stampa (voce 267): unità del foglio e area di taglio ── */}
        <CollapsibleSection id="stampa" title={t("settings.stampa.title")} className="p-4">
          <p className="text-[13px] font-medium text-foreground">{t("settings.stampa.unita")}</p>
          <div className="mt-1 grid grid-cols-3 gap-1" data-testid="settings-stampa-unita">
            {(["px", "mm", "in"] as const).map((u) => (
              <button
                key={u}
                type="button"
                data-testid={`settings-unita-${u}`}
                aria-pressed={grid.unita === u}
                onClick={() => editor?.setGrid({ unita: u })}
                className={
                  "rounded-md border px-2 py-1.5 text-[13px] font-medium transition " +
                  (grid.unita === u
                    ? "border-primary bg-primary/10 text-foreground"
                    : "border-border text-muted-foreground hover:bg-muted")
                }
              >
                {t(`settings.unita.${u}`)}
              </button>
            ))}
          </div>
          <p className="mt-3 text-[13px] font-medium text-foreground">{t("settings.stampa.bleed")}</p>
          <input
            data-testid="settings-bleed"
            type="number"
            min={0}
            max={10}
            step={0.5}
            value={grid.bleedMm}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              editor?.setGrid({ bleedMm: Number.isFinite(v) ? Math.min(10, Math.max(0, v)) : 0 });
            }}
            className="mt-1 h-9 w-full rounded-md border bg-transparent px-2 text-[14px]"
            aria-label={t("settings.stampa.bleed")}
          />
          <p className="mt-1 text-xs text-muted-foreground">{t("settings.stampa.bleed.hint")}</p>
        </CollapsibleSection>

        <Separator />

        {/* ── Aiuti visivi ── */}
        <CollapsibleSection id="helpers" title={t("settings.helpers")} className="p-4">
          <Toggle
            on={smart}
            onClick={() => editor?.setSmartGuides(!smart)}
            icon={Magnet}
          >
            {t("settings.smartGuides")}
          </Toggle>
          <Toggle
            on={rulers}
            onClick={() => editor?.setRulersVisible(!rulers)}
            icon={Ruler}
          >
            {t("footer.rulers")}
          </Toggle>
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            {t("settings.snap.hint")}
          </p>
        </CollapsibleSection>

        <Separator />

        <WatermarkPanel editor={editor} />

        <Separator />

        <CollapsibleSection id="background" title={t("settings.background")} className="p-4">
          <ColorPicker
            value={background as string} // We dont support gradients or patterns
            onChange={changeBackground}
            onPickFromCanvas={editor ? () => editor.pickColorFromCanvas() : undefined}
          />
        </CollapsibleSection>

        {/* ── Lingua interfaccia — TENDINA con bandiere (Marco 18/7:
            22 bottoni erano disordinati) ── */}
        <CollapsibleSection
          id="language"
          title={t("settings.language")}
          className="p-4 border-t"
        >
          <p className="text-min text-muted-foreground">
            {t("settings.language.desc")}
          </p>
          <LanguageDropdown lang={lang} setLang={setLang} />
        </CollapsibleSection>
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};

// ── Tendina lingua con bandiere (Marco 18/7): un solo controllo pulito al
// posto dei 22 bottoni. Bottone = lingua attuale; si apre un pannello
// scorrevole con tutte, la scelta si evidenzia con la spunta. ─────────────
const LanguageDropdown = ({
  lang,
  setLang,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
}) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", away);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("mousedown", away);
      window.removeEventListener("keydown", key);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        data-testid="lang-dropdown"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-2 rounded-xl border px-3 h-11 text-[14px] hover:border-primary/50 transition"
      >
        <FlagImg src={current.flagSrc} emoji={current.flag} />
        <span className="flex-1 text-left font-medium">{current.label}</span>
        <ChevronDown
          className={cn("size-4 text-muted-foreground transition", open && "rotate-180")}
        />
      </button>
      {open && (
        <div
          data-testid="lang-menu"
          className="absolute z-50 left-0 right-0 bottom-full mb-2 max-h-[320px] overflow-y-auto rounded-xl border bg-card shadow-xl p-1.5"
        >
          {LANGUAGES.map(({ code, label, flag, flagSrc }) => (
            <button
              key={code}
              type="button"
              data-testid={`lang-${code}`}
              onClick={() => {
                setLang(code);
                setOpen(false);
              }}
              className={cn(
                "w-full flex items-center gap-2.5 rounded-lg px-2.5 h-10 text-[14px] text-left transition",
                lang === code
                  ? "bg-primary/5 text-marchio-testo font-medium"
                  : "hover:bg-muted",
              )}
            >
              <FlagImg src={flagSrc} emoji={flag} />
              <span className="flex-1">{label}</span>
              {lang === code && <Check className="size-4 text-marchio-testo" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Bandierina SVG self-host (le emoji bandiera su Windows NON si vedono —
// Marco 19/7). 4:3, angoli arrotondati, bordo leggero per le bandiere
// con fondo chiaro/bianco.
// ⚠️ Senza file della bandiera si mostra l'emoji, non un'icona rotta (12/8):
// aggiungere una lingua non deve pretendere anche un disegno.
const FlagImg = ({ src, emoji }: { src: string; emoji?: string }) =>
  !src ? (
    <span aria-hidden className="w-[22px] text-[16px] leading-none text-center shrink-0">{emoji}</span>
  ) : (
// eslint-disable-next-line @next/next/no-img-element
  <img
    src={src}
    alt=""
    aria-hidden
    className="w-[22px] h-[16.5px] rounded-[3px] object-cover ring-1 ring-black/10 shrink-0"
    loading="lazy"
    draggable={false}
  />
);
