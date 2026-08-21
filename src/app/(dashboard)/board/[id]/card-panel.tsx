"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA SI APRE (30/7 — «nella bacheca manca praticamente tutto»).
//
// ── COS'ERA E COS'È ──
// Una scheda era un titolo con un'anteprima. Marco ha ragione: così una
// bacheca è un elenco che si sposta, non un posto dove si lavora. Su Trello la
// scheda è il **contenitore del lavoro** — descrizione, etichette, scadenza,
// cose da spuntare, e la conversazione di chi ci sta dietro.
//
// ── PERCHÉ SI SALVA A OGNI GESTO E NON C'È UN «SALVA» ──
// Una bacheca si usa mentre si parla al telefono. Un pulsante «salva» in fondo
// a un pannello è la cosa che non si preme, e il lavoro scritto sparisce
// chiudendo. Ogni interruttore scrive subito; la descrizione scrive quando si
// esce dal campo — non a ogni tasto, che sarebbe una richiesta ogni lettera.
//
// ── LA RISPOSTA OTTIMISTICA, E IL SUO CONFINE ──
// Lo stato locale cambia prima della risposta del server: aspettare mezzo
// secondo per vedere una spunta è ciò che fa sembrare lento un pannello. Ma se
// il server rifiuta si **ricarica** la bacheca invece di lasciare la bugia a
// schermo: uno stato locale che diverge dal database è peggio di un ritardo.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  CalendarDays,
  Check,
  ImageIcon,
  Layers,
  MessageSquare,
  Paperclip,
  Pencil,
  Send,
  Tag,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";

import { UploadButton, indirizzoDelFile } from "@/lib/uploadthing";
import { ProjectPicker } from "./project-picker";

import { cn } from "@/lib/utils";
import {
  COLORE_SCADENZA,
  ETICHETTE,
  MAX_COMMENTO,
  MAX_DESCRIZIONE,
  MAX_VOCE,
  MAX_ASSEGNATI,
  avanzamento,
  commutaAssegnato,
  commutaEtichetta,
  iniziali,
  leggiAssegnati,
  puoAvvisare,
  etichettaPerId,
  leggiEtichette,
  statoScadenza,
} from "@/features/board/board-card";

export interface CartaAperta {
  id: string;
  titolo: string;
  descrizione: string;
  completata: boolean;
  scadenza: string | null;
  etichette: string;
  colore: string | null;
  copertina: string | null;
  projectId: string | null;
  assegnati: string;
  avvisatoIl: string | null;
  copertinaFile: string | null;
  columnId: string;
}

interface Allegato {
  id: string;
  nome: string;
  url: string;
  peso: number;
  quando: string;
}

/** `1,2 MB`. Un numero di byte non dice niente a nessuno. */
const peso = (byte: number): string =>
  byte >= 1_048_576
    ? `${(byte / 1_048_576).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(byte / 1024))} kB`;

/** `true` se l'allegato si puo' usare come copertina. */
const eImmagine = (nome: string): boolean => /\.(png|jpe?g|gif|webp|avif)$/i.test(nome);

/** Chi puo' essere assegnato: i membri della bacheca, proprietario incluso. */
export interface MembroScheda {
  userId: string;
  nome: string | null;
  // Puo' mancare: `membriBacheca` legge la colonna `email` dell'utente, e
  // dichiararla obbligatoria qui sarebbe una bugia sul dato vero.
  email: string | null;
}

interface Voce {
  id: string;
  testo: string;
  fatta: boolean;
  posizione: number;
}
interface Commento {
  id: string;
  autore: string;
  autoreId: string;
  testo: string;
  quando: string;
}

interface Props {
  boardId: string;
  carta: CartaAperta;
  membri: MembroScheda[];
  puoScrivere: boolean;
  onChiudi: () => void;
  /** Chiamata dopo ogni scrittura andata a buon fine: la bacheca si riallinea. */
  onCambiato: () => void;
}

const api = (boardId: string, coda: string) => `/api/boards/${boardId}${coda}`;

export const CardPanel = ({
  boardId,
  carta,
  membri,
  puoScrivere,
  onChiudi,
  onCambiato,
}: Props) => {
  const cartaId = carta.id;
  const [titolo, setTitolo] = useState(carta.titolo);
  const [descrizione, setDescrizione] = useState(carta.descrizione);
  const [completata, setCompletata] = useState(carta.completata);
  const [scadenza, setScadenza] = useState(carta.scadenza?.slice(0, 10) ?? "");
  const [etichette, setEtichette] = useState<string[]>(leggiEtichette(carta.etichette));
  const [colore, setColore] = useState(carta.colore ?? "");
  const [voci, setVoci] = useState<Voce[]>([]);
  const [commenti, setCommenti] = useState<Commento[]>([]);
  const [nuovaVoce, setNuovaVoce] = useState("");
  /** Id della riga che si sta correggendo, o `null`: una per volta. */
  const [inModifica, setInModifica] = useState<string | null>(null);
  // ⚠️ SERVE UN REF, NON UNO STATO — trovato dalla prova, non da me.
  // La prima versione faceva `setInModifica(null)` e poi `blur()`. Non
  // funziona: `setInModifica` e' ASINCRONO, `blur()` e' SINCRONO, quindi
  // `onBlur` partiva subito e salvava proprio il testo che Escape stava
  // annullando. Un ref cambia nello stesso istante in cui lo si scrive.
  const annullaRef = useRef(false);
  const [nuovoCommento, setNuovoCommento] = useState("");
  const [apreEtichette, setApreEtichette] = useState(false);
  const [apreMembri, setApreMembri] = useState(false);
  const [assegnati, setAssegnati] = useState<string[]>(
    leggiAssegnati(carta.assegnati, membri.map((m) => m.userId)),
  );
  const [avvisatoIl, setAvvisatoIl] = useState(carta.avvisatoIl);
  const [esitoAvviso, setEsitoAvviso] = useState<string | null>(null);
  const [mandando, setMandando] = useState(false);
  // ── ALLEGATI, COPERTINA, PROGETTO (v32, 31/7) ──
  const [allegati, setAllegati] = useState<Allegato[]>([]);
  const [copertina, setCopertina] = useState(carta.copertinaFile ?? "");
  const [apreProgetti, setApreProgetti] = useState(false);
  // L'orologio non si legge durante il disegno: sul server non esiste, e una
  // data calcolata mentre React rende e' il difetto #418. Si accende dopo.
  const [adesso, setAdesso] = useState<number | null>(null);
  useEffect(() => setAdesso(Date.now()), []);

  const chiudiRef = useRef(onChiudi);
  chiudiRef.current = onChiudi;
  useEffect(() => {
    const tasto = (e: KeyboardEvent) => {
      if (e.key === "Escape") chiudiRef.current();
    };
    window.addEventListener("keydown", tasto);
    return () => window.removeEventListener("keydown", tasto);
  }, []);

  // `useCallback` non e' un vezzo: senza, `carica` sarebbe una funzione nuova a
  // ogni render, l'effetto ripartirebbe sempre, e l'unico modo di fermarlo
  // sarebbe zittire il controllo delle dipendenze. Il budget di qualita' del
  // progetto conta le soppressioni ESLint e le blocca — «una funzione nuova non
  // alza il limite, paga il suo posto». Legata a `boardId` e alla scheda, il
  // riferimento e' stabile e non c'e' niente da sopprimere.
  const carica = useCallback(async () => {
    try {
      const r = await fetch(api(boardId, `/carte/${cartaId}/dettaglio`));
      if (!r.ok) return;
      const corpo = await r.json();
      setVoci(corpo?.data?.voci ?? []);
      setCommenti(corpo?.data?.commenti ?? []);
      setAllegati(corpo?.data?.allegati ?? []);
    } catch {}
  }, [boardId, cartaId]);

  useEffect(() => {
    void carica();
  }, [carica]);

  /** Scrive un pezzo di corpo. Se il server rifiuta, la bacheca si ricarica. */
  const salva = async (patch: Record<string, unknown>) => {
    try {
      const r = await fetch(api(boardId, `/carte/${carta.id}/corpo`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!r.ok) throw new Error("rifiutato");
      onCambiato();
    } catch {
      onCambiato();
    }
  };

  const stato = statoScadenza(
    scadenza ? new Date(scadenza) : null,
    completata,
    adesso ?? 0,
  );
  const barra = avanzamento(voci);
  const eti = etichette.map((id) => etichettaPerId(id)).filter(Boolean);

  const aggiungiVoce = async () => {
    const testo = nuovaVoce.trim();
    if (!testo || !puoScrivere) return;
    setNuovaVoce("");
    try {
      await fetch(api(boardId, `/carte/${carta.id}/voci`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testo: testo.slice(0, MAX_VOCE) }),
      });
    } catch {}
    await carica();
    onCambiato();
  };

  const spunta = async (voce: Voce) => {
    if (!puoScrivere) return;
    setVoci((prev) => prev.map((v) => (v.id === voce.id ? { ...v, fatta: !v.fatta } : v)));
    try {
      await fetch(api(boardId, `/carte/${carta.id}/voci/${voce.id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fatta: !voce.fatta }),
      });
    } catch {}
    onCambiato();
  };

  // ── CORREGGERE IL TESTO DI UNA RIGA (31/7, richiesta di Marco) ────────────
  // Prima si poteva solo spuntare o cancellare: chi scriveva «pasat» doveva
  // rifare la riga da capo, perdendo la spunta.
  //
  // Due regole, e sono la parte che conta:
  // · ESCAPE ANNULLA — chi ci ripensa a meta' non deve ritrovarsi un nome
  //   monco. Stessa scelta del nome della bacheca (rel. 70).
  // · IL VUOTO NON SI SALVA — una spunta senza testo non si sa piu' cosa
  //   fosse. Si torna al testo di prima; per toglierla c'e' il cestino.
  const rinomina = async (voce: Voce, testo: string) => {
    const pulito = testo.trim().slice(0, MAX_VOCE);
    setInModifica(null);
    if (!puoScrivere || !pulito || pulito === voce.testo) return;
    setVoci((prev) => prev.map((v) => (v.id === voce.id ? { ...v, testo: pulito } : v)));
    try {
      await fetch(api(boardId, `/carte/${carta.id}/voci/${voce.id}`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testo: pulito }),
      });
    } catch {}
    onCambiato();
  };

  const togliVoce = async (voce: Voce) => {
    if (!puoScrivere) return;
    setVoci((prev) => prev.filter((v) => v.id !== voce.id));
    try {
      await fetch(api(boardId, `/carte/${carta.id}/voci/${voce.id}`), { method: "DELETE" });
    } catch {}
    onCambiato();
  };

  /** Manda l'avviso a chi e' assegnato. */
  const avvisa = async () => {
    if (mandando || !puoScrivere) return;
    setMandando(true);
    setEsitoAvviso(null);
    try {
      const r = await fetch(api(boardId, `/carte/${carta.id}/avvisa`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nota: descrizione.slice(0, 300) }),
      });
      const corpo = await r.json().catch(() => null);
      if (r.ok) {
        setAvvisatoIl(new Date().toISOString());
        setEsitoAvviso(`Avviso mandato a ${corpo?.mandate ?? 1}`);
      } else if (corpo?.error === "gia-avvisato") {
        // Si dice PERCHE' non e' partita: «non ha funzionato» farebbe premere
        // di nuovo, che e' esattamente cio' che il limite serve a evitare.
        setEsitoAvviso("Avviso gia' mandato da poco: riprova fra un'ora");
      } else if (corpo?.error === "nessun-assegnato") {
        setEsitoAvviso("Prima scegli chi se ne occupa");
      } else {
        setEsitoAvviso("La mail non e' partita");
      }
    } catch {
      setEsitoAvviso("La mail non e' partita");
    }
    setMandando(false);
  };

  const togliAllegato = async (a: Allegato) => {
    if (!puoScrivere) return;
    setAllegati((prev) => prev.filter((x) => x.id !== a.id));
    // Se era la copertina sparisce anche quella: lasciare puntato un file
    // cancellato darebbe un rettangolo rotto in cima alla scheda.
    if (copertina === a.url) setCopertina("");
    try {
      await fetch(api(boardId, `/carte/${carta.id}/allegati/${a.id}`), { method: "DELETE" });
    } catch {}
    onCambiato();
  };

  const scegliCopertina = async (url: string) => {
    if (!puoScrivere) return;
    const nuova = copertina === url ? "" : url;
    setCopertina(nuova);
    await salva({ copertinaFile: nuova || null });
  };

  const commenta = async () => {
    const testo = nuovoCommento.trim();
    if (!testo) return;
    setNuovoCommento("");
    try {
      await fetch(api(boardId, `/carte/${carta.id}/commenti`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testo: testo.slice(0, MAX_COMMENTO) }),
      });
    } catch {}
    await carica();
    onCambiato();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[var(--sovrapposizione)] p-4 sm:p-8"
      data-testid="scheda-pannello"
      onPointerDown={(e) => {
        // Solo il velo chiude: un clic dentro il pannello che lo chiudesse
        // farebbe perdere quello che si sta scrivendo.
        if (e.target === e.currentTarget) onChiudi();
      }}
    >
      <div className="w-full max-w-3xl rounded-2xl bg-card shadow-2xl">
        {/* ── la copertina colorata, se c'è ── */}
        {copertina ? (
          <div className="relative h-40 overflow-hidden rounded-t-2xl bg-muted">
            <Image unoptimized fill src={copertina} alt="" className="object-cover" />
          </div>
        ) : (
          colore && (
            <div
              data-testid="scheda-copertina"
              className="h-12 rounded-t-2xl"
              style={{ background: etichettaPerId(colore)?.bg }}
            />
          )
        )}

        <div className="flex items-start gap-3 border-b p-5">
          <button
            type="button"
            data-testid="scheda-completata"
            aria-pressed={completata}
            disabled={!puoScrivere}
            title={completata ? "Segna come da fare" : "Segna come completata"}
            onClick={() => {
              const v = !completata;
              setCompletata(v);
              void salva({ completata: v });
            }}
            className={cn(
              "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border-2 transition",
              completata
                ? "border-emerald-600 bg-emerald-600 text-primary-foreground"
                : "border-border text-transparent hover:border-emerald-500",
            )}
          >
            <Check className="size-4" />
          </button>
          <input
            data-testid="scheda-titolo"
            value={titolo}
            disabled={!puoScrivere}
            onChange={(e) => setTitolo(e.target.value)}
            onBlur={() => titolo.trim() && titolo !== carta.titolo && salva({ titolo })}
            className={cn(
              "min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1 text-[21px] font-bold text-foreground outline-none",
              puoScrivere && "hover:border-border focus:border-primary",
              completata && "line-through decoration-2",
            )}
          />
          <button
            type="button"
            data-testid="scheda-chiudi"
            onClick={onChiudi}
            aria-label="Chiudi"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="grid gap-6 p-5 md:grid-cols-[1fr_18rem]">
          {/* ── COLONNA SINISTRA: quello che la scheda È ── */}
          <div className="min-w-0 space-y-5">
            {(eti.length > 0 || scadenza) && (
              <div className="flex flex-wrap items-center gap-2">
                {eti.map((e) => (
                  <span
                    key={e!.id}
                    data-testid={`scheda-etichetta-${e!.id}`}
                    className="rounded px-2.5 py-1 text-[13px] font-semibold"
                    style={{ background: e!.bg, color: e!.fg }}
                  >
                    {e!.nome}
                  </span>
                ))}
                {scadenza && (
                  <span
                    data-testid="scheda-scadenza-pastiglia"
                    data-stato={stato}
                    className={cn(
                      "rounded px-2.5 py-1 text-[13px] font-semibold",
                      COLORE_SCADENZA[stato],
                    )}
                  >
                    {scadenza}
                  </span>
                )}
              </div>
            )}

            <div>
              <h3 className="mb-1.5 text-[15px] font-bold text-foreground">Descrizione</h3>
              <textarea
                data-testid="scheda-descrizione"
                rows={4}
                maxLength={MAX_DESCRIZIONE}
                disabled={!puoScrivere}
                value={descrizione}
                placeholder="Cosa c'è da fare, e cosa serve per farlo…"
                onChange={(e) => setDescrizione(e.target.value)}
                onBlur={() => descrizione !== carta.descrizione && salva({ descrizione })}
                className="w-full rounded-xl border p-3 text-nota leading-6 text-foreground outline-none focus:border-primary"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <h3 className="text-[15px] font-bold text-foreground">Da spuntare</h3>
                {barra.totale > 0 && (
                  <span data-testid="scheda-avanzamento" className="text-[13px] text-muted-foreground">
                    {barra.fatte}/{barra.totale} · {barra.perc}%
                  </span>
                )}
              </div>
              {barra.totale > 0 && (
                <div className="mb-2 h-2 overflow-hidden rounded-full bg-border">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all"
                    style={{ width: `${barra.perc}%` }}
                  />
                </div>
              )}
              <ul className="space-y-1">
                {voci.map((v) => (
                  <li key={v.id} className="group flex items-center gap-2">
                    <input
                      type="checkbox"
                      data-testid={`scheda-voce-${v.id}`}
                      checked={v.fatta}
                      disabled={!puoScrivere}
                      onChange={() => void spunta(v)}
                      className="size-4 accent-emerald-600"
                    />
                    {inModifica === v.id ? (
                      <input
                        // `autoFocus` e `defaultValue`: il campo nasce col
                        // testo dentro e il cursore gia' pronto. Con `value`
                        // servirebbe uno stato in piu' per ogni riga, e con
                        // `key` diverso il campo si rimonterebbe a ogni tasto.
                        autoFocus
                        defaultValue={v.testo}
                        maxLength={MAX_VOCE}
                        data-testid={`scheda-voce-input-${v.id}`}
                        // Uscire cliccando altrove SALVA, come per il nome
                        // della bacheca: chi ha finito di scrivere e va via si
                        // aspetta di aver finito, non di aver buttato.
                        onBlur={(e) => {
                          if (annullaRef.current) {
                            annullaRef.current = false;
                            return;
                          }
                          void rinomina(v, e.target.value);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                          if (e.key === "Escape") {
                            // ⚠️ SENZA QUESTA RIGA ESCAPE CHIUDE TUTTA LA
                            // SCHEDA — trovato dalla prova. Il pannello ha un
                            // ascoltatore su `window` che chiude su Escape:
                            // premerlo per annullare una parola faceva sparire
                            // descrizione, commenti e tutto il resto. In un
                            // campo di testo Escape annulla IL CAMPO, non la
                            // finestra che lo contiene.
                            e.stopPropagation();
                            annullaRef.current = true;
                            setInModifica(null);
                            (e.target as HTMLInputElement).blur();
                          }
                        }}
                        className="min-w-0 flex-1 rounded-md border border-primary/60 px-2 py-0.5 text-nota outline-none"
                      />
                    ) : (
                      <span
                        className={cn(
                          "min-w-0 flex-1 text-nota",
                          v.fatta ? "text-muted-foreground line-through" : "text-foreground",
                        )}
                      >
                        {v.testo}
                      </span>
                    )}
                    {puoScrivere && inModifica !== v.id && (
                      <button
                        type="button"
                        aria-label="Correggi"
                        data-testid={`scheda-voce-correggi-${v.id}`}
                        onClick={() => setInModifica(v.id)}
                        className="rounded p-1 text-muted-foreground opacity-100 transition hover:bg-primary/10 hover:text-marchio-testo group-hover:opacity-100 [@media(hover:hover)]:opacity-0"
                      >
                        <Pencil className="size-3.5" />
                      </button>
                    )}
                    {puoScrivere && inModifica !== v.id && (
                      <button
                        type="button"
                        aria-label="Togli"
                        data-testid={`scheda-voce-togli-${v.id}`}
                        onClick={() => void togliVoce(v)}
                        className="rounded p-1 text-muted-foreground opacity-100 transition hover:bg-red-500/10 hover:text-red-600 group-hover:opacity-100 [@media(hover:hover)]:opacity-0"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {puoScrivere && (
                <input
                  data-testid="scheda-voce-nuova"
                  value={nuovaVoce}
                  maxLength={MAX_VOCE}
                  placeholder="Aggiungi una cosa da fare e premi Invio"
                  onChange={(e) => setNuovaVoce(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void aggiungiVoce()}
                  className="mt-2 w-full rounded-lg border px-3 py-2 text-nota outline-none focus:border-primary"
                />
              )}
            </div>

            {/* ── ALLEGATI (v32, 31/7) ── */}
            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-[15px] font-bold text-foreground">
                <Paperclip className="size-4" /> Allegati
              </h3>
              <ul className="space-y-1.5" data-testid="scheda-allegati">
                {allegati.map((a) => (
                  <li
                    key={a.id}
                    data-testid={`scheda-allegato-${a.id}`}
                    className="group flex items-center gap-2 rounded-lg border p-1.5"
                  >
                    {eImmagine(a.nome) ? (
                      <span className="relative size-10 shrink-0 overflow-hidden rounded bg-muted">
                        <Image unoptimized fill src={a.url} alt="" className="object-cover" />
                      </span>
                    ) : (
                      <span className="grid size-10 shrink-0 place-items-center rounded bg-muted text-muted-foreground">
                        <Paperclip className="size-4" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <a
                        href={a.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block truncate text-nota font-medium text-foreground hover:underline"
                      >
                        {a.nome}
                      </a>
                      <span className="block text-min text-muted-foreground">{peso(a.peso)}</span>
                    </span>
                    {/* La copertina si SCEGLIE fra gli allegati, come su Trello:
                        e' una cosa diversa da «quali file ci sono». */}
                    {eImmagine(a.nome) && puoScrivere && (
                      <button
                        type="button"
                        data-testid={`scheda-copertina-${a.id}`}
                        aria-pressed={copertina === a.url}
                        title={copertina === a.url ? "Togli dalla copertina" : "Usa come copertina"}
                        onClick={() => void scegliCopertina(a.url)}
                        className={`rounded-lg p-1.5 transition ${
                          copertina === a.url
                            ? "bg-primary/15 text-marchio-testo"
                            : "text-muted-foreground hover:bg-muted"
                        }`}
                      >
                        <ImageIcon className="size-4" />
                      </button>
                    )}
                    {puoScrivere && (
                      <button
                        type="button"
                        aria-label="Togli l'allegato"
                        data-testid={`scheda-allegato-togli-${a.id}`}
                        onClick={() => void togliAllegato(a)}
                        className="rounded-lg p-1.5 text-muted-foreground opacity-0 transition hover:bg-red-500/10 hover:text-red-600 group-hover:opacity-100"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {puoScrivere && (
                <div className="mt-2" data-testid="scheda-allegato-nuovo">
                  <UploadButton
                    endpoint="imageUploader"
                    appearance={{
                      button:
                        "h-9 w-full rounded-lg border bg-card text-[14px] font-semibold text-foreground hover:border-primary/50",
                      allowedContent: "text-min text-muted-foreground",
                    }}
                    content={{ button: "Allega un file" }}
                    onClientUploadComplete={async (res) => {
                      // Il file non passa da noi: UploadThing lo carica dal
                      // browser e qui arriva solo il suo indirizzo.
                      for (const f of res ?? []) {
                        try {
                          await fetch(api(boardId, `/carte/${carta.id}/allegati`), {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              nome: f.name,
                              url: indirizzoDelFile(f),
                              peso: f.size ?? 0,
                            }),
                          });
                        } catch {}
                      }
                      await carica();
                      onCambiato();
                    }}
                    onUploadError={() => setEsitoAvviso("Il file non e' stato caricato")}
                  />
                </div>
              )}
            </div>

            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-[15px] font-bold text-foreground">
                <MessageSquare className="size-4" /> Commenti
              </h3>
              <textarea
                data-testid="scheda-commento-nuovo"
                rows={2}
                maxLength={MAX_COMMENTO}
                value={nuovoCommento}
                placeholder="Scrivi un commento…"
                onChange={(e) => setNuovoCommento(e.target.value)}
                className="w-full rounded-xl border p-3 text-nota outline-none focus:border-primary"
              />
              {nuovoCommento.trim() && (
                <button
                  type="button"
                  data-testid="scheda-commento-invia"
                  onClick={() => void commenta()}
                  className="mt-2 rounded-lg bg-primary px-3 py-1.5 text-[14px] font-semibold text-primary-foreground"
                >
                  Commenta
                </button>
              )}
              <ul className="mt-3 space-y-3" data-testid="scheda-commenti">
                {commenti.map((m) => (
                  <li key={m.id} className="flex gap-2.5" data-testid={`scheda-commento-${m.id}`}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-violet-600 text-[13px] font-bold text-primary-foreground">
                      {(m.autore || "?").slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold text-foreground">
                        {m.autore || "Qualcuno"}
                      </span>
                      <span className="block whitespace-pre-wrap text-nota text-foreground">
                        {m.testo}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* ── COLONNA DESTRA: quello che alla scheda si AGGIUNGE ── */}
          <div className="space-y-3">
            <div>
              <button
                type="button"
                data-testid="scheda-etichette"
                disabled={!puoScrivere}
                onClick={() => setApreEtichette((v) => !v)}
                className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-[14px] font-semibold text-foreground hover:bg-muted"
              >
                <Tag className="size-4" /> Etichette
              </button>
              {apreEtichette && (
                <div className="mt-2 space-y-1 rounded-lg border p-2">
                  {ETICHETTE.map((e) => {
                    const attiva = etichette.includes(e.id);
                    return (
                      <button
                        key={e.id}
                        type="button"
                        data-testid={`scheda-etichetta-scegli-${e.id}`}
                        aria-pressed={attiva}
                        onClick={() => {
                          const next = commutaEtichetta(etichette, e.id);
                          setEtichette(next);
                          void salva({ etichette: next });
                        }}
                        className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[14px] font-semibold hover:bg-muted"
                      >
                        <span
                          className="size-4 rounded"
                          style={{ background: e.bg }}
                          aria-hidden="true"
                        />
                        <span className="flex-1 text-foreground">{e.nome}</span>
                        {attiva && <Check className="size-4 text-emerald-600" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── COLLEGA UN PROGETTO (31/7) ──
                Una scheda-appunto diventa una scheda-progetto senza rifarla:
                chi ha gia' scritto descrizione, spunte e commenti non deve
                ricominciare da capo per aggiungerci il disegno. */}
            <div>
              <button
                type="button"
                data-testid="scheda-progetto"
                disabled={!puoScrivere}
                onClick={() => setApreProgetti((v) => !v)}
                className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-[14px] font-semibold text-foreground hover:bg-muted disabled:opacity-50"
              >
                <Layers className="size-4" />
                {carta.projectId ? "Cambia progetto" : "Collega un progetto"}
              </button>
              {apreProgetti && (
                <ProjectPicker
                  giaDentro={[]}
                  onChiudi={() => setApreProgetti(false)}
                  onScegli={(pr) => {
                    setApreProgetti(false);
                    void salva({ projectId: pr.id });
                  }}
                />
              )}
              {carta.projectId && puoScrivere && (
                <button
                  type="button"
                  data-testid="scheda-scollega"
                  onClick={() => void salva({ projectId: null })}
                  className="mt-1.5 text-[13px] font-semibold text-muted-foreground hover:text-rose-600"
                >
                  Scollega il progetto
                </button>
              )}
            </div>

            {/* ── CHI SE NE OCCUPA (v30) ── */}
            <div>
              <button
                type="button"
                data-testid="scheda-membri"
                disabled={!puoScrivere || membri.length === 0}
                onClick={() => setApreMembri((v) => !v)}
                className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-[14px] font-semibold text-foreground hover:bg-muted disabled:opacity-50"
              >
                <UserPlus className="size-4" /> Chi se ne occupa
              </button>
              {apreMembri && (
                <div className="mt-2 space-y-1 rounded-lg border p-2">
                  {membri.map((m) => {
                    const attivo = assegnati.includes(m.userId);
                    return (
                      <button
                        key={m.userId}
                        type="button"
                        data-testid={`scheda-membro-scegli-${m.userId}`}
                        aria-pressed={attivo}
                        onClick={() => {
                          const next = commutaAssegnato(assegnati, m.userId);
                          // Se il massimo e' raggiunto la lista non cambia: si
                          // dice, invece di non far succedere niente.
                          if (next === assegnati) {
                            setEsitoAvviso(`Al massimo ${MAX_ASSEGNATI} persone`);
                            return;
                          }
                          setAssegnati(next);
                          void salva({ assegnati: next });
                        }}
                        className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[14px] hover:bg-muted"
                      >
                        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-violet-600 text-[11px] font-bold text-primary-foreground">
                          {iniziali(m.nome ?? "", m.email ?? "")}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                          {m.nome || m.email || "Senza nome"}
                        </span>
                        {attivo && <Check className="size-4 text-emerald-600" />}
                      </button>
                    );
                  })}
                </div>
              )}
              {assegnati.length > 0 && (
                <>
                  <div className="mt-2 flex flex-wrap gap-1" data-testid="scheda-assegnati">
                    {assegnati.map((idp) => {
                      const m = membri.find((x) => x.userId === idp);
                      if (!m) return null;
                      return (
                        <span
                          key={idp}
                          data-testid={`scheda-assegnato-${idp}`}
                          title={m.nome || m.email || "Senza nome"}
                          className="grid size-7 place-items-center rounded-full bg-violet-600 text-[11.5px] font-bold text-primary-foreground"
                        >
                          {iniziali(m.nome ?? "", m.email ?? "")}
                        </span>
                      );
                    })}
                  </div>
                  {puoScrivere && (
                    <button
                      type="button"
                      data-testid="scheda-avvisa"
                      disabled={mandando || !puoAvvisare(assegnati, avvisatoIl ? new Date(avvisatoIl) : null, adesso ?? 0)}
                      onClick={() => void avvisa()}
                      className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-[14px] font-semibold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
                    >
                      <Send className="size-4" />
                      {mandando ? "Mando…" : "Avvisa per email"}
                    </button>
                  )}
                </>
              )}
              {esitoAvviso && (
                <p data-testid="scheda-avviso-esito" className="mt-1.5 text-[13px] text-muted-foreground">
                  {esitoAvviso}
                </p>
              )}
            </div>

            <label className="block">
              <span className="mb-1 flex items-center gap-2 text-[14px] font-semibold text-foreground">
                <CalendarDays className="size-4" /> Scadenza
              </span>
              <input
                type="date"
                data-testid="scheda-scadenza"
                value={scadenza}
                disabled={!puoScrivere}
                onChange={(e) => {
                  setScadenza(e.target.value);
                  void salva({ scadenza: e.target.value || null });
                }}
                className="w-full rounded-lg border px-3 py-2 text-[14px] outline-none focus:border-primary"
              />
            </label>

            <div>
              <span className="mb-1 block text-[14px] font-semibold text-foreground">
                Colore della scheda
              </span>
              <div className="flex flex-wrap gap-1.5" data-testid="scheda-colori">
                {["", ...ETICHETTE.map((e) => e.id)].map((id) => (
                  <button
                    key={id || "nessuno"}
                    type="button"
                    data-testid={`scheda-colore-${id || "nessuno"}`}
                    aria-pressed={colore === id}
                    disabled={!puoScrivere}
                    title={id ? etichettaPerId(id)?.nome : "Nessun colore"}
                    onClick={() => {
                      setColore(id);
                      void salva({ colore: id || null });
                    }}
                    className={cn(
                      "size-7 rounded-lg border-2 transition",
                      colore === id ? "border-slate-900" : "border-transparent",
                    )}
                    style={{
                      background: id ? etichettaPerId(id)?.bg : "#e2e8f0",
                    }}
                  />
                ))}
              </div>
            </div>

            {carta.projectId && (
              <a
                href={`/editor/${carta.projectId}`}
                data-testid="scheda-apri-progetto"
                className="block rounded-lg border px-3 py-2 text-center text-[14px] font-semibold text-marchio-testo hover:bg-primary/5"
              >
                Apri il progetto
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
