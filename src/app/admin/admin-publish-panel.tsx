"use client";

import { useCallback, useEffect, useState } from "react";
import { Clock3, Copy, ExternalLink, RefreshCw, Rocket, ShieldCheck } from "lucide-react";

import { adminHeaders } from "./admin-types";

interface Overview {
  schedule: { enabled: boolean; time: string; timezone: "Europe/Rome" };
  agent: {
    head: string;
    branch: string;
    clean: boolean;
    ahead: number;
    observedAt: string;
    vercelReady: boolean;
  } | null;
  agentOnline: boolean;
  paired: boolean;
  ready: { commit: string; active: boolean; reason: string | null };
  command: {
    id: string;
    kind: "preview" | "publish";
    commit: string;
    requestedAt: string;
  } | null;
  result: {
    kind: "preview" | "publish";
    commit: string;
    ok: boolean;
    message: string;
    completedAt: string;
    url?: string;
  } | null;
  online: {
    commit: string;
    commitBreve: string;
    versione: string;
    distribuitoIl: string;
    aggiornataTesto: string;
  } | null;
  inPreparazione: boolean | null;
}

const shortSha = (sha?: string) => (sha ? sha.slice(0, 8) : "—");
const dateTime = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("it-IT", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export const AdminPublishPanel = ({ adminKey }: { adminKey: string }) => {
  const [data, setData] = useState<Overview | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [time, setTime] = useState("23:00");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pairingToken, setPairingToken] = useState("");

  const read = useCallback(async (quiet = false) => {
    if (!quiet) setBusy("read");
    try {
      const response = await fetch("/api/admin/publish", {
        headers: adminHeaders(adminKey),
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body?.ok !== true) throw new Error(body?.error ?? "Lettura non riuscita.");
      if (
        !body.schedule ||
        typeof body.schedule.enabled !== "boolean" ||
        typeof body.schedule.time !== "string" ||
        !body.ready ||
        typeof body.ready.active !== "boolean"
      ) {
        throw new Error("Stato di pubblicazione non disponibile.");
      }
      setData(body as Overview);
      setEnabled(body.schedule.enabled);
      setTime(body.schedule.time);
    } catch (error) {
      if (!quiet) {
        setMessage({
          ok: false,
          text: error instanceof Error ? error.message : "Lettura non riuscita.",
        });
      }
    } finally {
      if (!quiet) setBusy("");
    }
  }, [adminKey]);

  useEffect(() => {
    void read();
    const timer = window.setInterval(() => void read(true), 30_000);
    return () => window.clearInterval(timer);
  }, [read]);

  const post = useCallback(async (path: string, body?: unknown, method = "POST") => {
    const response = await fetch(`/api/admin/publish${path}`, {
      method,
      headers: adminHeaders(adminKey, body !== undefined),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const parsed = await response.json().catch(() => ({}));
    if (!response.ok || parsed?.ok !== true) {
      throw new Error(parsed?.error ?? "Operazione non riuscita.");
    }
    return parsed;
  }, [adminKey]);

  const act = useCallback(async (name: string, operation: () => Promise<unknown>, okText: string) => {
    setBusy(name);
    setMessage(null);
    try {
      await operation();
      setMessage({ ok: true, text: okText });
      await read(true);
    } catch (error) {
      setMessage({
        ok: false,
        text: error instanceof Error ? error.message : "Operazione non riuscita.",
      });
    } finally {
      setBusy("");
    }
  }, [read]);

  const createPairing = useCallback(async () => {
    await act(
      "pairing",
      async () => {
        const result = await post("/pairing");
        setPairingToken(String(result.token ?? ""));
      },
      "Codice creato. Copialo ora: dopo aver chiuso la pagina non verrà mostrato di nuovo.",
    );
  }, [act, post]);

  const agent = data?.agent;
  const pending = data?.command;

  return (
    <section data-testid="admin-publish" className="adm-pannello">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[18px] font-bold text-adm-fg">
            <Rocket className="size-5 text-adm-accento-testo" aria-hidden="true" />
            Pubblicazione da Linux
          </h2>
          <p className="mt-2 max-w-3xl text-[15px] leading-6 text-adm-muted">
            L&apos;anteprima non tocca GitHub né il sito pubblico. La pubblicazione
            ufficiale esegue invece tutti i controlli, il backup, il push su GitHub
            e poi il deploy Vercel.
          </p>
        </div>
        <button
          type="button"
          aria-label="Aggiorna lo stato di pubblicazione"
          disabled={busy !== ""}
          onClick={() => void read()}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-[15px] font-semibold text-adm-fg disabled:opacity-50"
        >
          <RefreshCw className={`size-4 ${busy === "read" ? "animate-spin" : ""}`} aria-hidden="true" />
          Aggiorna
        </button>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Status label="Linux" value={data?.agentOnline ? "collegato" : "non collegato"} ok={data?.agentOnline === true} />
        <Status label="Checkout" value={agent?.clean && agent.branch === "main" ? "pulito · main" : "da controllare"} ok={Boolean(agent?.clean && agent.branch === "main")} />
        <Status label="Commit Linux" value={`${shortSha(agent?.head)} · ${agent?.ahead ?? 0} avanti`} ok={Boolean(agent?.head)} />
        <Status label="Vercel Linux" value={agent?.vercelReady ? "pronto" : "da collegare"} ok={agent?.vercelReady === true} />
        {/*
          La ricevuta di deploy (voce 137): «Versione online» viene SOLO dalla
          build che serve le richieste. Se la ricevuta manca si scrive «non
          disponibile» — il commit del checkout Linux non può prendere il suo
          posto, nemmeno quando coincide, perché il giorno in cui coincidesse
          per caso sarebbe indistinguibile da un pannello che mente.
        */}
        <Status
          label="Versione online"
          value={data?.online ? `${data.online.versione} · ${data.online.commitBreve}` : "non disponibile"}
          ok={Boolean(data?.online)}
        />
        <Status label="Ultimo aggiornamento" value={data?.online?.aggiornataTesto ?? "—"} ok={Boolean(data?.online)} />
        <Status
          label="In preparazione"
          value={
            data?.inPreparazione === null
              ? "sconosciuto"
              : data?.inPreparazione
                ? "sì, modifiche non pubblicate"
                : "no, tutto pubblicato"
          }
          ok={data?.inPreparazione === false}
        />
      </div>

      <div className="mt-5 rounded-xl border p-4">
        <h3 className="flex items-center gap-2 text-[16px] font-bold text-adm-fg">
          <Clock3 className="size-5 text-adm-accento-testo" aria-hidden="true" />
          Orario automatico
        </h3>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="flex min-h-[44px] items-center gap-3 rounded-xl border px-3 py-2 text-[15px] font-semibold text-adm-fg">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(event) => setEnabled(event.target.checked)}
              className="size-5"
            />
            Pubblicazione automatica attiva
          </label>
          <label className="text-[14.5px] font-semibold text-adm-fg">
            Ora italiana
            <input
              type="time"
              step={300}
              value={time}
              onChange={(event) => setTime(event.target.value)}
              className="mt-1 block min-h-[44px] rounded-xl border px-3 text-[16px] text-adm-fg"
            />
          </label>
          <button
            type="button"
            disabled={busy !== "" || !/^([01]\d|2[0-3]):(?:[0-5]0|[0-5]5)$/.test(time)}
            onClick={() => void act("schedule", () => post("/schedule", { enabled, time }), "Orario salvato.")}
            className="inline-flex min-h-[44px] items-center rounded-xl bg-adm-accento px-4 py-2.5 text-[15px] font-semibold text-adm-su-accento disabled:opacity-50"
          >
            Salva orario
          </button>
        </div>
        <p className="mt-2 text-[14px] leading-5 text-adm-muted">
          All&apos;ora scelta pubblica soltanto se il commit mostrato qui è ancora
          esattamente quello segnato PRONTO. Se il codice cambia, PRONTO scade.
        </p>
      </div>

      <div className="mt-5 rounded-xl border p-4">
        <h3 className="flex items-center gap-2 text-[16px] font-bold text-adm-fg">
          <ShieldCheck className="size-5 text-adm-accento-testo" aria-hidden="true" />
          Via libera: PRONTO
        </h3>
        <p className={`mt-2 text-[15px] ${data?.ready.active ? "text-adm-ok" : "text-adm-muted"}`}>
          {data?.ready.active
            ? `PRONTO per il commit ${shortSha(data.ready.commit)}.`
            : data?.ready.reason ?? "Stato non disponibile."}
        </p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy !== "" || !data?.agentOnline || !agent?.clean || agent?.ahead === 0}
            onClick={() => void act("ready", () => post("/ready", { ready: true }), "Commit segnato PRONTO.")}
            className="inline-flex min-h-[44px] items-center rounded-xl bg-adm-accento px-4 py-2.5 text-[15px] font-semibold text-adm-su-accento disabled:opacity-50"
          >
            Segna questo commit PRONTO
          </button>
          <button
            type="button"
            disabled={busy !== "" || !data?.ready.commit}
            onClick={() => void act("not-ready", () => post("/ready", { ready: false }), "PRONTO rimosso.")}
            className="inline-flex min-h-[44px] items-center rounded-xl border px-4 py-2.5 text-[15px] font-semibold text-adm-fg disabled:opacity-50"
          >
            Togli PRONTO
          </button>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={busy !== "" || !data?.agentOnline || !agent?.clean || !agent?.vercelReady || Boolean(pending)}
          onClick={() => void act("preview", () => post("/command", { kind: "preview" }), "Anteprima richiesta al Linux.")}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2.5 text-[15px] font-semibold text-adm-fg disabled:opacity-50"
        >
          Crea anteprima
        </button>
        <button
          type="button"
          disabled={busy !== "" || !data?.ready.active || Boolean(pending)}
          onClick={() => void act("publish", () => post("/command", { kind: "publish" }), "Pubblicazione ufficiale richiesta al Linux.")}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-adm-accento px-4 py-2.5 text-[15px] font-semibold text-adm-su-accento disabled:opacity-50"
        >
          Pubblica adesso
        </button>
        {pending ? (
          <span role="status" className="self-center text-[14.5px] text-adm-muted">
            Comando {pending.kind === "preview" ? "anteprima" : "pubblicazione"} in attesa del Linux…
          </span>
        ) : null}
      </div>

      <div className="mt-5 rounded-xl border p-4 text-[14.5px] leading-6 text-adm-fg">
        <strong>Ultimo esito:</strong>{" "}
        {data?.result ? (
          <>
            <span className={data.result.ok ? "text-adm-ok" : "text-adm-guasto"}>
              {data.result.ok ? "riuscito" : "non riuscito"}
            </span>{" "}
            · {data.result.kind === "preview" ? "anteprima" : "pubblicazione"} · {shortSha(data.result.commit)} · {dateTime(data.result.completedAt)}
            <span className="block text-adm-muted">{data.result.message}</span>
            {data.result.url ? (
              <a className="mt-2 inline-flex min-h-[44px] items-center gap-2 text-adm-accento-testo underline" href={data.result.url} target="_blank" rel="noreferrer">
                Apri l&apos;anteprima <ExternalLink className="size-4" aria-hidden="true" />
              </a>
            ) : null}
          </>
        ) : (
          <span className="text-adm-muted">nessuna operazione ancora registrata.</span>
        )}
      </div>

      <div className="mt-5 border-t pt-4">
        <p className="text-[14.5px] leading-6 text-adm-muted">
          Collegamento protetto Linux: {data?.paired ? "configurato" : "da configurare"}.
          Rigenerare il codice rende subito inutilizzabile quello precedente.
        </p>
        <button
          type="button"
          disabled={busy !== ""}
          onClick={() => void createPairing()}
          className="mt-2 inline-flex min-h-[44px] items-center rounded-xl border px-4 py-2.5 text-[15px] font-semibold text-adm-fg disabled:opacity-50"
        >
          {data?.paired ? "Rigenera codice Linux" : "Crea codice Linux"}
        </button>
        {pairingToken ? (
          <div className="mt-3 rounded-xl border p-3">
            <p className="text-[14px] font-semibold text-adm-fg">Codice mostrato una sola volta</p>
            <div className="mt-2 flex gap-2">
              <input readOnly type="password" value={pairingToken} aria-label="Codice di collegamento Linux" className="min-h-[44px] min-w-0 flex-1 rounded-xl border px-3 text-[16px] text-adm-fg" />
              <button
                type="button"
                aria-label="Copia il codice Linux"
                onClick={() => void navigator.clipboard.writeText(pairingToken)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border text-adm-fg"
              >
                <Copy className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {message ? (
        <p role="status" className={`mt-4 text-[14.5px] ${message.ok ? "text-adm-ok" : "text-adm-guasto"}`}>
          {message.text}
        </p>
      ) : null}
    </section>
  );
};

const Status = ({ label, value, ok }: { label: string; value: string; ok: boolean }) => (
  <div className="rounded-xl border p-3">
    <div className="text-[13px] font-semibold uppercase tracking-wide text-adm-muted">{label}</div>
    <div className={`mt-1 text-[15px] font-bold ${ok ? "text-adm-ok" : "text-adm-allerta"}`}>{value}</div>
  </div>
);
