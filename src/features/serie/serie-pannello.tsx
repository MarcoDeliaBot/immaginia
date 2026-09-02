"use client";

// ─────────────────────────────────────────────────────────────────────────────
// GENERAZIONE IN SERIE — IL PANNELLO SULLA CARD DEL PROGETTO (voce 266).
//
// Il progetto è il MODELLO: nei suoi testi vanno i campi «{{nome}}»,
// «{{classe}}»… Un CSV con una riga per copia + «Genera» = uno ZIP con N file
// (PNG o PDF). Il render avviene NEL BROWSER su una tela nascosta: i font e
// il motore sono quelli dell'editor, zero crediti AI spesi, niente pubblicato.
//
// ── IL COSTO, DETTO E NON NASCOSTO ──
// Il render canvas non passa da nessun fornitore: il pannello lo scrive
// («0 crediti»). Se un giorno il modello usasse un endpoint AI, il costo
// andrebbe aggiunto QUI e mostrato PRIMA del clic, non dopo.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from "react";
import { FileSpreadsheet, Loader2, X } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import {
  applicaRiga,
  campiMancanti,
  estraiCampi,
  leggiCsv,
  nomeCopia,
  TETTO_RIGHE,
} from "@/features/serie/serie-modello";
import { creaZipSerie } from "@/features/serie/serie-zip";

type Fase = null | "anteprima" | "render" | "zip";

/** Un dataURL diventa Blob SENZA fetch: Chromium vieta `fetch("data:…")`
 * («Fetch API cannot load data: …») e la generazione moriva a metà giro con
 * il pannello aperto e lo ZIP mai partito. Il tipo arriva dal dataURL stesso. */
const dataUrlAblob = (dataUrl: string): Blob => {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const binario = atob(base64);
  const byte = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) byte[i] = binario.charCodeAt(i);
  const tipo = dataUrl.slice(5, dataUrl.indexOf(";")) || "image/png";
  return new Blob([byte], { type: tipo });
};

export const SeriePannello = ({
  projectId,
  nome,
  onClose,
  onFatto,
}: {
  projectId: string;
  nome: string;
  onClose: () => void;
  onFatto?: (file: number) => void;
}) => {
  const { t } = useI18n();
  const [modello, setModello] = useState<{
    json: string;
    width: number;
    height: number;
  } | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dati, setDati] = useState<{
    righe: Record<string, string>[];
    campi: string[];
    mancati: string[];
  } | null>(null);
  const [formato, setFormato] = useState<"png" | "pdf">("png");
  const [fase, setFase] = useState<Fase>(null);
  const [progresso, setProgresso] = useState(0);
  const [errore, setErrore] = useState<string | null>(null);
  const [anteprima, setAnteprima] = useState<string | null>(null);
  const telaRef = useRef<HTMLCanvasElement | null>(null);
  const telaFabric = useRef<any>(null);

  // ── IL MODELLO: il JSON del progetto dalla rotta che l'editor usa ──
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const r = await fetch(`/api/projects/${encodeURIComponent(projectId)}`);
        if (!r.ok) throw new Error();
        const j = await r.json();
        if (!vivo) return;
        setModello({
          json: typeof j?.data?.json === "string" ? j.data.json : JSON.stringify(j?.data ?? {}),
          width: Number(j?.data?.width) || 1080,
          height: Number(j?.data?.height) || 1080,
        });
      } catch {
        if (vivo) setErrore(t("serie.erroreCsv"));
      }
    })();
    return () => {
      vivo = false;
    };
  }, [projectId, t]);

  // ── LA TELA NASCOSTA: fabric crea e distrugge, il DOM non la vede ──
  const telaPronta = useCallback(async (): Promise<any> => {
    if (!modello) throw new Error("no-model");
    if (telaFabric.current) return telaFabric.current;
    const el = document.createElement("canvas");
    el.style.position = "fixed";
    el.style.left = "-99999px";
    el.style.top = "0";
    document.body.appendChild(el);
    const { fabric } = await import("fabric");
    const tela = new fabric.Canvas(el, {
      width: modello.width,
      height: modello.height,
    });
    telaFabric.current = tela;
    return tela;
  }, [modello]);

  const renderCopia = useCallback(
    async (tela: any, jsonCopia: string): Promise<string> => {
      await new Promise<void>((risolta) => {
        tela.loadFromJSON(jsonCopia, () => risolta());
      });
      tela.renderAll();
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      return tela.toDataURL({ format: "png", multiplier: 1 });
    },
    [],
  );

  const leggiFile = async (f: File) => {
    if (!modello) return;
    setErrore(null);
    setAnteprima(null);
    try {
      const testo = await f.text();
      const { intestazioni, righe } = leggiCsv(testo);
      if (!intestazioni.length || righe.length === 0) {
        setErrore(t("serie.erroreCsv"));
        return;
      }
      if (righe.length > TETTO_RIGHE) {
        setErrore(t("serie.erroreRighe"));
        return;
      }
      const campi = estraiCampi(modello.json);
      const mancati = campiMancanti(campi, intestazioni);
      setDati({ righe, campi, mancati });
    } catch {
      setErrore(t("serie.erroreCsv"));
    }
  };

  // Se il CSV è scelto PRIMA che il JSON del progetto sia arrivato (la rotta
  // fetch è asincrona), il parse si rifà quando il modello arriva: la scelta
  // dell'utente non si perde per una corsa interna.
  useEffect(() => {
    if (modello && file) void leggiFile(file);
// eslint-disable-next-line react-hooks/exhaustive-deps -- solo al arrivo del modello
  }, [modello]);

  // ── L'ANTEPRIMA: la PRIMA riga renderizzata, mostrata sopra il pannello ──
  const faiAnteprima = async () => {
    if (!dati || !dati.righe.length) return;
    setFase("anteprima");
    try {
      const tela = await telaPronta();
      const jsonPrima = applicaRiga(modello!.json, dati.righe[0]);
      setAnteprima(await renderCopia(tela, jsonPrima));
    } catch (e) {
      setErrore("DEBUG: " + String((e as Error)?.stack ?? e).slice(0, 250));
    } finally {
      setFase(null);
    }
  };

  // ── GENERA: render di ogni riga, poi la rotta chiude lo ZIP ──
  const genera = async () => {
    if (!dati || !dati.righe.length || !file) return;
    setFase("render");
    setProgresso(0);
    try {
      const tela = await telaPronta();
      const parti: { nome: string; blob: Blob }[] = [];
      for (let i = 0; i < dati.righe.length; i++) {
        setProgresso(i + 1);
        const jsonCopia = applicaRiga(modello!.json, dati.righe[i]);
        const dataUrl = await renderCopia(tela, jsonCopia);
        const nome = nomeCopia(i, formato);
        if (formato === "png") {
          parti.push({ nome, blob: dataUrlAblob(dataUrl) });
        } else {
          const { default: JsPDF } = await import("jspdf");
          const w = tela.getWidth();
          const h = tela.getHeight();
          const pdf = new JsPDF({ orientation: w >= h ? "landscape" : "portrait", unit: "px", format: [w, h] });
          pdf.addImage(dataUrl, "PNG", 0, 0, w, h);
          parti.push({ nome, blob: pdf.output("blob") });
        }
      }
      setFase("zip");
      const form = new FormData();
      form.append("templateId", projectId);
      form.append("csv", file, file.name || "dati.csv");
      for (const p of parti) form.append("files", p.blob, p.nome);
      const r = await fetch("/api/serie", { method: "POST", body: form });
      if (!r.ok) throw new Error();
      const zip = await r.blob();
      const url = URL.createObjectURL(zip);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${nome ? `${nome}-` : ""}serie.zip`;
      a.click();
      URL.revokeObjectURL(url);
      onFatto?.(dati.righe.length);
    } catch (e) {
      setErrore(t("serie.erroreGenera"));
    } finally {
      setFase(null);
    }
  };

  const inCorso = fase !== null;
  const pronta = modello !== null && dati !== null && dati.mancati.length === 0 && !inCorso;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
      data-testid="serie-dialog"
      data-debug={`file=${file ? file.name : "no"} modello=${modello ? "si" : "no"} dati=${dati ? dati.righe.length : 0} fase=${fase ?? "null"} errore=${errore ?? "-"}`}
      onClick={(e) => e.target === e.currentTarget && !inCorso && onClose()}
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
            disabled={inCorso}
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
              if (f) void leggiFile(f);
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
              disabled={inCorso}
              className="w-full rounded-xl border px-3 py-2 text-sm font-medium hover:bg-muted disabled:opacity-40"
            >
              {fase === "anteprima" ? <Loader2 className="mx-auto size-4 animate-spin" /> : t("serie.anteprima")}
            </button>
            {anteprima && (
// eslint-disable-next-line @next/next/no-img-element -- dataURL di anteprima generato in locale
              <img
                src={anteprima}
                alt={t("serie.anteprima")}
                data-testid="serie-anteprima-img"
                className="w-full rounded-xl border"
              />
            )}
            <p className="text-[12px] text-muted-foreground">{t("serie.cost")}</p>
            <button
              type="button"
              data-testid="serie-genera"
              onClick={() => void genera()}
              disabled={inCorso}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-semibold text-primary-foreground disabled:opacity-50"
            >
              {inCorso && <Loader2 className="size-4 animate-spin" />}
              {fase === "render"
                ? t("serie.inCorso").replace("{n}", String(progresso)).replace("{totale}", String(dati.righe.length))
                : fase === "zip"
                  ? t("serie.zipInCorso")
                  : t("serie.genera")}
            </button>
          </div>
        )}

        {errore && <p className="mt-2 text-sm text-red-600">{errore}</p>}
      </div>
    </div>
  );
};
