"use client";

// ─────────────────────────────────────────────────────────────────────────────
// TIMBRO CLONE — pannello (26/7, punto 4 della coda).
//
// Si sceglie un punto da cui prendere, poi si dipinge altrove: sotto il
// pennello compaiono i pixel presi da lì. Serve a togliere un lampione da una
// foto, allungare un muro, coprire una data su un manifesto.
//
// ── COSA E' CAMBIATO DOPO LA PROVA DI MARCO (26/7) ──
// Il ritocco non riscrive piu' la foto: va su un livello suo, che da qui si
// schiarisce e si butta. L'anteprima segue il puntatore anche senza premere —
// due cerchi della stessa misura, uno su quello che si prende e uno su dove
// finisce — e lo scarto fra sorgente e pennello sopravvive quando si alza il
// dito. Il perche' di ognuna sta nei moduli: `retouch-layer.ts` e
// `clone-stamp.ts`.
//
// ── LA SCELTA DI INTERFACCIA CHE CONTA ──
// In Photoshop la sorgente si prende con **Alt+clic**, e ogni anno migliaia di
// persone non riescono a usare il timbro perché nessuno gliel'ha detto. Qui
// c'è un **pulsante**: si preme «Prendi da qui», si clicca, e il pulsante
// diventa «Sorgente presa». Alt+clic funziona lo stesso per chi lo conosce,
// ma non è l'unico modo — una scorciatoia che non si può scoprire è una
// funzione che per metà delle persone non esiste.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from "react";
import type { fabric } from "fabric";
import { Crosshair, Stamp, Trash2, Link2, Eraser, Keyboard } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { SliderField } from "@/features/editor/components/slider-field";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";
import {
  brushKeyDirection,
  hasRealPressure,
  nextBrushRadius,
  pressureToFlow,
  type StampMode,
} from "@/features/editor/utils/brush-controls";

interface Props {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

export const CloneStampSidebar = ({ editor, activeTool, onChangeActiveTool }: Props) => {
  const [radius, setRadius] = useState(24);
  const [hardness, setHardness] = useState(60);
  const [flow, setFlow] = useState(80);
  const [picking, setPicking] = useState(false);
  const [hasAnchor, setHasAnchor] = useState(false);
  const [nota, setNota] = useState<string | null>(null);
  const { t } = useI18n();
  // In un ref e non in uno stato: durante il tratto arrivano decine di eventi
  // al secondo, e un re-render per ognuno sarebbe uno spreco visibile.
  const painting = useRef(false);
  // L'ultimo punto toccato dal puntatore. Serve a ridisegnare il tondo quando
  // si cambia il raggio col cursore: senza, la misura nuova si vedrebbe solo
  // dopo aver mosso il mouse — cioè proprio mentre si sta guardando il cursore
  // e non il foglio.
  const ultimoPunto = useRef<{ x: number; y: number } | null>(null);
  const [modo, setModo] = useState<StampMode>("timbra");
  // In un ref oltre che in stato: i gestori del mouse lo leggono a ogni
  // movimento, e passare dallo stato li' significherebbe rileggere una chiusura
  // vecchia — la trappola gia' pagata col timbro.
  const modoRef = useRef<StampMode>("timbra");
  modoRef.current = modo;
  const attivo = activeTool === "clone-stamp";
  // Si rilegge a ogni ridisegno: dopo il primo tratto il livello esiste, e i
  // comandi che lo riguardano devono comparire da soli.
  const ritocco = editor?.getRetouchState() ?? { presente: false, opacity: 1 };
  const allineato = editor?.getStampAligned() ?? true;

  const onDown = useCallback(
    (event: fabric.IEvent) => {
      if (!editor) return;
      const point = editor.canvas.getPointer(event.e as MouseEvent);
      const alt = (event.e as MouseEvent).altKey;

      if (picking || alt) {
        const preso = editor.setStampAnchor(point);
        setPicking(false);
        setHasAnchor(preso);
        setNota(t(preso ? "stamp.ready" : "wand.outside"));
        return;
      }

      // La gomma non pretende una sorgente: toglie dove passa. Chiederla per
      // cancellare non avrebbe senso.
      if (modoRef.current !== "cancella" && !editor.hasStampAnchor()) {
        setNota(t("stamp.pickFirst"));
        return;
      }
      if (!editor.beginStamp(point, modoRef.current)) {
        setNota(t("wand.foreign"));
        return;
      }
      painting.current = true;
      setNota(null);
    },
    [editor, picking, t],
  );

  const onMove = useCallback(
    (event: fabric.IEvent) => {
      if (!editor) return;
      const point = editor.canvas.getPointer(event.e as MouseEvent);
      ultimoPunto.current = point;
      if (!painting.current) {
        // Anteprima anche col dito alzato: e' il momento in cui serve di piu',
        // perche' e' quando si decide dove mettere il pennello.
        editor.previewStamp(point, radius);
        return;
      }
      const nativo = event.e as PointerEvent;
      // Con una penna vera l'intensita' segue la mano. Col mouse — che riporta
      // 0,5 fisso — non cambia niente: chi non ha una penna non deve accorgersi
      // che questa funzione esiste.
      const penna = hasRealPressure(nativo?.pointerType, nativo?.pressure);
      editor.moveStamp({
        point,
        radius,
        hardness: hardness / 100,
        flow: pressureToFlow(nativo?.pressure ?? 1, flow / 100, penna),
        mode: modoRef.current,
      });
    },
    [editor, radius, hardness, flow],
  );

  const onOut = useCallback(() => {
    if (!painting.current) editor?.hideStampPreview();
  }, [editor]);

  const onUp = useCallback(() => {
    if (!editor || !painting.current) return;
    painting.current = false;
    editor.endStamp();
  }, [editor]);

  // ── IL DIFETTO CHE HA FATTO SEMBRARE IL TIMBRO ROTTO (26/7) ──
  // Marco: «il timbro non funziona». Aveva ragione, e la causa non era nel
  // motore — chiamando le sue funzioni a mano dipingeva benissimo.
  //
  // `editor` è un oggetto NUOVO a ogni cambio di cronologia (`canUndo`/`canRedo`
  // sono fra le sue dipendenze). La prima pennellata crea il livello di
  // ritocco, creare un livello chiama `save()`, `save()` muove la cronologia —
  // e a quel punto `editor` cambia identità, questo effetto si smonta, e il suo
  // cleanup chiudeva la sessione DEL TRATTO IN CORSO. Da lì in poi `moveStamp`
  // usciva subito e non compariva più niente.
  //
  // Per questo l'effetto dipende solo dal canvas e dallo strumento attivo, che
  // sono stabili, e i gestori arrivano da un riferimento aggiornato a ogni
  // render. È una trappola generale, non del timbro: qualunque pannello che
  // tiene uno stato fra un evento e l'altro e si aggancia a `editor` la
  // incontrerà.
  const azioni = useRef({ onDown, onMove, onUp, onOut });
  azioni.current = { onDown, onMove, onUp, onOut };
  const editorRef = useRef(editor);
  editorRef.current = editor;
  const canvas = editor?.canvas;

  useEffect(() => {
    if (!canvas || !attivo) return;
    const down = (event: fabric.IEvent) => azioni.current.onDown(event);
    const move = (event: fabric.IEvent) => azioni.current.onMove(event);
    const up = () => azioni.current.onUp();
    const out = () => azioni.current.onOut();

    // Senza questa riga il timbro è inutilizzabile: toccare l'immagine la
    // trascina invece di dipingerci sopra (segnalato da Marco il 26/7).
    editorRef.current?.setPixelToolActive(true);
    canvas.on("mouse:down", down);
    canvas.on("mouse:move", move);
    canvas.on("mouse:up", up);
    canvas.on("mouse:out", out);
    return () => {
      editorRef.current?.setPixelToolActive(false);
      canvas.off("mouse:down", down);
      canvas.off("mouse:move", move);
      canvas.off("mouse:up", up);
      canvas.off("mouse:out", out);
      // Un tratto interrotto dalla chiusura del pannello va comunque chiuso, o
      // resterebbe a metà: dipinto in memoria e mai fissato sul livello.
      if (painting.current) {
        painting.current = false;
        editorRef.current?.endStamp();
      }
      // I due tondi non devono restare disegnati sul foglio dopo la chiusura:
      // sarebbero un residuo che nessun comando spiega.
      editorRef.current?.endStampSession();
    };
  }, [canvas, attivo]);

  // [ e ] cambiano la misura senza staccarsi dal foglio. Sono le scorciatoie di
  // Photoshop, GIMP, Krita e Procreate: chi ritocca le ha nelle dita, e
  // inventarne altre due vorrebbe dire chiedergli di disimparare qualcosa.
  useEffect(() => {
    if (!attivo) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      // Dentro un campo di testo le parentesi quadre si scrivono, non si usano.
      if (
        target &&
        (["INPUT", "TEXTAREA"].includes(target.tagName) || target.isContentEditable)
      ) {
        return;
      }
      const verso = brushKeyDirection(event.key);
      if (!verso) return;
      event.preventDefault();
      setRadius((attuale) => {
        const nuovo = nextBrushRadius(attuale, verso);
        if (ultimoPunto.current) editorRef.current?.previewStamp(ultimoPunto.current, nuovo);
        return nuovo;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [attivo]);

  // Raggio cambiato: il tondo si aggiorna subito, dove il puntatore era rimasto.
  useEffect(() => {
    if (!attivo || !ultimoPunto.current) return;
    editor?.previewStamp(ultimoPunto.current, radius);
  }, [editor, attivo, radius]);

  return (
    <aside
      data-testid="clone-stamp-sidebar"
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-card",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader
        title={t("stamp.title")}
        description={t("stamp.desc")}
      />

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <button
          type="button"
          data-testid="stamp-pick"
          onClick={() => {
            setPicking(true);
            setNota(t("stamp.pickNow"));
          }}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl border p-3 text-left transition",
            picking
              ? "border-primary bg-primary/10"
              : hasAnchor
                ? "border-emerald-300 bg-emerald-50"
                : "border-border hover:bg-muted",
          )}
        >
          <Crosshair
            className={cn("size-5", hasAnchor ? "text-emerald-600" : "text-marchio-testo")}
            aria-hidden="true"
          />
          <span>
            <span className="block text-[15px] font-medium">
              {t(picking ? "stamp.picking" : hasAnchor ? "stamp.picked" : "stamp.pick")}
            </span>
            <span className="text-[13px] leading-5 text-muted-foreground">
              {t("stamp.alt")}
            </span>
          </span>
        </button>

        {/* Timbra o cancella: la gomma NON e' un attrezzo nuovo, e' lo stesso
            pennello che invece di aggiungere toglie — e toglie solo dal livello
            di ritocco. */}
        <div className="grid grid-cols-2 gap-2">
          {([
            ["timbra", Stamp, "stamp.mode.stamp"],
            ["cancella", Eraser, "stamp.mode.erase"],
          ] as const).map(([valore, Icon, chiave]) => (
            <button
              key={valore}
              type="button"
              data-testid={`stamp-mode-${valore}`}
              aria-pressed={modo === valore}
              onClick={() => setModo(valore)}
              className={cn(
                "flex items-center gap-2 rounded-xl border p-2.5 text-left text-[14px] transition",
                modo === valore
                  ? "border-primary bg-primary/10 text-marchio-testo"
                  : "border-border hover:bg-muted",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              {t(chiave)}
            </button>
          ))}
        </div>
        {modo === "cancella" && (
          <p className="-mt-1 text-min leading-6 text-muted-foreground">
            {t("stamp.mode.erase.hint")}
          </p>
        )}

        <label className="flex items-start gap-3 rounded-xl border border-border p-3">
          <input
            type="checkbox"
            checked={allineato}
            data-testid="stamp-aligned"
            onChange={(event) => editor?.setStampAligned(event.target.checked)}
            className="mt-1 size-5 shrink-0 accent-primary"
          />
          <span className="text-[14px] leading-6 text-foreground">
            <b>{t("stamp.aligned")}</b>
            <br />
            {t("stamp.aligned.hint")}
          </span>
        </label>

        <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-min leading-6 text-muted-foreground">
          <Link2 className="mt-0.5 size-4 shrink-0 text-marchio-testo" aria-hidden="true" />
          {t("stamp.preview")}
        </p>

        <SliderField
          label={t("stamp.size")}
          value={radius}
          min={2}
          max={120}
          suffix=" px"
          testid="stamp-radius"
          onChange={setRadius}
        />
        <SliderField
          label={t("stamp.hardness")}
          value={hardness}
          min={0}
          max={100}
          suffix="%"
          testid="stamp-hardness"
          onChange={setHardness}
        />
        <p className="-mt-3 text-min leading-6 text-muted-foreground">
          {t("stamp.hardness.hint")}
        </p>
        <SliderField
          label={t("stamp.flow")}
          value={flow}
          min={10}
          max={100}
          suffix="%"
          testid="stamp-flow"
          onChange={setFlow}
        />
        <p className="-mt-3 text-min leading-6 text-muted-foreground">
          {t("stamp.flow.hint")}
        </p>

        <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-min leading-6 text-muted-foreground">
          <Stamp className="mt-0.5 size-4 shrink-0 text-marchio-testo" aria-hidden="true" />
          {t("stamp.undo")}
        </p>
        <p className="flex items-start gap-2 rounded-xl bg-muted p-3 text-min leading-6 text-muted-foreground">
          <Keyboard className="mt-0.5 size-4 shrink-0 text-marchio-testo" aria-hidden="true" />
          <span>
            {t("stamp.keys")}
            <br />
            {t("stamp.pen")}
          </span>
        </p>

        {ritocco.presente && (
          <section
            data-testid="stamp-retouch"
            className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3"
          >
            <p className="text-nota font-semibold text-foreground">{t("stamp.layer")}</p>
            <p className="text-min leading-6 text-muted-foreground">{t("stamp.layer.hint")}</p>
            <SliderField
              label={t("stamp.layer.opacity")}
              value={Math.round(ritocco.opacity * 100)}
              min={0}
              max={100}
              suffix="%"
              testid="stamp-retouch-opacity"
              onChange={(value) => editor?.setRetouchOpacity(value / 100)}
            />
            <button
              type="button"
              data-testid="stamp-retouch-clear"
              onClick={() => editor?.clearRetouch()}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-[14px] text-muted-foreground transition hover:border-destructive/40 hover:text-destructive"
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {t("stamp.layer.clear")}
            </button>
          </section>
        )}

        {nota && (
          <p
            data-testid="stamp-notice"
            className="rounded-lg border border-border px-3 py-2 text-[14px] leading-6 text-foreground"
          >
            {nota}
          </p>
        )}
      </div>

      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
