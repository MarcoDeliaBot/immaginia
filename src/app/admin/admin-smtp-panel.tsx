"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IMPOSTAZIONI EMAIL (SMTP) — pannello Admin (26/7, richiesta di Marco).
//
// Prima l'invio si configurava solo con le variabili d'ambiente su Vercel: per
// cambiare una porta bisognava passare da lì e rilanciare il deploy. E
// `SMTP_PASS` è marcata «Sensitive», quindi non era più rileggibile nemmeno
// dal proprietario: non c'era modo di verificare che cosa ci fosse scritto.
//
// Tre scelte:
// · la **password non viene mai rimandata indietro** dal server: il campo
//   resta vuoto e vuoto significa «lascia quella che c'è», non «cancellala»;
// · c'è una **prova di invio vera**, perché «salvato» e «funziona» sono due
//   cose diverse e la differenza si scopre solo provando;
// · quando il server rifiuta, si riporta **il suo messaggio**: è la cosa più
//   utile che abbiamo, molto più di un generico «non riuscito».
//
// Correzione del 26/7 (segnalazione di Marco): il pannello mostrava «salvate»
// e sotto «nessun server configurato». Il salvataggio riusciva, la rilettura
// no, e il messaggio verde arrivava comunque perché il server dichiarava il
// successo senza verificarlo. Ora la conferma verde compare **solo** se il
// server ha riletto la configurazione dal database.
// ─────────────────────────────────────────────────────────────────────────────
import { useCallback, useEffect, useState } from "react";
import { Mail, RefreshCw, Send, ShieldCheck } from "lucide-react";

import { adminHeaders } from "./admin-types";

type Lettura = "ok" | "tabella-assente" | "errore";

interface DnsCheck {
  id: string;
  label: string;
  stato: "ok" | "assente" | "sospetto";
  spiegazione: string;
  daScrivere?: string;
  trovato?: string;
}

interface DnsReport {
  checks?: DnsCheck[];
  verdetto?: { grave: boolean; testo: string };
}

interface SmtpView {
  host: string;
  port: number;
  user: string;
  from: string;
  secure: boolean;
  allowSelfSigned: boolean;
  hasPassword: boolean;
  configured: boolean;
}

const PORTS = [
  { port: 465, label: "465 · SSL diretto (consigliata)" },
  { port: 587, label: "587 · STARTTLS" },
  { port: 25, label: "25 · senza cifratura (sconsigliata)" },
];

export const AdminSmtpPanel = ({ adminKey }: { adminKey: string }) => {
  const [host, setHost] = useState("");
  const [port, setPort] = useState(465);
  const [user, setUser] = useState("");
  const [pass, setPass] = useState("");
  const [from, setFrom] = useState("");
  const [hasPassword, setHasPassword] = useState(false);
  const [allowSelfSigned, setAllowSelfSigned] = useState(false);
  const [source, setSource] = useState<string>("nessuna");
  const [lettura, setLettura] = useState<Lettura>("ok");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [testTo, setTestTo] = useState("");
  const [testBusy, setTestBusy] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [dns, setDns] = useState<DnsReport | null>(null);
  const [dnsBusy, setDnsBusy] = useState(false);
  // ⚠️ Le cause di «ho aperto un ticket e la mail non è arrivata» sono DUE, e
  // stanno in due posti diversi: manca il destinatario, oppure la posta non
  // parte. Il 6/8 la differenza si poteva scoprire solo nei log di Vercel, e
  // il giro è costato un ciclo intero. Adesso la prima si legge qui, la
  // seconda la dice il pulsante di prova più in basso.
  const [avviso, setAvviso] = useState<{
    configurato: boolean;
    origine: string | null;
  } | null>(null);

  const apply = useCallback((data: {
    settings?: SmtpView;
    warnings?: string[];
    source?: string;
    lettura?: Lettura;
    avvisoTicket?: { configurato: boolean; origine: string | null };
  }) => {
    if (data?.avvisoTicket) setAvviso(data.avvisoTicket);
    const settings = data?.settings;
    if (settings) {
      setHost(settings.host ?? "");
      setPort(Number(settings.port) || 465);
      setUser(settings.user ?? "");
      setFrom(settings.from ?? "");
      setHasPassword(settings.hasPassword === true);
      setAllowSelfSigned(settings.allowSelfSigned === true);
    }
    setWarnings(Array.isArray(data?.warnings) ? data.warnings : []);
    if (typeof data?.source === "string") setSource(data.source);
    if (data?.lettura) setLettura(data.lettura);
  }, []);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/smtp", {
        headers: adminHeaders(adminKey),
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      if (response.ok) apply(body);
    } catch {
      /* pannello condiviso: un errore qui non deve portarsi via il resto */
    }
  }, [adminKey, apply]);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    setBusy(true);
    setErrors([]);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/smtp", {
        method: "POST",
        headers: { ...adminHeaders(adminKey), "Content-Type": "application/json" },
        body: JSON.stringify({ host, port, user, pass, from, allowSelfSigned }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok || body?.ok === false) {
        apply(body);
        setErrors(
          Array.isArray(body?.errors) && body.errors.length
            ? body.errors
            : ["Non salvato: riprova fra poco."],
        );
        return;
      }
      apply(body);
      setPass("");
      // «Rilette dal database» e non «salvate»: la differenza fra le due è
      // esattamente il difetto che questo pannello aveva.
      setMessage(
        "Impostazioni salvate e rilette dal database. Ora prova a inviare un'email.",
      );
    } catch {
      setErrors(["Non salvato: rete non raggiungibile."]);
    } finally {
      setBusy(false);
    }
  };

  const loadDns = async () => {
    setDnsBusy(true);
    try {
      const response = await fetch("/api/admin/smtp/dns", {
        headers: adminHeaders(adminKey),
        cache: "no-store",
      });
      const body = await response.json().catch(() => ({}));
      setDns(
        body?.ok
          ? body
          : {
              verdetto: {
                grave: true,
                testo: String(body?.error ?? "Controllo non riuscito."),
              },
            },
      );
    } catch {
      setDns({
        verdetto: { grave: true, testo: "Rete non raggiungibile." },
      });
    } finally {
      setDnsBusy(false);
    }
  };

  const sendTest = async () => {
    setTestBusy(true);
    setTestResult(null);
    try {
      const response = await fetch("/api/admin/smtp/test", {
        method: "POST",
        headers: { ...adminHeaders(adminKey), "Content-Type": "application/json" },
        body: JSON.stringify({ to: testTo.trim() }),
      });
      const body = await response.json().catch(() => ({}));
      setTestResult({
        ok: body?.ok === true,
        text: String(body?.message ?? body?.error ?? "Risposta non leggibile."),
      });
    } catch {
      setTestResult({ ok: false, text: "Rete non raggiungibile." });
    } finally {
      setTestBusy(false);
    }
  };

  const sourceLabel =
    lettura === "tabella-assente"
      ? "non leggibile: manca la tabella, esegui prima la migrazione"
      : lettura === "errore"
        ? "non leggibile: il database ha risposto con un errore"
        : source === "database"
          ? "impostata da qui"
          : source === "ambiente"
            ? "presa dalle variabili su Vercel"
            : "non ancora configurata";

  return (
    <section className="space-y-3" data-testid="admin-smtp">
      <h2 className="flex items-center gap-2 text-[20px] font-semibold text-adm-fg">
        <Mail className="size-5 text-adm-accento-testo" aria-hidden="true" />
        Email in uscita (SMTP)
      </h2>
      <div className="adm-pannello">
        <p className="text-[15px] leading-7 text-adm-muted">
          Il server che spedisce le email di Immaginia: recupero password,
          conferma indirizzo, avvisi. Configurazione attualmente{" "}
          <b data-testid="smtp-source">{sourceLabel}</b>.
        </p>
        {avviso && (
          <p
            className="mt-2 text-[15px] leading-7 text-adm-muted"
            data-testid="smtp-avviso-ticket"
          >
            Avvisi dei ticket:{" "}
            {avviso.configurato ? (
              <b className="text-adm-ok">
                attivi, l&apos;indirizzo arriva da {avviso.origine}
              </b>
            ) : (
              <b className="text-adm-guasto">
                nessun destinatario. Imposta <code>SUPPORT_ALERT_TO</code> (o{" "}
                <code>SUPERUSER_EMAIL</code>) su Vercel, altrimenti quando un
                cliente apre una richiesta non lo sa nessuno
              </b>
            )}
            .
          </p>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-[14px] font-medium text-adm-muted">
              Server di posta in uscita
            </span>
            <input
              type="text"
              value={host}
              data-testid="smtp-host"
              placeholder="smtp.tuodominio.it"
              onChange={(event) => setHost(event.target.value)}
              className="mt-1 h-12 w-full rounded-xl border px-3 text-[16px]"
            />
          </label>

          <label className="block">
            <span className="text-[14px] font-medium text-adm-muted">Porta</span>
            <select
              value={port}
              data-testid="smtp-port"
              onChange={(event) => setPort(Number(event.target.value))}
              className="mt-1 h-12 w-full rounded-xl border px-3 text-[16px]"
            >
              {PORTS.map((entry) => (
                <option key={entry.port} value={entry.port}>
                  {entry.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[14px] font-medium text-adm-muted">
              Utente <span className="font-normal text-adm-muted">(se richiesto)</span>
            </span>
            <input
              type="text"
              value={user}
              data-testid="smtp-user"
              placeholder="info@tuodominio.it"
              onChange={(event) => setUser(event.target.value)}
              className="mt-1 h-12 w-full rounded-xl border px-3 text-[16px]"
            />
          </label>

          <label className="block">
            <span className="text-[14px] font-medium text-adm-muted">
              Password{" "}
              <span className="font-normal text-adm-muted">
                {hasPassword ? "(già impostata: lascia vuoto per non cambiarla)" : ""}
              </span>
            </span>
            <input
              type="password"
              value={pass}
              data-testid="smtp-pass"
              placeholder={hasPassword ? "••••••••" : "la password della casella"}
              onChange={(event) => setPass(event.target.value)}
              className="mt-1 h-12 w-full rounded-xl border px-3 text-[16px]"
            />
          </label>

          <label className="block sm:col-span-2">
            <span className="text-[14px] font-medium text-adm-muted">
              Mittente — è l&apos;indirizzo che vedrà chi riceve
            </span>
            <input
              type="text"
              value={from}
              data-testid="smtp-from"
              placeholder="Immaginia &lt;info@tuodominio.it&gt;"
              onChange={(event) => setFrom(event.target.value)}
              className="mt-1 h-12 w-full rounded-xl border px-3 text-[16px]"
            />
          </label>
        </div>

        <p className="mt-3 text-[14px] leading-6 text-adm-muted">
          La password viene salvata <b>cifrata</b> e non viene mai rimandata
          indietro: qui vedi solo se c&apos;è.
        </p>

        {/* ── Deroga sul certificato ──
            Serve a chi ha un server con il certificato predefinito del
            pannello di controllo (Plesk, cPanel): senza questa spunta le
            email non partono affatto. Ma è una deroga, e l'etichetta lo dice
            prima che venga scelta — non dopo, in un aiuto che nessuno apre. */}
        <label className="mt-4 flex items-start gap-3 rounded-xl border border-adm-allerta-bordo bg-adm-allerta-soft p-4">
          <input
            type="checkbox"
            checked={allowSelfSigned}
            data-testid="smtp-allow-self-signed"
            onChange={(event) => setAllowSelfSigned(event.target.checked)}
            className="mt-1 size-5 shrink-0 accent-amber-600"
          />
          <span className="text-[14.5px] leading-6 text-adm-allerta">
            <b>Accetta il certificato di questo server anche se non è verificabile.</b>
            <br />
            Serve quando il server di posta presenta il certificato predefinito
            del pannello (per esempio quello di Plesk), che non vale per nessun
            nome: senza questa spunta l&apos;invio viene rifiutato. La
            connessione resta <b>cifrata</b>, ma non più <b>autenticata</b>:
            nessuno garantisce che dall&apos;altra parte ci sia davvero il tuo
            server, e su quella connessione viaggia la password della casella.
            Usala come ponte, e togli la spunta quando avrai un certificato
            valido.
          </span>
        </label>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void save()}
            disabled={busy}
            data-testid="smtp-save"
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-adm-accento px-5 text-[16px] font-semibold text-adm-su-accento disabled:opacity-50"
          >
            <RefreshCw
              aria-hidden="true"
              className={busy ? "size-4 animate-spin" : "size-4"}
            />
            {busy ? "Salvataggio…" : "Salva impostazioni"}
          </button>
        </div>

        {errors.length > 0 && (
          <ul data-testid="smtp-errors" className="mt-4 space-y-1">
            {errors.map((error) => (
              <li
                key={error}
                className="rounded-lg border border-adm-guasto-bordo bg-adm-guasto-soft px-4 py-2 text-[14.5px] leading-6 text-adm-guasto"
              >
                {error}
              </li>
            ))}
          </ul>
        )}

        {message && (
          <p
            data-testid="smtp-message"
            className="mt-4 rounded-lg border border-adm-ok-bordo bg-adm-ok-soft px-4 py-2 text-[14.5px] leading-6 text-adm-ok"
          >
            {message}
          </p>
        )}

        {warnings.length > 0 && (
          <ul data-testid="smtp-warnings" className="mt-3 space-y-1">
            {warnings.map((warning) => (
              <li
                key={warning}
                className="rounded-lg border border-adm-allerta-bordo bg-adm-allerta-soft px-4 py-2 text-[14.5px] leading-6 text-adm-allerta"
              >
                {warning}
              </li>
            ))}
          </ul>
        )}

        {/* ── Prova vera ── */}
        <div className="mt-6 border-t pt-5">
          <h3 className="text-[16px] font-semibold text-adm-fg">
            Prova di invio
          </h3>
          <p className="mt-1 text-[14px] leading-6 text-adm-muted">
            «Salvato» e «funziona» sono due cose diverse: manda un&apos;email
            vera e guarda che cosa risponde il server.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <input
              type="email"
              value={testTo}
              data-testid="smtp-test-to"
              placeholder="dove mandarla"
              onChange={(event) => setTestTo(event.target.value)}
              className="h-12 min-w-0 flex-1 basis-64 rounded-xl border px-3 text-[16px]"
            />
            <button
              type="button"
              onClick={() => void sendTest()}
              disabled={testBusy || !testTo.includes("@")}
              data-testid="smtp-test-send"
              className="inline-flex h-12 items-center gap-2 rounded-xl border px-5 text-[15px] font-semibold text-adm-muted disabled:opacity-50"
            >
              <Send
                aria-hidden="true"
                className={testBusy ? "size-4 animate-pulse" : "size-4"}
              />
              {testBusy ? "Invio…" : "Invia prova"}
            </button>
          </div>
          {testResult && (
            <p
              data-testid="smtp-test-result"
              className={
                "mt-3 rounded-lg border px-4 py-3 text-[14.5px] leading-6 " +
                (testResult.ok
                  ? "border-adm-ok-bordo bg-adm-ok-soft text-adm-ok"
                  : "border-adm-guasto-bordo bg-adm-guasto-soft text-adm-guasto")
              }
            >
              {testResult.ok ? "✅ " : "❌ "}
              {testResult.text}
            </p>
          )}
        </div>

        {/* ── Perché un'email accettata può non arrivare ──
            Il 26/7 il server aveva accettato la prova e Gmail l'aveva
            respinta: «Your email has been blocked because the sender is
            unauthenticated». Nessuna schermata lo diceva, e il rimbalzo
            finiva in una casella che nessuno guarda. Ora si chiede al DNS. */}
        <div className="mt-6 border-t pt-5">
          <h3 className="text-[16px] font-semibold text-adm-fg">
            Perché un&apos;email accettata può non arrivare
          </h3>
          <p className="mt-1 text-[14px] leading-6 text-adm-muted">
            Gmail e Outlook rifiutano la posta dei domini che non si
            autenticano: non la mettono nello spam, la scartano. Qui si
            controlla che cosa dice il DNS del tuo dominio.
          </p>
          <button
            type="button"
            onClick={() => void loadDns()}
            disabled={dnsBusy}
            data-testid="smtp-dns-check"
            className="mt-3 inline-flex h-12 items-center gap-2 rounded-xl border px-5 text-[15px] font-semibold text-adm-muted disabled:opacity-50"
          >
            <ShieldCheck
              aria-hidden="true"
              className={dnsBusy ? "size-4 animate-pulse" : "size-4"}
            />
            {dnsBusy ? "Controllo…" : "Controlla i record DNS"}
          </button>

          {dns?.verdetto && (
            <p
              data-testid="smtp-dns-verdict"
              className={
                "mt-4 rounded-lg border px-4 py-3 text-[15px] leading-7 " +
                (dns.verdetto.grave
                  ? "border-adm-guasto-bordo bg-adm-guasto-soft text-adm-guasto"
                  : "border-adm-ok-bordo bg-adm-ok-soft text-adm-ok")
              }
            >
              {dns.verdetto.grave ? "❌ " : "✅ "}
              {dns.verdetto.testo}
            </p>
          )}

          {dns?.checks?.length ? (
            <ul className="mt-4 flex flex-col gap-3" data-testid="smtp-dns-checks">
              {dns.checks.map((entry) => (
                <li
                  key={entry.id}
                  data-testid={`smtp-dns-${entry.id}`}
                  data-stato={entry.stato}
                  className="rounded-xl border border-adm-bordo p-4"
                >
                  <p className="text-[15px] font-semibold text-adm-fg">
                    {entry.stato === "ok" ? "✅" : entry.stato === "sospetto" ? "⚠️" : "❌"}{" "}
                    {entry.label}
                  </p>
                  <p className="mt-1 text-[14.5px] leading-6 text-adm-muted">
                    {entry.spiegazione}
                  </p>
                  {entry.trovato && (
                    <p className="mt-2 break-all rounded bg-adm-surface-2 px-3 py-2 font-mono text-[13.5px] text-adm-muted">
                      {entry.trovato}
                    </p>
                  )}
                  {entry.daScrivere && (
                    <>
                      <p className="mt-2 text-[14px] text-adm-muted">
                        Da aggiungere come record <b>TXT</b> nel «Pannello DNS»
                        di ServerPlan (è quella la zona che conta, non Plesk):
                      </p>
                      <p className="mt-1 break-all rounded bg-adm-accento-soft px-3 py-2 font-mono text-[13.5px] text-adm-accento-testo">
                        {entry.daScrivere}
                      </p>
                    </>
                  )}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </section>
  );
};
