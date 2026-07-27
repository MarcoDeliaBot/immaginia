"use client";

// ─────────────────────────────────────────────────────────────────────────────
// BLOCCHI DI CONTENUTO E «I MIEI BLOCCHI» — la sezione (27/7, voci C2 e C3).
//
// Sta nel pannello Elementi, accanto a forme e statistiche: è lì che si va a
// cercare «una cosa da mettere nel foglio». Una voce nuova nella barra per
// quattro blocchi sarebbe rumore.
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
    try {
      setMiei(parseMyBlocks(localStorage.getItem(MY_BLOCKS_KEY)));
    } catch {
      setMiei([]);
    }
  }, []);

  const scrivi = (elenco: SavedBlock[]) => {
    setMiei(elenco);
    try {
      localStorage.setItem(MY_BLOCKS_KEY, JSON.stringify(elenco));
    } catch {
      // Spazio esaurito o modalità privata: l'elenco resta valido per questa
      // sessione invece di far fallire il salvataggio con un errore che
      // l'utente non può risolvere.
    }
  };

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
      <h3 className="flex items-center gap-2 text-[14.5px] font-semibold text-slate-800">
        <Blocks className="size-4 text-primary" aria-hidden="true" />
        {t("blocks.title")}
      </h3>
      <p className="text-[13px] leading-5 text-slate-500">{t("blocks.hint")}</p>

      <div className="grid grid-cols-2 gap-2">
        {CONTENT_BLOCKS.map((b) => (
          <button
            key={b.id}
            type="button"
            data-testid={`block-${b.id}`}
            onClick={() => editor?.addContentBlock(b.id)}
            className="rounded-lg border border-slate-200 p-2.5 text-left transition hover:border-primary/60 hover:bg-primary/5"
          >
            <span className="block text-[14px] font-medium text-slate-800">{b.label}</span>
            <span className="mt-0.5 block text-[12.5px] leading-4 text-slate-500">
              {b.hint}
            </span>
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 p-3">
        <p className="text-[14px] font-semibold text-slate-800">{t("blocks.mine")}</p>
        <p className="mt-0.5 text-[12.5px] leading-4 text-slate-500">
          {t("blocks.mine.hint")}
        </p>

        <div className="mt-2 flex gap-2">
          <input
            type="text"
            value={nome}
            placeholder={t("blocks.save.name")}
            data-testid="block-save-name"
            onChange={(e) => setNome(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[13.5px]"
          />
          <button
            type="button"
            data-testid="block-save"
            onClick={salva}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-primary/50 px-2.5 py-1.5 text-[13.5px] text-primary transition hover:bg-primary/5"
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
                  className="min-w-0 flex-1 truncate rounded-lg px-2 py-1.5 text-left text-[13.5px] text-slate-700 transition hover:bg-slate-50"
                >
                  {b.name}
                </button>
                <button
                  type="button"
                  aria-label={t("blocks.mine.remove")}
                  title={t("blocks.mine.remove")}
                  onClick={() => scrivi(removeMyBlock(miei, b.id))}
                  className="shrink-0 rounded-lg p-1.5 text-slate-400 transition hover:text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[13px] text-slate-500" data-testid="my-blocks-empty">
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
