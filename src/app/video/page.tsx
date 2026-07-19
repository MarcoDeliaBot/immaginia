"use client";

// ─────────────────────────────────────────────────────────────────────────────
// STUDIO VIDEO V1 (18/7) — primo mattone della parte Video della roadmap
// (M6, ispirazione OpenCut MIT). Taglio video, estrazione audio e cattura
// fotogrammi DIRETTAMENTE NEL BROWSER con ffmpeg.wasm SELF-HOSTATO
// (/public/ffmpeg, zero CDN — stesso pattern dell'OCR): il file non viene
// MAI caricato su un server. Il taglio usa "-c copy" (nessuna ricodifica:
// istantaneo e senza perdita di qualità, tagli allineati ai keyframe).
// V2 (timeline multi-traccia, transizioni, testi sul video) = porting
// OpenCut, registrato in ROADMAP.
// ─────────────────────────────────────────────────────────────────────────────

import { useRef, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

type FF = any;

const fmt = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0;
  const m = Math.floor(s / 60);
  const sec = (s - m * 60).toFixed(1).padStart(4, "0");
  return `${m}:${sec}`;
};

export default function VideoStudioPage() {
  const { t } = useI18n();
  const videoRef = useRef<HTMLVideoElement>(null);
  const ffRef = useRef<FF | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState<string>("");
  const [dur, setDur] = useState(0);
  const [start, setStart] = useState(0);
  const [end, setEnd] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [out, setOut] = useState<{ name: string; url: string; size: number } | null>(null);

  const onFile = (f: File | undefined | null) => {
    if (!f) return;
    setFile(f);
    setOut(null);
    setError(null);
    const u = URL.createObjectURL(f);
    setUrl(u);
  };

  const onMeta = () => {
    const v = videoRef.current;
    if (!v) return;
    setDur(v.duration || 0);
    setStart(0);
    setEnd(v.duration || 0);
  };

  const getFF = async (): Promise<FF> => {
    if (ffRef.current) return ffRef.current;
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const ff = new FFmpeg();
    ff.on("progress", ({ progress: p }: any) => {
      setProgress(Math.max(0, Math.min(100, Math.round((p || 0) * 100))));
    });
    // classWorkerURL: worker NATIVO servito da /public (fuori da webpack —
    // il worker bundlato trasforma import(coreURL) in require e muore con
    // "Cannot find module"). worker.js+const.js+errors.js copiati in
    // public/ffmpeg accanto al core: gli import ESM relativi si risolvono.
    await ff.load({
      classWorkerURL: `${window.location.origin}/ffmpeg/worker.js`,
      coreURL: `${window.location.origin}/ffmpeg/ffmpeg-core.js`,
      wasmURL: `${window.location.origin}/ffmpeg/ffmpeg-core.wasm`,
    });
    ffRef.current = ff;
    return ff;
  };

  const run = async (label: string, args: string[], outName: string, mime: string) => {
    if (!file) return;
    setBusy(label);
    setProgress(0);
    setError(null);
    setOut(null);
    try {
      const ff = await getFF();
      const { fetchFile } = await import("@ffmpeg/util");
      const inName = "in" + (file.name.match(/\.\w+$/)?.[0] ?? ".mp4");
      await ff.writeFile(inName, await fetchFile(file));
      const full = args.map((a) => (a === "__IN__" ? inName : a));
      await ff.exec(full);
      const data = await ff.readFile(outName);
      const blob = new Blob([data], { type: mime });
      if (!blob.size) throw new Error("output vuoto / empty output");
      setOut({ name: outName, url: URL.createObjectURL(blob), size: blob.size });
      await ff.deleteFile(inName).catch(() => {});
      await ff.deleteFile(outName).catch(() => {});
    } catch (e: any) {
      setError(String(e?.message || e));
    } finally {
      setBusy(null);
    }
  };

  // L'output segue SEMPRE il contenitore dell'input (-c copy non transcodifica:
  // vp8 dentro un .mp4 sarebbe invalido). mp4/mov → .m4a per l'audio (AAC),
  // webm/mkv → .ogg (Opus/Vorbis).
  const ext = (file?.name.match(/\.(\w+)$/)?.[1] || "mp4").toLowerCase();
  const vMime = file?.type || "video/mp4";
  const isMp4Family = ["mp4", "mov", "m4v"].includes(ext);

  const doTrim = () =>
    run(
      t("video.export"),
      ["-ss", String(start), "-to", String(end), "-i", "__IN__", "-c", "copy", `trim.${ext}`],
      `trim.${ext}`,
      vMime,
    );

  const doAudio = () =>
    run(
      t("video.audio"),
      ["-i", "__IN__", "-vn", "-acodec", "copy", isMp4Family ? "audio.m4a" : "audio.ogg"],
      isMp4Family ? "audio.m4a" : "audio.ogg",
      isMp4Family ? "audio/mp4" : "audio/ogg",
    );

  const doFrame = () => {
    const v = videoRef.current;
    if (!v) return;
    const cv = document.createElement("canvas");
    cv.width = v.videoWidth;
    cv.height = v.videoHeight;
    cv.getContext("2d")?.drawImage(v, 0, 0);
    cv.toBlob((b) => {
      if (!b) return;
      setOut({ name: "frame.png", url: URL.createObjectURL(b), size: b.size });
    }, "image/png");
  };

  const setFromPlayhead = (which: "start" | "end") => {
    const tcur = videoRef.current?.currentTime ?? 0;
    if (which === "start") setStart(Math.min(tcur, end - 0.1));
    else setEnd(Math.max(tcur, start + 0.1));
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-sky-50">
      <header className="h-16 border-b bg-white/70 backdrop-blur flex items-center px-6 gap-4">
        <Link href="/" className="font-bold text-xl tracking-tight text-violet-700">
          Immaginia
        </Link>
        <span className="text-sm text-slate-500">
          {t("video.title")}{" "}
          <span className="ml-1 text-[13.5px] font-semibold uppercase bg-violet-100 text-violet-700 rounded-full px-2 py-0.5">
            beta
          </span>
        </span>
        <div className="ml-auto">
          <Link
            href="/dashboard"
            className="text-sm text-violet-700 hover:underline underline-offset-2"
          >
            {t("video.backToDashboard")}
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-semibold text-slate-800">{t("video.h1")}</h1>
        <p className="text-slate-500 mt-2 text-[15px]">{t("video.sub")}</p>

        {!url && (
          <label
            data-testid="video-drop"
            className="mt-8 flex flex-col items-center justify-center gap-3 border-2 border-dashed border-violet-300 rounded-3xl bg-white/60 py-16 cursor-pointer hover:border-violet-500 hover:bg-violet-50/50 transition"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              onFile(e.dataTransfer.files?.[0]);
            }}
          >
            <div className="text-5xl">🎬</div>
            <p className="text-slate-700 font-medium">{t("video.drop")}</p>
            <p className="text-xs text-slate-400">{t("video.privacy")}</p>
            <input
              type="file"
              accept="video/*"
              className="hidden"
              data-testid="video-input"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </label>
        )}

        {url && (
          <div className="mt-8 space-y-5">
            <video
              ref={videoRef}
              src={url}
              controls
              crossOrigin="anonymous"
              onLoadedMetadata={onMeta}
              className="w-full rounded-2xl border bg-black shadow-sm"
              data-testid="video-player"
            />

            {/* Taglio */}
            <div className="bg-white rounded-2xl border p-5 space-y-4">
              <p className="font-medium text-slate-700">{t("video.trim")}</p>
              <div className="grid grid-cols-2 gap-4">
                {([
                  ["start", start, setStart] as const,
                  ["end", end, setEnd] as const,
                ]).map(([key, val, setter]) => (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs uppercase tracking-wide text-slate-400">
                        {t(`video.${key}`)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setFromPlayhead(key)}
                        className="text-[13px] text-violet-700 hover:underline underline-offset-2"
                      >
                        {t("video.useCurrent")}
                      </button>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={dur || 0}
                      step={0.1}
                      value={val}
                      data-testid={`video-${key}`}
                      onChange={(e) => setter(parseFloat(e.target.value))}
                      className="w-full accent-violet-600"
                    />
                    <p className="text-sm font-mono text-slate-600">{fmt(val)}</p>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400">
                {t("video.selection", {
                  n: fmt(Math.max(0, end - start)),
                })}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={!!busy || end - start <= 0}
                  onClick={doTrim}
                  data-testid="video-export"
                  className="h-11 px-5 rounded-xl bg-violet-600 text-white text-sm font-medium hover:bg-violet-700 disabled:opacity-50 transition"
                >
                  {busy ? `${busy}… ${progress}%` : t("video.export")}
                </button>
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={doAudio}
                  data-testid="video-audio"
                  className="h-11 px-5 rounded-xl border border-violet-200 bg-white text-sm font-medium text-violet-700 hover:bg-violet-50 disabled:opacity-50 transition"
                >
                  {t("video.audio")}
                </button>
                <button
                  type="button"
                  disabled={!!busy}
                  onClick={doFrame}
                  data-testid="video-frame"
                  className="h-11 px-5 rounded-xl border border-violet-200 bg-white text-sm font-medium text-violet-700 hover:bg-violet-50 disabled:opacity-50 transition"
                >
                  {t("video.frame")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setUrl("");
                    setOut(null);
                  }}
                  className="h-11 px-5 rounded-xl text-sm text-slate-500 hover:text-slate-700 transition"
                >
                  {t("video.another")}
                </button>
              </div>
              {error && (
                <p className="text-sm text-rose-600" data-testid="video-error">
                  {t("video.error")} — {error}
                </p>
              )}
              {out && (
                <div
                  className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3"
                  data-testid="video-out"
                >
                  <p className="text-sm text-emerald-800">
                    {t("video.ready")}{" "}
                    <span className="font-mono">
                      {out.name} · {(out.size / 1e6).toFixed(2)}MB
                    </span>
                  </p>
                  <a
                    href={out.url}
                    download={out.name}
                    className="text-sm font-medium text-emerald-700 underline underline-offset-2"
                  >
                    {t("video.download")}
                  </a>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-400">{t("video.note")}</p>
          </div>
        )}
      </main>
    </div>
  );
}
