"use client";

// ─────────────────────────────────────────────────────────────────────────────
// MODIFICARE UNA TABELLA GIA' SUL FOGLIO (voce 154, terza tranche)
//
// ── CHE COSA MANCAVA ──
// La tabella si inseriva dal pannello Elementi e poi era DI PIETRA: aggiungere
// una riga, correggere una cella o unire due intestazioni voleva dire
// cancellare tutto e rifare da capo, perdendo posizione, misura e ogni ritocco.
// I dati erano già lì accanto al gruppo (`tabella` in JSON_KEYS, messa apposta
// nella seconda tranche) — mancava il posto dove leggerli e riscriverli. È la
// stessa storia dei grafici (#139), e la cura è la stessa.
//
// ── ⚠️ LE TRE TRAPPOLE GIA' PAGATE DAL PROGETTO, CHE QUI TORNANO TUTTE ──
// 1. L'oggetto `editor` viene RICOSTRUITO a ogni salvataggio: un effetto che
//    dipende da lui si smonta e si rimonta di continuo, staccando i gestori
//    mentre qualcuno sta lavorando. Le dipendenze sono `[canvas, activeTool]`.
// 2. Non basta leggere all'apertura: si ascoltano gli EVENTI di selezione,
//    altrimenti selezionare un'altra tabella col pannello già aperto non fa
//    niente (difetto vero, trovato in browser sul barcode il 2/8).
// 3. Il campo dei dati NON si ricarica a ogni ridisegno, solo quando cambia la
//    TABELLA o quando l'ha cambiata un pulsante di questo pannello: chi ha
//    scritto tre righe e poi preme «Aggiungi riga» non deve ritrovarsele
//    buttate via.
//
// ── COSA SI APPLICA SUBITO E COSA NO ──
// Struttura, unioni, allineamenti, intestazioni e tema cambiano il disegno al
// primo clic: sono gesti reversibili, e vederli è metà del lavoro. I DATI del
// campo di testo no: applicarli a ogni tasto premuto ridisegnerebbe la tabella
// su testo scritto a metà e riempirebbe la cronologia di passi che nessuno ha
// voluto. Si applicano con «Aggiorna la tabella», o con Ctrl+Invio.
//
// ── LA MAPPA DELLE CELLE E' FATTA DI BLOCCHI, NON DI TESTO ──
// Serve un modo di dire «questa cella»: una griglia di 12×30 caselle con
// dentro il testo vorrebbe dire micro-testo illeggibile, cioè il difetto che
// la regola 4 di CLAUDE.md vieta. Quindi le caselle sono blocchi muti con un
// `aria-label` che dice riga e colonna, e il testo della cella scelta si
// scrive in un campo vero, a 14px, sotto la mappa.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useMemo, useRef, useState } from "react";

import { ScrollArea } from "@/components/ui/scroll-area";
import { CollapsibleSection } from "@/features/editor/components/collapsible-section";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { useBrandColors } from "@/features/brand/api/use-brand-colors";
import {
  ancoreTabella,
  descriviTabella,
  tabellaInCSV,
  type AllineamentoCella,
  type StileTabella,
  type TabellaV1,
} from "@/features/editor/tables-modello";
import {
  STILE_PREDEFINITO,
  TEMI_TABELLA,
  stileDaBrandKit,
} from "@/features/editor/tables-stili";
import {
  aggiungiColonna,
  aggiungiRiga,
  allineaCella,
  allineaColonna,
  applicaStile,
  dividi,
  eliminaColonna,
  eliminaRiga,
  impostaIntestazioneColonna,
  impostaIntestazioneRiga,
  impostaTesto,
  sostituisciDati,
  unisciDestra,
  unisciSotto,
  MAX_COLONNE,
  MAX_RIGHE,
} from "@/features/editor/tables-operazioni";
import { comeTabella } from "@/features/editor/utils/table-object";
import type { ActiveTool, Editor } from "@/features/editor/types";

import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";

interface TableSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const ALLINEAMENTI: { valore: AllineamentoCella; etichetta: TranslationKey }[] = [
  { valore: "sinistra", etichetta: "table.allinea.sinistra" },
  { valore: "centro", etichetta: "table.allinea.centro" },
  { valore: "destra", etichetta: "table.allinea.destra" },
];

const BORDI: { valore: StileTabella["bordi"]; etichetta: TranslationKey }[] = [
  { valore: "tutti", etichetta: "table.bordi.tutti" },
  { valore: "orizzontali", etichetta: "table.bordi.orizzontali" },
  { valore: "nessuno", etichetta: "table.bordi.nessuno" },
];

/** Il testo del campo dati: TSV, perché è quello che si incolla da un foglio. */
const testoDaTabella = (t: TabellaV1) => tabellaInCSV(t, "\t");

const PULSANTE =
  "min-h-11 rounded-xl border border-border bg-card px-3 text-[14px] font-medium text-foreground transition hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600 disabled:cursor-not-allowed disabled:opacity-50";

export const TableSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: TableSidebarProps) => {
  const { t } = useI18n();
  const brandColors = useBrandColors();
  const canvasEditor = editor?.canvas;

  const [tabella, setTabella] = useState<TabellaV1 | null>(null);
  const [testo, setTesto] = useState("");
  const [scritto, setScritto] = useState(false);
  const [riga, setRiga] = useState(0);
  const [colonna, setColonna] = useState(0);
  const [avviso, setAvviso] = useState<string | null>(null);
  const [errore, setErrore] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Lettura della tabella selezionata ─────────────────────────────────────
  // ⚠️ Dipendenze `[canvasEditor, activeTool]`, MAI `editor`: vedi l'intestazione.
  const ultimo = useRef<string | null>(null);
  useEffect(() => {
    if (activeTool !== "table" || !canvasEditor) {
      setTabella(null);
      return;
    }
    const leggi = () => {
      const attivo = canvasEditor.getActiveObject();
      const porta = comeTabella(attivo);
      if (!attivo || !porta) {
        setTabella(null);
        ultimo.current = null;
        return;
      }
      const identita = (attivo as unknown as { objectId?: string }).objectId ?? "";
      setTabella(porta.tabella);
      if (identita !== ultimo.current) {
        ultimo.current = identita;
        setTesto(testoDaTabella(porta.tabella));
        setScritto(false);
        setRiga(0);
        setColonna(0);
        setAvviso(null);
        setErrore(false);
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

  const ancore = useMemo(() => (tabella ? ancoreTabella(tabella) : []), [tabella]);
  const scelta = useMemo(
    () =>
      ancore.find(
        (a) =>
          riga >= a.riga &&
          riga < a.riga + a.rowspan &&
          colonna >= a.colonna &&
          colonna < a.colonna + a.colspan,
      ),
    [ancore, riga, colonna],
  );
  const stile = tabella?.stile ?? STILE_PREDEFINITO;

  /**
   * Manda al foglio la tabella nuova.
   *
   * Il campo dei dati si riallinea SOLO se non c'è testo scritto a mano che
   * aspetta: chi sta scrivendo non deve vedersi il campo riscritto sotto le
   * dita perché ha premuto «Aggiungi colonna».
   */
  const applica = async (prossima: TabellaV1, riallineaIlCampo = true) => {
    if (prossima === tabella) return false;
    const fatto = await editor?.updateTable(prossima);
    if (!fatto) return false;
    setTabella(prossima);
    if (riallineaIlCampo && !scritto) setTesto(testoDaTabella(prossima));
    return true;
  };

  /** «Aggiorna»: prende ciò che c'è nel campo e lo fa diventare la tabella. */
  const applicaDati = async (sorgente = testo) => {
    if (!tabella) return;
    const esito = sostituisciDati(tabella, sorgente);
    if (!esito) {
      setErrore(true);
      setAvviso(null);
      return;
    }
    setErrore(false);
    const fatto = await applica(esito.tabella, false);
    if (!fatto) return;
    setTesto(testoDaTabella(esito.tabella));
    setScritto(false);
    setRiga(Math.min(riga, esito.righe - 1));
    setColonna(Math.min(colonna, esito.colonne - 1));
    const tagliato = esito.righeTagliate > 0 || esito.colonneTagliate > 0;
    setAvviso(
      t(tagliato ? "table.dati.tagliato" : "table.dati.importato", {
        righe: String(esito.righe),
        colonne: String(esito.colonne),
      }),
    );
  };

  const leggiFile = (file: File | undefined) => {
    if (!file) return;
    const lettore = new FileReader();
    lettore.onload = () => void applicaDati(String(lettore.result ?? ""));
    lettore.readAsText(file);
  };

  const larghezzaMappa = tabella ? Math.min(tabella.colonne.length, MAX_COLONNE) : 0;

  return (
    <aside
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-card",
        activeTool === "table" ? "visible" : "hidden",
      )}
      data-testid="table-edit-panel"
    >
      {/* ⚠️ La descrizione NON passa dall'intestazione condivisa, e non è un
          capriccio: `ToolSidebarHeader` la scrive in `text-xs`, che su telefono
          — dove la radice sta a 17px — misura **12,75px**. È micro-testo, cioè
          la cosa che la regola 4 vieta, e l'ha trovata la sonda di
          `smoke-tabelle-vive.mjs` contando i corpi veri del pannello. Il
          difetto è dell'intestazione condivisa da 35 pannelli e non di questa
          voce, quindi qui non si tocca: si scrive la descrizione dentro il
          corpo, a 14px, dove c'è anche lo spazio per leggerla (l'intestazione
          è alta 68px fissi e una frase di due righe le esce comunque fuori). */}
      <ToolSidebarHeader title={t("table.edit.title")} />
      <ScrollArea>
        <p className="border-b px-4 py-3 text-[14px] leading-6 text-muted-foreground">
          {t("table.edit.desc")}
        </p>
        {!tabella && (
          <p
            data-testid="table-edit-empty"
            className="p-4 text-[14px] leading-6 text-muted-foreground"
          >
            {t("table.edit.none")}
          </p>
        )}

        {tabella && (
          <div className="space-y-5 p-4 pb-8">
            {/* ── RIGHE E COLONNE ── */}
            <CollapsibleSection
              id="table-edit-struttura"
              testid="table-edit-sez-struttura"
              title={t("table.struttura")}
            >
              <p data-testid="table-misura" className="text-[13px] leading-5 text-muted-foreground">
                {t("table.misura", {
                  righe: String(tabella.righe.length),
                  colonne: String(tabella.colonne.length),
                })}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="table-riga-aggiungi"
                  disabled={tabella.righe.length >= MAX_RIGHE}
                  onClick={() => void applica(aggiungiRiga(tabella, riga))}
                  className={PULSANTE}
                >
                  {t("table.riga.aggiungi")}
                </button>
                <button
                  type="button"
                  data-testid="table-riga-togli"
                  disabled={tabella.righe.length <= 1}
                  onClick={() => {
                    setRiga(Math.max(0, Math.min(riga, tabella.righe.length - 2)));
                    void applica(eliminaRiga(tabella, riga));
                  }}
                  className={PULSANTE}
                >
                  {t("table.riga.togli")}
                </button>
                <button
                  type="button"
                  data-testid="table-colonna-aggiungi"
                  disabled={tabella.colonne.length >= MAX_COLONNE}
                  onClick={() => void applica(aggiungiColonna(tabella, colonna))}
                  className={PULSANTE}
                >
                  {t("table.colonna.aggiungi")}
                </button>
                <button
                  type="button"
                  data-testid="table-colonna-togli"
                  disabled={tabella.colonne.length <= 1}
                  onClick={() => {
                    setColonna(Math.max(0, Math.min(colonna, tabella.colonne.length - 2)));
                    void applica(eliminaColonna(tabella, colonna));
                  }}
                  className={PULSANTE}
                >
                  {t("table.colonna.togli")}
                </button>
              </div>
            </CollapsibleSection>

            {/* ── LA CELLA SCELTA ── */}
            <CollapsibleSection
              id="table-edit-cella"
              testid="table-edit-sez-cella"
              title={t("table.cella")}
            >
              {/* La mappa: blocchi muti, niente micro-testo. Chi non vede lo
                  schermo naviga con l'etichetta di ogni casella. */}
              <div
                role="group"
                aria-label={t("table.cella")}
                data-testid="table-mappa"
                className="grid gap-[3px] rounded-xl border border-border bg-muted/40 p-2"
                style={{ gridTemplateColumns: `repeat(${larghezzaMappa}, minmax(0, 1fr))` }}
              >
                {ancore.map((a) => {
                  const attiva = scelta?.id === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      data-testid={`table-cella-${a.riga}-${a.colonna}`}
                      aria-pressed={attiva}
                      aria-label={`${t("table.cella.riga")} ${a.riga + 1}, ${t(
                        "table.cella.colonna",
                      )} ${a.colonna + 1}`}
                      onClick={() => {
                        setRiga(a.riga);
                        setColonna(a.colonna);
                      }}
                      style={{
                        gridColumn: `${a.colonna + 1} / span ${a.colspan}`,
                        gridRow: `${a.riga + 1} / span ${a.rowspan}`,
                      }}
                      className={cn(
                        "h-7 rounded-md border transition",
                        a.intestazione ? "bg-violet-200" : "bg-card",
                        attiva
                          ? "border-violet-600 ring-2 ring-violet-400"
                          : "border-border hover:border-violet-400",
                      )}
                    />
                  );
                })}
              </div>

              <label className="mt-3 block">
                <span className="mb-1 block text-[13px] font-medium text-muted-foreground">
                  {t("table.cella.testo")} — {t("table.cella.riga")} {riga + 1},{" "}
                  {t("table.cella.colonna")} {colonna + 1}
                </span>
                <input
                  type="text"
                  data-testid="table-cella-testo"
                  value={scelta?.testo ?? ""}
                  onChange={(e) => void applica(impostaTesto(tabella, riga, colonna, e.target.value))}
                  className="min-h-11 w-full rounded-xl border border-border bg-card px-3 text-[14px] text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-violet-200"
                />
              </label>

              <div className="mt-2 grid grid-cols-3 gap-2">
                <button
                  type="button"
                  data-testid="table-unisci-destra"
                  onClick={() => void applica(unisciDestra(tabella, riga, colonna))}
                  className={PULSANTE}
                >
                  {t("table.unisci.destra")}
                </button>
                <button
                  type="button"
                  data-testid="table-unisci-sotto"
                  onClick={() => void applica(unisciSotto(tabella, riga, colonna))}
                  className={PULSANTE}
                >
                  {t("table.unisci.sotto")}
                </button>
                <button
                  type="button"
                  data-testid="table-dividi"
                  disabled={!scelta || (scelta.colspan === 1 && scelta.rowspan === 1)}
                  onClick={() => void applica(dividi(tabella, riga, colonna))}
                  className={PULSANTE}
                >
                  {t("table.dividi")}
                </button>
              </div>

              <p className="mt-3 text-[13px] font-medium text-muted-foreground">
                {t("table.allinea")}
              </p>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {ALLINEAMENTI.map(({ valore, etichetta }) => (
                  <button
                    key={valore}
                    type="button"
                    data-testid={`table-allinea-${valore}`}
                    aria-pressed={(scelta?.allineamento ?? "sinistra") === valore}
                    onClick={() => void applica(allineaCella(tabella, riga, colonna, valore))}
                    className={cn(
                      PULSANTE,
                      (scelta?.allineamento ?? "sinistra") === valore &&
                        "border-violet-600 bg-violet-50 text-violet-900",
                    )}
                  >
                    {t(etichetta)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                data-testid="table-allinea-colonna"
                onClick={() =>
                  void applica(
                    allineaColonna(tabella, colonna, scelta?.allineamento ?? "sinistra"),
                  )
                }
                className={cn(PULSANTE, "mt-2 w-full")}
              >
                {t("table.allinea.colonna")}
              </button>
            </CollapsibleSection>

            {/* ── INTESTAZIONI ── */}
            <CollapsibleSection
              id="table-edit-intestazioni"
              testid="table-edit-sez-intestazioni"
              title={t("table.intestazioni")}
            >
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="table-intestazione-riga"
                  aria-pressed={tabella.righe[0]?.intestazione ?? false}
                  onClick={() =>
                    void applica(
                      impostaIntestazioneRiga(tabella, !(tabella.righe[0]?.intestazione ?? false)),
                    )
                  }
                  className={cn(
                    PULSANTE,
                    tabella.righe[0]?.intestazione && "border-violet-600 bg-violet-50 text-violet-900",
                  )}
                >
                  {t("table.intestazione.riga")}
                </button>
                <button
                  type="button"
                  data-testid="table-intestazione-colonna"
                  aria-pressed={tabella.colonne[0]?.intestazione ?? false}
                  onClick={() =>
                    void applica(
                      impostaIntestazioneColonna(
                        tabella,
                        !(tabella.colonne[0]?.intestazione ?? false),
                      ),
                    )
                  }
                  className={cn(
                    PULSANTE,
                    tabella.colonne[0]?.intestazione &&
                      "border-violet-600 bg-violet-50 text-violet-900",
                  )}
                >
                  {t("table.intestazione.colonna")}
                </button>
              </div>
              <p className="mt-2 text-[13px] leading-5 text-muted-foreground">
                {t("table.intestazione.perche")}
              </p>
              <p
                data-testid="table-descrizione"
                className="mt-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-[13px] leading-5 text-foreground"
              >
                <span className="font-medium">{t("table.descrizione")}:</span>{" "}
                {descriviTabella(tabella)}
              </p>
            </CollapsibleSection>

            {/* ── ASPETTO ── */}
            <CollapsibleSection
              id="table-edit-aspetto"
              testid="table-edit-sez-aspetto"
              title={t("table.aspetto")}
            >
              <div className="grid grid-cols-2 gap-2">
                {TEMI_TABELLA.map((tema) => (
                  <button
                    key={tema.id}
                    type="button"
                    data-testid={`table-tema-${tema.id}`}
                    onClick={() => void applica(applicaStile(tabella, tema.stile))}
                    className={cn(
                      PULSANTE,
                      "flex items-center gap-2",
                      stile.intestazioneSfondo === tema.stile.intestazioneSfondo &&
                        "border-violet-600 bg-violet-50 text-violet-900",
                    )}
                  >
                    <span
                      aria-hidden
                      className="size-4 shrink-0 rounded border border-black/10"
                      style={{ background: tema.stile.intestazioneSfondo }}
                    />
                    {t(tema.nomeChiave as TranslationKey)}
                  </button>
                ))}
              </div>
              <button
                type="button"
                data-testid="table-brand"
                disabled={brandColors.length === 0}
                onClick={() => void applica(applicaStile(tabella, stileDaBrandKit(brandColors)))}
                className={cn(PULSANTE, "mt-2 w-full")}
              >
                {t("table.brand")}
              </button>
              {brandColors.length === 0 && (
                <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
                  {t("table.brand.vuoto")}
                </p>
              )}

              <button
                type="button"
                data-testid="table-zebra"
                aria-pressed={stile.zebra}
                onClick={() => void applica(applicaStile(tabella, { ...stile, zebra: !stile.zebra }))}
                className={cn(
                  PULSANTE,
                  "mt-2 w-full",
                  stile.zebra && "border-violet-600 bg-violet-50 text-violet-900",
                )}
              >
                {t("table.zebra")}
              </button>

              <p className="mt-3 text-[13px] font-medium text-muted-foreground">{t("table.bordi")}</p>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {BORDI.map(({ valore, etichetta }) => (
                  <button
                    key={valore}
                    type="button"
                    data-testid={`table-bordi-${valore}`}
                    aria-pressed={stile.bordi === valore}
                    onClick={() => void applica(applicaStile(tabella, { ...stile, bordi: valore }))}
                    className={cn(
                      PULSANTE,
                      stile.bordi === valore && "border-violet-600 bg-violet-50 text-violet-900",
                    )}
                  >
                    {t(etichetta)}
                  </button>
                ))}
              </div>
            </CollapsibleSection>

            {/* ── DATI, CSV E TSV ── */}
            <CollapsibleSection
              id="table-edit-dati"
              testid="table-edit-sez-dati"
              title={t("table.dati")}
            >
              <p className="text-[13px] leading-5 text-muted-foreground">{t("table.dati.hint")}</p>
              <label className="mt-2 block">
                <span className="sr-only">{t("table.dati")}</span>
                <textarea
                  data-testid="table-dati"
                  value={testo}
                  onChange={(e) => {
                    setTesto(e.target.value);
                    setScritto(true);
                    setErrore(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                      e.preventDefault();
                      void applicaDati();
                    }
                  }}
                  aria-invalid={errore ? true : undefined}
                  rows={6}
                  className="w-full resize-y rounded-xl border border-border bg-card p-3 font-mono text-[13px] leading-5 text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-violet-200"
                />
              </label>
              {errore && (
                <p
                  data-testid="table-dati-errore"
                  role="alert"
                  className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-[13px] font-medium leading-5 text-rose-800"
                >
                  {t("table.dati.errore")}
                </p>
              )}
              {avviso && !errore && (
                <p
                  data-testid="table-dati-avviso"
                  aria-live="polite"
                  className="rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-[13px] font-medium leading-5 text-emerald-900"
                >
                  {avviso}
                </p>
              )}
              <button
                type="button"
                data-testid="table-dati-applica"
                onClick={() => void applicaDati()}
                className="mt-2 min-h-11 w-full rounded-xl bg-primary px-4 text-[14px] font-semibold text-primary-foreground transition hover:brightness-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
              >
                {t("table.dati.applica")}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,.tsv,.txt,text/csv,text/plain"
                data-testid="table-file"
                className="hidden"
                onChange={(e) => {
                  leggiFile(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                data-testid="table-importa"
                onClick={() => fileRef.current?.click()}
                className={cn(PULSANTE, "mt-2 w-full")}
              >
                {t("table.dati.importa")}
              </button>
            </CollapsibleSection>

            <button
              type="button"
              data-testid="table-edit-close"
              onClick={() => onChangeActiveTool("select")}
              className={cn(PULSANTE, "w-full")}
            >
              {t("common.close")}
            </button>
          </div>
        )}
      </ScrollArea>
    </aside>
  );
};
