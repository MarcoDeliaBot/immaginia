"use client";

// ─────────────────────────────────────────────────────────────────────────────
// DIAGNOSTICA STORAGE — pannello Admin (23/7; estratto qui il 26/7).
//
// Due correzioni nate dalle segnalazioni di Marco:
//
// 1. Si chiamava «Diagnostica storage R2» e faceva credere che servisse
//    configurare Cloudflare R2. Non serve: lo storage di produzione sarà
//    SeaweedFS sul VPS, e le STORAGE_* sono lo standard S3, non qualcosa di
//    specifico di R2.
// 2. Mostrava un ❌ ROSSO per uno stato **previsto** (nessuno storage
//    configurato), contraddicendo il testo che diceva «oggi non devi
//    configurare niente». Un rosso su una cosa normale insegna a ignorare i
//    rossi. Ora gli esiti sono tre: verde funziona · grigio non ancora
//    configurato (previsto) · rosso configurato ma non risponde.
//
// Estratto da `page.tsx` per restituire subito le righe che gli avevo fatto
// crescere: il tetto del file torna sotto il valore di partenza.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useState } from "react";
import { Database, RefreshCw } from "lucide-react";

import { adminHeaders } from "./admin-types";

export const AdminStoragePanel = ({ adminKey }: { adminKey: string }) => {
  // La forma della risposta cambia col percorso (config assente, prova
  // fallita, prova riuscita): si legge quello che c'è, senza pretendere una
  // struttura fissa da un endpoint diagnostico.
  const [sh, setSh] = useState<any>(null);
  const [shBusy, setShBusy] = useState(false);

  const checkStorage = useCallback(async () => {
    setShBusy(true);
    setSh(null);
    try {
      const response = await fetch("/api/admin/storage-health", {
        headers: adminHeaders(adminKey),
      });
      const body = await response
        .json()
        .catch(() => ({ ok: false, error: "risposta non leggibile" }));
      setSh(body);
    } catch (error) {
      setSh({
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      });
    } finally {
      setShBusy(false);
    }
  }, [adminKey]);

  return (
    <section className="space-y-3" data-testid="admin-storage">
      <h2 className="flex items-center gap-2 text-[20px] font-semibold text-slate-900">
        <Database className="size-5 text-primary" />
        Diagnostica storage (S3)
      </h2>
      <div className="rounded-2xl border bg-white p-6 shadow-sm">
        <p className="text-[15px] text-slate-600">
          Prova <b>reale</b> sullo storage configurato: scrive un oggetto di
          test, lo rilegge e lo cancella. Vale per qualunque provider S3 —
          oggi nessuno, domani <b>SeaweedFS sul VPS</b>.
        </p>
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[14.5px] leading-6 text-amber-900">
          <b>Oggi non devi configurare niente.</b> Senza storage le miniature
          restano nel database e il sito funziona. La{" "}
          <code>STORAGE_SECRET_KEY</code> mancante conterrà il segreto di{" "}
          <b>SeaweedFS</b> al cutover, non una chiave Cloudflare R2.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void checkStorage()}
            disabled={shBusy}
            data-testid="sh-run"
            className="h-12 px-5 rounded-xl bg-primary text-white text-[16px] font-semibold disabled:opacity-50 inline-flex items-center gap-2"
          >
            <RefreshCw className={shBusy ? "size-4 animate-spin" : "size-4"} />
            {shBusy ? "Controllo in corso…" : "Esegui diagnosi storage"}
          </button>
        </div>

        {sh && (
          // Tre esiti, non due: verde funziona, ROSSO è un guasto vero
          // (storage configurato che non risponde), GRIGIO è lo stato
          // previsto di oggi — nessuno storage, miniature nel database.
          // Un rosso su uno stato normale insegna a ignorare i rossi.
          <div
            data-testid="sh-result"
            data-state={sh.ok ? "ok" : sh.pending ? "pending" : "error"}
            className={
              "mt-5 rounded-xl border p-5 " +
              (sh.ok
                ? "border-emerald-300 bg-emerald-50"
                : sh.pending
                  ? "border-slate-300 bg-slate-50"
                  : "border-red-300 bg-red-50")
            }
          >
            <p
              className={
                "text-[18px] font-bold " +
                (sh.ok
                  ? "text-emerald-800"
                  : sh.pending
                    ? "text-slate-700"
                    : "text-red-800")
              }
            >
              {sh.ok
                ? "✅ Storage funziona: scrittura, rilettura e cancellazione OK."
                : sh.pending
                  ? "⏳ Storage non ancora configurato — previsto, non è un guasto."
                  : "❌ Storage configurato ma la prova è fallita."}
            </p>
            {(sh.message || sh.error) && (
              <p className="mt-2 text-[15px] text-slate-700">
                {sh.error ? String(sh.error) : String(sh.message)}
              </p>
            )}

            {/* Una variabile FACOLTATIVA assente non è un errore: in
                rosso accanto a "chiavi indispensabili" faceva sembrare
                bloccante STORAGE_PUBLIC_URL (segnalato da Marco 24/7). */}
            {sh.present && (
              <div className="mt-4 flex flex-wrap gap-2">
                {Object.entries(sh.present).map(([k2, v]) => {
                  const optional = (sh.optional ?? ["region", "publicUrl"]).includes(k2);
                  return (
                    <span
                      key={k2}
                      className={
                        "rounded-lg px-2.5 py-1 text-[13px] font-medium " +
                        (v
                          ? "bg-emerald-100 text-emerald-800"
                          : optional
                          ? "bg-slate-100 text-slate-600"
                          : "bg-red-100 text-red-800")
                      }
                    >
                      {v ? "✓" : optional ? "–" : "✕"} {k2}
                      {!v && optional && (
                        <span className="ml-1 text-[12px] font-normal">
                          (facoltativa)
                        </span>
                      )}
                    </span>
                  );
                })}
              </div>
            )}

            <div className="mt-4 grid gap-1.5 text-[14px] text-slate-600">
              {sh.endpointHost && (
                <p>
                  Endpoint: <b className="text-slate-800">{sh.endpointHost}</b>
                </p>
              )}
              {sh.bucket && (
                <p>
                  Bucket: <b className="text-slate-800">{sh.bucket}</b>
                </p>
              )}
              {sh.region && (
                <p>
                  Regione: <b className="text-slate-800">{sh.region}</b>
                </p>
              )}
              {sh.steps && Object.keys(sh.steps).length > 0 && (
                <div className="mt-1">
                  {Object.entries(sh.steps).map(([k3, v]) => (
                    <p key={k3}>
                      {k3}: <b className="text-slate-800">{String(v)}</b>
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
