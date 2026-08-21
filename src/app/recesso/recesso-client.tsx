"use client";

// ─────────────────────────────────────────────────────────────────────────────
// IL MODULO DI RECESSO — LA PORTA CHE MANCAVA AL REGISTRO (10/8)
//
// ── PERCHÉ ESISTE ──
// Il registro delle richieste (`lib/server/recessi.ts`) e la rotta che le
// deposita (`api/recesso`) erano stati costruiti nello stesso blocco, e **niente
// li chiamava**: un registro senza una porta d'ingresso resta vuoto per sempre,
// e un pannello che mostra un registro vuoto dice «nessuna richiesta» quando la
// verità è «nessuno può farne». È la stessa famiglia di difetti della sonda che
// rassicura da spenta.
//
// ── PERCHÉ UN MODULO E NON SOLO L'EMAIL ──
// I Termini (sez. 11) indicano `info@immaginia.com`, ed è un canale valido:
// l'art. 54 del Codice del Consumo chiede una «dichiarazione esplicita», non un
// formato. Ma la stessa norma consente di offrire un modulo online — e per chi
// deve esercitare un diritto entro quattordici giorni la differenza fra
// «componi un'email spiegando cosa vuoi» e «premi un pulsante» è la differenza
// fra un diritto scritto e un diritto usato. L'email resta, questa si aggiunge.
//
// ── ⚠️ QUI NON SI MUOVE DENARO ──
// Questo modulo registra la richiesta e fa partire il conto dei quattordici
// giorni. Il rimborso lo esegue una persona sul cruscotto Stripe.
//
// ── LINGUE ──
// Italiano e inglese come le pagine legali, e per lo stesso motivo: la versione
// che fa fede è l'italiana, e una traduzione automatica di un testo che produce
// effetti giuridici è un rischio, non un servizio.
// ─────────────────────────────────────────────────────────────────────────────
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, Loader2 } from "lucide-react";

import { useI18n } from "@/lib/i18n";

type Tipo = "recesso" | "rimborso";
type Stato = "modulo" | "invio" | "fatto" | "errore";

const T = {
  it: {
    titolo: "Recesso e rimborso",
    intro:
      "Se sei un consumatore hai 14 giorni dalla conclusione del contratto per cambiare idea, senza dover dare nessuna motivazione. Da qui la tua richiesta viene registrata subito, con la data: è quella data che fa partire i 14 giorni entro cui dobbiamo rimborsarti.",
    tipo: "Che cosa stai chiedendo",
    recesso: "Recedo dal contratto (entro 14 giorni)",
    recessoNota: "Il ripensamento previsto dalla legge. Non serve motivarlo.",
    rimborso: "Chiedo un rimborso",
    rimborsoNota: "Per esempio un addebito che non ti aspettavi, o un problema del servizio.",
    motivo: "Vuoi dirci perché? (facoltativo)",
    motivoAiuto:
      "Il recesso è un diritto e non si motiva: questo campo puoi lasciarlo vuoto. Se lo compili ci aiuti a non far ripetere lo stesso problema a qualcun altro.",
    invia: "Invia la richiesta",
    inCorso: "Sto registrando…",
    fattoTitolo: "Richiesta registrata",
    fattoTesto:
      "Abbiamo registrato la tua richiesta con la data di oggi. Ti rimborsiamo entro 14 giorni, con lo stesso mezzo di pagamento che hai usato e senza costi per te. Riceverai una conferma via email.",
    erroreTitolo: "Non è stata registrata",
    erroreTesto:
      "Qualcosa non ha funzionato e la tua richiesta NON risulta registrata: non vogliamo lasciartelo credere. Scrivi subito a info@immaginia.com — vale come richiesta a tutti gli effetti, e la data che conta è quella della tua email.",
    riprova: "Riprova",
    email: "Preferisci scrivere? info@immaginia.com",
    termini: "Leggi la sezione 11 dei Termini",
    indietro: "Torna all'account",
  },
  en: {
    titolo: "Withdrawal and refunds",
    intro:
      "If you are a consumer you have 14 days from entering the contract to change your mind, with no reason needed. Filing here records your request immediately, with the date: that date starts the 14 days we have to refund you.",
    tipo: "What are you asking for",
    recesso: "I withdraw from the contract (within 14 days)",
    recessoNota: "The statutory cooling-off right. No reason required.",
    rimborso: "I am asking for a refund",
    rimborsoNota: "For example an unexpected charge, or a problem with the service.",
    motivo: "Want to tell us why? (optional)",
    motivoAiuto:
      "Withdrawal is a right and needs no reason: you can leave this empty. If you fill it in, you help us keep it from happening to someone else.",
    invia: "Send the request",
    inCorso: "Recording…",
    fattoTitolo: "Request recorded",
    fattoTesto:
      "We recorded your request with today's date. We will refund you within 14 days, using the same payment method you used, at no cost to you. You will get an email confirmation.",
    erroreTitolo: "It was not recorded",
    erroreTesto:
      "Something went wrong and your request is NOT recorded — we will not let you believe otherwise. Please write to info@immaginia.com straight away: that counts as a valid request, and the date that matters is the date of your email.",
    riprova: "Try again",
    email: "Prefer to write? info@immaginia.com",
    termini: "Read section 11 of the Terms",
    indietro: "Back to your account",
  },
} as const;

export const RecessoClient = () => {
  const { lang } = useI18n();
  const l = lang === "it" ? "it" : "en";
  const t = T[l];

  const [tipo, setTipo] = useState<Tipo>("recesso");
  const [motivo, setMotivo] = useState("");
  const [stato, setStato] = useState<Stato>("modulo");

  const invia = async () => {
    setStato("invio");
    try {
      // ⚠️ Rotta Hono aggiunta con uno statement singolo: non entra nel tipo
      // RPC del client, quindi `fetch` grezzo (vedi CLAUDE.md).
      const r = await fetch("/api/recesso", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ tipo, motivo: motivo.trim() || undefined }),
      });
      // ⚠️ Si guarda il CORPO, non solo lo stato: la conferma si dà solo se la
      // scrittura è davvero riuscita. Dire «registrata» a vuoto è la bugia
      // peggiore di questa pagina — la persona smette di insistere e il
      // termine di legge corre lo stesso.
      const dati = await r.json().catch(() => null);
      setStato(r.ok && dati?.ok === true ? "fatto" : "errore");
    } catch {
      setStato("errore");
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-2xl px-6 py-10 md:py-16">
        <Link
          href="/account"
          className="inline-flex items-center gap-2 text-[15px] font-medium text-marchio-testo hover:underline"
        >
          <ArrowLeft className="size-4" />
          {t.indietro}
        </Link>

        <h1 className="mt-6 text-[30px] font-bold leading-tight md:text-[36px]">{t.titolo}</h1>

        {stato === "fatto" ? (
          <div
            data-testid="recesso-fatto"
            className="mt-6 rounded-2xl border border-emerald-300 bg-emerald-500/10 p-5"
          >
            <p className="flex items-center gap-2 text-[18px] font-semibold text-emerald-900">
              <Check className="size-5" />
              {t.fattoTitolo}
            </p>
            <p className="mt-2 text-[16px] leading-relaxed text-emerald-900">{t.fattoTesto}</p>
          </div>
        ) : (
          <>
            <p className="mt-4 text-[16px] leading-relaxed text-foreground">{t.intro}</p>

            {stato === "errore" && (
              <div
                data-testid="recesso-errore"
                className="mt-6 rounded-2xl border border-red-300 bg-red-500/10 p-5"
              >
                <p className="text-[18px] font-semibold text-red-900">{t.erroreTitolo}</p>
                <p className="mt-2 text-[16px] leading-relaxed text-red-900">{t.erroreTesto}</p>
              </div>
            )}

            <fieldset className="mt-8">
              <legend className="text-[17px] font-semibold text-foreground">{t.tipo}</legend>
              <div className="mt-3 space-y-3">
                {(["recesso", "rimborso"] as const).map((v) => (
                  <label
                    key={v}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border p-4 hover:border-violet-400"
                  >
                    <input
                      type="radio"
                      name="tipo"
                      value={v}
                      data-testid={`recesso-tipo-${v}`}
                      checked={tipo === v}
                      onChange={() => setTipo(v)}
                      className="mt-1 size-4"
                    />
                    <span>
                      <span className="block text-[16px] font-medium">{t[v]}</span>
                      <span className="block text-[15px] leading-snug text-muted-foreground">
                        {v === "recesso" ? t.recessoNota : t.rimborsoNota}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="mt-8 block">
              <span className="text-[17px] font-semibold text-foreground">{t.motivo}</span>
              <span className="mt-1 block text-[15px] leading-snug text-muted-foreground">
                {t.motivoAiuto}
              </span>
              <textarea
                data-testid="recesso-motivo"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value.slice(0, 2000))}
                rows={4}
                /* ⚠️ 16px: sotto questa misura iOS ingrandisce da solo la
                   pagina al primo tocco, e il modulo diventa illeggibile. */
                className="mt-2 w-full rounded-xl border p-3 text-[16px] leading-relaxed"
              />
            </label>

            <button
              type="button"
              data-testid="recesso-invia"
              disabled={stato === "invio"}
              onClick={invia}
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-xl bg-violet-700 px-6 text-[16px] font-semibold text-primary-foreground disabled:opacity-60"
            >
              {stato === "invio" && <Loader2 className="size-4 animate-spin" />}
              {stato === "invio" ? t.inCorso : t.invia}
            </button>
          </>
        )}

        <p className="mt-8 text-[15px] text-muted-foreground">
          <a className="text-marchio-testo hover:underline" href="mailto:info@immaginia.com">
            {t.email}
          </a>
          {" · "}
          <Link className="text-marchio-testo hover:underline" href="/termini">
            {t.termini}
          </Link>
        </p>
      </div>
    </main>
  );
};
