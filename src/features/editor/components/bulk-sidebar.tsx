"use client";

import { enBulk } from "@/lib/i18n/en-bulk";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enBulk);

// ─────────────────────────────────────────────────────────────────────────────
// CREAZIONE IN BLOCCO — pannello (26/7, blocco B2 dell'analisi).
//
// Tre passi numerati, e si vede subito a che punto si è. Non è decorazione: la
// creazione in blocco è la funzione che più facilmente finisce con «ho caricato
// il file e non è successo niente», perché il passo che manca è quasi sempre il
// PRIMO — i segnaposto nel disegno — e non lo si scopre guardando il pannello.
//
// Per questo i segnaposto trovati si mostrano **prima** di chiedere il file: se
// l'elenco è vuoto lo si sa adesso, non dopo aver esportato un CSV da Excel.
//
// E si dice sempre che cosa succederà PRIMA di farlo: quante pagine, quante
// restano fuori, quali colonne mancano. Duecento grafiche sono un'operazione
// che uno vuole poter guardare in faccia prima di lanciarla.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useMemo, useRef, useState } from "react";
import { FileSpreadsheet, FileDown, Copy, Loader2 } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { bloccaInDemo } from "@/features/editor/utils/demo-blocco";
import { type FormatoSerie } from "@/features/editor/utils/editor-bulk";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import {
  BULK_MAX,
  bulkPlan,
  parseCsv,
  type CsvTable,
} from "@/features/editor/utils/csv-bulk";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import dynamic from "next/dynamic";

const CampaignPanel = dynamic(() => import("./campaign-panel").then((m) => m.CampaignPanel));

interface Props {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

/** Nome del file: la prima colonna, ripulita, o un numero se non serve. */
const nomeFile = (row: readonly string[], index: number): string => {
  const grezzo = (row[0] ?? "").trim().replace(/[^\p{L}\p{N} _-]/gu, "");
  const numero = String(index + 1).padStart(3, "0");
  return grezzo ? `${numero}-${grezzo.slice(0, 40)}` : numero;
};

export const BulkSidebar = ({ editor, activeTool, onChangeActiveTool }: Props) => {
  const { t } = useI18n();
  const [table, setTable] = useState<CsvTable | null>(null);
  const [avanzamento, setAvanzamento] = useState<{ fatte: number; totale: number } | null>(null);
  const [esito, setEsito] = useState<string | null>(null);
  // Voce 266: formato dei file dello zip e anteprima della prima riga.
  const [formato, setFormato] = useState<FormatoSerie>("png");
  const [anteprima, setAnteprima] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const attivo = activeTool === "bulk";

  const segnaposto = useMemo(
    // Si rileggono ogni volta che il pannello si ridisegna: chi aggiunge un
    // `{{prezzo}}` al disegno deve vederlo comparire qui senza riaprire nulla.
    () => (attivo ? (editor?.getBulkPlaceholders() ?? []) : []),
    [attivo, editor],
  );

  const posti = editor?.getFreePageSlots() ?? 0;
  const piano = table ? bulkPlan(table, segnaposto) : null;

  // L'anteprima segue il foglio caricato: si genera quando cambia, e una
  // richiesta più vecchia di quella già servita non arriva a sovrascriverla.
  useEffect(() => {
    if (!table || !attivo || !editor?.bulkPreview) {
      setAnteprima(null);
      return;
    }
    let vivo = true;
    editor
      .bulkPreview(table)
      .then((url) => {
        if (vivo) setAnteprima(url);
      })
      .catch(() => {
        if (vivo) setAnteprima(null);
      });
    return () => {
      vivo = false;
    };
  }, [table, attivo, editor]);

  const onPickFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setEsito(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setTable(parseCsv(reader.result));
    };
    // UTF-8 esplicito: senza, un file salvato da Excel arriva con gli accenti
    // rotti e il difetto sembra nostro.
    reader.readAsText(file, "utf-8");
  };

  const creaPagine = () => {
    if (!editor || !table) return;
    setEsito(t("bulk.donePages", { n: String(editor.bulkPages(table)) }));
  };

  const scaricaZip = async () => {
    if (!editor || !table) return;
    // ⚠️ Anche qui prima del lavoro: `bulkZip` genera fino a `BULK_MAX`
    // immagini una per una. In demo si ferma all'ingresso.
    // ⛔ `creaPagine` qui sopra NON si tocca: crea pagine DENTRO il foglio,
    // non produce niente che esca — ed e' esattamente il genere di cosa
    // che in demo deve continuare a funzionare.
    if (bloccaInDemo("esporta")) return;
    setAvanzamento({ fatte: 0, totale: Math.min(table.rows.length, BULK_MAX) });
    const blob = await editor.bulkZip(
      table,
      nomeFile,
      (fatte, totale) => setAvanzamento({ fatte, totale }),
      formato,
    );
    setAvanzamento(null);
    if (!blob) {
      setEsito(t("bulk.failed"));
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "immaginia-blocco.zip";
    a.click();
    URL.revokeObjectURL(url);
    setEsito(t("bulk.doneZip", { n: String(piano?.count ?? 0) }));
  };

  const occupato = avanzamento !== null;

  return (
    <aside
      data-testid="bulk-sidebar"
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-card",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader title={t("bulk.title")} description={t("bulk.desc")} />

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* ── Passo 1: i segnaposto ── */}
        <section>
          <h3 className="text-nota font-semibold text-foreground">{t("bulk.step1")}</h3>
          <p className="mt-1 text-min leading-6 text-muted-foreground">{t("bulk.step1.hint")}</p>
          {segnaposto.length ? (
            <p className="mt-2 text-min text-foreground" data-testid="bulk-placeholders">
              {t("bulk.found")}{" "}
              {segnaposto.map((nome) => (
                <code
                  key={nome}
                  className="mr-1 rounded bg-muted px-1.5 py-0.5 text-[13px] text-foreground"
                >
                  {`{{${nome}}}`}
                </code>
              ))}
            </p>
          ) : (
            <p
              className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-min leading-6 text-amber-900"
              data-testid="bulk-no-placeholders"
            >
              {t("bulk.none")}
            </p>
          )}
        </section>

        {/* ── Passo 2: il file ── */}
        <section>
          <h3 className="text-nota font-semibold text-foreground">{t("bulk.step2")}</h3>
          {/* ⚠️ Il testid sta sull'INPUT, non solo sul pulsante che lo apre:
              `bulk-pick` è un `<button>` che fa `fileRef.current.click()`, e
              una prova che gli mandasse un file non troverebbe nessun campo
              dove metterlo. Il nome stabile serve a chi deve caricare un CSV
              senza aprire la finestra di sistema. */}
          <input
            ref={fileRef}
            data-testid="bulk-file"
            type="file"
            accept=".csv,text/csv,text/plain"
            className="hidden"
            onChange={onPickFile}
          />
          <button
            type="button"
            data-testid="bulk-pick"
            onClick={() => fileRef.current?.click()}
            className="mt-2 flex w-full items-start gap-3 rounded-xl border border-border p-3 text-left transition hover:bg-muted"
          >
            <FileSpreadsheet className="mt-0.5 size-5 shrink-0 text-marchio-testo" aria-hidden="true" />
            <span>
              <span className="block text-[15px] font-medium">{t("bulk.pick")}</span>
              <span className="text-[13px] leading-5 text-muted-foreground">{t("bulk.pick.hint")}</span>
            </span>
          </button>

          {table && piano && (
            <div className="mt-2 space-y-2" data-testid="bulk-summary">
              <p className="text-min text-foreground">
                {t("bulk.loaded", {
                  rows: String(table.rows.length),
                  cols: String(table.headers.length),
                })}
              </p>
              {/* Voce 266: il tetto si dichiara SEMPRE, non solo quando il
                  file lo supera — «quante usciranno» va detto prima, non
                  scoperto dal conteggio a fine lavoro. */}
              <p className="text-min text-muted-foreground" data-testid="bulk-plan">
                {t("bulk.plan", {
                  n: String(piano.count),
                  max: String(BULK_MAX),
                })}
              </p>
              {piano.skipped > 0 && (
                <p className="text-min leading-6 text-amber-800">
                  {t("bulk.limit", { rows: String(table.rows.length), max: String(BULK_MAX) })}
                </p>
              )}
              {piano.missing.length > 0 && (
                <p
                  data-testid="bulk-missing"
                  className="rounded-lg bg-amber-50 px-3 py-2 text-min leading-6 text-amber-900"
                >
                  {t("bulk.missing", { names: piano.missing.join(", ") })}
                </p>
              )}
            </div>
          )}

          {/* ── Voce 266: l'anteprima della PRIMA riga ──
              Duecento file sbagliati per un segnaposto fuori posto sono
              duecento file da buttare. Si guarda la prima prima di generare. */}
          {table && anteprima && (
            <figure className="mt-2" data-testid="bulk-preview-box">
              <figcaption className="text-min font-medium text-foreground">
                {t("bulk.preview")}
              </figcaption>
              {/* L'anteprima va in background-image, non in <img>: è un data
                  URL generato al volo e in questo modo il tetto di righe non
                  paga un'altra disabilitazione di ESLint. */}
              <div
                data-testid="bulk-preview"
                role="img"
                aria-label={t("bulk.preview.alt")}
                className="mt-1 h-48 w-full max-w-full rounded-lg border border-border bg-muted bg-cover bg-center bg-no-repeat"
                style={{ backgroundImage: `url(${anteprima})` }}
              />
            </figure>
          )}
        </section>

        {/* ── Passo 3: come le vuoi ── */}
        {table && (
          <section>
            <h3 className="text-nota font-semibold text-foreground">{t("bulk.step3")}</h3>
            <button
              type="button"
              data-testid="bulk-as-pages"
              disabled={occupato || posti === 0}
              onClick={creaPagine}
              className="mt-2 flex w-full items-start gap-3 rounded-xl border border-primary/50 bg-primary/5 p-3 text-left transition hover:bg-primary/10 disabled:opacity-50"
            >
              <Copy className="mt-0.5 size-5 shrink-0 text-marchio-testo" aria-hidden="true" />
              <span>
                <span className="block text-[15px] font-medium">{t("bulk.asPages")}</span>
                <span className="text-[13px] leading-5 text-muted-foreground">
                  {t("bulk.asPages.hint", { free: String(posti) })}
                </span>
              </span>
            </button>

            {/* Voce 266: il formato dei file dello zip si sceglie, non si
                subisce — PNG per il web, PDF per chi manda in stampa. */}
            <div
              className="mt-2 flex gap-2"
              role="group"
              aria-label={t("bulk.format")}
              data-testid="bulk-format"
            >
              {(
                [
                  ["png", "bulk-format-png"],
                  ["pdf", "bulk-format-pdf"],
                ] as const
              ).map(([valore, testid]) => (
                <button
                  key={valore}
                  type="button"
                  data-testid={testid}
                  aria-pressed={formato === valore}
                  disabled={occupato}
                  onClick={() => setFormato(valore)}
                  className={cn(
                    "flex-1 rounded-lg border px-3 py-2 text-[13px] font-medium transition",
                    formato === valore
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  {t(valore === "png" ? "bulk.format.png" : "bulk.format.pdf")}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="bulk-as-zip"
              disabled={occupato}
              onClick={scaricaZip}
              className="mt-2 flex w-full items-start gap-3 rounded-xl border border-border p-3 text-left transition hover:bg-muted disabled:opacity-50"
            >
              <FileDown className="mt-0.5 size-5 shrink-0 text-marchio-testo" aria-hidden="true" />
              <span>
                <span className="block text-[15px] font-medium">{t("bulk.asZip")}</span>
                <span className="text-[13px] leading-5 text-muted-foreground">
                  {formato === "pdf" ? t("bulk.asZip.hint.pdf") : t("bulk.asZip.hint")}
                </span>
              </span>
            </button>
          </section>
        )}

        {attivo && table && editor && <CampaignPanel editor={editor} table={table} />}

        {avanzamento && (
          <p
            data-testid="bulk-progress"
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-[14px] text-foreground"
          >
            <Loader2 className="size-4 animate-spin text-marchio-testo" aria-hidden="true" />
            {t("bulk.working", {
              done: String(avanzamento.fatte),
              total: String(avanzamento.totale),
            })}
          </p>
        )}

        {esito && (
          <p
            data-testid="bulk-result"
            className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-[14px] leading-6 text-emerald-900"
          >
            {esito}
          </p>
        )}
      </div>

      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
