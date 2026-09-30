"use client";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 138 — IL FOGLIO VUOTO GUIDATO.
//
// Chi crea un progetto senza template si trova una tela bianca e nessuna
// indirizzo: questa card leggera appare SOLO mentre il foglio è vuoto, con
// tre gesti possibili e niente obblighi — si chiude e non torna finché il
// foglio non torna vuoto di nuovo. Non è un tutorial: sono tre porte.
//
// ⚠️ La condizione «foglio vuoto» è misurata sul canvas VIVO (oggetti che non
// siano il foglio "clip" o le guide): aggiungere QUALUNQUE cosa la spegne, e
// cancellare tutto la riaccende. La chiusura manuale vale per la sessione del
// progetto: niente localStorage, perché non è una preferenza da ricordare —
// è uno stato del foglio, e lo stato lo vede ogni volta.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";
import { LayoutGrid, Shapes, Type, X } from "lucide-react";

import type { ActiveTool, Editor } from "@/features/editor/types";
import { useI18n } from "@/lib/i18n";

import { Button } from "@/components/ui/button";

/** Vuoto = nessun oggetto che non sia il foglio "clip" o una guida. */
export const eFoglioVuoto = (nomi: readonly (string | undefined)[]): boolean =>
  !nomi.some((n) => n !== "clip" && n !== "guida" && n !== "guide");

export function FoglioVuotoGuidato({
  editor,
  onChangeActiveTool,
}: {
  editor: Editor | undefined;
  onChangeActiveTool: (tool: ActiveTool) => void;
}) {
  const { t } = useI18n();
  const [chiusa, setChiusa] = useState(false);
  const [vuoto, setVuoto] = useState(false);

  useEffect(() => {
    const canvas = editor?.canvas;
    if (!canvas) return;
    const misura = () => {
      setVuoto(eFoglioVuoto(canvas.getObjects().map((o) => o.name)));
    };
    misura();
    canvas.on("object:added", misura);
    canvas.on("object:removed", misura);
    return () => {
      canvas.off("object:added", misura);
      canvas.off("object:removed", misura);
    };
  }, [editor]);

  if (chiusa || !vuoto) return null;

  const gesto = (fn: () => void) => {
    setChiusa(true);
    fn();
  };

  return (
    <div
      data-testid="foglio-vuoto-guidato"
      className="pointer-events-auto absolute left-1/2 top-6 z-30 w-[min(92%,420px)] -translate-x-1/2 rounded-2xl border bg-background/95 p-4 shadow-lg"
    >
      <button
        type="button"
        aria-label={t("guida.chiudi")}
        data-testid="guida-chiudi"
        className="absolute right-2 top-2 rounded-lg p-1 text-muted-foreground hover:bg-muted"
        onClick={() => setChiusa(true)}
      >
        <X className="size-4" />
      </button>
      <p className="text-sm font-black">{t("guida.titolo")}</p>
      <p className="mt-1 text-xs text-muted-foreground">{t("guida.desc")}</p>
      <div className="mt-3 grid gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="justify-start rounded-xl"
          data-testid="guida-btn-titolo"
          onClick={() => gesto(() => editor?.addText(t("guida.tuoTitolo"), { fontSize: 42, fontWeight: 700 }))}
        >
          <Type className="mr-2 size-4" /> {t("guida.btnTitolo")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="justify-start rounded-xl"
          data-testid="guida-btn-elementi"
          onClick={() => gesto(() => onChangeActiveTool("shapes" as ActiveTool))}
        >
          <Shapes className="mr-2 size-4" /> {t("guida.btnElementi")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="justify-start rounded-xl"
          data-testid="guida-btn-template"
          onClick={() => gesto(() => onChangeActiveTool("templates" as ActiveTool))}
        >
          <LayoutGrid className="mr-2 size-4" /> {t("guida.btnTemplate")}
        </Button>
      </div>
    </div>
  );
}
