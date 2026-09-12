"use client";

import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { enMemories } from "@/lib/i18n/en-memories";

registraDizionarioExtra(enMemories);

// ─────────────────────────────────────────────────────────────────────────────
// MEMORIES (voce 150, incarico 304) — la superficie delle raccolte.
//
// Il nucleo (`features/memories/modello-raccolte.ts`, PURO) ha le regole:
// raccolte PRIVATE ALLA NASCITA (condivisione: null nel tipo), condivisione
// OPT-IN con token, REVOCA che invalida il token, e l'owner-only sulle
// modifiche. Questa pagina le monta: elenco, creazione, condivisione e
// revoca — senza toccare una riga della logica pura.
//
// TRANCHE 0 (dichiarato): lo stato vive in localStorage del browser — la
// raccolta è privata per natura (non lascia il dispositivo). La persistenza
// lato server (le raccolte seguono l'account) è la tranche successiva e
// richiede un registro lato server: candidato voce 269/293, non questa
// lettera. Per lo stesso motivo il «condividi» di questa tranche espone il
// token e la revoca in locale; la condivisione remota a un ospite vero
// appartiene alla tranche con il registro.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";

import {
  accesso,
  apriCondivisione,
  nuovaRaccolta,
  revocaCondivisione,
  type Raccolta,
} from "@/features/memories/modello-raccolte";
import { useI18n } from "@/lib/i18n";

const CHIAVE_DEPOSITO = "immaginia.memories.v1";

interface Deposito {
  utente: string;
  raccolte: Raccolta[];
}

const depositoIniziale = (): Deposito => ({
  utente: "io-" + Math.random().toString(36).slice(2, 8),
  raccolte: [],
});

const carica = (): Deposito => {
  try {
    const grezzo = localStorage.getItem(CHIAVE_DEPOSITO);
    if (grezzo) {
      const letto = JSON.parse(grezzo) as Deposito;
      if (letto.utente && Array.isArray(letto.raccolte)) return letto;
    }
  } catch {
    /* deposito corrotto o assente: si riparte puliti */
  }
  return depositoIniziale();
};

export default function MemoriesPage() {
  const { t } = useI18n();
  const [deposito, setDeposito] = useState<Deposito | null>(null);
  const [titoloNuova, setTitoloNuova] = useState("");
  const [ricerca, setRicerca] = useState("");

  useEffect(() => {
    setDeposito(carica());
  }, []);

  const salva = (prossimo: Deposito) => {
    setDeposito(prossimo);
    try {
      localStorage.setItem(CHIAVE_DEPOSITO, JSON.stringify(prossimo));
    } catch {}
  };

  const crea = useCallback(() => {
    if (!deposito) return;
    const titolo = titoloNuova.trim();
    if (!titolo) return;
    salva({
      utente: deposito.utente,
      raccolte: [...deposito.raccolte, nuovaRaccolta(deposito.utente, titolo)],
    });
    setTitoloNuova("");
  }, [deposito, titoloNuova]);

  const condividi = (id: string) => {
    if (!deposito) return;
    salva({
      ...deposito,
      raccolte: deposito.raccolte.map((r) =>
        r.id === id ? apriCondivisione(r, deposito.utente) : r,
      ),
    });
  };

  const revoca = (id: string) => {
    if (!deposito) return;
    salva({
      ...deposito,
      raccolte: deposito.raccolte.map((r) =>
        r.id === id ? revocaCondivisione(r, deposito.utente) : r,
      ),
    });
  };

  if (!deposito) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <p className="text-sm text-muted-foreground">…</p>
      </main>
    );
  }

  const q = ricerca.trim().toLowerCase();
  const visibili = deposito.raccolte
    .filter((r) => !q || r.titolo.toLowerCase().includes(q))
    .sort((a, b) => b.elementi.length - a.elementi.length || a.titolo.localeCompare(b.titolo));

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-6">
      <h1 className="text-xl font-semibold">{t("memories.titolo")}</h1>

      <div className="flex items-center gap-2">
        <input
          value={titoloNuova}
          onChange={(e) => setTitoloNuova(e.target.value)}
          placeholder={t("memories.nuova")}
          className="flex-1 rounded-md border bg-card p-2 text-sm"
          data-testid="memories-nuova-titolo"
        />
        <button
          type="button"
          onClick={crea}
          disabled={!titoloNuova.trim()}
          data-testid="memories-crea"
          className="rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
        >
          {t("memories.nuova")}
        </button>
      </div>

      {visibili.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("memories.vuoto")}</p>
      ) : (
        <ul className="space-y-3">
          {visibili.map((r) => (
            <li key={r.id} className="rounded-md border p-3" data-testid="memories-raccolta">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{r.titolo}</span>
                <span className="text-muted-foreground text-xs">
                  {r.elementi.length} · {r.condivisione ? "condivisa" : "privata"}
                </span>
              </div>
              <div className="mt-2 flex gap-2">
                {!r.condivisione ? (
                  <button
                    type="button"
                    onClick={() => condividi(r.id)}
                    data-testid={`memories-condividi-${r.id}`}
                    className="rounded-md border px-3 py-1 text-sm hover:bg-primary/5"
                  >
                    {t("memories.condividi")}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => revoca(r.id)}
                    data-testid={`memories-revoca-${r.id}`}
                    className="rounded-md border px-3 py-1 text-sm hover:bg-destructive/10"
                  >
                    {t("memories.revoca")}
                  </button>
                )}
              </div>
              {r.condivisione && (
                <p className="mt-2 text-xs text-muted-foreground">
                  {t("memories.condividi")}: {r.condivisione.token}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {ricerca && (
        <p className="text-xs text-muted-foreground">
          {t("memories.titolo")}: {visibili.filter((r) => r.titolo.toLowerCase().includes(ricerca.toLowerCase())).length}
        </p>
      )}
    </main>
  );
}
