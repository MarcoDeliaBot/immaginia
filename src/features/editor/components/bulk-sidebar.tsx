"use client";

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

import { useMemo, useRef, useState } from "react";
import { FileSpreadsheet, FileDown, Copy, Loader2 } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { bloccaInDemo } from "@/features/editor/utils/demo-blocco";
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
    const blob = await editor.bulkZip(table, nomeFile, (fatte, totale) =>
      setAvanzamento({ fatte, totale }),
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
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-white",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader title={t("bulk.title")} description={t("bulk.desc")} />

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {/* ── Passo 1: i segnaposto ── */}
        <section>
          <h3 className="text-[14.5px] font-semibold text-slate-800">{t("bulk.step1")}</h3>
          <p className="mt-1 text-[13.5px] leading-6 text-slate-500">{t("bulk.step1.hint")}</p>
          {segnaposto.length ? (
            <p className="mt-2 text-[13.5px] text-slate-700" data-testid="bulk-placeholders">
              {t("bulk.found")}{" "}
              {segnaposto.map((nome) => (
                <code
                  key={nome}
                  className="mr-1 rounded bg-slate-100 px-1.5 py-0.5 text-[13px] text-slate-800"
                >
                  {`{{${nome}}}`}
                </code>
              ))}
            </p>
          ) : (
            <p
              className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[13.5px] leading-6 text-amber-900"
              data-testid="bulk-no-placeholders"
            >
              {t("bulk.none")}
            </p>
          )}
        </section>

        {/* ── Passo 2: il file ── */}
        <section>
          <h3 className="text-[14.5px] font-semibold text-slate-800">{t("bulk.step2")}</h3>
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
            className="mt-2 flex w-full items-start gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:bg-slate-50"
          >
            <FileSpreadsheet className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <span>
              <span className="block text-[15px] font-medium">{t("bulk.pick")}</span>
              <span className="text-[13px] leading-5 text-slate-500">{t("bulk.pick.hint")}</span>
            </span>
          </button>

          {table && piano && (
            <div className="mt-2 space-y-2" data-testid="bulk-summary">
              <p className="text-[13.5px] text-slate-700">
                {t("bulk.loaded", {
                  rows: String(table.rows.length),
                  cols: String(table.headers.length),
                })}
              </p>
              {piano.skipped > 0 && (
                <p className="text-[13.5px] leading-6 text-amber-800">
                  {t("bulk.limit", { rows: String(table.rows.length), max: String(BULK_MAX) })}
                </p>
              )}
              {piano.missing.length > 0 && (
                <p
                  data-testid="bulk-missing"
                  className="rounded-lg bg-amber-50 px-3 py-2 text-[13.5px] leading-6 text-amber-900"
                >
                  {t("bulk.missing", { names: piano.missing.join(", ") })}
                </p>
              )}
            </div>
          )}
        </section>

        {/* ── Passo 3: come le vuoi ── */}
        {table && (
          <section>
            <h3 className="text-[14.5px] font-semibold text-slate-800">{t("bulk.step3")}</h3>
            <button
              type="button"
              data-testid="bulk-as-pages"
              disabled={occupato || posti === 0}
              onClick={creaPagine}
              className="mt-2 flex w-full items-start gap-3 rounded-xl border border-primary/50 bg-primary/5 p-3 text-left transition hover:bg-primary/10 disabled:opacity-50"
            >
              <Copy className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="block text-[15px] font-medium">{t("bulk.asPages")}</span>
                <span className="text-[13px] leading-5 text-slate-500">
                  {t("bulk.asPages.hint", { free: String(posti) })}
                </span>
              </span>
            </button>
            <button
              type="button"
              data-testid="bulk-as-zip"
              disabled={occupato}
              onClick={scaricaZip}
              className="mt-2 flex w-full items-start gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:bg-slate-50 disabled:opacity-50"
            >
              <FileDown className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                <span className="block text-[15px] font-medium">{t("bulk.asZip")}</span>
                <span className="text-[13px] leading-5 text-slate-500">{t("bulk.asZip.hint")}</span>
              </span>
            </button>
          </section>
        )}

        {avanzamento && (
          <p
            data-testid="bulk-progress"
            className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[14px] text-slate-700"
          >
            <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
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
