"use client";

// ─────────────────────────────────────────────────────────────────────────────
// BLOCCHI DI CONTENUTO E «I MIEI BLOCCHI» — la sezione (27/7, voci C2 e C3).
//
// ── DOVE STA, E PERCHÉ NON DOVE STAVA (voce 176, 26/8) ──
// Sta nel pannello **Testi**. Ci è arrivata per decisione di Marco, e il motivo
// si vede aprendo i quattro blocchi: intestazione, invito all'azione, citazione
// e piede sono testo già impaginato, non forme. In Elementi (dove la 144-A gli
// aveva dato una card fra Forme e Tabelle) chi cercava «una scritta pronta»
// non li trovava mai. Una voce nuova nella barra per quattro blocchi sarebbe
// comunque rumore: il posto giusto è dentro un pannello che c'è già.
// ⛔ Un posto SOLO. Se ricompare anche in Elementi, metà delle persone guarda
// nella stanza vuota — è esattamente il difetto che la 144-A aveva creato.
//
// ── PERCHÉ IL LIMITE È SCRITTO NEL PANNELLO ──
// «I miei blocchi» vivono nel browser, non nel database: cambiando computer non
// ci sono. È un compromesso vero — evita una tabella da migrare e altro
// traffico su una quota già esaurita — e va **detto dove si usa**, non
// nascosto in una nota di rilascio che nessuno legge.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";
import { Blocks, BookmarkPlus, Trash2 } from "lucide-react";

import { Editor } from "@/features/editor/types";
import { bloccaInDemo, inDemo } from "@/features/editor/utils/demo-blocco";
import {
  addMyBlock,
  CONTENT_BLOCKS,
  MY_BLOCKS_KEY,
  parseMyBlocks,
  removeMyBlock,
  type SavedBlock,
} from "@/features/editor/utils/content-blocks";
import { useI18n } from "@/lib/i18n";

export const BlocksSection = ({ editor }: { editor: Editor | undefined }) => {
  const { t } = useI18n();
  const [miei, setMiei] = useState<SavedBlock[]>([]);
  const [nome, setNome] = useState("");
  const [nota, setNota] = useState<string | null>(null);

  // Si legge dopo il mount: `localStorage` non esiste sul server, e leggerlo
  // durante il render farebbe divergere quello che il server ha disegnato da
  // quello che il browser disegna subito dopo.
  useEffect(() => {
    // ── ⚠️ IN DEMO NON SI LEGGE NEMMENO (voce 105) ──────────────────────
    // Trovato dall'inventario dei sink, non a mente: proteggere la
    // scrittura lasciava intatta la LETTURA, e i blocchi salvati da una
    // sessione vera comparivano dentro la prova anonima — pronti da
    // trascinare sul foglio. È lo stesso verso del difetto degli appunti:
    // non «esce», «entra», e arriva comunque a mostrare in demo un
    // contenuto conservato che la demo dichiara di non avere.
    // ⛔ Si esce prima della lettura: leggere e poi non mostrare lascerebbe
    // comunque quel contenuto nella memoria di questa pagina.
    if (inDemo()) return;
    try {
      setMiei(parseMyBlocks(localStorage.getItem(MY_BLOCKS_KEY)));
    } catch {
      setMiei([]);
    }
  }, []);

  const scrivi = (elenco: SavedBlock[]) => {
    // ── ⚠️ LA GUARDIA STA QUI, SULL'UNICA SCRITTURA (voce 105) ───────────
    // Prima stava su «Salva», e proteggeva un pulsante invece di un
    // effetto: il cestino di un blocco passa dallo stesso `scrivi` con
    // `removeMyBlock`, quindi in demo si poteva **cancellare** un blocco
    // salvato da una sessione vera. Cioè il divieto di scrivere lasciava
    // passare la distruzione — il caso peggiore, perché non si ripara.
    // Qui ogni mutazione dell'elenco passa da un punto solo: salvare,
    // cancellare, e qualunque cosa venga aggiunta domani.
    // ⛔ Si esce prima anche di `setMiei`: lo schermo non deve mostrare un
    // elenco diverso da quello che è rimasto su disco.
    if (bloccaInDemo("salva")) return;
    setMiei(elenco);
    try {
      localStorage.setItem(MY_BLOCKS_KEY, JSON.stringify(elenco));
    } catch {
      // Spazio esaurito o modalità privata: l'elenco resta valido per questa
      // sessione invece di far fallire il salvataggio con un errore che
      // l'utente non può risolvere.
    }
  };

  // ⚠️ Nessuna guardia qui: la porta la sorveglia `scrivi`, che è l'unico
  // punto in cui questo elenco tocca `localStorage`. Metterne una anche qui
  // vorrebbe dire tenerne due allineate a mano — ed è esattamente così che
  // il cestino era rimasto scoperto.
  const salva = () => {
    const json = editor?.getSelectionJson() ?? "";
    if (!json) {
      setNota(t("blocks.save.empty"));
      return;
    }
    scrivi(
      addMyBlock(miei, {
        id: `blk_${Date.now().toString(36)}`,
        name: nome.trim() || t("blocks.mine"),
        json,
        savedAt: Date.now(),
      }),
    );
    setNome("");
    setNota(null);
  };

  return (
    <section className="space-y-3 border-t px-4 py-4" data-testid="blocks-section">
      <h3 className="flex items-center gap-2 text-nota font-semibold text-foreground">
        <Blocks className="size-4 text-marchio-testo" aria-hidden="true" />
        {t("blocks.title")}
      </h3>
      <p className="text-[13px] leading-5 text-muted-foreground">{t("blocks.hint")}</p>

      <div className="grid grid-cols-2 gap-2">
        {CONTENT_BLOCKS.map((b) => (
          <button
            key={b.id}
            type="button"
            data-testid={`block-${b.id}`}
            onClick={() => editor?.addContentBlock(b.id)}
            className="rounded-lg border border-border p-2.5 text-left transition hover:border-primary/60 hover:bg-primary/5"
          >
            <span className="block text-[14px] font-medium text-foreground">{b.label}</span>
            <span className="mt-0.5 block text-min leading-4 text-muted-foreground">
              {b.hint}
            </span>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-border p-3">
        <p className="text-[14px] font-semibold text-foreground">{t("blocks.mine")}</p>
        <p className="mt-0.5 text-min leading-4 text-muted-foreground">
          {t("blocks.mine.hint")}
        </p>

        <div className="mt-2 flex gap-2">
          <input
            type="text"
            value={nome}
            placeholder={t("blocks.save.name")}
            data-testid="block-save-name"
            onChange={(e) => setNome(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-border px-2.5 py-1.5 text-min"
          />
          <button
            type="button"
            data-testid="block-save"
            onClick={salva}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-primary/50 px-2.5 py-1.5 text-min text-marchio-testo transition hover:bg-primary/5"
          >
            <BookmarkPlus className="size-4" aria-hidden="true" />
            {t("blocks.save")}
          </button>
        </div>

        {miei.length ? (
          <ul className="mt-2 space-y-1" data-testid="my-blocks">
            {miei.map((b) => (
              <li key={b.id} className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid={`my-block-${b.id}`}
                  onClick={() => editor?.addSavedBlock(b.json)}
                  className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left text-min text-foreground transition hover:bg-muted"
                >
                  {b.name}
                </button>
                <button
                  type="button"
                  aria-label={t("blocks.mine.remove")}
                  title={t("blocks.mine.remove")}
                  onClick={() => scrivi(removeMyBlock(miei, b.id))}
                  className="shrink-0 rounded-lg p-1.5 text-muted-foreground transition hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[13px] text-muted-foreground" data-testid="my-blocks-empty">
            {t("blocks.mine.none")}
          </p>
        )}

        {nota && (
          <p
            data-testid="blocks-notice"
            className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[13px] leading-5 text-amber-900"
          >
            {nota}
          </p>
        )}
      </div>
    </section>
  );
};
