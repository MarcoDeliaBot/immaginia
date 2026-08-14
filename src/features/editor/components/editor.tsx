"use client";

import { fabric } from "fabric";
import debounce from "lodash.debounce";

import {
  decidiSulConflitto,
  eConflitto,
  riferimentoInMillisecondi,
} from "@/features/editor/utils/salvataggio-concorrente";
import { useCallback, useEffect, useRef, useState } from "react";
import { SlidersHorizontal } from "lucide-react";

import { ResponseType } from "@/features/projects/api/use-get-project";
import { useUpdateProject } from "@/features/projects/api/use-update-project";
import { useBrandColors } from "@/features/brand/api/use-brand-colors";

import { ActiveTool } from "@/features/editor/types";
import { useWindowEvents } from "@/features/editor/hooks/use-window-events";
import { useMcpCommandBridge } from "@/features/editor/hooks/use-mcp-command-bridge";
import { Navbar } from "@/features/editor/components/navbar";
import { ShortcutsHelp } from "@/features/editor/help/shortcuts-help";
import { Footer } from "@/features/editor/components/footer";
import { PageStrip } from "@/features/editor/components/page-strip";
import { ProjectDock } from "@/features/editor/components/project-dock";
import { HelpAssistant } from "@/features/editor/help/help-assistant";
import { EditorOnboarding } from "@/features/editor/help/editor-onboarding";
import { setActiveProject } from "@/lib/activity-client";
import { useEditor } from "@/features/editor/hooks/use-editor";
import { Sidebar } from "@/features/editor/components/sidebar";
import { Toolbar } from "@/features/editor/components/toolbar";
import { EditorToolPanels } from "@/features/editor/plugins/editor-tool-panels";
import {
  editorPluginRequiresSelection,
  getEditorPlugin,
} from "@/features/editor/plugins/editor-plugin-manifest";
import { PropertiesPanel } from "@/features/editor/components/properties-panel";
import { FloatingToolbar } from "@/features/editor/components/floating-toolbar";
import { Rulers } from "@/features/editor/components/rulers";
import { EditorContextMenu } from "@/features/editor/components/editor-context-menu";
import { INTERNAL_CLIP_MARKER } from "@/features/editor/hooks/use-clipboard";
import { CommandPaletteHost } from "@/features/editor/components/command-palette-host";
import { useI18n } from "@/lib/i18n";
import { StatoElaborazione } from "@/features/editor/components/stato-elaborazione";
import { ConfrontoPrimaDopo } from "@/features/editor/components/confronto-prima-dopo";
import { enEditor } from "@/lib/i18n/en-editor";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

// ── ⚠️ LE STRINGHE DEI PANNELLI VIVONO FUORI DAL DIZIONARIO BASE (voce 82) ───
// Le 860 chiavi dei pannelli — barcode, maschere, timbro, diagrammi, filigrana,
// penna, livelli, barra in alto… — stavano in `en.ts`, che è il fallback
// SINCRONO di `t()`. E `en.ts` **non lo scarica l'editor**: lo scaricano le
// altre pagine. Misurato il 7/8: la rotta /editor non contiene affatto il
// dizionario nel suo pacchetto iniziale, la Dashboard sì — 76.948 byte, il suo
// pacchetto più grosso. Cioè chi apriva la Dashboard per guardare i propri
// progetti scaricava le parole del pannello del codice a barre.
//
// Qui è il posto giusto per registrarle: `Editor` è la radice sempre montata, e
// arriva già per caricamento differito. Registrazione **sincrona** all'import,
// quindi quando un pannello si apre le sue parole ci sono già — nessun istante
// con le chiavi grezze sullo schermo, che sarebbe il difetto peggiore.
registraDizionarioExtra(enEditor);

interface EditorProps {
  initialData: ResponseType["data"];
  demo?: boolean;
  /**
   * Strumento da aprire all'avvio, da `?strumento=` (27/7). Lo valida chi legge
   * la URL — qui arriva già filtrato o `null`. Vedi `editor-tool-link.ts`.
   */
  initialTool?: ActiveTool | null;
};

// ── ANTI-"Save failed" (18/7): le immagini incollate come data: URL giganti
// (screenshot 4K, bitmap da Canva) gonfiano il JSON del progetto oltre il
// limite di ~4.5MB del body su Vercel → il salvataggio fallisce. Qui le
// ridimensioniamo a max 1600px di lato e le ricomprimiamo PRIMA di metterle
// sul foglio. PNG resta PNG (trasparenza salva); se anche ridotto supera i
// ~2MB passa a JPEG 0.85 — meglio perdere la trasparenza che il progetto.
const PASTE_MAX_SIDE = 1600;
const shrinkDataUrl = (src: string): Promise<string> =>
  new Promise((resolve) => {
    if (!src.startsWith("data:image/")) return resolve(src);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const scale = Math.min(1, PASTE_MAX_SIDE / Math.max(w, h, 1));
      // piccola e già leggera → non toccarla
      if (scale === 1 && src.length < 1_500_000) return resolve(src);
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w * scale));
      cv.height = Math.max(1, Math.round(h * scale));
      const ctx = cv.getContext("2d");
      if (!ctx) return resolve(src);
      ctx.drawImage(img, 0, 0, cv.width, cv.height);
      const isPng = src.startsWith("data:image/png");
      let out = isPng
        ? cv.toDataURL("image/png")
        : cv.toDataURL("image/jpeg", 0.85);
      if (out.length > 2_000_000) out = cv.toDataURL("image/jpeg", 0.85);
      resolve(out.length < src.length ? out : src);
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

export const Editor = ({ initialData, demo, initialTool }: EditorProps) => {
  const { t } = useI18n();
  const { mutate } = useUpdateProject(initialData.id);
  // L'ultimo documento SANO che abbiamo visto: serve al confronto qui sotto.
  // Parte da quello caricato dal server, cioè da com'era il progetto prima che
  // questa sessione lo toccasse.
  const ultimoJsonBuono = useRef<string>(initialData.json ?? "");

  // ── IL RIFERIMENTO ALLA VERSIONE CHE ABBIAMO IN MANO (2/8) ──────────────
  // Parte da quello che il server ci ha consegnato aprendo, e si aggiorna a
  // ogni salvataggio riuscito. Viaggia con ogni PATCH: e' l'unico modo che ha
  // il server di accorgersi che stiamo scrivendo sopra a qualcun altro.
  //
  // ⚠️ SI AGGIORNA ANCHE DOPO UN CONFLITTO. Se restasse fermo, ogni
  // salvataggio successivo fallirebbe allo stesso modo e il progetto
  // diventerebbe di sola lettura — la cicatrice del 29/7, che qui non si
  // ripete.
  const riferimentoNoto = useRef<number | null>(
    riferimentoInMillisecondi((initialData as { updatedAt?: string }).updatedAt),
  );
  // Il PRIMO salvataggio dopo l'apertura e' l'unico momento in cui una
  // differenza si puo' attribuire con certezza: l'utente non ha ancora fatto
  // niente. Dopo, un'immagine in meno puo' essere una cancellazione voluta.
  const primoSalvataggio = useRef(true);
  // I colori del brand servono al controllo «Brand applicato»: senza kit quel
  // controllo NON viene prodotto, e a valle resta «Non verificato».
  const brandColors = useBrandColors();
  const brandColorsRef = useRef<string[]>([]);
  brandColorsRef.current = brandColors;
  // L'ultimo verdetto spedito: si riscrive solo quando CAMBIA. Un disegno si
  // salva ogni mezzo secondo mentre si lavora, e mandare lo stesso verdetto
  // duecento volte sarebbe duecento scritture inutili sul database.
  const ultimoAudit = useRef<string>("");

  // Dashboard V2: a ogni salvataggio va anche l'ANTEPRIMA (pagina 1) del
  // progetto. editorRef evita la closure stantia dentro il debounce.
  const editorRef = useRef<any>(undefined);

  // ── Modifiche "sporche" a sequenza (21/7, segnalazione Marco) ───────────
  // Ogni modifica incrementa saveSeq; quando il server CONFERMA un
  // salvataggio, savedSeq raggiunge la sequenza spedita. Sporco = le due
  // divergono (salvataggio in coda, in volo o fallito). Serve all'avviso di
  // uscita: niente più "modifiche non salvate" a lavoro già salvato.
  const saveSeqRef = useRef(0);
  const savedSeqRef = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSave = useCallback(
    debounce(
      async (values: {
        json: string,
        height: number,
        width: number,
      }) => {
        // ── UN SALVATAGGIO NON PUÒ CANCELLARE UN'IMMAGINE (28/7) ─────────
        // Se il caricamento di un'immagine fallisce anche una volta sola,
        // Fabric serializza quell'oggetto con `src` vuoto e il riferimento si
        // perde per sempre: il file resta sano su R2, ma il progetto non sa
        // più dove sia. È il guasto segnalato da Marco — nei livelli resta un
        // riquadro vuoto dove c'era una foto.
        // Meglio non salvare una modifica, che l'utente può rifare, che
        // salvare la perdita di un lavoro, che nessuno può rifare.
        // Caricata a richiesta: serve mezzo secondo DOPO una modifica, non
        // all'apertura dell'editor, e nel pacchetto iniziale costava 753 byte
        // sul budget bloccante. Il posto giusto è «più tardi», non «più
        // grande» — il tetto non si alza.
        const { caricamentoHaPersoImmagini, rimettiImmaginiPerse, salvataggioSicuro } = await import(
          "@/features/editor/utils/save-guard-images"
        );
        // IL CASO CHE LA PRIMA VERSIONE NON COPRIVA (28/7): quando Fabric non
        // riesce a caricare un'immagine, l'oggetto puo' SPARIRE dal foglio
        // invece di restare con l'indirizzo vuoto. Contare gli indirizzi vuoti
        // dava zero, e lo zero era giusto: era la domanda a essere sbagliata.
        // Qui si confronta il NUMERO di immagini col documento aperto — e solo
        // al primo salvataggio, quando la differenza non puo' essere colpa di
        // chi disegna.
        if (
          primoSalvataggio.current &&
          caricamentoHaPersoImmagini(ultimoJsonBuono.current, values.json)
        ) {
          // NON si rifiuta piu' il salvataggio (29/7): si rimette l'immagine
          // persa dentro al documento e si salva. Rifiutare bloccava OGNI
          // salvataggio successivo, non solo quello — Marco si e' ritrovato il
          // progetto di sola lettura. Proteggere il lavoro impedendo di
          // lavorare non e' protezione.
          const riparato = rimettiImmaginiPerse(ultimoJsonBuono.current, values.json);
          if (riparato) values = { ...values, json: riparato };
        }
        // ⚠️ «NIENTE DA ANNULLARE» = «L'UTENTE NON HA CAMBIATO NIENTE».
        //
        // La prima stesura usava `primoSalvataggio`, cioe' «il primo
        // salvataggio della sessione». La prova in browser l'ha smentita: se
        // l'apertura non produce nessun salvataggio — e in demo e' cosi' — il
        // primo che parte e' gia' il disegno di una persona, e veniva
        // scambiato per l'eco del caricamento. Il suo conflitto sarebbe stato
        // abbandonato: la prima modifica di chi disegna, persa.
        //
        // `canUndo()` risponde alla domanda giusta: la cronologia nasce con una
        // sola voce (lo stato caricato), e diventa annullabile solo quando
        // qualcuno cambia qualcosa. E si pretende un `false` ESPLICITO — se non
        // riusciamo a saperlo, si assume che ci sia lavoro da difendere.
        const nienteDaAnnullare = editorRef.current?.canUndo?.() === false;
        primoSalvataggio.current = false;
        if (!salvataggioSicuro(values.json, ultimoJsonBuono.current)) {
          const { toast } = await import("sonner");
          toast.error(t("editor.saveGuardImages"));
          return;
        }
        ultimoJsonBuono.current = values.json;

        const seq = saveSeqRef.current; // copre tutte le modifiche fin qui
        const thumbnailUrl = await editorRef.current
          ?.getThumbnail?.()
          .catch(() => "");
        const spedisci = (riferimento: number | null, giaRiprovato: boolean) =>
          mutate(
            {
              ...values,
              ...(thumbnailUrl ? { thumbnailUrl } : {}),
              ...(riferimento !== null ? { attesoUpdatedAt: riferimento } : {}),
            },
            {
              onSuccess: (risposta) => {
                savedSeqRef.current = Math.max(savedSeqRef.current, seq);
                riferimentoNoto.current = riferimentoInMillisecondi(
                  (risposta as { data?: { updatedAt?: string } })?.data?.updatedAt,
                );
              },
              onError: async (errore) => {
                if (!eConflitto(errore)) return;
                // Il riferimento si aggiorna SEMPRE: e' cio' che impedisce al
                // conflitto di ripetersi all'infinito.
                riferimentoNoto.current = errore.updatedAt;
                const { toast } = await import("sonner");
                if (giaRiprovato || decidiSulConflitto(nienteDaAnnullare) === "abbandona") {
                  // Nessun lavoro da difendere (o abbiamo gia' insistito una
                  // volta): non si sovrascrive, si dice come stanno le cose.
                  toast.warning(t("editor.saveConflict"));
                  return;
                }
                // C'e' il disegno di una persona: ha la precedenza su
                // un'automazione, che puo' rifare. Ma lo si dice.
                toast.warning(t("editor.saveConflictOverwrite"));
                spedisci(errore.updatedAt, true);
              },
            },
          );
        spedisci(riferimentoNoto.current, false);

        // ── IL CONTROLLO QUALITÀ, CALCOLATO QUI (28/7, blocco 1b) ──────────
        // Gira dove il canvas è già in memoria e spedisce solo il VERDETTO:
        // poche decine di byte. Farlo sul server vorrebbe dire caricare il
        // disegno di ogni progetto a ogni apertura della Dashboard, che è il
        // modo in cui il 26/7 la quota del database è finita davvero.
        // È volutamente fuori dalla `mutate`: se il controllo fallisce, il
        // disegno resta salvato lo stesso. Un giudizio non vale un lavoro.
        if (!demo) {
          try {
            // CARICATO A RICHIESTA (28/7): il motore pesa ~3KB e serve mezzo
            // secondo DOPO una modifica, non all'apertura dell'editor. Messo
            // fra gli import statici faceva superare il budget bloccante del
            // pacchetto iniziale — e la regola del progetto è che una funzione
            // paga il suo posto invece di far alzare il tetto. Qui il posto
            // giusto è «più tardi», non «più grande».
            const { auditDisegno, serializzaAudit } = await import(
              "@/features/quality/design-audit"
            );
            const audit = serializzaAudit(
              auditDisegno(values.json, {
                larghezza: values.width,
                altezza: values.height,
                coloriBrand: brandColorsRef.current,
              }),
            );
            if (audit !== ultimoAudit.current) {
              ultimoAudit.current = audit;
              void fetch(`/api/quality/${initialData.id}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ audit }),
              }).catch(() => {});
            }
          } catch {
            /* un verdetto mancato non deve mai disturbare chi sta disegnando */
          }
        }
    },
    500
  ), [mutate, demo, initialData.id]);

  // marca la modifica PRIMA del debounce: così l'avviso di uscita è vero
  // anche nella finestra dei 500ms in cui il salvataggio è solo in coda
  const queueSave = useCallback(
    (values: { json: string; height: number; width: number }) => {
      saveSeqRef.current += 1;
      debouncedSave(values);
    },
    [debouncedSave],
  );

  const waitForPersistence = useCallback(async () => {
    const target = saveSeqRef.current;
    const deadline = Date.now() + 15_000;
    while (savedSeqRef.current < target && Date.now() < deadline) {
      await new Promise((resolve) => window.setTimeout(resolve, 100));
    }
    return savedSeqRef.current >= target;
  }, []);

  useWindowEvents({
    isDirty: () => saveSeqRef.current !== savedSeqRef.current,
    flush: () => {
      debouncedSave.flush();
    },
  });

  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [mobilePropertiesOpen, setMobilePropertiesOpen] = useState(false);
  // Menu tasto destro (Fase 3)
  const [ctxMenu, setCtxMenu] = useState<{
    x: number;
    y: number;
    hasTarget: boolean;
    targetIsImage: boolean;
  } | null>(null);

  // progetto attivo per il log attività (null in demo → niente log/cronologia)
  useEffect(() => {
    setActiveProject(demo ? null : initialData.id);
    return () => setActiveProject(null);
  }, [demo, initialData.id]);

  const onClearSelection = useCallback(() => {
    if (editorPluginRequiresSelection(activeTool)) {
      setActiveTool("select");
    }
  }, [activeTool]);

  const { init, editor } = useEditor({
    defaultState: initialData.json,
    defaultWidth: initialData.width,
    defaultHeight: initialData.height,
    clearSelectionCallback: onClearSelection,
    saveCallback: queueSave,
  });
  useMcpCommandBridge({
    editor,
    projectId: initialData.id,
    enabled: !demo,
    waitForPersistence,
  });
  editorRef.current = editor;

  const onChangeActiveTool = useCallback((tool: ActiveTool) => {
    const nextPlugin = getEditorPlugin(tool);
    const currentPlugin = getEditorPlugin(activeTool);
    if (nextPlugin?.canvasMode === "draw") {
      editor?.enableDrawingMode();
    }

    if (currentPlugin?.canvasMode === "draw") {
      editor?.disableDrawingMode();
    }

    if (tool === activeTool) {
      return setActiveTool("select");
    }

    setActiveTool(tool);
  }, [activeTool, editor]);

  // ── Strumento richiesto dalla URL (27/7, `?strumento=`) ──────────────────
  // Passa da `onChangeActiveTool`, non da `setActiveTool`: è la stessa strada
  // del clic, quindi la modalità disegno si accende come deve invece di
  // mostrare un pannello su un foglio che non disegna.
  //
  // Aspetta che `editor` esista — prima di allora quella strada non potrebbe
  // accendere niente — e si disarma dopo il primo colpo: `onChangeActiveTool`
  // cambia identità a ogni cambio di strumento, e senza il fermo l'effetto
  // riaprirebbe il pannello che l'utente ha appena chiuso.
  const toolFromUrlDone = useRef(false);
  useEffect(() => {
    if (toolFromUrlDone.current || !initialTool || !editor) return;
    toolFromUrlDone.current = true;
    onChangeActiveTool(initialTool);
  }, [editor, initialTool, onChangeActiveTool]);

  // ── Scorciatoie da tastiera per strumenti/pannelli (Marco 19/7) ──────────
  // Le combinazioni con Ctrl (annulla, copia, ordine livelli…) vivono in
  // use-hotkeys. Qui stanno i tasti "strumento" a lettera singola stile
  // Canva/Photoshop, con le stesse difese: mai mentre si digita in un campo
  // o si edita un testo sul foglio. Alt+1 apre i Livelli (come nel menu destro).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) return; // le combo Ctrl le gestisce use-hotkeys
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (["INPUT", "TEXTAREA"].includes(target.tagName) ||
          target.isContentEditable)
      ) {
        return;
      }
      // non intromettersi mentre si scrive dentro un testo del foglio
      const active = editor?.canvas?.getActiveObject() as any;
      if (active?.isEditing) return;

      // Alt+1 → pannello Livelli
      if (e.altKey && e.key === "1") {
        e.preventDefault();
        onChangeActiveTool("layers");
        return;
      }
      if (e.altKey) return; // altre combinazioni Alt: non nostre

      switch (e.key.toLowerCase()) {
        case "v": // strumento selezione (sposta)
          onChangeActiveTool("select");
          break;
        case "t": // testo
          onChangeActiveTool("text");
          break;
        case "r": // rettangolo
          editor?.addRectangle();
          break;
        case "c": // cerchio
          editor?.addCircle();
          break;
        case "l": // linea
          editor?.addLine();
          break;
        default:
          return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editor, onChangeActiveTool]);

  // ── Incolla di SISTEMA (Ctrl+V come Canva): immagini e testo copiati
  // ovunque finiscono sul foglio; il marcatore riconosce le copie interne.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (!editor) return;
      const target = e.target as HTMLElement | null;
      // non intrometterti mentre si scrive (input, textarea, testo in modifica)
      if (
        target &&
        (["INPUT", "TEXTAREA"].includes(target.tagName) ||
          target.isContentEditable)
      ) {
        return;
      }
      const dt = e.clipboardData;
      if (!dt) return;

      // 1) immagine copiata (screenshot, "copia immagine" dal web, file)
      const items = Array.from(dt.items ?? []);
      const imgItem = items.find((i) => i.type.startsWith("image/"));
      const file =
        imgItem?.getAsFile() ??
        Array.from(dt.files ?? []).find((f) => f.type.startsWith("image/"));
      if (file) {
        e.preventDefault();
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            shrinkDataUrl(reader.result).then((s) => editor.addImage(s));
          }
        };
        reader.readAsDataURL(file);
        return;
      }

      // 1b) HTML negli appunti (Canva & co.: alcuni elementi arrivano solo
      // come text/html con dentro un <img>): estrai il src e aggiungilo
      const html = dt.getData("text/html");
      if (html) {
        const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (m && m[1] && !m[1].startsWith("blob:")) {
          e.preventDefault();
          const src = m[1];
          if (src.startsWith("data:image/")) {
            shrinkDataUrl(src).then((s) => editor.addImage(s));
          } else {
            editor.addImage(src);
          }
          return;
        }
      }

      const text = dt.getData("text/plain");
      // 2) copia INTERNA (elemento dell'editor)
      if (text === INTERNAL_CLIP_MARKER) {
        e.preventDefault();
        editor.onPaste();
        return;
      }
      // 3) testo copiato da fuori → casella di testo. MULTI-RIGA (es. un
      // progetto Canva copiato: arriva solo il testo, senza layout): ogni
      // riga diventa un TEXTBOX SEPARATO impilato, ricomponibile — molto
      // meglio di un blocco unico (segnalazione Marco 18/7).
      if (text && text.trim()) {
        e.preventDefault();
        const lines = text
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (lines.length >= 3 && lines.length <= 14) {
          const ws = editor.getWorkspace();
          const baseTop = (ws?.top ?? 0) + 80;
          const baseLeft = (ws?.left ?? 0) + 60;
          lines.forEach((ln, i) => {
            editor.addText(ln.slice(0, 200), {
              fontSize: i === 0 ? 54 : 34,
              width: 560,
            });
            const o = editor.canvas.getActiveObject();
            if (o) {
              o.set({ top: baseTop + i * 78, left: baseLeft });
              o.setCoords();
            }
          });
          editor.canvas.discardActiveObject();
          editor.canvas.requestRenderAll();
        } else {
          editor.addText(text.trim().slice(0, 2000), { fontSize: 40, width: 480 });
        }
      }
    };

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [editor]);

  // Controllo ortografico (18/7, priorità Marco): motore lazy in chunk
  // separato, dizionari self-hostati. Onde rosse + correzioni nel menu.
  useEffect(() => {
    if (!editor?.canvas) return;
    import("@/lib/spell-engine")
      .then((m) => m.attachSpellcheck(editor.canvas))
      .catch(() => {});
  }, [editor?.canvas]);

  // Hook di test: disponibile in sviluppo e nel build isolato di GitHub
  // Actions. Vercel non imposta NEXT_PUBLIC_E2E, quindi nel prodotto il ramo
  // resta morto e l'editor non viene esposto su window.
  useEffect(() => {
    if (
      (process.env.NODE_ENV === "development" ||
        process.env.NEXT_PUBLIC_E2E === "true") &&
      editor
    ) {
      (window as any).__ed = editor;
      (window as any).__fabric = fabric;
      (window as any).__shrink = shrinkDataUrl;
      // hook di test OCR (motore self-hostato, verificabile offline)
      import("@/lib/ocr-engine")
        .then((m) => ((window as any).__ocr = m.ocrRecognize))
        .catch(() => {});
      // hook di test inpaint/grab (Gomma Magica e Magic Grab)
      import("@/lib/inpaint")
        .then((m) => ((window as any).__inpaint = m))
        .catch(() => {});
      // hook di test scontorno (guardia di regressione del fix "could not be
      // decoded": il flusso UI ora degrada con grazia e non mostra più
      // l'errore grezzo del motore)
      import("@/lib/remove-bg")
        .then((m) => ((window as any).__removeBg = m.removeBackground))
        .catch(() => {});
      // hook di test cancello qualità OCR (fix "poster spalmato" 21/7)
      import("@/lib/magic-layers")
        .then((m) => {
          (window as any).__mlGate = m.filterOcrBlocks;
          // motore testo completo (OCR+gate+sfondo): per le prove con
          // immagini realistiche — "fai le prove prima" (Marco, 21/7)
          (window as any).__decompose = m.decomposeFlatImage;
        })
        .catch(() => {});
    }
  }, [editor]);

  const canvasRef = useRef(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = new fabric.Canvas(canvasRef.current, {
      controlsAboveOverlay: true,
      preserveObjectStacking: true,
    });

    init({
      initialCanvas: canvas,
      initialContainer: containerRef.current!,
    });

    return () => {
      canvas.dispose();
    };
  }, [init]);

  // Bug 3 (Marco 23/7): ZOOM A DUE DITA (pinch) su mobile. Il contenitore ha
  // `touch-none`, quindi gestiamo noi il gesto: due dita → zoom del canvas verso
  // il punto medio delle dita, con limiti 0.2×–5×. Con un dito lasciamo fare a
  // fabric (spostare/selezionare).
  useEffect(() => {
    const el = containerRef.current;
    const canvas = editor?.canvas;
    if (!el || !canvas) return;

    let lastDist = 0;
    const distance = (t: TouchList) =>
      Math.hypot(
        t[0].clientX - t[1].clientX,
        t[0].clientY - t[1].clientY,
      );

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        lastDist = distance(e.touches);
        canvas.selection = false; // niente selezione a rettangolo durante il pinch
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length !== 2) return;
      e.preventDefault();
      const d = distance(e.touches);
      if (!lastDist) {
        lastDist = d;
        return;
      }
      const ratio = d / lastDist;
      lastDist = d;
      let zoom = canvas.getZoom() * ratio;
      zoom = Math.min(Math.max(zoom, 0.2), 5);
      const rect = el.getBoundingClientRect();
      const cx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
      const cy = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
      canvas.zoomToPoint(new fabric.Point(cx, cy), zoom);
      canvas.requestRenderAll();
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        lastDist = 0;
        canvas.selection = true;
      }
    };

    el.addEventListener("touchstart", onTouchStart, { passive: false });
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    el.addEventListener("touchend", onTouchEnd);
    el.addEventListener("touchcancel", onTouchEnd);
    return () => {
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchmove", onTouchMove);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [editor]);

  return (
    // `data-tocco-comodo`: su telefono i comandi non scendono sotto i 44px.
    // La regola e le sue eccezioni stanno in `globals.css`.
    <div data-tocco-comodo className="flex h-[100dvh] min-w-0 flex-col overflow-hidden">
      <Navbar
        id={initialData.id}
        editor={editor}
        activeTool={activeTool}
        onChangeActiveTool={onChangeActiveTool}
        defaultName={initialData.name}
        onRename={(name) => {
          if (!demo && name.trim()) mutate({ name: name.trim() });
        }}
      />
      {/* Ctrl+K: la finestra vera arriva a richiesta (voce 1b). */}
      <CommandPaletteHost editor={editor} onChangeActiveTool={onChangeActiveTool} />
      <div className="absolute top-[104px] flex h-[calc(100dvh-104px)] w-full min-w-0 overflow-hidden lg:top-[68px] lg:h-[calc(100dvh-68px)] [@media(max-height:500px)]:top-[56px] [@media(max-height:500px)]:h-[calc(100dvh-56px)]">
        <Sidebar
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <EditorToolPanels
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-muted pb-[calc(72px+env(safe-area-inset-bottom))] lg:pb-0">
          <Toolbar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
            key={JSON.stringify(editor?.canvas.getActiveObject())}
          />
          <div
            data-onboarding="canvas"
            data-testid="editor-canvas-area"
            className="relative min-h-0 flex-1 touch-none overflow-hidden overscroll-contain bg-muted"
            ref={containerRef}
            onContextMenu={(e) => {
              // Menu tasto destro (Fase 3): trova l'oggetto sotto il cursore
              // e apri il NOSTRO menu al posto di quello del browser.
              e.preventDefault();
              const c = editor?.canvas;
              if (!c) return;
              const target = c.findTarget(e.nativeEvent as any, false);
              const real = target && target.name !== "clip" && !(target as any).isGuide
                ? target
                : undefined;
              // NON sciogliere la selezione multipla se il clic destro è su
              // uno dei suoi membri (serve per "Raggruppa" dal menu)
              const act = c.getActiveObject() as any;
              const isMulti =
                act && (act.type === "activeSelection" || act.type === "activeselection");
              const insideMulti =
                isMulti && real && (act.contains?.(real) || act === real);
              if (real && !insideMulti) {
                c.setActiveObject(real);
                c.requestRenderAll();
              }
              setCtxMenu({
                x: e.clientX,
                y: e.clientY,
                hasTarget: !!real,
                targetIsImage: real?.type === "image",
              });
            }}
          >
            <canvas ref={canvasRef} />
            {/* ── LO STATO DI ELABORAZIONE (5/8, voce 55) ──
                Sta QUI, dentro il riquadro posizionato del canvas, perché si
                posiziona in assoluto sul rettangolo a schermo dell'oggetto —
                lo stesso ancoraggio della barra flottante. Fuori da questo
                contenitore le coordinate non tornerebbero. */}
            <StatoElaborazione canvas={editor?.canvas} />
            {/* ── IL CONFRONTO PRIMA/DOPO (voce 114) ──
                Accanto allo stato di elaborazione, e per la stessa ragione:
                si posiziona sulla trasformazione dell'oggetto a schermo, e
                fuori da questo contenitore le coordinate non tornerebbero.
                È l'operazione appena finita che lo accende, non un pannello. */}
            <ConfrontoPrimaDopo canvas={editor?.canvas} />
            <Rulers editor={editor} />
            <FloatingToolbar editor={editor} onChangeActiveTool={onChangeActiveTool} />
            {/* Dock del progetto (Marco 19/7): Note (taccuino cliente) +
                Cronologia in basso a sx — stato pannelli interno al dock */}
            <ProjectDock
              editor={editor}
              projectId={initialData.id}
              demo={demo}
            />
            <button
              type="button"
              data-testid="mobile-properties"
              aria-label={t("rail.settings")}
              title={t("rail.settings")}
              onClick={() => setMobilePropertiesOpen(true)}
              className="absolute right-3 top-3 z-[60] grid size-11 place-items-center rounded-full border bg-white text-slate-700 shadow-lg lg:hidden"
            >
              <SlidersHorizontal className="size-5" />
            </button>
            {/* Assistente "come funziona" (Marco 20/7): scrive + parla + demo */}
            <HelpAssistant />
            <EditorOnboarding autoStart={!demo} />
          </div>
          {ctxMenu && (
            <EditorContextMenu
              editor={editor}
              x={ctxMenu.x}
              y={ctxMenu.y}
              hasTarget={ctxMenu.hasTarget}
              targetIsImage={ctxMenu.targetIsImage}
              onClose={() => setCtxMenu(null)}
              onShowLayers={() => onChangeActiveTool("layers")}
            />
          )}
          <PageStrip editor={editor} />
          <Footer editor={editor} />
        </main>
        <PropertiesPanel
          editor={editor}
          onChangeActiveTool={onChangeActiveTool}
          mobileOpen={mobilePropertiesOpen}
          onMobileClose={() => setMobilePropertiesOpen(false)}
        />
      </div>
      <ShortcutsHelp />
    </div>
  );
};
