"use client";

// ─────────────────────────────────────────────────────────────────────────────
// UNA BACHECA, CON IL TRASCINAMENTO VERO (30/7).
//
// ── LA LIBRERIA È IL MOTORE DI TRELLO ──
// `@atlaskit/pragmatic-drag-and-drop`, licenza **Apache 2.0** (letta nel file
// LICENSE, non nel badge): è quello che fa girare Trello, Jira e Confluence.
// Marco si era offerto di cercare un clone di Trello da copiare; questo è
// meglio di un clone, perché è l'originale ed è permesso usarlo.
//
// ── IL TRASCINAMENTO NON È L'UNICA VIA, E NON DEVE ESSERLO ──
// Ogni scheda ha anche un menu «sposta in…». Non è una ridondanza: col
// trascinamento da solo la bacheca è inagibile da tastiera e scomoda dal
// telefono. La vecchia Bacheca aveva un commento che diceva «il drag c'è» —
// e il drag non c'era. Qui c'è, e i pulsanti restano.
//
// ── SI SPOSTA SUBITO, SI SCRIVE DOPO ──
// La scheda si muove nell'istante in cui la lasci; la scrittura parte in
// parallelo. Se fallisce, la scheda **torna dov'era** e lo si dice: fingere che
// sia andata è il modo per far perdere lavoro a qualcuno senza che se ne accorga.
//
// ── LA COPERTINA ──
// Una scheda che rappresenta un progetto mostra il progetto. Sembra ovvio, e la
// Bacheca vecchia mostrava solo il titolo: su un prodotto di grafica era la
// cosa più assurda che ci fosse.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { GripVertical, Layers, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { draggable, dropTargetForElements, monitorForElements } from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import { combine } from "@atlaskit/pragmatic-drag-and-drop/combine";

import { inOrdine, posizionePerIndice } from "@/features/board/board-order";
import { ProjectPicker } from "./project-picker";
import { ShareBoard, type Membro } from "./share-board";

interface Colonna {
  id: string;
  nome: string;
  posizione: number;
}
interface Carta {
  id: string;
  columnId: string;
  projectId: string | null;
  titolo: string;
  posizione: number;
  copertina: string | null;
}
interface Bacheca {
  id: string;
  nome: string;
  /** «proprietario» | «editor» | «lettore» — deciso dal server, qui si applica. */
  ruolo?: string;
  membri?: Membro[];
  colonne: Colonna[];
  carte: Carta[];
}

/** Una scheda: si trascina, e mostra il disegno se ne rappresenta uno. */
const Scheda = ({
  carta,
  indice,
  colonne,
  onSposta,
  onElimina,
}: {
  carta: Carta;
  indice: number;
  colonne: Colonna[];
  onSposta: (cartaId: string, colonnaId: string, indice: number) => void;
  onElimina: (cartaId: string) => void;
}) => {
  const nodo = useRef<HTMLDivElement>(null);
  const [presa, setPresa] = useState(false);

  useEffect(() => {
    const el = nodo.current;
    if (!el) return;
    // Una scheda e' due cose insieme: qualcosa che si prende, e un POSTO dove
    // lasciarne un'altra. Senza la seconda, il trascinamento saprebbe solo
    // «metti in fondo alla colonna» — cioe' mezza funzione: si potrebbe
    // cambiare colonna ma non riordinare.
    return combine(
      draggable({
        element: el,
        getInitialData: () => ({ tipo: "carta", cartaId: carta.id, daColonna: carta.columnId }),
        onDragStart: () => setPresa(true),
        onDrop: () => setPresa(false),
      }),
      dropTargetForElements({
        element: el,
        getData: () => ({ tipo: "posto", colonnaId: carta.columnId, indice }),
        canDrop: ({ source }) => source.data.tipo === "carta",
      }),
    );
  }, [carta.id, carta.columnId, indice]);

  const altre = colonne.filter((c) => c.id !== carta.columnId);

  return (
    <div
      ref={nodo}
      data-testid={`carta-${carta.id}`}
      data-colonna={carta.columnId}
      className={`group rounded-xl border bg-white p-2.5 shadow-sm transition ${
        presa ? "opacity-40" : "hover:shadow-md"
      }`}
    >
      {carta.copertina && (
        <div className="relative mb-2 flex h-24 w-full items-center justify-center overflow-hidden rounded-lg bg-[#f5f6fa]">
          <Image
            unoptimized
            fill
            src={carta.copertina}
            alt=""
            className="object-contain p-1"
          />
        </div>
      )}
      <div className="flex items-start gap-1.5">
        <GripVertical className="mt-0.5 size-4 shrink-0 cursor-grab text-slate-300" aria-hidden />
        <p className="min-w-0 flex-1 text-[14.5px] font-medium leading-snug text-slate-800">
          {carta.projectId ? (
            <Link href={`/editor/${carta.projectId}`} className="hover:underline">
              {carta.titolo}
            </Link>
          ) : (
            carta.titolo
          )}
        </p>
        <button
          type="button"
          data-testid={`carta-togli-${carta.id}`}
          onClick={() => onElimina(carta.id)}
          aria-label="Togli dalla bacheca"
          className="shrink-0 rounded p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 focus:opacity-100 group-hover:opacity-100"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {/* La via da tastiera e da telefono. Resta anche col trascinamento. */}
      {altre.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {altre.map((c) => (
            <button
              key={c.id}
              type="button"
              data-testid={`carta-${carta.id}-verso-${c.id}`}
              onClick={() => onSposta(carta.id, c.id, 9999)}
              className="rounded-md bg-slate-100 px-2 py-1 text-[12px] font-medium text-slate-600 transition hover:bg-slate-200"
            >
              → {c.nome}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const BoardView = ({ boardId }: { boardId: string }) => {
  const [dati, setDati] = useState<Bacheca | null>(null);
  const [caricando, setCaricando] = useState(true);
  const [nuovaColonna, setNuovaColonna] = useState("");
  const [nuovaCarta, setNuovaCarta] = useState<Record<string, string>>({});

  const ricarica = useCallback(async () => {
    try {
      const r = await fetch(`/api/boards/${boardId}`);
      const b = r.ok ? await r.json() : null;
      setDati(b?.data ?? null);
    } catch {
      setDati(null);
    } finally {
      setCaricando(false);
    }
  }, [boardId]);

  useEffect(() => {
    void ricarica();
  }, [ricarica]);

  /** Sposta subito nello schermo, scrive dopo, e torna indietro se fallisce. */
  const sposta = useCallback(
    async (cartaId: string, colonnaId: string, indice: number) => {
      const prima = dati;
      if (!prima) return;
      const carta = prima.carte.find((c) => c.id === cartaId);
      if (!carta) return;

      const destinazione = prima.carte.filter(
        (c) => c.columnId === colonnaId && c.id !== cartaId,
      );
      const posizione = posizionePerIndice(destinazione, indice);

      setDati({
        ...prima,
        carte: prima.carte.map((c) =>
          c.id === cartaId ? { ...c, columnId: colonnaId, posizione } : c,
        ),
      });

      const r = await fetch(`/api/boards/${boardId}/carte/${cartaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ columnId: colonnaId, posizione }),
      }).catch(() => null);

      if (!r?.ok) {
        setDati(prima);
        toast.error("Non è stato possibile spostare la scheda. È tornata dov'era.");
      }
    },
    [boardId, dati],
  );

  /** La colonna trascinata prende il posto di quella su cui la lasci. */
  const spostaColonna = useCallback(
    async (daId: string, suId: string) => {
      const prima = dati;
      if (!prima) return;
      const ordinate = inOrdine(prima.colonne);
      const indiceBersaglio = ordinate.findIndex((c) => c.id === suId);
      if (indiceBersaglio < 0) return;
      const posizione = posizionePerIndice(
        ordinate.filter((c) => c.id !== daId),
        indiceBersaglio,
      );

      setDati({
        ...prima,
        colonne: prima.colonne.map((c) => (c.id === daId ? { ...c, posizione } : c)),
      });

      const r = await fetch(`/api/boards/${boardId}/colonne/${daId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ posizione }),
      }).catch(() => null);

      if (!r?.ok) {
        setDati(prima);
        toast.error("Non è stato possibile spostare la colonna. È tornata dov'era.");
      }
    },
    [boardId, dati],
  );

  // ── IL PONTE FRA LA LIBRERIA E LO STATO ──
  // `monitorForElements` ascolta TUTTI i rilasci della pagina in un punto solo:
  // meglio di un gestore per colonna, che moltiplicherebbe gli ascoltatori e
  // renderebbe difficile capire chi ha gestito cosa.
  useEffect(() => {
    return monitorForElements({
      onDrop: ({ source, location }) => {
        const bersaglio = location.current.dropTargets[0];
        if (!bersaglio) return;

        // Si trascina una COLONNA: la si lascia al posto di un'altra.
        if (source.data.tipo === "colonna") {
          const daId = source.data.colonnaSorgente as string | undefined;
          const suId = bersaglio.data.colonnaId as string | undefined;
          if (daId && suId && daId !== suId) void spostaColonna(daId, suId);
          return;
        }

        const cartaId = source.data.cartaId as string | undefined;
        const colonnaId = bersaglio.data.colonnaId as string | undefined;
        if (!cartaId || !colonnaId) return;
        // Lasciata SOPRA una scheda prende il suo posto; lasciata nel vuoto
        // della colonna va in fondo.
        const indice =
          bersaglio.data.tipo === "posto"
            ? (bersaglio.data.indice as number)
            : 9999;
        void sposta(cartaId, colonnaId, indice);
      },
    });
  }, [sposta, spostaColonna]);

  /** Rinomina dal titolo, in un colpo solo. */
  const rinominaColonna = useCallback(
    async (colonnaId: string, nome: string) => {
      const pulito = nome.trim();
      const prima = dati;
      if (!prima || !pulito) return;
      setDati({
        ...prima,
        colonne: prima.colonne.map((c) => (c.id === colonnaId ? { ...c, nome: pulito } : c)),
      });
      const r = await fetch(`/api/boards/${boardId}/colonne/${colonnaId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome: pulito }),
      }).catch(() => null);
      if (!r?.ok) {
        setDati(prima);
        toast.error("Il nome non è stato salvato.");
      }
    },
    [boardId, dati],
  );

  /** Aggiunge un progetto esistente: e' il modo naturale di riempire una bacheca. */
  const aggiungiProgetto = async (
    colonnaId: string,
    progetto: { id: string; name: string },
  ) => {
    const dentro = (dati?.carte ?? []).filter((c) => c.columnId === colonnaId);
    await fetch(`/api/boards/${boardId}/carte`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        columnId: colonnaId,
        projectId: progetto.id,
        titolo: progetto.name,
        posizione: posizionePerIndice(dentro, dentro.length),
      }),
    });
    await ricarica();
  };

  const aggiungiColonna = async () => {
    const nome = nuovaColonna.trim();
    if (!nome) return;
    setNuovaColonna("");
    await fetch(`/api/boards/${boardId}/colonne`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nome }),
    });
    await ricarica();
  };

  const aggiungiCarta = async (colonnaId: string) => {
    const titolo = (nuovaCarta[colonnaId] ?? "").trim();
    if (!titolo) return;
    setNuovaCarta((s) => ({ ...s, [colonnaId]: "" }));
    const dentro = (dati?.carte ?? []).filter((c) => c.columnId === colonnaId);
    await fetch(`/api/boards/${boardId}/carte`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        columnId: colonnaId,
        titolo,
        posizione: posizionePerIndice(dentro, dentro.length),
      }),
    });
    await ricarica();
  };

  const eliminaCarta = async (cartaId: string) => {
    setDati((s) => (s ? { ...s, carte: s.carte.filter((c) => c.id !== cartaId) } : s));
    await fetch(`/api/boards/${boardId}/carte/${cartaId}`, { method: "DELETE" });
  };

  const eliminaColonna = async (colonnaId: string, nome: string) => {
    const dentro = (dati?.carte ?? []).filter((c) => c.columnId === colonnaId).length;
    if (
      !window.confirm(
        `Eliminare la colonna «${nome}»?${dentro ? `\n\nLe ${dentro} schede dentro spariscono.` : ""}`,
      )
    ) {
      return;
    }
    await fetch(`/api/boards/${boardId}/colonne/${colonnaId}`, { method: "DELETE" });
    await ricarica();
  };

  if (caricando) {
    return (
      <p className="p-6 text-[15px] text-muted-foreground">
        <Loader2 className="mr-2 inline size-4 animate-spin" />
        Carico la bacheca…
      </p>
    );
  }

  if (!dati) {
    return (
      <div data-testid="board-non-trovata" className="rounded-2xl border bg-white p-8">
        <p className="text-[16px] font-semibold text-slate-900">Questa bacheca non c&apos;è.</p>
        <p className="mt-1 text-[15px] text-slate-600">
          Potrebbe essere stata eliminata, oppure l&apos;indirizzo è incompleto.
        </p>
        <Link href="/board" className="mt-4 inline-block text-[15px] font-semibold text-primary">
          Torna alle bacheche
        </Link>
      </div>
    );
  }

  return (
    <div data-testid="board-view" data-board={dati.id} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold tracking-tight text-slate-900">{dati.nome}</h1>
        <div className="flex items-center gap-3">
          <ShareBoard
            boardId={dati.id}
            membri={dati.membri ?? []}
            sonoProprietario={dati.ruolo === "proprietario"}
            onCambiato={() => void ricarica()}
          />
          <Link href="/board" className="text-[14.5px] font-semibold text-primary">
            Tutte le bacheche
          </Link>
        </div>
      </div>

      <div className="flex items-start gap-4 overflow-x-auto pb-4">
        {inOrdine(dati.colonne).map((colonna) => (
          <ColonnaVista
            key={colonna.id}
            colonna={colonna}
            colonne={dati.colonne}
            carte={inOrdine(dati.carte.filter((c) => c.columnId === colonna.id))}
            progettiDentro={dati.carte.map((c) => c.projectId).filter(Boolean) as string[]}
            testoNuova={nuovaCarta[colonna.id] ?? ""}
            onTesto={(v) => setNuovaCarta((s) => ({ ...s, [colonna.id]: v }))}
            onAggiungi={() => void aggiungiCarta(colonna.id)}
            onElimina={() => void eliminaColonna(colonna.id, colonna.nome)}
            onRinomina={(nome) => void rinominaColonna(colonna.id, nome)}
            onProgetto={(pr) => void aggiungiProgetto(colonna.id, pr)}
            onSpostaCarta={(id, col, i) => void sposta(id, col, i)}
            onEliminaCarta={(id) => void eliminaCarta(id)}
          />
        ))}

        <div className="w-[272px] shrink-0 rounded-2xl border border-dashed bg-white/60 p-3">
          <input
            data-testid="colonna-nuova-nome"
            value={nuovaColonna}
            onChange={(e) => setNuovaColonna(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void aggiungiColonna();
            }}
            placeholder="Nome della colonna"
            maxLength={40}
            className="h-10 w-full rounded-lg border px-3 text-[14.5px] outline-none focus:border-primary"
          />
          <button
            type="button"
            data-testid="colonna-aggiungi"
            onClick={() => void aggiungiColonna()}
            disabled={!nuovaColonna.trim()}
            className="mt-2 flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-slate-100 text-[14.5px] font-semibold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
          >
            <Plus className="size-4" /> Aggiungi colonna
          </button>
        </div>
      </div>
    </div>
  );
};

/** Una colonna: riceve i rilasci e dice quante schede ha. */
const ColonnaVista = ({
  colonna,
  colonne,
  carte,
  progettiDentro,
  testoNuova,
  onTesto,
  onAggiungi,
  onElimina,
  onRinomina,
  onProgetto,
  onSpostaCarta,
  onEliminaCarta,
}: {
  colonna: Colonna;
  colonne: Colonna[];
  carte: Carta[];
  progettiDentro: string[];
  testoNuova: string;
  onTesto: (v: string) => void;
  onAggiungi: () => void;
  onElimina: () => void;
  onRinomina: (nome: string) => void;
  onProgetto: (progetto: { id: string; name: string }) => void;
  onSpostaCarta: (id: string, col: string, i: number) => void;
  onEliminaCarta: (id: string) => void;
}) => {
  const nodo = useRef<HTMLDivElement>(null);
  const maniglia = useRef<HTMLButtonElement>(null);
  const [sopra, setSopra] = useState(false);
  const [rinominando, setRinominando] = useState(false);
  const [bozzaNome, setBozzaNome] = useState(colonna.nome);
  const [picker, setPicker] = useState(false);

  useEffect(() => {
    const el = nodo.current;
    if (!el) return;
    return dropTargetForElements({
      element: el,
      getData: () => ({ tipo: "colonna", colonnaId: colonna.id }),
      onDragEnter: () => setSopra(true),
      onDragLeave: () => setSopra(false),
      onDrop: () => setSopra(false),
    });
  }, [colonna.id]);

  // ── LA COLONNA SI PRENDE DALLA MANIGLIA, NON DA TUTTA LA TESTATA ──
  // Se fosse trascinabile l'intestazione intera, ogni clic per rinominarla
  // rischierebbe di diventare un trascinamento accidentale: due gesti diversi
  // sullo stesso pixel. La maniglia separa l'intenzione.
  useEffect(() => {
    const el = maniglia.current;
    if (!el) return;
    return draggable({
      element: el,
      getInitialData: () => ({ tipo: "colonna", colonnaSorgente: colonna.id }),
    });
  }, [colonna.id]);

  const salvaNome = () => {
    setRinominando(false);
    if (bozzaNome.trim() && bozzaNome.trim() !== colonna.nome) onRinomina(bozzaNome);
    else setBozzaNome(colonna.nome);
  };

  return (
    <div
      ref={nodo}
      data-testid={`colonna-${colonna.id}`}
      data-sopra={sopra ? "1" : "0"}
      className={`flex w-[272px] shrink-0 flex-col rounded-2xl border p-3 transition ${
        sopra ? "border-primary bg-violet-50" : "bg-slate-50"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <button
          ref={maniglia}
          type="button"
          data-testid={`colonna-maniglia-${colonna.id}`}
          aria-label={`Sposta la colonna «${colonna.nome}»`}
          className="shrink-0 cursor-grab rounded p-0.5 text-slate-300 transition hover:text-slate-500"
        >
          <GripVertical className="size-4" />
        </button>

        {rinominando ? (
          <input
            autoFocus
            data-testid={`colonna-nome-${colonna.id}`}
            value={bozzaNome}
            maxLength={40}
            onChange={(e) => setBozzaNome(e.target.value)}
            onBlur={salvaNome}
            onKeyDown={(e) => {
              if (e.key === "Enter") salvaNome();
              // Con Escape si annulla: rinominare per sbaglio una colonna piena
              // di schede e non poter tornare indietro sarebbe irritante.
              if (e.key === "Escape") {
                setBozzaNome(colonna.nome);
                setRinominando(false);
              }
            }}
            className="min-w-0 flex-1 rounded border px-2 py-0.5 text-[15px] font-bold outline-none focus:border-primary"
          />
        ) : (
          <button
            type="button"
            data-testid={`colonna-rinomina-${colonna.id}`}
            onClick={() => {
              setBozzaNome(colonna.nome);
              setRinominando(true);
            }}
            title="Rinomina la colonna"
            className="group/nome flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-0.5 text-left transition hover:bg-white"
          >
            <span className="truncate text-[15px] font-bold text-slate-900">
              {colonna.nome}
            </span>
            <Pencil className="size-3 shrink-0 text-slate-300 opacity-0 transition group-hover/nome:opacity-100" />
          </button>
        )}

        <div className="flex shrink-0 items-center gap-1">
          <span
            data-testid={`colonna-${colonna.id}-conta`}
            className="rounded-full bg-white px-2 text-[13px] font-semibold tabular-nums text-slate-500"
          >
            {carte.length}
          </span>
          <button
            type="button"
            data-testid={`colonna-elimina-${colonna.id}`}
            onClick={onElimina}
            aria-label={`Elimina la colonna «${colonna.nome}»`}
            className="rounded p-1 text-slate-300 transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="flex min-h-[60px] flex-col gap-2">
        {carte.map((carta, i) => (
          <Scheda
            key={carta.id}
            carta={carta}
            indice={i}
            colonne={colonne}
            onSposta={onSpostaCarta}
            onElimina={onEliminaCarta}
          />
        ))}
      </div>

      <button
        type="button"
        data-testid={`carta-da-progetto-${colonna.id}`}
        onClick={() => setPicker((v) => !v)}
        className="mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-white/70 text-[13.5px] font-semibold text-slate-600 transition hover:bg-white"
      >
        <Layers className="size-3.5" /> Aggiungi un progetto
      </button>

      {picker && (
        <ProjectPicker
          giaDentro={progettiDentro}
          onChiudi={() => setPicker(false)}
          onScegli={(pr) => {
            setPicker(false);
            onProgetto(pr);
          }}
        />
      )}

      <input
        data-testid={`carta-nuova-${colonna.id}`}
        value={testoNuova}
        onChange={(e) => onTesto(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") onAggiungi();
        }}
        placeholder="+ Aggiungi una scheda"
        maxLength={140}
        className="mt-2 h-9 w-full rounded-lg border border-transparent bg-white/70 px-2.5 text-[14px] outline-none transition focus:border-primary focus:bg-white"
      />
    </div>
  );
};
