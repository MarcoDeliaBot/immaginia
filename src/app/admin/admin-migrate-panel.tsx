"use client";

// ─────────────────────────────────────────────────────────────────────────────
// MIGRAZIONE DATABASE — pulsante nel pannello Admin (24/7).
//
// Perché esiste: la chiave della migrazione viaggia SOLO nell'intestazione
// `x-admin-key`. Aprire `/api/admin/migrate?key=…` dal browser risponde
// sempre 401, perché la query string non viene nemmeno letta — un dettaglio
// che è già costato un tentativo a vuoto. Qui il pannello usa la chiave che
// ha già in memoria: niente curl, niente chiave da ricordare.
//
// La migrazione è idempotente: rilanciarla non fa danni e non tocca i dati.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useState } from "react";
import { Database, RefreshCw } from "lucide-react";

import { adminHeaders } from "./admin-types";

interface MigrateResult {
  ok: boolean;
  tables?: string[];
  error?: string;
}

export const AdminMigratePanel = ({ adminKey }: { adminKey: string }) => {
  const [result, setResult] = useState<MigrateResult | null>(null);
  const [busy, setBusy] = useState(false);

  const run = useCallback(async () => {
    setBusy(true);
    setResult(null);
    try {
      const response = await fetch("/api/admin/migrate", {
        headers: adminHeaders(adminKey),
      });
      const body: MigrateResult = await response
        .json()
        .catch(() => ({ ok: false, error: "risposta non leggibile" }));
      setResult(
        response.status === 401
          ? {
              ok: false,
              error:
                "chiave non valida: la migrazione richiede ADMIN_SETUP_KEY — essere superuser non basta",
            }
          : body,
      );
    } catch (error) {
      setResult({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setBusy(false);
    }
  }, [adminKey]);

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
            onClick={() => void run()}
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

        {result && (
          <div
            data-testid="migrate-result"
            className={`mt-5 rounded-xl border p-5 ${
              result.ok
                ? "border-emerald-300 bg-emerald-50"
                : "border-red-300 bg-red-50"
            }`}
          >
            <p
              className={`text-[18px] font-bold ${
                result.ok ? "text-emerald-800" : "text-red-800"
              }`}
            >
              {result.ok
                ? `Migrazione eseguita · ${result.tables?.length ?? 0} tabelle verificate`
                : `Non riuscita: ${result.error ?? "errore sconosciuto"}`}
            </p>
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
