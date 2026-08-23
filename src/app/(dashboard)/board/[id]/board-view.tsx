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

import {
  COLORE_SCADENZA,
  SFONDI,
  etichettaPerId,
  iniziali,
  leggiEtichette,
  sfondoPerId,
  statoScadenza,
} from "@/features/board/board-card";
import {
  FILTRO_VUOTO,
  commutaVoce,
  filtroSpento,
  passaFiltro,
  quanteNascoste,
  type FiltroBacheca,
} from "@/features/board/board-filtri";
import { ETICHETTE } from "@/features/board/board-card";
import { inOrdine, posizionePerIndice } from "@/features/board/board-order";
import { CardPanel } from "./card-panel";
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
  // ── IL CORPO (v29, 30/7) ──
  // Arrivano insieme alla bacheca perche' si mostrano SULLA scheda: e' quello
  // che rende una bacheca leggibile a colpo d'occhio. Facoltativi: finche' la
  // migrazione v29 non e' passata il server non li manda, e la bacheca deve
  // aprirsi lo stesso.
  descrizione?: string;
  completata?: boolean;
  scadenza?: string | null;
  etichette?: string;
  colore?: string | null;
  check?: number;
  fatte?: number;
  commenti?: number;
  assegnati?: string;
  avvisatoIl?: string | null;
  copertinaFile?: string | null;
  allegati?: number;
}
interface Bacheca {
  id: string;
  nome: string;
  /** «proprietario» | «editor» | «lettore» — deciso dal server, qui si applica. */
  ruolo?: string;
  membri?: Membro[];
  sfondo?: string | null;
  colonne: Colonna[];
  carte: Carta[];
}

/** Una scheda: si trascina, e mostra il disegno se ne rappresenta uno. */
const Scheda = ({
  carta,
  indice,
  colonne,
  adesso,
  membri,
  onSposta,
  onElimina,
  onApri,
}: {
  carta: Carta;
  indice: number;
  colonne: Colonna[];
  /** L'istante arriva da FUORI: leggere l'orologio nel render e' il #418. */
  adesso: number | null;
  membri: Membro[];
  onSposta: (cartaId: string, colonnaId: string, indice: number) => void;
  onElimina: (cartaId: string) => void;
  onApri: (carta: Carta) => void;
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
      data-completata={carta.completata ? "1" : "0"}
      data-colore={carta.colore ?? ""}
      onClick={(e) => {
        // Il clic apre la scheda, tranne sui comandi che hanno gia' il loro
        // gesto: aprire il pannello mentre si preme «togli» sarebbe un pannello
        // che si apre su una scheda che sta sparendo.
        if ((e.target as HTMLElement).closest("button,a,input")) return;
        onApri(carta);
      }}
      className={`group cursor-pointer rounded-xl border bg-card p-2.5 shadow-sm transition ${
        presa ? "opacity-40" : "hover:shadow-md"
      }`}
    >
      {/* La striscia di colore: si trova con l'occhio, senza leggere. */}
      {carta.colore && (
        <div
          data-testid={`carta-colore-${carta.id}`}
          className="mb-2 h-2 w-full rounded"
          style={{ background: etichettaPerId(carta.colore)?.bg }}
        />
      )}
      {leggiEtichette(carta.etichette).length > 0 && (
        <div className="mb-1.5 flex flex-wrap gap-1">
          {leggiEtichette(carta.etichette).map((id) => {
            const e = etichettaPerId(id);
            if (!e) return null;
            return (
              <span
                key={id}
                data-testid={`carta-${carta.id}-etichetta-${id}`}
                className="rounded px-1.5 py-0.5 text-[11.5px] font-bold"
                style={{ background: e.bg, color: e.fg }}
              >
                {e.nome}
              </span>
            );
          })}
        </div>
      )}
      {/* La copertina SCELTA vince sull'anteprima del progetto: se qualcuno ha
          detto «questa immagine rappresenta la scheda», e' quella. */}
      {(carta.copertinaFile || carta.copertina) && (
        <div className="relative mb-2 flex h-24 w-full items-center justify-center overflow-hidden rounded-lg bg-[#f5f6fa]">
          <Image
            unoptimized
            fill
            src={(carta.copertinaFile || carta.copertina) as string}
            alt=""
            className={carta.copertinaFile ? "object-cover" : "object-contain p-1"}
          />
        </div>
      )}
      <div className="flex items-start gap-1.5">
        <GripVertical className="mt-0.5 size-4 shrink-0 cursor-grab text-muted-foreground" aria-hidden />
        <p className="min-w-0 flex-1 text-nota font-medium leading-snug text-foreground">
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
          className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition hover:bg-rose-500/10 hover:text-rose-600 focus:opacity-100 group-hover:opacity-100"
        >
          <X className="size-3.5" />
        </button>
      </div>

      {/* Chi se ne occupa, sulla scheda: e' la domanda che ci si fa guardando
          una colonna piena — «di chi e' questa roba?». */}
      {membri.length > 0 && (carta.assegnati ?? "").trim() && (
        <div className="mt-1.5 flex flex-wrap gap-1 pl-5" data-testid={`carta-${carta.id}-chi`}>
          {(carta.assegnati ?? "")
            .split(",")
            .map((x) => x.trim())
            .filter(Boolean)
            .map((idp) => {
              const m = membri.find((x) => x.userId === idp);
              if (!m) return null;
              return (
                <span
                  key={idp}
                  title={m.nome || m.email || "Senza nome"}
                  className="grid size-6 place-items-center rounded-full bg-primary text-[10.5px] font-bold text-primary-foreground"
                >
                  {iniziali(m.nome ?? "", m.email ?? "")}
                </span>
              );
            })}
        </div>
      )}

      {/* I SEGNALI: dicono «qui dentro c'e' del lavoro» senza dover aprire. */}
      {(carta.scadenza ||
        (carta.check ?? 0) > 0 ||
        (carta.commenti ?? 0) > 0 ||
        (carta.allegati ?? 0) > 0) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 pl-5">
          {carta.scadenza && (
            <span
              data-testid={`carta-${carta.id}-scadenza`}
              className={`rounded px-1.5 py-0.5 text-[11.5px] font-semibold ${
                COLORE_SCADENZA[
                  statoScadenza(new Date(carta.scadenza), !!carta.completata, adesso ?? 0)
                ]
              }`}
            >
              {carta.scadenza.slice(0, 10)}
            </span>
          )}
          {(carta.check ?? 0) > 0 && (
            <span
              data-testid={`carta-${carta.id}-check`}
              className="rounded bg-muted px-1.5 py-0.5 text-[11.5px] font-semibold text-muted-foreground"
            >
              &#9745; {carta.fatte ?? 0}/{carta.check}
            </span>
          )}
          {(carta.allegati ?? 0) > 0 && (
            <span
              data-testid={`carta-${carta.id}-allegati`}
              className="rounded bg-muted px-1.5 py-0.5 text-[11.5px] font-semibold text-muted-foreground"
            >
              &#128206; {carta.allegati}
            </span>
          )}
          {(carta.commenti ?? 0) > 0 && (
            <span
              data-testid={`carta-${carta.id}-commenti`}
              className="rounded bg-muted px-1.5 py-0.5 text-[11.5px] font-semibold text-muted-foreground"
            >
              &#128172; {carta.commenti}
            </span>
          )}
        </div>
      )}

      {/* La via da tastiera e da telefono. Resta anche col trascinamento. */}
      {altre.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {altre.map((c) => (
            <button
              key={c.id}
              type="button"
              data-testid={`carta-${carta.id}-verso-${c.id}`}
              onClick={() => onSposta(carta.id, c.id, 9999)}
              className="rounded-md bg-muted px-2 py-1 text-[12px] font-medium text-muted-foreground transition hover:bg-superficie-2"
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
  // ── LA SCHEDA APERTA (30/7) ──
  const [aperta, setAperta] = useState<Carta | null>(null);
  // L'orologio si accende DOPO il montaggio: leggerlo durante il disegno
  // farebbe un HTML diverso fra server e browser — il #418, pagato tre volte.
  const [adesso, setAdesso] = useState<number | null>(null);
  useEffect(() => setAdesso(Date.now()), []);

  // ── I FILTRI (30/7, punto 4) ──
  // NON si salvano. Un filtro che sopravvive alla chiusura fa riaprire la
  // bacheca il giorno dopo con tre schede su venti, e pensare che le altre
  // siano sparite. Vive finche' sei li', e la barra dice quante ne nasconde.
  const [filtro, setFiltro] = useState<FiltroBacheca>(FILTRO_VUOTO);
  // ── IL NOME DELLA BACHECA (31/7) ──
  const [rinominando, setRinominando] = useState(false);
  const [bozzaNome, setBozzaNome] = useState("");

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

  /** Salva il nome nuovo. Vuoto o invariato: non si scrive niente. */
  const confermaNome = async () => {
    setRinominando(false);
    const nome = bozzaNome.trim();
    if (!nome || nome === dati?.nome) return;
    setDati((s) => (s ? { ...s, nome } : s));
    try {
      const r = await fetch(`/api/boards/${boardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nome }),
      });
      if (!r.ok) throw new Error("rifiutato");
    } catch {
      // Se il server rifiuta si ricarica: un nome cambiato solo a schermo e'
      // peggio di un nome non cambiato — al giro dopo torna, e non si capisce.
      toast.error("Non sono riuscito a rinominare la bacheca");
      await ricarica();
    }
  };

  const cambiaSfondo = async (id: string) => {
    // Ottimistico: lo sfondo si vede subito. Se il server rifiuta, la ricarica
    // successiva rimette quello vero.
    setDati((s) => (s ? { ...s, sfondo: id } : s));
    await fetch(`/api/boards/${boardId}/sfondo`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sfondo: id }),
    });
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
      <div data-testid="board-non-trovata" className="rounded-2xl border bg-card p-8">
        <p className="text-[16px] font-semibold text-foreground">Questa bacheca non c&apos;è.</p>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Potrebbe essere stata eliminata, oppure l&apos;indirizzo è incompleto.
        </p>
        <Link href="/board" className="mt-4 inline-block text-[15px] font-semibold text-marchio-testo">
          Torna alle bacheche
        </Link>
      </div>
    );
  }

  const sfondo = sfondoPerId(dati.sfondo);

  return (
    <div
      data-testid="board-view"
      data-board={dati.id}
      data-sfondo={sfondo.id}
      // Lo sfondo esce dal contenitore della pagina: una bacheca con la cornice
      // bianca intorno sembra un documento, non uno spazio di lavoro.
      className="-mx-4 -mt-4 space-y-5 p-4 sm:mx-0 sm:rounded-2xl sm:p-5"
      style={{ background: sfondo.css }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* ── IL NOME SI CAMBIA CLICCANDOLO (31/7) ──
            La rotta per rinominare c'era dal 30/7 e non c'era nessun modo di
            chiamarla: una funzione senza porta, per l'ennesima volta. Si
            modifica sul posto come le colonne — un pannello «impostazioni
            bacheca» per un campo solo sarebbe un giro in piu' per una cosa
            che si fa in mezzo secondo. */}
        {rinominando ? (
          <input
            data-testid="board-rinomina"
            autoFocus
            value={bozzaNome}
            maxLength={60}
            onChange={(e) => setBozzaNome(e.target.value)}
            onBlur={() => void confermaNome()}
            onKeyDown={(e) => {
              if (e.key === "Enter") void confermaNome();
              // Escape ANNULLA: chi ha cominciato a scrivere e ci ripensa non
              // deve ritrovarsi il nome a meta'.
              if (e.key === "Escape") {
                setBozzaNome(dati.nome);
                setRinominando(false);
              }
            }}
            className="min-w-0 flex-1 rounded-lg border-2 border-white/60 bg-card/95 px-3 py-1 text-[26px] font-bold tracking-tight text-foreground outline-none"
          />
        ) : (
          <button
            type="button"
            data-testid="board-nome"
            disabled={dati.ruolo !== "proprietario"}
            onClick={() => {
              setBozzaNome(dati.nome);
              setRinominando(true);
            }}
            title={dati.ruolo === "proprietario" ? "Clicca per rinominare" : undefined}
            // ⚠️ `text-su-chiaro`, NON `text-foreground` (23/8). Lo sfondo qui
            // sotto e' una sfumatura LETTERALE scelta dall'utente: non segue il
            // tema. `--foreground` invece si': di notte diventava quasi bianco
            // sopra la sfumatura «Grigio», rimasta chiara, e il titolo spariva
            // (misurato sui pixel: 1,05 di notte contro 16,61 di giorno).
            // Sopra un fondo fisso l'inchiostro dev'essere fisso: e' lo stesso
            // ruolo che il ramo `scuro` usa gia' dall'altra parte.
            className={`rounded-lg px-2 py-1 text-left text-[26px] font-bold tracking-tight transition ${
              sfondo.scuro ? "text-primary-foreground" : "text-su-chiaro"
            } ${
              dati.ruolo === "proprietario"
                ? sfondo.scuro
                  ? "hover:bg-card/15"
                  : "hover:bg-foreground/5"
                : "cursor-default"
            }`}
          >
            {dati.nome}
          </button>
        )}
        <div className="flex items-center gap-3">
          {dati.ruolo === "proprietario" && (
            <div className="flex items-center gap-1" data-testid="board-sfondi">
              {SFONDI.map((sf) => (
                <button
                  key={sf.id}
                  type="button"
                  data-testid={`board-sfondo-${sf.id}`}
                  aria-pressed={sfondo.id === sf.id}
                  title={sf.nome}
                  onClick={() => void cambiaSfondo(sf.id)}
                  className={`size-6 rounded-lg border-2 transition ${
                    sfondo.id === sf.id ? "border-white ring-2 ring-slate-900/30" : "border-white/40"
                  }`}
                  style={{ background: sf.css }}
                />
              ))}
            </div>
          )}
          <ShareBoard
            suFondoScuro={sfondo.scuro}
            boardId={dati.id}
            membri={dati.membri ?? []}
            sonoProprietario={dati.ruolo === "proprietario"}
            onCambiato={() => void ricarica()}
          />
          {/* Su uno sfondo scuro `text-marchio-testo` e' invisibile: il colore del
              testo segue il fondo, come il titolo. Segnalato da Marco il 31/7
              con lo screenshot — si vedeva il vuoto dove c'erano due comandi.
              ⚠️ E sull'altro ramo (23/8) serve `su-chiaro-marchio`, non
              `marchio-testo`: quest'ultimo schiarisce di notte (56% -> 76%)
              perche' si aspetta un fondo che si scurisce, e qui il fondo non
              si scurisce mai. Misurato di notte sopra «Grigio»: 2,28. */}
          <Link
            href="/board"
            data-testid="board-tutte"
            className={`text-nota font-semibold underline-offset-2 hover:underline ${
              sfondo.scuro ? "text-primary-foreground" : "text-su-chiaro-marchio"
            }`}
          >
            Tutte le bacheche
          </Link>
        </div>
      </div>

      {/* ── LA BARRA DEI FILTRI ── */}
      <div
        data-testid="board-filtri"
        className="flex flex-wrap items-center gap-2 rounded-xl bg-card/80 p-2.5 backdrop-blur"
      >
        <input
          data-testid="filtro-testo"
          value={filtro.testo}
          onChange={(e) => setFiltro((f) => ({ ...f, testo: e.target.value }))}
          placeholder="Cerca nelle schede…"
          className="h-9 min-w-[10rem] flex-1 rounded-lg border px-3 text-[14px] outline-none focus:border-primary"
        />
        <div className="flex flex-wrap gap-1" data-testid="filtro-etichette">
          {ETICHETTE.map((e) => {
            const attiva = filtro.etichette.includes(e.id);
            return (
              <button
                key={e.id}
                type="button"
                data-testid={`filtro-etichetta-${e.id}`}
                aria-pressed={attiva}
                title={e.nome}
                onClick={() =>
                  setFiltro((f) => ({ ...f, etichette: commutaVoce(f.etichette, e.id) }))
                }
                className={`size-7 rounded-lg border-2 transition ${
                  attiva ? "border-slate-900" : "border-transparent opacity-50 hover:opacity-100"
                }`}
                style={{ background: e.bg }}
              />
            );
          })}
        </div>
        {(dati.membri ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1" data-testid="filtro-persone">
            {(dati.membri ?? []).map((m) => {
              const attivo = filtro.persone.includes(m.userId);
              return (
                <button
                  key={m.userId}
                  type="button"
                  data-testid={`filtro-persona-${m.userId}`}
                  aria-pressed={attivo}
                  title={m.nome || m.email || "Senza nome"}
                  onClick={() =>
                    setFiltro((f) => ({ ...f, persone: commutaVoce(f.persone, m.userId) }))
                  }
                  className={`grid size-7 place-items-center rounded-full text-[10.5px] font-bold text-primary-foreground transition ${
                    attivo ? "bg-primary ring-2 ring-slate-900" : "bg-violet-400 hover:bg-primary"
                  }`}
                >
                  {iniziali(m.nome ?? "", m.email ?? "")}
                </button>
              );
            })}
          </div>
        )}
        <button
          type="button"
          data-testid="filtro-scadenza"
          aria-pressed={filtro.soloScadenza}
          onClick={() => setFiltro((f) => ({ ...f, soloScadenza: !f.soloScadenza }))}
          className={`rounded-lg border px-2.5 py-1.5 text-min font-semibold transition ${
            filtro.soloScadenza ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"
          }`}
        >
          In scadenza
        </button>
        <button
          type="button"
          data-testid="filtro-fatte"
          aria-pressed={filtro.nascondiFatte}
          onClick={() => setFiltro((f) => ({ ...f, nascondiFatte: !f.nascondiFatte }))}
          className={`rounded-lg border px-2.5 py-1.5 text-min font-semibold transition ${
            filtro.nascondiFatte ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"
          }`}
        >
          Nascondi fatte
        </button>
        <a
          href={`/api/boards/${boardId}/calendario.ics`}
          data-testid="board-calendario"
          className="rounded-lg border px-2.5 py-1.5 text-min font-semibold text-muted-foreground transition hover:border-primary/50"
        >
          Calendario
        </a>
        {!filtroSpento(filtro) && (
          <>
            {/* Il numero si vede SEMPRE: e' cio' che impedisce di dimenticarsi
                il filtro acceso e concludere che il lavoro e' sparito. */}
            <span
              data-testid="filtro-nascoste"
              className="rounded-lg bg-amber-500/15 px-2.5 py-1.5 text-min font-semibold text-amber-800"
            >
              {quanteNascoste(dati.carte, filtro, adesso ?? 0)} nascoste
            </span>
            <button
              type="button"
              data-testid="filtro-azzera"
              onClick={() => setFiltro(FILTRO_VUOTO)}
              className="rounded-lg px-2.5 py-1.5 text-min font-semibold text-marchio-testo"
            >
              Togli i filtri
            </button>
          </>
        )}
      </div>

      <div className="flex items-start gap-4 overflow-x-auto pb-4">
        {inOrdine(dati.colonne).map((colonna) => (
          <ColonnaVista
            key={colonna.id}
            colonna={colonna}
            colonne={dati.colonne}
            carte={inOrdine(
              dati.carte.filter(
                (c) => c.columnId === colonna.id && passaFiltro(c, filtro, adesso ?? 0),
              ),
            )}
            progettiDentro={dati.carte.map((c) => c.projectId).filter(Boolean) as string[]}
            testoNuova={nuovaCarta[colonna.id] ?? ""}
            onTesto={(v) => setNuovaCarta((s) => ({ ...s, [colonna.id]: v }))}
            onAggiungi={() => void aggiungiCarta(colonna.id)}
            onElimina={() => void eliminaColonna(colonna.id, colonna.nome)}
            onRinomina={(nome) => void rinominaColonna(colonna.id, nome)}
            onProgetto={(pr) => void aggiungiProgetto(colonna.id, pr)}
            onSpostaCarta={(id, col, i) => void sposta(id, col, i)}
            onEliminaCarta={(id) => void eliminaCarta(id)}
            onApri={setAperta}
            adesso={adesso}
            membri={dati.membri ?? []}
          />
        ))}

        <div className="w-[272px] shrink-0 rounded-2xl border border-dashed bg-card/60 p-3">
          <input
            data-testid="colonna-nuova-nome"
            value={nuovaColonna}
            onChange={(e) => setNuovaColonna(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void aggiungiColonna();
            }}
            placeholder="Nome della colonna"
            maxLength={40}
            className="h-10 w-full rounded-lg border px-3 text-nota outline-none focus:border-primary"
          />
          <button
            type="button"
            data-testid="colonna-aggiungi"
            onClick={() => void aggiungiColonna()}
            disabled={!nuovaColonna.trim()}
            className="mt-2 flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-muted text-nota font-semibold text-foreground transition hover:bg-superficie-2 disabled:opacity-50"
          >
            <Plus className="size-4" /> Aggiungi colonna
          </button>
        </div>
      </div>

      {/* ── LA SCHEDA APERTA ──
          Si rilegge da `dati` invece di usare la copia catturata al clic: dopo
          una scrittura la bacheca si ricarica, e un pannello fermo alla
          versione vecchia mostrerebbe l'etichetta appena tolta. */}
      {aperta &&
        (() => {
          const viva = dati.carte.find((c) => c.id === aperta.id) ?? aperta;
          return (
            <CardPanel
              boardId={boardId}
              carta={{
                id: viva.id,
                titolo: viva.titolo,
                projectId: viva.projectId,
                copertina: viva.copertina,
                descrizione: viva.descrizione ?? "",
                completata: viva.completata ?? false,
                scadenza: viva.scadenza ?? null,
                etichette: viva.etichette ?? "",
                colore: viva.colore ?? null,
                assegnati: viva.assegnati ?? "",
                avvisatoIl: viva.avvisatoIl ?? null,
                copertinaFile: viva.copertinaFile ?? null,
                columnId: viva.columnId,
              }}
              membri={dati.membri ?? []}
              puoScrivere={dati.ruolo !== "lettore"}
              onChiudi={() => setAperta(null)}
              onCambiato={() => void ricarica()}
            />
          );
        })()}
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
  onApri,
  adesso,
  membri,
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
  onApri: (carta: Carta) => void;
  adesso: number | null;
  membri: Membro[];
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
        sopra ? "border-primary bg-primary/10" : "bg-muted"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <button
          ref={maniglia}
          type="button"
          data-testid={`colonna-maniglia-${colonna.id}`}
          aria-label={`Sposta la colonna «${colonna.nome}»`}
          className="shrink-0 cursor-grab rounded p-0.5 text-muted-foreground transition hover:text-muted-foreground"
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
            className="group/nome flex min-w-0 flex-1 items-center gap-1.5 rounded px-1 py-0.5 text-left transition hover:bg-card"
          >
            <span className="truncate text-[15px] font-bold text-foreground">
              {colonna.nome}
            </span>
            <Pencil className="size-3 shrink-0 text-muted-foreground opacity-0 transition group-hover/nome:opacity-100" />
          </button>
        )}

        <div className="flex shrink-0 items-center gap-1">
          <span
            data-testid={`colonna-${colonna.id}-conta`}
            className="rounded-full bg-card px-2 text-[13px] font-semibold tabular-nums text-muted-foreground"
          >
            {carte.length}
          </span>
          <button
            type="button"
            data-testid={`colonna-elimina-${colonna.id}`}
            onClick={onElimina}
            aria-label={`Elimina la colonna «${colonna.nome}»`}
            className="rounded p-1 text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-600"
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
            adesso={adesso}
            membri={membri}
            onSposta={onSpostaCarta}
            onElimina={onEliminaCarta}
            onApri={onApri}
          />
        ))}
      </div>

      <button
        type="button"
        data-testid={`carta-da-progetto-${colonna.id}`}
        onClick={() => setPicker((v) => !v)}
        className="mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-card/70 text-min font-semibold text-muted-foreground transition hover:bg-card"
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
        className="mt-2 h-9 w-full rounded-lg border border-transparent bg-card/70 px-2.5 text-[14px] outline-none transition focus:border-primary focus:bg-card"
      />
    </div>
  );
};
