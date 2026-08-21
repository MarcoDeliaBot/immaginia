"use client";

// ─────────────────────────────────────────────────────────────────────────────
// L'ELENCO DELLE BACHECHE (30/7 — decisione di Marco: «bacheche che crei tu,
// come Trello»).
//
// ── PERCHÉ QUESTA PAGINA ESISTE ──
// La vecchia Bacheca metteva **tutti** i progetti — fino a duecento — in quattro
// colonne fisse. Con 44 bozze, «Bozza» diventava un muro e le altre tre restavano
// vuote: è la schermata che Marco ha giudicato «estremamente deludente», e aveva
// ragione. Il difetto non era l'aspetto, era il modello.
//
// Una bacheca Trello funziona perché è **un perimetro che scegli tu**: contiene
// solo le schede che ci metti. Da qui in poi è così anche qui.
//
// ── IL FLUSSO DI REVISIONE NON SI PERDE ──
// La vecchia vista era l'**unico** posto dove si cambia lo stato di un progetto
// (bozza → lavorazione → revisione → approvato), coi permessi e le mail a chi
// deve muoversi. Cancellarla avrebbe buttato via una funzione intera per fare
// spazio a un'altra. Resta, come prima voce dell'elenco: una bacheca che non si
// crea e non si cancella, perché non è tua — è del lavoro.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Plus, Trash2, Workflow } from "lucide-react";
import { toast } from "sonner";

interface BachecaSintesi {
  id: string;
  nome: string;
  carte: number;
}

export const BoardsList = () => {
  const [elenco, setElenco] = useState<BachecaSintesi[]>([]);
  // Falso finche' il server non dice il contrario: nel dubbio si nasconde.
  // Mostrarlo per un istante e poi farlo sparire sarebbe peggio che non
  // mostrarlo affatto.
  const [collabora, setCollabora] = useState(false);
  const [caricando, setCaricando] = useState(true);
  const [creando, setCreando] = useState(false);
  const [nome, setNome] = useState("");

  const ricarica = useCallback(async () => {
    try {
      const r = await fetch("/api/boards");
      const b = r.ok ? await r.json() : null;
      setElenco(Array.isArray(b?.data) ? b.data : []);
      setCollabora(Boolean(b?.collabora));
    } catch {
      setElenco([]);
    } finally {
      setCaricando(false);
    }
  }, []);

  useEffect(() => {
    void ricarica();
  }, [ricarica]);

  const crea = async () => {
    const pulito = nome.trim();
    if (!pulito || creando) return;
    setCreando(true);
    try {
      const r = await fetch("/api/boards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: pulito }),
      });
      if (!r.ok) {
        const b = await r.json().catch(() => null);
        toast.error(
          b?.error === "bacheche-non-disponibili"
            ? "Le bacheche non sono ancora attive: serve la migrazione dal pannello."
            : "Non è stato possibile creare la bacheca.",
        );
        return;
      }
      setNome("");
      toast.success("Bacheca creata.");
      await ricarica();
    } finally {
      setCreando(false);
    }
  };

  const elimina = async (b: BachecaSintesi) => {
    if (
      !window.confirm(
        `Eliminare «${b.nome}»?\n\nLe ${b.carte} schede dentro spariscono. I progetti restano dove sono: una scheda è un segnaposto, non il progetto.`,
      )
    ) {
      return;
    }
    await fetch(`/api/boards/${b.id}`, { method: "DELETE" });
    toast.success("Bacheca eliminata.");
    await ricarica();
  };

  return (
    <div className="space-y-6" data-testid="boards-list">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-foreground">Bacheche</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Una bacheca è uno spazio che decidi tu: ci metti dentro solo i progetti che
          stai seguendo, con le colonne che servono a te.
        </p>
      </div>


      <div className="flex flex-wrap items-center gap-2">
        <input
          data-testid="board-nuovo-nome"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void crea();
          }}
          placeholder="Nome della bacheca nuova"
          maxLength={60}
          className="h-11 min-w-0 flex-1 rounded-xl border px-4 text-[15px] outline-none focus:border-primary sm:max-w-sm"
        />
        <button
          type="button"
          data-testid="board-crea"
          onClick={() => void crea()}
          disabled={!nome.trim() || creando}
          className="flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
        >
          {creando ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Crea bacheca
        </button>
      </div>

      {caricando ? (
        <p className="rounded-xl border bg-card p-6 text-[15px] text-muted-foreground">
          <Loader2 className="mr-2 inline size-4 animate-spin" />
          Carico le bacheche…
        </p>
      ) : elenco.length === 0 ? (
        <p
          data-testid="boards-vuoto"
          className="rounded-2xl border border-dashed bg-card p-8 text-center text-[15px] text-muted-foreground"
        >
          Non hai ancora bacheche tue. Creane una qui sopra: per esempio
          «Campagna di settembre», o «Volantini del negozio».
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {elenco.map((b) => (
            <div
              key={b.id}
              data-testid={`board-riga-${b.id}`}
              className="group flex items-center justify-between gap-3 rounded-2xl border bg-card p-5 transition hover:shadow-sm"
            >
              <Link href={`/board/${b.id}`} className="min-w-0 flex-1">
                <span className="block truncate text-base font-bold text-foreground">
                  {b.nome}
                </span>
                <span className="mt-0.5 block text-[14px] text-muted-foreground">
                  {b.carte === 0
                    ? "ancora vuota"
                    : b.carte === 1
                      ? "1 scheda"
                      : `${b.carte} schede`}
                </span>
              </Link>
              <button
                type="button"
                data-testid={`board-elimina-${b.id}`}
                onClick={() => void elimina(b)}
                aria-label={`Elimina «${b.nome}»`}
                className="shrink-0 rounded-lg p-2 text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-600"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      {/* ── SI MOSTRA SOLO A CHI LAVORA CON QUALCUNO (31/7) ──
          Il 30/7 era in cima e Marco ci e' finito dentro convinto che fosse la
          Bacheca; spostarlo in fondo non e' bastato, perche' il problema non
          era la posizione — era che a chi lavora da solo quel riquadro non
          serve e basta. La funzione NON si tocca: resta intera al suo
          indirizzo, e ricompare da sola il giorno in cui inviti qualcuno.
          Nascondere non e' cancellare. */}
      {collabora && (
      <>
      {/* ── LA BACHECA CHE NON SI CREA (spostata in FONDO il 30/7) ──
          Stava in cima, in un riquadro viola grande. Marco ha cliccato la cosa
          più evidente ed è finito nel vecchio flusso a quattro colonne — quello
          che aveva già chiamato deludente — convinto che fosse «la bacheca».
          Un riquadro più vistoso di quello che stai cercando È una porta
          sbagliata, anche se dietro c'è una funzione che serve. Adesso sta
          sotto le tue, e ha l'aspetto di quello che è: uno strumento a parte. */}
      <Link
        href="/board/revisione"
        data-testid="board-revisione"
        className="flex items-center gap-4 rounded-2xl border border-violet-200 bg-primary/10 p-5 transition hover:bg-primary/15"
      >
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-violet-600 text-primary-foreground">
          <Workflow className="size-5" />
        </span>
        <span className="min-w-0">
          <span className="block text-base font-bold text-foreground">
            Flusso di revisione
          </span>
          <span className="block text-nota text-muted-foreground">
            Bozza, lavorazione, revisione, approvato — con i permessi e gli avvisi
            a chi deve muoversi. Questa non si crea e non si cancella.
          </span>
        </span>
      </Link>
      </>
      )}
    </div>
  );
};
