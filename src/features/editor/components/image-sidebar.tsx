"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Loader, Search, X } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { useGetImages } from "@/features/images/api/use-get-images";

import { cn } from "@/lib/utils";
import { useI18n, type TranslationKey } from "@/lib/i18n";
import { client } from "@/lib/hono";
import { UploadButton } from "@/lib/uploadthing";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";
import { caricaImmagine, caricaVideo, preparaVideo } from "@/features/storage/carica";
import { annunciaDopoInserimento } from "@/features/editor/utils/editor-annuncio";
import { MAX_UPLOAD_MB, MAX_VIDEO_MB } from "@/lib/upload-limits";
import { MusicaMedia } from "./musica-media";

// Attribuzione richiesta dalle linee guida Unsplash
const UTM = "?utm_source=immaginia&utm_medium=referral";

// Il minimo che serve alla UI, comune a Unsplash (random/ricerca) e riserva
type StockImage = {
  id: string;
  urls: { small?: string; regular: string; thumb?: string };
  alt_description?: string | null;
  links: { html: string; download_location?: string };
  user: { name: string; links?: { html: string } };
};

interface ImageSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}


// ── IL TAB DEI VIDEO (voce 237, 26/8 — da Polotno: «Videos by Pexels») ──
// La ricerca passa dalla nostra rotta (stessa chiave Pexels delle foto, stessa
// firma del proxy), il clic mette il filmato sulla tela con `addVideo` — la
// strada del caricamento, voce 159. La sorgente è dichiarata come vuole
// Pexels: «Video di Pexels», con il collegamento.
type StockVideo = {
  id: string;
  duration: number;
  image: string;
  user: { name: string };
  url: string;
  file: string;
  width: number;
  height: number;
};

const VideoTab = ({
  editor,
  lang,
}: {
  editor: Editor | undefined;
  lang: string;
}) => {
  const { t } = useI18n();
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");
  const [videos, setVideos] = useState<StockVideo[] | null>(null);
  const [stato, setStato] = useState<"carico" | "ok" | "vuoto" | "errore">("carico");
  const [inserendo, setInserendo] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    setStato("carico");
    const attesa = setTimeout(() => {
      fetch(`/api/images/videos/search?q=${encodeURIComponent(query)}`)
        .then((r) => r.json())
        .then((json) => {
          if (!vivo) return;
          const dati = (json?.data ?? []) as StockVideo[];
          setVideos(dati);
          setStato(dati.length ? "ok" : "vuoto");
        })
        .catch(() => {
          if (vivo) setStato("errore");
        });
    }, 350);
    return () => {
      vivo = false;
      clearTimeout(attesa);
    };
  }, [query]);

  const metti = async (video: StockVideo) => {
    setInserendo(video.id);
    const idAttesa = toast.loading(t("media.videos.adding"));
    try {
      const messo = await editor?.addVideo(video.file);
      toast.dismiss(idAttesa);
      if (messo) toast.success(t("media.videos.added"));
      else toast.error(t("media.videos.error"));
    } catch {
      toast.dismiss(idAttesa);
      toast.error(t("media.videos.error"));
    } finally {
      setInserendo(null);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(term.trim());
        }}
        className="p-4 pb-2 relative"
      >
        <Search className="absolute left-7 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <Input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={t("images.search.placeholder")}
          className="pl-9"
          data-testid="video-search"
        />
      </form>
      <p className="px-4 pb-2 text-xs text-muted-foreground">
        {t("media.videos.by")}{" "}
        <Link
          href="https://www.pexels.com/videos/"
          target="_blank"
          className="underline hover:text-foreground"
        >
          Pexels
        </Link>
      </p>
      {stato === "carico" && (
        <div className="flex items-center justify-center flex-1">
          <Loader className="size-4 text-muted-foreground animate-spin" />
        </div>
      )}
      {stato === "errore" && (
        <div className="flex flex-col items-center justify-center flex-1 gap-2 px-6 text-center">
          <AlertTriangle className="size-4 text-muted-foreground" />
          <p className="text-xs text-muted-foreground">{t("media.videos.error")}</p>
        </div>
      )}
      {stato === "vuoto" && (
        <p className="flex items-center justify-center flex-1 px-6 text-center text-xs text-muted-foreground">
          {t("media.videos.none", { query })}
        </p>
      )}
      {stato === "ok" && videos && (
        <ScrollArea className="flex-1">
          <div className="grid grid-cols-2 gap-3 p-4 pt-0">
            {videos.map((v) => (
              <button
                key={v.id}
                type="button"
                data-testid="video-item"
                disabled={inserendo !== null}
                onClick={() => void metti(v)}
                className="group relative w-full overflow-hidden rounded-md border bg-muted hover:opacity-80 transition"
              >
                {/* L'anteprima è l'immagine che Pexels dà con il video: nulla
                    da decodificare in griglia, la rete ringrazia. */}
                <Image
                  src={v.image}
                  alt=""
                  className="object-cover"
                  fill
                  sizes="(max-width: 768px) 50vw, 160px"
                />
                <span className="absolute right-1 top-1 rounded bg-palcoscenico/70 px-1 py-0.5 text-[10px] font-medium text-primary-foreground tabular-nums">
                  {v.duration}s
                </span>
                {inserendo === v.id && (
                  <span className="absolute inset-0 grid place-items-center bg-palcoscenico/50">
                    <Loader className="size-4 animate-spin text-primary-foreground" />
                  </span>
                )}
              </button>
            ))}
          </div>
        </ScrollArea>
      )}
    </div>
  );
};

/** Le schede del pannello media nell'ordine di casa (voce 252): Foto,
 * Musica e — solo se il server dice che la chiave c'è — Video al centro. */
export const schedeMedia = (
  videoAbilitato: boolean,
): Array<readonly [chiave: "foto" | "video" | "musica", etichetta: TranslationKey]> => [
  ["foto", "media.tab.photo"],
  ...(videoAbilitato ? ([["video", "media.tab.video"]] as const) : []),
  ["musica", "media.tab.music"],
];


export const ImageSidebar = ({ editor, activeTool, onChangeActiveTool }: ImageSidebarProps) => {
  const campoFile = useRef<HTMLInputElement>(null);
  const [caricando, setCaricando] = useState(false);
  const { t, lang } = useI18n();
  // `shouldBlock` è vero per chi NON ha il Pro: è la stessa fonte che decide il
  // paywall, quindi non esiste una seconda idea di «chi ha pagato».
  const { shouldBlock } = usePaywall();
  // VOCE 237: il pannello diventa MEDIA — foto, video, e le due strade che
  // vivono già in Elementi (icone e forme) a un tocco.
  // ── LA SCHEDA VIDEO È SPENTA (voce del 2/9, osservazione di Marco in produzione) ──
// 163: la scheda Video è ACCESA DAL SERVER — /videos/abilitato risponde col
// booleano di pexelsEnabled(): con la chiave su Vercel la scheda c'è, senza
// non c'è (una scheda che non fa niente è peggio di una scheda assente).

const [tab, setTab] = useState<"foto" | "video" | "musica">("foto");
  // 163: la lettura all'apertura — false iniziale: chi non ha la chiave non
  // vede mai un lampeggio (lettera §2.2).
  const [videoAbilitato, setVideoAbilitato] = useState(false);
  useEffect(() => {
    let vivo = true;
    fetch("/api/images/videos/abilitato")
      .then((r) => (r.ok ? r.json() : null))
      .then((corpo: { data?: { abilitato?: boolean } } | null) => {
        if (vivo && corpo?.data?.abilitato === true) setVideoAbilitato(true);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);
  const [term, setTerm] = useState("");
  const [query, setQuery] = useState("");

  const {
    data,
    isLoading,
    isError,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
  } = useGetImages(query);

  // Unisce tutte le pagine caricate ed elimina i doppioni (le infornate
  // casuali possono ripetere qualche foto)
  const images = useMemo(() => {
    const flat = (data?.pages ?? []).flatMap((page): StockImage[] => page.data);
    const seen = new Set<string>();
    return flat.filter((image) => {
      if (seen.has(image.id)) return false;
      seen.add(image.id);
      return true;
    });
  }, [data]);

  // Totale risultati della ricerca (solo quando Unsplash lo comunica)
  const firstPage = data?.pages[0];
  const total =
    query && firstPage && "total" in firstPage ? firstPage.total : null;

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(term.trim());
  };

  const onClear = () => {
    setTerm("");
    setQuery("");
  };

  const onClose = () => {
    onChangeActiveTool("select");
  };

  // Cornice selezionata sul foglio? Il click su una foto la riempie (#76)
  const hasActiveFrame = !!editor?.getActiveFrame();

  // ── LA FOTO CHE NON ARRIVA (voce 95) ──
  // Il pannello ha gia' uno stato di attesa, ma e' quello della RICERCA:
  // l'inserimento e' un SECONDO caricamento — dalla rete al documento — e
  // finora era muto in tutti e due gli esiti. Il successo resta senza avviso
  // apposta: la foto che compare E' il segnale, e un avviso che lampeggia su un
  // inserimento veloce direbbe «guasto» invece di «fatto» (e' la ragione della
  // soglia dei 400 ms in `editor-elaborazione.ts`). Quello che mancava era il
  // terzo stato: un caricamento fallito non lo diceva nessuno.
  //
  // ⚠️ TORNA L'ESITO, E LE DUE STRADE PASSANO DALLA STESSA PORTA. La prima
  // stesura usciva di qui con `if (hasActiveFrame && editor?.fillFrameWithImage(url)) return;`,
  // cioe' scavalcava tutto proprio quando c'e' una cornice selezionata — la
  // strada che il pannello prende ogni volta che e' aperto un collage. E
  // tornava `void`, quindi chi chiamava non poteva sapere com'era andata.
  //
  // ⚠️ LA CORNICE SI GUARDA AL MOMENTO DELL'INSERIMENTO, non con
  // `hasActiveFrame` — che e' calcolato al disegno del pannello e serve al
  // cartello qui sotto. Fra il disegno e il clic la selezione puo' cambiare, e
  // il vecchio codice si reggeva proprio su quel ripiego: se non c'era piu' una
  // cornice, `fillFrameWithImage` tornava `false` e si finiva sul foglio.
  // `getActiveFrame()` e' la stessa domanda che si fa `fillFrameWithImage`
  // dentro di se', quindi le due strade non possono piu' dissentire.
  const placeImage = async (url: string): Promise<boolean> =>
    annunciaDopoInserimento({
      inserisci: () =>
        editor?.getActiveFrame()
          ? editor?.fillFrameWithImage(url)
          : editor?.addImage(url),
      riuscito: () => {},
      fallito: (errore) => {
        console.error("[immagini]", errore);
        // ⚠️ `toast.errorRetry` e NON `images.uploadFailed`: qui il file sul
        // nostro spazio c'e'; a non riuscire e' stato il piazzamento. Dire
        // «caricamento non riuscito» manderebbe a ricaricare una foto che e'
        // gia' caricata.
        toast.error(t("toast.errorRetry"));
      },
    });

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "images" ? "visible" : "hidden"
      )}
    >
      <ToolSidebarHeader title={t("images.title")} description={t("images.desc")} />
      {/* VOCE 252: tre sole tab — Foto, Video, Musica. Icone e forme tornano
          in Elementi (un posto solo, voce 237). La Musica usa la strada della
          voce 238: ricerca Openverse senza chiavi, anteprima, download. */}
      <div className={cn("grid gap-1 px-4 pt-4 pb-3", videoAbilitato ? "grid-cols-3" : "grid-cols-2")} data-testid="media-tabs">
        {schedeMedia(videoAbilitato).map(([chiave, etichetta]) => (
          <button
            key={chiave}
            type="button"
            data-testid={`media-tab-${chiave}`}
            aria-pressed={tab === chiave}
            onClick={() => setTab(chiave)}
            className={cn(
              "rounded-md py-1.5 text-[12px] font-medium transition",
              tab === chiave
                ? "bg-primary/10 text-marchio-testo"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {t(etichetta)}
          </button>
        ))}
      </div>
      {tab === "foto" && (
      <>
      <div className="p-4 border-b space-y-3">
        <form onSubmit={onSearch} className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={t("images.search.placeholder")}
            className="pl-9 pr-9"
          />
          {term && (
            <button
              type="button"
              onClick={onClear}
              aria-label={t("images.search.clear")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          )}
        </form>
        {/* ── IL CARICAMENTO PASSA DAL NOSTRO SPAZIO (29/7) ──
            Prima era UploadThing. Marco ha visto fallire una foto da 476 KB
            contro un limite di 16 MB: non era la misura, era il servizio
            esterno — e da fuori non e' nemmeno diagnosticabile, perche'
            risponde uguale a una chiave scaduta e a una quota finita.
            Lo spazio nostro serve gia' tutte le immagini del sito: tenere il
            caricamento altrove voleva dire due punti di rottura per una cosa
            sola, e uno dei due non lo governiamo. */}
        <input
          ref={campoFile}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
          className="hidden"
          data-testid="image-upload-input"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = ""; // così ricaricare LO STESSO file riparte
            if (!file) return;
            // ── IL VIDEO DELLA TELA (159): stessa porta, tetto SUO ──────────
            // Il controllo prima di spedire vale per la stessa ragione della
            // foto, ma il numero e' un altro: fermare un filmato normale con
            // il tetto delle foto avrebbe voluto dire «il video non si puo'».
            if (file.type.startsWith("video/")) {
              setCaricando(true);
              try {
                // Sopra la soglia non si rifiuta: si RIDUCE nel browser, e
                // solo il file leggero attraversa la rete (come le foto).
                const idRiduzione =
                  file.size > MAX_VIDEO_MB * 1024 * 1024
                    ? toast.loading(t("images.videoShrinking"))
                    : null;
                const pronto = await preparaVideo(file);
                if (idRiduzione) toast.dismiss(idRiduzione);
                if ("errore" in pronto) {
                  toast.error(
                    t("images.videoTooBig", {
                      mb: String(pronto.mb),
                      max: String(pronto.max),
                    }),
                  );
                  return;
                }
                const esito = await caricaVideo(pronto.file);
                const urlVideo = esito.url;
                if (esito.errore || !urlVideo) throw new Error(esito.errore ?? "ko");
                if (pronto.ridotto) {
                  toast.success(
                    t("images.videoReduced", {
                      mb: String(Math.max(1, Math.round(pronto.file.size / 1024 / 1024))),
                    }),
                  );
                }
                await annunciaDopoInserimento({
                  inserisci: () => editor?.addVideo(urlVideo),
                  riuscito: () => {},
                  fallito: (errore) => {
                    console.error("[video]", errore);
                    // Distinguerlo dall'upload delle foto: qui il file e' a
                    // posto, a mancare e' stato il piazzamento sulla tela.
                    toast.error(t("images.videoFailed"));
                  },
                });
              } catch (errore) {
                console.error("upload video", errore);
                toast.error(t("images.videoFailed"));
              } finally {
                setCaricando(false);
              }
              return;
            }
            // Il controllo del peso si fa prima di spedire: dire «troppo
            // pesante» dopo aver caricato 20 MB da telefono e' far aspettare
            // l'utente per poi dirgli di no.
            if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
              toast.error(
                t("images.uploadTooBig", {
                  mb: String(Math.round(file.size / 1024 / 1024)),
                  max: String(MAX_UPLOAD_MB),
                }),
              );
              return;
            }
            setCaricando(true);
            try {
              // Compressa PRIMA di partire: una foto da telefono di 12 MB
              // diventa ~800 kB, e il file grande non attraversa mai la rete.
              const esito = await caricaImmagine(file, !shouldBlock);
              if (esito.errore || !esito.url) throw new Error(esito.errore ?? "ko");
              // ⚠️ LA NOTA SOLO SE LA FOTO E' ENTRATA. `esito.nota` e' una sola
              // frase — «Immagine alleggerita del N%» — e parla del
              // CARICAMENTO, non del piazzamento (`features/storage/carica.ts`,
              // dove in ogni ramo di errore vale `null`). Mostrarla dopo un
              // piazzamento fallito accostava un successo all'errore appena
              // comparso, sulla stessa azione.
              const inserita = await placeImage(esito.url);
              if (inserita && esito.nota) toast.success(esito.nota);
            } catch (errore) {
              console.error("upload", errore);
              toast.error(t("images.uploadFailed"));
            } finally {
              setCaricando(false);
            }
          }}
        />
        <Button
          className="w-full"
          disabled={caricando}
          data-testid="image-upload-button"
          onClick={() => campoFile.current?.click()}
        >
          {t("images.upload")}
        </Button>
        <p className="text-[13px] text-muted-foreground">
          {t("images.uploadLimit", { max: String(MAX_UPLOAD_MB) })} ·{" "}
          {t("images.videoLimit", { max: String(MAX_VIDEO_MB) })}
        </p>
        {hasActiveFrame && (
          <p
            data-testid="frame-hint"
            className="text-[13px] rounded-md border border-primary/40 bg-primary/5 text-marchio-testo px-2.5 py-1.5"
          >
            {t("images.frameHint")}
          </p>
        )}
      </div>
      {isLoading && (
        <div className="flex items-center justify-center flex-1">
          <Loader className="size-4 text-muted-foreground animate-spin" />
        </div>
      )}
      {isError && (
        <div data-testid="images-error" className="flex flex-col gap-y-4 items-center justify-center flex-1">
          <AlertTriangle className="size-4 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">{t("images.unavailable")}</p>
        </div>
      )}
      {!isLoading && !isError && images.length === 0 && (
        <div data-testid="images-empty" className="flex flex-col gap-y-2 items-center justify-center flex-1 px-6 text-center">
          <p className="text-muted-foreground text-xs">
            {t("images.none", { query })}
          </p>
        </div>
      )}
      <ScrollArea>
        <div className="p-4">
          {total !== null && total > 0 && (
            <p className="text-xs text-muted-foreground pb-3">
              {t("images.results", {
                count: new Intl.NumberFormat(lang === "it" ? "it-IT" : "en-US").format(total),
                query,
              })}
            </p>
          )}
          <div
            className={cn(
              "grid grid-cols-2 gap-4 transition-opacity",
              isFetching && !isFetchingNextPage && "opacity-60"
            )}
          >
            {images.map((image) => {
              return (
                <button
                  data-testid="image-item"
                  // ── TRASCINANDOLA, ENTRA LA FOTO GRANDE (16/8) ──
                  // Senza questa riga il browser porta con sé l'indirizzo della
                  // MINIATURA — è quella che sta nell'`<img>` — e nella cella
                  // finirebbe un'immagine piccola, sgranata appena la cella è
                  // più grande del francobollo. Il clic ha sempre inserito
                  // `urls.regular`: il trascinamento deve inserire la stessa
                  // foto, o due gesti che l'utente considera uguali darebbero
                  // due risultati diversi.
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/uri-list", image.urls.regular);
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onClick={() => {
                    void placeImage(image.urls.regular);
                    // Linee guida Unsplash: registra l'uso della foto
                    const dl = image.links?.download_location;
                    if (dl) {
                      client.api.images.track
                        .$get({ query: { url: dl } })
                        .catch(() => {});
                    }
                  }}
                  key={image.id}
                  className="relative w-full h-[100px] group hover:opacity-75 transition bg-muted rounded-sm overflow-hidden border"
                >
                  <Image
                    src={image.urls.small ?? image.urls.thumb ?? image.urls.regular}
                    alt={image.alt_description || t("images.alt")}
                    className="object-cover"
                    fill
                    sizes="(max-width: 768px) 50vw, 160px"
                  />
                  <Link
                    target="_blank"
                    href={`${image.user?.links?.html || image.links.html}${UTM}`}
                    onClick={(e) => e.stopPropagation()}
                    className="opacity-0 group-hover:opacity-100 absolute left-0 bottom-0 w-full text-min truncate text-primary-foreground hover:underline p-1 bg-palcoscenico/50 text-left"
                  >
                    {image.user.name}
                  </Link>
                </button>
              );
            })}
          </div>
          {hasNextPage && images.length > 0 && (
            <Button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              variant="outline"
              className="w-full mt-4"
            >
              {isFetchingNextPage ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                t("images.loadMore")
              )}
            </Button>
          )}
        </div>
      </ScrollArea>
      </>)}
      {tab === "video" && <VideoTab editor={editor} lang={lang} />}
      {tab === "musica" && <MusicaMedia />}
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
