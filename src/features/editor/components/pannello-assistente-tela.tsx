"use client";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 153 — IL PANNELLO DELL'AI CANVAS: PROPONI → CONFERMA O SCARTA.
//
// Il nucleo (`ai-canvas.ts`) propone e si rifiuta di applicare qualcosa che la
// persona non abbia confermato: qui quella linea di fronte diventa interfaccia.
// I suggerimenti vivono SOLO nel pannello (schede con bordo tratteggiato e
// badge «AI»): il foglio non viene toccato finché non c'è il gesto di conferma.
//   · «aggiungi» confermato → i livelli entrano come oggetti veri
//     (`addSavedBlock`, il canale dei blocchi salvati);
//   · «riposiziona» confermato → il foglio viene riscritto con gli oggetti
//     riportati dentro (`loadJson`, che accetta un foglio intero);
//   · «scarta» → la scheda sparisce: il foglio non ne ha mai sentito parlare.
// Il costo dei suggerimenti è ZERO per costruzione (regole locali, nessun
// motore a consumo): niente rotta nuova, niente modello nuovo da dichiarare.
// ─────────────────────────────────────────────────────────────────────────────
import { useState } from "react";
import { Sparkles } from "lucide-react";

import type { Editor } from "@/features/editor/types";
import {
  applica,
  conferma,
  suggerisciPer,
  type SuggerimentoAI,
  type TelaAI,
} from "@/features/editor/utils/ai-canvas";
import { useI18n } from "@/lib/i18n";

import { Button } from "@/components/ui/button";

/** Dal JSON fabric della pagina alla tela leggera che il nucleo sa leggere. */
const foglioATela = (json: string): TelaAI => {
  const parsed = JSON.parse(json || "{}") as {
    objects?: Record<string, unknown>[];
    background?: unknown;
  };
  const oggetti = (parsed.objects ?? [])
    .filter((o) => (o as { name?: string }).name !== "clip")
    .map((o, indice) => {
      const scalaX = typeof o.scaleX === "number" ? o.scaleX : 1;
      const scalaY = typeof o.scaleY === "number" ? o.scaleY : 1;
      const tipo =
        o.type === "textbox"
          ? ((Number(o.fontSize) ?? 0) >= 30 ? "titolo" : (Number(o.fontSize) ?? 0) >= 20 ? "sottotitolo" : "corpo")
          : o.type === "image"
            ? "immagine"
            : "forma";
      return {
        id: (typeof o.objectId === "string" && o.objectId) || `o${indice}`,
        tipo: tipo as "titolo" | "sottotitolo" | "corpo" | "forma" | "immagine",
        x: Math.round(Number(o.left) || 0),
        y: Math.round(Number(o.top) || 0),
        larghezza: Math.round((Number(o.width) || 0) * scalaX),
        altezza: Math.round((Number(o.height) || 0) * scalaY),
        testo: typeof o.text === "string" ? o.text : undefined,
      };
    });
  return {
    formato: { larghezza: 1920, altezza: 1080 },
    oggetti,
  };
};

// 398: i TIPI dei livelli sono parole utente ("titolo", "forma"…): non
// escono mai in italiano di default — la chiave le traduce nel dizionario
// dell'utente, qualunque esso sia.
const CHIAVE_TIPO: Record<string, import("@/lib/i18n").TranslationKey> = {
  titolo: "aiCanvas.tipoTitolo",
  sottotitolo: "aiCanvas.tipoSottotitolo",
  corpo: "aiCanvas.tipoCorpo",
  forma: "aiCanvas.tipoForma",
  immagine: "aiCanvas.tipoImmagine",
};

export function PannelloAiCanvas({ editor }: { editor?: Editor | null }) {
  const { t } = useI18n();
  const [proposte, setProposte] = useState<readonly SuggerimentoAI[]>([]);
  const [resoconto, setResoconto] = useState("");
  const [tela, setTela] = useState<TelaAI | null>(null);

  const chiedi = () => {
    const pagine = editor?.getPages?.() ?? [];
    const attiva = editor?.getActivePageId?.();
    const json = pagine.find((p) => p.id === attiva)?.json ?? "";
    const telaCorrente = foglioATela(json);
    setTela(telaCorrente);
    const nuove = suggerisciPer(telaCorrente);
    setProposte(nuove);
    setResoconto(nuove.length === 0 ? t("aiCanvas.niente") : "");
  };

  const confermaSuggerimento = (s: SuggerimentoAI) => {
    if (!tela || !editor) return;
    const sicuro = conferma(s); // il gesto della persona: senza questo, il nucleo rifiuta
    const esito = applica(tela, sicuro);
    setTela(esito.tela);
    if (s.gesto === "aggiungi") {
      const blocchi = s.livelli.map((l) => ({
        type: "textbox",
        left: l.x,
        top: l.y,
        width: l.larghezza,
        height: l.altezza,
        text: l.testo ?? "",
        fontSize: l.dimensioneFont ?? 24,
        fill: l.coloreTesto ?? "#111827",
        name: "ai-canvas",
      }));
      editor.addSavedBlock(JSON.stringify(blocchi));
      setResoconto(t("aiCanvas.aggiunto", { n: String(blocchi.length) }));
    } else {
      const mosse = new Map(s.livelli.map((l) => [l.id, l]));
      const pagine = editor.getPages();
      const attiva = editor.getActivePageId();
      const pagina = pagine.find((p) => p.id === attiva);
      const parsed = JSON.parse(pagina?.json || "{}") as {
        objects?: Record<string, unknown>[];
      };
      const oggetti = (parsed.objects ?? []).map((o, indice) => {
        const l = mosse.get((typeof o.objectId === "string" && o.objectId) || `o${indice}`);
        return l ? { ...o, left: l.x, top: l.y } : o;
      });
      editor.loadJson(JSON.stringify({ ...parsed, objects: oggetti }));
      setResoconto(t("aiCanvas.spostato", { n: String(s.livelli.length) }));
    }
    setProposte((vecchie) => vecchie.filter((p) => p.id !== s.id));
  };

  return (
    <div className="space-y-3 rounded-2xl border p-4" data-testid="pannello-ai-canvas">
      <p className="flex items-center gap-2 text-sm font-black">
        <Sparkles className="size-4" /> {t("aiCanvas.titolo")}
      </p>
      <p className="text-xs text-muted-foreground">{t("aiCanvas.desc")}</p>
      <Button
        type="button"
        size="sm"
        className="rounded-xl"
        data-testid="ai-canvas-chiedi"
        onClick={chiedi}
      >
        {t("aiCanvas.chiedi")}
      </Button>

      {proposte.map((s) => (
        <div
          key={s.id}
          data-testid={`ai-canvas-${s.id}`}
          className="rounded-xl border border-dashed p-3"
        >
          <p className="flex items-center gap-2 text-xs font-black">
            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-black text-violet-700">
              AI
            </span>
            {t("aiCanvas.proposto")}
          </p>
          <p className="mt-1 text-sm">{t(s.descrizione, s.parametri)}</p>
          {s.livelli.map((l) => (
            <p key={l.id} className="mt-1 text-xs text-muted-foreground">
              · {t(CHIAVE_TIPO[l.tipo])} {l.testo ? `«${l.testo}»` : ""} ({l.x},{l.y})
            </p>
          ))}
          <div className="mt-2 flex gap-2">
            <Button
              type="button"
              size="sm"
              className="rounded-xl"
              data-testid={`ai-canvas-conferma-${s.id}`}
              onClick={() => confermaSuggerimento(s)}
            >
              {t("aiCanvas.conferma")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="rounded-xl"
              data-testid={`ai-canvas-scarta-${s.id}`}
              onClick={() => setProposte((vecchie) => vecchie.filter((p) => p.id !== s.id))}
            >
              {t("aiCanvas.scarta")}
            </Button>
          </div>
        </div>
      ))}

      {resoconto ? (
        <p className="text-xs text-muted-foreground" data-testid="ai-canvas-resoconto">
          {resoconto}
        </p>
      ) : null}
    </div>
  );
}
