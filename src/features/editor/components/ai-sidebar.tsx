"use client";

import { useEffect, useRef, useState } from "react";
import { fabric } from "fabric";
import { toast } from "sonner";
import {
  ChevronLeft,
  Expand,
  ImagePlus,
  Layers,
  Loader,
  Presentation,
  Sparkles,
  Shuffle,
  SquareSplitHorizontal,
  Type,
  Wand2,
} from "lucide-react";

import { usePaywall } from "@/features/subscriptions/hooks/use-paywall";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";

import { useGenerateImage } from "@/features/ai/api/use-generate-image";
import { useWriteText } from "@/features/ai/api/use-write-text";
import { useMagicDesign } from "@/features/ai/api/use-magic-design";
import { useGenerateDeck } from "@/features/ai/api/use-generate-deck";
import {
  buildMagicDesign,
  sanitizeSpec,
} from "@/features/editor/utils/magic-design";
import { buildDeck, fontForStyle, sanitizeDeck } from "@/features/editor/utils/deck";
import { corsaConImmagine } from "@/features/editor/utils/editor-elaborazione";
import { aiErrorDetail } from "@/lib/transformers-runtime";
import {
  applicaSeStessaTenuta,
  creaGestoreRiprove,
  creaScattoRiprove,
  type FaseRiprova,
  type GestoreRiprove,
  type ScattoRiprove,
} from "@/lib/riprova-tenuta-client";
import { useBrandKit } from "@/features/brand/api/use-brand-kit";
import {
  brandDeckApplicabile,
  caratteriColBrand,
  quantoCambia,
  tavolozzaColBrand,
} from "@/features/brand/brand-deck";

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

type Mode = "menu" | "genera" | "scrivi" | "magic" | "presentazione" | "switch";

const Action = ({
  icon: Icon,
  title,
  subtitle,
  onClick,
}: {
  icon: typeof Wand2;
  title: string;
  subtitle: string;
  onClick: () => void;
}) => (
  <button
    onClick={onClick}
    className="w-full text-left flex items-center gap-3 rounded-xl border p-3 hover:border-primary/50 hover:bg-primary/[0.03] transition"
  >
    <span className="grid place-items-center size-10 rounded-lg bg-primary/10 text-primary shrink-0">
      <Icon className="size-5" />
    </span>
    <span className="flex-1 min-w-0">
      <span className="block text-sm font-semibold">{title}</span>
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
  const deck = useGenerateDeck();

  const [mode, setMode] = useState<Mode>("menu");
  const [imgPrompt, setImgPrompt] = useState("");
  const [txtPrompt, setTxtPrompt] = useState("");
  const [magicPrompt, setMagicPrompt] = useState("");
  const [deckPrompt, setDeckPrompt] = useState("");

  // ── LA PRESENTAZIONE COL TUO BRAND (30/7) ──
  // La scelta si ricorda, come per i modelli in Dashboard: chi ha un Brand Kit
  // lo vuole *sempre*, e rimetterlo a ogni presentazione e' un dazio che si
  // paga per una preferenza che non cambia mai. Si legge nell'effetto e mai
  // durante il render: `localStorage` non esiste sul server, e leggerlo mentre
  // si disegna e' il difetto #418 — gia' pagato tre volte in un giorno.
  const { data: kit } = useBrandKit();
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
            (o: any) =>
              (o.type === "textbox" || o.type === "i-text" || o.type === "text") &&
              typeof o.text === "string" &&
              o.name !== "clip" &&
              !o.excludeFromExport,
          ) as any[];
        let okCount = 0;
        let failed = false;
        for (const o of texts) {
          try {
            const r = await fetch("/api/ai/translate", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ text: o.text, target: swLang }),
            });
            if (!r.ok) { failed = true; break; }
            const j = await r.json();
            const out = String(j?.data ?? "").trim();
            if (out) { o.set("text", out); okCount++; }
          } catch {
            failed = true;
            break;
          }
        }
        editor.canvas.requestRenderAll();
        if (okCount) editor.canvas.fire("object:modified", {} as any);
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
        onSuccess: (res) => applyMagic((res as any)?.data ?? null),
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
        onSuccess: (res) => applyDeck((res as any)?.data ?? null),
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

  // ── IL SALVATAGGIO CHE NON È RIUSCITO (voce 131, 13/8) ────────────────────
  //
  // ⚠️ UN RIQUADRO, NON UN TOAST. Un avviso che sparisce dopo quattro secondi
  // si porta via anche la riprova: chi stava disegnando lo vede con la coda
  // dell'occhio e quando torna non c'è più niente da premere. Qui resta finché
  // non è risolto, ed è l'unico modo in cui «offrire una riprova» vuol dire
  // davvero offrirla.
  //
  // ⚠️ E l'immagine è già sulla tela, sempre: la generazione era riuscita, e
  // quello che non è riuscito è solo il metterla via.
  const [tenuta, setTenuta] = useState<{
    // ⚠️ `non-ripetibile` (Correzione D): un rifiuto definitivo (400) toglie il
    // pulsante ma NON l'avviso — l'immagine resta «generata ma non salvata».
    fase: FaseRiprova;
    /** Il gettone firmato dal server (15/8): opaco, si rimanda e basta. */
    ricevuta: string;
    data: string;
    prompt: string;
  } | null>(null);
  // ⚠️ Correzione B: il fallimento SENZA ricevuta (nessun AUTH_SECRET) non è
  // muto. Non ha una ricevuta da riprovare, quindi vive a parte da `tenuta`:
  // si mostra l'avviso, senza pulsante.
  const [nonSalvata, setNonSalvata] = useState(false);
  /**
   * ⚠️ IL MECCANISMO È CONDIVISO CON `/genera-immagini` (15/8).
   *
   * Qui c'era la seconda copia della stessa riprova, e il commento accanto
   * all'altra avvertiva già che due copie divergono al primo difetto corretto
   * in una sola: l'annullamento era quel difetto. Il contatore dei tentativi
   * scartava la risposta tardiva, ma la richiesta precedente restava in volo, e
   * chiudendo l'editor non la fermava nessuno — la risposta tornava a cercare
   * uno stato smontato. Adesso la logica sta in `lib/riprova-tenuta-client.ts`,
   * dove si può provare senza browser, e qui resta solo il cablaggio.
   *
   * ⚠️ E il doppio clic si ferma ancora prima di `disabled`, che diventa
   * effettivo solo al render successivo. L'annullamento non basterebbe: chiude
   * una richiesta **già partita**, e il server ne ha comunque viste due. La
   * guardia sincrona vive in `creaScattoRiprove`, dentro il modulo condiviso.
   */
  /**
   * ⚠️ L'IDENTIFICATORE È LA RICEVUTA, NON UNA COSTANTE (giro correttivo 15/8).
   *
   * Qui c'era scritto `const TENUTA_SOLA = "tenuta"`, col ragionamento che
   * l'immagine in ballo è sempre una sola. È vero che è una sola, e non è vero
   * che è sempre la stessa: se ne genera un'altra mentre la riprova della
   * precedente è ancora in volo, e sotto una chiave costante il ritorno della
   * prima si prendeva lo stato della seconda — «salvata» detto di un'immagine
   * che non lo era. La ricevuta è firmata dal server e vale per QUELLA
   * conservazione: è l'unica cosa che non può dire di sì a un'immagine diversa.
   */
  // ⚠️ Nasce col montaggio e non al primo render: in sviluppo React monta,
  // smonta e rimonta apposta, e un gestore creato una volta sola resterebbe
  // quello già smontato dal primo ciclo — riprova morta, e in silenzio.
  const gestoreTenuta = useRef<GestoreRiprove | null>(null);
  /** Il cancello del doppio clic: nasce da QUEL gestore, e muore con lui. */
  const scattoTenuta = useRef<ScattoRiprove | null>(null);
  useEffect(() => {
    const attuale = creaGestoreRiprove({
      // ⚠️ `fetch` grezzo e non il client tipizzato: questa rotta sta in catena
      // ma il corpo porta un data URL da megabyte, e passare di qui la tiene
      // accanto alla sua logica invece che dentro un hook che nessun altro usa.
      invia: (richiesta, signal) =>
        fetch("/api/ai/immagini/riprova", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(richiesta),
          // ⚠️ È QUESTA RIGA: senza, `abort()` chiuderebbe soltanto una
          // promessa nostra e la richiesta continuerebbe a viaggiare.
          signal,
        }).then(async (r) => ({
          ok: r.ok,
          stato: r.status,
          corpo: (await r.json().catch(() => ({}))) as { ok?: boolean },
        })),
      // ⚠️ SOLO se lo schermo mostra ancora QUELLA conservazione: il ritorno
      // della riprova di un'immagine non deve poter parlare di un'altra.
      aggiorna: (id, fase) => setTenuta((corrente) => applicaSeStessaTenuta(corrente, id, fase)),
    });
    gestoreTenuta.current = attuale;
    scattoTenuta.current = creaScattoRiprove(attuale);
    // Chiudere l'editor chiude anche la richiesta: senza, sopravvive alla
    // pagina che l'ha chiesta.
    return () => {
      gestoreTenuta.current?.smonta();
      gestoreTenuta.current = null;
      scattoTenuta.current = null;
    };
  }, []);

  /** La conservazione che lo schermo mostra adesso. Cambia a ogni immagine nuova. */
  const ricevutaMostrata = tenuta?.ricevuta ?? null;
  useEffect(() => {
    // ⚠️ QUANDO L'IMMAGINE CAMBIA, IL TENTATIVO DI PRIMA ESCE DI SCENA.
    // Scartare il suo ritorno non basterebbe da solo: quella richiesta
    // continuerebbe a salire — un data URL da megabyte — per uno schermo che
    // nessuno guarda più. `interrompi` chiude la connessione **e** revoca la
    // proprietà del tentativo, così anche un ritorno che sfugge all'annullamento
    // non trova più niente da scrivere.
    return () => {
      if (ricevutaMostrata) gestoreTenuta.current?.interrompi(ricevutaMostrata);
    };
  }, [ricevutaMostrata]);

  const riprovaTenuta = () => {
    if (!tenuta || tenuta.fase !== "da-riprovare") return;
    // ⚠️ `premi` e non `riprova`: il cancello si chiude adesso, nell'istante
    // del clic, e la seconda pressione dello stesso fotogramma non manda niente.
    scattoTenuta.current?.premi(tenuta.ricevuta, {
      ricevuta: tenuta.ricevuta,
      data: tenuta.data,
      prompt: tenuta.prompt,
    });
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
  const lanciaGenerazione = async () => {
    const esito = await corsaConImmagine({
      canvas: editor?.canvas,
      ancora: editor?.getWorkspace(),
      messaggio: "elab.generico",
      lavora: async () => {
        const res = (await generate.mutateAsync({ prompt: imgPrompt })) as any;
        // Risposta arrivata ma vuota: è un fallimento, e porta con sé il motivo.
        if (!res?.data) throw new Error(res?.error ? String(res.error) : "");
        // ⚠️ LA RICEVUTA C'È **SOLO** QUANDO RIPROVARE HA SENSO (voce 131):
        // piano che non conserva, sessione assente e firma non disponibile non
        // producono nessun cartello. Sta qui dentro, e non dopo
        // `corsaConImmagine`: è l'unico punto in cui la risposta del server è
        // ancora in mano a qualcuno — `lavora` restituisce i byte, non il
        // resto del corpo.
        const ricevutaTenuta = res?.conservazione?.ricevuta;
        if (ricevutaTenuta) {
          setTenuta({
            fase: "da-riprovare",
            ricevuta: String(ricevutaTenuta),
            data: res.data as string,
            prompt: imgPrompt,
          });
          setNonSalvata(false);
        } else {
          setTenuta(null);
          // ⚠️ Correzione B: fallita ma senza ricevuta → avviso, niente riprova.
          setNonSalvata(res?.conservazione?.stato === "fallita");
        }
        return res.data as string;
      },
      inserisci: (src) => editor?.addImage(src) ?? Promise.resolve(false),
      testoErrore: (err) => t("ai.error") + aiErrorDetail(err),
      riprova: () => void lanciaGenerazione(),
    });
    // Non è partito niente, e va detto: un pulsante che tace è un pulsante
    // rotto — chi lo preme non distingue «manca il foglio» da «non funziona».
    if (esito === "senza-ancora") toast.error(t("toast.errorRetry"));
  };

  const onGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guard()) return;
    void lanciaGenerazione();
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
        "bg-white relative border-r z-[40] w-[360px] h-full flex flex-col",
        activeTool === "ai" ? "visible" : "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("ai.hub.title")}
        description={t("ai.hub.desc")}
      />
      <ScrollArea>
        {/* ⚠️ FUORI DAI `mode`, E APPOSTA: chi ha appena generato spesso torna
            al menu o passa a un altro strumento, e un avviso legato a una sola
            schermata sparirebbe proprio mentre serve. Resta finché non è
            risolto. */}
        {((tenuta && tenuta.fase !== "recuperata") || nonSalvata) && (
          // ⚠️ `role="alert"`: l'immagine è generata ma NON salvata, e va
          // annunciato anche a chi non guarda lo schermo — con o senza riprova
          // (Correzione B). Resta finché non è risolto: un toast che sparisce si
          // porterebbe via anche la riprova.
          <div
            data-testid="ai-tenuta-avviso"
            role="alert"
            aria-live="assertive"
            className="m-4 rounded-xl border border-amber-300 bg-amber-50 p-3"
          >
            <p className="text-[14px] font-semibold text-amber-900">
              {t("ai.tenuta.titolo")}
            </p>
            {/* ⚠️ Il pulsante SOLO quando c'è una ricevuta e l'esito è ancora
                ripetibile (Correzioni B e D). Senza ricevuta, o dopo un rifiuto
                definitivo, l'avviso resta ma il pulsante — impossibile — no. */}
            {tenuta && (tenuta.fase === "da-riprovare" || tenuta.fase === "in-corso") ? (
              <>
                <p className="mt-1 text-[13px] leading-snug text-amber-800">
                  {t("ai.tenuta.spiega")}
                </p>
                <Button
                  type="button"
                  data-testid="ai-tenuta-riprova"
                  disabled={tenuta.fase === "in-corso"}
                  aria-busy={tenuta.fase === "in-corso"}
                  onClick={() => void riprovaTenuta()}
                  className="mt-3 h-10 w-full items-center justify-center gap-2 bg-amber-600 text-[14px] text-white hover:bg-amber-700"
                >
                  {/* Il testo resta anche mentre gira: la rotellina è decorazione
                      (`aria-hidden`), lo stato lo porta `aria-busy`, e il nome
                      accessibile non se ne va mai. */}
                  {tenuta.fase === "in-corso" && (
                    <Loader className="size-4 animate-spin" aria-hidden="true" />
                  )}
                  {t("ai.tenuta.riprova")}
                </Button>
              </>
            ) : null}
          </div>
        )}
        {tenuta?.fase === "recuperata" && (
          // Anche il lieto fine si annuncia: chi ha premuto «Riprova» deve poter
          // sapere com'è andata senza guardare lo schermo.
          <p
            data-testid="ai-tenuta-ok"
            role="status"
            aria-live="polite"
            className="m-4 rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-[13.5px] leading-snug text-emerald-900"
          >
            {t("ai.tenuta.ok")}
          </p>
        )}

        {mode === "menu" && (
          <div className="p-4 space-y-3">
            <div className="grad-magia text-white rounded-xl p-4">
              <div className="flex items-center gap-2 font-semibold">
                <Sparkles className="size-4" /> {t("ai.hub.title")}
              </div>
              <p className="text-xs text-white/85 mt-1">
                {t("ai.hub.pick")}
              </p>
            </div>

            <Action
              icon={Sparkles}
              title="Magic Design (beta)"
              subtitle={t("ai.magicDesign.subtitle")}
              onClick={() => setMode("magic")}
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
              subtitle={t("ai.generate.subtitle")}
              onClick={() => setMode("genera")}
            />
            <Action
              icon={Type}
              title={t("ai.write.title")}
              subtitle={t("ai.write.subtitle")}
              onClick={() => setMode("scrivi")}
            />
            <Action
              icon={Layers}
              title={t("ai.magicLayers")}
              subtitle={t("ai.magicLayers.subtitle")}
              onClick={() => {
                const o = editor?.canvas.getActiveObject();
                if (o?.type === "image") {
                  onChangeActiveTool("select");
                  toast(t("ai.magicLayers.go"));
                } else {
                  toast(t("ai.magicLayers.pick"));
                }
              }}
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
              icon={Expand}
              title={t("ai.expand.title")}
              subtitle={t("ai.expand.subtitle")}
              onClick={() => toast(t("ai.expand.comingSoon"))}
            />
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
            <p className="text-[14.5px] font-semibold text-slate-800">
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
                      ? "border-primary bg-primary/5 text-primary"
                      : "hover:border-primary/50",
                  )}
                >
                  <span className="block text-[13.5px] font-medium">
                    {t(("dash.preset." + p.k) as any)}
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
                className="w-full h-10 rounded-xl border px-3 text-[14px] bg-white outline-none focus:border-primary/50"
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
              className="w-full grad-magia text-white hover:brightness-105 h-11 text-[14px]"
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
                className="w-full grad-magia text-white hover:brightness-105"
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
                className="w-full grad-magia text-white hover:brightness-105"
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
              />
              <p className="text-[13px] text-muted-foreground -mt-1">
                {t("ai.generate.hint")}
              </p>
              <Button
                disabled={generate.isPending}
                type="submit"
                className="w-full grad-magia text-white hover:brightness-105"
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
                className="w-full grad-magia text-white hover:brightness-105"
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
      </ScrollArea>
      <ToolSidebarClose onClick={onClose} />
    </aside>
  );
};
