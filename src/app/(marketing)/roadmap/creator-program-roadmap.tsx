// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ QUESTA PAGINA NON PROMETTE COMPENSI, E IL MOTIVO NON È PRUDENZA (3/8).
//
// La prima versione di questa sezione diceva «brief pagati» e «Durante la beta
// si pagano compensi reali, non royalty virtuali». Il documento che la genera
// (`docs/IMMAGINIA-CREATORS.md`) si copriva — «ipotesi di pianificazione, non
// offerte contrattuali già pubblicate» — ma **la pagina pubblica era più forte
// del documento**: un creator che legge «si pagano compensi reali» e scrive ha
// in mano una promessa, non un'ipotesi. E quel programma non era mai passato da
// una decisione di Marco: né ROADMAP.md, né CONTINUA.md, né la coda canonica.
//
// ── LA DECISIONE VERA, PRESA DA MARCO IL 3/8 ──
// **Prima la strada gratuita** — galleria, profili pubblici, «usa come
// modello», reputazione e Quest, che esistono già e servono esattamente a far
// crescere i modelli. La parte retribuita si riprende **quando ci saranno
// ricavi**, non prima: oggi l'incasso è zero (le chiavi Stripe non ci sono e la
// beta è aperta), e un programma da 14–18k contro zero entrate non è un
// investimento, è una scommessa.
//
// Quindi qui si dichiara la DIREZIONE e l'ORDINE dei passi. Nessuna cifra,
// nessun invito a candidarsi, nessun compenso: quando ci saranno, saranno una
// riga in più, e sarà vera.
// ─────────────────────────────────────────────────────────────────────────────
const phases = [
  {
    phase: "Adesso",
    title: "La strada già aperta",
    text: "Pubblichi i tuoi progetti nella galleria, chiunque può usarli come modello, e chi lo fa arriva al tuo profilo. La reputazione si costruisce su fatti verificabili, non su un punteggio deciso da noi. Non c'è nessuna candidatura da fare: è attivo e gratuito.",
  },
  {
    phase: "Passo 1",
    title: "Le regole, prima del denaro",
    text: "Separare i progetti della community dai modelli ufficiali, e scrivere come funzionano candidature, revisioni, versioni, diritti e ricorsi. È lavoro di regole: non costa nulla a chi crea e va fatto comunque.",
  },
  {
    phase: "Passo 2",
    title: "Il registro degli utilizzi",
    text: "Contare che cosa viene davvero usato — creato, personalizzato, esportato — e non quante volte una miniatura è passata in una lista. Senza questo registro qualunque compenso futuro sarebbe basato su numeri che non significano niente.",
  },
  {
    phase: "Quando ci saranno ricavi",
    title: "La parte retribuita",
    text: "Immaginia oggi è interamente gratuita e non incassa nulla. Finché è così non apriamo brief e non promettiamo compensi: sarebbe una promessa che il conto non regge. Se e quando l'abbonamento genererà un incasso ricorrente, una parte tornerà a chi crea — e le condizioni saranno scritte prima, non dopo.",
  },
  {
    phase: "Più avanti",
    title: "Contatti e incarichi",
    text: "Dichiararsi disponibile al lavoro e ricevere contatti protetti da chi cerca. Viene dopo tutto il resto, perché ha senso solo quando il profilo pubblico è già una prova di quello che sai fare.",
  },
] as const;

const safeguards = [
  "Non c'è nessun compenso oggi, e questa pagina non ne promette nessuno.",
  "Se e quando ci saranno brief, avranno slot limitati e compenso dichiarato prima del lavoro.",
  "Nessun compenso legato a like, impression o aperture accidentali.",
  "Il creator mantiene il copyright; l’esclusiva lunga non è la regola.",
  "I contenuti non addestrano modelli AI senza consenso separato e remunerato.",
  "Ogni rifiuto è motivato e può essere sottoposto a ricorso.",
] as const;

export function CreatorProgramRoadmap() {
  return (
    <section
      data-testid="roadmap-creators-program"
      aria-labelledby="creators-roadmap-title"
      className="border-t border-rm-bordo bg-rm-bg text-rm-fg"
    >
      <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <div className="max-w-4xl">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-[14px] font-black uppercase tracking-[0.16em] text-rm-creator">
              Programma Creator
            </p>
            <span className="rounded-full border border-rm-nota-bordo bg-rm-nota-fondo px-3 py-1 text-[13px] font-bold text-rm-nota">
              Una direzione · non un programma aperto
            </span>
          </div>
          <h2
            id="creators-roadmap-title"
            className="mt-3 text-3xl font-black tracking-tight sm:text-5xl"
          >
            Immaginia Creators: prima la reputazione, il denaro solo quando ci
            sarà.
          </h2>
          <p className="mt-5 max-w-3xl text-lg leading-8 text-rm-fg-3">
            Non apriremo un deposito incontrollato di modelli, e non apriremo
            candidature retribuite finché Immaginia non incassa: promettere un
            compenso che il conto non regge è il modo più rapido di bruciare la
            fiducia di chi crea. Quello che c’è già — pubblicare, essere trovati,
            costruire una reputazione verificabile — è gratuito e attivo adesso.
          </p>
        </div>

        <ol className="mt-10 grid gap-4 lg:grid-cols-5">
          {phases.map((item) => (
            <li
              key={item.phase}
              className="rounded-2xl border border-rm-bordo bg-rm-superficie p-5"
            >
              <p className="text-[13px] font-black uppercase tracking-[0.14em] text-rm-creator">
                {item.phase}
              </p>
              <h3 className="mt-2 text-xl font-bold text-rm-fg">{item.title}</h3>
              <p className="mt-3 text-[15px] leading-7 text-rm-muted">{item.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-8 grid gap-6 rounded-3xl border border-rm-corso-bordo-2 bg-rm-corso-fondo-tenue p-6 sm:p-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-[13px] font-black uppercase tracking-[0.16em] text-rm-corso-2">
              Regole non negoziabili
            </p>
            <h3 className="mt-3 text-2xl font-black text-rm-fg">
              Quando arriverà, non scaricherà il rischio sui creator.
            </h3>
            <p className="mt-4 text-[16px] leading-7 text-rm-fg-3">
              Le regole si scrivono adesso, che non ci sono soldi in gioco:
              scriverle dopo vorrebbe dire scriverle mentre qualcuno aspetta di
              essere pagato. Queste valgono da subito come impegno, e nessuna di
              esse richiede che il programma sia aperto.
            </p>
          </div>

          <ul className="grid gap-3 sm:grid-cols-2">
            {safeguards.map((rule) => (
              <li
                key={rule}
                className="flex gap-3 rounded-2xl border border-rm-bordo bg-rm-velo p-4 text-[15px] leading-6 text-rm-fg-2"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 size-2 shrink-0 rounded-full bg-rm-creator-pieno"
                />
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* ⚠️ `text-rm-muted`, NON `text-rm-muted-2` (3/8). Su questo fondo
            (#0f1115) lo slate-500 dà un contrasto di **3,97:1** — misurato da
            axe sulla pagina servita, non calcolato a mano — e la soglia per un
            testo da 14px è 4,5:1. Ha tenuto `main` rosso per dodici ore e la
            violazione è stata **viva su www.immaginia.com**, perché Vercel
            deploya anche quando la CI è rossa. Lo slate-400 misura zero
            violazioni ed è già il colore usato dalle schede qui sopra: non è
            una scelta estetica nuova, è quella che il componente aveva già. */}
        <p className="mt-6 text-[14px] leading-6 text-rm-muted">
          Nessuna percentuale, nessun compenso e nessun paese sono stati decisi,
          e finché non lo saranno non troverai un numero scritto qui. Questa
          sezione registra la direzione e le condizioni che dovrà rispettare, non
          un programma a cui candidarsi.
        </p>
      </div>
    </section>
  );
}
