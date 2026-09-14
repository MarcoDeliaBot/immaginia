"use client";

import { ChevronLeft } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ImagePlus,
  Eraser,
  Square,
  Squircle,
  Circle,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { SegnapostoSvg } from "@/features/editor/components/segnaposto-svg";
import {
  FRAME_CATALOG,
} from "@/features/editor/utils/frame-shapes";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import {
  COLLAGE_LAYOUTS,
  COLLAGE_RATIOS,
} from "@/features/editor/utils/collage";

import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { annunciaDopoInserimento } from "@/features/editor/utils/editor-annuncio";
import { leggiTutti } from "@/features/editor/utils/frame-fill-run";
import { ScrollArea } from "@/components/ui/scroll-area";

interface FrameSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

// La scala comune delle anteprime: la SECONDA larghezza della sezione
// (incarico 195). Prima era il massimo, e la W (474,4 quando la mediana e'
// ~280) dimezzava tutte le altre nella loro cella. Con la seconda piu' larga
// ogni glifo si confronta con una sagoma vera, e la W — che resta la piu'
// larga — pareggia col preserveAspectRatio senza comandare la scala.
const riferimentoDa = (larghezze: number[]): number => {
  const ordinate = [...larghezze].sort((a, b) => b - a);
  return ordinate[Math.min(1, ordinate.length - 1)] ?? 0;
};
const RIFERIMENTO_LETTERE = riferimentoDa(FRAME_CATALOG
  .filter((f) => f.id.startsWith("letter-"))
  .map((f) => f.w));
const RIFERIMENTO_CIFRE = riferimentoDa(FRAME_CATALOG
  .filter((f) => f.id.startsWith("digit-"))
  .map((f) => f.w));

// Anteprima: stesso path dell'oggetto fabric, in miniatura, col pittogramma
// «qui va una foto» (voce 187): identico a quello che cadrà sul foglio.
// BUG 24/8 (Marco, «la W non è coerente»): nelle sezioni di lettere e cifre
// ogni glifo si confronta col più largo della sua sezione, così tutti
// appaiono alla stessa scala — la W smette di sembrare più grande.
const FramePreview = ({
  path,
  w,
  h,
  riferimento,
}: {
  path: string;
  w: number;
  h: number;
  riferimento?: number;
}) => <SegnapostoSvg path={path} w={w} h={h} riferimento={riferimento} />;

export const FrameSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: FrameSidebarProps) => {
  const { t } = useI18n();

  // VOCE 25 (correzione disegno, 6/9): la card che apre il pannello
  // preseleziona la sezione giusta — Cornici sul contenitore vuoto e sul
  // catalogo, Collage sul mosaico. La scelta viaggia su un evento di
  // finestra (stesso rito del bleed, voce 267): chi la manda resta
  // presentation layer e qui non cambia la firma di nessuno.
  // LA SCELTA TRA DUE SCHEDE (Marco, 14/9: «da Elementi clicco CORNICI o
  // COLLAGE FOTOGRAFICO ed esce la stessa pagina»): ogni tessera apre la SUA
  // scheda — Cornici vede le sagome, Collage vede le griglie — e le due
  // linguette lasciano cambiare senza uscire dal pannello. La richiesta
  // viaggia su window.__corniciVista (stesso rito del 6/9), letta
  // all'ingresso E all'evento: il pannello è pigro, un solo canale non
  // bastava. Senza richiesta si apre Collage (era la prima cosa in pagina).
  const [vista, setVista] = useState<"cornici" | "collage">("collage");
  useEffect(() => {
    if (activeTool !== "frames") return;
    const leggi = () => {
      const finestra = window as unknown as { __corniciVista?: "cornici" | "collage" };
      if (finestra.__corniciVista === "collage" || finestra.__corniciVista === "cornici") {
        setVista(finestra.__corniciVista);
        finestra.__corniciVista = undefined;
      }
    };
    leggi();
    window.addEventListener("cornici-vista-richiesta", leggi);
    return () => window.removeEventListener("cornici-vista-richiesta", leggi);
  }, [activeTool]);
  const onClose = () => onChangeActiveTool("select");
  // Formato e spazio del collage: scelte prima di creare, così non serve
  // rifare tutto per cambiare un margine.
  const [collageRatio, setCollageRatio] = useState<string>("square");
  const [collageGap, setCollageGap] = useState(12);
  const [collageMsg, setCollageMsg] = useState<string | null>(null);
  const [collageStato, setCollageStato] = useState<
    "fermo" | "in-corso" | "fatto" | "errore"
  >("fermo");
  const multiRef = useRef<HTMLInputElement>(null);

  /**
   * Legge un file come data URL, e **non fallisce mai**: `null` vuol dire «non
   * si e' potuto leggere», ed e' un esito come un altro.
   *
   * ⚠️ QUI C'ERA UN CONTATORE CHE POTEVA NON ARRIVARE MAI A ZERO (voce 95).
   * `pending` si scalava solo dentro `onload`, e `onerror`/`onabort` non
   * esistevano in questo file: un solo file illeggibile bloccava tutto in
   * silenzio, stato di attesa compreso. Il difetto non era la guardia mancante,
   * era il disegno — adesso la chiusura la garantisce `Promise.all`.
   */
  const leggiDataUrl = (file: File): Promise<string | null> =>
    new Promise((risolvi) => {
      const reader = new FileReader();
      reader.onload = () =>
        risolvi(typeof reader.result === "string" ? reader.result : null);
      reader.onerror = () => risolvi(null);
      reader.onabort = () => risolvi(null);
      reader.readAsDataURL(file);
    });

  // Riempimento in blocco (26/7): riempire otto celle una per una, ogni volta
  // selezionando e cercando il file, e il momento in cui si smette di usare un
  // collage.
  const onPickMany = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).filter((file) =>
      file.type.startsWith("image/"),
    );
    event.target.value = "";
    if (!files.length) return;
    // ── I TRE STATI, E DALLA PRIMA RIGA (voce 95) ──
    // ⚠️ «Sto lavorando» comincia PRIMA della lettura, non dopo: la lettura fa
    // parte dell'attesa, e nella stesura precedente stava dentro un ramo che
    // un file illeggibile impediva di raggiungere.
    setCollageStato("in-corso");
    setCollageMsg(t("elab.generico"));
    // Si aspettano TUTTE prima di piazzarle: altrimenti l'ordine dipenderebbe
    // da quale file finisce di leggersi per primo, cioe dalla dimensione, cioe
    // dal caso. I buchi restano al loro posto e li conta `fillEmptyFrames`.
    const letti = await leggiTutti(files, leggiDataUrl);
    const esito = await editor?.fillEmptyFrames(letti);
    if (!esito || esito.tentate === 0) {
      setCollageStato("fatto");
      setCollageMsg(t("collage.noEmpty"));
      return;
    }
    if (esito.entrate === 0) {
      setCollageStato("errore");
      setCollageMsg(t("toast.errorRetry"));
      return;
    }
    const parziale = esito.entrate < esito.tentate;
    setCollageStato(parziale ? "errore" : "fatto");
    setCollageMsg(
      parziale
        ? `${t("collage.filled", { n: esito.entrate })} · ${t("toast.errorRetry")}`
        : t("collage.filled", { n: esito.entrate }),
    );
  };

  const fileRef = useRef<HTMLInputElement>(null);

  const { baseFrames, letterFrames, digitFrames } = useMemo(() => {
    return {
      baseFrames: FRAME_CATALOG.filter(
        (f) => !f.id.startsWith("letter-") && !f.id.startsWith("digit-"),
      ),
      letterFrames: FRAME_CATALOG.filter((f) => f.id.startsWith("letter-")),
      digitFrames: FRAME_CATALOG.filter((f) => f.id.startsWith("digit-")),
    };
  }, []);

  const hasActiveFrame = !!editor?.getActiveFrame();
  // Se la cornice selezionata ha già una foto: da qui dipendono i comandi che
  // agiscono DENTRO, che senza foto non avrebbero su cosa lavorare.
  const framePhoto = !!editor?.getFrameState().photo;
  // Il passo del trascinamento: abbastanza da vedersi in un clic, abbastanza
  // poco da poter aggiustare. Chi vuole andare più veloce tiene premuto.
  const PASSO = 24;

  // ⚠️ Stesso difetto della lettura in blocco, e stessa cura: se `FileReader`
  // andava in errore, `onload` non partiva e non succedeva niente — nemmeno un
  // messaggio. Adesso una lettura fallita e' un `null` che diventa un
  // inserimento non riuscito, cioe' uno dei tre stati.
  const onPickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const dataUrl = await leggiDataUrl(file);
    await annunciaDopoInserimento({
      inserisci: () =>
        // Voce 179: null come le porte vere — il corridoio guarda la verità.
        dataUrl ? editor?.fillFrameWithImage(dataUrl) : Promise.resolve(null),
      riuscito: () => {},
      fallito: (errore) => {
        console.error("[cornice]", errore);
        toast.error(t("toast.errorRetry"));
      },
    });
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "frames" ? "visible" : "hidden",
      )}
    >
      {/* Torna a Elementi: le card Cornici e Collage aprono questo pannello, ma una porta senza indietro
          sembrava una pagina diversa (segnalato da Marco il 6/9). Stesso
          gesto della vista interne di Elementi. */}
      <div className="px-3 pt-3">
        <button
          type="button"
          data-testid="frames-back-elements"
          onClick={() => onChangeActiveTool("shapes")}
          className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          aria-label={t("elements.back")}
        >
          <ChevronLeft className="size-4" />
          {t("elements.back")}
        </button>
      </div>

      <ToolSidebarHeader
        title={t("frames.title")}
        description={t("frames.desc")}
      />

      {/* LE DUE SCHEDE: stessa coppia della vista icone (locale/iconify). */}
      <div className="flex gap-1 px-4 pt-2" data-testid="cornici-tabs">
        {(["cornici", "collage"] as const).map((v) => (
          <button
            key={v}
            type="button"
            data-testid={`cornici-tab-${v}`}
            aria-pressed={vista === v}
            onClick={() => setVista(v)}
            className={cn(
              "min-h-9 rounded-full border px-3 text-[13px] font-medium transition",
              vista === v
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:border-primary/50",
            )}
          >
            {v === "cornici" ? t("frames.title") : t("collage.title")}
          </button>
        ))}
      </div>

      {/* VOCE 243: il suggerimento del capitolato, in cima al pannello. La
          prima riga dice cosa fare; la seconda insegna la scorciatoia — con
          una cornice selezionata, un clic su una foto della sidebar Immagini
          la riempie senza trascinare niente. */}
      <ScrollArea>
        {vista === "cornici" && (<>
        {/* INCARICO 74: il suggerimento SCORRE col resto (voce 243 in testa a
            un pannello stretto mangiava spazio a ogni apertura). */}
        <div className="px-4 pt-3">
          <p className="text-min font-medium text-foreground">
            {t("frame.hintTitle")}
          </p>
          <p className="mt-1 text-min leading-snug text-muted-foreground">
            {t("frame.hintTip")}
          </p>
        </div>
        </>)}

        {/* ── COLLAGE FOTOGRAFICO (26/7) ── */}
        {/* ── COLLAGE FOTOGRAFICO (26/7) ──
            Sta qui e non in un pannello nuovo perché ogni cella È una cornice
            porta-immagine: la si riempie e la si sposta come le altre. Un
            oggetto in meno da mantenere, e nulla di nuovo da imparare. */}
        {vista === "collage" && (
        <div className="border-b px-4 pb-4 pt-3" data-testid="collage-section">
          <h3 className="text-[14px] font-semibold text-foreground">
            {t("collage.title")}
          </h3>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
            {t("collage.hint")}
          </p>

          <label className="mt-3 block text-[13px] font-medium text-muted-foreground">
            {t("collage.shape")}
            <select
              value={collageRatio}
              data-testid="collage-ratio"
              onChange={(event) => setCollageRatio(event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border px-2 text-[14px]"
            >
              {COLLAGE_RATIOS.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>

          <label className="mt-3 block text-[13px] font-medium text-muted-foreground">
            {t("collage.gap")}: {collageGap}px
            <input
              type="range"
              min={0}
              max={48}
              step={2}
              value={collageGap}
              data-testid="collage-gap"
              onChange={(event) => setCollageGap(Number(event.target.value))}
              className="mt-1 w-full accent-[#7C3AED]"
            />
          </label>

          <label
            className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed px-3 py-2.5 text-min font-medium text-muted-foreground transition hover:border-primary/60 hover:text-marchio-testo"
            data-testid="collage-fill-all"
          >
            <ImagePlus className="size-4" aria-hidden />
            {t("collage.fillAll")}
            <input
              ref={multiRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={onPickMany}
            />
          </label>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
            {t("collage.fillAllHint")}
          </p>
          {collageMsg && (
            <p
              data-testid="collage-message"
              data-stato={collageStato}
              // Chi non guarda il pannello deve comunque sapere che si sta
              // lavorando, e poi com'e' finita: e' lo stesso motivo per cui lo
              // strato sull'immagine ha `role="status"`.
              role="status"
              aria-live="polite"
              className={cn(
                "mt-2 text-min leading-6",
                collageStato === "errore" ? "text-red-600" : "text-foreground",
              )}
            >
              {collageMsg}
            </p>
          )}

          <div className="mt-3 grid grid-cols-2 gap-2" data-testid="collage-layouts">
            {COLLAGE_LAYOUTS.map((layout) => (
              <button
                key={layout.id}
                type="button"
                title={layout.label}
                data-testid={`collage-${layout.id}`}
                onClick={() =>
                  editor?.addCollage({
                    layoutId: layout.id,
                    ratioId: collageRatio,
                    gap: collageGap,
                  })
                }
                className="rounded-xl border p-2 text-left transition hover:border-primary/60"
              >
                {/* Anteprima vera della disposizione: il contenuto È
                    l'interfaccia, non un'icona generica. */}
                <svg viewBox="0 0 100 100" className="h-14 w-full" aria-hidden>
                  {layout.cells.map((cell, index) => (
                    <rect
                      key={index}
                      x={cell.x * 100 + 1.5}
                      y={cell.y * 100 + 1.5}
                      width={cell.w * 100 - 3}
                      height={cell.h * 100 - 3}
                      rx={2}
                      fill="#EEF2FF"
                      stroke="#7C3AED"
                      strokeWidth={1.5}
                    />
                  ))}
                </svg>
                <span className="mt-1 block text-[13px] leading-4 text-foreground">
                  {layout.label}
                </span>
                <span className="text-min text-muted-foreground">
                  {t("collage.slots", { n: layout.slots })}
                </span>
              </button>
            ))}
          </div>
        </div>

        )}
        {vista === "cornici" && (<>
        {/* ── CONTENITORE VUOTO (26/7) ──
            È il pezzo che mancava per chiamarle cornici come le chiama Adobe:
            prima si disegna il contenitore della misura che serve, poi ci si
            mette dentro la foto. Il catalogo di sagome qui sotto resta: serve
            a chi vuole una forma pronta, non a chi vuole un riquadro suo. */}
        <div className="border-b px-4 pb-4 pt-3" data-testid="empty-frame-section">
          <h3 className="text-[14px] font-semibold text-foreground">
            {t("frames.empty")}
          </h3>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
            {t("frames.empty.hint")}
          </p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {([
              ["rect", Square, "frames.empty.rect"],
              ["rounded", Squircle, "frames.empty.rounded"],
              ["circle", Circle, "frames.empty.circle"],
            ] as const).map(([kind, Icon, label]) => (
              <button
                key={kind}
                type="button"
                data-testid={`empty-frame-${kind}`}
                onClick={() => editor?.addEmptyFrame(kind)}
                className="flex flex-col items-center gap-1.5 rounded-lg border px-2 py-3 text-[13px] transition hover:border-primary/60 hover:bg-primary/5"
              >
                <Icon className="size-6 text-muted-foreground" aria-hidden="true" />
                {t(label)}
              </button>
            ))}
          </div>
        </div>

        {/* ── LA FOTO DENTRO LA CORNICE (26/7) ──
            Compare solo quando serve: una fila di frecce grigie e disattivate
            su una cornice vuota non insegna niente a nessuno. */}
        {framePhoto && (
          <div className="border-b px-4 pb-4 pt-3" data-testid="frame-inside-section">
            <h3 className="text-[14px] font-semibold text-foreground">
              {t("frames.inside")}
            </h3>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              {t("frames.inside.hint")}
            </p>

            <div className="mx-auto mt-3 grid w-[132px] grid-cols-3 gap-1.5">
              <span />
              <button
                type="button"
                data-testid="frame-pan-up"
                onClick={() => editor?.panFrameImage(0, -PASSO)}
                className="flex h-10 items-center justify-center rounded-lg border transition hover:border-primary/60 hover:bg-primary/5"
                aria-label={t("frames.inside")}
              >
                <ArrowUp className="size-4" />
              </button>
              <span />
              <button
                type="button"
                data-testid="frame-pan-left"
                onClick={() => editor?.panFrameImage(-PASSO, 0)}
                className="flex h-10 items-center justify-center rounded-lg border transition hover:border-primary/60 hover:bg-primary/5"
                aria-label={t("frames.inside")}
              >
                <ArrowLeft className="size-4" />
              </button>
              <span />
              <button
                type="button"
                data-testid="frame-pan-right"
                onClick={() => editor?.panFrameImage(PASSO, 0)}
                className="flex h-10 items-center justify-center rounded-lg border transition hover:border-primary/60 hover:bg-primary/5"
                aria-label={t("frames.inside")}
              >
                <ArrowRight className="size-4" />
              </button>
              <span />
              <button
                type="button"
                data-testid="frame-pan-down"
                onClick={() => editor?.panFrameImage(0, PASSO)}
                className="flex h-10 items-center justify-center rounded-lg border transition hover:border-primary/60 hover:bg-primary/5"
                aria-label={t("frames.inside")}
              >
                <ArrowDown className="size-4" />
              </button>
              <span />
            </div>

            <label className="mt-4 block text-min font-medium text-muted-foreground">
              {t("frames.zoom")}
            </label>
            {/* La chiave è l'identità della cornice: cambiando cornice il
                cursore si rimonta sul valore giusto, mentre trascinando dentro
                la stessa resta fermo e non salta sotto il dito. */}
            <input
              key={editor?.getFrameKey()}
              type="range"
              min={100}
              max={400}
              step={5}
              data-testid="frame-zoom"
              defaultValue={Math.round((editor?.getFrameZoom() ?? 1) * 100)}
              onChange={(event) =>
                editor?.zoomFrameImage(Number(event.target.value) / 100)
              }
              className="mt-1 w-full accent-primary"
            />
            <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
              {t("frames.crops")}
            </p>
          </div>
        )}

        {/* Azioni sulla cornice selezionata */}
        <div className="px-4 pt-3 pb-1 space-y-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onPickImage}
          />
          <button
            type="button"
            disabled={!hasActiveFrame}
            onClick={() => fileRef.current?.click()}
            data-testid="frame-fill-btn"
            className={cn(
              "w-full flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs transition",
              hasActiveFrame
                ? "border-primary/50 text-marchio-testo hover:bg-primary/5"
                : "border-dashed text-muted-foreground",
            )}
          >
            <ImagePlus className="size-4" />
            {hasActiveFrame
              ? t("frames.fill")
              : t("frames.select")}
          </button>
          {hasActiveFrame && (
            <button
              type="button"
              onClick={() => editor?.clearFrameImage()}
              data-testid="frame-clear-btn"
              className="w-full flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs text-muted-foreground hover:text-destructive hover:border-destructive/40 transition"
            >
              <Eraser className="size-3.5" />
              {t("frames.clear")}
            </button>
          )}
          <p className="text-min text-muted-foreground">
            {t("frames.hint")}
          </p>
        </div>

        {/* Forme base */}
        <div className="px-4 pt-3 pb-1">
          <p className="text-min font-mono uppercase tracking-wider text-muted-foreground">
            {t("frames.shapes")}
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 p-4 pt-2">
          {baseFrames.map((f) => (
            <button
              key={f.id}
              onClick={() => editor?.addPictureFrame(f.id)}
              className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition"
              aria-label={f.label}
              data-testid={`frame-${f.id}`}
            >
              <FramePreview path={f.path} w={f.w} h={f.h} />
            </button>
          ))}
        </div>

        {/* Lettere A-Z */}
        <div className="px-4 pt-1 pb-1">
          <p className="text-min font-mono uppercase tracking-wider text-muted-foreground">
            {t("frames.letters")}
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2 p-4 pt-2">
          {letterFrames.map((f) => (
            <button
              key={f.id}
              onClick={() => editor?.addPictureFrame(f.id)}
              className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition"
              aria-label={`${t("frames.letter")} ${f.label}`}
              data-testid={`frame-${f.id}`}
            >
              <FramePreview
                path={f.path}
                w={f.w}
                h={f.h}
                riferimento={RIFERIMENTO_LETTERE}
              />
            </button>
          ))}
        </div>

        {/* Cifre 0-9 */}
        <div className="px-4 pt-1 pb-1">
          <p className="text-min font-mono uppercase tracking-wider text-muted-foreground">
            {t("frames.numbers")}
          </p>
        </div>
        <div className="grid grid-cols-4 gap-2 p-4 pt-2 pb-8">
          {digitFrames.map((f) => (
            <button
              key={f.id}
              onClick={() => editor?.addPictureFrame(f.id)}
              className="aspect-square border rounded-md p-2 hover:border-primary/60 hover:bg-primary/5 transition"
              aria-label={`${t("frames.number")} ${f.label}`}
              data-testid={`frame-${f.id}`}
            >
              <FramePreview
                path={f.path}
                w={f.w}
                h={f.h}
                riferimento={RIFERIMENTO_CIFRE}
              />
            </button>
          ))}
        </div>
        </>)}
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
