"use client";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 158 — la porta d'ingresso pubblica: «convertire video in audio».
//
// Lo Studio Video sapeva estrarre l'audio, ma chi cercava proprio la
// conversione non trovava Immaginia: nessuna pagina-strumento, nessuna riga
// nella sitemap. Qui si carica un video qualunque (nessun account) e si sceglie
// MP3 o WAV: la conversione avviene nel browser con lo stesso ffmpeg.wasm
// self-hostato dello Studio, e i byte prodotti vengono riconosciuti prima di
// consegnarli (stessa promessa, stesso modulo `audio-export`).
// ─────────────────────────────────────────────────────────────────────────────

import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
// ⚠️ IMPORT PER EFFETTO, come la pagina del Studio Video: le chiavi video.*
// e vva.* stanno in en-video.ts per non pesare sul pacco di ogni pagina.
import { enVideo } from "@/lib/i18n/en-video";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enVideo);

import {
  comandiConversioneAudio,
  conversioneRiuscita,
  mimeAudio,
  nomeUscitaAudio,
} from "@/lib/video/audio-export";

type FFmpegLike = {
  writeFile: (n: string, d: Uint8Array) => Promise<boolean>;
  exec: (a: string[]) => Promise<number>;
  readFile: (n: string) => Promise<Uint8Array>;
  deleteFile: (n: string) => Promise<boolean>;
  on?: (e: string, cb: (d: { progress: number }) => void) => void;
};

export function ConvertitoreAudio() {
  const { t } = useI18n();
  const [file, setFile] = useState<File | null>(null);
  const [formato, setFormato] = useState<"mp3" | "wav">("mp3");
  const [busy, setBusy] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);
  const [pronto, setPronto] = useState<{ url: string; size: number; name: string } | null>(null);
  const ffRef = useRef<FFmpegLike | null>(null);

  const caricaFFmpeg = async (): Promise<FFmpegLike> => {
    if (ffRef.current) return ffRef.current;
    const { FFmpeg } = await import("@ffmpeg/ffmpeg");
    const ff = new FFmpeg();
    await ff.load({
      classWorkerURL: `${window.location.origin}/ffmpeg/worker.js`,
      coreURL: `${window.location.origin}/ffmpeg/ffmpeg-core.js`,
      wasmURL: `${window.location.origin}/ffmpeg/ffmpeg-core.wasm`,
    });
    ffRef.current = ff as unknown as FFmpegLike;
    return ffRef.current;
  };

  const converti = async () => {
    if (!file || busy) return;
    setBusy(true);
    setErrore(null);
    setPronto(null);
    try {
      const ff = await caricaFFmpeg();
      const { fetchFile } = await import("@ffmpeg/util");
      const ext = (file.name.match(/\.(\w+)$/)?.[1] || "mp4").toLowerCase();
      const inName = `v.${ext}`;
      await ff.writeFile(inName, await fetchFile(file));
      const ordine: ("mp3" | "wav")[] = formato === "mp3" ? ["mp3", "wav"] : ["wav"];
      for (const f of ordine) {
        const outName = nomeUscitaAudio(f);
        await ff.exec(comandiConversioneAudio(f, inName, outName)).catch(() => {});
        const data = await ff.readFile(outName).catch(() => null);
        await ff.deleteFile(outName).catch(() => {});
        if (data && conversioneRiuscita(f, data)) {
          const blob = new Blob([data], { type: mimeAudio(f) });
          setPronto({
            url: URL.createObjectURL(blob),
            size: blob.size,
            name: outName,
          });
          await ff.deleteFile(inName).catch(() => {});
          return;
        }
      }
      setErrore(t("video.noAudio"));
      await ff.deleteFile(inName).catch(() => {});
    } catch (e) {
      setErrore(String((e as Error)?.message || e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="convertitore-audio" className="w-full max-w-xl space-y-4">
      <label className="block rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer">
        <input
          type="file"
          accept="video/*"
          className="hidden"
          onChange={(e) => {
            setFile(e.target.files?.[0] ?? null);
            setPronto(null);
            setErrore(null);
          }}
        />
        <span className="text-[15px]">
          {file ? file.name : t("vva.drop")}
        </span>
      </label>

      <div className="flex items-center gap-2" data-testid="vva-formati">
        {(["mp3", "wav"] as const).map((f) => (
          <button
            key={f}
            type="button"
            data-testid={`vva-${f}`}
            aria-pressed={formato === f}
            onClick={() => setFormato(f)}
            className={`rounded-lg border px-3 py-2 text-[14px] font-medium ${
              formato === f ? "border-foreground bg-foreground text-background" : "text-foreground"
            }`}
          >
            {f === "mp3" ? t("video.audioMp3") : t("video.audioWav")}
          </button>
        ))}
      </div>

      <Button
        onClick={converti}
        disabled={!file || busy}
        data-testid="vva-converti"
        className="w-full"
      >
        {busy ? "…" : `${t("video.audio")} →`}
      </Button>

      {errore && (
        <p data-testid="vva-errore" className="text-[15px] text-red-600">
          {errore}
        </p>
      )}
      {pronto && (
        <a
          data-testid="vva-pronto"
          href={pronto.url}
          download={pronto.name}
          className="block rounded-xl bg-emerald-600 px-4 py-3 text-center text-[15px] font-semibold text-primary-foreground"
        >
          {pronto.name} · {(pronto.size / 1_000_000).toFixed(1)} MB
        </a>
      )}
    </div>
  );
}
