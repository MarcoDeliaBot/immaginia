"use client";

// ─────────────────────────────────────────────────────────────────────────────
// PENNA BÉZIER — pannello (27/7, A4).
//
// «Bézier» è il nome di un matematico, e non dice niente a chi non lo sa già.
// Il pannello non lo spiega: mostra il gesto, che è uno solo e si impara in tre
// secondi — **clic** fa un angolo, **clic e trascina** fa una curva.
//
// ── I COMANDI SI ACCENDONO QUANDO SERVONO ──
// «Chiudi e crea» resta spento finché il tracciato non ha abbastanza punti per
// essere qualcosa. Una fila di pulsanti disattivati insegna a ignorare i
// pulsanti, ma un pulsante che al primo clic dice «non si può» insegna a non
// fidarsi — e il secondo è peggio.
//
// ── L'ISCRIZIONE NON PASSA DA `editor` ──
// Un effetto con `editor` fra le dipendenze si rismonta a ogni salvataggio,
// perché `editor` viene ricostruito a ogni cambio di cronologia. L'iscrizione
// vive nella `WeakMap` legata al canvas: qui dipende da `[canvas, attivo]`, e i
// gestori stanno in un `ref`.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useRef, useState } from "react";
import { Check, CornerUpLeft, PenTool, Spline, X } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

interface Props {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const COLORI = ["#111827", "#dc2626", "#2563eb", "#16a34a", "#f59e0b", "#7c3aed"];

export const PenSidebar = ({ editor, activeTool, onChangeActiveTool }: Props) => {
  const { t } = useI18n();
  const attivo = activeTool === "pen";
  const canvas = editor?.canvas;

  const [stato, setStato] = useState({ attiva: false, punti: 0, chiuso: false, confermabile: false });
  const [colore, setColore] = useState("#111827");
  const [spessore, setSpessore] = useState(2);
  const [riempi, setRiempi] = useState(false);

  // I gestori in un ref: l'effetto sotto dipende da `[canvas, attivo]`, e senza
  // questo leggerebbe i valori del primo render per sempre.
  const editorRef = useRef(editor);
  editorRef.current = editor;

  // Anche lo stile sta in un ref, e non e' un vezzo per zittire il linter:
  // metterlo fra le dipendenze dell'effetto vorrebbe dire che cambiare colore a
  // meta' tracciato BUTTA VIA i punti gia' posati, perche' l'effetto si
  // rismonta. Il ref lo tiene fuori dal ciclo di vita e dentro al momento in
  // cui serve davvero: quando si crea l'oggetto.
  const stileRef = useRef({ stroke: colore, strokeWidth: spessore, fill: null as string | null });
  stileRef.current = { stroke: colore, strokeWidth: spessore, fill: riempi ? colore : null };

  useEffect(() => {
    const ed = editorRef.current;
    if (!attivo || !canvas || !ed) return;
    ed.penBegin(stileRef.current);
    const disiscrivi = ed.penSubscribe(() => {
      setStato(editorRef.current?.penState() ?? { attiva: false, punti: 0, chiuso: false, confermabile: false });
    });
    setStato(ed.penState());
    return () => {
      disiscrivi();
      editorRef.current?.penEnd();
    };
  }, [canvas, attivo]);

  const creaRef = useRef<() => void>(() => {});
  const chiudiRef = useRef<() => void>(() => {});
  chiudiRef.current = () => onChangeActiveTool("select");

  // Invio conferma, Escape annulla: sono le due scorciatoie che chiunque prova
  // per prime, e non trovarle fa sembrare lo strumento incompiuto.
  useEffect(() => {
    if (!attivo) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (["INPUT", "TEXTAREA"].includes(target.tagName) || target.isContentEditable)) return;
      if (event.key === "Enter") {
        event.preventDefault();
        creaRef.current();
      } else if (event.key === "Escape") {
        event.preventDefault();
        chiudiRef.current();
      } else if (event.key === "Backspace") {
        event.preventDefault();
        editorRef.current?.penUndoNode();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [attivo]);

  const crea = () => {
    const ed = editorRef.current;
    if (!ed) return;
    // Lo stile si riapplica ADESSO: chi cambia colore a metà tracciato si
    // aspetta che valga per il tracciato che sta finendo, non per il prossimo.
    ed.penBegin(stileRef.current);
    if (ed.penCommit()) ed.penBegin(stileRef.current);
  };
  creaRef.current = crea;

  return (
    <aside
      data-testid="pen-sidebar"
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-white",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader title={t("pen.title")} description={t("pen.desc")} />

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[13.5px] leading-6 text-slate-600">
          <PenTool className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            {t("pen.how.click")}
            <br />
            {t("pen.how.drag")}
            <br />
            {t("pen.how.close")}
          </span>
        </p>

        <div>
          <p className="mb-1.5 text-[13.5px] font-medium text-slate-700">{t("pen.color")}</p>
          <div className="flex flex-wrap gap-2">
            {COLORI.map((c) => (
              <button
                key={c}
                type="button"
                data-testid={`pen-color-${c.replace("#", "")}`}
                aria-label={c}
                aria-pressed={colore === c}
                onClick={() => setColore(c)}
                style={{ backgroundColor: c }}
                className={cn(
                  "size-8 rounded-full border-2 transition",
                  colore === c ? "border-primary ring-2 ring-primary/30" : "border-slate-200",
                )}
              />
            ))}
          </div>
        </div>

        <label className="block">
          <span className="text-[13.5px] font-medium text-slate-700">
            {t("pen.width")}: {spessore}
          </span>
          <input
            type="range"
            min={1}
            max={40}
            value={spessore}
            data-testid="pen-width"
            onChange={(e) => setSpessore(Number(e.target.value))}
            className="mt-1 w-full"
          />
        </label>

        <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
          <input
            type="checkbox"
            checked={riempi}
            data-testid="pen-fill"
            onChange={(e) => setRiempi(e.target.checked)}
            className="mt-0.5 size-4"
          />
          <span className="text-[13.5px] leading-6 text-slate-700">
            {t("pen.fill")}
            {/* Il riempimento vale solo sui tracciati chiusi: uno aperto
                riempito «taglia» da solo l'apertura e sembra un errore. */}
            <span className="block text-[12.5px] text-slate-500">{t("pen.fill.hint")}</span>
          </span>
        </label>

        <p
          data-testid="pen-count"
          className="rounded-xl bg-slate-50 p-3 text-[13.5px] leading-6 text-slate-600"
        >
          {stato.chiuso
            ? t("pen.state.closed", { n: String(stato.punti) })
            : t("pen.state.points", { n: String(stato.punti) })}
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="pen-undo"
            disabled={!stato.punti}
            onClick={() => editorRef.current?.penUndoNode()}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 p-2.5 text-[14px] transition enabled:hover:bg-slate-50 disabled:opacity-40"
          >
            <CornerUpLeft className="size-4" aria-hidden="true" /> {t("pen.undo")}
          </button>
          <button
            type="button"
            data-testid="pen-clear"
            disabled={!stato.punti}
            onClick={() => {
              const ed = editorRef.current;
              if (!ed) return;
              ed.penEnd();
              ed.penBegin(stileRef.current);
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 p-2.5 text-[14px] transition enabled:hover:bg-slate-50 disabled:opacity-40"
          >
            <X className="size-4" aria-hidden="true" /> {t("pen.clear")}
          </button>
        </div>

        <button
          type="button"
          data-testid="pen-commit"
          disabled={!stato.confermabile}
          onClick={crea}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/50 bg-primary/5 p-3 text-[14.5px] font-medium text-primary transition enabled:hover:bg-primary/10 disabled:opacity-40"
        >
          <Check className="size-4" aria-hidden="true" /> {t("pen.commit")}
        </button>

        <p className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-[13.5px] leading-6 text-slate-600">
          <Spline className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            {t("pen.tip.toggle")}
            <br />
            {t("pen.tip.keys")}
          </span>
        </p>
      </div>

      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
