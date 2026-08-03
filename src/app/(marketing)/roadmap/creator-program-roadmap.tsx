const phases = [
  {
    phase: "Fase 0",
    title: "Fondamenta e regole",
    text: "Separiamo i progetti della community dai template ufficiali, definiamo candidature, revisioni, versioni, diritti, Qualified Use, ricorsi, AI e registro economico.",
  },
  {
    phase: "Fase 1",
    title: "12 Founding Creators",
    text: "Pilot chiuso di tre mesi: dodici creator verticali, brief pagati e fino a 288 template professionali in italiano e inglese. Durante la beta si pagano compensi reali, non royalty virtuali.",
  },
  {
    phase: "Fase 2",
    title: "Marketplace chiuso",
    text: "Candidature su invito, dashboard creator, revisioni motivate, eventi di utilizzo verificabili, antifrode, rendicontazione e pagamenti di prova.",
  },
  {
    phase: "Fase 3",
    title: "Royalties Pro trasparenti",
    text: "Quando esisteranno ricavi Pro stabili, un Creator Fund pubblico distribuirà valore in base agli utilizzi qualificati: creazione, personalizzazione ed esportazione reale del progetto.",
  },
  {
    phase: "Fasi 4–5",
    title: "Apertura e servizi",
    text: "Le candidature si apriranno soltanto dopo revisioni sostenibili, pagamenti verificati e gestione copyright stabile. In seguito arriveranno contatti protetti e incarichi personalizzati.",
  },
] as const;

const safeguards = [
  "Niente pagamenti per like, impression o aperture accidentali.",
  "I brief hanno slot limitati e compenso dichiarato prima del lavoro.",
  "Il creator mantiene il copyright; l’esclusiva lunga non è la regola.",
  "I contenuti non addestrano modelli AI senza consenso separato e remunerato.",
  "Le royalty derivano da un registro di eventi, non dai contatori della galleria.",
  "Ogni rifiuto è motivato e può essere sottoposto a ricorso.",
] as const;

export function CreatorProgramRoadmap() {
  return (
    <section
      data-testid="roadmap-creators-program"
      aria-labelledby="creators-roadmap-title"
      className="border-t border-white/10 bg-[#0f1115] text-[#f3f5f9]"
    >
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[14px] font-black uppercase tracking-[0.16em] text-fuchsia-300">
              Programma Creator
            </p>
            <span className="rounded-full border border-amber-700 bg-amber-950 px-3 py-1 text-[13px] font-bold text-amber-200">
              Progettato · non ancora attivo
            </span>
          </div>
          <h2
            id="creators-roadmap-title"
            className="mt-3 text-3xl font-black tracking-tight sm:text-5xl"
          >
            Immaginia Creators: brief pagati prima, royalty trasparenti dopo.
          </h2>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-slate-300">
            Non apriremo un deposito incontrollato di template. Costruiremo un
            percorso dalla community al lavoro professionale, con selezione,
            qualità verificabile, diritti chiari e un’economia comprensibile.
          </p>
        </div>

        <ol className="mt-10 grid gap-4 lg:grid-cols-5">
          {phases.map((item) => (
            <li
              key={item.phase}
              className="rounded-2xl border border-white/10 bg-[#171a21] p-5"
            >
              <p className="text-[13px] font-black uppercase tracking-[0.14em] text-fuchsia-300">
                {item.phase}
              </p>
              <h3 className="mt-2 text-xl font-bold text-white">{item.title}</h3>
              <p className="mt-3 text-[15px] leading-7 text-slate-400">{item.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-6 rounded-3xl border border-violet-900/70 bg-violet-950/25 p-6 sm:p-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-[13px] font-black uppercase tracking-[0.16em] text-violet-300">
              Regole non negoziabili
            </p>
            <h3 className="mt-3 text-2xl font-black text-white">
              Il marketplace non scarica tutto il rischio sui creator.
            </h3>
            <p className="mt-4 text-[16px] leading-7 text-slate-300">
              Il programma parte piccolo e manuale. L’automazione economica
              arriva soltanto dopo avere verificato qualità, sostenibilità dei
              pagamenti e protezioni contro copyright e manipolazioni.
            </p>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {safeguards.map((rule) => (
              <li
                key={rule}
                className="flex gap-3 rounded-2xl border border-white/10 bg-black/15 p-4 text-[15px] leading-6 text-slate-200"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 size-2 shrink-0 rounded-full bg-fuchsia-400"
                />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* ⚠️ `text-slate-400`, NON `text-slate-500` (3/8). Su questo fondo
            (#0f1115) lo slate-500 dà un contrasto di **3,97:1** — misurato da
            axe sulla pagina servita, non calcolato a mano — e la soglia per un
            testo da 14px è 4,5:1. Ha tenuto `main` rosso per dodici ore e la
            violazione è stata **viva su www.immaginia.com**, perché Vercel
            deploya anche quando la CI è rossa. Lo slate-400 misura zero
            violazioni ed è già il colore usato dalle schede qui sopra: non è
            una scelta estetica nuova, è quella che il componente aveva già. */}
        <p className="mt-6 text-[14px] leading-6 text-slate-400">
          Le percentuali economiche, i paesi abilitati e gli accordi fiscali
          saranno pubblicati soltanto dopo la relativa validazione legale e
          commerciale. Questa voce registra la direzione e le condizioni che
          l’implementazione dovrà rispettare.
        </p>
      </div>
    </section>
  );
}
