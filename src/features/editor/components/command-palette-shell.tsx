"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL GUSCIO DELLA TAVOLOZZA — elenco dei comandi + finestra (voce 1b, 29/7).
//
// Sta separato dall'aggancio del tasto per una ragione MISURATA: tenendo qui
// l'elenco e le tredici etichette, il pacchetto iniziale dell'editor cresceva
// di 1465 byte — cioe' chi non preme mai Ctrl+K pagava comunque il prezzo di
// una funzione che non usa. Ora nel pacchetto iniziale resta solo
// l'ascoltatore del tasto; questo file arriva alla prima pressione.
//
// L'elenco vive QUI e non dentro la finestra perche' e' qui che si sa cosa puo'
// fare l'editor: la finestra riceve `Comando[]` ed esegue, quindi si puo'
// riusare altrove senza portarsi dietro l'editor.
// ─────────────────────────────────────────────────────────────────────────────
import { useMemo } from "react";

import type { ActiveTool, Editor } from "@/features/editor/types";
import { useI18n } from "@/lib/i18n";

import { CommandPalette, type Comando } from "./command-palette";

interface Props {
  editor: Editor | undefined;
  onChangeActiveTool: (tool: ActiveTool) => void;
  onClose: () => void;
}

export const CommandPaletteShell = ({ editor, onChangeActiveTool, onClose }: Props) => {
  const { t } = useI18n();

  const comandi = useMemo<Comando[]>(() => {
    if (!editor) return [];
    const vai = (tool: ActiveTool) => () => onChangeActiveTool(tool);
    // NESSUNA CHIAVE DI TRADUZIONE NUOVA: sono le etichette che i pulsanti
    // usano già. Oltre a non pesare sul pacchetto, fa sì che il comando si
    // chiami qui esattamente come si chiama nella barra — quindi cercarlo per
    // nome funziona davvero.
    return [
      { id: "undo", etichetta: t("navbar.undo"), esegui: () => editor.onUndo() },
      { id: "redo", etichetta: t("navbar.redo"), esegui: () => editor.onRedo() },
      { id: "text", etichetta: t("text.title"), esegui: vai("text") },
      { id: "shapes", etichetta: t("shapes.title"), esegui: vai("shapes") },
      { id: "images", etichetta: t("images.upload"), esegui: vai("images") },
      { id: "layers", etichetta: t("layers.title"), esegui: vai("layers") },
      { id: "duplicate", etichetta: t("common.duplicate"), esegui: () => editor.duplicate() },
      { id: "delete", etichetta: t("common.delete"), esegui: () => editor.delete() },
      { id: "flip-h", etichetta: t("props.flipH"), esegui: () => editor.flipHorizontal() },
      { id: "flip-v", etichetta: t("props.flipV"), esegui: () => editor.flipVertical() },
      {
        // CAMPAGNE MULTI-FORMATO: lo stesso disegno in post, storia, card e A4,
        // scaricati insieme. Il motore arriva a richiesta — chi non lo usa non
        // lo scarica — e rimette la misura di partenza anche se qualcosa va
        // storto (dettagli in `campaign-export.ts`).
        id: "campaign",
        etichetta: t("editor.campaign"),
        nota: "1080×1080 · 1080×1920 · 1200×628 · A4",
        esegui: async () => {
          const { esportaCampagna } = await import(
            "@/features/editor/utils/campaign-export"
          );
          await esportaCampagna(editor);
        },
      },
      {
        id: "png",
        etichetta: t("navbar.download.png"),
        nota: t("navbar.export"),
        esegui: () => editor.savePng(),
      },
      {
        id: "jpg",
        etichetta: t("navbar.download.jpg"),
        nota: t("navbar.export"),
        esegui: () => editor.saveJpg(),
      },
      {
        id: "pdf",
        etichetta: t("navbar.download.pdf"),
        nota: t("navbar.export"),
        esegui: () => void editor.savePdf(),
      },
    ];
  }, [editor, onChangeActiveTool, t]);

  return <CommandPalette comandi={comandi} onClose={onClose} />;
};

export default CommandPaletteShell;
