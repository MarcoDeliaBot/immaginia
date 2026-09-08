"use client";

import { enAnimate } from "@/lib/i18n/en-animate";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
registraDizionarioExtra(enAnimate);

// ─────────────────────────────────────────────────────────────────────────────
// ANIMAZIONI — pannello (27/7, A1).
//
// ── SI ANIMA UN ELEMENTO PER VOLTA, E IL PANNELLO LO DICE ──
// Senza niente selezionato non c'è una fila di menu grigi: c'è una frase che
// spiega cosa fare. Una fila di comandi disattivati insegna a ignorare i
// comandi.
//
// ── «ANTEPRIMA» PRIMA DI «SCARICA» ──
// Registrare un filmato costa il tempo del filmato. Chi non l'ha mai visto
// scaricherebbe, guarderebbe, tornerebbe indietro e rifarebbe: l'anteprima sul
// foglio è gratis e sta sopra apposta.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";
import { Clapperboard, Download, LoaderCircle, Play, Square } from "lucide-react";

import { ActiveTool, Editor } from "@/features/editor/types";
import { bloccaInDemo } from "@/features/editor/utils/demo-blocco";
import {
  avviaElaborazione,
  erroreElaborazione,
  fineElaborazione,
} from "@/features/editor/utils/editor-elaborazione";
import {
  DEFAULT_PAGE_SECONDS,
  DURATA_MAX,
  DURATA_MIN,
  type AnimKind,
  type LoopKind,
} from "@/features/editor/utils/animation";
import { ToolSidebarClose } from "@/features/editor/components/tool-sidebar-close";
import { ToolSidebarHeader } from "@/features/editor/components/tool-sidebar-header";
import { cn } from "@/lib/utils";
import { useI18n } from "@/lib/i18n";

interface Props {
  editor: Editor | undefined;
  activeTool: ActiveTool;
  onChangeActiveTool: (tool: ActiveTool) => void;
}

const ENTRATE: AnimKind[] = [
  "nessuna",
  "rimbalzo",
  "dissolvenza",
  "scorri-su",
  "scorri-giu",
  "scorri-sinistra",
  "scorri-destra",
  "ingrandisci",
  "rimpicciolisci",
];
const CICLI: LoopKind[] = ["nessuno", "pulsa", "ondeggia", "ruota"];

export const AnimateSidebar = ({ editor, activeTool, onChangeActiveTool }: Props) => {
  const { t } = useI18n();
  const attivo = activeTool === "animate";
  const [durata, setDurata] = useState(DEFAULT_PAGE_SECONDS);
  const [tick, setTick] = useState(0);
  const [inCorso, setInCorso] = useState(false);
  const [nota, setNota] = useState<string | null>(null);

  const selezionato = editor?.canvas.getActiveObject();
  const objectId = (selezionato as { objectId?: string } | undefined)?.objectId ?? null;
  const anim = objectId ? editor?.getAnimation(objectId) : null;

  // La selezione cambia sul canvas, non in React: senza questo il pannello
  // resterebbe fermo sull'oggetto di prima mentre l'utente ne sceglie un altro.
  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas || !attivo) return;
    const sveglia = () => setTick((n) => n + 1);
    canvas.on("selection:created", sveglia);
    canvas.on("selection:updated", sveglia);
    canvas.on("selection:cleared", sveglia);
    return () => {
      canvas.off("selection:created", sveglia);
      canvas.off("selection:updated", sveglia);
      canvas.off("selection:cleared", sveglia);
    };
  }, [editor?.canvas, attivo]);

  const cambia = async (patch: Parameters<NonNullable<typeof editor>["setAnimation"]>[0]) => {
    await editor?.setAnimation(patch);
    setTick((n) => n + 1);
  };

  const scarica = async () => {
    if (!editor || inCorso) return;
    // ⚠️ PRIMA DELLA REGISTRAZIONE, non dopo (voce 105): filmare il foglio
    // per i secondi richiesti e POI rifiutare il file sarebbe stato il
    // divieto piu' scortese possibile — l'attesa piu' lunga dell'editor
    // spesa per niente.
    if (bloccaInDemo("esporta")) return;
    // ── I TRE STATI SULL'OGGETTO ANIMATO (7/8, voce 55) ──
    // La registrazione dura quanto il filmato: e' l'attesa piu' lunga
    // dell'editor, e finora si vedeva solo uno spinner dentro il pulsante.
    const tela = editor.canvas;
    const bersaglio = tela.getActiveObject();
    if (bersaglio && !avviaElaborazione(tela, bersaglio, "elab.anima")) return;
    setInCorso(true);
    setNota(null);
    try {
      const esito = await editor.animExport(durata);
      // Un filmato da zero byte e' il modo tipico in cui la registrazione
      // fallisce senza dirlo: parte, non riceve fotogrammi, finisce. Scaricarlo
      // darebbe un file che non si apre, e la colpa sembrerebbe del computer.
      if (!esito || esito.bytes < 1000) {
        // Il rifiuto ha una causa sola e va detta: alcuni browser non sanno
        // filmare un canvas, e «non riuscito» non aiuterebbe nessuno a capire.
        setNota(t("animate.err.norecord"));
        // Uscita anticipata: senza questo l'oggetto resterebbe attenuato.
        erroreElaborazione(tela, t("animate.err.norecord"), () => void scarica());
        return;
      }
      const a = document.createElement("a");
      a.href = esito.url;
      a.download = `immaginia-animazione.${esito.ext}`;
      a.click();
      URL.revokeObjectURL(esito.url);
      fineElaborazione(tela);
    } catch (err) {
      // ⚠️ Non c'era nessun `catch`: un guasto della registrazione lasciava
      // l'oggetto attenuato per sempre, con la banda che scorre a vuoto.
      console.error("[anima]", err);
      erroreElaborazione(tela, t("animate.err.norecord"), () => void scarica());
    } finally {
      setInCorso(false);
    }
  };

  const scaricaGif = async () => {
    if (!editor || inCorso) return;
    if (bloccaInDemo("esporta")) return;
    setInCorso(true);
    setNota(null);
    try {
      const esito = await editor.animGifExport(durata);
      // Stesso controllo del filmato, e per lo stesso motivo: una GIF da pochi
      // byte non e' una GIF, e scaricarla darebbe un file che non si apre con la
      // colpa apparente al computer di chi l'ha chiesta.
      if (!esito || esito.bytes < 200) {
        setNota(t("animate.err.norecord"));
        return;
      }
      const a = document.createElement("a");
      a.href = esito.url;
      a.download = "immaginia-animazione.gif";
      a.click();
      URL.revokeObjectURL(esito.url);
      // Il peso si dice: una GIF di dieci secondi puo' arrivare a qualche
      // megabyte, e saperlo prima di mandarla evita di scoprirlo dopo.
      setNota(
        t("animate.gifDone", {
          mb: (esito.bytes / 1_048_576).toFixed(1),
          n: esito.fotogrammi,
        }),
      );
    } finally {
      setInCorso(false);
    }
  };

  return (
    <aside
      data-testid="animate-sidebar"
      className={cn(
        "relative z-[40] flex h-full w-[360px] flex-col border-r bg-card",
        !attivo && "hidden",
      )}
    >
      <ToolSidebarHeader title={t("animate.title")} description={t("animate.desc")} />

      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <label className="block">
          <span className="text-min font-medium text-foreground">
            {t("animate.seconds")}: {durata}s
          </span>
          <input
            type="range"
            min={DURATA_MIN}
            max={DURATA_MAX}
            step={0.5}
            value={durata}
            data-testid="animate-seconds"
            onChange={(e) => setDurata(Number(e.target.value))}
            className="mt-1 w-full"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="animate-play"
            onClick={() => void editor?.animPlay(durata)}
            className="flex items-center justify-center gap-2 rounded-xl border border-primary/50 bg-primary/5 p-2.5 text-[14px] font-medium text-marchio-testo transition hover:bg-primary/10"
          >
            <Play className="size-4" aria-hidden="true" /> {t("animate.play")}
          </button>
          <button
            type="button"
            data-testid="animate-stop"
            onClick={() => editor?.animStop()}
            className="flex items-center justify-center gap-2 rounded-xl border border-border p-2.5 text-[14px] transition hover:bg-muted"
          >
            <Square className="size-4" aria-hidden="true" /> {t("animate.stop")}
          </button>
        </div>

        {!objectId ? (
          <p
            data-testid="animate-noselection"
            className="flex items-start gap-2 rounded-xl bg-muted p-3 text-min leading-6 text-muted-foreground"
          >
            <Clapperboard className="mt-0.5 size-4 shrink-0 text-marchio-testo" aria-hidden="true" />
            {t("animate.select")}
          </p>
        ) : (
          <div className="space-y-3" data-testid="animate-controls" key={tick}>
            {(
              [
                ["entry", t("animate.entry"), ENTRATE, anim?.entry],
                ["exit", t("animate.exit"), ENTRATE, anim?.exit],
              ] as const
            ).map(([campo, etichetta, elenco, valore]) => (
              <label key={campo} className="block">
                <span className="text-min font-medium text-foreground">{etichetta}</span>
                <select
                  data-testid={`animate-${campo}`}
                  value={valore ?? "nessuna"}
                  onChange={(e) => void cambia({ [campo]: e.target.value as AnimKind })}
                  className="mt-1 w-full rounded-xl border border-border p-2.5 text-[14px]"
                >
                  {elenco.map((k) => (
                    <option key={k} value={k}>
                      {t(`animate.kind.${k}` as "animate.kind.nessuna")}
                    </option>
                  ))}
                </select>
              </label>
            ))}

            <label className="block">
              <span className="text-min font-medium text-foreground">{t("animate.loop")}</span>
              <select
                data-testid="animate-loop"
                value={anim?.loop ?? "nessuno"}
                onChange={(e) => void cambia({ loop: e.target.value as LoopKind })}
                className="mt-1 w-full rounded-xl border border-border p-2.5 text-[14px]"
              >
                {CICLI.map((k) => (
                  <option key={k} value={k}>
                    {t(`animate.loop.${k}` as "animate.loop.nessuno")}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-min font-medium text-foreground">
                {t("animate.delay")}: {anim?.delay ?? 0}s
              </span>
              <input
                type="range"
                min={0}
                max={5}
                step={0.1}
                value={anim?.delay ?? 0}
                data-testid="animate-delay"
                onChange={(e) => void cambia({ delay: Number(e.target.value) })}
                className="mt-1 w-full"
              />
            </label>

            {/* VOCE 239: la durata PER OGGETTO — prima esisteva solo quella
                della pagina intera. Un titolo entra in 0,5s, una foto in 2s. */}
            <label className="block">
              <span className="text-min font-medium text-foreground">
                {t("animate.duration")}: {(anim?.duration ?? 0.6).toFixed(1)}s
              </span>
              <input
                type="range"
                min={0.5}
                max={5}
                step={0.1}
                value={anim?.duration ?? 0.6}
                data-testid="animate-duration"
                onChange={(e) => void cambia({ duration: Number(e.target.value) })}
                className="mt-1 w-full"
              />
            </label>
          </div>
        )}

        <button
          type="button"
          data-testid="animate-export"
          disabled={inCorso}
          onClick={() => void scarica()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-border p-3 text-nota font-medium transition enabled:hover:bg-muted disabled:opacity-50"
        >
          {inCorso ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="size-4" aria-hidden="true" />
          )}
          {inCorso ? t("animate.exporting") : t("animate.export")}
        </button>

        {/* ── LA GIF (29/7, voce 3 della coda) ──
            Stava in coda con una ragione scritta: «vuole un codificatore LZW e
            256 colori, e a metà darebbe file che certi programmi non aprono».
            Adesso il codificatore c'è (`lib/gif-encoder.ts`), e la prova che lo
            accompagna RILEGGE il file invece di fidarsi.

            Sta sotto e non al posto del filmato: la GIF è più pesante e più
            grossolana di un MP4 a parità di durata, quindi è la seconda scelta —
            si offre perché è l'unico formato che si incolla dappertutto. */}
        <button
          type="button"
          data-testid="animate-export-gif"
          disabled={inCorso}
          onClick={() => void scaricaGif()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-border p-3 text-nota font-medium transition enabled:hover:bg-muted disabled:opacity-50"
        >
          {inCorso ? (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="size-4" aria-hidden="true" />
          )}
          {t("animate.exportGif")}
        </button>

        {nota && (
          <p
            data-testid="animate-note"
            className="rounded-xl bg-amber-50 p-3 text-min leading-6 text-amber-800"
          >
            {nota}
          </p>
        )}

        <p className="rounded-xl bg-muted p-3 text-min leading-6 text-muted-foreground">
          {t("animate.tip")}
        </p>
      </div>

      <ToolSidebarClose onClick={() => onChangeActiveTool("select")} />
    </aside>
  );
};
