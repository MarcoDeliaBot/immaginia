"use client";

import { enDiagram } from "@/lib/i18n/en-diagram";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enDiagram);

// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO DIAGRAMMA (25/7).
//
// Forme di flusso + connettori che restano attaccati alle caselle.
// La geometria è in `utils/connectors.ts` (pura, con test), il legame con
// Fabric in `utils/connector-links.ts`. Qui c'è solo l'interfaccia.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";
import { Link2, Sparkles, Waypoints } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import {
  CONNECTOR_STYLES,
  DIAGRAM_SHAPES,
  STYLE_LABELS,
  type ConnectorStyle,
} from "@/features/editor/utils/connectors";
import {
  autoLayoutDiagram,
  createConnector,
  getConnectorLabel,
  isConnector,
  refreshConnectors,
  selectedConnectorId,
  setConnectorLabel,
} from "@/features/editor/utils/connector-links";
import { ensureEditorObjectId, getEditorObjectId } from "@/features/editor/utils/object-id";
import { postaAi } from "@/features/ai/ingresso";
import { costruisciDiagramma } from "@/features/editor/utils/diagram-build";
import {
  MAX_NODI,
  validaSchemaDiagramma,
  type MotivoRifiuto,
} from "@/features/editor/utils/diagramma-da-testo";
import type { TranslationKey } from "@/lib/i18n";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { ScrollArea } from "@/components/ui/scroll-area";

interface DiagramSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

// ── ⚠️ IL MOTIVO SI TRADUCE QUI, NON SI COSTRUISCE ALTROVE (2/8, voce 5) ─────
// Le regole (`diagramma-da-testo.ts`) restituiscono un motivo **enumerato**, non
// una frase. È voluto: quel modulo è puro e gira anche sul server, dove non c'è
// nessun `t` e non si sa in che lingua parla chi ha scritto la descrizione. Chi
// conosce la lingua è il componente, ed è lui che mette la frase — la stessa
// lezione del 27/7 su «Da completare», che cercava a mano un nome tradotto e
// quindi non scattava mai.
const CHIAVE_RIFIUTO: Record<MotivoRifiuto, TranslationKey> = {
  "non-e-un-oggetto": "diagram.rejNotObject",
  "nessun-nodo": "diagram.rejNoNodes",
  "troppi-nodi": "diagram.rejTooMany",
  "id-duplicato": "diagram.rejDupId",
  "testo-mancante": "diagram.rejNoText",
};
const eMotivoNoto = (valore: unknown): valore is MotivoRifiuto =>
  typeof valore === "string" && valore in CHIAVE_RIFIUTO;

export const DiagramSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: DiagramSidebarProps) => {
  const { t } = useI18n();
  const [style, setStyle] = useState<ConnectorStyle>("spezzato");
  const [arrow, setArrow] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [label, setLabel] = useState("");
  const [descrizione, setDescrizione] = useState("");
  const [inCorso, setInCorso] = useState(false);
  // Il messaggio di questa sezione e' suo: un esito che compare a trecento
  // pixel dal pulsante che l'ha causato non lo legge nessuno.
  const [messaggioAi, setMessaggioAi] = useState<string | null>(null);

  const canvas = editor?.canvas;

  // ── IL CAMPO MOSTRA L'ETICHETTA CHE C'E', NON UN CAMPO VUOTO (voce 43) ───
  // Prima si poteva solo SOVRASCRIVERE: per cambiare «si» in «si, sempre»
  // bisognava riscriverlo da capo, e chi non ricordava cosa ci fosse scritto
  // doveva chiudere il pannello per andare a guardarlo sul foglio.
  //
  // ⚠️ Le dipendenze sono `[canvas, activeTool]` e NON `editor`: l'oggetto
  // `editor` viene ricostruito a ogni salvataggio, e un effetto agganciato a
  // lui si smonterebbe mentre l'utente sta scrivendo (gotcha di CLAUDE.md).
  useEffect(() => {
    if (!canvas || activeTool !== "diagram") return undefined;
    const leggiEtichetta = () => {
      const id = selectedConnectorId(canvas);
      setLabel(id ? getConnectorLabel(canvas, id) : "");
    };
    leggiEtichetta();
    const eventi = ["selection:created", "selection:updated", "selection:cleared"] as const;
    for (const evento of eventi) canvas.on(evento, leggiEtichetta);
    return () => {
      for (const evento of eventi) canvas.off(evento, leggiEtichetta);
    };
  }, [canvas, activeTool]);

  /** Scrive l'etichetta sulla freccia selezionata. */
  const applicaEtichetta = () => {
    setMessage(null);
    if (!canvas) return;
    const id = selectedConnectorId(canvas);
    if (!id) {
      setMessage(t("diagram.labelNone"));
      return;
    }
    setConnectorLabel(canvas, id, label);
    setMessage(t("diagram.labelDone"));
  };

  /**
   * Dal testo al diagramma (voce 5).
   *
   * ⚠️ SI RIVALIDA ANCHE QUI, e non è diffidenza verso il nostro server: è che
   * `data` arriva **dalla rete**, e fra il server e questo punto ci sono un
   * proxy, una cache e un `JSON.parse`. La funzione è la stessa che gira di là,
   * quindi non c'è un secondo elenco di regole da tenere allineato — c'è lo
   * stesso elenco, chiamato due volte.
   */
  const generaDaTesto = async () => {
    setMessaggioAi(null);
    const prompt = descrizione.trim();
    if (prompt.length < 2) {
      setMessaggioAi(t("diagram.aiNeedText"));
      return;
    }
    if (!canvas) return;
    setInCorso(true);
    try {
      // Voce 61, tranche 2: la POST è del condotto (testo prima, tassonomia
      // 403/429 poi). I rifiuti arrivano qui senza corpo: `!corpo` li prende,
      // ed è la stessa frase che leggeva i corpi d'errore di quelle rotte —
      // che non portavano mai un `motivo` riconoscibile. I rifiuti VERI con
      // motivo viaggiano su 2xx (la rotta risponde ok con `data: null`), e
      // quelli il condotto li consegna interi.
      const risposta = await postaAi<{
        data?: unknown;
        motivo?: unknown;
        scartati?: unknown;
      } | null>("/api/ai/diagramma", { prompt });
      const corpo = risposta.stato === "ok" || risposta.stato === "guasto"
        ? risposta.corpo
        : null;
      if (risposta.stato !== "ok" || !corpo) {
        setMessaggioAi(t("diagram.aiOffline"));
        return;
      }
      if (!corpo.data) {
        setMessaggioAi(
          eMotivoNoto(corpo.motivo)
            ? t(CHIAVE_RIFIUTO[corpo.motivo], { max: String(MAX_NODI) })
            : t("diagram.aiOffline"),
        );
        return;
      }
      const esito = validaSchemaDiagramma(corpo.data);
      if (!esito.ok) {
        setMessaggioAi(t(CHIAVE_RIFIUTO[esito.motivo], { max: String(MAX_NODI) }));
        return;
      }
      const fatto = costruisciDiagramma({
        canvas,
        schema: esito.schema,
        style,
        arrow,
        color: editor?.getActiveStrokeColor?.() ?? "#1A1533",
      });
      // Gli scartati del server sono gli unici che contano: quelli di qui
      // sarebbero zero, perché di là lo schema è già passato dalle regole.
      const scartati = Array.isArray(corpo.scartati) ? corpo.scartati.length : 0;
      setMessaggioAi(
        t("diagram.aiDone", {
          caselle: String(fatto.caselle),
          frecce: String(fatto.frecce),
        }) +
          (scartati ? ` ${t("diagram.aiDropped", { n: String(scartati) })}` : ""),
      );
    } catch {
      // Il testo NON si cancella: chi ha scritto tre righe di processo non deve
      // riscriverle perché la rete è caduta.
      setMessaggioAi(t("diagram.aiOffline"));
    } finally {
      setInCorso(false);
    }
  };

  const addShape = (id: string) => editor?.addDiagramShape(id);

  const connect = () => {
    setMessage(null);
    if (!canvas) return;
    // Le forme collegabili sono quelle vere: un connettore non si collega a
    // un altro connettore.
    const selected = canvas.getActiveObjects().filter((object) => !isConnector(object));
    if (selected.length !== 2) {
      setMessage(t("diagram.needTwo"));
      return;
    }
    // Le due forme devono avere un'identità stabile: il connettore la usa per
    // ritrovarle a ogni ridisegno.
    const used = new Set(
      canvas
        .getObjects()
        .map((object) => getEditorObjectId(object))
        .filter((id): id is string => !!id),
    );
    for (const object of selected) ensureEditorObjectId(object, used);

    const created = createConnector({
      canvas,
      from: selected[0],
      to: selected[1],
      style,
      arrow,
      color: editor?.getActiveStrokeColor?.() ?? "#1A1533",
    });
    if (!created.length) {
      setMessage(t("diagram.needTwo"));
      return;
    }
    canvas.discardActiveObject();
    canvas.requestRenderAll();
    setMessage(t("diagram.connected"));
  };

  return (
    <aside
      data-testid="diagram-sidebar"
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "diagram" ? "visible" : "hidden",
      )}
    >
      {/* Nessuna descrizione nell'intestazione condivisa: usa text-xs, sotto la
          soglia di leggibilità del progetto. La spiegazione sta nel corpo, a
          13,5px, dove si legge davvero. */}
      <ToolSidebarHeader title={t("rail.diagram")} />
      <ScrollArea>
        <div className="p-4 space-y-5">
          <h2 className="text-[14px] font-semibold text-foreground">{t("diagram.hintTitle")}</h2>
          <p className="text-min leading-6 text-muted-foreground">{t("diagram.hintBody")}</p>

          {/* ── Dal testo al diagramma (2/8, voce 5) ──
              Sta in cima perché è la porta d'ingresso: chi apre questo pannello
              per un processo che ha in testa non deve prima imparare quale
              forma vuol dire «decisione». Le forme restano sotto, per chi
              costruisce a mano — non sono state tolte. */}
          <section className="rounded-xl border border-primary/25 bg-primary/[0.04] p-3">
            <h3 className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
              <Sparkles className="size-4 text-marchio-testo" aria-hidden />
              {t("diagram.aiTitle")}
            </h3>
            <p className="mt-1 text-min leading-6 text-muted-foreground">
              {t("diagram.aiHint")}
            </p>
            <textarea
              value={descrizione}
              onChange={(event) => setDescrizione(event.target.value)}
              maxLength={2000}
              rows={4}
              data-testid="diagram-ai-input"
              placeholder={t("diagram.aiPlaceholder")}
              /* 16px pieni: sotto, i browser dei telefoni ingrandiscono la
                 pagina appena il campo prende il fuoco. */
              className="mt-2 w-full resize-y rounded-lg border px-2.5 py-2 text-[16px] leading-6"
            />
            <button
              type="button"
              disabled={inCorso}
              data-testid="diagram-ai-run"
              onClick={generaDaTesto}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-[14px] font-medium text-primary-foreground transition disabled:opacity-60"
            >
              <Sparkles className="size-4" aria-hidden />
              {inCorso ? t("diagram.aiWorking") : t("diagram.aiButton")}
            </button>
            {messaggioAi && (
              <p
                data-testid="diagram-ai-message"
                role="status"
                className="mt-2 text-min leading-6 text-foreground"
              >
                {messaggioAi}
              </p>
            )}
          </section>

          {/* ── Forme ── */}
          <section>
            <h3 className="text-[14px] font-semibold text-foreground">{t("diagram.shapes")}</h3>
            <div className="mt-2 grid grid-cols-3 gap-2" data-testid="diagram-shapes">
              {DIAGRAM_SHAPES.map((shape) => (
                <button
                  key={shape.id}
                  type="button"
                  title={shape.hint}
                  data-testid={`diagram-shape-${shape.id}`}
                  onClick={() => addShape(shape.id)}
                  className="flex flex-col items-center gap-1 rounded-xl border p-2 transition hover:border-primary/60"
                >
                  <svg
                    viewBox={`0 0 ${shape.w} ${shape.h}`}
                    className="h-10 w-full"
                    aria-hidden
                  >
                    <path d={shape.d} fill="#EEF2FF" stroke="#1A1533" strokeWidth={4} />
                  </svg>
                  <span className="text-[13px] leading-4 text-foreground">{shape.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* ── Connettori ── */}
          <section>
            <h3 className="text-[14px] font-semibold text-foreground">{t("diagram.style")}</h3>
            <div className="mt-2 grid grid-cols-3 gap-2" data-testid="diagram-styles">
              {CONNECTOR_STYLES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={style === value}
                  data-testid={`diagram-style-${value}`}
                  onClick={() => setStyle(value)}
                  className={cn(
                    "min-h-10 rounded-lg border px-2 py-1.5 text-[13px] font-medium transition",
                    style === value
                      ? "border-primary bg-primary text-primary-foreground"
                      : "text-foreground hover:border-primary/50",
                  )}
                >
                  {STYLE_LABELS[value]}
                </button>
              ))}
            </div>

            <label className="mt-3 flex items-center justify-between gap-2">
              <span className="text-min font-medium text-foreground">{t("diagram.arrow")}</span>
              <button
                type="button"
                role="switch"
                aria-checked={arrow}
                data-testid="diagram-arrow"
                onClick={() => setArrow(!arrow)}
                className={cn(
                  "relative h-6 w-11 shrink-0 rounded-full transition",
                  arrow ? "bg-primary" : "bg-muted-foreground/30",
                )}
              >
                <span
                  className={cn(
                    "absolute top-0.5 size-5 rounded-full bg-su-scuro shadow transition-all",
                    arrow ? "left-[22px]" : "left-0.5",
                  )}
                />
              </button>
            </label>

            <button
              type="button"
              data-testid="diagram-connect"
              onClick={connect}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-foreground px-3 py-2.5 text-[14px] font-medium text-background"
            >
              <Link2 className="size-4" aria-hidden />
              {t("diagram.connect")}
            </button>

            {/* Etichetta sul connettore (26/7): il «sì» e il «no» che escono
                da una decisione. Senza, un diagramma con biforcazioni non si
                legge — si vede la forma ma non la regola. */}
            <label className="mt-4 block text-min font-medium text-foreground">
              {t("diagram.label")}
              <input
                type="text"
                value={label}
                maxLength={40}
                data-testid="diagram-label-input"
                // ⚠️ Era scritto a mano in italiano dentro il componente: in
                // 36 lingue il segnaposto restava «sì / no / se fallisce».
                placeholder={t("diagram.labelPlaceholder")}
                onChange={(event) => setLabel(event.target.value)}
                onKeyDown={(event) => {
                  // Invio applica: chi scrive due lettere in un campo non va a
                  // cercare un pulsante col mouse.
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  applicaEtichetta();
                }}
                // 44px: sotto questa misura un dito manca il bersaglio
                // (WCAG 2.5.5). Era alto 43 — e il campo e il pulsante qui
                // sotto sono a due millimetri l'uno dall'altro.
                className="mt-1 min-h-[44px] w-full rounded-lg border px-2.5 text-[14px]"
              />
            </label>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              {t("diagram.labelHint")}
            </p>
            <button
              type="button"
              data-testid="diagram-label-apply"
              onClick={applicaEtichetta}
              className="mt-2 rounded-lg border px-3 py-2 text-min font-medium text-foreground transition hover:border-primary/50"
            >
              {t("diagram.labelApply")}
            </button>

            {message && (
              // `role="status"` e non un `<p>` muto: «Etichetta applicata» e
              // «Nessun connettore selezionato» sono LE risposte del pannello,
              // e senza vengono annunciate a nessuno.
              <p
                role="status"
                data-testid="diagram-message"
                className="mt-2 text-min leading-6 text-foreground"
              >
                {message}
              </p>
            )}
          </section>

          {/* ── Strumenti ── */}
          <section>
            <h3 className="text-[14px] font-semibold text-foreground">{t("diagram.tools")}</h3>

            {/* Allineamento: in un diagramma conta più che altrove — caselle
                storte si leggono come un errore, non come uno stile. */}
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{t("diagram.alignHint")}</p>
            <div className="mt-2 grid grid-cols-2 gap-2" data-testid="diagram-align">
              {([
                ["left", "diagram.alignLeft"],
                ["centerH", "diagram.alignCenterH"],
                ["top", "diagram.alignTop"],
                ["middleV", "diagram.alignMiddleV"],
              ] as const).map(([dir, key]) => (
                <button
                  key={dir}
                  type="button"
                  data-testid={`diagram-align-${dir}`}
                  onClick={() => editor?.alignObjects(dir)}
                  className="min-h-10 rounded-lg border px-2 py-1.5 text-[13px] font-medium text-foreground transition hover:border-primary/50"
                >
                  {t(key)}
                </button>
              ))}
              <button
                type="button"
                data-testid="diagram-space-h"
                onClick={() => editor?.distributeObjects("h")}
                className="min-h-10 rounded-lg border px-2 py-1.5 text-[13px] font-medium text-foreground transition hover:border-primary/50"
              >
                {t("diagram.spaceH")}
              </button>
              <button
                type="button"
                data-testid="diagram-space-v"
                onClick={() => editor?.distributeObjects("v")}
                className="min-h-10 rounded-lg border px-2 py-1.5 text-[13px] font-medium text-foreground transition hover:border-primary/50"
              >
                {t("diagram.spaceV")}
              </button>
            </div>

            {/* Sistema il diagramma: la disposizione la decidono le frecce,
                non la mano. Con meno di due caselle collegate non c'è ordine
                da dedurre, e lo diciamo invece di non fare nulla. */}
            <button
              type="button"
              data-testid="diagram-auto-layout"
              onClick={() => {
                setMessage(null);
                if (!canvas) return;
                const moved = autoLayoutDiagram(canvas);
                setMessage(
                  moved > 0
                    ? t("diagram.autoLayoutDone", { n: moved })
                    : t("diagram.autoLayoutEmpty"),
                );
              }}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2.5 text-[14px] font-medium text-foreground transition hover:border-primary/50 hover:text-marchio-testo"
            >
              <Waypoints className="size-4" aria-hidden />
              {t("diagram.autoLayout")}
            </button>
            <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
              {t("diagram.autoLayoutHint")}
            </p>

            <button
              type="button"
              data-testid="diagram-refresh"
              onClick={() => {
                if (canvas) refreshConnectors(canvas);
              }}
              className="mt-2 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-min font-medium text-foreground transition hover:border-primary/50"
            >
              <Waypoints className="size-4" aria-hidden />
              {t("diagram.tidy")}
            </button>
          </section>
        </div>
      </ScrollArea>
      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
