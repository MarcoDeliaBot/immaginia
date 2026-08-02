"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LE PROPOSTE DELL'ASSISTENTE — LA PORTA (1/8, voci 20 e 21).
//
// Senza questa scheda le proposte si scriverebbero e resterebbero lì per
// sempre: è la «funzione senza porta», il difetto che in questo progetto è già
// costato tre volte. Qui si guardano e si decidono, ed è l'unico posto da cui
// una proposta può diventare una cosa vera.
//
// ── PERCHÉ SEMBRA UNA COSA IN SOSPESO, DI PROPOSITO ──
// Il riquadro è ambra e tratteggiato, come le bozze dei ticket, e ogni riga
// dice **«in attesa»**. Chi scorre di fretta deve capire senza leggere che
// nulla è ancora successo — altrimenti conclude che l'assistente ha già
// limitato quell'account, e va avanti.
//
// ── COSA NON C'È ──
// Nessun «approva tutte». Approvare in blocco è il modo più veloce per
// approvare senza guardare, e qui dentro ci sono limitazioni di account e mail
// a persone vere: la lentezza è la funzione.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useState } from "react";
import { Ban, Bell, Loader, ShieldQuestion, UserCog } from "lucide-react";

import { adminHeaders } from "./admin-types";

interface Proposta {
  id: string;
  tipo: "moderazione" | "ruolo" | "avviso";
  bersaglioId: string;
  azione: string;
  dati: Record<string, unknown> | null;
  motivo: string | null;
  propostaDa: string;
  createdAt: string | null;
  nome: string | null;
  handle: string | null;
}

const ICONA = {
  moderazione: Ban,
  ruolo: UserCog,
  avviso: Bell,
} as const;

const TITOLO: Record<Proposta["tipo"], (p: Proposta) => string> = {
  moderazione: (p) =>
    p.azione === "riabilita"
      ? "Riabilitare l'account"
      : p.azione === "sospendi"
        ? `Sospendere l'account${p.dati?.giorni ? ` per ${p.dati.giorni} giorni` : ""}`
        : "Limitare l'account",
  ruolo: (p) => `Cambiare il ruolo in «${p.azione}»`,
  avviso: (p) => `Mandare un avviso: «${String(p.dati?.oggetto ?? "")}»`,
};

export const AdminProposte = ({ adminKey }: { adminKey: string }) => {
  const [proposte, setProposte] = useState<Proposta[] | null>(null);
  const [occupata, setOccupata] = useState<string | null>(null);
  const [messaggio, setMessaggio] = useState("");

  const carica = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/proposte", { headers: adminHeaders(adminKey) });
      if (!r.ok) return setProposte([]);
      const body = await r.json();
      setProposte(Array.isArray(body?.data) ? body.data : []);
    } catch {
      setProposte([]);
    }
  }, [adminKey]);

  useEffect(() => {
    void carica();
  }, [carica]);

  const decidi = async (id: string, decisione: "approva" | "scarta") => {
    if (decisione === "approva" && !window.confirm("Approvare? L'azione parte adesso.")) {
      return;
    }
    setOccupata(id);
    setMessaggio("");
    try {
      const r = await fetch(`/api/admin/proposte/${id}`, {
        method: "POST",
        headers: adminHeaders(adminKey, true),
        body: JSON.stringify({ decisione }),
      });
      const body = await r.json().catch(() => ({ ok: false }));
      if (body?.ok) {
        setMessaggio(decisione === "approva" ? "Approvata: l'azione è partita." : "Scartata.");
      } else {
        // «gia-decisa» non è un errore di rete: è il lucchetto che ha fatto il
        // suo mestiere, e va detto con parole diverse o sembra un guasto.
        setMessaggio(
          body?.error === "gia-decisa"
            ? "Qualcun altro l'ha già decisa: niente è stato rifatto."
            : "Non è stato possibile applicarla. Riprova.",
        );
      }
      await carica();
    } catch {
      setMessaggio("Errore di rete: riprova.");
    } finally {
      setOccupata(null);
    }
  };

  // ⚠️ Trovato dalla prova in browser: decidendo l'ULTIMA proposta la scheda
  // spariva — e con lei l'unica frase che diceva se l'azione era partita. Chi
  // approva vedrebbe il pannello svuotarsi e non saprebbe se ha limitato un
  // account o se ha premuto a vuoto. Finché c'è un esito da raccontare, la
  // scheda resta.
  if (proposte !== null && proposte.length === 0 && !messaggio) return null;

  return (
    <section
      data-testid="admin-proposte"
      className="rounded-2xl border bg-white p-6 space-y-4"
    >
      <div>
        <h2 className="flex items-center gap-2 text-[19px] font-semibold text-slate-900">
          <ShieldQuestion className="size-5 text-amber-600" aria-hidden="true" />
          Proposte dell&apos;assistente
        </h2>
        <p className="mt-1 text-[14px] text-muted-foreground">
          Nessuna di queste è stata applicata: l&apos;assistente le ha solo
          preparate, e partono quando le confermi tu.
        </p>
      </div>

      {messaggio && (
        <p data-testid="proposte-messaggio" className="text-[14px] font-medium text-slate-800">
          {messaggio}
        </p>
      )}

      {proposte === null ? (
        <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
          <Loader className="size-4 animate-spin" aria-hidden="true" />
          Carico…
        </p>
      ) : proposte.length === 0 ? (
        <p data-testid="proposte-vuote" className="text-[14px] text-muted-foreground">
          Nessuna proposta in attesa.
        </p>
      ) : (
        <ul className="space-y-3">
          {proposte.map((p) => {
            const Icona = ICONA[p.tipo] ?? ShieldQuestion;
            return (
              <li
                key={p.id}
                data-testid={`proposta-${p.id}`}
                className="rounded-xl border border-dashed border-amber-400 bg-amber-50 p-4"
              >
                <p className="flex flex-wrap items-center gap-2 text-[13px] font-semibold uppercase tracking-wide text-amber-800">
                  <Icona className="size-4" aria-hidden="true" />
                  In attesa · non applicata
                </p>
                <p className="mt-2 text-[15px] font-semibold text-slate-900">
                  {TITOLO[p.tipo]?.(p) ?? p.azione}
                </p>
                <p className="text-[14px] text-slate-700">
                  {p.nome ?? p.bersaglioId}
                  {p.handle && <span className="ml-1 opacity-70">@{p.handle}</span>}
                </p>
                {p.motivo && (
                  <p className="mt-1 text-[14px] text-slate-700">
                    <b>Perché:</b> {p.motivo}
                  </p>
                )}
                {p.tipo === "avviso" && (
                  // Il testo si legge PRIMA di approvare: e' una mail a una
                  // persona vera, e non si richiama.
                  <p className="mt-2 whitespace-pre-wrap rounded-lg border bg-white p-3 text-[14px] text-slate-800">
                    {String(p.dati?.testo ?? "")}
                  </p>
                )}
                <p className="mt-2 text-[13px] text-muted-foreground">
                  Proposta da {p.propostaDa}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    data-testid={`proposta-approva-${p.id}`}
                    disabled={occupata === p.id}
                    onClick={() => void decidi(p.id, "approva")}
                    className="min-h-11 rounded-xl bg-slate-900 px-4 text-[14px] font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    Approva ed esegui
                  </button>
                  <button
                    type="button"
                    data-testid={`proposta-scarta-${p.id}`}
                    disabled={occupata === p.id}
                    onClick={() => void decidi(p.id, "scarta")}
                    className="min-h-11 rounded-xl border px-4 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Scarta
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
