"use client";

// ─────────────────────────────────────────────────────────────────────────────
// GENERATORE DI IMMAGINI — pagina dedicata (26/7, punto 8 della coda).
//
// Il generatore esisteva già, ma **solo dentro l'editor**, in un pannello
// laterale: per provarlo bisognava creare un progetto, aprire l'editor e
// trovare la voce giusta. Chi arriva da una ricerca cercando «generatore
// immagini AI gratis» non farà mai quei tre passi. Pixlr, che Marco ha portato
// come riferimento, ha una pagina per ogni strumento: si arriva, si prova, e
// solo dopo si scopre che c'è un editor intero dietro.
//
// Tre scelte deliberate:
//
// · **Le proporzioni ci sono davvero.** Non sono un ritaglio dopo: la misura
//   viene passata al modello, perché un 16:9 generato è composto diversamente
//   da un quadrato tagliato.
//
// · **I limiti sono scritti in pagina, non nascosti in un aiuto.** Un servizio
//   gratuito che tace sulla coda fa sembrare un guasto ogni attesa lunga.
//
// · **Le immagini non si salvano da nessuna parte.** Restano in memoria finché
//   la pagina è aperta, e lo diciamo prima — non dopo che qualcuno ha chiuso
//   la finestra.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Download,
  History,
  ImageIcon,
  Loader2,
  PencilRuler,
  RotateCcw,
  Sparkles,
} from "lucide-react";

import {
  HISTORY_KEY,
  addGeneration,
  parseHistory,
  timeAgo,
  type GenerationEntry,
} from "@/lib/generation-history";
import { buildImageProject } from "@/lib/image-to-project";
// Il tetto si legge da dove e' definito: scriverlo «100» qui sarebbe la
// seconda copia di un numero, e la prima a diventare falsa.
import { TETTO_IMMAGINI_PRO } from "@/lib/immagini-tenute";
import { ThumbImg } from "@/app/(dashboard)/thumb-img";

import {
  IMAGE_LIMITS,
  IMAGE_RATIOS,
  IMAGE_STYLES,
  buildImagePrompt,
  canGenerate,
  promptAdvice,
  ratioSize,
} from "@/lib/image-prompt";
import { cn } from "@/lib/utils";

interface Generated {
  id: string;
  url: string;
  prompt: string;
  ratio: string;
}

/** Un'immagine conservata sul server (voce 58). L'URL e' nostro, non del bucket. */
interface Tenuta {
  chiave: string;
  url: string;
  prompt: string;
  width: number;
  height: number;
  createdAt: string;
}

const ESEMPI = [
  "un faro sulla scogliera al tramonto, mare mosso, luce dorata",
  "scrivania di legno vista dall'alto con caffè, quaderno e piante",
  "volpe rossa addormentata nella neve, bosco sfocato sullo sfondo",
  "città futuristica di notte vista dall'alto, luci al neon, pioggia",
];

export const GeneraClient = ({ isLoggedIn }: { isLoggedIn: boolean }) => {
  const router = useRouter();
  const [prompt, setPrompt] = useState("");
  const [storico, setStorico] = useState<GenerationEntry[]>([]);
  const [apertura, setApertura] = useState<string | null>(null);
  const [style, setStyle] = useState<string>("nessuno");
  const [ratio, setRatio] = useState<string>("quadrato");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [images, setImages] = useState<Generated[]>([]);
  // ── «Le immagini generate restano tue» (voce 58, 7/8) ────────────────────
  // Sono quelle conservate sul server per chi ha il Pro, e sono cosa DIVERSA
  // da `images`: quelle vivono nella pagina e muoiono con lei. Queste esistono
  // ancora domani, ed e' tutto il punto della voce.
  const [tenute, setTenute] = useState<Tenuta[]>([]);

  const advice = useMemo(() => promptAdvice(prompt), [prompt]);
  const size = ratioSize(ratio);
  const ready = canGenerate(prompt) && !busy;

  // La cronologia vive nel browser: si legge una volta al montaggio. Se non è
  // leggibile (navigazione privata, spazio pieno) si va avanti senza — una
  // cronologia è un aiuto, non un requisito.
  useEffect(() => {
    try {
      setStorico(parseHistory(window.localStorage.getItem(HISTORY_KEY)));
    } catch {
      setStorico([]);
    }
  }, []);

  // Le immagini conservate si chiedono al server, una volta, all'apertura.
  // ⚠️ E' QUESTA la riga che rende vera la promessa: senza, «restano tue»
  // varrebbe finche' non chiudi la scheda — cioe' esattamente quello che
  // succedeva prima. Chi non ha il Pro riceve un elenco vuoto e non vede
  // niente: nessun cartello, nessuna offerta in faccia a chi sta lavorando.
  const caricaTenute = useCallback(async () => {
    if (!isLoggedIn) return;
    try {
      const r = await fetch("/api/ai/immagini");
      if (!r.ok) return;
      const b = (await r.json()) as { immagini?: Tenuta[] };
      setTenute(Array.isArray(b.immagini) ? b.immagini : []);
    } catch {
      /* offline o rotta assente: la pagina resta usabile senza */
    }
  }, [isLoggedIn]);

  useEffect(() => {
    void caricaTenute();
  }, [caricaTenute]);

  const ricorda = useCallback((entry: GenerationEntry) => {
    setStorico((current) => {
      const dopo = addGeneration(current, entry);
      try {
        window.localStorage.setItem(HISTORY_KEY, JSON.stringify(dopo));
      } catch {
        /* spazio esaurito o browser che non lo concede: non è un errore */
      }
      return dopo;
    });
  }, []);

  /**
   * «Apri nell'editor»: crea un progetto con l'immagine dentro e ci porta.
   *
   * Prima bisognava scaricare il file, creare un progetto e ricaricarlo a mano:
   * tre gesti per una sola intenzione.
   */
  const apriNellEditor = async (image: Generated) => {
    setApertura(image.id);
    setError(null);
    try {
      const size = ratioSize(image.ratio);
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          buildImageProject({
            dataUrl: image.url,
            width: size.width,
            height: size.height,
            prompt: image.prompt,
          }),
        ),
      });
      const body = await response.json().catch(() => ({}));
      const id = body?.data?.id;
      if (!response.ok || !id) {
        setError(
          "Non riesco a creare il progetto. Puoi comunque scaricare l'immagine qui sotto.",
        );
        return;
      }
      router.push(`/editor/${id}`);
    } catch {
      setError("Non riesco a creare il progetto: rete non raggiungibile.");
    } finally {
      setApertura(null);
    }
  };

  const generate = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/ai/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: buildImagePrompt(prompt, style), ratio }),
      });
      if (response.status === 401) {
        setError("Per generare serve un account: è gratuito e ci vuole un minuto.");
        return;
      }
      if (response.status === 429) {
        setError(
          "Hai raggiunto il limite di 8 immagini al minuto: aspetta una manciata di secondi e riprova.",
        );
        return;
      }
      const body = (await response.json().catch(() => ({}))) as {
        data?: string;
        error?: string;
      };
      if (!body.data) {
        // Il messaggio del servizio, se c'è, vale più di un nostro generico:
        // «quota esaurita» e «modello occupato» richiedono risposte diverse.
        setError(
          body.error
            ? `Non riuscita: ${body.error}`
            : "Non riuscita: il servizio gratuito è occupato. Riprova fra qualche secondo.",
        );
        return;
      }
      setImages((current) => [
        {
          id: `${current.length}-${prompt.slice(0, 12)}`,
          url: body.data as string,
          prompt,
          ratio,
        },
        ...current,
      ]);
      // La ricetta si ricorda solo quando la generazione è riuscita: una
      // cronologia piena di tentativi falliti non aiuta a ritrovare un'idea.
      ricorda({ prompt, style, ratio, at: Date.now() });
      // Se il server l'ha conservata, l'elenco si rilegge: cosi' la striscia
      // qui sotto e' gia' aggiornata prima che qualcuno chiuda la pagina, e
      // soprattutto e' aggiornata con quello che il SERVER dice di avere — non
      // con quello che il browser crede di aver mandato.
      if ((body as { tenuta?: string }).tenuta) void caricaTenute();
    } catch {
      setError("Non riuscita: rete non raggiungibile.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-5 pb-24 sm:px-8">
      {/* ── Il modulo ── */}
      <section
        data-testid="genera-form"
        className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 sm:p-8"
      >
        <label className="block">
          <span className="text-[16px] font-semibold text-white">
            Descrivi l&apos;immagine che vuoi
          </span>
          <textarea
            value={prompt}
            rows={3}
            maxLength={2000}
            data-testid="genera-prompt"
            placeholder="Per esempio: un faro sulla scogliera al tramonto, mare mosso, luce dorata"
            onChange={(event) => setPrompt(event.target.value)}
            className="mt-2 w-full resize-y rounded-xl border border-white/15 bg-[#0f1115] px-4 py-3 text-[16px] leading-7 text-white placeholder:text-slate-500"
          />
        </label>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="self-center text-[14px] text-slate-400">Esempi:</span>
          {ESEMPI.map((esempio) => (
            <button
              key={esempio}
              type="button"
              onClick={() => setPrompt(esempio)}
              className="rounded-full border border-white/15 px-3 py-1.5 text-[14px] text-slate-300 transition hover:bg-white/10"
            >
              {esempio.split(",")[0]}
            </button>
          ))}
        </div>

        {advice.length > 0 && (
          <ul data-testid="genera-advice" className="mt-4 space-y-2">
            {advice.map((line) => (
              <li
                key={line}
                className="rounded-lg border border-amber-800/60 bg-amber-950/40 px-4 py-2.5 text-[14.5px] leading-6 text-amber-200"
              >
                {line}
              </li>
            ))}
          </ul>
        )}

        {/* ── Stile e proporzioni ── */}
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-[15px] font-semibold text-white">Stile</p>
            <p className="mt-0.5 text-[13.5px] leading-5 text-slate-400">
              È un suggerimento aggiunto alla descrizione, non un filtro
              applicato dopo.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {IMAGE_STYLES.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={style === entry.id}
                  data-testid={`genera-style-${entry.id}`}
                  onClick={() => setStyle(entry.id)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-[14.5px] font-medium transition",
                    style === entry.id
                      ? "border-violet-400 bg-violet-600 text-white"
                      : "border-white/15 text-slate-300 hover:bg-white/10",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[15px] font-semibold text-white">Proporzioni</p>
            <p className="mt-0.5 text-[13.5px] leading-5 text-slate-400">
              {size.width}×{size.height} pixel — la misura arriva al modello,
              non è un ritaglio successivo.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {IMAGE_RATIOS.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  aria-pressed={ratio === entry.id}
                  data-testid={`genera-ratio-${entry.id}`}
                  onClick={() => setRatio(entry.id)}
                  className={cn(
                    "rounded-full border px-4 py-2 text-[14.5px] font-medium transition",
                    ratio === entry.id
                      ? "border-violet-400 bg-violet-600 text-white"
                      : "border-white/15 text-slate-300 hover:bg-white/10",
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* ── Azione ── */}
        <div className="mt-7 flex flex-wrap items-center gap-4">
          {!isLoggedIn ? (
            <Link
              href="/sign-up"
              data-testid="genera-signup"
              className="inline-flex h-13 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-[16px] font-semibold text-white transition hover:brightness-110"
            >
              <Sparkles className="size-5" aria-hidden="true" />
              Crea un account gratuito per generare
            </Link>
          ) : (
            <button
              type="button"
              disabled={!ready}
              onClick={() => void generate()}
              data-testid="genera-send"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-6 py-3.5 text-[16px] font-semibold text-white transition hover:brightness-110 disabled:opacity-40"
            >
              {busy ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="size-5" aria-hidden="true" />
              )}
              {busy ? "Sto generando…" : "Genera l'immagine"}
            </button>
          )}
          {busy && (
            <span className="text-[14.5px] text-slate-400">
              Di solito servono 10–30 secondi.
            </span>
          )}
        </div>

        {error && (
          <p
            data-testid="genera-error"
            className="mt-4 rounded-lg border border-rose-800 bg-rose-950/50 px-4 py-3 text-[15px] leading-6 text-rose-200"
          >
            {error}
          </p>
        )}
      </section>

      {/* ── I risultati ── */}
      {images.length > 0 && (
        <section className="mt-10" data-testid="genera-results">
          <h2 className="text-[22px] font-bold text-white">
            Immagini generate in questa sessione
          </h2>
          <p className="mt-1 text-[14.5px] leading-6 text-slate-400">
            Non sono salvate da nessuna parte: scarica quelle che vuoi tenere
            prima di chiudere la pagina.
          </p>
          <div className="mt-5 grid gap-6 sm:grid-cols-2">
            {images.map((image) => (
              <figure
                key={image.id}
                data-testid="genera-result-item"
                className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]"
              >
                {/* `unoptimized`: l'immagine è un data URL già pronto, non un
                    file su disco — passarla all'ottimizzatore di Next non
                    avrebbe nulla da ottimizzare. Le misure le conosciamo dalle
                    proporzioni scelte, quindi il posto resta occupato prima
                    che l'immagine compaia e la pagina non salta. */}
                <Image
                  src={image.url}
                  alt={image.prompt}
                  width={ratioSize(image.ratio).width}
                  height={ratioSize(image.ratio).height}
                  unoptimized
                  className="h-auto w-full bg-black object-contain"
                />
                <figcaption className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <span className="max-w-[60%] truncate text-[14px] text-slate-400">
                    {image.prompt}
                  </span>
                  <span className="flex flex-wrap items-center gap-2">
                    <a
                      href={image.url}
                      download={`immaginia-${image.ratio}.png`}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-[14.5px] font-medium text-slate-200 transition hover:bg-white/10"
                    >
                      <Download className="size-4" aria-hidden="true" />
                      Scarica
                    </a>
                    <button
                      type="button"
                      disabled={apertura === image.id}
                      data-testid="genera-apri-editor"
                      onClick={() => void apriNellEditor(image)}
                      className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-[14.5px] font-medium text-white transition hover:bg-white/20 disabled:opacity-50"
                    >
                      {apertura === image.id ? (
                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <PencilRuler className="size-4" aria-hidden="true" />
                      )}
                      {apertura === image.id ? "Apro…" : "Apri nell'editor"}
                    </button>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* ── Cronologia delle idee ──
          Si conservano le RICETTE, non le immagini: un data URL da un megabyte
          riempirebbe lo spazio del browser in due generazioni. Ed è quasi
          sempre la ricetta che serve: si riprova la stessa idea cambiando una
          parola, o si rigenera perché il primo risultato era sfortunato. */}
      {storico.length > 0 && (
        <section className="mt-10" data-testid="genera-storico">
          <h2 className="flex items-center gap-2 text-[20px] font-bold text-white">
            <History className="size-5 text-violet-300" aria-hidden="true" />
            Le tue ultime richieste
          </h2>
          <p className="mt-1 text-[14.5px] leading-6 text-slate-400">
            Restano su questo computer, non sui nostri server. Le immagini no:
            solo il testo con cui le hai chieste.
          </p>
          <ul className="mt-4 flex flex-col gap-2">
            {storico.map((voce) => (
              <li
                key={`${voce.at}-${voce.prompt}`}
                data-testid="genera-storico-voce"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] text-slate-200">
                    {voce.prompt}
                  </span>
                  <span className="text-[13px] text-slate-500">
                    {IMAGE_STYLES.find((s) => s.id === voce.style)?.label ??
                      voce.style}{" "}
                    · {ratioSize(voce.ratio).label} · {timeAgo(voce.at, Date.now())}
                  </span>
                </span>
                <button
                  type="button"
                  data-testid="genera-rigenera"
                  onClick={() => {
                    setPrompt(voce.prompt);
                    setStyle(voce.style);
                    setRatio(voce.ratio);
                    if (isLoggedIn) void generate();
                  }}
                  className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-[14.5px] font-medium text-slate-200 transition hover:bg-white/10"
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Rigenera
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Le tue immagini conservate (voce 58, 7/8) ──
          Compare SOLO se ce n'e' almeno una. Chi non ha il Pro riceve un
          elenco vuoto e non vede nessuna sezione: niente cartello «questa
          roba e' per chi paga» davanti a chi sta lavorando gratis. La
          promessa la fa /prezzi; questa pagina la mantiene e basta. */}
      {tenute.length > 0 && (
        <section className="mt-12" data-testid="genera-tenute">
          <h2 className="flex items-center gap-2 text-[20px] font-bold text-white">
            <ImageIcon className="size-5 text-violet-300" aria-hidden="true" />
            Le tue immagini
          </h2>
          <p className="mt-2 text-[15.5px] leading-7 text-slate-400">
            Conservate per te: le ritrovi qui anche domani. Teniamo le ultime{" "}
            {TETTO_IMMAGINI_PRO} — quando ne generi una nuova, esce la più vecchia.
          </p>
          <ul className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {tenute.map((img) => (
              <li
                key={img.chiave}
                className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.03]"
              >
                {/* `ThumbImg` e non un `<img>` qui: sono file nostri serviti
                    da /api/files, di misure arbitrarie, quindi `next/image`
                    non va — ma la disattivazione della regola sta in UN posto
                    solo, che e' il motivo per cui quel componente esiste.
                    ⚠️ Scritto prima con un `<img>` grezzo: il budget si e'
                    fatto rosso a 47 su 46 e ha fatto bene. Una funzione nuova
                    paga il suo posto, il tetto resta dov'e'. */}
                <ThumbImg
                  src={img.url}
                  alt={img.prompt || "Immagine generata"}
                  className="aspect-square w-full bg-black/30 object-cover"
                />
                <p
                  className="px-3 py-2 text-[13.5px] leading-5 text-slate-400"
                  title={img.prompt}
                >
                  {img.prompt.slice(0, 60) || "senza descrizione"}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── I limiti, dichiarati ── */}
      <section className="mt-12" data-testid="genera-limits">
        <h2 className="flex items-center gap-2 text-[20px] font-bold text-white">
          <ImageIcon className="size-5 text-violet-300" aria-hidden="true" />
          Che cosa aspettarsi, onestamente
        </h2>
        <ul className="mt-4 flex flex-col gap-3">
          {IMAGE_LIMITS.map((limit) => (
            <li
              key={limit}
              className="rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4 text-[15.5px] leading-7 text-slate-300"
            >
              {limit}
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[15.5px] leading-7 text-slate-400">
          Vuoi ritoccare, ritagliare o comporre quello che hai generato?{" "}
          <Link href="/editor" className="font-semibold text-violet-300 underline">
            Apri l&apos;editor
          </Link>{" "}
          — è lo stesso strumento, con tutto il resto intorno.
        </p>
      </section>
    </div>
  );
};
