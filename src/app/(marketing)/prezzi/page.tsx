import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { Briciole } from "@/components/briciole";
import { JsonLd } from "@/components/json-ld";
import { EventoPagina } from "@/features/marketing/evento-pagina";
import { EVENTI } from "@/features/marketing/pixel";
import { SiteFooter, SiteHeader } from "@/features/marketing/site-chrome";
// ⚠️ `mesiRegalati` si prende da `listino`, non da `prezzi`: quella di
// `prezzi` è la stessa funzione con un giro in euro davanti
// (`Math.round(x * 100)`), e qui i centesimi ce li ho già interi. Ogni
// passaggio per la virgola mobile su del denaro è un'occasione di sbagliare
// che non serve a niente: `7.9 * 12` fa `94.80000000000001`.
// ⚠️ `QUOTE` ARRIVA DA QUI, E NON COSTA NIENTE (10/8). Il commento storico
// accanto a `RIGHE_CONFRONTO` diceva che le quote vanno scritte a mano perché
// importarle costa 1.245 byte sul pacchetto dell'editor: quella misura vale per
// `KIT_PER_PIANO` di `features/brand`, che è un ALTRO modulo. `listino.ts`
// questa pagina lo importa già tre righe più su — prendere anche `QUOTE` da lì
// è un import in più su un file già caricato, cioè zero byte, e toglie di mezzo
// la classe di difetti che il commento stesso chiamava «un difetto in attesa»
// (l'8/8 la tabella diceva «5 GB» mentre l'elenco sopra diceva 25).
import { LISTINO, QUOTE, euroDaCentesimi, mesiRegalati } from "@/features/prezzi/listino";
import {
  CANVA_BUSINESS_ANNO,
  CANVA_PRO_ANNO,
  POSTI_PROMO,
  PREZZO_ANNO,
  PREZZO_MESE,
  euro,
  scontoSuCanva,
} from "@/features/prezzi/prezzi";
import { postiPromo } from "@/lib/server/promo";
import { contenutoPubblicatoDiPagina } from "@/lib/server/contenuto-pagina";
import {
  BlocchiPagina,
  riscrittura,
} from "@/lib/page-content-react";
import { venditeAperteAlPubblico } from "@/lib/server/modalita-vendite";

import "../immaginia-landing.css"; // sistema visivo condiviso
import "./page.css";

// ─────────────────────────────────────────────────────────────────────────────
// QUANTO COSTA — RIFATTA L'8/8 (blocco 2 del mandato di lancio).
//
// ── COS'ERA, E PERCHÉ NON BASTAVA ──
// La versione del 30/7 rispondeva a una domanda sola: «quanto costa il Pro?».
// Era una pagina onesta e minuscola: due schede, Tailwind grezzo, nessuna
// intestazione, nessun piè di pagina. Marco l'ha segnalata come difetto con
// tre parole esatte: «manca sia il footer che il header. Attenzione: manca
// anche l'Ultra».
//
// Mancava però una quarta cosa che nessuno aveva chiesto e che serve più delle
// altre tre: **il modo di scegliere fra mese e anno**. Senza, l'annuale è una
// riga di testo sotto il prezzo mensile — cioè la si legge dopo aver già
// deciso.
//
// ── IL SELETTORE NON HA JAVASCRIPT, ED È UNA SCELTA ──
// Sono due `<Link>`. Il periodo sta nell'indirizzo, il **server** sceglie il
// prezzo e rende la pagina già giusta. Cosa si ottiene, in concreto:
//
//   · La scelta sopravvive alla registrazione. Chi sceglie l'annuale, clicca
//     «Comincia», si registra e torna indietro, ritrova l'annuale — perché è
//     scritta nell'URL, non in uno stato React che il giro di autenticazione
//     azzera. Il mandato lo chiede esplicitamente.
//   · Un link si può condividere. «Guarda, costa questo» manda la pagina già
//     sul periodo di cui si sta parlando.
//   · Tastiera e lettori di schermo funzionano senza che io scriva una riga di
//     `role`, `aria-selected` o gestione delle frecce: sono link, e i link il
//     browser li sa già annunciare e attivare.
//   · **Nessun listino passa dal browser.** È la stessa ragione per cui i
//     prezzi non si scrivono nel JSX: l'unica fonte è `listino.ts`, letta dal
//     server. Un selettore in JavaScript avrebbe dovuto spedire al client
//     entrambe le fascie di prezzo per poterle alternare.
//
// Il costo è una navigazione al clic. Con `<Link scroll={false}>` è morbida —
// niente ricarica, niente salto in cima — che è esattamente il vincolo scritto
// nel mandato: «nessun salto fastidioso della pagina quando cambia il prezzo».
//
// ── I NUMERI NON SONO QUI DENTRO ──
// Nemmeno uno. Vengono tutti da `features/prezzi/listino.ts`, che dal 8/8 è la
// fonte unica del listino, e il cancello `check-roadmap-consistency.mjs`
// (righe 2172-2197) diventa rosso se in questo file compare una cifra scritta
// a mano. Il motivo l'ha pagato la home: contiene ancora 4,90 e 9,90 di un
// listino di due mesi fa, sopravvissuti perché erano testo.
//
// ── STATICA RISPETTO AL DATABASE ──
// L'unica lettura è `postiPromo()`, ed è in cache: è una pagina pubblica, e
// ogni visitatore sarebbe una lettura. Il 26/7 la quota Neon è finita per meno
// di così.
//
// ─────────────────────────────────────────────────────────────────────────────
// L'APERTURA RIFATTA IL 10/8 — QUATTRO COSE, E UNA MISURA CHE LE HA CHIESTE
//
// Marco è arrivato con un concept disegnato fuori dal progetto. I suoi prezzi
// erano tutti veri (verificati uno per uno contro `listino.ts`), ma toglieva
// tre cose che non si possono togliere — il rinnovo dal secondo anno, il
// prezzo mensile, e il confronto con Canva — e ne aggiungeva quattro che
// mancavano davvero. Sono quelle quattro, e basta quelle.
//
// ── LA MISURA CHE LE GIUSTIFICA (browser, build di produzione) ──
// A 1440×900 il primo prezzo cadeva a **929px**, cioè sotto la piega: si
// vedevano un titolo alto 280px e un sottotitolo, e nessun numero. E l'avviso
// «oggi non si può comprare nulla» stava a **1633px**, sepolto dentro la
// scheda Pro — due schermate sotto. A 375px era peggio: la scheda Pro a 1564px
// e l'avviso a 2652px, cioè oltre tre schermate.
// Quindi il problema non era estetico: la pagina teneva nascosta fino a metà
// scorrimento **l'unica cosa che cambia la lettura di tutti i prezzi**.
//
// ── LE QUATTRO ──
//  1. `.pz-beta` — la fascia della beta sale IN CIMA, sopra il selettore, e si
//     porta dietro il contrassegno `prezzi-avviso-beta` che prima viveva sotto
//     il pulsante del Pro. Non è un duplicato: è lo stesso avviso, spostato
//     dove si legge. Compare solo finché `PIANI_A_PAGAMENTO_ATTIVI` è falsa.
//  2. `.pz-perche` — una riga «per chi è» su ognuna delle tre schede. I testi
//     li ha scritti Marco. ⚠️ Nessuno dei tre dice «senza limiti»: l'AI e lo
//     spazio hanno quote, e prometterlo sul gratuito sarebbe la stessa classe
//     di frase che `tests/prezzi-verita.test.ts` esiste per impedire.
//  3. Le garanzie prendono un'icona ciascuna (scudo, ciclo, cartella). Sono
//     `<svg aria-hidden>`: decorano una frase che si legge già da sola.
//  4. Il confronto si raggruppa per categoria — un `<tbody>` per gruppo, con
//     l'intestazione in `scope="colgroup"`. Tredici righe di fila non si
//     leggono; cinque gruppi da due-tre sì.
//
// ── E IL CONTRASSEGNO DEL PRO NON MENTE PIÙ ──
// Diceva «Il più scelto» su un piano che **non ha mai venduto una copia**: i
// pagamenti sono spenti. È lo stesso identico difetto che questa pagina si
// rifiuta di fare trenta righe più sotto, dove il contatore «restano N posti»
// resta nascosto durante la beta perché sarebbe un numero inventato. Adesso si
// deriva: «Consigliato» finché non si vende, «Il più scelto» quando si venderà.
// ─────────────────────────────────────────────────────────────────────────────

export const metadata: Metadata = {
  title: "Prezzi — Immaginia",
  description: `Immaginia Pro costa ${euro(PREZZO_MESE)} € al mese o ${PREZZO_ANNO} € all'anno, il ${scontoSuCanva()}% meno di Canva. L'editor, i template e i font restano gratis.`,
  alternates: { canonical: "https://www.immaginia.com/prezzi" },
};

/** I due periodi, e il verso in cui si scrivono nell'indirizzo. */
type Periodo = "mensile" | "annuale";

/**
 * ⚠️ L'ANNUALE È QUELLO PRESELEZIONATO, e non per abitudine commerciale.
 * È la richiesta del mandato, e ha una ragione: l'annuale è **il prezzo più
 * basso al mese**. Aprire sul mensile significa mostrare per primo il numero
 * più alto e sperare che l'utente trovi da solo lo sconto.
 *
 * Qualunque valore diverso da `mensile` — assente, storto, ripetuto, scritto a
 * mano nella barra dell'indirizzo — vale annuale. Un parametro sporco non deve
 * produrre una pagina rotta, deve produrre quella predefinita.
 */
const leggiPeriodo = (grezzo: string | string[] | undefined): Periodo =>
  (Array.isArray(grezzo) ? grezzo[0] : grezzo) === "mensile" ? "mensile" : "annuale";

export default async function PrezziPage({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string | string[] }>;
}) {
  const periodo = leggiPeriodo((await searchParams).periodo);
  const annuale = periodo === "annuale";

  // Il numero dei posti è VERO e in cache: un contatore inventato è la cosa
  // che, scoperta, costa più di quanto la fretta faccia guadagnare — basta una
  // persona che torna dopo un mese e vede lo stesso numero.
  const promo = await postiPromo();
  const contenuto = await contenutoPubblicatoDiPagina("prezzi");

  // ⚠️ QUALE PREZZO SI MOSTRA LO DECIDE IL SERVER, E NON SOLO PER SICUREZZA.
  // Finché non si può pagare, la promozione non si annuncia: «restano 500
  // posti» su una porta chiusa è un conto alla rovescia su niente, e il primo
  // che ci casca è chi torna fra un mese e trova lo stesso numero. Quindi
  // durante la beta il listino esposto è quello pieno del primo anno.
  // ⚠️ Dall'ambiente, e **solo** `aperte` conta: in `collaudo` questa pagina
  // deve essere identica a com'e' a vendite spente.
  const PIANI_A_PAGAMENTO_ATTIVI = venditeAperteAlPubblico();
  const promoInVetrina = PIANI_A_PAGAMENTO_ATTIVI && promo.attiva;
  const proMese = promoInVetrina ? promo.mensileCent : LISTINO.pro.primoAnno.mensile;
  const proAnno = promoInVetrina ? promo.annualeCent : LISTINO.pro.primoAnno.annuale;
  const proRegalo = mesiRegalati(proMese, proAnno);

  // Il link all'altro periodo conserva tutto il resto dell'indirizzo? No: qui
  // non c'è altro. Se un giorno arrivassero altri parametri (una campagna, un
  // codice), andranno ricopiati — ed è il momento in cui questa riga va
  // cambiata, non prima.
  const linkPeriodo = (p: Periodo) => `/prezzi?periodo=${p}`;

  /** Una scheda-piano parla sempre di ENTRAMBI i periodi. */
  const Prezzo = ({
    meseCent,
    annoCent,
    testidMese,
    testidAnno,
  }: {
    meseCent: number;
    annoCent: number;
    testidMese?: string;
    testidAnno?: string;
  }) => (
    <>
      <div className="price">
        {/* ⚠️ Il numero grande è quello del periodo SCELTO, ma l'altro non
            sparisce mai: sta nella riga sotto. Nascondere il mensile quando si
            guarda l'annuale costringe a due clic per fare un confronto che è
            la decisione stessa che la persona sta prendendo. */}
        <span
          className="amt"
          data-testid={annuale ? testidAnno : testidMese}
        >
          {annuale ? euroDaCentesimi(annoCent) : euroDaCentesimi(meseCent)} €
        </span>
        <span className="per">{annuale ? " all'anno" : " al mese"}</span>
      </div>
      <p className="yr">
        {annuale ? (
          <>
            Equivale a <strong>{euroDaCentesimi(Math.round(annoCent / 12))} € al mese</strong>.
            Mese per mese costa{" "}
            <strong data-testid={testidMese}>{euroDaCentesimi(meseCent)} €</strong>.
          </>
        ) : (
          <>
            Oppure <strong data-testid={testidAnno}>{euroDaCentesimi(annoCent)} € all&apos;anno</strong>, e
            paghi {euroDaCentesimi(meseCent)} € al mese solo se resti mese per mese.
          </>
        )}
      </p>
    </>
  );

  return (
    <>
      <SiteHeader />

      <main data-testid="pagina-prezzi">
        {/* ⚠️ Le domande sono anche dati strutturati, con la stessa convenzione
            già usata da `/immaginia-vs-canva`. Le risposte NON sono riscritte
            per Google: `mainEntity` legge lo stesso array che rende i
            `<details>` qui sotto, quindi non possono divergere. Un `FAQPage`
            che promette risposte diverse da quelle in pagina è una violazione
            delle linee guida, non un'ottimizzazione — e diverge sempre, il
            giorno in cui qualcuno cambia solo una delle due copie. */}
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: DOMANDE.map((voce) => ({
              "@type": "Question",
              name: voce.d,
              acceptedAnswer: { "@type": "Answer", text: voce.r },
            })),
          }}
        />

        {/* ── APERTURA ───────────────────────────────────────────────────── */}
        <section className="sec pz-hero">
          <div className="container">
            <Briciole percorso="/prezzi" className="pz-briciole" />
            <EventoPagina evento={EVENTI.prezzi} />

            {/* ⚠️ IL TITOLO DEL CONCEPT NON ENTRA, NÉ COME `h1` NÉ COME
                SOPRATTITOLO (10/8, due decisioni di Marco in fila). «Prezzi
                semplici, senza sorprese» come `h1` è stato scartato subito: lo
                dice chiunque, mentre «L'editor è gratis» dice la nostra cosa,
                ed è il titolo che i motori hanno già indicizzato. Provato poi
                come soprattitolo, e scartato anche lì — in maiuscoletto
                spaziato è lungo il doppio della riga che decora e non aggiunge
                niente che l'`h1` non dica meglio una riga sotto.

                ⚠️ IL SOTTOTITOLO È PIÙ CORTO DI PRIMA, e non per gusto: su uno
                schermo da 375px occupava **171px in sei righe**, cioè da solo
                un quinto della schermata che deve arrivare al primo prezzo.
                Restano l'obiezione («gratis finché non ti serve qualcosa») e le
                tre cose che si pagano: è tutto quello che quella riga faceva. */}
            <div className="sec-head pz-intro">
              <p className="eyebrow">Prezzi</p>
              <h1>
                {riscrittura(contenuto, "hero", "heading") ?? (
                  <>L&apos;editor è gratis. Per sempre, davvero.</>
                )}
              </h1>
              <p className="lead">
                {riscrittura(contenuto, "hero", "body") ?? (
                  <>
                    Non «gratis finché non ti serve qualcosa»: sfondo, formati,
                    font e modelli sono inclusi. Si paga solo per l&apos;AI di
                    tutti i giorni, lo spazio e il lavoro in più persone.
                  </>
                )}
              </p>
            </div>

            {/* ── LA FASCIA DELLA BETA ─────────────────────────────────────
                ⚠️ STA QUI, SOPRA I PREZZI, E NON È UNA SCELTA GRAFICA. Misurato
                il 10/8 sulla versione precedente: questo stesso avviso viveva
                sotto il pulsante del Pro, a 1633px su desktop e a 2652px su
                telefono. Cioè chi leggeva i tre prezzi — tutti — li leggeva
                credendo di poterli pagare, e scopriva il contrario due
                schermate dopo, ammesso che arrivasse.
                Sparisce da sé quando i pagamenti si accendono: la condizione è
                la stessa costante che governa i pulsanti e il contrassegno. */}
            {!PIANI_A_PAGAMENTO_ATTIVI && (
              <div className="pz-beta" data-testid="prezzi-fascia-beta">
                <span className="pz-beta-ic" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                    <path d="M12 3v2M12 19v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M3 12h2M19 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" strokeLinecap="round" />
                    <circle cx="12" cy="12" r="4" />
                  </svg>
                </span>
                <div>
                  <p className="pz-beta-titolo">Oggi è tutto gratis in beta</p>
                  {/* ⚠️ CORTA DI PROPOSITO. La prima stesura diceva la stessa
                      cosa in tre frasi e su un telefono occupava sei righe: un
                      avviso lungo si salta, e questo è l'unico che non si può
                      saltare. Restano i tre fatti — quando valgono i prezzi,
                      che oggi non si compra, che non serve la carta. */}
                  <p className="pz-beta-riga" data-testid="prezzi-avviso-beta">
                    Questi sono i prezzi dal lancio:{" "}
                    <strong>oggi non si può comprare nulla</strong> e non serve
                    la carta. Tutto quello che vedi qui sotto è già incluso.
                  </p>
                </div>
              </div>
            )}

            {/* ── IL SELETTORE ─────────────────────────────────────────────
                `aria-current` è il pezzo che conta: dice al lettore di schermo
                quale dei due è quello attivo. Senza, si sentono due link
                identici e si deve indovinare. */}
            {/* ⚠️ LO SCONTO È USCITO DALLA PILLOLA (10/8), E LA MISURA DICE
                PERCHÉ. Stava dentro il link «Annuale» come contrassegno in
                linea: a 375px «2 mesi gratis» andava a capo su due righe, a
                320px su tre, e la pillola cresceva da 44px a 66 per contenerlo.
                Non sbordava e non veniva tagliato — misurato — ma era il
                comando più importante della pagina reso storto proprio dove lo
                schermo è più stretto.
                Adesso è un elemento a sé accanto alla pillola: non va a capo
                mai (`white-space: nowrap`), e quando lo spazio finisce è LUI
                che scende sotto, intero, invece di deformare il selettore.
                ⚠️ La coda per chi ascolta non è un ornamento: staccato dal
                link, «2 mesi gratis» da solo non direbbe più a quale dei due
                periodi si riferisce. */}
            <div className="pz-periodo-riga">
              <nav className="pz-periodo" aria-label="Periodo di pagamento" data-testid="prezzi-periodo">
                <Link
                  href={linkPeriodo("annuale")}
                  scroll={false}
                  aria-current={annuale ? "true" : undefined}
                  data-testid="periodo-annuale"
                >
                  Annuale
                </Link>
                <Link
                  href={linkPeriodo("mensile")}
                  scroll={false}
                  aria-current={annuale ? undefined : "true"}
                  data-testid="periodo-mensile"
                >
                  Mensile
                </Link>
              </nav>
              <p className="pz-sconto" data-testid="prezzi-sconto-annuale">
                {proRegalo} mesi gratis
                <span className="sr-only"> scegliendo il pagamento annuale</span>
              </p>
            </div>

            {/* ── LE TRE SCHEDE ──────────────────────────────────────────── */}
            <div className="pz-piani">
              {/* ── GRATIS ── */}
              <article className="plan card pz-piano" data-testid="piano-gratis">
                <header className="pz-piano-header">
                  <span className="pz-piano-ic" aria-hidden="true">
                    <IconaPiano nome="gratis" />
                  </span>
                  <h2>Gratis</h2>
                </header>
                <div className="price">
                  <span className="amt">0 €</span>
                  <span className="per"> per sempre</span>
                </div>
                <p className="yr">Senza carta di credito. Non te la chiediamo nemmeno dopo.</p>
                {/* ⚠️ «Per iniziare con l'editor completo», e NON «senza
                    limiti»: l'AI ha 40 operazioni al mese e lo spazio 500 MB.
                    La riga sotto le elenca entrambe — una promessa di
                    illimitatezza tre righe sopra le proprie quote è il modo
                    più veloce di farsi dare del bugiardo. */}
                <p className="pz-perche">Per iniziare con l&apos;editor completo</p>
                <ul className="pz-punti">
                  {PUNTI_GRATIS.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <div className="pz-cta">
                  <Link href="/sign-up" className="btn btn-ghost btn-block">
                    Comincia gratis
                  </Link>
                </div>
              </article>

              {/* ── PRO ── */}
              <article className="plan pro card pz-piano" data-testid="piano-pro">
                <header className="pz-piano-header">
                  <span className="pz-piano-ic" aria-hidden="true">
                    <IconaPiano nome="pro" />
                  </span>
                  <h2>Pro</h2>
                  {/* ⚠️ «CONSIGLIATO», E NON TORNA «IL PIÙ SCELTO» DA SOLO.
                      La prima stesura lo faceva dipendere da
                      `PIANI_A_PAGAMENTO_ATTIVI`, cioè il giorno dell'accensione
                      della cassa la pagina avrebbe ricominciato a dire «il più
                      scelto» con zero abbonamenti venduti — lo stesso identico
                      difetto di prima, solo rimandato e senza nessuno a
                      guardarlo. Marco l'ha corretto il 10/8: quella frase è
                      un'affermazione sui clienti, quindi si potrà scrivere solo
                      quando ci saranno i dati per dimostrarla, e solo con una
                      sua autorizzazione esplicita. Non è una costante che la
                      sblocca: è una decisione, e le decisioni non si automatizzano.
                      «Consigliato» invece è vero sempre — lo consigliamo noi. */}
                  <span className="pro-badge">Consigliato</span>
                </header>

                {/* ⚠️ IL CONTRASSEGNO SI DERIVA, NON SI SCRIVE (3/8).
                    `PIANI_A_PAGAMENTO_ATTIVI` è esistita per un giorno senza
                    che la importasse nessuno: era codice morto, e intanto
                    questa pagina vendeva un abbonamento che non si poteva
                    comprare. Ne compare **esattamente uno** dei due, ed è la
                    prova che gira in CI a garantirlo. */}
                {!PIANI_A_PAGAMENTO_ATTIVI && (
                  <span className="pill" data-testid="prezzi-non-acquistabile">
                    In arrivo — non ancora acquistabile
                  </span>
                )}
                {PIANI_A_PAGAMENTO_ATTIVI && (
                  <span className="pill pill-scintilla" data-testid="prezzi-promo">
                    {promo.attiva
                      ? `Primi ${POSTI_PROMO}: restano ${promo.rimasti} posti`
                      : `Promozione finita: ${POSTI_PROMO} posti esauriti`}
                  </span>
                )}

                <Prezzo
                  meseCent={proMese}
                  annoCent={proAnno}
                  testidMese="prezzi-mese"
                  testidAnno="prezzi-anno"
                />

                {/* ⚠️ COSA SI PAGA DOPO, SCRITTO GRANDE COME IL RESTO.
                    Il mandato vieta «aumenti nascosti in note minuscole», e un
                    prezzo di lancio che diventa il prezzo senza dirlo fa
                    sembrare un rincaro una cosa che era scritta dall'inizio. */}
                {promoInVetrina && (
                  <p className="pz-dopo">
                    Questo prezzo <strong>resta il tuo</strong> a ogni rinnovo, finché non
                    interrompi. Dopo i primi {POSTI_PROMO} posti si entra a{" "}
                    {euroDaCentesimi(LISTINO.pro.primoAnno.mensile)} € al mese.
                  </p>
                )}
                {!promoInVetrina && (
                  <p className="pz-dopo">
                    <strong>Rinnovo dal secondo anno:</strong>{" "}
                    {euroDaCentesimi(LISTINO.pro.rinnovo.annuale)} € all&apos;anno
                    ({euroDaCentesimi(LISTINO.pro.rinnovo.mensile)} € al mese).
                  </p>
                )}

                <p className="pz-perche">Per creator e piccoli studi</p>

                <ul className="pz-punti">
                  {PUNTI_PRO.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>

                {/* ── ⚠️ DOVE PORTA QUESTO PULSANTE (corretto il 10/8) ────────
                    Prima portava a `/sign-up` **in tutti e due i casi**: con i
                    pagamenti accesi avrebbe detto «Passa a Pro» e mandato al
                    modulo d'iscrizione, che per chi è già entrato rimanda in
                    dashboard. Cioè un pulsante che vende e non vende niente,
                    su una pagina indicizzata.
                    Adesso: a pagamenti spenti resta l'invito alla beta; a
                    pagamenti accesi porta a `/acquista`, **con il periodo che
                    la persona sta guardando** — se sceglie l'annuale e alla
                    cassa trova il mensile, il prezzo che legge non è quello che
                    paga. */}
                <div className="pz-cta">
                  <Link
                    href={
                      PIANI_A_PAGAMENTO_ATTIVI
                        ? `/acquista?piano=pro&periodicita=${periodo}`
                        : "/sign-up"
                    }
                    data-testid="prezzi-cta-pro"
                    className="btn btn-magia btn-block btn-lg"
                  >
                    {PIANI_A_PAGAMENTO_ATTIVI ? "Passa a Pro" : "Entra nella beta — è gratis"}
                  </Link>
                  {/* ⚠️ L'AVVISO ESTESO NON È SPARITO: è salito nella fascia in
                      cima alla pagina (`prezzi-fascia-beta`), dove lo si legge
                      PRIMA dei prezzi invece che due schermate sotto. Qui resta
                      una riga sola, perché chi ha appena letto il pulsante deve
                      poter sapere dov'è finito il pagamento senza risalire. */}
                  {!PIANI_A_PAGAMENTO_ATTIVI && (
                    <p className="pz-dopo mt-3">
                      Ti iscrivi alla beta: nessun addebito, nessuna carta.
                    </p>
                  )}
                </div>
              </article>

              {/* ── ULTRA ──
                  ⚠️ L'Ultra è la scheda che mancava, ed è anche quella che si
                  può sbagliare più facilmente: la sua funzione distintiva — le
                  canzoni con voce — NON esiste ancora. Le voci di
                  `COSA_C_E_NELL_ULTRA` che non sono pronte portano «— in
                  arrivo» in fondo, e il piano non è acquistabile finché il
                  motore musicale non è vero. Venderlo prima sarebbe la stessa
                  cosa che il mandato vieta al Pro. */}
              <article className="plan card pz-piano" data-testid="piano-ultra">
                <header className="pz-piano-header">
                  <span className="pz-piano-ic" aria-hidden="true">
                    <IconaPiano nome="ultra" />
                  </span>
                  <h2>Ultra</h2>
                </header>
                <Prezzo meseCent={LISTINO.ultra.mensile} annoCent={LISTINO.ultra.annuale} />
                <p className="pz-dopo">
                  Nessun aumento programmato: l&apos;Ultra costa così anche al
                  rinnovo.
                </p>
                <p className="pz-perche">Per chi usa molta AI e gestisce più brand</p>

                <ul className="pz-punti">
                  {PUNTI_ULTRA.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                {/* ── ⚠️ L'ULTRA NON SI COMPRA, E LO DICE (10/8) ──────────────
                    Decisione di Marco: il Pro si accende per primo, l'Ultra
                    resta fermo finché 100 GB, 1.500 operazioni AI, la musica
                    con voce e l'accesso anticipato non sono capacità che
                    riusciamo davvero a erogare. Oggi non lo sono: il tetto
                    globale dello spazio è **8 GiB per tutto il prodotto** e
                    quello dell'AI 20.000 operazioni al mese, il motore
                    musicale produce strumentali, e per «le novità in prova per
                    primo» non esiste una riga di codice.
                    Quindi qui non c'è nessun collegamento a `/acquista`: c'è un
                    pulsante **spento**, che è la cosa onesta da mettere sotto un
                    prezzo che non si può ancora pagare. Prima il pulsante
                    diceva «Passa a Ultra» e portava a `/sign-up`. */}
                <div className="pz-cta">
                  {PIANI_A_PAGAMENTO_ATTIVI ? (
                    <button
                      type="button"
                      disabled
                      data-testid="prezzi-cta-ultra"
                      className="btn btn-ghost btn-block"
                      aria-describedby="ultra-non-acquistabile"
                    >
                      Non ancora acquistabile
                    </button>
                  ) : (
                    <Link
                      href="/sign-up"
                      data-testid="prezzi-cta-ultra"
                      className="btn btn-ghost btn-block"
                    >
                      Entra nella beta — è gratis
                    </Link>
                  )}
                  <p
                    id="ultra-non-acquistabile"
                    data-testid="prezzi-ultra-non-acquistabile"
                    className="pz-dopo mt-3"
                  >
                    L&apos;Ultra <strong>non è ancora in vendita</strong>. Durante la
                    beta le funzioni sono già incluse gratis.
                  </p>
                </div>
              </article>
            </div>

            {/* ── LE TRE OBIEZIONI VERE ───────────────────────────────────
                ⚠️ L'ICONA È DECORAZIONE, E LO DICHIARA. Ogni `<svg>` porta
                `aria-hidden`: la frase accanto si legge già da sola, e un
                lettore di schermo che annunciasse «immagine» prima di ogni
                garanzia aggiungerebbe rumore, non informazione. Sono disegnate
                a mano con `stroke: currentColor` — nessun file, nessuna
                richiesta di rete, e il colore lo eredita dal testo. */}
            <div className="pz-garanzie">
              {GARANZIE.map((g) => (
                <p className="pz-garanzia" key={g.titolo}>
                  <span className="pz-garanzia-ic" aria-hidden="true">
                    <Icona nome={g.icona} />
                  </span>
                  <span>
                    <strong>{g.titolo}</strong> {g.testo}
                  </span>
                </p>
              ))}
            </div>
          </div>
        </section>

        {/* ── IL CONFRONTO ─────────────────────────────────────────────────
            Due tabelle in una sezione sola: cosa cambia fra i nostri piani, e
            quanto costiamo rispetto a Canva. Chi arriva qui sta facendo
            entrambe le domande insieme. */}
        <section className="sec pz-confronto-sec" data-testid="prezzi-confronto">
          <div className="container">
            <div className="sec-head">
              <h2>Cosa cambia fra i piani</h2>
              <p className="lead">
                Le righe che contano davvero. Tutto il resto è uguale nei tre
                piani.
              </p>
            </div>

            <div className="pz-tabella-wrap">
              <table className="pz-tabella">
                <caption className="sr-only">
                  Confronto delle funzioni fra i piani Gratis, Pro e Ultra
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Funzione</th>
                    <th scope="col">Gratis</th>
                    <th scope="col" className="pz-col-pro">Pro</th>
                    <th scope="col">Ultra</th>
                  </tr>
                </thead>
                {/* ⚠️ UN `<tbody>` PER GRUPPO, e non un `<tr>` travestito da
                    titolo. Raggruppare più righe è ESATTAMENTE ciò per cui
                    esiste `tbody`: una tabella può averne quanti ne vuole, e i
                    lettori di schermo li annunciano come sezioni. L'etichetta
                    del gruppo è una `<th scope="colgroup">`, quindi si legge
                    come intestazione di ciò che segue e non come una cella
                    vuota. Su telefono la tabella diventa un elenco di blocchi e
                    il gruppo resta il suo separatore: senza, tredici righe
                    sciolte non dicono più a che cosa appartengono. */}
                {GRUPPI_CONFRONTO.map((gruppo) => (
                  <tbody key={gruppo.nome}>
                    <tr className="pz-gruppo">
                      <th scope="colgroup" colSpan={4}>
                        {gruppo.nome}
                      </th>
                    </tr>
                    {gruppo.righe.map((riga) => (
                      <tr key={riga.cosa}>
                        <th scope="row">{riga.cosa}</th>
                        <td data-piano="Gratis">
                          <Cella valore={riga.gratis} />
                        </td>
                        <td data-piano="Pro" className="pz-col-pro">
                          <Cella valore={riga.pro} />
                        </td>
                        <td data-piano="Ultra">
                          <Cella valore={riga.ultra} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                ))}
              </table>
            </div>

            <div className="pz-canva">
              <div className="sec-head pz-canva-copy">
                <p className="eyebrow">Confronto diretto</p>
                <h2>E rispetto a Canva</h2>
                <p className="lead">
                  Prezzi di listino italiani, all&apos;anno. Listino Canva verificato il
                  9 agosto 2026.
                </p>
                <p className="lead pz-canva-testo">
                  Siamo il <strong>{scontoSuCanva(proAnno / 100)}% in meno</strong> di
                  Canva Pro. Ma la differenza vera non è il prezzo: rimuovere lo
                  sfondo, ridimensionare un disegno e tenere un Brand Kit da loro
                  sono funzioni a pagamento — da noi l&apos;editor completo è gratis. {" "}
                  <Link href="/immaginia-vs-canva">Il confronto riga per riga</Link>.
                </p>
              </div>

              <div className="pz-tabella-wrap pz-canva-tabella">
                <table className="pz-tabella">
                <caption className="sr-only">
                  Confronto del prezzo annuale con i piani di Canva
                </caption>
                <tbody>
                  <tr>
                    <th scope="row">Immaginia Pro</th>
                    <td data-piano="All'anno">
                      <strong className="pz-si">{euroDaCentesimi(proAnno)} €</strong>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row">Canva Pro</th>
                    <td data-piano="All'anno">{CANVA_PRO_ANNO} €</td>
                  </tr>
                  <tr>
                    <th scope="row">Canva Business</th>
                    <td data-piano="All'anno">{CANVA_BUSINESS_ANNO} €</td>
                  </tr>
                </tbody>
                </table>
              </div>
            </div>

            {/* ⚠️ LA PERCENTUALE LEGGE LA STESSA CIFRA DELLA TABELLA (9/8).
                Chiamava `scontoSuCanva()` senza argomenti, cioè fissa su 79/110 =
                28%, mentre la riga qui sopra mostra `proAnno`, che con la
                promozione accesa diventa 59. Sarebbe uscita una tabella con
                «59 €» e la riga sotto con «28% in meno», quando il vero è 46:
                due numeri incoerenti a un centimetro di distanza, su una pagina
                che vende. Dormiva solo perché i pagamenti sono spenti.
                ⚠️ Le due descrizioni indicizzate restano invece sul 28% fisso, ed
                è voluto: il motivo sta in `listino.ts` — una pagina in cache non
                può promettere il 46% a chi arriva dopo il cinquecentesimo. */}
          </div>
        </section>

        {/* ── SCONTI E SEGNALAZIONI ──────────────────────────────────────── */}
        <section className="sec pz-codici-sec" data-testid="prezzi-codici">
          <div className="container">
            <div className="sec-head">
              <h2>Codici sconto e passaparola</h2>
            </div>
            <div className="pz-codici">
              <div className="card">
                <h3>Hai un codice sconto?</h3>
                <p className="lead">
                  Si inserisce alla cassa, prima di pagare: lo sconto compare nel
                  totale, e vedi quanto paghi davvero prima di confermare.
                </p>
              </div>
              <div className="card">
                <h3>Porta un amico</h3>
                <p className="lead">
                  {/* ⚠️ «Chi lo usa parte con uno sconto» era MEZZA FALSA, e stava
                      su una pagina che vende (corretta il 9/8). Nel codice chi usa un
                      codice invito non riceve niente: funziona solo la meta' che
                      premia chi invita. Quanto dare a chi lo usa e' una decisione di
                      Marco, non un lavoro — finche' non c'e' quel numero, la pagina
                      dice quello che succede davvero. */}
                  Ogni account ha un codice personale: quando chi lo usa paga la sua
                  prima mensilità, tu ricevi <strong>un mese di Pro gratis</strong>.
                  Alla mensilità incassata e non alla registrazione, così nessuno può
                  fabbricarsi mesi da solo.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ── LE DOMANDE ─────────────────────────────────────────────────── */}
        <section className="sec pz-faq-sec" data-testid="prezzi-faq">
          <div className="container">
            <div className="sec-head">
              <h2>Domande che fanno tutti</h2>
            </div>
            <div className="pz-faq">
              {DOMANDE.map((d) => (
                <details key={d.d}>
                  <summary>{d.d}</summary>
                  <p>{d.r}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* ── INVITO FINALE ──────────────────────────────────────────────── */}
        <section className="sec pz-finale-sec">
          <div className="container">
            <div className="pz-finale">
              <div>
                <p className="eyebrow">Pronto quando vuoi</p>
                <h2>Si comincia dal piano gratuito</h2>
                <p className="lead">
                  Non serve la carta, e non c&apos;è una prova che scade: il piano
                  gratuito è un piano, non un assaggio.
                </p>
              </div>
              <div className="pz-finale-azioni">
                <Link href="/sign-up" className="btn btn-magia btn-lg">
                  Crea il tuo account
                </Link>
                <Link href="/modelli" className="btn btn-ghost btn-lg">
                  Guarda i modelli
                </Link>
              </div>
            </div>
          </div>
        </section>
        <BlocchiPagina contenuto={contenuto} />
      </main>

      <SiteFooter />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// I DATI DELLA PAGINA
//
// Stanno in fondo perché non si leggono: si consultano. In cima ci va ciò che
// spiega la pagina, non ciò che la riempie.
// ─────────────────────────────────────────────────────────────────────────────

/** `true` = c'è, `false` = non c'è, una stringa = c'è, con un limite. */
type Valore = boolean | string;

const Cella = ({ valore }: { valore: Valore }) => {
  if (valore === true) {
    // ⚠️ Il segno di spunta ha un testo per chi ascolta. Un `✓` nudo viene
    // letto «segno di spunta» o, a seconda della voce, saltato del tutto: la
    // riga diventa muta proprio nella colonna che risponde alla domanda.
    return (
      <>
        <span aria-hidden="true" className="pz-si">
          ✓
        </span>
        <span className="sr-only">incluso</span>
      </>
    );
  }
  if (valore === false) {
    return (
      <>
        <span aria-hidden="true" className="pz-no">
          —
        </span>
        <span className="sr-only">non incluso</span>
      </>
    );
  }
  return <>{valore}</>;
};

/**
 * ⚠️ LE QUOTE NON SONO PIÙ SCRITTE A MANO (10/8), E IL COMMENTO CHE LO
 * IMPONEVA ERA UN EQUIVOCO. Diceva: importarle costa **+1.245 byte** sul
 * pacchetto iniziale dell'editor. Quella misura è vera, ma riguarda
 * `KIT_PER_PIANO` di `features/brand` — un altro modulo, che trascina con sé
 * mezza cartella. `QUOTE` sta in `listino.ts`, che **non importa niente** e che
 * questa pagina importa già in cima per `LISTINO` e `euroDaCentesimi`: leggerne
 * un secondo nome è zero byte, misurabili come tali.
 *
 * Il commento vecchio si chiudeva da solo dicendo la verità: «non è un doppione
 * da tollerare — è un difetto in attesa». L'8/8 quel difetto era già scattato
 * (la riga diceva «5 GB» mentre l'elenco sopra diceva 25, in produzione, per
 * un'ora). Adesso non può più: il numero è uno solo.
 */
const spazio = (mb: number): string => (mb >= 1_000 ? `${mb / 1_000} GB` : `${mb} MB`);

/** `1500` → `«1.500»`. Il punto delle migliaia è quello italiano. */
const migliaia = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/**
 * Le schede servono a scegliere, la tabella sotto a controllare ogni dettaglio.
 * Per questo mostrano solo le differenze decisive, tutte derivate dal listino:
 * niente numeri duplicati e niente muri di testo prima del pulsante.
 */
const PUNTI_GRATIS = [
  "Editor completo e progetti illimitati",
  `${migliaia(QUOTE.gratis.aiMese)} operazioni AI al mese`,
  `${QUOTE.gratis.brandKit} Brand Kit`,
  `${spazio(QUOTE.gratis.spazioMB)} per i progetti`,
];

const PUNTI_PRO = [
  "Tutto il piano Gratis, più i modelli riservati",
  `${migliaia(QUOTE.pro.aiMese)} operazioni AI al mese`,
  `${QUOTE.pro.brandKit} Brand Kit`,
  `${spazio(QUOTE.pro.spazioMB)} per i progetti`,
  "Immagini salvate e collaborazione — in arrivo",
];

const PUNTI_ULTRA = [
  "Tutto il piano Pro, senza eccezioni",
  `${migliaia(QUOTE.ultra.aiMese)} operazioni AI al mese`,
  `${QUOTE.ultra.brandKit} Brand Kit`,
  `${spazio(QUOTE.ultra.spazioMB)} per i progetti`,
  "Musica con voce e accesso anticipato — in arrivo",
];

type NomeIconaPiano = "gratis" | "pro" | "ultra";

const IconaPiano = ({ nome }: { nome: NomeIconaPiano }) => {
  if (nome === "gratis") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M4 9h16v11H4zM12 9v11M3 9h18M7.5 5.5c0-1.1.8-2 1.9-2 1.6 0 2.6 2.1 2.6 5.5-3 0-4.5-1.2-4.5-3.5zM16.5 5.5c0-1.1-.8-2-1.9-2C13 3.5 12 5.6 12 9c3 0 4.5-1.2 4.5-3.5z" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (nome === "pro") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="m4 8 4 4 4-7 4 7 4-4-2 11H6L4 8zM7 22h10" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M14.5 5.5c2.2-2.2 4.7-2.7 6.5-2.5.2 1.8-.3 4.3-2.5 6.5L14 14l-4-4 4.5-4.5zM10 10l-4.5 1.5L3 14l6 1 1 6 2.5-2.5L14 14M7 17l-3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/**
 * Il confronto, RAGGRUPPATO PER CATEGORIA (10/8).
 *
 * ⚠️ L'ordine dei gruppi non è casuale: si apre con ciò che il piano gratuito
 * dà già per intero — quattro righe su cinque con la spunta in tutte e tre le
 * colonne — perché è la nostra differenza vera da Canva, e chiuderla in fondo
 * la nasconde. I gruppi dove si paga vengono dopo.
 *
 * ⚠️ «Operazioni AI al mese» è una RIGA NUOVA, e mancava: era il vantaggio
 * principale del Pro (dieci volte il gratuito) e nel confronto non compariva.
 */
const GRUPPI_CONFRONTO: {
  nome: string;
  righe: { cosa: string; gratis: Valore; pro: Valore; ultra: Valore }[];
}[] = [
  {
    nome: "Crea e modifica",
    righe: [
      { cosa: "Editor completo, progetti illimitati", gratis: true, pro: true, ultra: true },
      {
        cosa: "Rimuovere lo sfondo, ridimensionare, tutti i font",
        gratis: true,
        pro: true,
        ultra: true,
      },
      { cosa: "Modelli del catalogo libero", gratis: true, pro: true, ultra: true },
      { cosa: "Modelli riservati agli abbonati", gratis: false, pro: true, ultra: true },
    ],
  },
  {
    nome: "Intelligenza artificiale",
    righe: [
      {
        cosa: "Operazioni AI al mese",
        gratis: migliaia(QUOTE.gratis.aiMese),
        pro: migliaia(QUOTE.pro.aiMese),
        ultra: migliaia(QUOTE.ultra.aiMese),
      },
      { cosa: "Immagini AI che restano salvate", gratis: false, pro: "in arrivo", ultra: "in arrivo" },
      { cosa: "Canzoni con voce, ogni mese", gratis: false, pro: false, ultra: "in arrivo" },
    ],
  },
  {
    nome: "Brand e collaborazione",
    righe: [
      {
        cosa: "Brand Kit",
        gratis: String(QUOTE.gratis.brandKit),
        pro: String(QUOTE.pro.brandKit),
        ultra: String(QUOTE.ultra.brandKit),
      },
      { cosa: "Bacheche condivise col team", gratis: false, pro: "in arrivo", ultra: "in arrivo" },
    ],
  },
  {
    nome: "Spazio e progetti",
    righe: [
      {
        cosa: "Spazio per i progetti",
        gratis: spazio(QUOTE.gratis.spazioMB),
        pro: spazio(QUOTE.pro.spazioMB),
        ultra: spazio(QUOTE.ultra.spazioMB),
      },
    ],
  },
  {
    nome: "Video e community",
    righe: [
      { cosa: "Sottotitoli automatici ai video", gratis: true, pro: true, ultra: true },
      { cosa: "Profilo pubblico e galleria", gratis: true, pro: true, ultra: true },
    ],
  },
];

/**
 * Le tre obiezioni di chi sta per pagare, con un'icona ciascuna.
 *
 * ⚠️ L'ORDINE È QUELLO DELLE DOMANDE VERE: prima quanto pago davvero (l'IVA),
 * poi come esco (la disdetta), poi cosa mi resta se esco (i progetti). È la
 * sequenza in cui le obiezioni arrivano, non l'ordine in cui fa comodo a noi.
 */
const GARANZIE: { icona: NomeIcona; titolo: string; testo: string }[] = [
  {
    icona: "scudo",
    titolo: "Prezzi IVA inclusa.",
    testo: "Quello che vedi è quello che paghi — niente sorprese alla cassa.",
  },
  {
    icona: "ciclo",
    titolo: "Si disdice quando vuoi.",
    testo: "Un clic dalle impostazioni, senza scrivere a nessuno e senza spiegare perché.",
  },
  {
    icona: "cartella",
    titolo: "I progetti restano tuoi.",
    testo:
      "Anche senza abbonamento puoi aprirli, modificarli e scaricarli: non si chiudono a chiave.",
  },
];

type NomeIcona = "scudo" | "ciclo" | "cartella";

/**
 * Le tre icone delle garanzie, disegnate qui.
 *
 * ⚠️ Non è una libreria: tre tracciati costano meno di una dipendenza, non
 * aggiungono una richiesta di rete e prendono il colore dal testo accanto
 * (`stroke: currentColor`), quindi non possono desincronizzarsi dal tema.
 */
const Icona = ({ nome }: { nome: NomeIcona }) => {
  const tracciati: Record<NomeIcona, ReactNode> = {
    scudo: <path d="M12 3l7 3v6c0 4.2-2.9 7.6-7 9-4.1-1.4-7-4.8-7-9V6l7-3z" />,
    ciclo: (
      <>
        <path d="M20 12a8 8 0 1 1-2.3-5.6" />
        <path d="M20 4v4h-4" />
      </>
    ),
    cartella: <path d="M3 7a2 2 0 0 1 2-2h3.6l2 2.4H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {tracciati[nome]}
    </svg>
  );
};

/**
 * Le domande sono quelle vere. ⚠️ Cinque delle sette vengono dai ticket
 * arrivati davvero al pannello di assistenza fra il 30/7 e l'8/8 — non da un
 * elenco di «domande frequenti» inventato a tavolino, che è il modo più
 * efficace di rispondere a domande che nessuno ha fatto.
 */
const DOMANDE: { d: string; r: string }[] = [
  {
    d: "Il piano gratuito scade?",
    r: "No. Non è una prova di quattordici giorni con un conto alla rovescia: è un piano. Puoi restarci per sempre, e non ti chiediamo la carta nemmeno per iscriverti.",
  },
  {
    d: "Se disdico, perdo i miei progetti?",
    r: "No. I progetti restano tuoi: puoi aprirli, modificarli e scaricarli anche dal piano gratuito. Quello che cambia sono le quote — lo spazio e il numero di Brand Kit — non l'accesso a ciò che hai già fatto.",
  },
  {
    d: "Che differenza c'è fra pagare al mese e pagare all'anno?",
    r: "Solo il prezzo e la frequenza dell'addebito: le funzioni sono identiche. L'annuale costa meno perché si paga una volta sola, e la differenza è di due mesi.",
  },
  {
    d: "Posso passare da Pro a Ultra, o tornare indietro?",
    r: "Sì, quando vuoi. Passando a un piano superiore paghi solo la differenza per i giorni che restano; tornando indietro il cambio ha effetto dal rinnovo successivo, senza perdere i giorni già pagati.",
  },
  {
    d: "I prezzi sono IVA inclusa?",
    r: "Sì. Quello scritto qui sopra è quello che paghi: non ci sono importi che compaiono solo alla cassa.",
  },
  {
    d: "Serve la partita IVA per la fattura?",
    r: "No. La ricevuta arriva per email a chiunque; se inserisci i dati fiscali riceverai una fattura intestata, ma non è obbligatorio per abbonarsi.",
  },
  {
    d: "Perché oggi non riesco a pagare?",
    r: "Perché i pagamenti non sono ancora accesi: siamo in beta e ogni funzione elencata qui è già inclusa, gratis. Questi prezzi dicono quanto costerà, non quanto costa oggi.",
  },
];
