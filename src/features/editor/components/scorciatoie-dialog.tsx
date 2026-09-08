"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA DELLE SCORCIATOIE (voce 144, incarico 138).
//
// L'elenco è COPIATO DAL CODICE, non inventato: ogni riga ha un riscontro
// letterale in use-hotkeys.ts o in editor.tsx (la prova scorciatoie-138
// verifica gli agganci a una a una: se una scorciatoia sparisce dal codice,
// la scheda arrossisce invece di mentire). Nessuna riga «promessa».
//
// Il canale di apertura è l'evento window `immaginia:scorciatoie`, emesso
// dal tasto «?» in use-hotkeys.ts e dal bottone in footer.tsx (che monta
// questo dialogo via next/dynamic: editor.tsx non si tocca).
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useState } from "react";

import { useI18n, type TranslationKey } from "@/lib/i18n";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const EVENTO_SCORCIATOIE = "immaginia:scorciatoie";

type Fonte = "hotkeys" | "editor" | "help";

export interface RigaScorciatoia {
  /** I tasti, con i nomi parlanti: «Ctrl» diventa «⌘» su Mac al render. */
  tasti: string;
  /** La chiave i18n dell'effetto. */
  chiave: TranslationKey;
  /** Dove la combinazione vive nel codice (per la prova-aggancio). */
  fonte: Fonte;
}

export const SEZIONI: { titolo: TranslationKey; righe: RigaScorciatoia[] }[] = [
  {
    titolo: "scorciatoie.sezioneComandi",
    righe: [
      { tasti: "?", chiave: "scorciatoie.apri", fonte: "help" },
      { tasti: "Ctrl+Z", chiave: "scorciatoie.annulla", fonte: "hotkeys" },
      { tasti: "Ctrl+Shift+Z", chiave: "scorciatoie.ripeti", fonte: "hotkeys" },
      { tasti: "Ctrl+C", chiave: "scorciatoie.copia", fonte: "hotkeys" },
      { tasti: "Ctrl+V", chiave: "scorciatoie.incolla", fonte: "editor" },
      { tasti: "Ctrl+S", chiave: "scorciatoie.salva", fonte: "hotkeys" },
      { tasti: "Ctrl+F", chiave: "trova.apri", fonte: "hotkeys" },
      { tasti: "Ctrl+D", chiave: "scorciatoie.duplica", fonte: "hotkeys" },
      { tasti: "Ctrl+A", chiave: "scorciatoie.selezionaTutto", fonte: "hotkeys" },
      { tasti: "Ctrl+G", chiave: "scorciatoie.raggruppa", fonte: "hotkeys" },
      { tasti: "Ctrl+Shift+G", chiave: "scorciatoie.separa", fonte: "hotkeys" },
      { tasti: "Ctrl+]", chiave: "scorciatoie.portaAvanti", fonte: "hotkeys" },
      { tasti: "Ctrl+[", chiave: "scorciatoie.portaDietro", fonte: "hotkeys" },
      { tasti: "Ctrl+Alt+]", chiave: "scorciatoie.primoPiano", fonte: "hotkeys" },
      { tasti: "Ctrl+Alt+[", chiave: "scorciatoie.secondoPiano", fonte: "hotkeys" },
      { tasti: "Frecce", chiave: "scorciatoie.spostaPx", fonte: "hotkeys" },
      { tasti: "Shift+Frecce", chiave: "scorciatoie.spostaDieciPx", fonte: "hotkeys" },
      { tasti: "Canc", chiave: "scorciatoie.elimina", fonte: "hotkeys" },
      { tasti: "Esc", chiave: "scorciatoie.deseleziona", fonte: "hotkeys" },
      { tasti: "F2", chiave: "scorciatoie.rinomina", fonte: "hotkeys" },
    ],
  },
  {
    titolo: "scorciatoie.sezioneStrumenti",
    righe: [
      { tasti: "V", chiave: "scorciatoie.strumentoSelezione", fonte: "editor" },
      { tasti: "T", chiave: "scorciatoie.strumentoTesto", fonte: "editor" },
      { tasti: "R", chiave: "scorciatoie.strumentoRettangolo", fonte: "editor" },
      { tasti: "C", chiave: "scorciatoie.strumentoCerchio", fonte: "editor" },
      { tasti: "L", chiave: "scorciatoie.strumentoLinea", fonte: "editor" },
    ],
  },
  {
    titolo: "scorciatoie.sezionePannelli",
    righe: [
      { tasti: "Alt+1", chiave: "scorciatoie.livelli", fonte: "editor" },
      { tasti: "Alt+P", chiave: "scorciatoie.pannelloPagine", fonte: "editor" },
      { tasti: "Alt+N", chiave: "scorciatoie.pannelloStrumenti", fonte: "editor" },
      { tasti: "Alt+B", chiave: "scorciatoie.pannelloBarra", fonte: "editor" },
    ],
  },
];

const eMac = () =>
  typeof navigator !== "undefined" &&
  /mac|iphone|ipad/i.test(navigator.platform ?? navigator.userAgent);

const tastoVisibile = (tasti: string, mac: boolean): string =>
  mac ? tasti.replaceAll("Ctrl+", "⌘") : tasti;

export function ScorciatoieDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { t } = useI18n();
  const [mac, setMac] = useState(false);

  useEffect(() => {
    setMac(eMac());
  }, []);

  // il tasto «?» (use-hotkeys) apre da tastiera: stesso canale del bottone
  useEffect(() => {
    const toggle = () => onOpenChange(true);
    window.addEventListener(EVENTO_SCORCIATOIE, toggle);
    return () => window.removeEventListener(EVENTO_SCORCIATOIE, toggle);
  }, [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[80vh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle data-testid="scorciatoie-titolo">{t("scorciatoie.titolo")}</DialogTitle>
        </DialogHeader>
        {SEZIONI.map((sezione) => (
          <section key={sezione.titolo}>
            <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {t(sezione.titolo)}
            </h3>
            <table className="w-full text-sm">
              <tbody>
                {sezione.righe.map((riga) => (
                  <tr key={riga.chiave + riga.tasti} className="border-b last:border-0">
                    <td className="py-1.5 pr-3 whitespace-nowrap font-mono text-xs">
                      <kbd>{tastoVisibile(riga.tasti, mac)}</kbd>
                    </td>
                    <td className="py-1.5">{t(riga.chiave)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </DialogContent>
    </Dialog>
  );
}

export default ScorciatoieDialog;
