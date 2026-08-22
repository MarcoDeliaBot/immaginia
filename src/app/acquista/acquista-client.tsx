"use client";

import Link from "next/link";
import { useState } from "react";

import { enOrdine } from "@/lib/i18n/en-ordine";
import { registraDizionarioExtra } from "@/lib/i18n/extra";
import { useI18n } from "@/lib/i18n";
import { NOME_PIANO } from "@/features/subscriptions/piani";
import type { Periodicita, Piano } from "@/features/prezzi/listino";

// Le stringhe di questa schermata stanno fuori dal pacchetto iniziale: le vede
// una superficie sola. Si registrano all'import, quindi non c'è un istante in
// cui la pagina mostra il nome grezzo di una chiave.
registraDizionarioExtra(enOrdine);

type Props =
  | { stato: "senza-scelta" }
  | { stato: "non-attivo" }
  | { stato: "pronto"; piano: Piano; periodicita: Periodicita; importo: string };

export const AcquistaClient = (props: Props) => {
  const { t, lang } = useI18n();
  const [pagare, setPagare] = useState(false);
  const [subito, setSubito] = useState(false);
  const [inCorso, setInCorso] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);

  if (props.stato !== "pronto") {
    const messaggio =
      props.stato === "non-attivo" ? t("ordine.nonAttivo") : t("ordine.senzaScelta");
    return (
      <main className="mx-auto max-w-2xl px-5 py-16" data-testid="pagina-acquista">
        <h1 className="text-[30px] font-bold tracking-tight text-foreground">
          {t("ordine.titolo")}
        </h1>
        {/* Contrasto di notte (22/8): la carta d'avviso segue il tema e si fa
            scura, l'ambra del testo no — 1,76, cioe' illeggibile proprio sulla
            schermata dove si compra. amber-200 fa 12,88 e resta ambra.
            Di giorno il fondo e' chiaro e il 900 fa 7,91: non si tocca. */}
        <p
          className="mt-4 rounded-xl bg-amber-500/10 p-4 text-[16px] leading-7 text-amber-900 dark:text-amber-200"
          data-testid="acquista-non-disponibile"
        >
          {messaggio}
        </p>
        <Link
          href="/prezzi"
          className="mt-6 inline-block text-[16px] font-semibold text-marchio-testo underline"
        >
          {t("ordine.cambia")}
        </Link>
      </main>
    );
  }

  const { piano, periodicita, importo } = props;
  const annuale = periodicita === "annuale";

  const ordina = async () => {
    // ⚠️ Doppia guardia. Il pulsante è già disabilitato, ma la regola vera è
    // qui: una casella non spuntata non deve poter produrre un ordine nemmeno
    // se qualcuno preme Invio da tastiera con lo stato sbagliato.
    if (!pagare || inCorso) return;
    setInCorso(true);
    setErrore(null);
    try {
      const r = await fetch("/api/subscriptions/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          piano,
          periodicita,
          obbligoDiPagare: true,
          attivazioneImmediata: subito,
          // ⚠️ In che lingua ha letto QUESTA pagina. Il server non lo può
          // sapere da nessun'altra parte: non c'è nessuna colonna «lingua»
          // sull'utente, e le preferenze del browser non sono la scelta fatta
          // col selettore in alto. Da qui arriva la lingua della conferma
          // d'ordine, che è un documento contrattuale.
          lingua: lang,
        }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const { data } = (await r.json()) as { data: string };
      window.location.href = data;
    } catch {
      setErrore(t("ordine.errore"));
      setInCorso(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl px-5 py-12" data-testid="pagina-acquista">
      <h1 className="text-[30px] font-bold leading-tight tracking-tight text-foreground">
        {t("ordine.titolo")}
      </h1>
      <p className="mt-2 text-[16px] leading-7 text-muted-foreground">{t("ordine.sottotitolo")}</p>

      {/* ── ⚠️ LE QUATTRO COSE, DIRETTAMENTE SOPRA IL PULSANTE ────────────────
          Sono quelle dell'art. 51 comma 2. «Chiaro ed evidente» esclude che
          stiano dentro un pannello da aprire, un suggerimento a comparsa o un
          link; «direttamente prima» esclude che fra loro e il pulsante ci sia
          un altro passaggio. Per questo qui non c'è nessuna fisarmonica e il
          riquadro è attaccato al pulsante anche su un telefono. */}
      <dl
        className="mt-8 divide-y divide-slate-200 rounded-2xl border border-border bg-card"
        data-testid="acquista-riepilogo"
      >
        <div className="p-5">
          <dt className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t("ordine.cosa")}
          </dt>
          <dd className="mt-1 text-[18px] font-semibold text-foreground" data-testid="acquista-piano">
            Immaginia {NOME_PIANO[piano]}
          </dd>
        </div>
        <div className="p-5">
          <dt className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t("ordine.totale")}
          </dt>
          {/* ⚠️ Il TOTALE per periodo di fatturazione, IVA inclusa: sull'annuale
              si scrive il totale annuo, non l'equivalente mensile. È la voce che
              si sbaglia più spesso, ed è testuale nella lettera e). */}
          <dd className="mt-1 text-[22px] font-bold text-foreground" data-testid="acquista-totale">
            {annuale
              ? t("ordine.totale.annuale", { importo })
              : t("ordine.totale.mensile", { importo })}
          </dd>
        </div>
        <div className="p-5">
          <dt className="text-[13px] font-semibold uppercase tracking-wide text-muted-foreground">
            {t("ordine.durata")}
          </dt>
          <dd className="mt-1 text-[16px] leading-7 text-foreground" data-testid="acquista-durata">
            {annuale ? t("ordine.durata.annuale") : t("ordine.durata.mensile")}
          </dd>
          <dd className="mt-2 text-[16px] leading-7 text-foreground" data-testid="acquista-disdetta">{t("ordine.disdetta")}</dd>
          <dd className="mt-2 text-[16px] leading-7 text-foreground" data-testid="acquista-vincolo">
            {t("ordine.nessunVincolo")}
          </dd>
        </div>
      </dl>

      {/* Correggere un errore d'inserimento prima di inoltrare l'ordine non è
          gentilezza: lo pretende l'art. 13 del decreto sul commercio
          elettronico, e verso un consumatore non si può derogare. */}
      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
        <Link href="/prezzi" className="font-semibold text-marchio-testo underline" data-testid="acquista-cambia">
          {t("ordine.cambia")}
        </Link>
        <Link href="/termini" target="_blank" className="font-semibold text-marchio-testo underline">
          {t("ordine.termini")}
        </Link>
      </div>

      <div className="mt-8 space-y-4">
        {/* ⚠️ MAI PRESPUNTATE, e separate: sono due fatti giuridici diversi.
            La prima è il riconoscimento dell'obbligo di pagare — senza, il
            consumatore non è vincolato dal contratto. La seconda è la richiesta
            di partire subito, e porta con sé il riconoscimento che a servizio
            completamente fornito il recesso si perde. */}
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4">
          <input
            type="checkbox"
            checked={pagare}
            onChange={(e) => setPagare(e.target.checked)}
            data-testid="acquista-spunta-pagare"
            className="mt-1 size-5 shrink-0 accent-primary"
          />
          <span className="text-[16px] leading-7 text-foreground">
            {t("ordine.spunta.pagare", { importo })}
          </span>
        </label>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-4">
          <input
            type="checkbox"
            checked={subito}
            onChange={(e) => setSubito(e.target.checked)}
            data-testid="acquista-spunta-attivazione"
            className="mt-1 size-5 shrink-0 accent-primary"
          />
          <span className="text-[16px] leading-7 text-foreground">
            {t("ordine.spunta.attivazione")}
          </span>
        </label>
      </div>

      {!pagare && (
        <p className="mt-4 text-[15px] leading-6 text-muted-foreground" data-testid="acquista-mancante">
          {t("ordine.spunta.mancante")}
        </p>
      )}
      {errore && (
        <p className="mt-4 text-[15px] leading-6 text-red-700" data-testid="acquista-errore">
          {errore}
        </p>
      )}

      {/* ⚠️ IL TESTO DEL PULSANTE È UNA FORMULA DI LEGGE, non una scelta di
          copywriting: deve dire, letto da solo, che si paga. Se non lo dice, il
          consumatore non è vincolato dal contratto — e nessun'altra parte della
          pagina lo salva. */}
      <button
        type="button"
        onClick={ordina}
        disabled={!pagare || inCorso}
        data-testid="acquista-ordina"
        className="mt-6 w-full rounded-xl bg-primary px-6 py-4 text-[17px] font-bold text-primary-foreground transition disabled:cursor-not-allowed disabled:opacity-50"
      >
        {inCorso ? t("ordine.attesa") : t("ordine.pulsante")}
      </button>
    </main>
  );
};
