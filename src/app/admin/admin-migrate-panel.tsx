"use client";

// ─────────────────────────────────────────────────────────────────────────────
// MIGRAZIONE DATABASE — pulsante nel pannello Admin (24/7).
//
// Due difetti veri, trovati da Marco e corretti qui:
//
// 1. La chiave viaggia SOLO nell'intestazione `x-admin-key`: aprire
//    `/api/admin/migrate?key=…` dal browser risponde sempre 401, perché la
//    query string non viene nemmeno letta. Da qui il pulsante.
// 2. Chi entra nel pannello con la SESSIONE (superuser) non ha nessuna chiave
//    in memoria — e la schermata che la chiede compare soltanto a chi NON è
//    autenticato. Risultato: il pulsante era inutilizzabile proprio per il
//    proprietario. Ora, se la chiave manca o viene rifiutata, il riquadro la
//    chiede qui dentro e la ricorda per le volte successive.
//
// Perché la migrazione pretende comunque la chiave e non basta essere
// superuser: è il percorso di bootstrap. Deve funzionare anche quando il
// database è vuoto e nessun ruolo esiste ancora, quindi non può dipendere da
// un ruolo letto dal database.
//
// La migrazione è idempotente: rilanciarla non fa danni e non tocca i dati.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useState } from "react";
import { Database, KeyRound, RefreshCw } from "lucide-react";

import { KEY_STORAGE, adminHeaders } from "./admin-types";

interface MigrateResult {
  ok: boolean;
  tables?: string[];
  error?: string;
  /** true quando il 401 dipende dalla chiave: mostriamo il campo. */
  needsKey?: boolean;
}

export const AdminMigratePanel = ({ adminKey }: { adminKey: string }) => {
  const [result, setResult] = useState<MigrateResult | null>(null);
  const [busy, setBusy] = useState(false);
  // Chiave digitata qui dentro da chi è entrato con la sessione.
  const [typedKey, setTypedKey] = useState("");
  const [askKey, setAskKey] = useState(false);

  const run = useCallback(
    async (key: string) => {
      if (!key) {
        setAskKey(true);
        setResult({
          ok: false,
          needsKey: true,
          error:
            "Sei entrato con il tuo account, quindi il pannello non ha la chiave. Incollala qui sotto: la ricordo io per le prossime volte.",
        });
        return;
      }
      setBusy(true);
      setResult(null);
      try {
        const response = await fetch("/api/admin/migrate", {
          headers: adminHeaders(key),
        });
        const body: MigrateResult = await response
          .json()
          .catch(() => ({ ok: false, error: "risposta non leggibile" }));
        if (response.status === 401) {
          setAskKey(true);
          setResult({
            ok: false,
            needsKey: true,
            error:
              "Chiave rifiutata. È il valore di ADMIN_SETUP_KEY su Vercel → Settings → Environment Variables.",
          });
          return;
        }
        if (body.ok) {
          // funziona: ricordala, così anche il resto del pannello la usa
          try {
            localStorage.setItem(KEY_STORAGE, key);
          } catch {}
          setAskKey(false);
        }
        setResult(body);
      } catch (error) {
        setResult({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        });
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return (
    <section className="space-y-3" data-testid="admin-migrate">
      <h2 className="flex items-center gap-2 text-[20px] font-semibold text-slate-900">
        <Database className="size-5 text-primary" aria-hidden="true" />
        Migrazione database
      </h2>
      <div className="rounded-2xl border bg-white p-6 shadow-sm">
        <p className="text-[15px] leading-7 text-slate-600">
          Crea le tabelle e le colonne nuove dopo un rilascio. È{" "}
          <b>sicura e ripetibile</b>: se sono già presenti non fa nulla. Nessun
          dato viene modificato o cancellato.
        </p>
        <div className="mt-4">
          <button
            type="button"
            onClick={() => void run(typedKey.trim() || adminKey)}
            disabled={busy}
            data-testid="migrate-run"
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-5 text-[16px] font-semibold text-white disabled:opacity-50"
          >
            <RefreshCw
              aria-hidden="true"
              className={busy ? "size-4 animate-spin" : "size-4"}
            />
            {busy ? "Migrazione in corso…" : "Esegui la migrazione"}
          </button>
        </div>

        {askKey && (
          <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
            <label
              htmlFor="migrate-key"
              className="flex items-center gap-2 text-[15px] font-semibold text-amber-900"
            >
              <KeyRound className="size-4" aria-hidden="true" />
              Chiave di configurazione (ADMIN_SETUP_KEY)
            </label>
            <p className="mt-1 text-[14px] leading-6 text-amber-900">
              La trovi su Vercel → Settings → Environment Variables. Serve solo
              per la migrazione: è il percorso che deve funzionare anche a
              database vuoto, quindi non può fidarsi di un ruolo letto dal
              database.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                id="migrate-key"
                type="password"
                value={typedKey}
                onChange={(event) => setTypedKey(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void run(typedKey.trim());
                }}
                data-testid="migrate-key-input"
                placeholder="incolla qui la chiave"
                className="h-12 min-w-64 flex-1 rounded-xl border px-4 text-[16px] outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={() => void run(typedKey.trim())}
                disabled={busy || !typedKey.trim()}
                data-testid="migrate-with-key"
                className="h-12 rounded-xl bg-amber-600 px-5 text-[16px] font-semibold text-white disabled:opacity-50"
              >
                Esegui con questa chiave
              </button>
            </div>
          </div>
        )}

        {result && (
          <div
            data-testid="migrate-result"
            className={`mt-5 rounded-xl border p-5 ${
              result.ok
                ? "border-emerald-300 bg-emerald-50"
                : result.needsKey
                ? "border-amber-300 bg-amber-50"
                : "border-red-300 bg-red-50"
            }`}
          >
            <p
              className={`text-[18px] font-bold ${
                result.ok
                  ? "text-emerald-800"
                  : result.needsKey
                  ? "text-amber-900"
                  : "text-red-800"
              }`}
            >
              {result.ok
                ? `Migrazione eseguita · ${result.tables?.length ?? 0} tabelle verificate`
                : result.needsKey
                ? "Serve la chiave"
                : `Non riuscita: ${result.error ?? "errore sconosciuto"}`}
            </p>
            {!result.ok && result.needsKey && result.error && (
              <p className="mt-1 text-[15px] leading-6 text-amber-900">
                {result.error}
              </p>
            )}
            {result.ok && (
              <ul className="mt-3 flex flex-wrap gap-2">
                {(result.tables ?? []).map((table) => (
                  <li
                    key={table}
                    data-testid={`migrate-table-${table}`}
                    className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 font-mono text-[13px] text-emerald-900"
                  >
                    {table}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
