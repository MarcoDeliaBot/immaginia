"use client";

// ─────────────────────────────────────────────────────────────────────────────
// «AGGIUNGI UN PROGETTO» (30/7) — il modo naturale di riempire una bacheca.
//
// ── PERCHÉ SERVIVA ──
// Fino a ieri una scheda si creava scrivendo un titolo a mano. Su un prodotto
// di grafica è il modo sbagliato: quello che segui non è un appunto, è un
// **progetto che esiste già** — e finché non lo si può scegliere da un elenco,
// le copertine sulle schede non hanno niente da mostrare.
//
// ── COSA FA E COSA NON FA ──
// Mostra i tuoi progetti, si cerca per nome, e **dice quali sono già dentro**
// invece di lasciarti aggiungere due volte la stessa cosa e scoprirlo dopo. Un
// duplicato in una bacheca non dà errore: dà due schede identiche, cioè
// qualcosa che sembra un difetto anche quando l'hai fatto tu.
//
// L'elenco arriva dalla lista leggera della Dashboard (`/api/projects`), che dal
// 22/7 **non porta il disegno né i byte della miniatura**: qui servono nomi e
// misure, e chiedere di più vorrebbe dire pagare megabyte per una tendina.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { Loader2, Search, X } from "lucide-react";

interface ProgettoSceglibile {
  id: string;
  name: string;
  width: number;
  height: number;
}

export const ProjectPicker = ({
  giaDentro,
  onScegli,
  onChiudi,
}: {
  /** Gli id già presenti nella bacheca: si mostrano, spenti. */
  giaDentro: string[];
  onScegli: (progetto: ProgettoSceglibile) => void;
  onChiudi: () => void;
}) => {
  const [progetti, setProgetti] = useState<ProgettoSceglibile[]>([]);
  const [caricando, setCaricando] = useState(true);
  const [cerca, setCerca] = useState("");

  const carica = useCallback(async () => {
    try {
      const r = await fetch("/api/projects?page=1&limit=60");
      const b = r.ok ? await r.json() : null;
      const lista = Array.isArray(b?.data) ? b.data : [];
      setProgetti(
        lista
          .filter((p: { deletedAt?: unknown }) => !p.deletedAt)
          .map((p: ProgettoSceglibile) => ({
            id: String(p.id),
            name: String(p.name ?? ""),
            width: Number(p.width ?? 0),
            height: Number(p.height ?? 0),
          })),
      );
    } catch {
      setProgetti([]);
    } finally {
      setCaricando(false);
    }
  }, []);

  useEffect(() => {
    void carica();
  }, [carica]);

  // La chiusura con Escape non è un vezzo: questa tendina copre la colonna, e
  // senza tastiera l'unico modo di uscirne sarebbe cercare la crocetta.
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") onChiudi();
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onChiudi]);

  const q = cerca.trim().toLowerCase();
  const visibili = q
    ? progetti.filter((p) => p.name.toLowerCase().includes(q))
    : progetti;

  return (
    <div
      data-testid="picker-progetti"
      className="mt-2 rounded-xl border bg-card p-2 shadow-lg"
    >
      <div className="mb-2 flex items-center gap-2">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          autoFocus
          data-testid="picker-cerca"
          value={cerca}
          onChange={(e) => setCerca(e.target.value)}
          placeholder="Cerca fra i tuoi progetti"
          className="min-w-0 flex-1 text-[14px] outline-none"
        />
        <button
          type="button"
          data-testid="picker-chiudi"
          onClick={onChiudi}
          aria-label="Chiudi"
          className="shrink-0 rounded p-1 text-muted-foreground transition hover:bg-muted"
        >
          <X className="size-3.5" />
        </button>
      </div>

      <div className="max-h-64 overflow-y-auto">
        {caricando ? (
          <p className="p-3 text-min text-muted-foreground">
            <Loader2 className="mr-1.5 inline size-3.5 animate-spin" />
            Carico i progetti…
          </p>
        ) : visibili.length === 0 ? (
          <p data-testid="picker-vuoto" className="p-3 text-min text-muted-foreground">
            {progetti.length === 0
              ? "Non hai ancora progetti da aggiungere."
              : "Nessun progetto con questo nome."}
          </p>
        ) : (
          visibili.map((p) => {
            const dentro = giaDentro.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                data-testid={`picker-progetto-${p.id}`}
                disabled={dentro}
                onClick={() => onScegli(p)}
                className="flex w-full items-baseline justify-between gap-3 rounded-lg px-2.5 py-2 text-left transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:bg-transparent"
              >
                <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-foreground">
                  {p.name}
                </span>
                <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground">
                  {dentro ? "già nella bacheca" : `${p.width}×${p.height}`}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
