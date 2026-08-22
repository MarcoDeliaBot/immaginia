"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CTRL+K CHE ESEGUE (voce 1b, 29/7).
//
// ── LA DIFFERENZA CON UNA RICERCA ──
// Una ricerca ti dice DOVE si trova il comando: «Specchia è nella barra, sotto
// Posizione». Poi devi andarci. Questa tavolozza lo ESEGUE: scrivi tre lettere,
// premi Invio, la cosa è fatta. Chi conosce il programma smette di cercare
// col mouse; chi non lo conosce scopre che esiste una funzione che non
// avrebbe trovato in un pannello chiuso.
//
// ── DUE VINCOLI CHE HANNO GUIDATO IL DISEGNO ──
// 1. NESSUNA CHIAVE DI TRADUZIONE NUOVA. Ogni chiave aggiunta viaggia nel
//    caricamento iniziale di OGNI pagina (`en.ts` è importato staticamente):
//    dieci comandi avrebbero pesato ~350 byte su un tetto che oggi ho appena
//    abbassato. Le etichette sono quelle che i pulsanti usano già — e c'è un
//    vantaggio oltre ai byte: il comando si chiama nella tavolozza esattamente
//    come si chiama nella barra, quindi cercarlo funziona.
// 2. CARICAMENTO DIFFERITO. Questo file non sta nel pacchetto iniziale
//    dell'editor: arriva quando si preme Ctrl+K. Chi non lo usa non lo scarica.
//
// ── E UNA SCELTA DI TASTIERA ──
// Le frecce scorrono, Invio esegue, Esc chiude. Il campo di ricerca ha il fuoco
// all'apertura: chi preme Ctrl+K sta già scrivendo, e dovergli far cliccare il
// campo prima renderebbe la scorciatoia più lenta del mouse.
// ─────────────────────────────────────────────────────────────────────────────
import { useEffect, useMemo, useRef, useState } from "react";

import { useI18n } from "@/lib/i18n";

export interface Comando {
  id: string;
  etichetta: string;
  /** Riga secondaria: dice cosa succede, non dove si trova. */
  nota?: string;
  esegui: () => void;
}

interface Props {
  comandi: Comando[];
  onClose: () => void;
}

export const CommandPalette = ({ comandi, onClose }: Props) => {
  const { t } = useI18n();
  const [testo, setTesto] = useState("");
  const [scelto, setScelto] = useState(0);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    campo.current?.focus();
  }, []);

  const trovati = useMemo(() => {
    const q = testo.trim().toLowerCase();
    if (!q) return comandi;
    // Ricerca per sottostringa su etichetta e nota: chi scrive «png» deve
    // trovare «Immagine PNG» anche se la parola non è la prima.
    return comandi.filter((c) =>
      `${c.etichetta} ${c.nota ?? ""}`.toLowerCase().includes(q),
    );
  }, [comandi, testo]);

  // Se la lista si accorcia mentre si scrive, la riga scelta può finire fuori:
  // senza questo, Invio eseguirebbe un comando che non è più a schermo.
  const indice = Math.min(scelto, Math.max(trovati.length - 1, 0));

  const esegui = (c?: Comando) => {
    if (!c) return;
    onClose();
    // Dopo la chiusura: se il comando apre un pannello, deve trovarsi davanti
    // una tavolozza già sparita, non una che si chiude sopra di lui.
    setTimeout(() => c.esegui(), 0);
  };

  return (
    <div
      data-testid="command-palette"
      className="fixed inset-0 z-[100] flex items-start justify-center bg-[var(--sovrapposizione)] p-4 pt-[12vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={campo}
          data-testid="command-palette-input"
          value={testo}
          onChange={(e) => {
            setTesto(e.target.value);
            setScelto(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setScelto((n) => Math.min(n + 1, trovati.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setScelto((n) => Math.max(n - 1, 0));
            } else if (e.key === "Enter") {
              e.preventDefault();
              esegui(trovati[indice]);
            } else if (e.key === "Escape") {
              e.preventDefault();
              onClose();
            }
          }}
          placeholder={t("common.search")}
          className="w-full border-b border-border px-5 py-4 text-[16px] outline-none placeholder:text-muted-foreground"
        />
        <ul className="max-h-[52vh] overflow-y-auto py-1.5">
          {trovati.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                data-testid="command-palette-item"
                data-command={c.id}
                onMouseEnter={() => setScelto(i)}
                onClick={() => esegui(c)}
                className={`flex w-full flex-col items-start gap-0.5 px-5 py-2.5 text-left transition ${
                  i === indice ? "bg-primary/10" : "hover:bg-muted"
                }`}
              >
                <span className="text-[15px] font-medium text-foreground">{c.etichetta}</span>
                {c.nota && <span className="text-[13px] text-muted-foreground">{c.nota}</span>}
              </button>
            </li>
          ))}
          {trovati.length === 0 && (
            // Un elenco vuoto senza parole sembra un guasto. Si riusa
            // l'etichetta della ricerca: nessuna chiave nuova, e il senso c'è.
            <li className="px-5 py-6 text-center text-[14px] text-muted-foreground">
              {t("common.search")} — 0
            </li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default CommandPalette;
