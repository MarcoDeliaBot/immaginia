"use client";

// ─────────────────────────────────────────────────────────────────────────────
// LA PAGINA DEI TRAGUARDI (1/8, voce 3 della coda).
//
// ── PERCHÉ NON È IL PANNELLO QUEST IN UNA PAGINA ──
// Ricopiare il pannello della Dashboard non sarebbe «raccogliere»: sarebbe la
// stessa cosa due volte. Quello che qui c'è e altrove no è **quando** le cose
// sono successe. Il dato esisteva già in `quest_notice` dal 30/7 — una tabella
// tenuta per non ripetere le notifiche, e mai letta per mostrarla.
//
// ── ⚠️ LA DATA SI CHIAMA «REGISTRATO», NON «RAGGIUNTO» ──
// La riga si scrive la prima volta che il sistema VEDE il traguardo. Chi aveva
// il livello Artigiano il 25/7 ha una riga datata 30/7, il giorno in cui la
// tabella è nata. Scrivere «raggiunto il 30 luglio» sarebbe falso in un modo
// che nessuno potrebbe correggere, perché la data vera non ce l'ha nessuno.
// La pagina lo dice in chiaro, una volta, sotto il titolo.
//
// ── PERCHÉ NON È PUBBLICA ──
// Il profilo pubblico mostra già gli attestati, che sono documenti fatti per
// essere condivisi. Questa è la stanza di chi li ha presi: ci sono anche le
// sfide settimanali e i percorsi a metà, che sono affari suoi.
// ─────────────────────────────────────────────────────────────────────────────

import { useEffect, useState } from "react";
import Link from "next/link";
import { Award, BadgeCheck, Loader, Sparkles, Trophy } from "lucide-react";

import { useI18n, type TranslationKey } from "@/lib/i18n";
import { REGISTRA_DA, conta, cronologia, type Traguardo } from "@/lib/traguardi";
import { descriviAttestato } from "@/lib/quest-certificate-labels";

interface Attestato {
  token: string;
  kind: "level" | "path";
  subject: string;
  xp: number;
}

interface Risposta {
  ok?: boolean;
  quest?: {
    level: { name: string; min: number };
    xp: number;
    paths: { path: string; achieved: number; total: number }[];
  };
  certificates?: Attestato[];
  traguardi?: { chiave: string; registratoIl: string | null }[];
}

const GIORNO = new Intl.DateTimeFormat("it-IT", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const ICONA = { livello: Trophy, percorso: Award, sfida: Sparkles } as const;

export const TraguardiClient = () => {
  const { t } = useI18n();
  const [dati, setDati] = useState<Risposta | null>(null);
  const [caricando, setCaricando] = useState(true);

  useEffect(() => {
    let vivo = true;
    void (async () => {
      try {
        const r = await fetch("/api/quest");
        const json = r.ok ? await r.json() : {};
        if (vivo) setDati(json);
      } catch {
        if (vivo) setDati({});
      } finally {
        if (vivo) setCaricando(false);
      }
    })();
    return () => {
      vivo = false;
    };
  }, []);

  const storia = cronologia(dati?.traguardi ?? []);
  const conteggio = conta(storia);
  const attestati = dati?.certificates ?? [];

  /** Le sfide portano una chiave i18n; livelli e percorsi no, per scelta. */
  const nomeDi = (tr: Traguardo) =>
    tr.chiaveTesto ? t(tr.chiaveTesto as TranslationKey) : tr.titolo;

  return (
    <div data-testid="pagina-traguardi" className="space-y-6">
      <header>
        <h1 className="text-[30px] font-bold tracking-tight text-foreground">
          I tuoi traguardi
        </h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          Tutto quello che hai raggiunto, in ordine di tempo. Gli attestati sono
          verificabili da chiunque abbia il link.
        </p>
      </header>

      {caricando ? (
        <p className="flex items-center gap-2 text-[15px] text-muted-foreground">
          <Loader className="size-4 animate-spin" aria-hidden="true" />
          Carico…
        </p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["Livelli", conteggio.livelli, Trophy],
              ["Percorsi", conteggio.percorsi, Award],
              ["Sfide", conteggio.sfide, Sparkles],
            ].map(([etichetta, n, Icona]) => {
              const I = Icona as typeof Trophy;
              return (
                <div
                  key={etichetta as string}
                  data-testid={`traguardi-conto-${etichetta}`}
                  className="rounded-2xl border bg-card p-4"
                >
                  <p className="flex items-center gap-2 text-[14px] text-muted-foreground">
                    <I className="size-4" aria-hidden="true" />
                    {etichetta as string}
                  </p>
                  <p className="mt-1 text-[26px] font-bold tabular-nums text-foreground">
                    {n as number}
                  </p>
                </div>
              );
            })}
          </div>

          {attestati.length > 0 && (
            <section data-testid="traguardi-attestati" className="rounded-2xl border bg-card p-5">
              <h2 className="flex items-center gap-2 text-[17px] font-semibold text-foreground">
                <BadgeCheck className="size-5 text-emerald-600" aria-hidden="true" />
                Attestati verificabili
              </h2>
              <p className="mt-1 text-[14px] text-muted-foreground">
                Ognuno ha una pagina sua, che chiunque può aprire per verificarlo.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {attestati.map((a) => (
                  <li key={a.token}>
                    <a
                      href={`/attestato/${encodeURIComponent(a.token)}`}
                      data-testid={`traguardi-attestato-${a.kind}`}
                      className="inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-500/10 px-4 text-[14px] font-semibold text-emerald-900 transition hover:border-emerald-300 hover:bg-emerald-500/15 dark:border-emerald-800 dark:text-emerald-100 dark:hover:border-emerald-700"
                    >
                      <span aria-hidden="true">{a.kind === "level" ? "★" : "✓"}</span>
                      {/* Stesso difetto del profilo pubblico, stessa cura (23/8):
                          `a.subject` e' il dato grezzo che ha firmato il token,
                          cioe' `quest.level.artisan` o `create`. Qui lo vedeva
                          solo chi ha un account, ma e' lo stesso difetto — ed e'
                          il motivo per cui la prova nuova apre TUTTE e quattro le
                          superfici degli attestati, non solo quella segnalata. */}
                      {descriviAttestato(a.kind === "level" ? "level" : "path", a.subject)}
                      <span className="font-normal text-emerald-700 dark:text-emerald-300">{a.xp} XP</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section data-testid="traguardi-cronologia" className="rounded-2xl border bg-card p-5">
            <h2 className="text-[17px] font-semibold text-foreground">Cronologia</h2>
            {/* ⚠️ La riga che impedisce una bugia: la data è quella in cui il
                traguardo è stato REGISTRATO, non raggiunto. */}
            <p className="mt-1 text-[14px] text-muted-foreground">
              Le date dicono quando il traguardo è stato <b>registrato</b>: la
              registrazione è iniziata il{" "}
              {GIORNO.format(new Date(`${REGISTRA_DA}T12:00:00Z`))}, quindi quelli
              raggiunti prima portano quella data e non la loro.
            </p>

            {storia.length === 0 ? (
              <p
                data-testid="traguardi-vuoto"
                className="mt-4 rounded-xl border border-dashed bg-muted px-4 py-6 text-center text-[15px] text-muted-foreground"
              >
                Non c&apos;è ancora niente da mostrare. Crea un progetto,
                pubblicalo, commenta il lavoro di qualcuno: i traguardi arrivano
                da soli.{" "}
                <Link href="/" className="font-semibold text-marchio-testo hover:underline">
                  Torna alla Dashboard
                </Link>
              </p>
            ) : (
              <ol className="mt-4 space-y-2">
                {storia.map((tr) => {
                  const Icona = ICONA[tr.genere];
                  return (
                    <li
                      key={tr.chiave}
                      data-testid={`traguardo-${tr.genere}`}
                      className="flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-marchio-testo">
                        <Icona className="size-4.5" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[15px] font-semibold text-foreground">
                          {nomeDi(tr)}
                        </span>
                        {tr.settimana && (
                          <span className="block text-[13px] text-muted-foreground">
                            settimana {tr.settimana}
                          </span>
                        )}
                      </span>
                      <span className="shrink-0 text-min tabular-nums text-muted-foreground">
                        {tr.registratoIl
                          ? GIORNO.format(new Date(tr.registratoIl))
                          : "data non registrata"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </>
      )}
    </div>
  );
};
