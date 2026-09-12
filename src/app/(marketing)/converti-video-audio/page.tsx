import type { Metadata } from "next";

import Link from "next/link";

import { Briciole } from "@/components/briciole";

import { ConvertitoreAudio } from "./convertitore";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import { BlocchiPagina, riscrittura } from "@/lib/page-content-react";

import "../immaginia-landing.css"; // i blocchi del pannello usano .page-block*

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 158 — la porta d'ingresso pubblica: «convertire video in audio».
//
// Lo Studio Video sa estrarre l'audio, ma chi cercava proprio la conversione
// non trovava Immaginia: nessuna pagina-strumento, nessuna riga nella
// sitemap (measured 16/8). Qui si carica un video qualunque, senza account,
// e si sceglie MP3 (192 kbps, ricodificato con libmp3lame) o WAV (senza
// compressioni). Tutto nel browser con ffmpeg.wasm self-hostato: il file
// non lascia mai il computer, ed e' la differenza vera dai servizi a cui lo
// carichi. I limiti sono scritti in pagina, come ogni pagina-strumento.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: "Convertire video in audio (MP3, WAV) · Immaginia",
  description:
    "Da un video a un file audio MP3 o WAV, gratis e sul tuo computer: la conversione avviene nel browser e il file non viene caricato da nessuna parte.",
  alternates: { canonical: "/converti-video-audio" },
  openGraph: {
    title: "Convertire video in audio (MP3, WAV) · Immaginia",
    description:
      "MP3 a 192 kbps o WAV senza compressioni, ricodificati per davvero — non un cambio di contenitore. Il file non esce dal tuo browser.",
    url: "/converti-video-audio",
    type: "website",
    images: ["/og.jpg"],
  },
};

export default async function ConvertiVideoAudioPage() {
  // Voce 90 t2 (lettera 267): la pagina legge i blocchi pubblicati dal pannello.
  const contenuto = await contenutoPubblicatoDiPagina("converti-video-audio");
  return (
    <main className="min-h-[70vh] bg-background">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <Briciole
          percorso="/converti-video-audio"
          foglia="Converti video in audio"
          className="text-[14px] text-muted-foreground"
        />
        <h1 className="mt-4 text-[34px] font-bold leading-tight text-foreground">
          {riscrittura(contenuto, "hero", "heading") ?? "Convertire un video in audio"}
        </h1>
        <p data-testid="vva-lead" className="mt-3 text-[17px] leading-relaxed text-muted-foreground">
          {riscrittura(contenuto, "hero", "body") ?? (
            <>
              MP3 a 192 kbps o WAV senza compressioni: la conversione avviene nel
              tuo browser e il video non viene caricato da nessuna parte, nostra o
              di altri — non perché lo promettiamo, ma perché non esce dal
              computer.
            </>
          )}
        </p>

        <div className="mt-8 flex justify-center">
          <ConvertitoreAudio />
        </div>

        <ul data-testid="vva-limiti" className="mt-10 list-disc space-y-2 pl-6 text-[15px] text-muted-foreground">
          <li>La prima conversione scarica il motore (circa 30 MB), poi resta in cache.</li>
          <li>Un video senza traccia audio te lo diciamo a parole, non con un errore grezzo.</li>
          <li>Se il tuo browser non sa fare MP3, il file esce in WAV e te lo diciamo.</li>
          <li>
            Per estrarre l&apos;audio da un montaggio con più clip,{" "}
            <Link href="/video" className="underline">
              lo Studio Video
            </Link>{" "}
            lo fa dal filmato finito.
          </li>
        </ul>

        <BlocchiPagina contenuto={contenuto} />
      </div>
    </main>
  );
}
