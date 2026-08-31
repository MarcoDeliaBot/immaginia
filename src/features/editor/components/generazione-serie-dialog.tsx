"use client";

// ─────────────────────────────────────────────────────────────────────────────
// GENERAZIONE IN SERIE (voce 266) — il dialogo dentro l'editor.
//
// Il flusso di Marco: scegli il modello (il progetto aperto) → carichi il CSV →
// vedi i campi e l'anteprima della prima riga → «Genera» → lo ZIP con una
// immagine (o PDF) per riga si scarica. Nulla viene pubblicato: i file escono
// dal browser, come un export.
//
// ── I DUE TETTI, DETTI PRIMA ──
// · 100 righe per giro (TETTO_RIGHE): il rendering è nel browser, un CSV da
//   diecimila righe lo freezerebbe — e il tetto lo dice l'interfaccia, non lo
//   scopre chi aspetta;
// · i campi del modello assenti nel CSV bloccano la generazione con l'elenco:
//   un attestato con «{{classe}}» stampato sopra è peggio di nessun attestato.
//
// ── LA TELA SI PRESTA E SI RESTITUISCE ── il rendering di ogni copia passa
// per la tela VERA (loadJson → toDataURL): l'originale viene serializzato
// prima del giro e ripristinato alla fine, nel `finally` — se il giro si
// rompe a metà, l'utente ritrova il suo disegno com'era.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { FileSpreadsheet, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/lib/i18n";
// La legge della voce 105 vale anche per la serie: in demo lo ZIP non
// esce, nemmeno costruito a pezzi nel browser (debito 31/8, inventario sink).
import { bloccaInDemo } from "@/features/editor/utils/demo-blocco";
import { JSON_KEYS } from "@/features/editor/serialization-keys";
import {
  applicaRiga,
  campiMancanti,
  contaRigheCsv,
  estraiCampi,
  leggiCsv,
  nomeCopia,
  TETTO_RIGHE,
} from "@/features/serie/serie-modello";

type EditorMinimo = {
  canvas: {
    toJSON: (chiavi?: string[]) => Record<string, unknown>;
    toDataURL: (opzioni?: Record<string, unknown>) => string;
    setViewportTransform: (m: number[]) => void;
    renderAll: () => void;
    getWidth: () => number;
    getHeight: () => number;
  };
  loadJson: (json: string) => void | Promise<void>;
  autoZoom?: () => void;
};

type Fase = null | "anteprima" | "genera";

export const GenerazioneSerieDialog = ({
  open,
  onClose,
  editor,
  nomeBase,
}: {
  open: boolean;
  onClose: () => void;
  editor: EditorMinimo;
  nomeBase: string;
}) => {
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [dati, setDati] = useState<{
    campi: string[];
    mancati: string[];
    righe: Record<string, string>[];
  } | null>(null);
  const [errore, setErrore] = useState<string | null>(null);
  const [formato, setFormato] = useState<"png" | "pdf">("png");
  const [fase, setFase] = useState<Fase>(null);
  const [progresso, setProgresso] = useState(0);
  const [anteprima, setAnteprima] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setDati(null);
      setErrore(null);
      setFase(null);
      setAnteprima(null);
    }
  }, [open]);

  const leggeFile = async (f: File) => {
    setErrore(null);
    setAnteprima(null);
    try {
      const testo = await f.text();
      const righeTotali = contaRigheCsv(testo);
      if (righeTotali > TETTO_RIGHE) {
        setErrore(t("serie.erroreRighe"));
        return;
      }
      const { intestazioni, righe } = leggiCsv(testo);
      if (!intestazioni.length || righe.length === 0) {
        setErrore(t("serie.erroreCsv"));
        return;
      }
      const campi = estraiCampi(
        JSON.stringify(editor.canvas.toJSON(JSON_KEYS)),
      );
      const mancati = campiMancanti(campi, intestazioni);
      if (mancati.length) {
        setErrore(t("serie.erroreCampi").replace("{campi}", mancati.join(", ")));
      }
      setDati({ campi, mancati, righe });
    } catch {
      setErrore(t("serie.erroreCsv"));
    }
  };

  // ── L'ANTEPRIMA: la tela mostra la PRIMA riga, poi torna com'era ──
  const faiAnteprima = async () => {
    if (!dati || !dati.righe.length) return;
    setFase("anteprima");
    try {
      const originale = JSON.stringify(editor.canvas.toJSON(JSON_KEYS));
      const jsonPrima = applicaRiga(originale, dati.righe[0]);
      await editor.loadJson(jsonPrima);
      editor.canvas.renderAll();
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      editor.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      setAnteprima(
        editor.canvas.toDataURL({ format: "png", multiplier: 0.5 }),
      );
      await editor.loadJson(originale);
      editor.autoZoom?.();
    } catch {
      setErrore(t("serie.erroreGenera"));
    } finally {
      setFase(null);
    }
  };

  // ── IL GIRO: una copia per riga, lo ZIP alla fine ──
  const genera = async () => {
    if (!dati || !dati.righe.length) return;
    // La guardia è la PRIMA istruzione: dopo, il disegno è già entrato nello ZIP.
    if (bloccaInDemo("esporta")) return;
    setFase("genera");
    setProgresso(0);
    let originale: string | null = null;
    try {
      originale = JSON.stringify(editor.canvas.toJSON(JSON_KEYS));
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      for (let i = 0; i < dati.righe.length; i++) {
        setProgresso(i + 1);
        await editor.loadJson(applicaRiga(originale, dati.righe[i]));
        editor.canvas.renderAll();
        await new Promise((r) => requestAnimationFrame(() => r(null)));
        editor.canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
        const nome = nomeCopia(i, formato);
        if (formato === "png") {
          const dataUrl = editor.canvas.toDataURL({ format: "png", multiplier: 2 });
          zip.file(nome, dataUrl.split(",")[1] ?? "", { base64: true });
        } else {
          // PDF: la pagina ha le misure del foglio in pixel, jsPDF le vuole in
          // punti — a scala 1 coincidono abbastanza per un attestato.
          const { default: JsPDF } = await import("jspdf");
          const w = editor.canvas.getWidth();
          const h = editor.canvas.getHeight();
          const dataUrl = editor.canvas.toDataURL({ format: "png", multiplier: 2 });
          const pdf = new JsPDF({
            orientation: w >= h ? "landscape" : "portrait",
            unit: "px",
            format: [w, h],
          });
          pdf.addImage(dataUrl, "PNG", 0, 0, w, h);
          zip.file(nome, pdf.output("arraybuffer"));
        }
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${nomeBase ? `${nomeBase}-` : ""}serie.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toastSerie(t("serie.fatto").replace("{n}", String(dati.righe.length)));
    } catch {
      toastSerie(t("serie.erroreGenera"), true);
    } finally {
      // La tela torna SEMPRE al disegno originale, anche a giro rotto a metà.
      if (originale) await Promise.resolve(editor.loadJson(originale)).catch(() => {});
      editor.autoZoom?.();
      setFase(null);
    }
  };

  if (!open) return null;

  const pronta = dati !== null && dati.mancati.length === 0 && fase === null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
      data-testid="serie-dialog"
      onClick={(e) => e.target === e.currentTarget && fase === null && onClose()}
    >
      <div className="w-full max-w-lg rounded-2xl border bg-card p-5 shadow-xl">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <FileSpreadsheet className="size-4" /> {t("serie.titolo")}
            </h2>
            <p className="mt-1 text-[13px] text-muted-foreground">{t("serie.desc")}</p>
          </div>
          <button
            type="button"
            aria-label={t("serie.annulla")}
            disabled={fase !== null}
            onClick={onClose}
            className="rounded p-1 text-muted-foreground hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        <label className="block">
          <span className="mb-1 block text-[13px] font-medium text-muted-foreground">
            {t("serie.scegli")}
          </span>
          <input
            type="file"
            accept=".csv,text/csv"
            data-testid="serie-file"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setFile(f);
              if (f) void leggeFile(f);
            }}
            className="w-full rounded-xl border p-2 text-sm"
          />
        </label>

        {dati && (
          <div className="mt-3 space-y-2 rounded-xl border p-3 text-sm" data-testid="serie-riepilogo">
            <p>
              {t("serie.righe")}: <b>{dati.righe.length}</b> / {TETTO_RIGHE}
            </p>
            <p>
              {t("serie.campi")}: <b>{dati.campi.join(", ") || "—"}</b>
            </p>
            {dati.mancati.length > 0 && (
              <p className="text-red-600">
                {t("serie.erroreCampi").replace("{campi}", dati.mancati.join(", "))}
              </p>
            )}
          </div>
        )}

        {dati && dati.mancati.length === 0 && (
          <div className="mt-3 space-y-2">
            <label className="block">
              <span className="mb-1 block text-[13px] font-medium text-muted-foreground">
                {t("serie.formato")}
              </span>
              <select
                data-testid="serie-formato"
                value={formato}
                onChange={(e) => setFormato(e.target.value as "png" | "pdf")}
                className="w-full rounded-xl border bg-transparent px-3 py-2 text-sm"
              >
                <option value="png">PNG</option>
                <option value="pdf">PDF</option>
              </select>
            </label>
            <button
              type="button"
              data-testid="serie-anteprima"
              onClick={() => void faiAnteprima()}
              disabled={fase !== null}
              className="w-full rounded-xl border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-40"
            >
              {fase === "anteprima" ? <Loader2 className="mx-auto size-4 animate-spin" /> : t("serie.anteprima")}
            </button>
            {anteprima && (
              // eslint-disable-next-line @next/next/no-img-element -- dataURL locale di anteprima: next/image non ha nulla da ottimizzare
              <img
                src={anteprima}
                alt={t("serie.anteprima")}
                data-testid="serie-anteprima-img"
                className="w-full rounded-xl border"
              />
            )}
            <button
              type="button"
              data-testid="serie-genera"
              onClick={() => void genera()}
              disabled={fase !== null}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
            >
              {fase === "genera" && <Loader2 className="size-4 animate-spin" />}
              {fase === "genera"
                ? t("serie.inCorso")
                    .replace("{n}", String(progresso))
                    .replace("{totale}", String(dati.righe.length))
                : t("serie.genera")}
            </button>
          </div>
        )}

        {errore && <p className="mt-2 text-sm text-red-600">{errore}</p>}
      </div>
    </div>
  );
};

const toastSerie = (messaggio: string, errore = false) =>
  errore ? toast.error(messaggio) : toast.success(messaggio);
