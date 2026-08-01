import type { Metadata } from "next";

import { EventoPagina } from "@/features/marketing/evento-pagina";
import { EVENTI } from "@/features/marketing/pixel";
import Link from "next/link";

import { Briciole } from "@/components/briciole";
import {
  CANVA_BUSINESS_ANNO,
  CANVA_PRO_ANNO,
  PREZZO_ANNO,
  PREZZO_MESE,
  euro,
  scontoSuCanva,
} from "@/features/prezzi/prezzi";

// ─────────────────────────────────────────────────────────────────────────────
// IMMAGINIA CONTRO CANVA (30/7 — punto 8).
//
// ── PERCHÉ QUESTA PAGINA ESISTE ──
// «alternativa a Canva» e «Canva gratis» sono fra le ricerche più fatte della
// categoria: chi le scrive ha già un problema con Canva e sta cercando dove
// andare. È l'unica pagina del sito che intercetta qualcuno **mentre sta
// decidendo**.
//
// ── E PERCHÉ DICE ANCHE COSA FA MEGLIO CANVA ──
// Una pagina di confronto in cui vinciamo su ogni riga non la crede nessuno, e
// chi la legge smette di credere anche alle righe vere. Canva ha centinaia di
// migliaia di modelli, un'app mobile vera e la stampa integrata: dirlo costa
// tre righe e vale tutta la credibilità delle altre.
//
// Nessuna lettura del database: pagina pubblica, e ogni visitatore sarebbe una
// lettura.
// ─────────────────────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  title: "Immaginia o Canva? Il confronto onesto — Immaginia",
  description: `Rimuovere lo sfondo, ridimensionare e il Brand Kit su Canva sono a pagamento: su Immaginia no. Il Pro costa ${PREZZO_ANNO} € l'anno contro ${CANVA_PRO_ANNO} €, il ${scontoSuCanva()}% in meno.`,
  alternates: { canonical: "https://www.immaginia.com/immaginia-vs-canva" },
};

/** Una riga del confronto. `nostroMeglio` colora solo dove vinciamo davvero. */
const RIGHE: { cosa: string; nostro: string; loro: string; nostroMeglio: boolean }[] = [
  { cosa: "Editor completo", nostro: "Gratis", loro: "Gratis", nostroMeglio: false },
  { cosa: "Rimuovere lo sfondo", nostro: "Gratis", loro: "A pagamento", nostroMeglio: true },
  { cosa: "Ridimensionare un disegno", nostro: "Gratis", loro: "A pagamento", nostroMeglio: true },
  {
    cosa: "Brand Kit",
    nostro: "Gratis (multipli nel Pro)",
    loro: "A pagamento",
    nostroMeglio: true,
  },
  {
    cosa: "Generare immagini con l'AI",
    nostro: "Gratis, con un limite al giorno",
    loro: "A crediti",
    nostroMeglio: true,
  },
  { cosa: "Esportare senza filigrana", nostro: "Sempre", loro: "Sempre", nostroMeglio: false },
  {
    cosa: "Studio Video con sottotitoli automatici",
    nostro: "Gratis, e l'audio non esce dal tuo computer",
    loro: "A pagamento",
    nostroMeglio: true,
  },
  {
    cosa: "Modelli pronti",
    nostro: "Centinaia",
    loro: "Centinaia di migliaia",
    nostroMeglio: false,
  },
  {
    cosa: "App per telefono",
    nostro: "Sito, funziona da telefono",
    loro: "App dedicata",
    nostroMeglio: false,
  },
  { cosa: "Stampa dei prodotti", nostro: "Non c'è", loro: "Integrata", nostroMeglio: false },
];

export default function VsCanvaPage() {
  return (
    <main className="mx-auto max-w-4xl px-5 py-14" data-testid="pagina-vs-canva">
      <Briciole percorso="/immaginia-vs-canva" className="mt-0 mb-6 flex flex-wrap items-center gap-1.5 text-[14px] text-slate-500" />
      <EventoPagina evento={EVENTI.prezzi} />
      <h1 className="text-[38px] font-bold leading-tight tracking-tight text-slate-900">
        Immaginia o Canva?
      </h1>
      <p className="mt-3 max-w-2xl text-[17px] leading-7 text-slate-600">
        Il confronto onesto, compreso quello che Canva fa meglio di noi. Se
        cerchi un&apos;alternativa hai già capito cosa ti serve: qui trovi i
        fatti, non gli slogan.
      </p>

      <div className="mt-8 rounded-2xl border bg-violet-50 p-5">
        <p className="text-[17px] leading-7 text-slate-800">
          <strong>La differenza in una riga:</strong> le tre funzioni per cui la
          gente passa a Canva Pro — togliere lo sfondo, ridimensionare un
          disegno, tenere un Brand Kit — <strong>da noi sono gratis</strong>. E
          il Pro costa {PREZZO_ANNO} € l&apos;anno contro {CANVA_PRO_ANNO}: il{" "}
          {scontoSuCanva()}% in meno.
        </p>
      </div>

      <div className="mt-8 overflow-x-auto">
        <table
          className="w-full min-w-[36rem] border-collapse text-[15.5px]"
          data-testid="vs-tabella"
        >
          <thead>
            <tr className="border-b-2 text-left">
              <th className="py-3 font-semibold text-slate-900">&nbsp;</th>
              <th className="py-3 font-bold text-violet-700">Immaginia</th>
              <th className="py-3 font-semibold text-slate-600">Canva</th>
            </tr>
          </thead>
          <tbody>
            {RIGHE.map((r) => (
              <tr key={r.cosa} className="border-b" data-testid="vs-riga">
                <td className="py-3 pr-4 text-slate-800">{r.cosa}</td>
                <td
                  className={
                    r.nostroMeglio
                      ? "py-3 pr-4 font-semibold text-emerald-700"
                      : "py-3 pr-4 text-slate-700"
                  }
                >
                  {r.nostro}
                </td>
                <td className="py-3 text-slate-600">{r.loro}</td>
              </tr>
            ))}
            <tr className="border-b-2">
              <td className="py-3 pr-4 font-semibold text-slate-900">
                Prezzo all&apos;anno
              </td>
              <td className="py-3 pr-4 font-bold text-violet-700">{PREZZO_ANNO} €</td>
              <td className="py-3 text-slate-600">
                {CANVA_PRO_ANNO} € (Business {CANVA_BUSINESS_ANNO} €)
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* ── COSA FA MEGLIO CANVA ──
          Una pagina in cui vinciamo su ogni riga non la crede nessuno, e chi la
          legge smette di credere anche alle righe vere. */}
      <section className="mt-10" data-testid="vs-onesta">
        <h2 className="text-[24px] font-bold text-slate-900">Cosa fa meglio Canva</h2>
        <ul className="mt-3 space-y-2.5 text-[16px] leading-7 text-slate-700">
          <li>
            <strong>I modelli.</strong> Ne hanno centinaia di migliaia contro le
            nostre centinaia. Se cerchi il volantino esatto per una gelateria di
            paese, lì lo trovi.
          </li>
          <li>
            <strong>L&apos;app per telefono.</strong> La nostra è un sito che
            funziona bene da telefono, non un&apos;applicazione da scaricare.
          </li>
          <li>
            <strong>La stampa.</strong> Da loro ordini i biglietti da visita e te
            li spediscono. Da noi scarichi il file e vai in tipografia.
          </li>
        </ul>
        <p className="mt-4 text-[16px] leading-7 text-slate-700">
          Se ti servono queste tre cose, Canva è la scelta giusta — e te lo
          diciamo noi. Se ti serve un editor che non ti chieda un abbonamento per
          togliere uno sfondo, sei nel posto giusto.
        </p>
      </section>

      <div className="mt-10 flex flex-wrap gap-3">
        <Link
          href="/sign-up"
          className="rounded-xl bg-violet-600 px-5 py-3 text-[15.5px] font-semibold text-white transition hover:brightness-110"
        >
          Prova gratis, senza carta
        </Link>
        <Link
          href="/prezzi"
          className="rounded-xl border px-5 py-3 text-[15.5px] font-semibold text-slate-800 transition hover:border-primary/50"
        >
          Vedi i prezzi ({euro(PREZZO_MESE)} € al mese)
        </Link>
      </div>
    </main>
  );
}
