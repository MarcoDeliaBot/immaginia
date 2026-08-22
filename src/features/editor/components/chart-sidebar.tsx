"use client";

// ─────────────────────────────────────────────────────────────────────────────
// MODIFICARE UN GRAFICO GIA' SUL FOGLIO (#139, seconda tranche)
//
// ── CHE COSA MANCAVA ──
// I nove grafici si inserivano dal pannello Elementi, ma una volta posati erano
// DI PIETRA: cambiare un numero voleva dire cancellare tutto e ricostruire da
// capo, perdendo posizione, misura e ogni ritocco. I dati erano già lì accanto
// al gruppo (`chartData` in JSON_KEYS, messa apposta la prima volta) — mancava
// il posto dove leggerli e riscriverli.
//
// ── PERCHE' STA IN UN FILE SUO E NON DENTRO IL PANNELLO ELEMENTI ──
// Elementi è il catalogo: ci si va per AGGIUNGERE. Qui si viene per cambiare
// QUESTO grafico, e ci si arriva dalla barra in alto, con il grafico
// selezionato, come si fa per «Ritocco» o «Carattere». Sono due domande
// diverse, e mescolarle vorrebbe dire un pannello che a volte parla della
// selezione e a volte del catalogo.
//
// ── ⚠️ LE DUE TRAPPOLE GIA' PAGATE DAL PROGETTO, CHE QUI TORNANO ENTRAMBE ──
// 1. L'oggetto `editor` viene RICOSTRUITO a ogni salvataggio: un effetto che
//    dipende da lui si smonta e si rimonta di continuo, staccando i gestori
//    mentre qualcuno sta lavorando. Le dipendenze sono `[canvas, activeTool]`,
//    e il canvas è lo stesso oggetto per tutta la vita dell'editor.
// 2. Non basta leggere all'apertura: si ascoltano gli EVENTI di selezione,
//    altrimenti selezionare un altro grafico col pannello già aperto non fa
//    niente (difetto vero, trovato in browser sul barcode il 2/8).
//
// ── LE COSE SI APPLICANO SUBITO, TRANNE I DATI ──
// Legenda, assi, etichette e colori cambiano il disegno al primo clic: sono
// scelte reversibili e vederle è metà del lavoro. I DATI no: applicare a ogni
// tasto premuto ridisegnerebbe il grafico su testo scritto a metà e
// riempirebbe la cronologia di passi che nessuno ha voluto. Si validano mentre
// si scrive (l'errore compare e sparisce da solo) e si applicano con
// «Aggiorna», o con Ctrl+Invio per chi sta sulla tastiera.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useMemo, useRef, useState } from "react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { CollapsibleSection } from "@/features/editor/components/collapsible-section";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { useBrandColors } from "@/features/brand/api/use-brand-colors";
import {
  chartDataToText,
  trovaCellaInvalida,
  type ChartCellProblem,
} from "@/features/editor/utils/chart-diagnostics";
import { comeGrafico } from "@/features/editor/utils/chart-object";
import {
  CHART_PALETTE,
  haEtichetteCategoria,
  haEtichetteValore,
  haGriglia,
  haLegenda,
  haTitoliAsse,
  opzioniGrafico,
  parseChartInput,
  slotColori,
  validateChartData,
  type ChartData,
  type ChartDataError,
  type ChartLabels,
  type ChartOptions,
  type ChartType,
} from "@/features/editor/utils/charts";
import type { ActiveTool, Editor } from "@/features/editor/types";

import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";

interface ChartSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const TIPI: { value: ChartType; label: TranslationKey }[] = [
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

// ⚠️ La stessa mappa esiste in `shape-sidebar.tsx`, che è il pannello della
// libreria creativa (voce 138, in mano a un altro lavoro in questo momento):
// non la si tocca da qui. Quando quella voce sarà fusa, le due vanno unite in
// un modulo solo — sono lo stesso contratto scritto due volte, e due copie
// prima o poi divergono.
const ERRORI: Record<ChartDataError, TranslationKey> = {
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

const CELLE: Record<ChartCellProblem["kind"], TranslationKey> = {
  "not-a-number": "chart.edit.err.notANumber",
  "missing-value": "chart.edit.err.missingValue",
  "extra-value": "chart.edit.err.extraValue",
  "empty-label": "chart.edit.err.emptyLabel",
  "unclosed-quote": "chart.edit.err.quote",
  "json-syntax": "chart.edit.err.json",
};

/** Quanti selettori di colore mostrare: oltre, la tavolozza si ripete. */
const MAX_COLORI = 12;

const Interruttore = ({
  etichetta,
  attivo,
  testId,
  onChange,
}: {
  etichetta: string;
  attivo: boolean;
  testId: string;
  onChange: (v: boolean) => void;
}) => (
  <label className="flex items-center justify-between gap-3">
    <span className="text-[14px] font-medium text-foreground">{etichetta}</span>
    <button
      type="button"
      role="switch"
      aria-checked={attivo}
      aria-label={etichetta}
      data-testid={testId}
      onClick={() => onChange(!attivo)}
      className={cn(
        "relative h-6 w-11 shrink-0 rounded-full transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600",
        attivo ? "bg-primary" : "bg-muted-foreground/30",
      )}
    >
      <span
        className={cn(
          "absolute top-0.5 size-5 rounded-full bg-primary-foreground shadow transition-all",
          attivo ? "left-[22px]" : "left-0.5",
        )}
      />
    </button>
  </label>
);

/**
 * Un colore della tavolozza.
 *
 * ⚠️ SI APPLICA ALLA CHIUSURA DEL SELETTORE, NON A OGNI SFUMATURA. Il
 * `onChange` di React su `<input type="color">` è l'evento `input` del DOM, che
 * mentre si trascina nel cerchio dei colori parte decine di volte: ogni volta
 * il grafico si ricostruirebbe e la cronologia si riempirebbe di passi che
 * nessuno ha voluto — «Annulla» dovrebbe essere premuto trenta volte per
 * tornare al colore di prima. L'evento `change` del DOM invece arriva UNA
 * volta, quando la scelta è fatta, e si prende con un ascoltatore vero perché
 * React non lo espone. Il `blur` è la seconda rete: su qualche piattaforma il
 * selettore si chiude senza emettere `change`, e senza di lui il colore
 * scelto resterebbe solo nell'anteprima.
 */
const SceltaColore = ({
  valore,
  etichetta,
  testId,
  onCommit,
}: {
  valore: string;
  etichetta: string;
  testId: string;
  onCommit: (colore: string) => void;
}) => {
  const campo = useRef<HTMLInputElement>(null);
  const commit = useRef(onCommit);
  commit.current = onCommit;
  const attuale = useRef(valore);
  attuale.current = valore;
  const [anteprima, setAnteprima] = useState(valore);
  useEffect(() => setAnteprima(valore), [valore]);
  useEffect(() => {
    const elemento = campo.current;
    if (!elemento) return;
    const conferma = () => {
      if (elemento.value.toLowerCase() === attuale.current.toLowerCase()) return;
      commit.current(elemento.value);
    };
    elemento.addEventListener("change", conferma);
    elemento.addEventListener("blur", conferma);
    return () => {
      elemento.removeEventListener("change", conferma);
      elemento.removeEventListener("blur", conferma);
    };
  }, []);
  return (
    <input
      ref={campo}
      type="color"
      value={anteprima}
      aria-label={etichetta}
      title={etichetta}
      data-testid={testId}
      onChange={(e) => setAnteprima(e.target.value)}
      className="size-11 cursor-pointer rounded-lg border border-border bg-card p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
    />
  );
};

/**
 * Un campo di testo che si applica quando si è finito di scriverlo.
 *
 * Stesso ragionamento del selettore di colori: applicare a ogni tasto premuto
 * ricostruirebbe il grafico lettera per lettera e riempirebbe la cronologia.
 * Si applica uscendo dal campo o premendo Invio, che sono i due modi in cui una
 * persona dice «ho finito».
 */
const CampoTesto = ({
  etichetta,
  valore,
  testId,
  onCommit,
}: {
  etichetta: string;
  valore: string;
  testId: string;
  onCommit: (v: string) => void;
}) => {
  const [bozza, setBozza] = useState(valore);
  useEffect(() => setBozza(valore), [valore]);
  const conferma = () => {
    if (bozza === valore) return;
    onCommit(bozza);
  };
  return (
    <label className="block">
      <span className="mb-1 block text-min font-medium text-foreground">
        {etichetta}
      </span>
      <input
        type="text"
        value={bozza}
        data-testid={testId}
        onChange={(e) => setBozza(e.target.value)}
        onBlur={conferma}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          conferma();
        }}
        className="min-h-11 w-full rounded-xl border border-border bg-card px-3 text-[14px] text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-violet-200"
      />
    </label>
  );
};

export const ChartSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: ChartSidebarProps) => {
  const { t } = useI18n();
  const brandColors = useBrandColors();
  const canvasEditor = editor?.canvas;

  const [presente, setPresente] = useState(false);
  const [tipo, setTipo] = useState<ChartType>("bar");
  const [testo, setTesto] = useState("");
  const [opzioni, setOpzioni] = useState<ChartOptions>(() => opzioniGrafico());
  const [alt, setAlt] = useState("");
  const [errore, setErrore] = useState<ChartDataError | null>(null);
  const [cella, setCella] = useState<ChartCellProblem | null>(null);
  const [aggiornato, setAggiornato] = useState(false);

  // Il contratto delle etichette visibili: il motore non conosce la lingua e
  // non deve inventarla (vedi `charts.ts`). Chi ha `t` gliela passa.
  const etichette: ChartLabels = useMemo(
    () => ({
      categoryName: (n) =>
        t("shapes.charts.categoryName").replace("{n}", String(n)),
      seriesName: (n) => t("shapes.charts.seriesName").replace("{n}", String(n)),
      total: t("shapes.charts.total"),
      chartName: t("shapes.charts.chartName"),
    }),
    [t],
  );
  const etichetteRef = useRef(etichette);
  etichetteRef.current = etichette;

  // ── Lettura del grafico selezionato ────────────────────────────────────────
  // ⚠️ Dipendenze `[canvasEditor, activeTool]`, MAI `editor`: vedi l'intestazione.
  // `ultimo` ricorda QUALE grafico c'era: la fonte dati si ricarica solo quando
  // cambia il grafico, non a ogni ridisegno. Senza, accendere un interruttore
  // dopo aver scritto tre righe nel campo dei dati se le porterebbe via.
  const ultimo = useRef<string | null>(null);
  useEffect(() => {
    if (activeTool !== "chart" || !canvasEditor) {
      setPresente(false);
      return;
    }
    const leggi = () => {
      const attivo = canvasEditor.getActiveObject();
      const grafico = comeGrafico(attivo);
      if (!attivo || !grafico?.chartType || !grafico.chartData) {
        setPresente(false);
        ultimo.current = null;
        return;
      }
      const identita =
        (attivo as unknown as { objectId?: string }).objectId ?? "";
      setPresente(true);
      setTipo(grafico.chartType);
      setOpzioni(opzioniGrafico(grafico.chartOptions));
      setAlt(grafico.altText ?? "");
      if (identita !== ultimo.current) {
        ultimo.current = identita;
        setTesto(chartDataToText(grafico.chartData));
        setErrore(null);
        setCella(null);
        setAggiornato(false);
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

  /** I dati SALVATI accanto al gruppo, cioè quelli che il foglio mostra ora. */
  const datiSulFoglio = (): ChartData | null =>
    comeGrafico(canvasEditor?.getActiveObject())?.chartData ?? null;

  const mostraErrore = (codice: ChartDataError, fonte?: string) => {
    setErrore(codice);
    setCella(fonte === undefined ? null : trovaCellaInvalida(fonte));
    setAggiornato(false);
  };

  /**
   * Il cartello rosso dopo un gesto RIUSCITO che non era «Aggiorna».
   *
   * ⚠️ Non si spegne e basta. Il cartello parla del TESTO NEL CAMPO, e quel
   * testo un interruttore non lo tocca: spegnerlo perché è andata bene un'altra
   * cosa vuol dire dire «a posto» sopra un numero ancora sbagliato, che alla
   * prossima «Aggiorna» ricompare. È il contratto scritto in `applicaAspetto`,
   * e prima era il codice a non rispettarlo.
   *
   * E nemmeno si lascia lì com'era: se il cartello veniva da un TENTATIVO
   * fallito (un radar con due categorie) e adesso il gesto è riuscito, quel
   * motivo non esiste più. Quindi si RICHIEDE al campo com'è messo adesso.
   *
   * Quello che non fa mai è farlo COMPARIRE: chi sta ancora scrivendo non va
   * sgridato: è la stessa regola di `scriviTesto`.
   */
  const riconsideraErrore = (prossimoTipo: ChartType) => {
    if (!errore) return;
    const letto = parseChartInput(prossimoTipo, testo, etichetteRef.current);
    if (letto.ok) {
      setErrore(null);
      setCella(null);
      return;
    }
    setErrore(letto.error);
    setCella(trovaCellaInvalida(testo));
  };

  const applica = async (
    prossimoTipo: ChartType,
    dati: ChartData,
    prossimeOpzioni: ChartOptions,
    /** Solo «Aggiorna» ha appena letto il campo, quindi solo lui lo assolve. */
    vieneDalCampo = false,
  ) => {
    // Si ricontrolla la combinazione PRIMA di chiamare: `updateChart` sa solo
    // dire di no, e un «no» senza motivo davanti a un pannello pieno di
    // controlli è indistinguibile da un pulsante rotto.
    const esito = validateChartData(prossimoTipo, dati, etichetteRef.current);
    if (!esito.ok) {
      mostraErrore(esito.error);
      return false;
    }
    const fatto = await editor?.updateChart({
      type: prossimoTipo,
      data: esito.data,
      options: prossimeOpzioni,
      labels: etichetteRef.current,
      altText: alt,
    });
    if (!fatto) {
      mostraErrore("invalid");
      return false;
    }
    if (vieneDalCampo) {
      setErrore(null);
      setCella(null);
    } else {
      riconsideraErrore(prossimoTipo);
    }
    setTipo(prossimoTipo);
    setOpzioni(prossimeOpzioni);
    setAggiornato(true);
    return true;
  };

  /** «Aggiorna»: prende ciò che c'è nel campo e lo fa diventare il grafico. */
  const applicaDati = async () => {
    const letto = parseChartInput(tipo, testo, etichetteRef.current);
    if (!letto.ok) {
      mostraErrore(letto.error, testo);
      return;
    }
    await applica(tipo, letto.data, opzioni, true);
  };

  /**
   * Un cambio di aspetto (o di tipo) usa i dati CHE IL FOGLIO GIA' MOSTRA.
   *
   * ⚠️ Non quelli scritti nel campo: chi sta accendendo la legenda non sta
   * chiedendo di pubblicare una modifica ai numeri che magari ha lasciato a
   * metà. I due gesti restano separati, e l'eventuale errore sui dati resta
   * dov'è finché non si preme «Aggiorna».
   */
  const applicaAspetto = async (
    patch: Partial<ChartOptions>,
    prossimoTipo = tipo,
  ) => {
    const dati = datiSulFoglio();
    if (!dati) return;
    await applica(prossimoTipo, dati, { ...opzioni, ...patch });
  };

  const scriviTesto = (valore: string) => {
    setTesto(valore);
    setAggiornato(false);
    // L'errore si aggiorna solo se ce n'era uno: far comparire un cartello
    // rosso alla prima lettera scritta è sgridare chi sta ancora scrivendo.
    if (!errore) return;
    const letto = parseChartInput(tipo, valore, etichetteRef.current);
    if (letto.ok) {
      setErrore(null);
      setCella(null);
      return;
    }
    setErrore(letto.error);
    setCella(trovaCellaInvalida(valore));
  };

  const tavolozza = opzioni.palette?.length ? opzioni.palette : CHART_PALETTE;
  const datiCorrenti = presente ? datiSulFoglio() : null;
  const quantiColori = datiCorrenti
    ? Math.min(MAX_COLORI, Math.max(1, slotColori(tipo, datiCorrenti)))
    : 0;
  const brandAttivo =
    brandColors.length > 0 &&
    tavolozza.slice(0, brandColors.length).join() === brandColors.join();

  const messaggioCella = cella
    ? t(CELLE[cella.kind], {
        row: String(cella.row),
        col: String(cella.column),
        cell: cella.kind === "not-a-number" ? cella.cell : "",
      })
    : null;

  return (
    <aside
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-card",
        activeTool === "chart" ? "visible" : "hidden",
      )}
      data-testid="chart-edit-panel"
    >
      <ToolSidebarHeader
        title={t("chart.edit.title")}
        description={t("chart.edit.desc")}
      />
      <ScrollArea>
        {!presente && (
          <p
            data-testid="chart-edit-empty"
            className="p-4 text-[14px] leading-6 text-muted-foreground"
          >
            {t("chart.edit.none")}
          </p>
        )}

        {presente && (
          <div className="space-y-5 p-4 pb-8">
            {/* ── DATI ── */}
            <CollapsibleSection
              id="chart-edit-dati"
              testid="chart-edit-sez-dati"
              title={t("chart.edit.data")}
            >
              <label className="block">
                <span className="sr-only">{t("chart.edit.data")}</span>
                <textarea
                  data-testid="chart-edit-data"
                  value={testo}
                  onChange={(e) => scriviTesto(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      void applicaDati();
                    }
                  }}
                  aria-invalid={errore ? true : undefined}
                  aria-describedby={errore ? "chart-edit-error" : undefined}
                  rows={7}
                  className="w-full resize-y rounded-xl border border-border bg-card p-3 font-mono text-[13px] leading-5 text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-violet-200"
                />
              </label>
              {errore && (
                <p
                  id="chart-edit-error"
                  data-testid="chart-edit-error"
                  data-riga={cella ? String(cella.row) : undefined}
                  data-colonna={cella ? String(cella.column) : undefined}
                  role="alert"
                  aria-live="polite"
                  className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-min font-medium leading-6 text-rose-800"
                >
                  {messaggioCella ?? t(ERRORI[errore])}
                </p>
              )}
              <button
                type="button"
                data-testid="chart-edit-apply"
                onClick={() => void applicaDati()}
                className="min-h-11 w-full rounded-xl bg-primary px-4 text-[14px] font-semibold text-primary-foreground transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
              >
                {t("chart.edit.apply")}
              </button>
              <p className="text-[13px] leading-5 text-muted-foreground">
                {t("chart.edit.dataHint")}
              </p>
            </CollapsibleSection>

            {/* ── TIPO ── */}
            <CollapsibleSection
              id="chart-edit-tipo"
              testid="chart-edit-sez-tipo"
              title={t("chart.edit.type")}
              defaultOpen={false}
              sommario={t(
                TIPI.find(({ value }) => value === tipo)?.label ??
                  "shapes.charts.bar",
              )}
            >
              <div className="grid grid-cols-3 gap-2" data-testid="chart-edit-types">
                {TIPI.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    data-testid={`chart-edit-type-${value}`}
                    aria-pressed={tipo === value}
                    onClick={() => void applicaAspetto({}, value)}
                    className={cn(
                      "min-h-12 rounded-xl border px-2 py-2 text-min font-medium leading-tight transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600",
                      tipo === value
                        ? "border-primary bg-primary font-bold text-primary-foreground"
                        : "border-border bg-card text-foreground hover:border-primary hover:bg-primary/10",
                    )}
                  >
                    {t(label)}
                  </button>
                ))}
              </div>
            </CollapsibleSection>

            {/* ── ASSI ── (solo dove esistono davvero) */}
            {(haGriglia(tipo) || haTitoliAsse(tipo)) && (
              <CollapsibleSection
                id="chart-edit-assi"
                testid="chart-edit-sez-assi"
                title={t("chart.edit.axes")}
                defaultOpen={false}
                sommario={opzioni.axes ? t("chart.edit.on") : t("chart.edit.off")}
              >
                {haGriglia(tipo) && (
                  <Interruttore
                    etichetta={t("chart.edit.axesShow")}
                    attivo={opzioni.axes}
                    testId="chart-edit-axes"
                    onChange={(v) => void applicaAspetto({ axes: v })}
                  />
                )}
                {haTitoliAsse(tipo) && (
                  <>
                    <CampoTesto
                      etichetta={t("chart.edit.axisX")}
                      valore={opzioni.axisX ?? ""}
                      testId="chart-edit-axis-x"
                      onCommit={(v) => void applicaAspetto({ axisX: v })}
                    />
                    <CampoTesto
                      etichetta={t("chart.edit.axisY")}
                      valore={opzioni.axisY ?? ""}
                      testId="chart-edit-axis-y"
                      onCommit={(v) => void applicaAspetto({ axisY: v })}
                    />
                  </>
                )}
              </CollapsibleSection>
            )}

            {/* ── LEGENDA ed ETICHETTE ── */}
            <CollapsibleSection
              id="chart-edit-etichette"
              testid="chart-edit-sez-etichette"
              title={t("chart.edit.labels")}
              defaultOpen={false}
            >
              {haLegenda(tipo) && (
                <Interruttore
                  etichetta={t("chart.edit.legendShow")}
                  attivo={opzioni.legend}
                  testId="chart-edit-legend"
                  onChange={(v) => void applicaAspetto({ legend: v })}
                />
              )}
              {haEtichetteValore(tipo) && (
                <Interruttore
                  etichetta={t("chart.edit.valuesShow")}
                  attivo={opzioni.valueLabels}
                  testId="chart-edit-values"
                  onChange={(v) => void applicaAspetto({ valueLabels: v })}
                />
              )}
              {haEtichetteCategoria(tipo) && (
                <Interruttore
                  etichetta={t("chart.edit.categoriesShow")}
                  attivo={opzioni.categoryLabels}
                  testId="chart-edit-categories"
                  onChange={(v) => void applicaAspetto({ categoryLabels: v })}
                />
              )}
            </CollapsibleSection>

            {/* ── COLORI ── */}
            <CollapsibleSection
              id="chart-edit-colori"
              testid="chart-edit-sez-colori"
              title={t("chart.edit.colors")}
              defaultOpen={false}
            >
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="chart-edit-palette-default"
                  aria-pressed={!opzioni.palette}
                  onClick={() => void applicaAspetto({ palette: undefined })}
                  className={cn(
                    "min-h-11 rounded-xl border px-3 text-min font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600",
                    !opzioni.palette
                      ? "border-primary bg-primary font-bold text-primary-foreground"
                      : "border-border text-foreground hover:border-primary",
                  )}
                >
                  {t("chart.edit.paletteDefault")}
                </button>
                {brandColors.length > 0 && (
                  <button
                    type="button"
                    data-testid="chart-edit-palette-brand"
                    aria-pressed={brandAttivo}
                    onClick={() =>
                      void applicaAspetto({ palette: [...brandColors] })
                    }
                    className={cn(
                      "min-h-11 rounded-xl border px-3 text-min font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600",
                      brandAttivo
                        ? "border-primary bg-primary font-bold text-primary-foreground"
                        : "border-border text-foreground hover:border-primary",
                    )}
                  >
                    {t("chart.edit.paletteBrand")}
                  </button>
                )}
              </div>
              {brandColors.length === 0 && (
                <p className="text-[13px] leading-5 text-muted-foreground">
                  {t("chart.edit.noBrand")}
                </p>
              )}
              <div className="flex flex-wrap gap-2" data-testid="chart-edit-swatches">
                {Array.from({ length: quantiColori }, (_, indice) => (
                  <SceltaColore
                    key={indice}
                    valore={tavolozza[indice % tavolozza.length]}
                    etichetta={t("chart.edit.color", { n: String(indice + 1) })}
                    testId={`chart-edit-color-${indice}`}
                    onCommit={(colore) => {
                      const prossima = Array.from(
                        { length: quantiColori },
                        (_, i) => tavolozza[i % tavolozza.length],
                      );
                      prossima[indice] = colore;
                      void applicaAspetto({ palette: prossima });
                    }}
                  />
                ))}
              </div>
              {datiCorrenti && slotColori(tipo, datiCorrenti) > MAX_COLORI && (
                <p className="text-[13px] leading-5 text-muted-foreground">
                  {t("chart.edit.colorsMore", { n: String(MAX_COLORI) })}
                </p>
              )}
            </CollapsibleSection>

            {/* ── TESTO ACCESSIBILE ── */}
            <CollapsibleSection
              id="chart-edit-alt"
              testid="chart-edit-sez-alt"
              title={t("chart.edit.alt")}
              defaultOpen={false}
            >
              <textarea
                data-testid="chart-edit-alt"
                value={alt}
                rows={3}
                onChange={(e) => setAlt(e.target.value)}
                onBlur={(e) => {
                  const attivo = canvasEditor?.getActiveObject();
                  if (!comeGrafico(attivo) || !attivo) return;
                  // Il testo alternativo è una PROPRIETA', non un disegno: si
                  // scrive sull'oggetto senza ricostruire niente. Ricostruire
                  // per una descrizione vorrebbe dire rifare il grafico ogni
                  // volta che si esce dal campo.
                  (attivo as unknown as { altText?: string }).altText =
                    e.target.value.trim() || undefined;
                  editor?.save();
                }}
                aria-label={t("chart.edit.alt")}
                className="w-full resize-y rounded-xl border border-border bg-card p-3 text-min leading-6 text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-violet-200"
              />
              <p className="text-[13px] leading-5 text-muted-foreground">
                {t("chart.edit.altHint")}
              </p>
            </CollapsibleSection>

            {/* Conferma annunciata anche a chi non vede il foglio. */}
            <p
              role="status"
              aria-live="polite"
              data-testid="chart-edit-done"
              className="min-h-5 text-min font-medium leading-5 text-emerald-800"
            >
              {aggiornato ? t("chart.edit.done") : ""}
            </p>
          </div>
        )}
      </ScrollArea>
      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
