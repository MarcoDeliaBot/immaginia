"use client";

import { fabric } from "fabric";
import debounce from "lodash.debounce";
import { useCallback, useEffect, useRef, useState } from "react";

import { ResponseType } from "@/features/projects/api/use-get-project";
import { useUpdateProject } from "@/features/projects/api/use-update-project";

import { 
  ActiveTool, 
  selectionDependentTools
} from "@/features/editor/types";
import { useWindowEvents } from "@/features/editor/hooks/use-window-events";
import { useMcpCommandBridge } from "@/features/editor/hooks/use-mcp-command-bridge";
import { Navbar } from "@/features/editor/components/navbar";
import { Footer } from "@/features/editor/components/footer";
import { PageStrip } from "@/features/editor/components/page-strip";
import { ProjectDock } from "@/features/editor/components/project-dock";
import { HelpAssistant } from "@/features/editor/help/help-assistant";
import { EditorOnboarding } from "@/features/editor/help/editor-onboarding";
import { setActiveProject } from "@/lib/activity-client";
import { useEditor } from "@/features/editor/hooks/use-editor";
import { Sidebar } from "@/features/editor/components/sidebar";
import { Toolbar } from "@/features/editor/components/toolbar";
import { ShapeSidebar } from "@/features/editor/components/shape-sidebar";
import { StylesSidebar } from "@/features/editor/components/styles-sidebar";
import { StickerSidebar } from "@/features/editor/components/sticker-sidebar";
import { FillColorSidebar } from "@/features/editor/components/fill-color-sidebar";
import { StrokeColorSidebar } from "@/features/editor/components/stroke-color-sidebar";
import { StrokeWidthSidebar } from "@/features/editor/components/stroke-width-sidebar";
import { OpacitySidebar } from "@/features/editor/components/opacity-sidebar";
import { TextSidebar } from "@/features/editor/components/text-sidebar";
import { FontSidebar } from "@/features/editor/components/font-sidebar";
import { ImageSidebar } from "@/features/editor/components/image-sidebar";
import { FrameSidebar } from "@/features/editor/components/frame-sidebar";
import { FilterSidebar } from "@/features/editor/components/filter-sidebar";
import { DrawSidebar } from "@/features/editor/components/draw-sidebar";
import { AiSidebar } from "@/features/editor/components/ai-sidebar";
import { TemplateSidebar } from "@/features/editor/components/template-sidebar";
import { RemoveBgSidebar } from "@/features/editor/components/remove-bg-sidebar";
import { MagicLayersSidebar } from "@/features/editor/components/magic-layers-sidebar";
import { MagicEraserSidebar } from "@/features/editor/components/magic-eraser-sidebar";
import { LayersSidebar } from "@/features/editor/components/layers-sidebar";
import { QrSidebar } from "@/features/editor/components/qr-sidebar";
import { PropertiesPanel } from "@/features/editor/components/properties-panel";
import { FloatingToolbar } from "@/features/editor/components/floating-toolbar";
import { SettingsSidebar } from "@/features/editor/components/settings-sidebar";
import { Rulers } from "@/features/editor/components/rulers";
import { EditorContextMenu } from "@/features/editor/components/editor-context-menu";
import { INTERNAL_CLIP_MARKER } from "@/features/editor/hooks/use-clipboard";

interface EditorProps {
  initialData: ResponseType["data"];
  demo?: boolean;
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

export const Editor = ({ initialData, demo }: EditorProps) => {
  const { mutate } = useUpdateProject(initialData.id);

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
        const seq = saveSeqRef.current; // copre tutte le modifiche fin qui
        const thumbnailUrl = await editorRef.current
          ?.getThumbnail?.()
          .catch(() => "");
        mutate(
          {
            ...values,
            ...(thumbnailUrl ? { thumbnailUrl } : {}),
          },
          {
            onSuccess: () => {
              savedSeqRef.current = Math.max(savedSeqRef.current, seq);
            },
          },
        );
    },
    500
  ), [mutate]);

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
    if (selectionDependentTools.includes(activeTool)) {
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
    if (tool === "draw") {
      editor?.enableDrawingMode();
    }

    if (activeTool === "draw") {
      editor?.disableDrawingMode();
    }

    if (tool === activeTool) {
      return setActiveTool("select");
    }

    setActiveTool(tool);
  }, [activeTool, editor]);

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

  return (
    <div className="h-full flex flex-col">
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
      <div className="absolute h-[calc(100%-68px)] w-full top-[68px] flex">
        <Sidebar
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <ShapeSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StylesSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StickerSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FillColorSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StrokeColorSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <StrokeWidthSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <OpacitySidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <TextSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FontSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <ImageSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FrameSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <TemplateSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <FilterSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <AiSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <RemoveBgSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <MagicLayersSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <MagicEraserSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <LayersSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <QrSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <DrawSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <SettingsSidebar
          editor={editor}
          activeTool={activeTool}
          onChangeActiveTool={onChangeActiveTool}
        />
        <main className="bg-muted flex-1 overflow-auto relative flex flex-col">
          <Toolbar
            editor={editor}
            activeTool={activeTool}
            onChangeActiveTool={onChangeActiveTool}
            key={JSON.stringify(editor?.canvas.getActiveObject())}
          />
          <div
            data-onboarding="canvas"
            data-testid="editor-canvas-area"
            className="flex-1 h-[calc(100%-204px)] bg-muted relative"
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
            <Rulers editor={editor} />
            <FloatingToolbar editor={editor} onChangeActiveTool={onChangeActiveTool} />
            {/* Dock del progetto (Marco 19/7): Note (taccuino cliente) +
                Cronologia in basso a sx — stato pannelli interno al dock */}
            <ProjectDock
              editor={editor}
              projectId={initialData.id}
              demo={demo}
            />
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
        />
      </div>
    </div>
  );
};
