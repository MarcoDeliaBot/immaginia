import type { Metadata } from "next";

import { venditeAperteAlPubblico } from "@/lib/server/modalita-vendite";
import { EventoPagina } from "@/features/marketing/evento-pagina";
import { EVENTI } from "@/features/marketing/pixel";
import Link from "next/link";
import { RITMO_GENERAZIONE } from "@/lib/image-prompt";

import { Briciole } from "@/components/briciole";
import { JsonLd } from "@/components/json-ld";
import { SiteFooter, SiteHeader } from "@/features/marketing/site-chrome";
import {
  CANVA_BUSINESS_ANNO,
  CANVA_PRO_ANNO,
  COSA_C_E_NELL_ULTRA,
  COSA_C_E_NEL_PRO,
  COSA_RESTA_GRATIS,
  PREZZO_ANNO,
  PREZZO_MESE,
  PREZZO_ULTRA_ANNO,
  PREZZO_ULTRA_MESE,
  euro,
  scontoSuCanva,
} from "@/features/prezzi/prezzi";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import {
  BlocchiPagina,
  riscrittura,
} from "@/lib/page-content-react";

import "../immaginia-landing.css"; // sistema visivo condiviso
import "./page.css"; // solo ciò che serve al confronto

// ─────────────────────────────────────────────────────────────────────────────
// IMMAGINIA CONTRO CANVA (30/7 — punto 8; riscritta il 2/8).
//
// ── PERCHÉ QUESTA PAGINA ESISTE ──
// «alternativa a Canva» e «Canva gratis» sono fra le ricerche più fatte della
// categoria: chi le scrive ha già un problema con Canva e sta cercando dove
// andare. È l'unica pagina del sito che intercetta qualcuno **mentre sta
// decidendo**.
//
// ── LA RISCRITTURA DEL 2/8 ──
// Marco: «sembra una grafica fatta da un bambino». Aveva ragione, e il motivo
// era strutturale: la pagina era scritta in Tailwind grezzo — un `h1`, un
// riquadro violetto, una `<table>` nuda — mentre tutto il resto del sito vive
// su `immaginia-landing.css`. Non era brutta per gusto: era **un altro sito**.
// Ora importa il sistema visivo condiviso e il telaio comune, come /modelli.
//
// ── E PERCHÉ DICE ANCORA COSA FA MEGLIO CANVA ──
// Una pagina di confronto in cui vinciamo su ogni riga non la crede nessuno, e
// chi la legge smette di credere anche alle righe vere. Canva ha centinaia di
// migliaia di modelli, un'app mobile vera e la stampa spedita a casa: dirlo
// costa tre righe e vale tutta la credibilità delle altre. Le tre righe sono
// difese da un controllo in `check-roadmap-consistency.mjs` e da una prova in
// `e2e/smoke-prezzi-invito.mjs`.
//
// ── I NUMERI SONO QUELLI VERI, E QUESTO È IL PUNTO ──
// I modelli sono **decine** (22 in `templates-seed.json` + 11 predefiniti), non
// centinaia come diceva la versione precedente e non migliaia. Su una pagina il
// cui unico argomento è l'onestà, un numero gonfiato è verificabile in un clic:
// si perde la riga *e* tutte le altre. La leva di vendita non è la quantità —
// quella la perdiamo comunque — ma il **ritmo**: loro un magazzino fermo, noi
// una collezione che cresce ogni giorno.
//
// ── E NIENTE SI PUÒ ANCORA COMPRARE ──
// Le chiavi Stripe non sono su Vercel: oggi il prodotto è **tutto gratuito**.
// Mostrare i prezzi come se fossero attivi sarebbe una promessa che il sito non
// mantiene al primo clic, quindi Pro e Ultra portano il marchio «in arrivo» —
// e la fonte è `PIANI_A_PAGAMENTO_ATTIVI`, una riga sola da cambiare.
//
// Nessuna lettura del database: pagina pubblica, e ogni visitatore sarebbe una
// lettura.
// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ LA DESCRIZIONE STA SOTTO I 160 CARATTERI, E NON È UN VEZZO (2/8).
// La prima versione ne aveva 197: `npm run test:seo` l'ha segnalata come
// **avviso**, non come errore, quindi il gate restava verde e la pagina è
// uscita così. Oltre i 160 Google tronca — e qui a cadere sarebbe stata
// proprio la coda col prezzo, cioè l'unica riga per cui una persona clicca su
// un confronto. È composta da valori variabili: se cambiano i prezzi,
// **rimisurare**, non fidarsi di com'era.
export const metadata: Metadata = {
  title: "Immaginia o Canva? Il confronto onesto — Immaginia",
  description: `Su Canva sfondo, ridimensiona e Brand Kit si pagano: da noi sono gratis. Oggi Immaginia è tutta gratuita; il Pro costerà ${PREZZO_ANNO} € l'anno contro ${CANVA_PRO_ANNO} €.`,
  alternates: { canonical: "https://www.immaginia.com/immaginia-vs-canva" },
};

/** Le àncore della barra laterale. L'ordine è quello di lettura. */
const SEZIONI = [
  { id: "panoramica", label: "Panoramica" },
  { id: "confronto", label: "Confronto" },
  { id: "perche", label: "Perché Immaginia" },
  { id: "canva-meglio", label: "Cosa fa meglio Canva" },
  { id: "piani", label: "I tre piani" },
  { id: "faq", label: "Domande" },
] as const;

/** Le cinque prove sopra la piega: si leggono in tre secondi o non servono. */
const PROVE = [
  {
    grande: "0 €",
    titolo: "Oggi si usa tutto",
    testo: "Pro e Ultra non sono ancora aperti. Nel frattempo il prodotto intero è gratuito.",
  },
  {
    grande: "Per sempre",
    titolo: "Il gratis resta gratis",
    testo: "Non è una promozione a scadenza. Il piano gratuito resta, per tutti.",
  },
  {
    grande: "Senza limiti",
    titolo: "Sfondo e ridimensiona",
    testo: "Le due funzioni per cui si compra Canva Pro. Da noi non si pagano.",
  },
  {
    grande: "Mai filigrana",
    titolo: "Anche senza account Pro",
    testo: "Quello che esporti è tuo e non porta il nostro nome addosso.",
  },
  {
    grande: `${scontoSuCanva()}% in meno`,
    titolo: "Quando il Pro aprirà",
    testo: `${PREZZO_ANNO} € l'anno contro i ${CANVA_PRO_ANNO} € di Canva Pro.`,
  },
] as const;

/**
 * Una riga del confronto.
 *
 * `esito` non è una decorazione: colora la riga e riempie l'ultima colonna. Ed
 * è l'unico posto in cui si dichiara di aver **perso** una riga — che è la cosa
 * che fa credere alle altre.
 */
type Esito = "noi" | "pari" | "loro";

interface Riga {
  cosa: string;
  nostro: string;
  loro: string;
  esito: Esito;
  vantaggio: string;
}

const GRUPPI: { titolo: string; righe: Riga[] }[] = [
  {
    titolo: "Crea e modifica",
    righe: [
      {
        cosa: "Editor completo",
        nostro: "Gratis, e senza tetto ai progetti",
        loro: "Gratis",
        esito: "pari",
        vantaggio: "Pari",
      },
      {
        cosa: "Rimuovere lo sfondo",
        nostro: "Gratis, quante volte vuoi",
        loro: "Solo con Canva Pro",
        esito: "noi",
        vantaggio: "Incluso nel gratis",
      },
      {
        cosa: "Ridimensionare un disegno",
        nostro: "Gratis, quante volte vuoi",
        loro: "Solo con Canva Pro",
        esito: "noi",
        vantaggio: "Incluso nel gratis",
      },
      {
        cosa: "Brand Kit",
        nostro: "Gratis. Multipli nel Pro",
        loro: "Solo con Canva Pro",
        esito: "noi",
        vantaggio: "Incluso nel gratis",
      },
      {
        cosa: "Controllo qualità del disegno",
        nostro: "Gratis: apre il disegno e ti avvisa prima che stampi",
        loro: "Non c'è",
        esito: "noi",
        vantaggio: "Solo su Immaginia",
      },
      {
        cosa: "Modelli pronti",
        nostro: "Decine, e ne nascono ogni giorno",
        loro: "Centinaia di migliaia",
        esito: "loro",
        vantaggio: "Vince Canva",
      },
    ],
  },
  {
    titolo: "AI e automazione",
    righe: [
      {
        cosa: "Generare immagini con l'AI",
        nostro: `Gratis. Fino a ${RITMO_GENERAZIONE.quante} ogni ${RITMO_GENERAZIONE.ogniMinuti} minuti, alta risoluzione in arrivo`,
        loro: "A crediti: finiti, si paga",
        esito: "noi",
        vantaggio: "Nessun credito da comprare",
      },
      {
        cosa: "Sottotitoli automatici ai video",
        nostro: "Gratis, e l'audio non esce dal tuo computer",
        loro: "Solo con Canva Pro",
        esito: "noi",
        vantaggio: "Incluso nel gratis",
      },
    ],
  },
  {
    titolo: "Esportazione e stampa",
    righe: [
      {
        cosa: "Esportare senza filigrana",
        nostro: "Sempre, anche dal piano gratuito",
        loro: "Sempre",
        esito: "pari",
        vantaggio: "Pari",
      },
      {
        cosa: "File pronto per la tipografia",
        nostro: "PDF da stampa ad alta risoluzione (×3)",
        loro: "Sì",
        esito: "pari",
        vantaggio: "Pari",
      },
      {
        cosa: "Dove lo stampi",
        nostro: "Doppia scelta: lo porti in tipografia oppure lo stampi in casa",
        loro: "Anche da loro il file si scarica",
        esito: "pari",
        vantaggio: "Il file resta tuo",
      },
      {
        cosa: "Stampa dei prodotti spedita a casa",
        nostro: "Non c'è attualmente: in arrivo",
        loro: "Integrata: ordini e ti arriva",
        esito: "loro",
        vantaggio: "Vince Canva",
      },
    ],
  },
  {
    titolo: "Accesso e prezzo",
    righe: [
      {
        cosa: "Dal telefono",
        nostro: "Il sito funziona da telefono perfettamente. App in arrivo",
        loro: "App dedicata",
        esito: "pari",
        vantaggio: "Si lavora da subito",
      },
      {
        cosa: "Quanto costa all'anno",
        nostro: `Oggi 0 €. Il Pro costerà ${PREZZO_ANNO} €`,
        loro: `${CANVA_PRO_ANNO} € (Business ${CANVA_BUSINESS_ANNO} €)`,
        esito: "noi",
        vantaggio: `${scontoSuCanva()}% in meno`,
      },
    ],
  },
];

/**
 * Il conto delle righe, CALCOLATO.
 *
 * La frase «ne vinciamo sei e ne perdiamo due» scritta a mano è una bugia in
 * attesa: basta aggiungere una riga alla tabella e il testo sopra la tabella
 * comincia a smentirla, senza che niente diventi rosso. Qui il numero non può
 * allontanarsi dai dati perché *viene* dai dati.
 */
const TUTTE = GRUPPI.flatMap((gruppo) => gruppo.righe);
const quante = (esito: Esito) => TUTTE.filter((riga) => riga.esito === esito).length;

/** «6» → «sei». Sopra il dieci si torna alla cifra: «diciassette» non si legge. */
const aParole = (n: number): string =>
  ["zero", "una", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci"][n] ??
  String(n);

/** Quattro motivi, ognuno con un fatto dentro. Nessun aggettivo da solo. */
const MOTIVI = [
  {
    titolo: "Il gratis non è un assaggio",
    testo:
      "Le tre funzioni per cui la gente compra Canva Pro — togliere lo sfondo, ridimensionare, tenere un Brand Kit — da noi stanno nel piano gratuito. Senza prova a tempo, senza filigrana, senza carta di credito.",
  },
  {
    titolo: "E resta gratis, per sempre",
    testo:
      "Il piano gratuito non è l'esca che sparisce quando arrivano i piani a pagamento. Pro e Ultra si aggiungono sopra: non tolgono niente a chi non paga, oggi né dopo.",
  },
  {
    titolo: "La stampa, doppia scelta",
    testo:
      "Scarichi un PDF ad alta risoluzione e decidi tu: lo porti in tipografia o lo stampi in casa. Il file è tuo e resta tuo — non è ostaggio del negozio di chi te lo ha fatto disegnare.",
  },
  {
    titolo: "Cresciamo ogni giorno, e si vede",
    testo:
      "Siamo una community appena nata: ogni giorno entrano modelli e prodotti nuovi, gratuiti e Pro. Un catalogo grande ma fermo è comodo una volta; uno che cresce ti serve tutti i mesi.",
  },
  {
    titolo: "Ti avvisa prima che tu stampi male",
    testo:
      "Il Controllo qualità apre il disegno e guarda dentro: testo troppo piccolo per quel foglio, contrasto sotto la soglia, foto ingrandite oltre i loro pixel — quelle che si sgranano solo in stampa, cioè quando è tardi. Su Canva non esiste niente del genere, a nessun prezzo.",
  },
  {
    titolo: "Quello che carichi resta tuo",
    testo:
      "Lo sfondo si toglie nel tuo browser e l'audio dei sottotitoli non esce dal tuo computer: non passano dai nostri server perché non ne hanno bisogno. È anche il motivo per cui non ti chiediamo soldi per usarli.",
  },
] as const;

/** Le tre righe che perdiamo. Si scrivono per prime, non per ultime. */
const CANVA_MEGLIO = [
  {
    titolo: "I modelli",
    testo:
      "Ne hanno centinaia di migliaia contro le nostre decine. Se cerchi il volantino esatto per una gelateria di paese, lì lo trovi oggi.",
  },
  {
    titolo: "La stampa spedita a casa",
    testo:
      "Da loro ordini i biglietti da visita e ti arrivano. Da noi, per ora, il file lo porti tu — in tipografia o alla stampante di casa.",
  },
  {
    titolo: "L'app per telefono",
    testo:
      "Loro hanno un'applicazione da scaricare. Il nostro sito funziona da telefono perfettamente, ma l'app vera è ancora in arrivo.",
  },
] as const;

/** I tre piani. `arrivo` è ciò che impedisce di vendere l'invendibile. */
const PIANI = [
  {
    nome: "Gratis",
    prezzo: "0 €",
    per: "per sempre",
    anno: "Nessuna carta, nessuna scadenza",
    voci: COSA_RESTA_GRATIS,
    arrivo: false,
    evidenza: true,
    cta: "Comincia adesso",
  },
  {
    nome: "Pro",
    prezzo: `${euro(PREZZO_MESE)} €`,
    per: "al mese",
    anno: `oppure ${PREZZO_ANNO} € all'anno`,
    voci: COSA_C_E_NEL_PRO,
    arrivo: true,
    evidenza: false,
    cta: "Avvisami quando apre",
  },
  {
    nome: "Ultra",
    prezzo: `${euro(PREZZO_ULTRA_MESE)} €`,
    per: "al mese",
    anno: `oppure ${PREZZO_ULTRA_ANNO} € all'anno`,
    voci: COSA_C_E_NELL_ULTRA,
    arrivo: true,
    evidenza: false,
    cta: "Avvisami quando apre",
  },
] as const;

/** Le obiezioni vere, quelle che una persona pensa e non scrive. */
const FAQ = [
  {
    q: "Immaginia è davvero gratis o è una prova?",
    a: "È gratis. Oggi lo è tutto il prodotto, perché i piani a pagamento non sono ancora aperti. E quando apriranno, il piano gratuito resterà gratuito per tutti e per sempre: Pro e Ultra aggiungono cose, non ne tolgono.",
  },
  {
    q: "Perché rimuovere lo sfondo da voi non si paga?",
    a: "Perché gira nel tuo browser, sul tuo computer, e a noi non costa niente. Su Canva è dietro l'abbonamento; da noi non ha senso far pagare una cosa che non ci costa.",
  },
  {
    q: "Posso stampare quello che creo?",
    a: "Sì, e hai la doppia scelta: scarichi il PDF ad alta risoluzione e lo porti in tipografia, oppure lo stampi in casa. I formati A4 e verticali sono già pronti per la stampa.",
  },
  {
    q: "C'è l'app per telefono?",
    a: "L'app è in arrivo. Nel frattempo il sito funziona da telefono perfettamente: apri il browser e lavori, senza scaricare niente e senza occupare memoria.",
  },
  {
    q: "Quanti modelli avete?",
    a: "Decine, e ne aggiungiamo ogni giorno — gratuiti e Pro. Canva ne ha centinaia di migliaia: su questo vincono loro, e non abbiamo motivo di raccontarla diversamente. Noi siamo una community appena nata, e il catalogo cresce insieme a lei.",
  },
  {
    q: "Cosa succede ai miei progetti se non passo mai a Pro?",
    a: "Restano tuoi: li apri, li modifichi e li scarichi senza filigrana, per sempre. Un progetto tenuto in ostaggio è il motivo per cui si cambia strumento, non per cui si paga.",
  },
] as const;

/**
 * Il segno nella colonna nostra: dice l'esito **senza affidarsi al colore**.
 *
 * Verde e ambra da soli non arrivano a chi non li distingue (WCAG 1.4.1), e su
 * una tabella il colore è l'unica cosa che di solito porta il verdetto. Qui il
 * glifo lo dice da sé: spuntato, pari, oppure «guarda che qui perdiamo».
 */
const Segno = ({ esito }: { esito: Esito }) => (
  <span className={`vs-segno vs-segno--${esito}`} aria-hidden="true">
    {esito === "noi" ? "✓" : esito === "pari" ? "=" : "!"}
  </span>
);

export default async function VsCanvaPage() {
  const contenuto = await contenutoPubblicatoDiPagina("immaginia-vs-canva");
  return (
    <>
      <SiteHeader />
      <main data-testid="pagina-vs-canva">
        <EventoPagina evento={EVENTI.prezzi} />
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: FAQ.map((voce) => ({
              "@type": "Question",
              name: voce.q,
              acceptedAnswer: { "@type": "Answer", text: voce.a },
            })),
          }}
        />

        {/* ── PANORAMICA ─────────────────────────────────────────────── */}
        <section id="panoramica" className="container vs-hero">
          <Briciole percorso="/immaginia-vs-canva" className="vs-briciole" />
          <span className="hero-badge">Confronto onesto · righe perse comprese</span>
          <h1>
            {riscrittura(contenuto, "hero", "heading") ?? (
              <>
                Immaginia o Canva?<br />
                <span className="em">Guarda cosa paghi.</span>
              </>
            )}
          </h1>
          <p className="lead vs-lead">
            Le tre funzioni per cui si passa a Canva Pro — togliere lo sfondo,
            ridimensionare un disegno, tenere un Brand Kit — da noi sono{" "}
            <strong>gratis</strong>. Non in prova per quattordici giorni:
            gratis. E oggi lo è tutto il resto, perché Pro e Ultra non sono
            ancora aperti.
          </p>
          <div className="hero-cta">
            <Link href="/sign-up" className="btn btn-magia btn-lg">
              Prova gratis, senza carta
            </Link>
            <Link href="#confronto" className="btn btn-ghost btn-lg">
              Vedi il confronto riga per riga
            </Link>
          </div>
          <p className="hero-note">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M5 13l4 4L19 7" />
            </svg>
            Nessuna carta di credito · Nessuna filigrana · Il gratuito resta gratuito
          </p>

          <div className="vs-prove">
            {PROVE.map((prova) => (
              <div key={prova.titolo} className="card vs-prova">
                <span className="vs-prova-num">{prova.grande}</span>
                <strong>{prova.titolo}</strong>
                <p>{prova.testo}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="container vs-layout">
          {/* La barra laterale è un aiuto alla scansione, non l'unica via:
              sparisce sotto i 1100px, dove il pollice scorre e basta. */}
          <aside className="vs-rail" aria-label="Sezioni della pagina">
            <nav>
              {SEZIONI.map((sezione) => (
                <a key={sezione.id} href={`#${sezione.id}`}>
                  {sezione.label}
                </a>
              ))}
            </nav>
          </aside>

          <div className="vs-main">
            {/* ── IL CONFRONTO ───────────────────────────────────────── */}
            <section id="confronto" className="sec vs-sec">
              <span className="eyebrow">Il confronto completo</span>
              <h2>Riga per riga, senza sconti a nessuno dei due</h2>
              <p className="lead">
                {TUTTE.length} righe. Ne vinciamo {aParole(quante("noi"))}, ne
                pareggiamo {aParole(quante("pari"))} e ne perdiamo{" "}
                {aParole(quante("loro"))} — e quelle perse sono scritte qui
                dentro, in mezzo alle altre, non nascoste in fondo.
              </p>

              <div className="vs-tabella-wrap">
                <table className="vs-tabella" data-testid="vs-tabella">
                  <caption className="vs-caption">
                    Immaginia contro Canva Pro, listino italiano.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Cosa</th>
                      <th scope="col" className="vs-col-noi">
                        Immaginia
                      </th>
                      <th scope="col">Canva Pro</th>
                      <th scope="col" className="vs-col-esito">
                        In pratica
                      </th>
                    </tr>
                  </thead>
                  {GRUPPI.map((gruppo) => (
                    <tbody key={gruppo.titolo}>
                      <tr className="vs-gruppo">
                        <th scope="colgroup" colSpan={4}>
                          {gruppo.titolo}
                        </th>
                      </tr>
                      {gruppo.righe.map((riga) => (
                        <tr key={riga.cosa} data-testid="vs-riga">
                          <th scope="row">{riga.cosa}</th>
                          {/* `data-etichetta` non è decorazione: sotto i 900px
                              la tabella diventa schede e l'intestazione di
                              colonna sparisce — senza, resterebbero due valori
                              senza sapere di chi sono. */}
                          <td
                            data-etichetta="Immaginia"
                            className={`vs-noi vs-noi--${riga.esito}`}
                          >
                            <Segno esito={riga.esito} />
                            {riga.nostro}
                          </td>
                          <td data-etichetta="Canva Pro" className="vs-loro">
                            {riga.loro}
                          </td>
                          <td
                            data-etichetta="In pratica"
                            className={`vs-esito vs-esito--${riga.esito}`}
                          >
                            {riga.vantaggio}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  ))}
                </table>
              </div>
              {/* ⚠️ LA SECONDA FRASE SI DERIVA (3/8). Era prosa scritta a mano,
                  e sopra la costante c'era scritto che «si cambia questa riga,
                  non sei pagine» — mentre in realtà nessuno la importava. Il
                  giorno dell'accensione dei pagamenti questa riga sarebbe
                  rimasta a dire il contrario del vero, su una pagina il cui
                  unico argomento è l'onestà. */}
              <p className="vs-nota" data-testid="vs-nota-prezzi">
                Prezzi di listino italiani, IVA inclusa, verificati il 30 luglio
                2026.{" "}
                {!venditeAperteAlPubblico() &&
                  "Su Immaginia oggi non si può pagare: i piani a pagamento sono in arrivo."}
              </p>
            </section>

            {/* ── PERCHÉ NOI ─────────────────────────────────────────── */}
            <section id="perche" className="sec vs-sec">
              <span className="eyebrow">Perché scegliere Immaginia</span>
              <h2>Quattro motivi, ognuno con un fatto dentro</h2>
              <div className="vs-motivi">
                {MOTIVI.map((motivo) => (
                  <article key={motivo.titolo} className="card vs-motivo">
                    <h3>{motivo.titolo}</h3>
                    <p>{motivo.testo}</p>
                  </article>
                ))}
              </div>
            </section>

            {/* ── COSA FA MEGLIO CANVA ───────────────────────────────────
                Una pagina in cui vinciamo su ogni riga non la crede nessuno,
                e chi la legge smette di credere anche alle righe vere. Il
                titolo è controllato dal gate: non cambiarne il testo. */}
            <section id="canva-meglio" className="sec vs-sec" data-testid="vs-onesta">
              <span className="eyebrow">Le righe che perdiamo</span>
              <h2>Cosa fa meglio Canva</h2>
              <div className="vs-onesta-box">
                {CANVA_MEGLIO.map((voce) => (
                  <div key={voce.titolo} className="vs-onesta-riga">
                    <strong>{voce.titolo}</strong>
                    <p>{voce.testo}</p>
                  </div>
                ))}
              </div>
              <p className="vs-onesta-chiusa">
                Se ti servono queste tre cose, <strong>Canva è la scelta
                giusta</strong> — e te lo diciamo noi, che avremmo tutto
                l&apos;interesse a tacerlo. Se invece ti serve un editor che non
                ti chieda un abbonamento per togliere uno sfondo, sei nel posto
                giusto: costa zero scoprirlo.
              </p>
            </section>

            {/* ── I TRE PIANI ────────────────────────────────────────── */}
            <section id="piani" className="sec vs-sec">
              <span className="eyebrow">I tre piani</span>
              <h2>Uno è aperto. Gli altri due arrivano</h2>
              <p className="lead">
                Oggi si usa il prodotto intero senza pagare, perché Pro e Ultra
                non sono ancora attivi. Quando apriranno, il gratuito resterà
                esattamente com&apos;è.
              </p>
              <div className="vs-piani" data-testid="vs-piani">
                {PIANI.map((piano) => (
                  <article
                    key={piano.nome}
                    className={`card vs-piano${piano.evidenza ? " vs-piano--ora" : ""}`}
                  >
                    <header className="vs-piano-top">
                      <h3>{piano.nome}</h3>
                      <span className={piano.arrivo ? "pill" : "pill pill-magia"}>
                        {piano.arrivo ? "In arrivo" : "Attivo adesso"}
                      </span>
                    </header>
                    <p className="vs-piano-prezzo">
                      {piano.prezzo} <span>{piano.per}</span>
                    </p>
                    <p className="vs-piano-anno">{piano.anno}</p>
                    <ul>
                      {piano.voci.map((voce) => (
                        <li key={voce}>{voce}</li>
                      ))}
                    </ul>
                    {piano.arrivo ? (
                      <Link href="/prezzi" className="btn btn-ghost btn-block">
                        {piano.cta}
                      </Link>
                    ) : (
                      <Link href="/sign-up" className="btn btn-magia btn-block">
                        {piano.cta}
                      </Link>
                    )}
                  </article>
                ))}
              </div>
              <p className="vs-nota">
                Canva Pro costa {CANVA_PRO_ANNO} € l&apos;anno e Canva Business{" "}
                {CANVA_BUSINESS_ANNO} €. Il nostro Pro costerà {PREZZO_ANNO} €:
                il {scontoSuCanva()}% in meno, con le funzioni che loro vendono
                già incluse nel nostro gratuito.
              </p>
            </section>

            {/* ── DOMANDE ────────────────────────────────────────────── */}
            <section id="faq" className="sec vs-sec">
              <span className="eyebrow">Domande frequenti</span>
              <h2>Quello che si chiede prima di cambiare</h2>
              <div className="vs-faq">
                {FAQ.map((voce) => (
                  <details key={voce.q} className="card vs-faq-voce">
                    <summary>{voce.q}</summary>
                    <p>{voce.a}</p>
                  </details>
                ))}
              </div>
            </section>

            {/* ── CHIUSURA ───────────────────────────────────────────── */}
            <section className="sec vs-sec">
              <div className="close-cta">
                <h2>Provalo adesso: oggi costa zero</h2>
                <p className="lead">
                  Non serve la carta, non c&apos;è una prova che scade e quello
                  che esporti non ha la nostra filigrana sopra. Se dopo mezz&apos;ora
                  Canva ti sembra ancora meglio, non hai perso niente.
                </p>
                <div className="hero-cta" style={{ justifyContent: "center" }}>
                  <Link href="/sign-up" className="btn btn-magia btn-lg">
                    Crea il tuo primo progetto
                  </Link>
                  <Link href="/prezzi" className="btn btn-ghost btn-lg">
                    Vedi i prezzi
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </div>
        <BlocchiPagina contenuto={contenuto} />
      </main>
      <SiteFooter />
    </>
  );
}
