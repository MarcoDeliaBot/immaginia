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
import { CalendarDays, Check, MessageSquare, Tag, Trash2, X } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  COLORE_SCADENZA,
  ETICHETTE,
  MAX_COMMENTO,
  MAX_DESCRIZIONE,
  MAX_VOCE,
  avanzamento,
  commutaEtichetta,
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
  puoScrivere: boolean;
  onChiudi: () => void;
  /** Chiamata dopo ogni scrittura andata a buon fine: la bacheca si riallinea. */
  onCambiato: () => void;
}

const api = (boardId: string, coda: string) => `/api/boards/${boardId}${coda}`;

export const CardPanel = ({ boardId, carta, puoScrivere, onChiudi, onCambiato }: Props) => {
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
  const [nuovoCommento, setNuovoCommento] = useState("");
  const [apreEtichette, setApreEtichette] = useState(false);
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

  const togliVoce = async (voce: Voce) => {
    if (!puoScrivere) return;
    setVoci((prev) => prev.filter((v) => v.id !== voce.id));
    try {
      await fetch(api(boardId, `/carte/${carta.id}/voci/${voce.id}`), { method: "DELETE" });
    } catch {}
    onCambiato();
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
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 sm:p-8"
      data-testid="scheda-pannello"
      onPointerDown={(e) => {
        // Solo il velo chiude: un clic dentro il pannello che lo chiudesse
        // farebbe perdere quello che si sta scrivendo.
        if (e.target === e.currentTarget) onChiudi();
      }}
    >
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
        {/* ── la copertina colorata, se c'è ── */}
        {colore && (
          <div
            data-testid="scheda-copertina"
            className="h-12 rounded-t-2xl"
            style={{ background: etichettaPerId(colore)?.bg }}
          />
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
                ? "border-emerald-600 bg-emerald-600 text-white"
                : "border-slate-300 text-transparent hover:border-emerald-500",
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
              "min-w-0 flex-1 rounded-lg border border-transparent px-2 py-1 text-[21px] font-bold text-slate-900 outline-none",
              puoScrivere && "hover:border-slate-200 focus:border-primary",
              completata && "line-through decoration-2",
            )}
          />
          <button
            type="button"
            data-testid="scheda-chiudi"
            onClick={onChiudi}
            aria-label="Chiudi"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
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
              <h3 className="mb-1.5 text-[15px] font-bold text-slate-900">Descrizione</h3>
              <textarea
                data-testid="scheda-descrizione"
                rows={4}
                maxLength={MAX_DESCRIZIONE}
                disabled={!puoScrivere}
                value={descrizione}
                placeholder="Cosa c'è da fare, e cosa serve per farlo…"
                onChange={(e) => setDescrizione(e.target.value)}
                onBlur={() => descrizione !== carta.descrizione && salva({ descrizione })}
                className="w-full rounded-xl border p-3 text-[14.5px] leading-6 text-slate-800 outline-none focus:border-primary"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-baseline justify-between gap-3">
                <h3 className="text-[15px] font-bold text-slate-900">Da spuntare</h3>
                {barra.totale > 0 && (
                  <span data-testid="scheda-avanzamento" className="text-[13px] text-slate-500">
                    {barra.fatte}/{barra.totale} · {barra.perc}%
                  </span>
                )}
              </div>
              {barra.totale > 0 && (
                <div className="mb-2 h-2 overflow-hidden rounded-full bg-slate-200">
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
                    <span
                      className={cn(
                        "min-w-0 flex-1 text-[14.5px]",
                        v.fatta ? "text-slate-400 line-through" : "text-slate-800",
                      )}
                    >
                      {v.testo}
                    </span>
                    {puoScrivere && (
                      <button
                        type="button"
                        aria-label="Togli"
                        data-testid={`scheda-voce-togli-${v.id}`}
                        onClick={() => void togliVoce(v)}
                        className="rounded p-1 text-slate-400 opacity-0 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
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
                  className="mt-2 w-full rounded-lg border px-3 py-2 text-[14.5px] outline-none focus:border-primary"
                />
              )}
            </div>

            <div>
              <h3 className="mb-1.5 flex items-center gap-1.5 text-[15px] font-bold text-slate-900">
                <MessageSquare className="size-4" /> Commenti
              </h3>
              <textarea
                data-testid="scheda-commento-nuovo"
                rows={2}
                maxLength={MAX_COMMENTO}
                value={nuovoCommento}
                placeholder="Scrivi un commento…"
                onChange={(e) => setNuovoCommento(e.target.value)}
                className="w-full rounded-xl border p-3 text-[14.5px] outline-none focus:border-primary"
              />
              {nuovoCommento.trim() && (
                <button
                  type="button"
                  data-testid="scheda-commento-invia"
                  onClick={() => void commenta()}
                  className="mt-2 rounded-lg bg-primary px-3 py-1.5 text-[14px] font-semibold text-white"
                >
                  Commenta
                </button>
              )}
              <ul className="mt-3 space-y-3" data-testid="scheda-commenti">
                {commenti.map((m) => (
                  <li key={m.id} className="flex gap-2.5" data-testid={`scheda-commento-${m.id}`}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-violet-600 text-[13px] font-bold text-white">
                      {(m.autore || "?").slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14px] font-semibold text-slate-900">
                        {m.autore || "Qualcuno"}
                      </span>
                      <span className="block whitespace-pre-wrap text-[14.5px] text-slate-700">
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
                className="flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-[14px] font-semibold text-slate-700 hover:bg-slate-50"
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
                        className="flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-[14px] font-semibold hover:bg-slate-50"
                      >
                        <span
                          className="size-4 rounded"
                          style={{ background: e.bg }}
                          aria-hidden="true"
                        />
                        <span className="flex-1 text-slate-700">{e.nome}</span>
                        {attiva && <Check className="size-4 text-emerald-600" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <label className="block">
              <span className="mb-1 flex items-center gap-2 text-[14px] font-semibold text-slate-700">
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
              <span className="mb-1 block text-[14px] font-semibold text-slate-700">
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
                className="block rounded-lg border px-3 py-2 text-center text-[14px] font-semibold text-primary hover:bg-primary/5"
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
