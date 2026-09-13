"use client";

// ─────────────────────────────────────────────────────────────────────────────
// RIDIMENSIONA (voce 236, 26/8 — dall'idea di Marco, da Polotno Studio).
// Revisione grafica «Card Elegant» (voce 241, 28/8 — capitolato di Marco):
// la gerarchia diventa tre livelli — misure personali, ridisposizione
// intelligente, preset per piattaforma in accordion — con card delicate e
// molto bianco. SOLO presentation layer: la logica di resize resta quella
// della 236 (changeSize / changeSizeMagic, voce 152) e le misure dei preset
// vivono ancora in `lib/social-formats.ts`, una sorgente sola.
//
// Le IDEE sono di Polotno, il codice è nostro: qui sotto non c'è una riga
// loro — e non ci può essere (regola 7 di CLAUDE.md).
//
// · px/cm/in: px è la unità canonica del foglio; cm e in sono un modo di
//   LEGGERLO (tavola CSS: 1 in = 96 px). Cambi unità, i numeri si riconvertono.
// · Il lucchetto (voce 241) conserva le proporzioni mentre si scrive una
//   misura: il rapporto si fotografa quando lo si chiude.
// · I preset applicano SUBITO, col magic sempre acceso: uno schiaccia
//   «Post Instagram» e il foglio diventa quello.
// ─────────────────────────────────────────────────────────────────────────────
import { useMemo, useRef, useState } from "react";
import { Lightbulb, Lock, LockOpen, Scaling, Sparkles, X } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import type { UnitàMisura } from "@/lib/unita-misura";
// Voce 288/184 Fase 2 (lettera 373): le conversioni IN VIVO leggono il DPI del
// documento (a 96 coincidono con la tavola CSS: non-regressione per costruzione).
import {
  aPxConDpi,
  daPxConDpi,
  riscalaPerDpi,
  type UnitaFisica,
} from "@/lib/server/misura-fisica";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { RidimensionaFormati } from "@/features/editor/components/resize-formati";

interface ResizeSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
  // Voce 288/184 Fase 2 (lettera 373): l'intenzione del documento, dall'apertura.
  unitaProgetto?: UnitàMisura;
  dpiProgetto?: number;
  projectId?: string;
}

export const ResizeSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
  unitaProgetto,
  dpiProgetto,
  projectId,
}: ResizeSidebarProps) => {
  const { t, lang } = useI18n();
  const workspace = editor?.getWorkspace();
  const [unità, setUnità] = useState<UnitàMisura>(unitaProgetto ?? "px");
  // ⚠️ IL DPI DEL DOCUMENTO: la verità della Fase 2. Le conversioni in vivo
  // e il riscalco dello cambio DPI la usano; il cambio si PERSISTE col PATCH.
  const [dpi, setDpi] = useState(dpiProgetto ?? 96);
  const [angoloTecnico, setAngoloTecnico] = useState(false);
  // I NOMI VECCHI, LA MATEMATICA NUOVA: aPx/daPx ora convertono col DPI del
  // documento. A 96 (schermo) coincidono con la tavola CSS di sempre — la
  // non-regressione è nella matematica (misura-fisica-dpi-373, primo test).
  const aPx = (valore: number, unita: UnitàMisura): number => aPxConDpi(valore, unita, dpi);
  const daPx = (px: number, unita: UnitàMisura): number => daPxConDpi(px, unita, dpi);
  const [magico, setMagico] = useState(true);
  const [larghezza, setLarghezza] = useState(() => `${daPx(workspace?.width ?? 1080, unitaProgetto ?? "px")}`);
  const [altezza, setAltezza] = useState(() => `${daPx(workspace?.height ?? 1080, unitaProgetto ?? "px")}`);
  // VOCE 241: il lucchetto delle proporzioni. Il rapporto si fotografa quando
  // lo si chiude: da lì, scrivere una misura riscrive l'altra.
  const [blocco, setBlocco] = useState(false);
  const rapportoRef = useRef<number | null>(null);
  const [suggerimento, setSuggerimento] = useState(true);

  const decimale = lang === "it" ? "," : ".";

  // ── LA PERSISTENZA DELL'INTENZIONE (lettera 373): unità e DPI vivono nel
  // progetto (colonne della 372) e sopravvivono alla sessione. In demo non c'è
  // niente da persistere: il pannello resta locale.
  const salvaIntenzione = (unita: UnitàMisura, dpiNuovo: number) => {
    if (!projectId) return;
    void fetch(`/api/projects/${projectId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ unitaMisura: unita, dpi: dpiNuovo }),
    }).catch(() => {});
  };

  // ── IL CAMBIO DPI: LA SEMANTICA DI CANVA ── la misura fisica è la verità:
  // i pixel si riscalano (2480 a 300 → 1240 a 150), la carta resta quella.
  // Il riscalco va sulla TELA con changeSize (undo lo rimette), e i campi in
  // unità fisica non si muovono di una virgola.
  const cambiaDpi = (richiesto: number) => {
    const nuovo = Math.max(72, Math.min(1200, Math.round(richiesto)));
    if (!Number.isFinite(nuovo) || nuovo === dpi) return;
    const wPx = aPx(parseFloat(larghezza) || 0, unità);
    const hPx = aPx(parseFloat(altezza) || 0, unità);
    const wNuovo = riscalaPerDpi(wPx, dpi, nuovo);
    const hNuovo = riscalaPerDpi(hPx, dpi, nuovo);
    setDpi(nuovo);
    // ⚠️ i campi si riscrivono col DPI NUOVO: in unità fisica il numero non
    // si muove (la carta è quella), in px mostra il riscalco.
    setLarghezza(`${daPxConDpi(wNuovo, unità, nuovo)}`);
    setAltezza(`${daPxConDpi(hNuovo, unità, nuovo)}`);
    salvaIntenzione(unità, nuovo);
    editor?.changeSize({ width: wNuovo, height: hNuovo });
  };

  // cambio unità: i due numeri si riconvertono, così «8.5 in» diventa «21.59 cm»
  // senza che nessuno rifaccia la divisione a mente.
  const cambiaUnità = (nuova: UnitàMisura) => {
    const wPx = aPx(parseFloat(larghezza) || 0, unità);
    const hPx = aPx(parseFloat(altezza) || 0, unità);
    setUnità(nuova);
    setLarghezza(`${daPx(wPx, nuova)}`);
    setAltezza(`${daPx(hPx, nuova)}`);
    salvaIntenzione(nuova, dpi);
  };

  const alternaBlocco = () => {
    if (blocco) {
      rapportoRef.current = null;
      setBlocco(false);
      return;
    }
    const w = aPx(parseFloat(larghezza) || 0, unità);
    const h = aPx(parseFloat(altezza) || 0, unità);
    rapportoRef.current = w > 0 && h > 0 ? w / h : null;
    setBlocco(true);
  };

  /** Scrive una misura e, col lucchetto chiuso, tiene l'altra in proporzione. */
  const scriviMisura = (campo: "w" | "h", valore: string) => {
    const numero = parseFloat(valore) || 0;
    if (blocco && rapportoRef.current && numero > 0) {
      const px = aPx(numero, unità);
      if (campo === "w") {
        setAltezza(`${daPx(Math.round(px / rapportoRef.current), unità)}`);
      } else {
        setLarghezza(`${daPx(Math.round(px * rapportoRef.current), unità)}`);
      }
    }
    if (campo === "w") setLarghezza(valore);
    else setAltezza(valore);
  };

  // VOCE 152: gli avvisi del riflusso si raccontano, non si tacciono. Le
  // frasi arrivano dal nucleo (riflusso-formato.ts): testo non localizzato,
  // un limite dichiarato in ricevuta.
  const mostraAvvisi = (avvisi: readonly string[]) => {
    if (avvisi.length === 0) return;
    void import("sonner").then(({ toast }) =>
      toast.warning(avvisi.join(" · "), { duration: 6000 }),
    );
  };

  const applica = () => {
    const w = aPx(parseFloat(larghezza) || 0, unità);
    const h = aPx(parseFloat(altezza) || 0, unità);
    if (w < 16 || h < 16 || w > 8000 || h > 8000) return;
    // col magico acceso il formato si riflussa (niente testi tagliati né
    // blocchi sovrapposti); il ripiego resta dentro il motore, non qui.
    if (magico) {
      void editor?.changeSizeRiflusso({ width: w, height: h }).then(mostraAvvisi);
    } else editor?.changeSize({ width: w, height: h });
  };

  /** Un preset scrive le sue misure nei campi e le applica subito (voce 236). */
  const applicaPreset = (w: number, h: number) => {
    setLarghezza(`${daPx(w, unità)}`);
    setAltezza(`${daPx(h, unità)}`);
    rapportoRef.current = w > 0 && h > 0 ? w / h : null;
    void editor?.changeSizeRiflusso({ width: w, height: h }).then(mostraAvvisi);
  };

  const wPxAdesso = aPx(parseFloat(larghezza) || 0, unità);
  const hPxAdesso = aPx(parseFloat(altezza) || 0, unità);
  const eScelto = useMemo(
    () => (w: number, h: number) =>
      Math.abs(wPxAdesso - w) < 2 && Math.abs(hPxAdesso - h) < 2,
    [wPxAdesso, hPxAdesso],
  );

  // ── VOCE 267: IL BLEED (la zona che la stampante taglia) ── in mm,
  // predefinito 3 (offset). Il valore vive in localStorage e viaggia con un
  // evento sulla finestra: l'overlay del canvas lo legge e si ridisegna senza
  // fili fra i due componenti. L'overlay è HTML, NON un oggetto fabric: per
  // costruzione non può finire in nessun export.
  const [bleedMm, setBleedMm] = useState(() => {
    try { return Number(localStorage.getItem("immaginia.bleedMm")) || 0; } catch { return 0; }
  });
  const cambiaBleed = (mm: number) => {
    setBleedMm(mm);
    try { localStorage.setItem("immaginia.bleedMm", String(mm)); } catch {}
    window.dispatchEvent(new CustomEvent("immaginia.bleed", { detail: mm }));
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[400px] max-[1200px]:w-[340px] h-full flex flex-col",
        activeTool === "resize" ? "visible" : "hidden",
      )}
      data-testid="resize-sidebar"
    >
      {/* ── MODALITÀ STAMPA (voce 267): bleed in millimetri ── */}
      {/* ── L'ANGOLO PER TECNICI (voce 288/184 Fase 2, lettera 373) ──
          La parola DPI vive SOLO qui. La semantica è quella di Canva: la
          misura fisica è la verità — cambi DPI i pixel si riscalano perché
          la carta resta quella, e i campi in unità fisica non si muovono. */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-riposo" data-testid="resize-tecnico">
        <button
          type="button"
          data-testid="resize-tecnico-toggle"
          aria-expanded={angoloTecnico}
          onClick={() => setAngoloTecnico((v) => !v)}
          className="flex w-full items-center justify-between text-[13.5px] font-semibold text-foreground"
        >
          {t("resize.tecnico")}
          <span className="text-min tabular-nums text-muted-foreground">{dpi} DPI</span>
        </button>
        {angoloTecnico && (
          <div className="mt-3 space-y-3">
            <label className="block">
              <span className="mb-1 block text-min text-muted-foreground">{t("resize.unit")}</span>
              <select
                data-testid="resize-tecnico-unita"
                value={unità}
                onChange={(e) => {
                  const nuova = e.target.value as UnitàMisura;
                  cambiaUnità(nuova);
                }}
                className="h-10 w-full rounded-lg border border-border bg-background px-2.5 text-min font-medium outline-none transition focus:border-primary/50"
              >
                <option value="px">px</option>
                <option value="mm">mm</option>
                <option value="cm">cm</option>
                <option value="in">in</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-min text-muted-foreground">{t("resize.dpi")}</span>
              <input
                type="number"
                min={72}
                max={1200}
                step={1}
                data-testid="resize-tecnico-dpi"
                value={dpi}
                onChange={(e) => cambiaDpi(Number(e.target.value) || 96)}
                className="w-full rounded-xl border px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
              />
              <span className="mt-1 flex gap-1.5">
                {[96, 150, 300].map((v) => (
                  <button
                    key={v}
                    type="button"
                    data-testid={`resize-dpi-${v}`}
                    onClick={() => cambiaDpi(v)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-min tabular-nums transition",
                      dpi === v
                        ? "border-primary bg-primary/5 text-marchio-testo"
                        : "text-muted-foreground hover:border-primary/50",
                    )}
                  >
                    {v}
                  </button>
                ))}
              </span>
            </label>
            <p data-testid="resize-dpi-avviso" className="text-min leading-snug text-muted-foreground">
              {t("resize.dpiNota")}
            </p>
          </div>
        )}
      </div>
      <div className="rounded-2xl border border-border bg-card p-4 shadow-riposo" data-testid="stampa-bleed-card">
        <label className="block">
          <span className="text-[13.5px] font-semibold text-foreground">{t("resize.bleed")}</span>
          <span className="mt-1 block text-min text-muted-foreground">{t("resize.bleedDesc")}</span>
          <input
            type="number"
            min={0}
            max={20}
            step={1}
            data-testid="stampa-bleed-input"
            value={bleedMm}
            onChange={(e) => cambiaBleed(Math.max(0, Math.min(20, Number(e.target.value) || 0)))}
            className="mt-2 w-full rounded-xl border px-3 py-2 text-[15px] outline-none focus:border-adm-accento-testo"
          />
        </label>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-4 [scrollbar-width:thin] space-y-3">
        {/* ── LIVELLO 1 — LA CARD INTRODUTTIVA ─────────────────────────── */}
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-riposo">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-marchio-testo">
            <Scaling className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="text-forte font-semibold text-foreground">
              {t("resize.title")}
            </h2>
            <p className="mt-0.5 text-min leading-relaxed text-muted-foreground">
              {t("resize.desc")}
            </p>
          </div>
        </div>

        {/* ── LIVELLO 1 — LE MISURE A MANO, col lucchetto di proporzione ── */}
        <div
          className="rounded-2xl border border-border bg-card p-4 shadow-riposo"
          data-testid="resize-custom"
        >
          <p className="text-min font-semibold text-foreground">
            {t("resize.custom")}
          </p>
          <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
            <label className="block min-w-0">
              <span className="mb-1 block text-min text-muted-foreground">
                {t("resize.width")}
              </span>
              <input
                type="number"
                min={16}
                max={8000}
                value={larghezza}
                onChange={(e) => scriviMisura("w", e.target.value)}
                data-testid="resize-width"
                className="h-10 w-full rounded-lg border border-border bg-background px-2.5 text-right text-min font-medium tabular-nums outline-none transition focus:border-primary/50"
              />
            </label>
            <button
              type="button"
              onClick={alternaBlocco}
              aria-pressed={blocco}
              aria-label={t("resize.ratio")}
              title={t("resize.ratio")}
              data-testid="resize-ratio"
              className={cn(
                "mb-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                blocco
                  ? "border-primary/30 bg-primary/10 text-marchio-testo"
                  : "border-border bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {blocco ? (
                <Lock className="size-4" aria-hidden="true" />
              ) : (
                <LockOpen className="size-4" aria-hidden="true" />
              )}
            </button>
            <label className="block min-w-0">
              <span className="mb-1 block text-min text-muted-foreground">
                {t("resize.height")}
              </span>
              <input
                type="number"
                min={16}
                max={8000}
                value={altezza}
                onChange={(e) => scriviMisura("h", e.target.value)}
                data-testid="resize-height"
                className="h-10 w-full rounded-lg border border-border bg-background px-2.5 text-right text-min font-medium tabular-nums outline-none transition focus:border-primary/50"
              />
            </label>
          </div>
          <label className="mt-3 block">
            <span className="mb-1 block text-min text-muted-foreground">
              {t("resize.unit")}
            </span>
            <select
              value={unità}
              onChange={(e) => cambiaUnità(e.target.value as UnitàMisura)}
              data-testid="resize-unit"
              className="h-10 w-full rounded-lg border border-border bg-background px-2.5 text-min font-medium outline-none transition focus:border-primary/50"
            >
              <option value="px">px</option>
              <option value="mm">mm</option>
              <option value="cm">cm</option>
              <option value="in">in</option>
            </select>
          </label>
        </div>

        {/* ── LIVELLO 1 — LA RIDISPOSIZIONE INTELLIGENTE (voce 152) ────── */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-riposo">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-marchio-testo">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-min font-semibold text-foreground">
                {t("resize.magic")}
              </p>
              <p className="mt-0.5 text-min leading-snug text-muted-foreground">
                {t("resize.magicDesc")}
              </p>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={magico}
            aria-label={t("resize.magic")}
            onClick={() => setMagico((v) => !v)}
            data-testid="resize-magic"
            className={cn(
              "relative h-[22px] w-10 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              magico ? "bg-marchio-testo" : "bg-muted-foreground/30",
            )}
          >
            <span
              className={cn(
                "absolute left-0.5 top-0.5 size-[18px] rounded-full bg-card shadow transition-transform duration-200",
                magico && "translate-x-[18px]",
              )}
            />
          </button>
        </div>

        {/* ── LA CTA: l'unica sfumatura piena del progetto (Button default) ── */}
        <Button
          onClick={applica}
          data-testid="resize-apply"
          className="h-12 w-full text-min font-semibold"
        >
          <Scaling className="size-4" aria-hidden="true" />
          {t("resize.apply")}
        </Button>

        {/* ── LIVELLO 2 e 3 — I FORMATI: ricerca + accordion per rete ──── */}
        <div className="pt-1">
          <p className="text-min font-semibold text-foreground">
            {t("resize.formats")}
          </p>
          <RidimensionaFormati
            unità={unità}
            dpi={dpi}
            decimale={decimale}
            eScelto={eScelto}
            suScelta={applicaPreset}
          />
        </div>
      </div>

      {/* ── LA CARD SUGGERIMENTO: si toglie e non torna fino al prossimo giro ── */}
      {suggerimento && (
        <div
          className="mx-4 mb-3 flex items-start gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-3.5"
          data-testid="resize-tip"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-marchio-testo">
            <Lightbulb className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-min font-semibold text-marchio-testo">
              {t("resize.tipTitle")}
            </p>
            <p className="mt-0.5 text-min leading-relaxed text-muted-foreground">
              {t("resize.tip")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSuggerimento(false)}
            aria-label={t("resize.tipClose")}
            data-testid="resize-tip-close"
            className="rounded-md p-1 text-muted-foreground transition-colors duration-150 hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
