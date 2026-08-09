"use client";

import { useState } from "react";

import { NOME_PIANO, PIANI, type Piano } from "@/features/subscriptions/piani";

// ─────────────────────────────────────────────────────────────────────────────
// ASSEGNARE IL PIANO A UNA PERSONA (voce 66)
//
// ── PERCHÉ DUE PASSI E NON UN MENU SOLO ──
// Un `<select>` che scrive appena si tocca sarebbe più rapido e sbagliato: il
// motivo è **obbligatorio** (è ciò che rende leggibile il registro fra sei mesi)
// e un menu non può chiederlo. Quindi: si sceglie il piano, compare la riga con
// «perché» e la scadenza, si conferma. Due passi, ma nessuna assegnazione muta.
//
// ── «gratis» NON È UNA CANCELLAZIONE ──
// Togliere un regalo si fa assegnando `gratis`: la riga vecchia resta, con chi
// l'aveva dato e perché. Chi paga con Stripe non perde niente comunque, perché
// il risolutore prende il piano più alto fra le fonti.
//
// ⚠️ Testi ≥13px e campi ≥16px (regola 4): sotto i 16px iOS ingrandisce da solo
// il modulo al primo tocco, ed è un difetto già pagato da questo progetto.
// ─────────────────────────────────────────────────────────────────────────────

export interface PianoAssegnatoVista {
  piano: Piano;
  motivo: string | null;
  scadeIl: string | null;
}

interface Props {
  userId: string;
  /** L'assegnazione in vigore, se c'è. `null` = nessun regalo, piano naturale. */
  corrente: PianoAssegnatoVista | null;
  /** Torna `true` se la scrittura è riuscita. */
  onAssegna: (
    userId: string,
    piano: Piano,
    motivo: string,
    scadeIl: string | null,
  ) => Promise<boolean>;
}

const soloData = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export const AdminPianoCell = ({ userId, corrente, onAssegna }: Props) => {
  const [aperto, setAperto] = useState(false);
  const [piano, setPiano] = useState<Piano>(corrente?.piano ?? "gratis");
  const [motivo, setMotivo] = useState("");
  const [scade, setScade] = useState("");
  const [inCorso, setInCorso] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);

  const conferma = async () => {
    setErrore(null);
    if (motivo.trim().length < 3) {
      setErrore("Scrivi perché: fra sei mesi è l'unica risposta che resterà.");
      return;
    }
    setInCorso(true);
    // La data del campo è un giorno, non un istante: si assegna la fine di quel
    // giorno, altrimenti «scade il 3/11» toglierebbe il piano la notte del 2.
    const iso = scade ? new Date(`${scade}T23:59:59`).toISOString() : null;
    const ok = await onAssegna(userId, piano, motivo.trim(), iso);
    setInCorso(false);
    if (!ok) {
      setErrore("Non è stato salvato. Riprova.");
      return;
    }
    setAperto(false);
    setMotivo("");
  };

  if (!aperto) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-[13px] text-adm-fg" data-testid={`piano-attuale-${userId}`}>
          {corrente ? (
            <>
              <b>{NOME_PIANO[corrente.piano]}</b>
              {corrente.scadeIl ? (
                <span className="text-adm-muted"> · fino al {soloData(corrente.scadeIl)}</span>
              ) : null}
            </>
          ) : (
            <span className="text-adm-muted">nessuna assegnazione</span>
          )}
        </span>
        <button
          type="button"
          data-testid={`piano-cambia-${userId}`}
          onClick={() => setAperto(true)}
          className="rounded-lg border px-2 py-1 text-[13px] font-medium text-adm-muted hover:bg-adm-surface-2"
        >
          Cambia
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-adm-surface-2 p-2">
      <select
        value={piano}
        data-testid={`piano-select-${userId}`}
        onChange={(e) => setPiano(e.target.value as Piano)}
        className="rounded-lg border px-2 py-1 text-[16px] outline-none focus:border-adm-accento-testo"
      >
        {PIANI.map((p) => (
          <option key={p} value={p}>
            {NOME_PIANO[p]}
          </option>
        ))}
      </select>
      <input
        type="text"
        value={motivo}
        data-testid={`piano-motivo-${userId}`}
        onChange={(e) => setMotivo(e.target.value)}
        placeholder="Perché? (obbligatorio)"
        className="rounded-lg border px-2 py-1 text-[16px] outline-none focus:border-adm-accento-testo"
      />
      <label className="text-[13px] text-adm-muted">
        Fino al (vuoto = per sempre)
        <input
          type="date"
          value={scade}
          data-testid={`piano-scade-${userId}`}
          onChange={(e) => setScade(e.target.value)}
          className="mt-1 w-full rounded-lg border px-2 py-1 text-[16px] outline-none focus:border-adm-accento-testo"
        />
      </label>
      {errore && (
        <p className="text-[13px] font-medium text-adm-guasto" data-testid={`piano-errore-${userId}`}>
          {errore}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={inCorso}
          data-testid={`piano-conferma-${userId}`}
          onClick={() => void conferma()}
          className="rounded-lg bg-adm-accento px-3 py-1 text-[13px] font-semibold text-adm-su-accento disabled:opacity-60"
        >
          {inCorso ? "Salvo…" : "Assegna"}
        </button>
        <button
          type="button"
          onClick={() => {
            setAperto(false);
            setErrore(null);
          }}
          className="rounded-lg border px-3 py-1 text-[13px] font-medium text-adm-muted"
        >
          Annulla
        </button>
      </div>
    </div>
  );
};
