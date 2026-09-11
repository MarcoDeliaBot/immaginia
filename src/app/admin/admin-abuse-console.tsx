"use client";

// ─────────────────────────────────────────────────────────────────────────────
// CONSOLE ANTIFRODE (blocco 3 della coda autonoma, 24/7).
//
// Mostra la coda degli account con segnali anomali, spiega **perché** ognuno è
// lì e permette la decisione umana: confermato oppure falso positivo. Nessun
// account viene bloccato da qui — la console fa vedere e imparare, non punisce.
//
// Un falso positivo non sparisce e basta: alza l'asticella per quell'account,
// così l'insegnante con trenta studenti che mettono like non torna in coda
// ogni giorno.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, RefreshCw, Gauge } from "lucide-react";

import { AdminBlocco } from "./admin-blocco";

import { adminHeaders } from "./admin-types";

type AbuseLevel = "ok" | "watch" | "suspect";

interface AbuseEntry {
  userId: string;
  name: string | null;
  email: string | null;
  handle: string | null;
  accountAgeHours: number;
  verdict: { level: AbuseLevel; score: number; reasons: string[] };
  falsePositives: number;
  lastReview: { outcome: string; note: string | null; at: string } | null;
}

interface StatoModerazione {
  bloccato: boolean;
  azione: "limita" | "sospendi" | "riabilita" | null;
  motivo: string | null;
  fino: string | null;
  attoreId: string | null;
  daQuando: string | null;
}

interface AbuseResponse {
  available: boolean;
  entries: AbuseEntry[];
  counts: { suspect: number; watch: number; reviewed: number };
  moderazione?: Record<string, StatoModerazione>;
  rateLimit: { store: string; distributed: boolean; note: string; modalita: string; condiviso: boolean };
}

const LEVEL_STYLE: Record<AbuseLevel, string> = {
  suspect: "border-adm-guasto-bordo bg-adm-guasto-soft text-adm-guasto",
  watch: "border-adm-allerta-bordo bg-adm-allerta-soft text-adm-allerta",
  ok: "border-adm-bordo bg-adm-surface-2 text-adm-muted",
};

const LEVEL_LABEL: Record<AbuseLevel, string> = {
  suspect: "Sospetto",
  watch: "Da guardare",
  ok: "Regolare",
};

export const AdminAbuseConsole = ({ adminKey }: { adminKey: string }) => {
  const [data, setData] = useState<AbuseResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyUser, setBusyUser] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/admin/abuse", {
        headers: adminHeaders(adminKey),
      });
      if (!response.ok) {
        setData(null);
        return;
      }
      setData(await response.json());
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [adminKey]);

  useEffect(() => {
    void load();
  }, [load]);

  const review = async (userId: string, outcome: "confirmed" | "false-positive") => {
    setBusyUser(userId);
    setMessage("");
    try {
      const response = await fetch("/api/admin/abuse/review", {
        method: "POST",
        headers: adminHeaders(adminKey, true),
        body: JSON.stringify({ userId, outcome }),
      });
      const body = await response.json().catch(() => ({ ok: false }));
      if (body?.ok) {
        setMessage(
          outcome === "false-positive"
            ? "Registrato come falso positivo: la soglia per questo account si alza."
            : "Segnalazione confermata.",
        );
        await load();
      } else {
        setMessage(body?.error ?? "Non è stato possibile registrare la decisione.");
      }
    } catch {
      setMessage("Errore di rete: riprova.");
    } finally {
      setBusyUser(null);
    }
  };

  // ⚠️ L'AZIONE VERA (31/7, voce 2). Il confine sta nel modulo del server: ogni
  // azione è reversibile e lascia scritto chi l'ha presa. Qui si chiede
  // conferma, perché limitare qualcuno è la cosa più vicina a cacciarlo che
  // questo pannello sappia fare, e un clic per sbaglio esiste.
  const modera = async (
    userId: string,
    azione: "limita" | "sospendi" | "riabilita",
    giorni?: number,
  ) => {
    if (azione !== "riabilita") {
      const quanto = azione === "sospendi" ? ` per ${giorni} giorni` : "";
      const conferma = window.confirm(
        `Limitare questo account${quanto}? Non potrà più pubblicare né commentare finché non lo riabiliti.`,
      );
      if (!conferma) return;
    }
    const motivo = window.prompt("Perché? (resta scritto, e si legge nello storico)") ?? "";
    setBusyUser(userId);
    setMessage("");
    try {
      const response = await fetch("/api/admin/abuse/moderazione", {
        method: "POST",
        headers: adminHeaders(adminKey, true),
        body: JSON.stringify({ userId, azione, motivo: motivo.trim() || undefined, giorni }),
      });
      const body = await response.json().catch(() => ({ ok: false }));
      if (body?.ok) {
        setMessage(
          azione === "riabilita"
            ? "Account riabilitato: può di nuovo pubblicare e commentare."
            : "Account limitato: non può più pubblicare né commentare.",
        );
        await load();
      } else {
        setMessage(body?.error ?? "Non è stato possibile applicare l'azione.");
      }
    } catch {
      setMessage("Errore di rete: riprova.");
    } finally {
      setBusyUser(null);
    }
  };

  return (
    <AdminBlocco
      testId="admin-abuse-console"
      titolo="Antifrode e moderazione"
      {...(data && !data.available
        ? {
            // ⚠️ ZERO CHE NON E' UNA NOTIZIA BUONA (2/8, secondo giro). Se la
            // migrazione `abuse_review` non e' passata, la coda non esiste: il
            // pallino resta spento e da fuori «nessuno da guardare» e «non so
            // guardare» si leggono uguali. La spiegazione sale nel sottotitolo,
            // che e' la parte che si vede a blocco chiuso.
            sottotitolo: "⚠ Coda non disponibile: manca la migrazione (abuse_review).",
          }
        : {
            sottotitolo: "La coda spiega i segnali e registra la tua decisione. Tutto si annulla.",
          })}
      // ⚠️ NON `entries.length` (difetto trovato in revisione, 2/8). La coda
      // contiene ANCHE i casi gia' decisi — `counts.reviewed` li conta proprio
      // da li' dentro. Un pallino ambra dice «questi aspettano te», e con
      // `entries.length` non sarebbe mai tornato a zero: avresti deciso tutto e
      // lui avrebbe continuato a chiamarti. Un numero che non si azzera smette
      // di essere letto, ed e' peggio di nessun numero.
      conteggio={
        data?.available ? data.entries.filter((e) => e.lastReview === null).length : null
      }
      tono="attesa"
    >
      <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-1">
        <p className="max-w-prose text-[14px] text-adm-muted">
          Dal 31/7 si può limitare davvero un account: ogni azione si annulla e
          resta scritto chi l&apos;ha presa.
        </p>
        <button
          type="button"
          data-testid="abuse-refresh"
          onClick={() => void load()}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-[14px] font-medium transition hover:bg-adm-surface-2"
        >
          <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          Aggiorna
        </button>
      </div>

      {data?.rateLimit && (
        <p
          data-testid="abuse-rate-limit"
          className="flex flex-wrap items-center gap-2 rounded-xl border bg-adm-surface-2 px-4 py-3 text-[14px] text-adm-muted"
        >
          <Gauge className="size-4 text-adm-muted" aria-hidden="true" />
          <span>
            Limitatore: <b>{data.rateLimit.store}</b>
            {data.rateLimit.distributed ? " (condiviso)" : " (per istanza)"}
            · Modalità freni condivisi: <b>{data.rateLimit.modalita}</b>{data.rateLimit.condiviso ? "" : " (conteggio per istanza)"}
          </span>
          <span className="text-adm-muted">{data.rateLimit.note}</span>
        </p>
      )}

      {message && (
        <p data-testid="abuse-message" className="text-[14px] font-medium text-adm-fg">
          {message}
        </p>
      )}

      {!data?.available ? (
        <p className="rounded-xl border border-dashed bg-adm-surface-2 px-4 py-3 text-[14px] text-adm-muted">
          Coda non disponibile: esegui la migrazione (<code>abuse_review</code>)
          e riprova.
        </p>
      ) : data.entries.length === 0 ? (
        <p
          data-testid="abuse-empty"
          className="flex items-center gap-2 rounded-xl border border-adm-ok-bordo bg-adm-ok-soft px-4 py-3 text-[14px] text-adm-ok"
        >
          <ShieldCheck className="size-4" aria-hidden="true" />
          Nessun segnale anomalo negli ultimi 7 giorni.
        </p>
      ) : (
        <>
          <p className="text-[14px] text-adm-muted">
            {data.counts.suspect} sospetti · {data.counts.watch} da guardare ·{" "}
            {data.counts.reviewed} già revisionati
          </p>
          <ul data-testid="abuse-queue" className="space-y-3">
            {data.entries.map((entry) => (
              <li
                key={entry.userId}
                data-testid={`abuse-entry-${entry.userId}`}
                className={`rounded-xl border p-4 ${LEVEL_STYLE[entry.verdict.level]}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {entry.name ?? entry.email ?? entry.userId}
                      {entry.handle && (
                        <span className="ml-2 font-normal opacity-75">@{entry.handle}</span>
                      )}
                    </p>
                    <p className="text-[13px] opacity-80">
                      {LEVEL_LABEL[entry.verdict.level]} · punteggio{" "}
                      <b className="tabular-nums">{entry.verdict.score}</b> · account da{" "}
                      {Math.round(entry.accountAgeHours)} ore
                      {entry.falsePositives > 0 && (
                        <> · {entry.falsePositives} assoluzioni precedenti</>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      data-testid={`abuse-confirm-${entry.userId}`}
                      disabled={busyUser === entry.userId}
                      onClick={() => void review(entry.userId, "confirmed")}
                      className="min-h-11 rounded-xl border border-adm-guasto-bordo bg-adm-surface px-3 text-[14px] font-semibold text-adm-guasto transition hover:bg-adm-guasto-soft disabled:opacity-50"
                    >
                      Confermo
                    </button>
                    <button
                      type="button"
                      data-testid={`abuse-dismiss-${entry.userId}`}
                      disabled={busyUser === entry.userId}
                      onClick={() => void review(entry.userId, "false-positive")}
                      className="min-h-11 rounded-xl border border-adm-ok-bordo bg-adm-surface px-3 text-[14px] font-semibold text-adm-ok transition hover:bg-adm-ok-soft disabled:opacity-50"
                    >
                      Falso positivo
                    </button>
                  </div>
                </div>
                {(() => {
                  // Chi è già limitato non si limita di nuovo: si riabilita.
                  // Offrire l'azione sbagliata è il modo più veloce per far
                  // premere un pulsante che non fa niente.
                  const stato = data.moderazione?.[entry.userId];
                  return stato?.bloccato ? (
                    <div
                      data-testid={`abuse-stato-${entry.userId}`}
                      className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-adm-guasto-bordo bg-adm-guasto-soft px-3 py-2 text-[14px] text-adm-guasto"
                    >
                      <span className="font-semibold">
                        {stato.azione === "sospendi" ? "Sospeso" : "Limitato"}
                      </span>
                      {stato.fino && (
                        <span>fino al {new Date(stato.fino).toLocaleDateString("it-IT")}</span>
                      )}
                      {stato.motivo && <span className="opacity-80">· {stato.motivo}</span>}
                      <button
                        type="button"
                        data-testid={`abuse-riabilita-${entry.userId}`}
                        disabled={busyUser === entry.userId}
                        onClick={() => void modera(entry.userId, "riabilita")}
                        className="ml-auto min-h-11 rounded-xl border border-adm-ok-bordo bg-adm-surface px-3 text-[14px] font-semibold text-adm-ok transition hover:bg-adm-ok-soft disabled:opacity-50"
                      >
                        Riabilita
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        data-testid={`abuse-limita-${entry.userId}`}
                        disabled={busyUser === entry.userId}
                        onClick={() => void modera(entry.userId, "limita")}
                        className="min-h-11 rounded-xl border border-adm-guasto-bordo bg-adm-surface px-3 text-[14px] font-semibold text-adm-guasto transition hover:bg-adm-guasto-soft disabled:opacity-50"
                      >
                        Limita
                      </button>
                      <button
                        type="button"
                        data-testid={`abuse-sospendi-${entry.userId}`}
                        disabled={busyUser === entry.userId}
                        onClick={() => void modera(entry.userId, "sospendi", 7)}
                        className="min-h-11 rounded-xl border border-adm-allerta-bordo bg-adm-surface px-3 text-[14px] font-semibold text-adm-allerta transition hover:bg-adm-allerta-soft disabled:opacity-50"
                      >
                        Sospendi 7 giorni
                      </button>
                    </div>
                  );
                })()}
                <ul className="mt-3 space-y-1 text-[14px]">
                  {entry.verdict.reasons.map((reason) => (
                    <li key={reason} className="flex gap-2">
                      <span aria-hidden="true">·</span>
                      <span>{reason}</span>
                    </li>
                  ))}
                </ul>
                {entry.lastReview && (
                  <p className="mt-2 text-[13px] opacity-80">
                    Ultima decisione:{" "}
                    {entry.lastReview.outcome === "false-positive"
                      ? "falso positivo"
                      : "confermata"}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
    </AdminBlocco>
  );
};
