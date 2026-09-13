"use client";

import { fabric } from "fabric";
import { toast } from "sonner";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Crosshair, Layers, Loader } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import {
  avviaElaborazione,
  erroreElaborazione,
  fineElaborazione,
} from "@/features/editor/utils/editor-elaborazione";
import { AnteprimaImmagine } from "@/features/editor/components/anteprima-immagine";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import { puntoImmagine } from "@/features/editor/utils/magic-punto";
import { removeBackground } from "@/lib/remove-bg";
import { aiErrorDetail } from "@/lib/transformers-runtime";
import { dilateMask, inpaintMasked, matteDilationRadius } from "@/lib/inpaint";
import { separaOggetti, valeLaPenaSeparare } from "@/lib/separa-oggetti";
import { decomposeFlatImage, type MagicLayersResult } from "@/lib/magic-layers";
import { useQuotaAi } from "@/app/(dashboard)/account/use-quota-ai";
import { SegnoPro } from "@/components/segno-pro";
import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

// Ogni rifiuto del modo tocco ha la sua frase: «non riuscito» non insegna dove
// ritoccare la tolleranza. Sta FUORI dal componente perche' e' una costante — e
// perche' dentro obbligherebbe a una disabilitazione ESLint sulle dipendenze
// dell'effetto, e le disabilitazioni hanno un tetto bloccante in CI.
const MOTIVI_TOCCO = {
  "nessuna-immagine": "magicLayers.selectImage",
  "fuori-immagine": "wand.outside",
  "non-leggibile": "wand.foreign",
  "niente-da-fare": "wand.empty",
  "troppo-piccolo": "magicLayers.touchTooSmall",
  "quasi-tutto": "magicLayers.touchTooBig",
} as const;

interface MagicLayersSidebarProps {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

// dal ritaglio (PNG con alpha = soggetto) costruisce la MASCHERA per la Gomma:
// dove il soggetto è opaco → area da ricostruire nello sfondo.
// Quota dell'immagine coperta dal soggetto: una matte quasi vuota o quasi
// totale è inservibile (nessun soggetto vero, o "soggetto = tutta l'immagine"
// → doppione invisibile: il "disastro" del poster di Marco, 21/7).
function maskCoverage(mask: HTMLCanvasElement): number {
  const ctx = mask.getContext("2d")!;
  const { data } = ctx.getImageData(0, 0, mask.width, mask.height);
  let on = 0;
  const total = mask.width * mask.height;
  for (let i = 0; i < total; i++) if (data[i * 4 + 3] > 0) on++;
  return total > 0 ? on / total : 0;
}

// ─────────────────────────────────────────────────────────────────────────────
// IL BUCO DEVE ESSERE PIÙ GRANDE DEL SOGGETTO (27/7).
//
// Segnalazione di Marco su una foto di Giove: il livello «Sfondo (ricostruito)»
// conservava **la sagoma del pianeta** — il cerchio, più scuro, con dentro le
// bande orizzontali. Intorno c'era cielo nero uniforme, cioè esattamente ciò
// con cui il buco andava riempito.
//
// ── PERCHÉ SUCCEDEVA (e perché NON era «il seme che manca») ──
// BiRefNet calcola la matte a 512 px e la si ingrandisce alle dimensioni vere:
// il suo bordo sfumato diventa largo diversi pixel, ed è colorato come il
// soggetto. La soglia `alpha > 40` lo lasciava FUORI dal buco. Il riempimento
// prendeva quindi i valori di bordo da pixel che erano ancora Giove, e riga per
// riga ridisegnava le sue bande: il fantasma non era un residuo, era il
// contorno del pianeta ricopiato verso l'interno.
//
// Allargare la maschera oltre l'alone fa partire il riempimento da pixel di
// solo cielo. È una riga, e toglie la causa invece di inseguire l'effetto.
// ─────────────────────────────────────────────────────────────────────────────
async function subjectMask(
  cutoutUrl: string,
  w: number,
  h: number,
): Promise<HTMLCanvasElement> {
  const img = new window.Image();
  img.src = cutoutUrl;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(img, 0, 0, w, h);
  const src = ctx.getImageData(0, 0, w, h).data;

  const binaria = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    binaria[i] = src[i * 4 + 3] > 40 ? 1 : 0;
  }
  const allargata = dilateMask(binaria, w, h, matteDilationRadius(w, h));

  const mask = document.createElement("canvas");
  mask.width = w;
  mask.height = h;
  const mctx = mask.getContext("2d")!;
  const out = mctx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    out.data[i * 4 + 3] = allargata[i] ? 255 : 0;
  }
  mctx.putImageData(out, 0, 0);
  return mask;
}

// ─────────────────────────────────────────────────────────────────────────────
// DALLO SCONTORNO UNICO A PIÙ OGGETTI (29/7, voce 2i — Marco: «non deve trovare
// solo i testi ma anche gli oggetti»).
//
// BiRefNet non restituisce «un soggetto»: restituisce un PNG con trasparenza,
// cioè una matte. Dentro possono esserci **macchie separate** — due persone, un
// cane e una bicicletta. Fino a ieri finivano tutte in un livello solo, non
// perché fosse giusto ma perché nessuno le aveva mai divise.
//
// Qui si divide. `separaOggetti` fa il lavoro puro (ed è provato a parte); qui
// resta solo la parte che tocca i pixel: da ogni maschera si ritaglia il
// ritratto di QUEL solo oggetto, a piena dimensione, così tutti i livelli
// condividono la stessa griglia e si sovrappongono perfetti — la stessa idea
// per cui i livelli magici funzionano anche su un'immagine ritagliata.
//
// La soglia sull'alfa è **40 senza allargamento**, diversa da quella di
// `subjectMask`: lì la maschera si allarga apposta per far partire il
// riempimento dello sfondo da pixel puliti, ma allargarla QUI farebbe toccare
// due macchie vicine e le rifonderebbe in una — cioè rimetterebbe il difetto.
// ─────────────────────────────────────────────────────────────────────────────
async function ritagliaOggetti(
  cutoutUrl: string,
  w: number,
  h: number,
): Promise<string[]> {
  const img = new window.Image();
  img.src = cutoutUrl;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, w, h);
  const sorgente = ctx.getImageData(0, 0, w, h);

  const binaria = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) binaria[i] = sorgente.data[i * 4 + 3] > 40 ? 255 : 0;

  const oggetti = separaOggetti(binaria, { width: w, height: h });
  if (!valeLaPenaSeparare(oggetti)) return [];

  return oggetti.map((oggetto) => {
    const tela = document.createElement("canvas");
    tela.width = w;
    tela.height = h;
    const tctx = tela.getContext("2d")!;
    const fuori = tctx.createImageData(w, h);
    for (let i = 0; i < w * h; i++) {
      if (!oggetto.mask[i]) continue;
      fuori.data[i * 4] = sorgente.data[i * 4];
      fuori.data[i * 4 + 1] = sorgente.data[i * 4 + 1];
      fuori.data[i * 4 + 2] = sorgente.data[i * 4 + 2];
      fuori.data[i * 4 + 3] = sorgente.data[i * 4 + 3];
    }
    tctx.putImageData(fuori, 0, 0);
    return tela.toDataURL("image/png");
  });
}

// LIVELLI MAGICI (auto): un clic → l'immagine si scompone in Soggetto + Sfondo.
// Scontorno con BiRefNet Lite 512 nel browser (gratis) + sfondo ricostruito con la Gomma
// (diffusione locale). Nessun server, nessuna chiave.
export const MagicLayersSidebar = ({
  editor,
  activeTool,
  onChangeActiveTool,
}: MagicLayersSidebarProps) => {
    const { t } = useI18n();
  // ── LA SERRATURA (voce 340) ──
  // Il piano arriva dalla STESSA fonte della quota AI: gratis → il pannello è
  // un'anteprima statica di cosa fa (nessuna chiamata, nessun assaggio,
  // nessuna filigrana) col pulsante che apre l'invito all'upgrade; pro/ultra
  // → la decomposizione generativa vera.
  const { data: quotaData } = useQuotaAi();
  const { triggerPaywall } = usePaywall();
  const isLivelliPro = quotaData?.piano === "pro" || quotaData?.piano === "ultra";
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"text" | "objects" | "subject" | "background" | null>(
    null,
  );

  const selectedObject = editor?.selectedObjects[0];
  // @ts-expect-error — elemento immagine già decodificato (regola "se la vedi…")
  const originalEl: HTMLImageElement | undefined = selectedObject?._originalElement;
  const imageSrc: string | undefined = originalEl?.currentSrc || originalEl?.src;

  const onClose = () => onChangeActiveTool("select");

  // ── INDICARE L'OGGETTO COL DITO (29/7, ultimo passo della voce 2i) ──────────
  // Il pulsante grande sopra parte da una matte prodotta da BiRefNet, e su un
  // paesaggio senza primo piano saliente quella matte non esiste: la risposta
  // era «nessun soggetto da staccare», tecnicamente vera e praticamente
  // inutile. Qui la scelta la fa la persona, con un clic, a costo zero byte —
  // la regola sta in `utils/editor-touch-object.ts`.
  const [tocco, setTocco] = useState(false);
  const [tolleranza, setTolleranza] = useState(20);
  const attivo = activeTool === "magic-layers";

  // ── SAM 2 COL PUNTO (voce 250/306, incarico 274) ──
  // La persona clicca l'oggetto: quello diventa il bersaglio della
  // segmentazione MIRATA e il punto (nelle coordinate della SORGENTE) parte
  // con la richiesta. Il contratto con la rotta sta in magic-punto.ts
  // (RichiestaSegmentaPunto): finché la 273 non fonde il `punto`, la rotta
  // .strict() rifiuta la chiave extra e la chiamata cade nel ripiego locale
  // già esistente — la vista gira sulle finte, dichiarato nel giro.
  const [puntoArmato, setPuntoArmato] = useState(false);
  const [puntoSam, setPuntoSam] = useState<{
    bersaglio: fabric.Image;
    id: string;
    punto: { x: number; y: number };
  } | null>(null);

  const suClic = useCallback(
    async (event: fabric.IEvent) => {
      if (!editor) return;
      const punto = editor.canvas.getPointer(event.e as MouseEvent);
      // A richiesta: chi non indica mai niente non paga il modulo, come per le
      // campagne e per il motore dell'audit.
      const { estraiOggettoToccato } = await import(
        "@/features/editor/utils/editor-touch-object"
      );
      const esito = estraiOggettoToccato(editor, { point: punto, tolerance: tolleranza });
      if (esito.ok) {
        toast.success(t("magicLayers.touchDone"));
        // Si spegne dopo un oggetto: lasciarlo armato trasformerebbe il clic
        // successivo — magari solo per spostare qualcosa — in un'estrazione a
        // sorpresa. Chi ne vuole un altro lo riaccende, ed è un clic.
        setTocco(false);
      } else {
        const chiave = MOTIVI_TOCCO[esito.motivo as keyof typeof MOTIVI_TOCCO];
        toast.error(t(chiave ?? "wand.empty"));
      }
    },
    [editor, tolleranza, t],
  );

  // Stessa trappola della bacchetta e del timbro (26/7): `editor` è un oggetto
  // NUOVO a ogni cambio di cronologia, quindi un effetto che dipende da lui si
  // smonta a ogni salvataggio — e spegnerebbe il modo tocco da solo. Ci si
  // aggancia al canvas, che è stabile, e il gestore vive in un ref.
  const azione = useRef(suClic);
  azione.current = suClic;
  const editorRef = useRef(editor);
  editorRef.current = editor;
  const canvas = editor?.canvas;

  const suClicPunto = useCallback(
    async (event: fabric.IEvent) => {
      if (!editor) return;
      const bersaglio = event.target as fabric.Image | undefined;
      if (!bersaglio || bersaglio.type !== "image") {
        toast.error(t("magicLayers.puntoImmagine"));
        return;
      }
      const el = (bersaglio as unknown as { _originalElement?: HTMLImageElement })._originalElement;
      // ⚠️ GLI SPAZI CONTANO (misurato con sonda, 274): `getPointer` torna
      // già in coordinate SCENA (la viewport è applicata), e le immagini del
      // foglio nascono con l'ORIGINE AL CENTRO — la matrice punta al centro,
      // non all'angolo: l'offset va rimesso prima di frazionare.
      const puntoCanvas = editor.canvas.getPointer(event.e as MouseEvent);
      const mezzoX = (bersaglio.width ?? 0) / 2;
      const mezzoY = (bersaglio.height ?? 0) / 2;
      const punto = puntoImmagine(
        puntoCanvas,
        bersaglio.calcTransformMatrix(),
        { larghezza: bersaglio.width ?? 0, altezza: bersaglio.height ?? 0 },
        {
          larghezza: el?.naturalWidth || el?.width || 0,
          altezza: el?.naturalHeight || el?.height || 0,
        },
        { x: mezzoX, y: mezzoY },
      );
      if (!punto) {
        toast.error(t("magicLayers.puntoImmagine"));
        return;
      }
      setPuntoSam({
        bersaglio,
        id: String(bersaglio.objectId ?? bersaglio.name ?? "immagine"),
        punto,
      });
      // la selezione segue il clic: l'oggetto indicato resta attivo
      editor.canvas.setActiveObject(bersaglio);
      editor.canvas.requestRenderAll();
      toast.success(t("magicLayers.puntoPreso"));
      setPuntoArmato(false);
    },
    [editor, t],
  );

  useEffect(() => {
    if (!canvas || !attivo || !tocco) return;
    const clic = (event: fabric.IEvent) => void azione.current(event);
    editorRef.current?.setPixelToolActive(true);
    canvas.on("mouse:down", clic);
    return () => {
      editorRef.current?.setPixelToolActive(false);
      canvas.off("mouse:down", clic);
    };
  }, [canvas, attivo, tocco]);

  // Chiudendo il pannello il modo si spegne: un ascoltatore rimasto acceso
  // renderebbe ogni clic successivo un'estrazione che nessuno ha chiesto.
  useEffect(() => {
    if (!attivo) {
      setTocco(false);
      setPuntoArmato(false);
    }
  }, [attivo]);

  // ── IL CLIC ARMATO DEL PUNTO ── l'oggetto sotto il clic (event.target è di
  // Fabric) diventa il bersaglio; il punto va in coordinate sorgente con
  // puntoImmagine (puro). La selezione segue: l'oggetto cliccato resta
  // attivo, com'è nel resto dell'editor.
  const azionePunto = useRef(suClicPunto);
  azionePunto.current = suClicPunto;
  useEffect(() => {
    if (!canvas || !attivo || !puntoArmato) return;
    const clic = (event: fabric.IEvent) => void azionePunto.current(event);
    canvas.on("mouse:down", clic);
    return () => {
      canvas.off("mouse:down", clic);
    };
  }, [canvas, attivo, puntoArmato]);

  // SCOMPOSIZIONE COMPLETA (alla Canva, 21/7): le SCRITTE diventano testo
  // modificabile (OCR self-hostato), il SOGGETTO viene scontornato (BiRefNet)
  // e lo SFONDO viene ricostruito senza scritte né soggetto. Ogni motore può
  // fallire senza bloccare gli altri: si consegna tutto ciò che riesce.
  const onSplit = async () => {
    // Catturiamo QUI il bersaglio: col punto è quello CLICCATO (274); senza,
    // è l'immagine selezionata ora. L'elaborazione dura secondi e nel
    // frattempo l'utente potrebbe selezionare altro.
    const target = puntoSam ? puntoSam.bersaglio : (editor?.selectedObjects[0] as fabric.Image | undefined);
    const puntoMirato = puntoSam?.punto ?? null;
    if (!imageSrc || !originalEl || !editor || !target) return;
    // ── I TRE STATI SULL'IMMAGINE (7/8, voce 55) ──
    // ⚠️ Il bersaglio e' quello catturato SOPRA, non `selectedObject`: qui si
    // aspetta per secondi, e nel frattempo la selezione puo' cambiare. Se
    // l'effetto seguisse la selezione, comparirebbe sull'immagine sbagliata.
    const tela = editor.canvas;
    if (!avviaElaborazione(tela, target, "elab.livelli")) return;
    setLoading(true);
    try {
      // 1) SCRITTE → caselle di testo (motore self-hostato, gira offline)
      setStep("text");
      let textResult: MagicLayersResult | null = null;
      try {
        textResult = await decomposeFlatImage(imageSrc, undefined, originalEl);
      } catch {
        textResult = null;
      }

      // base per soggetto/sfondo: l'immagine SENZA scritte quando ci sono —
      // così il soggetto non si porta dietro pezzi di testo (es. la scritta
      // sovrapposta alla persona nel poster di Marco)
      let baseEl: HTMLImageElement = originalEl;
      let baseSrc = imageSrc;
      if (textResult) {
        try {
          const el = new window.Image();
          el.src = textResult.backgroundDataUrl;
          await el.decode();
          baseEl = el;
          baseSrc = textResult.backgroundDataUrl;
        } catch {
          /* base = originale */
        }
      }

      // 2) OGGETTI distinti con SAM 2 su fal.ai. Il vecchio motore locale
      // resta il ripiego: una rete assente non deve togliere una funzione che
      // già esisteva, ma quando SAM risponde ogni maschera diventa un livello.
      setStep("objects");
      let falLayers: {
        backgroundUrl: string;
        subjectUrls: string[];
        naturalWidth: number;
        naturalHeight: number;
        mascheraUnioneUrl?: string;
      } | null = null;
      try {
        const { livelliDaMaschereFal } = await import(
          "@/features/editor/utils/fal-image-layers"
        );
        const response = await fetch("/api/segmenta", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // richiesta MIRATA (274): col punto indicato, nelle coordinate della
          // sorgente. Contratto in magic-punto.ts (RichiestaSegmentaPunto).
          body: JSON.stringify({
            image: baseSrc,
            ...(puntoMirato ? { punto: puntoMirato } : {}),
          }),
        });
        const body = await response.json().catch(() => null) as {
          masks?: { url?: string }[];
          message?: string;
        } | null;
        if (!response.ok) throw new Error(body?.message || t("magicLayers.error"));
        const masks = body?.masks?.map((mask) => mask.url).filter((url): url is string => Boolean(url)) ?? [];
        falLayers = await livelliDaMaschereFal(baseSrc, masks);
        // ── VOCE 340 — LO SFONDO DIVENTA GENERATIVO: l'unione di TUTTE le
        // maschere, allargata (la lezione di Giove), va in FLUX Fill Pro via
        // /api/livelli. UNA ricostruzione sola, non una per oggetto: il conto
        // non scala col numero di soggetti. Se la rotta rifiuta, resta lo
        // sfondo della gomma locale già costruito qui dentro.
        if (falLayers?.mascheraUnioneUrl) {
          try {
            const rispostaLivelli = await fetch("/api/livelli", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ image: baseSrc, mask: falLayers.mascheraUnioneUrl }),
            });
            if (!rispostaLivelli.ok) {
              throw new Error(`/api/livelli → ${rispostaLivelli.status}`);
            }
            const png = await rispostaLivelli.blob();
            falLayers.backgroundUrl = await new Promise<string>((risolvi, rifiuta) => {
              const lettore = new FileReader();
              lettore.onload = () => risolvi(String(lettore.result));
              lettore.onerror = () => rifiuta(new Error("lettura dello sfondo ricostruito"));
              lettore.readAsDataURL(png);
            });
          } catch (err) {
            console.error("[livelli-magici] sfondo generativo:", err);
          }
        }
      } catch (err) {
        console.error("[livelli-magici] fal.ai:", err);
      }

      // 3) Ripiego locale: un soggetto scontornato con BiRefNet.
      let cutoutUrl: string | null = null;
      let backgroundUrl = falLayers?.backgroundUrl ?? baseSrc;
      let oggetti = falLayers?.subjectUrls ?? [];
      if (!falLayers) {
        setStep("subject");
        try {
          cutoutUrl = await removeBackground(baseSrc, baseEl);
        } catch (err) {
          console.error("[livelli-magici] soggetto:", err);
          cutoutUrl = null;
        }

        // 4) SFONDO ricostruito senza il soggetto (con guardia qualità).
        setStep("background");
        if (cutoutUrl) {
          try {
            const w = baseEl.naturalWidth || baseEl.width;
            const h = baseEl.naturalHeight || baseEl.height;
            const mask = await subjectMask(cutoutUrl, w, h);
            const coverage = maskCoverage(mask);
            if (coverage < 0.005 || coverage > 0.92) {
              cutoutUrl = null;
            } else {
              backgroundUrl = inpaintMasked(baseEl, mask);
            }
          } catch {
            /* sfondo = base senza scritte */
          }
        }

        if (cutoutUrl) {
          try {
            oggetti = await ritagliaOggetti(
              cutoutUrl,
              originalEl.naturalWidth || originalEl.width,
              originalEl.naturalHeight || originalEl.height,
            );
          } catch (err) {
            console.error("[livelli-magici] separazione:", err);
            oggetti = [];
          }
        }
      }

      const nTexts = textResult?.blocks.length ?? 0;
      if (!nTexts && !cutoutUrl && !oggetti.length) {
        // nessuna scritta e nessun soggetto: onestà, niente finto successo
        toast.error(t("magicLayers.error") + " — " + t("magicLayers.nothing"));
        // ⚠️ Uscita anticipata: senza questo l'immagine resterebbe attenuata
        // per sempre, con la banda che scorre su un lavoro gia' finito.
        erroreElaborazione(tela, t("magicLayers.nothing"), () => void onSplit());
        return;
      }

      // Se nel frattempo il bersaglio è stato eliminato, niente falso "Fatto".
      if (!editor.canvas.getObjects().includes(target)) {
        toast.error(t("magicLayers.error"));
        // L'immagine non c'e' piu': non si posa niente su un oggetto sparito.
        fineElaborazione(tela);
        return;
      }

      editor.replaceWithDecomposition(
        {
          backgroundUrl,
          subjectUrl: cutoutUrl,
          subjectUrls: oggetti,
          blocks: textResult?.blocks ?? [],
          naturalWidth: falLayers?.naturalWidth ?? (originalEl.naturalWidth || originalEl.width),
          naturalHeight: falLayers?.naturalHeight ?? (originalEl.naturalHeight || originalEl.height),
        },
        target,
      );

      const layerCount = 1 + (oggetti.length || (cutoutUrl ? 1 : 0)) + nTexts;
      toast.success(t("magicLayers.doneN", { n: layerCount }));
      onChangeActiveTool("select");
      fineElaborazione(tela);
    } catch (err) {
      // l'errore VERO in chiaro (lezione del generatore immagini): dal live
      // "non funziona" non basta per capire; il motivo sì.
      console.error("[livelli-magici]", err);
      toast.error(t("magicLayers.error") + aiErrorDetail(err));
      erroreElaborazione(tela, t("magicLayers.error") + aiErrorDetail(err), () =>
        void onSplit(),
      );
    } finally {
      setLoading(false);
      setStep(null);
    }
  };

  return (
    <aside
      className={cn(
        "bg-card relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "magic-layers" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("magicLayers.title")}
        description={t("magicLayers.desc")}
      />
      {/* ── IL FREE ROSICA (voce 340): vede che esiste, capisce che è un
          valore diverso dal taglio oggetto, NON lo usa. Zero chiamate: non
          c'è un solo `fetch` in questo ramo. ── */}
      {!isLivelliPro && (
        <div
          className="flex flex-1 flex-col gap-y-4 items-center justify-center px-6 text-center"
          data-testid="magic-layers-locked"
        >
          <SegnoPro taglia="l" />
          <p className="text-[13px] leading-snug text-muted-foreground">
            {t("magicLayers.locked.desc")}
          </p>
          <Button
            data-testid="magic-layers-upgrade"
            onClick={triggerPaywall}
            className="w-full grad-magia text-primary-foreground hover:brightness-105"
          >
            <SegnoPro taglia="s" /> {t("magicLayers.locked.action")}
          </Button>
          <p className="text-xs leading-snug text-muted-foreground">
            {t("magicLayers.locked.hint")}
          </p>
        </div>
      )}
      {isLivelliPro && !imageSrc && (
        <div data-testid="magic-layers-select" className="flex flex-col gap-y-4 items-center justify-center flex-1 px-6 text-center">
          <AlertTriangle className="size-5 text-muted-foreground" />
          <p className="text-muted-foreground text-xs">
            {t("magicLayers.selectImage")}
          </p>
        </div>
      )}
      {isLivelliPro && (
        // ── SAM 2 COL PUNTO (voce 250/306, incarico 274) ──
        // FUORI dal ramo «immagine selezionata»: il clic È la selezione —
        // chi indica il punto magari non ha selezionato niente prima.
        <div className="px-4 pb-2">
          <Button
            data-testid="magic-layers-punto"
            variant={puntoArmato ? "default" : "outline"}
            disabled={loading}
            onClick={() => {
              const acceso = !puntoArmato;
              setPuntoArmato(acceso);
              if (acceso) setTocco(false);
            }}
            className="w-full"
          >
            <Crosshair className="mr-2 size-4" />
            {puntoArmato ? t("magicLayers.puntoOn") : t("magicLayers.puntoArmato")}
          </Button>
          {puntoSam && (
            <p
              data-testid="magic-layers-punto-info"
              className="mt-2 text-[13px] leading-snug text-muted-foreground"
            >
              {t("magicLayers.puntoPreso")} · {Math.round(puntoSam.punto.x)}×
              {Math.round(puntoSam.punto.y)} px
            </p>
          )}
        </div>
      )}
      {isLivelliPro && imageSrc && (
        <ScrollArea>
          <div className="p-4 space-y-4">
            {/* Stesso ritaglio sbagliato di «Rimozione sfondo», stessa
                correzione: vedi `anteprima-immagine.tsx`. */}
            <AnteprimaImmagine src={imageSrc} attenua={loading}>
              {loading && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center">
                  <div className="flex items-center gap-2 rounded-full bg-card/90 px-3 py-1.5 text-[13px] font-medium shadow-sm">
                    <Loader className="size-4 animate-spin" />
                    {step === "background"
                      ? t("magicLayers.step.background")
                      : step === "objects"
                        ? t("magicLayers.step.subject")
                      : step === "subject"
                        ? t("magicLayers.step.subject")
                        : t("magicLayers.step.text")}
                  </div>
                </div>
              )}
            </AnteprimaImmagine>
            <Button
              data-testid="magic-layers-run"
              disabled={loading}
              onClick={onSplit}
              className="w-full grad-magia text-primary-foreground hover:brightness-105"
            >
              {loading ? (
                <Loader className="size-4 animate-spin" />
              ) : (
                <>
                  <Layers className="size-4 mr-2" /> {t("magicLayers.action")}
                </>
              )}
            </Button>
            <p className="text-[13px] leading-snug text-muted-foreground">
              {t("magicLayers.hint")}
            </p>

            {/* ── LA SECONDA STRADA, per le foto senza un soggetto evidente ── */}
            <div className="space-y-3 rounded-md border p-3">
              <Button
                data-testid="magic-layers-touch"
                variant={tocco ? "default" : "outline"}
                disabled={loading}
                onClick={() => {
                  const acceso = !tocco;
                  setTocco(acceso);
                  if (acceso) setPuntoArmato(false);
                }}
                className="w-full"
              >
                <Crosshair className="mr-2 size-4" />
                {tocco ? t("magicLayers.touchOn") : t("magicLayers.touch")}
              </Button>
              {/* La tolleranza e' la stessa scala 0-100 della bacchetta magica:
                  chi la conosce da li' non deve reimpararla. Sta VISIBILE e non
                  dietro un menu perche' e' il primo rimedio ai due rifiuti
                  possibili — «troppo piccolo» e «quasi tutta la foto». */}
              <label className="flex items-center gap-3 text-[13px] text-muted-foreground">
                <span className="shrink-0">{t("magicLayers.tolerance")}</span>
                <input
                  data-testid="magic-layers-tolerance"
                  type="range"
                  min={0}
                  max={100}
                  value={tolleranza}
                  onChange={(e) => setTolleranza(Number(e.target.value))}
                  className="w-full"
                />
                <span className="w-8 shrink-0 text-right tabular-nums">{tolleranza}</span>
              </label>
              <p className="text-[13px] leading-snug text-muted-foreground">
                {t("magicLayers.touchHint")}
              </p>
            </div>
          </div>
        </ScrollArea>
      )}
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
