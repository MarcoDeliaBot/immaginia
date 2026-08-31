"use client";

/* 23/8 — quell'attesa e' finita, e la nota di prima non vale piu'.
 * Diceva: «il guscio di questa pagina e' scritto a mano ed e' CHIARO, quindi i
 * colori qui dentro non possono passare dai token; prima va deciso il fondo
 * della pagina». Il fondo e' deciso: in `page.tsx` il guscio ha adesso la sua
 * variante scura, quindi di notte la pagina e' scura davvero e i token qui
 * dentro atterrano dove devono. Restano scritti a mano solo i colori d'AMBRA
 * dell'avviso, che sono un ruolo e non un tema: quelli portano la loro
 * variante `dark:` accanto, dell'ambra piu' chiara sul fondo d'ambra scuro. */


// ─────────────────────────────────────────────────────────────────────────────
// PANNELLO SOTTOTITOLI (25/7) — parte dello Studio Video.
//
// La logica (lettura SRT/VTT, tempi, sovrapposizioni, controlli di
// leggibilità) sta tutta in `lib/subtitles.ts`, che è puro e ha i suoi test.
// Qui c'è solo l'interfaccia.
//
// Perché i sottotitoli sono separati dal "testo per clip" che c'era già: il
// testo segue il montaggio, il sottotitolo segue la voce. Deve poter comparire
// a metà clip, finire prima, e uscire in un file che altri programmi aprono.
// ─────────────────────────────────────────────────────────────────────────────

import { useRef, useState } from "react";
import { Captions, Download, Mic, Plus, Trash2, Upload } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { transcriptionEstimate } from "@/lib/subtitles-transcribe";
import {
  checkCues,
  distributeText,
  normalizeCues,
  parseSubtitles,
  toSrt,
  toVtt,
  wrapCueText,
  type SubtitleCue,
} from "@/lib/subtitles";

const uid = () => "s" + Math.random().toString(36).slice(2, 9);

const download = (name: string, text: string) => {
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

export const SubtitlesPanel = ({
  cues,
  setCues,
  totalDur,
  curTime,
  onSeek,
  burn,
  setBurn,
  onTranscribe,
  transcribing,
  transcribeStatus,
}: {
  cues: SubtitleCue[];
  setCues: (cues: SubtitleCue[]) => void;
  totalDur: number;
  curTime: number;
  onSeek: (time: number) => void;
  burn: boolean;
  setBurn: (value: boolean) => void;
  /** La trascrizione la fa la pagina: ha ffmpeg e le clip. */
  onTranscribe?: () => void;
  transcribing?: boolean;
  transcribeStatus?: string | null;
}) => {
  const { t } = useI18n();
  const [script, setScript] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const warnings = checkCues(cues, totalDur || undefined);
  const warningFor = (id: string) => warnings.filter((warning) => warning.id === id);

  const update = (id: string, patch: Partial<SubtitleCue>) =>
    setCues(cues.map((cue) => (cue.id === id ? { ...cue, ...patch } : cue)));

  const addAtPlayhead = () => {
    const start = Math.min(curTime, Math.max(0, totalDur - 1));
    setCues([
      ...cues,
      { id: uid(), start, end: Math.min(totalDur || start + 2, start + 2), text: "" },
    ]);
  };

  const importFile = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setMessage(null);
    const parsed = parseSubtitles(await file.text());
    if (!parsed.length) {
      setMessage(t("video.subsUnreadable"));
      return;
    }
    // I sottotitoli importati SOSTITUISCONO: mescolarli con quelli a mano
    // produrrebbe sovrapposizioni che nessuno ha chiesto.
    setCues(parsed.map((cue) => ({ ...cue, id: uid() })));
    setMessage(t("video.subsImported", { n: parsed.length }));
  };

  const distribute = () => {
    const text = script.trim();
    if (!text || totalDur <= 0) return;
    const generated = distributeText({ text, start: 0, end: totalDur }).map((cue) => ({
      ...cue,
      id: uid(),
      text: wrapCueText(cue.text),
    }));
    if (!generated.length) return;
    setCues(generated);
    setScript("");
    setMessage(t("video.subsImported", { n: generated.length }));
  };

  const ordered = normalizeCues(cues);

  return (
    <div className="rounded-2xl border bg-card p-4" data-testid="subs-panel">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[14px] font-semibold text-foreground">
          <Captions className="size-4" aria-hidden />
          {t("video.subs")}
          {ordered.length > 0 && (
            <span data-testid="subs-count" className="text-[13px] font-normal text-muted-foreground">
              · {ordered.length}
            </span>
          )}
        </p>
        <label
          className="cursor-pointer rounded-lg border px-2 py-1.5 text-[13px] font-medium text-muted-foreground transition hover:border-primary/60 hover:text-marchio-testo"
          data-testid="subs-import"
        >
          <Upload className="mr-1 inline size-3.5" aria-hidden />
          {t("video.subsImport")}
          <input
            ref={fileRef}
            type="file"
            accept=".srt,.vtt,text/plain"
            className="hidden"
            onChange={(event) => {
              void importFile(event.target.files);
              event.currentTarget.value = "";
            }}
          />
        </label>
      </div>

      <button
        type="button"
        data-testid="subs-add"
        onClick={addAtPlayhead}
        className="mt-3 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-min font-medium text-muted-foreground transition hover:border-primary/50 hover:text-marchio-testo"
      >
        <Plus className="size-4" aria-hidden />
        {t("video.subsAdd")}
      </button>

      {ordered.length === 0 ? (
        <p data-testid="subs-empty" className="mt-3 text-min leading-6 text-muted-foreground">
          {t("video.subsEmpty")}
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2" data-testid="subs-list">
          {cues.map((cue) => {
            const problems = warningFor(cue.id);
            return (
              <li
                key={cue.id}
                data-testid={`sub-${cue.id}`}
                className={cn(
                  "rounded-xl border p-2.5",
                  // L'ambra resta ambra: di notte scende al fondo scuro della
                  // stessa famiglia invece di restare la velina chiara, che
                  // sopra la scheda dava un grigio caldo (A39FA1) con l'ambra
                  // scura del testo sopra a 2,71.
                  problems.length
                    ? "border-amber-300 bg-amber-50/60 dark:border-amber-700 dark:bg-amber-950/40"
                    : "border-border",
                )}
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <Input
                    type="number"
                    min={0}
                    step={0.1}
                    value={Number(cue.start.toFixed(2))}
                    data-testid={`sub-start-${cue.id}`}
                    aria-label={t("video.from")}
                    onChange={(event) =>
                      update(cue.id, { start: Math.max(0, parseFloat(event.target.value) || 0) })
                    }
                    className="w-20 text-min"
                  />
                  <span className="text-[13px] text-muted-foreground">→</span>
                  <Input
                    type="number"
                    min={0}
                    step={0.1}
                    value={Number(cue.end.toFixed(2))}
                    data-testid={`sub-end-${cue.id}`}
                    aria-label={t("video.to")}
                    onChange={(event) =>
                      update(cue.id, { end: Math.max(0, parseFloat(event.target.value) || 0) })
                    }
                    className="w-20 text-min"
                  />
                  <button
                    type="button"
                    data-testid={`sub-seek-${cue.id}`}
                    onClick={() => onSeek(cue.start)}
                    className="rounded-md border px-2 py-1 text-[13px] font-medium text-muted-foreground hover:border-primary/50"
                  >
                    {t("video.subsSeek")}
                  </button>
                  <button
                    type="button"
                    data-testid={`sub-del-${cue.id}`}
                    title={t("video.subsDelete")}
                    aria-label={t("video.subsDelete")}
                    onClick={() => setCues(cues.filter((item) => item.id !== cue.id))}
                    className="ml-auto grid size-7 place-items-center rounded-full border text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </div>
                <textarea
                  value={cue.text}
                  data-testid={`sub-text-${cue.id}`}
                  rows={2}
                  onChange={(event) => update(cue.id, { text: event.target.value })}
                  className="mt-1.5 w-full resize-y rounded-lg border px-2.5 py-1.5 text-[14px] leading-6"
                />
                {problems.map((problem) => (
                  <p
                    key={problem.kind}
                    data-testid={`sub-warn-${cue.id}`}
                    className="mt-1 text-[13px] leading-5 text-amber-800 dark:text-amber-200"
                  >
                    {problem.message}
                  </p>
                ))}
              </li>
            );
          })}
        </ul>
      )}

      {/* ── Trascrizione automatica (26/7) ──
          Gira nel browser: l'audio non esce dal computer. È il motivo per cui
          esiste questa funzione invece di una chiamata a un servizio. */}
      {onTranscribe && (
        <div className="mt-4 rounded-xl border border-border bg-muted p-3">
          <button
            type="button"
            data-testid="subs-transcribe"
            disabled={transcribing || totalDur <= 0}
            onClick={onTranscribe}
            className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3 py-2 text-[14px] font-medium text-background disabled:opacity-50"
          >
            <Mic className="size-4" aria-hidden />
            {transcribing ? t("video.subsAutoWorking") : t("video.subsAuto")}
          </button>
          {/* ── VOCE 256, decisioni 3 e 4: privacy DIRETTA E VERA — l'audio va
              sul nostro servizio faster-whisper e non viene conservato — e i
              crediti Detti prima: la trascrizione consuma la quota AI. */}
          <p
            data-testid="subs-auto-privacy"
            className="mt-2 text-[13px] leading-5 text-muted-foreground"
          >
            {t("video.subsAutoPrivacy")}
          </p>
          <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
            {t("video.subsAutoCrediti", { minuti: transcriptionEstimate(totalDur).minutes })}
          </p>
          {transcribeStatus && (
            <p
              data-testid="subs-transcribe-status"
              className="mt-2 text-min leading-6 text-foreground"
            >
              {transcribeStatus}
            </p>
          )}
        </div>
      )}

      {/* ── Copione già scritto → sottotitoli distribuiti ── */}
      <label className="mt-4 block">
        <span className="text-[13px] font-medium text-muted-foreground">{t("video.subsScript")}</span>
        <textarea
          value={script}
          rows={3}
          data-testid="subs-script"
          onChange={(event) => setScript(event.target.value)}
          className="mt-1 w-full resize-y rounded-lg border px-2.5 py-1.5 text-[14px] leading-6"
        />
      </label>
      <button
        type="button"
        data-testid="subs-distribute"
        disabled={!script.trim() || totalDur <= 0}
        onClick={distribute}
        className="mt-1.5 rounded-lg border px-2.5 py-1.5 text-min font-medium text-muted-foreground transition hover:border-primary/50 hover:text-marchio-testo disabled:opacity-50"
      >
        {t("video.subsDistribute")}
      </button>

      {/* ── Burn-in ── */}
      <label className="mt-4 flex items-center justify-between gap-2">
        <span className="text-min font-medium text-muted-foreground">{t("video.subsBurn")}</span>
        <button
          type="button"
          role="switch"
          aria-checked={burn}
          data-testid="subs-burn"
          title={t("video.subsBurnTip")}
          onClick={() => setBurn(!burn)}
          className={cn(
            "relative h-6 w-11 shrink-0 rounded-full transition",
            burn ? "bg-primary" : "bg-muted-foreground/30",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 size-5 rounded-full bg-primary-foreground shadow transition-all",
              burn ? "left-[22px]" : "left-0.5",
            )}
          />
        </button>
      </label>
      <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{t("video.subsBurnTip")}</p>

      {/* ── Esportazione ── */}
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="subs-export-srt"
          disabled={ordered.length === 0}
          onClick={() => download("sottotitoli.srt", toSrt(cues))}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-min font-medium text-muted-foreground transition hover:border-primary/50 hover:text-marchio-testo disabled:opacity-50"
        >
          <Download className="size-4" aria-hidden />
          {t("video.subsExport")} .srt
        </button>
        <button
          type="button"
          data-testid="subs-export-vtt"
          disabled={ordered.length === 0}
          onClick={() => download("sottotitoli.vtt", toVtt(cues))}
          className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-min font-medium text-muted-foreground transition hover:border-primary/50 hover:text-marchio-testo disabled:opacity-50"
        >
          <Download className="size-4" aria-hidden />
          {t("video.subsExport")} .vtt
        </button>
      </div>

      {warnings.length > 0 && (
        <p data-testid="subs-warnings" className="mt-3 text-[13px] leading-5 text-amber-800 dark:text-amber-200">
          {t("video.subsWarnings")}: {warnings.length}
        </p>
      )}
      {message && (
        <p data-testid="subs-message" className="mt-2 text-min leading-6 text-foreground">
          {message}
        </p>
      )}
    </div>
  );
};
