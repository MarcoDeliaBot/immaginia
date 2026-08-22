import type { Metadata } from "next";
import Link from "next/link";

import { SCALA_BETA } from "@/features/premi/premi";
import { CONDIZIONI_SEGNALAZIONE } from "@/features/premi/segnalazioni";
import { PREZZO_ANNO } from "@/features/prezzi/prezzi";
import { Briciole } from "@/components/briciole";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import {
  BlocchiPagina,
  riscrittura,
} from "@/lib/page-content-react";

// ─────────────────────────────────────────────────────────────────────────────
// I BETA TESTER (30/7 — punto 3, decisione di Marco).
//
// ── LA COSA PIÙ IMPORTANTE DI QUESTA PAGINA È IL CRITERIO ──
// «Feedback veri» senza una definizione è una promessa che qualcuno si sentirà
// tradire: manda tre messaggi, non riceve niente, e ha ragione lui a
// arrabbiarsi. La scala è scritta col numero — due accolte valgono tre mesi,
// cinque ne valgono dodici — e le condizioni sono tre, verificabili.
//
// ⚠️ **IL CRITERIO È CAMBIATO IL 9/8, E NON PER GUSTO.** Questa pagina diceva
// «ha prodotto una correzione o è entrata nella roadmap»: due cose che
// decidiamo noi, dopo. I Termini di servizio (sez. 23), scritti l'8/8, dicono
// un'altra cosa — riproducibile coi passi indicati, non già nota, su una
// funzione pubblicata — e aggiungono «sono condizioni verificabili, non un
// giudizio». Erano **due criteri diversi sullo stesso programma**, e si
// escludevano su un caso che stava scritto proprio qui: fra le cose che
// «contano» c'era «manca una cosa che uso ogni giorno», cioè una richiesta di
// funzione, che la terza condizione esclude. Chi leggeva la pagina e chi
// leggeva il contratto riceveva risposte opposte sullo stesso messaggio.
// Vince il contratto: è il documento vincolante. Le tre frasi vengono adesso da
// `features/premi/segnalazioni.ts`, che leggono anche /premi e il pannello.
//
// ── E DICE ANCHE COSA NON VALE ──
// «Bello» non è una segnalazione. Dirlo prima costa una riga e risparmia una
// delusione a entrambe le parti — a chi scrive sperando in un premio, e a noi
// che dovremmo spiegare di no una volta per ognuno.
//
// ── PERCHÉ NON C'È UN MODULO D'ISCRIZIONE ──
// Non serve iscriversi per essere un beta tester: serve **segnalare**. Un
// modulo in più sarebbe una porta chiusa davanti a una porta aperta — chi ha
// un account e usa «Invia feedback» sta già facendo la cosa giusta.
// ─────────────────────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  title: "Diventa beta tester — Immaginia",
  description: `Segnalaci quello che non funziona e guadagni mesi di Pro: ${SCALA_BETA[0].segnalazioni} segnalazioni accettate valgono ${SCALA_BETA[0].mesi} mesi, ${SCALA_BETA[1].segnalazioni} ne valgono ${SCALA_BETA[1].mesi}.`,
  alternates: { canonical: "https://www.immaginia.com/beta" },
};

export default async function BetaPage() {
  const contenuto = await contenutoPubblicatoDiPagina("beta");
  return (
    <main className="mx-auto max-w-3xl px-5 py-14" data-testid="pagina-beta">
      <Briciole percorso="/beta" className="mt-0 mb-6 flex flex-wrap items-center gap-1.5 text-[14px] text-muted-foreground" />
      <h1 className="text-[38px] font-bold leading-tight tracking-tight text-foreground">
        {riscrittura(contenuto, "hero", "heading") ?? "Diventa beta tester"}
      </h1>
      <p className="mt-3 text-[17px] leading-7 text-muted-foreground">
        {riscrittura(contenuto, "hero", "body") ?? (
          <>
            Immaginia è nuovo, e le cose che non funzionano le trova chi lo usa
            — non chi lo scrive. Se ce le dici, ti paghiamo in mesi di Pro.
          </>
        )}
      </p>

      {/* ── LA SCALA, COL NUMERO ── */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2" data-testid="beta-scala">
        {SCALA_BETA.map((s) => (
          <div
            key={s.segnalazioni}
            data-testid={`beta-scalino-${s.segnalazioni}`}
            className="rounded-2xl border-2 border-violet-200 bg-primary/10 p-6"
          >
            <p className="text-[40px] font-bold leading-none text-marchio-testo">
              {s.mesi}
            </p>
            <p className="mt-1 text-[16px] font-semibold text-foreground">
              mesi di Pro gratis
            </p>
            <p className="mt-2 text-[15px] text-muted-foreground">
              con <strong>{s.segnalazioni} segnalazioni accettate</strong>
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[15px] text-muted-foreground">
        Dodici mesi di Pro valgono {PREZZO_ANNO} €. Non è un buono sconto: è
        l&apos;abbonamento intero.
      </p>

      {/* ── IL CRITERIO. È la parte che conta di tutta la pagina. ── */}
      <section className="mt-10 rounded-2xl border bg-card p-6" data-testid="beta-criterio">
        <h2 className="text-[22px] font-bold text-foreground">
          Cosa vuol dire «accettata»
        </h2>
        <p className="mt-2 text-[16px] leading-7 text-foreground">
          Una segnalazione è accolta quando soddisfa <strong>tutte e tre</strong>
          queste condizioni. Sono verificabili: non è un giudizio nostro, e se
          non la accogliamo ti diciamo <strong>quale delle tre manca</strong>.
        </p>
        <ul className="mt-4 space-y-2.5 text-[16px] leading-7 text-foreground">
          {CONDIZIONI_SEGNALAZIONE.map((c, i) => (
            <li key={c.id}>
              <strong>
                {i + 1}. {c.titolo}
              </strong>{" "}
              — {c.spiega}
            </li>
          ))}
        </ul>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            {/* Contrasto di notte (22/8): la scheda `bg-card` segue il tema e
                si fa scura, lo smeraldo scritto a mano no — 3,20. Lo smeraldo
                resta smeraldo, cambia la tonalita': emerald-400 fa 9,12.
                Di giorno la carta e' bianca e il 700 fa 5,48: non si tocca. */}
            <h3 className="text-base font-bold text-emerald-700 dark:text-emerald-400">Conta</h3>
            <ul className="mt-2 space-y-2 text-base leading-6 text-foreground">
              <li>«Il pulsante X non fa niente se prima faccio Y»</li>
              <li>«Su telefono questo testo esce dallo schermo»</li>
              <li>«Mi aspettavo che salvasse, e invece ho perso il lavoro»</li>
              <li>«Questo numero è sbagliato: dovrebbe dire X, dice Y»</li>
            </ul>
          </div>
          <div>
            <h3 className="text-base font-bold text-muted-foreground">Non conta</h3>
            <ul className="mt-2 space-y-2 text-base leading-6 text-muted-foreground">
              <li>«Bello», «Bravi», «Continuate così»</li>
              <li>«Non mi piace il viola»</li>
              <li>La stessa cosa segnalata due volte</li>
              <li>Cose che dipendono dal tuo computer o dalla tua rete</li>
              <li>«Manca una funzione che vorrei»</li>
            </ul>
          </div>
        </div>

        {/* ⚠️ Le richieste di funzione NON spariscono dalla pagina: cambiano
            posto. Sono utili e le vogliamo — ma la terza condizione chiede una
            funzione già pubblicata, quindi contarle per i mesi vorrebbe dire
            promettere una cosa che il contratto esclude. Tacerlo sarebbe
            peggio: chi ne manda cinque aspetterebbe dodici mesi che non
            arrivano. */}
        <p className="mt-5 text-base leading-7 text-foreground">
          <strong>E le idee?</strong> Le vogliamo, e le leggiamo tutte — ma non
          contano per i mesi: la terza condizione chiede una funzione che esista
          già. Per quelle c&apos;è la{" "}
          <Link href="/roadmap" className="underline">
            roadmap pubblica
          </Link>
          , dove si vota cosa costruiamo prima.
        </p>
        <p className="mt-3 text-base leading-7 text-foreground">
          Lo diciamo prima perché è giusto: senza un criterio scritto, «feedback
          vero» diventa una promessa che qualcuno si sente tradire — e avrebbe
          ragione.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="text-[22px] font-bold text-foreground">Come si fa</h2>
        <ol className="mt-3 space-y-2.5 text-[16px] leading-7 text-foreground">
          <li>
            <strong>1.</strong> Crea un account (è gratis) e usa Immaginia per
            quello che ti serve davvero — i difetti veri escono dall&apos;uso
            vero, non dalle prove.
          </li>
          <li>
            <strong>2.</strong> Quando qualcosa non va, mandalo da{" "}
            <strong>Invia feedback</strong>, nella barra laterale. Scrivi cosa
            stavi facendo e cosa ti aspettavi.
          </li>
          <li>
            <strong>3.</strong> Le segnalazioni accettate le trovi contate nella
            pagina <strong>Premi</strong>, insieme ai mesi che hai guadagnato.
          </li>
        </ol>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/sign-up"
          data-testid="beta-cta"
          className="rounded-xl bg-primary px-5 py-3 text-base font-semibold text-primary-foreground transition hover:brightness-110"
        >
          Crea un account gratis
        </Link>
        <Link
          href="/roadmap"
          className="rounded-xl border px-5 py-3 text-base font-semibold text-foreground transition hover:border-primary/50"
        >
          Guarda cosa stiamo costruendo
        </Link>
      </div>

      <p className="mt-8 text-nota leading-6 text-muted-foreground">
        {/* ⚠️ Qui c'era `euro(SCALA_BETA[1].mesi)`: il formattatore di VALUTA
            applicato a un numero di MESI. Rendeva «12» per combinazione —
            `euro(12)` passa da `euroDaCentesimi(1200)` — quindi la pagina era
            giusta per caso. Il giorno in cui la scala prendesse un valore non
            intero, o `euro()` imparasse il simbolo, questa riga avrebbe scritto
            «se ne guadagni 12 €» su una pagina pubblica. */}
        I mesi guadagnati si applicano da soli quando ti abboni: li trovi già
        scontati alla cassa. Se ne guadagni {SCALA_BETA[1].mesi} usi Immaginia
        Pro per un anno senza pagare niente.
      </p>
      <BlocchiPagina contenuto={contenuto} />
    </main>
  );
}
