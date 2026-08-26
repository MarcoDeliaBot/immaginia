"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Clock3, Copy, ExternalLink, RefreshCw, Rocket, ShieldCheck } from "lucide-react";

import { useSondaggioVisibile } from "@/hooks/use-sondaggio-visibile";

import { adminHeaders } from "./admin-types";

interface ProvaFallita {
  suite?: string;
  file?: string | null;
  nome?: string;
  messaggio?: string;
}

interface RunReport {
  passi?: { passo?: string; numero?: string; esito?: string; durataMs?: number | null }[];
  suite?: { nome?: string; esito?: string; durataMs?: number | null }[];
  suiteRosse?: number;
  proveFallite?: ProvaFallita[];
  motivi?: string[];
  macchina?: {
    inizio?: Record<string, unknown> | null;
    fine?: Record<string, unknown> | null;
  };
  redazioni?: number;
}

interface RunRow {
  runId: string;
  kind: "preview" | "publish";
  mode: string;
  avviatoDa: string;
  commandId: string | null;
  commit: string;
  ok: boolean;
  stato: number | null;
  classifica: string;
  inizio: string | null;
  fine: string | null;
  durataMs: number | null;
  logLocale: string;
  logByte: number;
  report: RunReport;
  logCaricato: boolean;
}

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
    commandId?: string;
    url?: string;
    runId?: string;
  } | null;
  progresso: {
    kind: "preview" | "publish";
    passo: string;
    passoInizioAt: string | null;
    startedAt: string | null;
    suite?: { nome: string; indice: number; totale: number };
    aggiornatoIl: string;
  } | null;
  runs: RunRow[] | null;
  stima: { ms: number; corse: number } | null;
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
const dateTime = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleString("it-IT", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";
const oraBreve = (iso?: string | null) =>
  iso
    ? new Date(iso).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : "—";
const durataTesto = (ms?: number | null) => {
  if (typeof ms !== "number" || !Number.isFinite(ms)) return "—";
  const minuti = Math.round(ms / 60_000);
  if (minuti < 60) return `${minuti} min`;
  return `${Math.floor(minuti / 60)} h ${String(minuti % 60).padStart(2, "0")}`;
};

const ETICHETTE_PASSO: Record<string, string> = {
  controlli: "[1/3] Controlli statici e unitari",
  staging: "[2/3] Build e suite del browser",
  backup: "[3/3] Backup su secondo supporto",
  push: "Push su GitHub",
  anteprima: "Anteprima su Vercel",
  finito: "Completamento",
};

const ETICHETTE_CLASSIFICA: Record<string, string> = {
  ok: "riuscita",
  "prove-rosse": "prove rosse",
  macchina: "macchina non in condizione di provare",
  ignoto: "esito non classificato",
};

export const AdminPublishPanel = ({ adminKey }: { adminKey: string }) => {
  const [data, setData] = useState<Overview | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [time, setTime] = useState("23:00");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pairingToken, setPairingToken] = useState("");
  // Il tempo che passa si conta qui, non aspettando il prossimo sondaggio:
  // trenta secondi di orologio fermo sembrerebbero trenta secondi di corsa ferma.
  const [adesso, setAdesso] = useState(() => Date.now());
  const [log, setLog] = useState<{ runId: string; stato: string; contenuto?: string; logLocale?: string } | null>(null);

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

  // La prima lettura resta com'era; il sondaggio ogni 30s guarda la scheda
  // (voce 234): a scheda nascosta non interroga, al ritorno rilegge subito.
  useEffect(() => {
    void read();
  }, [read]);

  const giroPubblicazione = useCallback(() => {
    void read(true);
  }, [read]);
  useSondaggioVisibile(giroPubblicazione, 30_000, { subitoAlMontaggio: false });

  // ⚠️ QUESTO NON È UN SONDAGGIO, È UN OROLOGIO (voce 234). Non chiama nessuna
  // rotta: fa scorrere i secondi a schermo. Sotto la guardia della visibilità
  // l'orario si congelerebbe appena la scheda perde il fuoco, e si sarebbe
  // rotta una cosa che funzionava. Resta un `setInterval` nudo, di proposito.
  useEffect(() => {
    const timer = window.setInterval(() => setAdesso(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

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

  // «Apri il log completo»: si chiede al Linux di caricarlo e si aspetta il
  // suo ciclo (al massimo ~5 minuti). Nel frattempo si dice CHE COSA si sta
  // aspettando — non una barra che si muove da sola.
  const apriLog = useCallback(
    async (runId: string) => {
      setBusy("log");
      setLog({ runId, stato: "attesa" });
      try {
        await post("/log-request", { runId });
      } catch (error) {
        setLog({
          runId,
          stato: "errore",
          logLocale: error instanceof Error ? error.message : "Richiesta non riuscita.",
        });
        setBusy("");
        return;
      }
      for (let tentativo = 0; tentativo < 24; tentativo += 1) {
        await new Promise((risolvi) => window.setTimeout(risolvi, 15_000));
        try {
          const risposta = await fetch(`/api/admin/publish/log?runId=${encodeURIComponent(runId)}`, {
            headers: adminHeaders(adminKey),
            cache: "no-store",
          });
          const corpo = await risposta.json().catch(() => ({}));
          if (risposta.ok && corpo?.ok === true && corpo?.stato === "presente") {
            setLog({ runId, stato: "presente", contenuto: String(corpo.contenuto ?? ""), logLocale: corpo.logLocale });
            setBusy("");
            return;
          }
          if (risposta.ok && corpo?.ok === true && corpo?.stato === "assente" && tentativo === 23) {
            setLog({ runId, stato: "assente", logLocale: corpo.logLocale });
          }
        } catch {
          /* si riprova al prossimo giro */
        }
      }
      setBusy("");
    },
    [adminKey, post],
  );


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
  // La corsa che racconta l'ultimo esito: prima per runId, poi per comando —
  // il runId è il legame vero, il comando è la rete di sicurezza.
  const corsa = useMemo(() => {
    const runs = data?.runs;
    if (!runs?.length) return null;
    return (
      runs.find((r) => data?.result?.runId && r.runId === data.result.runId) ??
      runs.find((r) => data?.result?.commandId && r.commandId === data.result.commandId) ??
      null
    );
  }, [data]);
  // L'avanzamento conta finché il comando pende E il Linux ha parlato di
  // recente: un aggiornamento di un'ora fa non è avanzamento, è un reperto.
  const avanzamento =
    pending && data?.progresso && adesso - Date.parse(data.progresso.aggiornatoIl) < 15 * 60_000
      ? data.progresso
      : null;
  const partitoDa = avanzamento?.startedAt ?? pending?.requestedAt ?? null;
  const trascorsoMs = partitoDa ? Math.max(0, adesso - Date.parse(partitoDa)) : null;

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

      {pending ? (
        <div className="mt-5 rounded-xl border p-4" data-testid="admin-publish-avanzamento">
          <h3 className="text-[16px] font-bold text-adm-fg">Avanzamento</h3>
          {avanzamento ? (
            <div className="mt-3">
              <p className="text-[15px] font-semibold text-adm-fg">
                {ETICHETTE_PASSO[avanzamento.passo] ?? avanzamento.passo}
              </p>
              {avanzamento.passo === "staging" && avanzamento.suite ? (
                <>
                  <p className="mt-1 text-[14.5px] text-adm-muted">
                    suite {avanzamento.suite.indice} di {avanzamento.suite.totale} · {avanzamento.suite.nome}
                  </p>
                  <div
                    className="mt-2 h-2 overflow-hidden rounded-full bg-adm-fg/10"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={avanzamento.suite.totale}
                    aria-valuenow={avanzamento.suite.indice}
                    aria-label="Suite completate"
                  >
                    <div
                      className="h-full rounded-full bg-adm-accento transition-[width] duration-500"
                      style={{
                        width: `${Math.min(100, Math.round((avanzamento.suite.indice / Math.max(1, avanzamento.suite.totale)) * 100))}%`,
                      }}
                    />
                  </div>
                </>
              ) : null}
              <p className="mt-2 text-[14.5px] text-adm-muted">
                in corso da {durataTesto(trascorsoMs ?? undefined)}
                {data?.stima ? ` · stima ≈ ${durataTesto(data.stima.ms)} (mediana di ${data.stima.corse} corse riuscite)` : " · stima non disponibile: nessuna corsa precedente registrata"}
              </p>
              <p className="mt-1 text-[13px] text-adm-muted">
                ultimo aggiornamento vero del Linux: {oraBreve(avanzamento.aggiornatoIl)}
              </p>
            </div>
          ) : (
            <p className="mt-3 text-[14.5px] leading-6 text-adm-muted">
              Il Linux non ha ancora inviato aggiornamenti: li porta ogni ~20 secondi
              mentre la corsa gira. Nessuna barra fintinta nel frattempo — il passo
              comparirà quando sarà vero.
            </p>
          )}
        </div>
      ) : null}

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

      {corsa ? (
        <div className="mt-5 rounded-xl border p-4" data-testid="admin-publish-corsa">
          <h3 className="text-[16px] font-bold text-adm-fg">
            Scheda della corsa ·{" "}
            <span className={corsa.ok ? "text-adm-ok" : "text-adm-guasto"}>
              {ETICHETTE_CLASSIFICA[corsa.classifica] ?? corsa.classifica}
            </span>
          </h3>
          <p className="mt-1 text-[14px] text-adm-muted">
            avviata da {corsa.avviatoDa} · modalità {corsa.mode || "—"} · {dateTime(corsa.inizio)} → {dateTime(corsa.fine)} · durata {durataTesto(corsa.durataMs)}
          </p>
          {corsa.report.motivi?.length ? (
            <ul className="mt-2 list-disc pl-5 text-[14px] text-adm-muted">
              {corsa.report.motivi.map((motivo, i) => (
                <li key={i}>{motivo}</li>
              ))}
            </ul>
          ) : null}
          {corsa.report.proveFallite?.length ? (
            <div className="mt-3">
              <p className="text-[14.5px] font-semibold text-adm-fg">
                Prove fallite ({corsa.report.proveFallite.length})
              </p>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-[14px] text-adm-fg">
                {corsa.report.proveFallite.map((prova, i) => (
                  <li key={i}>
                    <code className="text-[13px]">{prova.file ?? prova.suite ?? "origine sconosciuta"}</code>
                    {prova.nome ? ` — ${prova.nome}` : ""}
                    {prova.messaggio ? <span className="block text-adm-muted">{prova.messaggio}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-3 text-[14px] text-adm-muted">
              Nessuna prova fallita nominata nel log della corsa.
            </p>
          )}
          {corsa.report.passi?.length ? (
            <p className="mt-3 text-[13.5px] text-adm-muted">
              {corsa.report.passi
                .map((passo) => `${passo.numero ?? passo.passo}: ${passo.esito ?? "?"}${passo.durataMs != null ? ` (${durataTesto(passo.durataMs)})` : ""}`)
                .join(" · ")}
            </p>
          ) : null}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy !== "" || log?.runId === corsa.runId}
              onClick={() => void apriLog(corsa.runId)}
              className="inline-flex min-h-[44px] items-center rounded-xl border px-4 py-2.5 text-[15px] font-semibold text-adm-fg disabled:opacity-50"
            >
              Apri il log completo
            </button>
            <span className="text-[13px] text-adm-muted">
              conservato anche su Linux: <code>{corsa.logLocale || "percorso non registrato"}</code> ({Math.round(corsa.logByte / 1024)} KB
              {corsa.report.redazioni ? `, ${corsa.report.redazioni} redazioni` : ""})
            </span>
          </div>
        </div>
      ) : null}

      {log ? (
        <div className="mt-5 rounded-xl border p-4" data-testid="admin-publish-log">
          <h3 className="text-[16px] font-bold text-adm-fg">Log della corsa {log.runId}</h3>
          {log.stato === "attesa" ? (
            <p className="mt-2 text-[14.5px] text-adm-muted">
              Richiesta inviata: il Linux carica il log al suo prossimo ciclo
              (al massimo ~5 minuti). Questa è un&apos;attesa vera, non una barra che si muove.
            </p>
          ) : null}
          {log.stato === "assente" ? (
            <p className="mt-2 text-[14.5px] text-adm-guasto">
              Il log non è arrivato entro l&apos;attesa.{" "}
              {log.logLocale ? (
                <>
                  Resta conservato su Linux: <code>{log.logLocale}</code>
                </>
              ) : (
                "Chiedere di nuovo tra poco."
              )}
            </p>
          ) : null}
          {log.stato === "errore" ? (
            <p className="mt-2 text-[14.5px] text-adm-guasto">{log.logLocale ?? "Richiesta non riuscita."}</p>
          ) : null}
          {log.stato === "presente" ? (
            <>
              <pre className="mt-3 max-h-[480px] overflow-auto rounded-xl border bg-adm-fg/5 p-3 text-[12.5px] leading-5" data-testid="admin-publish-log-testo">
                {log.contenuto}
              </pre>
              {log.logLocale ? (
                <p className="mt-2 text-[13px] text-adm-muted">
                  copia integrale anche su Linux: <code>{log.logLocale}</code>
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}

      <div className="mt-5 rounded-xl border p-4" data-testid="admin-publish-storico">
        <h3 className="text-[16px] font-bold text-adm-fg">Storico delle ultime corse</h3>
        {data?.runs === null || data?.runs === undefined ? (
          <p className="mt-2 text-[14.5px] text-adm-muted">
            Storico non disponibile: la tabella delle corse non è ancora migrata
            oppure il database non risponde.
          </p>
        ) : data.runs.length === 0 ? (
          <p className="mt-2 text-[14.5px] text-adm-muted">
            Nessuna corsa registrata: la scheda nasce con la prossima pubblicazione o anteprima.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="text-adm-muted">
                <tr>
                  <th className="py-1 pr-3 font-semibold">Quando</th>
                  <th className="py-1 pr-3 font-semibold">Tipo</th>
                  <th className="py-1 pr-3 font-semibold">Da</th>
                  <th className="py-1 pr-3 font-semibold">Commit</th>
                  <th className="py-1 pr-3 font-semibold">Esito</th>
                  <th className="py-1 pr-3 font-semibold">Durata</th>
                  <th className="py-1 font-semibold">Log</th>
                </tr>
              </thead>
              <tbody>
                {data.runs.map((run) => (
                  <tr key={run.runId} className="border-t border-adm-fg/10 align-top">
                    <td className="py-1.5 pr-3 whitespace-nowrap">{dateTime(run.fine ?? run.inizio)}</td>
                    <td className="py-1.5 pr-3 whitespace-nowrap">
                      {run.kind === "preview" ? "anteprima" : "pubblicazione"}
                      {run.mode ? ` (${run.mode})` : ""}
                    </td>
                    <td className="py-1.5 pr-3 whitespace-nowrap">{run.avviatoDa}</td>
                    <td className="py-1.5 pr-3 font-mono text-[12.5px]">{shortSha(run.commit)}</td>
                    <td className={`py-1.5 pr-3 whitespace-nowrap font-semibold ${run.ok ? "text-adm-ok" : "text-adm-guasto"}`}>
                      {run.ok ? "riuscita" : ETICHETTE_CLASSIFICA[run.classifica] ?? run.classifica}
                    </td>
                    <td className="py-1.5 pr-3 whitespace-nowrap">{durataTesto(run.durataMs)}</td>
                    <td className="py-1.5">
                      {run.logCaricato ? (
                        <button
                          type="button"
                          className="font-semibold text-adm-accento-testo underline"
                          onClick={() => {
                            setLog({ runId: run.runId, stato: "attesa" });
                            void (async () => {
                              const risposta = await fetch(`/api/admin/publish/log?runId=${encodeURIComponent(run.runId)}`, {
                                headers: adminHeaders(adminKey),
                                cache: "no-store",
                              });
                              const corpo = await risposta.json().catch(() => ({}));
                              setLog(
                                risposta.ok && corpo?.stato === "presente"
                                  ? { runId: run.runId, stato: "presente", contenuto: String(corpo.contenuto ?? ""), logLocale: corpo.logLocale }
                                  : { runId: run.runId, stato: "assente", logLocale: corpo?.logLocale },
                              );
                            })();
                          }}
                        >
                          già caricato
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy !== ""}
                          className="font-semibold text-adm-accento-testo underline disabled:opacity-50"
                          onClick={() => void apriLog(run.runId)}
                        >
                          chiedi al Linux
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
