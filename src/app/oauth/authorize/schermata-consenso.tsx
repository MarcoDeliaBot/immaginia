"use client";

import { useState } from "react";
import { KeyRound, Loader2, ShieldCheck, ShieldX } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { enAuth } from "@/lib/i18n/en-auth";
import { registraDizionarioExtra } from "@/lib/i18n/extra";

registraDizionarioExtra(enAuth);

interface Campi {
  client_id: string;
  redirect_uri: string;
  code_challenge: string;
  code_challenge_method: string;
  state: string;
  scope: string;
  resource: string;
}

/**
 * ⚠️ I `data-testid` NON SONO DECORAZIONI.
 * Le prove si agganciano a questi, mai al testo: i testi qui sono tradotti in
 * 32 lingue, e una prova che cerca «Autorizzo» diventa rossa il giorno in cui
 * il runner gira in inglese — con un `TimeoutError` che non somiglia per
 * niente alla sua causa. È già successo il 27/7 con il menu delle schede.
 */
export const SchermataConsenso = ({
  nomeClient,
  email,
  ambiti,
  campi,
}: {
  nomeClient: string;
  email: string;
  ambiti: string[];
  campi: Campi;
}) => {
  const { t } = useI18n();
  const [inCorso, setInCorso] = useState<"autorizzo" | "rifiuto" | null>(null);
  const [fallito, setFallito] = useState(false);

  const decidi = async (decisione: "autorizzo" | "rifiuto") => {
    setInCorso(decisione);
    setFallito(false);
    try {
      const corpo = new URLSearchParams({ ...campi, decisione });
      const risposta = await fetch("/api/oauth/consenso", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: corpo.toString(),
        credentials: "same-origin",
      });
      const dati = await risposta.json().catch(() => null);
      if (!risposta.ok || !dati?.location) {
        setInCorso(null);
        setFallito(true);
        return;
      }
      // `assign` e non `replace`: se qualcosa va storto dall'altra parte, il
      // tasto «indietro» riporta qui invece che in un vicolo cieco.
      window.location.assign(dati.location);
    } catch {
      setInCorso(null);
      setFallito(true);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col justify-center px-5 py-10">
      <div
        data-testid="consenso-oauth"
        className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-neutral-900 text-white">
            <KeyRound className="h-5 w-5" aria-hidden />
          </span>
          <h1 className="text-2xl font-semibold leading-tight text-neutral-900">
            {t("oauth.title")}
          </h1>
        </div>

        <p
          data-testid="consenso-chi"
          className="mt-5 text-[17px] leading-relaxed text-neutral-800"
        >
          {t("oauth.asking", { client: nomeClient })}
        </p>

        {email ? (
          <p className="mt-2 text-[15px] text-neutral-600">
            {t("oauth.account")} <strong className="text-neutral-900">{email}</strong>
          </p>
        ) : null}

        <section className="mt-6 rounded-xl bg-emerald-50 p-4">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-emerald-900">
            <ShieldCheck className="h-4 w-4" aria-hidden />
            {t("oauth.willBeAble")}
          </h2>
          <ul data-testid="consenso-ambiti" className="mt-2 space-y-1.5">
            {ambiti.includes("projects:read") ? (
              <li data-ambito="projects:read" className="text-[15px] leading-relaxed text-emerald-950">
                • {t("oauth.scopeRead")}
              </li>
            ) : null}
            {ambiti.includes("projects:write") ? (
              <li data-ambito="projects:write" className="text-[15px] leading-relaxed text-emerald-950">
                • {t("oauth.scopeWrite")}
              </li>
            ) : null}
          </ul>
        </section>

        {/* ⚠️ Dire che cosa NON potrà fare non è cortesia: senza, «leggere i
            progetti» viene letto come «entrare nell'account», che è la cosa che
            fa dire di sì a tutto o di no a tutto. */}
        <section className="mt-3 rounded-xl bg-neutral-50 p-4">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-neutral-800">
            <ShieldX className="h-4 w-4" aria-hidden />
            {t("oauth.wontBeAble")}
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-neutral-700">
            {t("oauth.neverList")}
          </p>
        </section>

        <p className="mt-4 text-[14px] text-neutral-600">{t("oauth.revokeNote")}</p>

        {fallito ? (
          <p
            data-testid="consenso-errore"
            role="alert"
            className="mt-4 rounded-lg bg-red-50 p-3 text-[15px] leading-relaxed text-red-800"
          >
            {t("oauth.failed")}
          </p>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
          <button
            type="button"
            data-testid="consenso-autorizzo"
            disabled={inCorso !== null}
            onClick={() => decidi("autorizzo")}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-900 px-5 text-[16px] font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-60"
          >
            {inCorso === "autorizzo" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                {t("oauth.working")}
              </>
            ) : (
              t("oauth.allow")
            )}
          </button>
          <button
            type="button"
            data-testid="consenso-rifiuto"
            disabled={inCorso !== null}
            onClick={() => decidi("rifiuto")}
            className="inline-flex h-12 flex-1 items-center justify-center rounded-xl border border-neutral-300 px-5 text-[16px] font-semibold text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-60"
          >
            {t("oauth.deny")}
          </button>
        </div>
      </div>
    </main>
  );
};
