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
        // ── IL PULSANTE CHE CORREGGE (29/7, voce 1 della coda) ──
        // Il Controllo qualita' misura dal 28/7 e taceva: sistemare restava a
        // mano. Il comando sta QUI e non in un pannello nuovo per due ragioni:
        // la tavolozza e' la superficie fatta esattamente per le azioni che non
        // meritano un pulsante fisso, e il pacchetto iniziale dell'editor e' a
        // 396 kB su un tetto di 420 — un pannello lo pagherebbe anche chi non
        // corregge mai. Il motore arriva a richiesta, come le campagne.
        //
        // Corregge SOLO cio' che e' geometrico e reversibile — elementi fuori
        // dal foglio, immagini oltre i loro pixel — e lascia stare testo,
        // colori e brand: il confine, col perche', e' scritto in
        // `features/quality/design-fix.ts`.
        id: "quality-fix",
        etichetta: t("quality.fix.action"),
        nota: t("quality.title"),
        esegui: async () => {
          const [{ correggiFoglio, messaggioCorrezione }, { toast }] = await Promise.all([
            import("@/features/editor/utils/editor-quality-fix"),
            import("sonner"),
          ]);
          const esito = correggiFoglio(editor);
          // Si dice SEMPRE cosa e' successo, anche quando non e' successo
          // niente: un pulsante premuto che non risponde fa dubitare di aver
          // capito, ed e' il difetto della release 50 (il filtro che non
          // filtrava ma cambiava colore).
          const messaggio = messaggioCorrezione(esito, t);
          if (esito.totale) toast.success(messaggio);
          else toast.info(messaggio);
        },
      },
      {
        id: "scarica-pannello",
        etichetta: t("navbar.export"),
        nota: t("scarica.descrizione"),
        esegui: () => window.dispatchEvent(new Event("immaginia:scarica-pannello")),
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
