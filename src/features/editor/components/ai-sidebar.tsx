"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { fabric } from "fabric";
import { toast } from "sonner";
import {
  ChevronLeft,
  Expand,
  ImagePlus,
  Languages,
  PencilLine,
  Layers,
  Loader,
  Presentation,
  Sparkles,
  Shuffle,
  Rocket,
  SquareSplitHorizontal,
  Type,
  Wand2,
} from "lucide-react";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { ActiveTool, Editor } from "@/features/editor/types";
import { PannelloAiCanvas } from "@/features/editor/components/pannello-assistente-tela";
import {
  componiProposta,
  componiVesti,
  type Veste,
} from "@/features/editor/utils/magic-start";
import { disegnaProposta } from "@/features/editor/utils/magic-start-render";
import {
  leggiPromptSessione,
  salvaPromptSessione,
} from "@/features/editor/utils/magic-start-sessione";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import {
  dettaglioDelGuasto,
  useGenerateImage,
} from "@/features/ai/api/use-generate-image";
// VOCE 61-t1: il condotto unico — la POST AI, la tassonomia dei rifiuti e il
// passaggio linguistico del prompt, scritti una volta.
import {
  interpretaPromptItaliano,
  postaAi,
} from "@/features/ai/ingresso";
import { useWriteText } from "@/features/ai/api/use-write-text";
import { useMagicDesign } from "@/features/ai/api/use-magic-design";
import { useQuotaAi } from "@/app/(dashboard)/account/use-quota-ai";
import { fireCanvasEvent } from "@/features/editor/utils/editor-object-helpers";
import type { TranslationKey } from "@/lib/i18n/chiavi";
import { SegnoPro } from "@/components/segno-pro";
import { useGenerateDeck } from "@/features/ai/api/use-generate-deck";
import {
  buildMagicDesign,
  sanitizeSpec,
} from "@/features/editor/utils/magic-design";
import { buildDeck, fontForStyle, sanitizeDeck } from "@/features/editor/utils/deck";
import {
  avviaElaborazione,
  corsaConImmagine,
  erroreElaborazione,
  fineElaborazione,
} from "@/features/editor/utils/editor-elaborazione";
import { useBrandKit } from "@/features/brand/api/use-brand-kit";
import { FONT_PAIRINGS, type FontPairing } from "@/features/editor/utils/font-pairings";
import { unisciCataloghi } from "@/features/editor/utils/stili-editor";
import {
  brandDeckApplicabile,
  caratteriColBrand,
  quantoCambia,
  tavolozzaColBrand,
} from "@/features/brand/brand-deck";
import {
  traduciTestoImmagine,
  type EsitoTraduciImmagine,
} from "@/features/editor/utils/traduci-immagine";
// il nucleo della voce 156: il conto delle caselle lo dice il suo esito
import type { EsitoTraduzione } from "@/features/editor/utils/traduzione-immagine";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";

interface AiSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

/** Dove si ricorda che le presentazioni vanno fatte col Brand Kit. */
const CHIAVE_BRAND_DECK = "immaginia.deck.conBrand";

// ── Regola di Marco, 12/9 (incarico 272): il diamante dice che è a pagamento,
// sta SEMPRE — free, Pro, Ultra. Le voci del menu Magia AI che aprono rotte
// con `premium-required` (403, misurato al Passo 0): Livelli Magici → /api/livelli,
// Espandi immagine → /api/outpaint, Schizzo → /api/genera-da-schizzo.
// Il blocco per chi non paga resta dove sta: dentro il pannello, al clic
// (guard()/shouldBlock e la serratura del pannello Livelli non cambiano).
const FUNZIONI_A_PAGAMENTO: ReadonlySet<string> = new Set([
  "livelli",
  "espandi",
  "schizzo",
]);

type Mode = "menu" | "genera" | "scrivi" | "magic" | "presentazione" | "switch" | "expand" | "traduci" | "schizzo" | "magicstart";

const Action = ({
  icon: Icon,
  title,
  subtitle,
  onClick,
  testid,
  corona,
}: {
  icon: typeof Wand2;
  title: string;
  subtitle: string;
  onClick: () => void;
  testid?: string;
  /** Voce 340: la serratura si VEDE — stesso stile della corona PSD del pannello Scarica. */
  corona?: boolean;
}) => (
  <button
    onClick={onClick}
    data-testid={testid}
    className="w-full text-left flex items-center gap-3 rounded-xl border p-3 hover:border-primary/50 hover:bg-primary/[0.03] transition"
  >
    <span className="grid place-items-center size-10 rounded-lg bg-primary/10 text-marchio-testo shrink-0">
      <Icon className="size-5" />
    </span>
    <span className="flex-1 min-w-0">
      <span className="block text-sm font-semibold">
        {title}
        {corona && (
          <span className="ml-2 inline-flex items-center">
            <SegnoPro taglia="s" />
          </span>
        )}
      </span>
      <span className="block text-xs text-muted-foreground truncate">
        {subtitle}
      </span>
    </span>
  </button>
);

export const AiSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: AiSidebarProps) => {
  const { t } = useI18n();
  const { shouldBlock, triggerPaywall } = usePaywall();
  const generate = useGenerateImage();
  const write = useWriteText();
  const magic = useMagicDesign();
  // Voce 340: il piano arriva dalla STESSA fonte della quota AI — qui non si
  // ricalcola nessuna logica dei piani, si legge la risposta che c'è già.
  const quotaAi = useQuotaAi();
  const livelliPro = quotaAi.data?.piano === "pro" || quotaAi.data?.piano === "ultra";
  const deck = useGenerateDeck();

  const [mode, setMode] = useState<Mode>("menu");
  const [imgPrompt, setImgPrompt] = useState("");
  const [txtPrompt, setTxtPrompt] = useState("");
  const [magicPrompt, setMagicPrompt] = useState("");
  const [deckPrompt, setDeckPrompt] = useState("");
  const [expandDirection, setExpandDirection] = useState<"sinistra" | "destra" | "alto" | "basso">("destra");
  const [expandPixels, setExpandPixels] = useState(256);
  const [expandBusy, setExpandBusy] = useState(false);
  // Voce 254/207: la riga che parla — la quota che resta, i rifiuti della
  // rotta con le parole giuste. Null = niente da dire.
  const [espandiMessaggio, setEspandiMessaggio] = useState<string | null>(null);
  // VOCE 148 (tranche 2, incarico 205) — MAGIC START: il prompt della persona.
  // COLLAUDO 15/9 (difetto a): il pannello AI è un pannello pigro — cambiare
  // strumento lo smonta e lo useState perdeva il testo. Il prompt ora nasce
  // dal deposito di sessione e ogni battuta lo risalva: rientri e c'è ancora.
  const [magicStartPrompt, setMagicStartPromptStato] = useState(leggiPromptSessione);
  const setMagicStartPrompt = (testo: string) => {
    setMagicStartPromptStato(testo);
    salvaPromptSessione(testo);
  };

  // ── VOCE 156: TRADUCI IL TESTO DELL'IMMAGINE ──
  // Il ponte (OCR → traduzione → ricomposizione verificata) vive in
  // utils/traduci-immagine.ts: qui solo la lingua, l'attesa e il racconto.
  // ── VOCE 295 — GENERA DA SCHIZZO (Parte A): lo schizzo si disegna col
  // penna/forme già sul foglio; qui lo si cattura come PNG e si manda alla
  // rotta. La chiamata al modello è STUBBATA in attesa della scelta di Marco.
  const [schizzoBusy, setSchizzoBusy] = useState(false);
  const [schizzoMsg, setSchizzoMsg] = useState<string | null>(null);
  const generaSchizzo = async () => {
    if (!editor || schizzoBusy) return;
    const tela = editor.canvas;
    if (!tela) return;
    setSchizzoBusy(true);
    setSchizzoMsg(null);
    try {
      const schizzo = tela.toDataURL({ format: "png" });
      const risposta = await fetch("/api/genera-da-schizzo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ schizzo }),
      });
      const corpo = (await risposta.json().catch(() => null)) as
        | { messaggio?: string }
        | null;
      setSchizzoMsg(corpo?.messaggio ?? t("ai.schizzo.stub"));
    } catch {
      setSchizzoMsg(t("toast.errorRetry"));
    } finally {
      setSchizzoBusy(false);
    }
  };

  const [trLang, setTrLang] = useState("italiano");
  const [trBusy, setTrBusy] = useState(false);
  const [trEsito, setTrEsito] = useState<EsitoTraduzione | null>(null);

  const runTraduci = async () => {
    const target = editor?.selectedObjects[0] as fabric.Image | undefined;
    // le immagini dell'editor nascono da <img>: l'unione di fabric copre
    // anche canvas/video, ma qui il bersaglio è un'immagine per costruzione
    const el = target?._originalElement as HTMLImageElement | undefined;
    if (!editor || !target || !el || trBusy) return;
    const tela = editor.canvas;
    if (!avviaElaborazione(tela, target, "elab.traduci")) return;
    setTrBusy(true);
    try {
      const esito: EsitoTraduciImmagine | null = await traduciTestoImmagine({
        editor,
        target,
        originale: el,
        src: el.currentSrc || el.src,
        lingua: trLang,
      });
      if (!esito || esito.rilevate === 0) {
        erroreElaborazione(tela, t("traduci.noTesto"), () => void runTraduci());
        toast.error(t("traduci.noTesto"));
        return;
      }
      // il conto lo dice il nucleo, non il ponte
      const dettaglio: EsitoTraduzione = esito.esito;
      setTrEsito(dettaglio);
      if (esito.servizioAssente) {
        toast.warning(t("traduci.servizioAssente"), { duration: 8000 });
      } else {
        toast.success(
          t("traduci.fatto", {
            n: dettaglio.caselle.filter((c) => c.testo !== c.originale).length,
            m: dettaglio.caselle.filter((c) => c.daRivedere).length,
          }),
        );
      }
      fineElaborazione(tela);
      setMode("menu");
    } catch {
      erroreElaborazione(tela, t("toast.genericError"));
      toast.error(t("toast.genericError"));
    } finally {
      setTrBusy(false);
    }
  };

  // ── LA PRESENTAZIONE COL TUO BRAND (30/7) ──
  // La scelta si ricorda, come per i modelli in Dashboard: chi ha un Brand Kit
  // lo vuole *sempre*, e rimetterlo a ogni presentazione e' un dazio che si
  // paga per una preferenza che non cambia mai. Si legge nell'effetto e mai
  // durante il render: `localStorage` non esiste sul server, e leggerlo mentre
  // si disegna e' il difetto #418 — gia' pagato tre volte in un giorno.
  const { data: kit } = useBrandKit();
  // ── VOCE 148, tranche 3 (249): LE TRE VESTI ──
  // Ricalcolate a OGNI tasto (D2): componiVesti è puro, costa nulla, e una
  // anteprima che mente per 200 ms mente. Le coppie del database entrano al
  // montaggio della vista (stesso fetch di text-sidebar): prima del gesto,
  // così il contatore delle chiamate della smoke resta fermo.
  const [coppieDb, setCoppieDb] = useState<FontPairing[] | null>(null);
  const [vesteScelta, setVesteScelta] = useState(0);
  useEffect(() => {
    let vivo = true;
    fetch("/api/text-styles")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { coppie?: unknown }) => {
        if (!vivo) return;
        const pulisci = (lista: unknown): FontPairing[] =>
          Array.isArray(lista)
            ? (lista.filter(
                (x): x is FontPairing =>
                  Boolean(x && typeof x === "object" && typeof (x as { id?: unknown }).id === "string"),
              ) as FontPairing[])
            : [];
        setCoppieDb(pulisci(d.coppie));
      })
      .catch(() => {
        // Al buio restano le statiche: la risposta giusta al buio è l'elenco
        // che funziona sempre, non un cartello d'errore.
      });
    return () => {
      vivo = false;
    };
  }, [mode]);
  const [deckBrand, setDeckBrand] = useState(false);
  useEffect(() => {
    try {
      setDeckBrand(localStorage.getItem(CHIAVE_BRAND_DECK) === "1");
    } catch {}
  }, []);
  const cambiaDeckBrand = (acceso: boolean) => {
    setDeckBrand(acceso);
    try {
      localStorage.setItem(CHIAVE_BRAND_DECK, acceso ? "1" : "0");
    } catch {}
  };

  // ── MAGIC SWITCH (#47+#29, Fase 4): nuovo formato + nuova lingua in un
  // gesto — resize magico della pagina corrente e poi ogni testo tradotto
  // (OpenRouter :free). Se la traduzione non è disponibile, il formato
  // resta comunque cambiato: mai un gesto a vuoto.
  const SWITCH_PRESETS = [
    { k: "post", w: 1080, h: 1080 },
    { k: "story", w: 1080, h: 1920 },
    { k: "presentation", w: 1920, h: 1080 },
    { k: "a4", w: 794, h: 1123 },
    { k: "poster", w: 900, h: 1200 },
    { k: "card", w: 1200, h: 628 },
  ] as const;
  const [swPreset, setSwPreset] = useState<(typeof SWITCH_PRESETS)[number] | null>(null);
  const [swLang, setSwLang] = useState("");
  const [swBusy, setSwBusy] = useState(false);

  const runMagicSwitch = async () => {
    if (!editor || !swPreset || swBusy) return;
    setSwBusy(true);
    try {
      editor.changeSizeMagic({ width: swPreset.w, height: swPreset.h });
      toast.success(t("ai.switch.resized"));
      if (swLang) {
        const texts = editor.canvas
          .getObjects()
          .filter(
            (o): o is fabric.Textbox =>
              (o.type === "textbox" || o.type === "i-text" || o.type === "text") &&
              typeof o.text === "string" &&
              o.name !== "clip" &&
              !o.excludeFromExport,
          );
        let okCount = 0;
        let failed = false;
        for (const o of texts) {
          try {
            // VOCE 61-t1: la chiamata passa dal condotto — stessa richiesta,
            // stesso scarto di un corpo che non è nostro.
            const esito = await postaAi<{ data?: unknown }>("/api/ai/translate", {
              text: o.text,
              target: swLang,
            });
            if (esito.stato !== "ok" || !esito.corpo) { failed = true; break; }
            const out = String(esito.corpo.data ?? "").trim();
            if (out) { o.set("text", out); okCount++; }
          } catch {
            failed = true;
            break;
          }
        }
        editor.canvas.requestRenderAll();
        if (okCount) fireCanvasEvent(editor.canvas, "object:modified");
        if (!texts.length) toast(t("ai.switch.noTexts"));
        else if (failed && !okCount) toast.error(t("ai.switch.translateFailed"));
        else if (failed) toast(t("ai.switch.partial", { n: okCount }));
        else if (okCount) toast.success(t("ai.switch.translated", { n: okCount }));
      }
      setMode("menu");
    } catch {
      toast.error(t("toast.genericError"));
    }
    setSwBusy(false);
  };

  // Magic Design (#43): l'AI progetta, il fallback locale garantisce
  const applyMagic = (raw: unknown) => {
    if (!editor) return;
    const spec = sanitizeSpec(raw, magicPrompt);
    buildMagicDesign(editor, spec);
    toast.success(t("ai.magic.success"));
    onChangeActiveTool("select");
  };

  const onMagic = (e: React.FormEvent) => {
    e.preventDefault();
    magic.mutate(
      { prompt: magicPrompt },
      {
        onSuccess: (res) => applyMagic("data" in res ? res.data : null),
        onError: () => applyMagic(null),
      },
    );
  };

  // Presentazioni (#20): l'AI fa l'outline, il fallback locale garantisce.
  // V2: prova anche a generare la COPERTINA (immagine AI nel cerchio della
  // slide titolo). Best-effort con timeout: in demo o senza chiavi si va
  // avanti con la copertina decorativa classica, senza errori.
  const fetchCover = (title: string): Promise<fabric.Image | undefined> => {
    const request = generate
      .mutateAsync({
        prompt: `Abstract minimal presentation cover artwork about: ${title}. No text, no letters, elegant shapes, high quality`,
      })
      .then(
        ({ data }: any) =>
          new Promise<fabric.Image | undefined>((resolve) => {
            if (!data) return resolve(undefined);
            fabric.Image.fromURL(
              data,
              (img) => resolve(img.width ? img : undefined),
              { crossOrigin: "anonymous" },
            );
          }),
      );
    const timeout = new Promise<undefined>((resolve) =>
      setTimeout(() => resolve(undefined), 30000),
    );
    return Promise.race([request, timeout]).catch(() => undefined);
  };

  const applyDeck = async (raw: unknown) => {
    if (!editor) return;
    const grezzo = sanitizeDeck(raw, deckPrompt);
    // ── IL BRAND ENTRA PRIMA CHE LE SLIDE ESISTANO (30/7) ──
    // La tavolozza e' ancora un oggetto di sei valori: sostituirla qui e' piu'
    // preciso ed economico che ricolorare un disegno gia' fatto. Fondo e testo
    // NON si toccano: sono la leggibilita', non l'identita'.
    const conBrand = deckBrand && brandDeckApplicabile(kit);
    const spec = conBrand
      ? {
          ...grezzo,
          palette: tavolozzaColBrand(grezzo.palette, kit),
          fonts: caratteriColBrand(fontForStyle(grezzo.style), kit),
        }
      : grezzo;
    const cover = await fetchCover(spec.title);
    buildDeck(editor, spec, cover);
    toast.success(t("ai.deck.success", { n: spec.slides.length }));
    if (conBrand) {
      const n = quantoCambia(kit);
      // Si dice anche quando il kit ha cambiato POCO: un kit con un colore solo
      // sposta una cosa sola, e senza il numero sembrerebbe non aver fatto
      // niente.
      toast.success(t("ai.deck.brand", { n: String(n) }));
    }
    onChangeActiveTool("select");
  };

  const onDeck = (e: React.FormEvent) => {
    e.preventDefault();
    deck.mutate(
      { prompt: deckPrompt },
      {
        onSuccess: (res) => applyDeck("data" in res ? res.data : null),
        onError: () => applyDeck(null),
      },
    );
  };

  const guard = () => {
    if (shouldBlock) {
      triggerPaywall();
      return false;
    }
    return true;
  };

  const runExpand = async () => {
    const target = editor?.canvas.getActiveObject();
    if (!editor || !target || target.type !== "image" || expandBusy) return;
    const image = target as fabric.Image;
    // Fabric conserva qui l'elemento immagine decodificato (dichiarato in fabric-proprieta.d.ts).
    const original = image._originalElement as HTMLImageElement | undefined;
    const fallback = original?.currentSrc || original?.src;
    if (!fallback || !avviaElaborazione(editor.canvas, image, "elab.generico")) return;

    setExpandBusy(true);
    try {
      const { sorgenteOggettoPerFal } = await import(
        "@/features/editor/utils/fal-image-layers"
      );
      // VOCE 61-t1: il condotto dispiega la tassonomia (403 · 429 quota ·
      // 429 freno · il resto) e legge l'header della quota — le parole
      // restano quelle di questo pannello.
      const esito = await postaAi<{
        url?: string;
        message?: string;
        error?: string;
        usate?: number;
        quota?: number;
      }>("/api/outpaint", {
        image: sorgenteOggettoPerFal(image, fallback),
        direzione: expandDirection,
        pixel: expandPixels,
      });
      if (esito.stato === "paywall") {
        fineElaborazione(editor.canvas);
        triggerPaywall();
        return;
      }
      // Voce 254/207: i rifiuti della rotta arrivano con le parole giuste, nel
      // pannello (erroreElaborazione), non come toast generico.
      if (esito.stato === "quota") {
        fineElaborazione(editor.canvas);
        const messaggio = t("ai.expand.quotaEsaurita", {
          usate: esito.usate,
          quota: esito.quota,
        });
        setEspandiMessaggio(messaggio);
        erroreElaborazione(editor.canvas, messaggio, () => void runExpand());
        return;
      }
      if (esito.stato === "freno" && esito.codice === "outpaint-rate-limit") {
        fineElaborazione(editor.canvas);
        const messaggio = t("ai.expand.aspetta");
        setEspandiMessaggio(messaggio);
        erroreElaborazione(editor.canvas, messaggio, () => void runExpand());
        return;
      }
      // Il freno di ALTRA specie resta nel guasto generico, come prima della
      // tranche: la rotta di oggi ne emette solo «outpaint-rate-limit».
      const corpo = esito.stato === "ok" || esito.stato === "guasto" ? esito.corpo : null;
      if (esito.stato !== "ok" || !corpo?.url) {
        throw new Error(corpo?.message || t("ai.expand.errore"));
      }
      // Criterio di Marco (30/8): la quota che resta SI VEDE. La rotta la
      // scrive nell'header anche sul 200 — il condotto la legge, non la si
      // inventa.
      const restanti = esito.quotaRestanti;
      setEspandiMessaggio(
        restanti !== null ? t("ai.expand.restanti", { n: restanti }) : null,
      );
      const expanded = await editor.replaceWithExpandedImage(
        corpo.url,
        expandDirection,
        expandPixels,
        image,
      );
      if (!expanded) throw new Error(t("ai.expand.erroreCarica"));
      toast.success(t("ai.expand.title"));
      // Voce 254/207: il pannello NON si richiude al successo — la quota che
      // resta (espandi-messaggio) sarebbe sparita subito dopo il clic, e il
      // criterio di Marco è che la quota si veda.
      fineElaborazione(editor.canvas);
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : t("ai.expand.errore");
      toast.error(message);
      erroreElaborazione(editor.canvas, message, () => void runExpand());
    } finally {
      setExpandBusy(false);
    }
  };

  // ── VOCE 148 (tranche 2, incarico 205): MAGIC START, dal prompt alla tela.
  // La proposta nasce in LOCALE dal modulo puro: nessun fetch, nessuna
  // mutation, nessun motore a consumo — lo conta la smoke. Il Brand Kit
  // dell'editor (useBrandKit) ha `colori: string[]` e niente
  // primario/secondario/testo: senza una mappatura inventata, la palette di
  // magic-start guida (le scelte grafiche sono la tranche 3). ──
  const coppieVesti = useMemo(
    () => unisciCataloghi(FONT_PAIRINGS, coppieDb),
    [coppieDb],
  );
  const vesti = useMemo(() => {
    const ws = editor?.getWorkspace();
    return componiVesti(
      {
        prompt: magicStartPrompt || "progetto",
        formato: {
          larghezza: (ws?.width as number) ?? 1080,
          altezza: (ws?.height as number) ?? 1080,
        },
      },
      coppieVesti,
      kit
        ? { colori: kit.colori ?? [], fontTitoli: kit.fontTitoli, fontTesto: kit.fontTesto }
        : undefined,
    );
  }, [magicStartPrompt, coppieVesti, kit, editor]);
  const vestiRef = useRef<Veste[]>(vesti);
  vestiRef.current = vesti;

  const avviaMagicStart = () => {
    const prompt = magicStartPrompt.trim();
    if (!prompt || !editor) return;
    const ws = editor.getWorkspace();
    if (!ws) return;
    // VOCE 148, tranche 3: la proposta nasce con la veste scelta (la 0 è
    // preselezionata): colori e caratteri vengono da lei.
    const veste = vestiRef.current[vesteScelta];
    const proposta = componiProposta(
      {
        prompt,
        formato: {
          larghezza: (ws.width as number) ?? 1080,
          altezza: (ws.height as number) ?? 1080,
        },
      },
      veste,
    );
    disegnaProposta(editor, proposta);
    // il suggerimento è per scopo, nelle 36 lingue — non più italiano fisso
    toast.success(
      t(`ai.magicStart.sugg.${proposta.scopo}` as TranslationKey),
    );
    onChangeActiveTool("select");
  };

  // frecce ←/→ nel radiogroup: il focus segue la scelta (idioma dei radio)
  const frecceVesti = (event: ReactKeyboardEvent) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const passo = event.key === "ArrowRight" ? 1 : 2;
    const prossimo = (vesteScelta + passo) % 3;
    setVesteScelta(prossimo);
    document
      .querySelector(`[data-testid="magic-start-veste-${prossimo}"]`)
      ?.scrollIntoView({ block: "nearest" });
    (document.querySelector(
      `[data-testid="magic-start-veste-${prossimo}"]`,
    ) as HTMLElement | null)?.focus();
  };

  // ── LA GENERAZIONE DICE ANCHE SUL FOGLIO CHE STA LAVORANDO (voce 95) ──
  // Marco l'ha nominata per nome fra le operazioni che devono avere i tre stati.
  // Qui c'è però una differenza vera dalle altre, e va detta: l'immagine **non
  // esiste ancora**, quindi l'oggetto su cui posare l'attesa non può essere il
  // risultato. L'ancora è il FOGLIO (`getWorkspace()`, il rettangolo `clip`):
  // è il posto dove l'immagine comparirà, ed è già sul canvas. Nessuna riga del
  // meccanismo cambia — la voce dice «collegare, non riscrivere».
  //
  // ⚠️ E IL FOGLIO È OBBLIGATORIO, non un ornamento dell'attesa. `addImage`
  // scala l'immagine su `foglio.width` e la centra sul foglio: senza, entrerebbe
  // 0×0 e fuori posto — cioè una richiesta **pagata** per depositare un oggetto
  // invisibile, per giunta dichiarato riuscito. Perciò senza foglio, o senza
  // canvas, non parte NESSUNA richiesta: `corsaConImmagine` esce prima di
  // chiamare `lavora()`.
  //
  // ⚠️ Una SELEZIONE invece non serve, ed è la distinzione che conta: la
  // generazione non lavora su un oggetto scelto, e pretenderla la spegnerebbe
  // nel caso normale — foglio aperto e niente selezionato, che è come si genera
  // un'immagine quasi sempre.
  let tenutaUltima: { stato: "spazio" | "errore"; motivo?: string } | null = null;

  const lanciaGenerazione = async () => {
    const esito = await corsaConImmagine({
      canvas: editor?.canvas,
      ancora: editor?.getWorkspace(),
      messaggio: "elab.generico",
      lavora: async () => {
        // ⚠️ Qui non si controlla più `res.data`, e non è una svista: adesso è
        // `useGenerateImage` a decidere se è riuscita, perché è l'unico posto
        // che vede lo stato HTTP e il corpo grezzo. Se arriviamo qui, i dati
        // ci sono. Il controllo di prima costruiva un `new Error("")` senza
        // frase proprio quando il server aveva spiegato tutto.
        const res = await generate.mutateAsync({ prompt: imgPrompt });
        // VOCE 216b: il server dice anche COME E' FINITA LA CONSERVAZIONE.
        // L'immagine c'e' e si vede, ma se il Pro non sta mantenendo «le
        // ritrovi qui anche domani» lo si dice QUI, nell'editor — non solo
        // su /genera-immagini.
        // il campo arriva dal server ma non è nel tipo della mutation:
        // cast strutturato dichiarato (la forma è quella di tenutaUltima)
        tenutaUltima = (res as { tenutaErrore?: { stato: "spazio" | "errore"; motivo?: string } | null })
          .tenutaErrore ?? null;
        return res.data as string;
      },
      inserisci: (src) => editor?.addImage(src) ?? Promise.resolve(false),
      // ⚠️ MAI PIÙ IL MESSAGGIO GREZZO DI UN'ECCEZIONE. Il 22/8 questa riga
      // mostrava a una persona `Unexpected token 'A', "An error o"...`, cioè le
      // parole del parser JSON che inciampava nella pagina d'errore della
      // piattaforma. Adesso `dettaglioDelGuasto` aggiunge qualcosa **solo** se è
      // una frase scritta da noi; tutto il resto va nel registro del browser.
      testoErrore: (err) => t("ai.error") + dettaglioDelGuasto(err),
      riprova: () => void lanciaGenerazione(),
    });
    // Non è partito niente, e va detto: un pulsante che tace è un pulsante
    // rotto — chi lo preme non distingue «manca il foglio» da «non funziona».
    if (tenutaUltima) {
      // VOCE 216b: conservazione fallita — il Pro promette «le ritrovi qui
      // anche domani» e questo guasto va detto nell'editor, non solo in Admin.
      if (tenutaUltima.stato === "spazio") {
        toast.warning(t("images.tenuta.spazio"), { duration: 8000 });
      } else {
        toast.warning(t("images.tenuta.errore"), { duration: 8000 });
      }
      tenutaUltima = null;
    }
    if (esito === "senza-ancora") toast.error(t("toast.errorRetry"));
  };

  const onGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guard()) return;
    void lanciaGenerazione();
  };

  // ── L'ANTEPRIMA DEL PROMPT INTERPRETATO (#107, seconda superficie) ──────
  // La stessa di /genera-immagini, nelle stesse parole: il server prepara
  // l'inglese visivo conservando l'originale, la persona vede e può adottare
  // PRIMA di spenderci una generazione. Se il passaggio linguistico non
  // risponde, il ripiego si dichiara — l'AI riceverà il testo così com'è —
  // e un'anteprima che non arriva non ferma la generazione.
  const [interpretazione, setInterpretazione] = useState<{
    preparato: string;
    usatoOriginale: boolean;
  } | null>(null);
  const [interpretando, setInterpretando] = useState(false);

  const interpreta = async () => {
    const testo = imgPrompt.trim();
    if (testo.length < 2 || interpretando) return;
    setInterpretando(true);
    try {
      // VOCE 61-t1: il condotto porta il ripiego dentro (testo com'è, se il
      // passaggio linguistico non risponde) — le due porte lo scrivevano
      // identico.
      setInterpretazione(await interpretaPromptItaliano(testo));
    } finally {
      setInterpretando(false);
    }
  };

  const onWrite = (e: React.FormEvent) => {
    e.preventDefault();
    // "Scrivi il testo" è GRATIS (niente paywall)
    write.mutate(
      { prompt: txtPrompt },
      {
        onSuccess: ({ data }) => {
          if (data) {
            editor?.addText(data, { fontSize: 40 });
            toast.success(t("ai.write.success"));
          } else {
            toast.error(t("ai.write.error"));
          }
        },
        onError: () => toast.error(t("ai.write.error")),
      },
    );
  };

  const onClose = () => onChangeActiveTool("select");

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "ai" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("ai.hub.title")}
        description={t("ai.hub.desc")}
      />
      <ScrollArea>
        {mode === "menu" && (
          <div className="p-4 space-y-3">
            <div className="grad-magia text-primary-foreground rounded-xl p-4">
              <div className="flex items-center gap-2 font-semibold">
                <Sparkles className="size-4" /> {t("ai.hub.title")}
              </div>
              <p className="text-xs text-primary-foreground/85 mt-1">
                {t("ai.hub.pick")}
              </p>
            </div>

            <Action
              icon={Sparkles}
              title="Magic Design (beta)"
              subtitle={t("ai.magicDesign.subtitle")}
              onClick={() => setMode("magic")}
            />
            {/* VOCE 148 (tranche 2, incarico 205): l'ingresso di Magic Start.
                Titolo FISSO come il fratello sopra: è un nome di prodotto. */}
            <Action
              icon={Rocket}
              title="Magic Start"
              subtitle={t("ai.magicStart.subtitle")}
              testid="ai-entra-magic-start"
              onClick={() => setMode("magicstart")}
            />
            <Action
              icon={Shuffle}
              title={t("ai.switch.title")}
              subtitle={t("ai.switch.subtitle")}
              onClick={() => setMode("switch")}
            />
            <Action
              icon={Presentation}
              title={t("ai.deck.title")}
              subtitle={t("ai.deck.subtitle")}
              onClick={() => setMode("presentazione")}
            />
            <Action
              icon={ImagePlus}
              title={t("ai.generate")}
              testid="ai-entra-genera"
              subtitle={t("ai.generate.subtitle")}
              onClick={() => setMode("genera")}
            />
            <Action
              icon={Type}
              title={t("ai.write.title")}
              subtitle={t("ai.write.subtitle")}
              onClick={() => setMode("scrivi")}
            />
            {/* Marco 10/9 (P16): «Tra le funzioni AI dovrebbe esserci Livelli
                magici» — la voce prende il nome e la descrizione del pannello
                che apre (stesse chiavi, entrambe le metà raccontano la stessa
                funzione). Le chiavi ai.magicLayers* restano nei dizionari:
                .pick è ancora in uso, .go e il vecchio titolo sono orfane
                tollerate. */}
            <Action
              icon={Layers}
              title={t("magicLayers.title")}
              subtitle={t("magicLayers.desc")}
              corona={FUNZIONI_A_PAGAMENTO.has("livelli")}
              testid="ai-entra-livelli"
              onClick={() => onChangeActiveTool("magic-layers")}
            />
            <Action
              icon={SquareSplitHorizontal}
              title={t("removeBg.action")}
              subtitle={t("removeBg.desc")}
              onClick={() => onChangeActiveTool("remove-bg")}
            />
            <Action
              icon={Wand2}
              title={t("magicEraser.title")}
              subtitle={t("magicEraser.desc")}
              onClick={() => onChangeActiveTool("magic-eraser")}
            />
            <Action
              icon={Languages}
              title={t("ai.traduci.title")}
              subtitle={t("ai.traduci.subtitle")}
              testid="ai-entra-traduci"
              onClick={() => {
                if (editor?.canvas.getActiveObject()?.type !== "image") {
                  toast(t("ai.magicLayers.pick"));
                  return;
                }
                setMode("traduci");
              }}
            />
            <Action
              icon={Expand}
              testid="ai-entra-espandi"
              corona={FUNZIONI_A_PAGAMENTO.has("espandi")}
              title={t("ai.expand.title")}
              subtitle={t("ai.expand.subtitle")}
              onClick={() => {
                if (!guard()) return;
                if (editor?.canvas.getActiveObject()?.type !== "image") {
                  toast(t("ai.magicLayers.pick"));
                  return;
                }
                setMode("expand");
              }}
            />
            <Action
              icon={PencilLine}
              title={t("ai.schizzo.action")}
              subtitle={t("ai.schizzo.subtitle")}
              corona={FUNZIONI_A_PAGAMENTO.has("schizzo")}
              testid="ai-entra-schizzo"
              onClick={() => {
                if (!guard()) return;
                setMode("schizzo");
              }}
            />
          </div>
        )}

        {mode === "traduci" && (
          <div className="p-4 space-y-4" data-testid="traduci-panel">
            <button
              onClick={() => setMode("menu")}
              className="flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground transition"
            >
              <ChevronLeft className="size-4" /> {t("common.back")}
            </button>
            <div>
              <p className="text-nota font-semibold text-foreground">{t("ai.traduci.title")}</p>
              <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
                {t("ai.traduci.desc")}
              </p>
            </div>
            <label className="block space-y-1.5 text-[13px] text-muted-foreground">
              <span>{t("ai.traduci.lingua")}</span>
              <select
                value={trLang}
                onChange={(event) => setTrLang(event.target.value)}
                data-testid="traduci-lingua"
                className="h-10 w-full rounded-xl border bg-card px-3 text-[14px] outline-none focus:border-primary/50"
              >
                <option value="italiano">Italiano</option>
                <option value="inglese">English</option>
                <option value="spagnolo">Español</option>
                <option value="francese">Français</option>
                <option value="tedesco">Deutsch</option>
                {/* 446: gli alfabeti fuori dal latino — la rotta prende il nome
                    della lingua in italiano, il motore traduce ugualmente */}
                <option value="arabo">العربية</option>
                <option value="giapponese">日本語</option>
              </select>
            </label>
            {trEsito && (
              <p className="text-[12px] leading-snug text-muted-foreground" data-testid="traduci-esito">
                {t("traduci.fatto", {
                  n: trEsito.caselle.filter((c) => c.testo !== c.originale).length,
                  m: trEsito.caselle.filter((c) => c.daRivedere).length,
                })}
              </p>
            )}
            <Button
              className="h-11 w-full grad-magia text-[14px] text-primary-foreground hover:brightness-105"
              disabled={trBusy}
              data-testid="traduci-avvia"
              onClick={() => void runTraduci()}
            >
              {trBusy ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                <><Languages className="mr-2 size-4" /> {t("ai.traduci.cta")}</>
              )}
            </Button>
          </div>
        )}

        {mode === "schizzo" && (
          <div className="p-4 space-y-4" data-testid="schizzo-panel">
            <button
              onClick={() => setMode("menu")}
              className="flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground transition"
            >
              <ChevronLeft className="size-4" /> {t("common.back")}
            </button>
            <div>
              <p className="text-nota font-semibold text-foreground">{t("ai.schizzo.action")}</p>
              <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
                {t("ai.schizzo.hint")}
              </p>
            </div>
            {schizzoMsg && (
              <p className="text-[13px] leading-snug text-muted-foreground" data-testid="schizzo-msg">
                {schizzoMsg}
              </p>
            )}
            <Button
              className="h-11 w-full grad-magia text-[14px] text-primary-foreground hover:brightness-105"
              disabled={schizzoBusy}
              data-testid="schizzo-genera"
              onClick={() => void generaSchizzo()}
            >
              {schizzoBusy ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                <><PencilLine className="mr-2 size-4" /> {t("ai.schizzo.genera")}</>
              )}
            </Button>
          </div>
        )}

        {mode === "expand" && (
          <div className="p-4 space-y-4">
            <button
              onClick={() => setMode("menu")}
              className="flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground transition"
            >
              <ChevronLeft className="size-4" /> {t("common.back")}
            </button>
            <div>
              <p className="text-nota font-semibold text-foreground">{t("ai.expand.title")}</p>
              <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
                {t("ai.expand.subtitle")}
              </p>
            </div>
            <label className="block space-y-1.5 text-[13px] text-muted-foreground">
              <span>{t("ai.expand.direzione")}</span>
              <select
                data-testid="espandi-direzione"
                value={expandDirection}
                onChange={(event) => setExpandDirection(event.target.value as typeof expandDirection)}
                className="h-10 w-full rounded-xl border bg-card px-3 text-[14px] outline-none focus:border-primary/50"
              >
                <option value="sinistra">{t("ai.expand.dir.sinistra")}</option>
                <option value="destra">{t("ai.expand.dir.destra")}</option>
                <option value="alto">{t("ai.expand.dir.alto")}</option>
                <option value="basso">{t("ai.expand.dir.basso")}</option>
              </select>
            </label>
            <label className="block space-y-1.5 text-[13px] text-muted-foreground">
              <span>{t("ai.expand.pixel", { px: expandPixels })}</span>
              <input
                data-testid="espandi-pixel"
                type="range"
                min={64}
                max={1024}
                step={64}
                value={expandPixels}
                onChange={(event) => setExpandPixels(Number(event.target.value))}
                className="w-full"
              />
            </label>
            <Button
              data-testid="espandi-avvia"
              className="h-11 w-full grad-magia text-[14px] text-primary-foreground hover:brightness-105"
              disabled={expandBusy}
              onClick={() => void runExpand()}
            >
              {expandBusy ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                <><Expand className="mr-2 size-4" /> {t("ai.expand.title")}</>
              )}
            </Button>
            {espandiMessaggio && (
              <p data-testid="espandi-messaggio" className="text-[13px] leading-snug text-muted-foreground">
                {espandiMessaggio}
              </p>
            )}
          </div>
        )}

        {mode === "magicstart" && (
          <div className="p-4 space-y-4">
            <button
              onClick={() => setMode("menu")}
              className="flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground transition"
            >
              <ChevronLeft className="size-4" /> {t("common.back")}
            </button>
            <div>
              <p className="text-nota font-semibold text-foreground">Magic Start</p>
              <p className="mt-1 text-[13px] leading-snug text-muted-foreground">
                {t("ai.magicStart.subtitle")}
              </p>
            </div>
            <Textarea
              data-testid="magic-start-prompt"
              value={magicStartPrompt}
              onChange={(event) => setMagicStartPrompt(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
                  event.preventDefault();
                  avviaMagicStart();
                }
              }}
              placeholder={t("ai.magicStart.placeholder")}
              className="min-h-[140px] w-full rounded-xl border bg-card p-3 text-[16px] leading-snug outline-none focus:border-primary/50"
            />
            {/* ── VOCE 148, tranche 3 (249): le tre vesti ──
                Anteprima in HTML, non in canvas: colori e caratteri VERI
                dello stile proposto, prima di metterlo sul foglio. */}
            <div
              role="radiogroup"
              aria-label={t("ai.magicStart.scegliVeste")}
              data-testid="magic-start-vesti"
              className="grid grid-cols-3 gap-2"
              onKeyDown={frecceVesti}
            >
              {vesti.map((v: Veste, i: number) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={vesteScelta === i}
                  tabIndex={vesteScelta === i ? 0 : -1}
                  data-testid={`magic-start-veste-${i}`}
                  data-title-font={v.titleFont}
                  onClick={() => setVesteScelta(i)}
                  className={cn(
                    "flex min-h-[44px] flex-col rounded-xl border p-1.5 text-left transition-colors",
                    vesteScelta === i
                      ? "border-primary ring-2 ring-primary/30"
                      : "border-border hover:border-primary/50",
                  )}
                >
                  <div
                    className="flex h-[52px] flex-col justify-between overflow-hidden rounded-lg p-2"
                    style={{ background: v.sfondo }}
                  >
                    <span
                      className="text-[15px] leading-none"
                      style={{
                        fontFamily: `"${v.titleFont}", sans-serif`,
                        fontWeight: v.titleWeight,
                        color: v.titolo,
                      }}
                    >
                      Aa
                    </span>
                    <div
                      className="truncate text-[13px] leading-none"
                      style={{
                        fontFamily: `"${v.bodyFont}", sans-serif`,
                        color: v.corpo,
                      }}
                    >
                      Aa Bb Cc
                    </div>
                    <div
                      className="h-1 w-8 rounded-full"
                      style={{ background: v.accento }}
                    />
                  </div>
                  <p className="mt-1 truncate text-center text-[13px] text-muted-foreground">
                    {v.origine === "brand"
                      ? t("ai.magicStart.vesteBrand")
                      : `${v.titleFont} + ${v.bodyFont}`}
                  </p>
                </button>
              ))}
            </div>
            <p
              data-testid="magic-start-vesti-count"
              className="text-[13px] text-muted-foreground"
            >
              {t("ai.magicStart.scegliVeste")} · {vesti.length}
            </p>
            <Button
              data-testid="magic-start-vai"
              disabled={!magicStartPrompt.trim()}
              onClick={avviaMagicStart}
              className="h-11 w-full grad-magia text-[14px] text-primary-foreground hover:brightness-105"
            >
              <Rocket className="mr-2 size-4" /> Magic Start
            </Button>
          </div>
        )}

        {mode === "switch" && (
          <div className="p-4 space-y-4" data-testid="magic-switch-panel">
            <button
              onClick={() => setMode("menu")}
              className="flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground transition"
            >
              <ChevronLeft className="size-4" /> {t("common.back")}
            </button>
            <p className="text-nota font-semibold text-foreground">
              {t("ai.switch.title")}
            </p>
            <p className="text-[13px] text-muted-foreground leading-snug">
              {t("ai.switch.subtitle")}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {SWITCH_PRESETS.map((p) => (
                <button
                  key={p.k}
                  type="button"
                  data-testid={`msw-${p.k}`}
                  onClick={() => setSwPreset(p)}
                  className={cn(
                    "rounded-xl border px-1 py-2.5 text-center transition",
                    swPreset?.k === p.k
                      ? "border-primary bg-primary/5 text-marchio-testo"
                      : "hover:border-primary/50",
                  )}
                >
                  <span className="block text-min font-medium">
                    {t(("dash.preset." + p.k) as TranslationKey)}
                  </span>
                  <span className="block text-[13px] text-muted-foreground">
                    {p.w}×{p.h}
                  </span>
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              <label className="text-[13px] text-muted-foreground">
                {t("ai.switch.lang")}
              </label>
              <select
                value={swLang}
                onChange={(e) => setSwLang(e.target.value)}
                data-testid="msw-lang"
                className="w-full h-10 rounded-xl border px-3 text-[14px] bg-card outline-none focus:border-primary/50"
              >
                <option value="">{t("ai.switch.none")}</option>
                <option value="italiano">Italiano</option>
                <option value="inglese">English</option>
                <option value="spagnolo">Español</option>
                <option value="francese">Français</option>
                <option value="tedesco">Deutsch</option>
              </select>
            </div>
            <Button
              className="w-full grad-magia text-primary-foreground hover:brightness-105 h-11 text-[14px]"
              disabled={!swPreset || swBusy}
              data-testid="magic-switch-apply"
              onClick={runMagicSwitch}
            >
              {swBusy ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                <>
                  <Shuffle className="size-4 mr-2" />
                  {t("ai.switch.apply")}
                </>
              )}
            </Button>
          </div>
        )}

        {mode === "magic" && (
          <div className="p-4 space-y-3">
            <button
              onClick={() => setMode("menu")}
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
            >
              <ChevronLeft className="size-3" /> {t("common.back")}
            </button>
            <form onSubmit={onMagic} className="space-y-3">
              <Textarea
                disabled={magic.isPending}
                placeholder={t("ai.magic.placeholder")}
                rows={5}
                required
                minLength={3}
                value={magicPrompt}
                onChange={(e) => setMagicPrompt(e.target.value)}
              />
              <p className="text-[13px] text-muted-foreground -mt-1">
                {t("ai.magic.hint")}
              </p>
              <Button
                disabled={magic.isPending}
                type="submit"
                className="w-full grad-magia text-primary-foreground hover:brightness-105"
              >
                {magic.isPending ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  t("ai.magic.cta")
                )}
              </Button>
            </form>
          </div>
        )}

        {mode === "presentazione" && (
          <div className="p-4 space-y-3">
            <button
              onClick={() => setMode("menu")}
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
            >
              <ChevronLeft className="size-3" /> {t("common.back")}
            </button>
            <form onSubmit={onDeck} className="space-y-3">
              <Textarea
                disabled={deck.isPending}
                placeholder={t("ai.deck.placeholder")}
                rows={5}
                required
                minLength={3}
                value={deckPrompt}
                onChange={(e) => setDeckPrompt(e.target.value)}
                data-testid="deck-prompt"
              />
              <p className="text-[13px] text-muted-foreground -mt-1">
                {t("ai.deck.hint")}
              </p>
              {/* La casella si vede SOLO a chi un Brand Kit ce l'ha davvero:
                  a chi non l'ha compilato prometterebbe una cosa che non
                  succede, ed e' peggio del non offrirla. Stessa etichetta gia'
                  tradotta della Dashboard: nessuna chiave nuova. */}
              {brandDeckApplicabile(kit) && (
                <label
                  data-testid="deck-brand-toggle"
                  className="flex cursor-pointer items-center gap-2 text-[14px] font-medium text-muted-foreground"
                >
                  <input
                    type="checkbox"
                    data-testid="deck-brand-check"
                    checked={deckBrand}
                    onChange={(e) => cambiaDeckBrand(e.target.checked)}
                    className="size-4 accent-violet-600"
                  />
                  {t("dash.forYourBrand")}
                </label>
              )}
              <Button
                disabled={deck.isPending}
                type="submit"
                data-testid="deck-generate"
                className="w-full grad-magia text-primary-foreground hover:brightness-105"
              >
                {deck.isPending ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  t("ai.deck.cta")
                )}
              </Button>
            </form>
          </div>
        )}

        {mode === "genera" && (
          <div className="p-4 space-y-3">
            <button
              onClick={() => setMode("menu")}
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
            >
              <ChevronLeft className="size-3" /> {t("common.back")}
            </button>
            <form onSubmit={onGenerate} className="space-y-3">
              <Textarea
                disabled={generate.isPending}
                placeholder={t("ai.placeholder")}
                rows={7}
                required
                minLength={3}
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
                data-testid="ai-prompt"
              />
              <p className="text-[13px] text-muted-foreground -mt-1">
                {t("ai.generate.hint")}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                disabled={imgPrompt.trim().length < 2 || interpretando}
                onClick={() => void interpreta()}
                data-testid="ai-interpreta"
              >
                {interpretando ? "Sto interpretando…" : "Come lo legge l'AI (in inglese)"}
              </Button>
              {interpretazione ? (
                <div
                  data-testid="ai-interpretazione"
                  className="rounded-lg border bg-muted/50 px-3 py-2.5"
                >
                  <p className="text-[13px] font-semibold text-muted-foreground">
                    {interpretazione.usatoOriginale
                      ? "Il passaggio linguistico non ha risposto: l'AI riceverà il tuo testo così com'è."
                      : "L'AI riceverà questa versione inglese (nomi, numeri e colori non cambiati):"}
                  </p>
                  <p className="mt-1 text-[14px] leading-6 text-foreground">
                    {interpretazione.preparato}
                  </p>
                  {!interpretazione.usatoOriginale ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => {
                        setImgPrompt(interpretazione.preparato);
                        setInterpretazione(null);
                      }}
                    >
                      Usa questa versione
                    </Button>
                  ) : null}
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="mt-2 ml-2"
                    onClick={() => setInterpretazione(null)}
                  >
                    Chiudi
                  </Button>
                </div>
              ) : null}
              <Button
                disabled={generate.isPending}
                type="submit"
                // ⚠️ Un gancio di prova, non un'etichetta: il testo del
                // pulsante è `t("ai.generate")` e cambia in trentadue lingue.
                // Una prova agganciata a quella parola diventerebbe rossa il
                // giorno in cui qualcuno traduce meglio — è successo il 27/7
                // col menu delle schede, e non aveva prodotto un errore, solo
                // un `TimeoutError` in CI un'ora dopo.
                data-testid="ai-genera"
                className="w-full grad-magia text-primary-foreground hover:brightness-105"
              >
                {generate.isPending ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  t("ai.generate")
                )}
              </Button>
            </form>
          </div>
        )}

        {mode === "scrivi" && (
          <div className="p-4 space-y-3">
            <button
              onClick={() => setMode("menu")}
              className="text-xs text-muted-foreground flex items-center gap-1 hover:text-foreground"
            >
              <ChevronLeft className="size-3" /> {t("common.back")}
            </button>
            <form onSubmit={onWrite} className="space-y-3">
              <Textarea
                disabled={write.isPending}
                placeholder={t("ai.write.placeholder")}
                rows={5}
                required
                minLength={3}
                value={txtPrompt}
                onChange={(e) => setTxtPrompt(e.target.value)}
              />
              <p className="text-[13px] text-muted-foreground -mt-1">
                {t("ai.write.hint")}
              </p>
              <Button
                disabled={write.isPending}
                type="submit"
                className="w-full grad-magia text-primary-foreground hover:brightness-105"
              >
                {write.isPending ? (
                  <Loader className="size-4 animate-spin" />
                ) : (
                  t("ai.write.title")
                )}
              </Button>
            </form>
          </div>
        )}
        {/* VOCE 153 — AI canvas: proponi → conferma o scarta (mai automatico) */}
        <PannelloAiCanvas editor={editor} />
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
