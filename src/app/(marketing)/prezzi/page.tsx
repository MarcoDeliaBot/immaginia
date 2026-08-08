import type { Metadata } from "next";

import { EventoPagina } from "@/features/marketing/evento-pagina";
import { EVENTI } from "@/features/marketing/pixel";
import Link from "next/link";

import { postiPromo } from "@/lib/server/promo";
import { Briciole } from "@/components/briciole";
import {
  CANVA_BUSINESS_ANNO,
  CANVA_PRO_ANNO,
  COSA_C_E_NEL_PRO,
  COSA_RESTA_GRATIS,
  PIANI_A_PAGAMENTO_ATTIVI,
  POSTI_PROMO,
  PREZZO_ANNO,
  PREZZO_MESE,
  PREZZO_PROMO,
  euro,
  mesiRegalati,
  scontoSuCanva,
} from "@/features/prezzi/prezzi";

// ─────────────────────────────────────────────────────────────────────────────
// QUANTO COSTA (30/7 — punto 7).
//
// Fino a oggi il prezzo non era scritto da nessuna parte: viveva dentro il
// checkout di Stripe. Chi arrivava sul sito non poteva saperlo senza cominciare
// a pagare, che è il modo più efficace di non vendere niente.
//
// ── LA PAGINA DICE ANCHE COSA RESTA GRATIS ──
// È la cosa che ci distingue davvero da Canva: sfondo, ridimensiona e brand kit
// da loro sono premium, da noi no. Una pagina che elenca solo il Pro fa pensare
// che senza non si faccia niente — e chi lo pensa non prova nemmeno.
//
// ── STATICA ──
// Nessuna lettura del database: è una pagina pubblica, e ogni visitatore
// sarebbe una lettura. Il 26/7 la quota Neon è finita davvero per meno di così.
// ─────────────────────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  title: "Prezzi — Immaginia",
  description: `Immaginia Pro costa ${euro(PREZZO_MESE)} € al mese o ${PREZZO_ANNO} € all'anno, il ${scontoSuCanva()}% meno di Canva. L'editor, i template e i font restano gratis.`,
  alternates: { canonical: "https://www.immaginia.com/prezzi" },
};

const Spunta = () => (
  <span aria-hidden="true" className="mt-1 shrink-0 text-emerald-600">
    ✓
  </span>
);

export default async function PrezziPage() {
  // Il numero dei posti e' VERO e in cache: un contatore inventato e' la cosa
  // che, scoperta, costa piu' di quanto la fretta faccia guadagnare — basta
  // una persona che torna dopo un mese e vede lo stesso numero.
  const promo = await postiPromo();

  return (
    <main className="mx-auto max-w-5xl px-5 py-14" data-testid="pagina-prezzi">
      <Briciole percorso="/prezzi" className="mt-0 mb-6 flex flex-wrap items-center gap-1.5 text-[14px] text-slate-500" />
      <EventoPagina evento={EVENTI.prezzi} />
      <h1 className="text-[38px] font-bold leading-tight tracking-tight text-slate-900">
        Quanto costa Immaginia
      </h1>
      <p className="mt-3 max-w-2xl text-[17px] leading-7 text-slate-600">
        L&apos;editor è gratis e resta gratis. Il Pro serve a chi usa l&apos;AI
        tutti i giorni e lavora in due o più persone.
      </p>

      <div className="mt-10 grid gap-5 md:grid-cols-2">
        {/* ── GRATIS ── */}
        <section className="rounded-2xl border bg-white p-6" data-testid="piano-gratis">
          <h2 className="text-[22px] font-bold text-slate-900">Gratis</h2>
          <p className="mt-1 text-[38px] font-bold leading-none text-slate-900">0 €</p>
          <p className="mt-2 text-[15px] text-slate-600">Per sempre, senza carta.</p>
          <ul className="mt-5 space-y-2.5">
            {COSA_RESTA_GRATIS.map((r) => (
              <li key={r} className="flex gap-2 text-[15.5px] leading-6 text-slate-700">
                <Spunta />
                {r}
              </li>
            ))}
          </ul>
          <Link
            href="/sign-up"
            className="mt-6 block rounded-xl border px-4 py-3 text-center text-[15.5px] font-semibold text-slate-800 transition hover:border-primary/50"
          >
            Comincia gratis
          </Link>
        </section>

        {/* ── PRO ── */}
        <section
          className="rounded-2xl border-2 border-violet-600 bg-white p-6"
          data-testid="piano-pro"
        >
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[22px] font-bold text-slate-900">Pro</h2>
            {/* ⚠️ IL CONTRASSEGNO «IN ARRIVO» SI DERIVA, NON SI SCRIVE (3/8).
                `PIANI_A_PAGAMENTO_ATTIVI` esisteva dal 2/8 con sopra un
                commento che la dichiarava «una riga sola da cambiare» per non
                vendere un abbonamento che non si può comprare — e **non la
                importava nessuno**. Era codice morto: cambiarla non cambiava
                niente, e questa pagina mostrava il prezzo pieno con un pulsante
                «Passa a Pro» senza dire da nessuna parte che il pagamento non
                esiste. ⚠️ E il prezzo non si scrive nemmeno qui dentro: la
                prima stesura di questo commento citava la cifra, e il gate
                «il prezzo si scrive una volta sola» l'ha giustamente bocciata —
                un commento che invecchia è una bugia come le altre.
                Adesso la riga è vera: da qui e da `/immaginia-vs-canva`. */}
            {!PIANI_A_PAGAMENTO_ATTIVI && (
              <span
                data-testid="prezzi-non-acquistabile"
                className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[13px] font-bold text-amber-900"
              >
                In arrivo — non ancora acquistabile
              </span>
            )}
            {/* La promozione ha senso solo se si può pagare: mostrare «restano
                N posti» su un piano che nessuno può comprare è un conto alla
                rovescia su una porta chiusa. */}
            {PIANI_A_PAGAMENTO_ATTIVI && (
              <span
                data-testid="prezzi-promo"
                className="rounded-full bg-violet-100 px-2.5 py-1 text-[13px] font-bold text-violet-800"
              >
                {promo.attiva
                  ? `${euro(PREZZO_PROMO)} € — restano ${promo.rimasti} posti`
                  : `Promozione finita: ${POSTI_PROMO} posti esauriti`}
              </span>
            )}
          </div>
          <p className="mt-1 text-[38px] font-bold leading-none text-slate-900">
            <span data-testid="prezzi-mese">{euro(PREZZO_MESE)} €</span>
            <span className="text-[17px] font-medium text-slate-500"> al mese</span>
          </p>
          <p className="mt-2 text-[15px] text-slate-600">
            Oppure <strong data-testid="prezzi-anno">{PREZZO_ANNO} € all&apos;anno</strong>:{" "}
            {mesiRegalati(PREZZO_MESE, PREZZO_ANNO)} mesi in regalo.
          </p>
          {/* La promozione ha una FINE dichiarata: senza, il prezzo di lancio
              diventa il prezzo, e alzarlo dopo sembra un rincaro. */}
          {promo.attiva && (
            <p className="mt-1 text-[14.5px] text-violet-800">
              Chi entra a {euro(PREZZO_PROMO)} € lo tiene per sempre. Dopo i
              primi {POSTI_PROMO} il prezzo è {euro(PREZZO_MESE)} €.
            </p>
          )}
          <ul className="mt-5 space-y-2.5">
            {COSA_C_E_NEL_PRO.map((r) => (
              <li key={r} className="flex gap-2 text-[15.5px] leading-6 text-slate-700">
                <Spunta />
                {r}
              </li>
            ))}
          </ul>
          {/* Il pulsante porta a `/sign-up` sia prima sia dopo l'accensione dei
              pagamenti — cambia però che cosa PROMETTE. Chiamarlo «Passa a Pro»
              quando il Pro non si può comprare fa credere che il clic apra un
              pagamento: porta invece a una registrazione gratuita, che durante
              la beta dà comunque tutto. Dirlo è più onesto ed è anche più
              efficace, perché la sorpresa non è una delusione. */}
          <Link
            href="/sign-up"
            data-testid="prezzi-cta-pro"
            className="mt-6 block rounded-xl bg-violet-600 px-4 py-3 text-center text-[15.5px] font-semibold text-white transition hover:brightness-110"
          >
            {PIANI_A_PAGAMENTO_ATTIVI ? "Passa a Pro" : "Entra nella beta — è gratis"}
          </Link>
          {!PIANI_A_PAGAMENTO_ATTIVI && (
            <p
              data-testid="prezzi-avviso-beta"
              className="mt-3 text-[14.5px] leading-6 text-slate-600"
            >
              I piani a pagamento non sono ancora attivi: <strong>oggi non si
              può comprare nulla</strong>. Durante la beta ogni funzione elencata
              qui sopra è già inclusa, gratis e senza carta di credito. Questi
              prezzi dicono quanto costerà, non quanto costa.
            </p>
          )}
        </section>
      </div>

      {/* ── IL CONFRONTO, COI NUMERI ITALIANI ── */}
      <section className="mt-12" data-testid="prezzi-confronto">
        <h2 className="text-[24px] font-bold text-slate-900">A confronto</h2>
        <p className="mt-1 text-[15.5px] text-slate-600">
          Prezzi di listino italiani, all&apos;anno.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[30rem] border-collapse text-[15.5px]">
            <tbody>
              <tr className="border-b">
                <td className="py-3 font-semibold text-slate-900">Immaginia Pro</td>
                <td className="py-3 text-right font-bold text-violet-700">{PREZZO_ANNO} €</td>
              </tr>
              <tr className="border-b">
                <td className="py-3 text-slate-700">Canva Pro</td>
                <td className="py-3 text-right text-slate-700">{CANVA_PRO_ANNO} €</td>
              </tr>
              <tr>
                <td className="py-3 text-slate-700">Canva Business</td>
                <td className="py-3 text-right text-slate-700">{CANVA_BUSINESS_ANNO} €</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[15.5px] leading-6 text-slate-700">
          Siamo il <strong>{scontoSuCanva()}% in meno</strong> di Canva Pro. E la
          differenza vera non è il prezzo: rimuovere lo sfondo, ridimensionare un
          disegno e tenere un Brand Kit da loro sono funzioni a pagamento — da noi
          l&apos;editor completo è gratis.
        </p>
      </section>

      <p className="mt-10 text-[14.5px] text-slate-500">
        Prezzi IVA inclusa. Si disdice quando vuoi, e i progetti restano tuoi:
        anche senza Pro puoi aprirli, modificarli e scaricarli.
      </p>
    </main>
  );
}
