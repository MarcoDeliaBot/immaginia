"use client";

// Ricerca client dei modelli nell'indice /modelli. Riceve la lista completa
// (solo metadati leggeri: id, nome, thumb, href) e filtra per testo.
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
};

export const TemplateSearch = ({ items }: { items: SearchItem[] }) => {
  const [q, setQ] = useState("");
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter(
      (t) =>
        t.name.toLowerCase().includes(s) || t.category.toLowerCase().includes(s),
    );
  }, [q, items]);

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
