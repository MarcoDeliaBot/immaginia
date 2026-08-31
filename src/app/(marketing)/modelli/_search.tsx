"use client";

// Ricerca client dei modelli nell'indice /modelli. Riceve la lista completa
// (solo metadati leggeri: id, nome, thumb, href) e filtra per testo.
//
// ── VOCE 261: IL FILTRO PER CATEGORIA DI MERCATO ──
// Sotto la ricerca, una fila di chip: «Tutte» + le categorie di mercato che
// hanno almeno un template (conteggio e nomi arrivano dalla pagina). Il
// filtro è CLIENTE e convive con la ricerca: si cerca «menu» dentro
// «Ristorazione». Un chip senza card non si mostra mai, e ri-cliccare il
// chip attivo torna a «Tutte».
import Link from "next/link";
import { useMemo, useState } from "react";

export type SearchItem = {
  id: string;
  name: string;
  thumb: string;
  href: string;
  category: string;
  dim: string;
  isPro: boolean;
  /** categoria di mercato (voce 261): presente solo sui template della griglia */
  mercato?: string;
  mercatoNome?: string;
};

export type ChipMercato = { id: string; nome: string; conteggio: number };

const chipClasse = (attivo: boolean) =>
  attivo
    ? "inline-flex items-center rounded-full bg-foreground px-3.5 py-1.5 text-[13px] font-semibold text-background transition"
    : "inline-flex items-center rounded-full border px-3.5 py-1.5 text-[13px] font-medium text-muted-foreground transition hover:border-foreground/40 hover:text-foreground";

export const TemplateSearch = ({
  items,
  chips = [],
}: {
  items: SearchItem[];
  chips?: ChipMercato[];
}) => {
  const [q, setQ] = useState("");
  const [mercato, setMercato] = useState<string | null>(null);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((t) => {
      if (mercato && t.mercato !== mercato) return false;
      if (!s) return true;
      return (
        t.name.toLowerCase().includes(s) || t.category.toLowerCase().includes(s)
      );
    });
  }, [q, mercato, items]);

  return (
    <div>
      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Cerca un modello: volantino, menu, post…"
        aria-label="Cerca un modello"
        data-testid="modelli-search"
        className="mod-search"
      />
      {chips.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-3" data-testid="mercati-chips">
          <button
            type="button"
            data-testid="mercati-chip"
            data-mercato=""
            aria-pressed={mercato === null}
            onClick={() => setMercato(null)}
            className={chipClasse(mercato === null)}
          >
            Tutte
          </button>
          {chips.map((c) => (
            <button
              key={c.id}
              type="button"
              data-testid="mercati-chip"
              data-mercato={c.id}
              aria-pressed={mercato === c.id}
              onClick={() => setMercato(mercato === c.id ? null : c.id)}
              className={chipClasse(mercato === c.id)}
            >
              {c.nome} · {c.conteggio}
            </button>
          ))}
        </div>
      )}
      <div style={{ height: 24 }} />
      {filtered.length === 0 ? (
        <p className="mod-empty">
          Nessun modello per «{q}». Prova con un’altra parola.
        </p>
      ) : (
        <div className="tpl-grid" data-testid="modelli-grid">
          {filtered.map((t) => (
            <Link key={t.id} href={t.href} className="tpl" data-testid="modelli-card">
              {t.isPro && <span className="pro-tag">PRO</span>}
              <div className="thumb real">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.thumb} alt={t.name} loading="lazy" />
              </div>
              <div className="cap">
                <span>{t.name}</span>
                <small>
                  {t.category} · {t.dim}
                </small>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};
