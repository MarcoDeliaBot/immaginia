import type { Metadata } from "next";
import Link from "next/link";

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
import { LISTINO, euroDaCentesimi, mesiRegalati } from "@/features/prezzi/listino";
import {
  CANVA_BUSINESS_ANNO,
  CANVA_PRO_ANNO,
  COSA_C_E_NELL_ULTRA,
  COSA_C_E_NEL_PRO,
  COSA_RESTA_GRATIS,
  PIANI_A_PAGAMENTO_ATTIVI,
  POSTI_PROMO,
  PREZZO_ANNO,
  PREZZO_MESE,
  euro,
  scontoSuCanva,
} from "@/features/prezzi/prezzi";
import { postiPromo } from "@/lib/server/promo";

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

  // ⚠️ QUALE PREZZO SI MOSTRA LO DECIDE IL SERVER, E NON SOLO PER SICUREZZA.
  // Finché non si può pagare, la promozione non si annuncia: «restano 500
  // posti» su una porta chiusa è un conto alla rovescia su niente, e il primo
  // che ci casca è chi torna fra un mese e trova lo stesso numero. Quindi
  // durante la beta il listino esposto è quello pieno del primo anno.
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
        <span className="amt">{annuale ? euroDaCentesimi(annoCent) : euroDaCentesimi(meseCent)} €</span>
        <span className="per">{annuale ? " all'anno" : " al mese"}</span>
      </div>
      <p className="yr">
        {annuale ? (
          <>
            Sono <strong data-testid={testidMese}>{euroDaCentesimi(Math.round(annoCent / 12))} €</strong> al
            mese. Pagando mese per mese costa {euroDaCentesimi(meseCent)} €.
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
        <section className="sec">
          <div className="container">
            <Briciole percorso="/prezzi" className="pz-briciole" />
            <EventoPagina evento={EVENTI.prezzi} />

            <div className="sec-head">
              <p className="eyebrow">Prezzi</p>
              <h1>L&apos;editor è gratis. Per sempre, davvero.</h1>
              <p className="lead">
                Non «gratis finché non ti serve qualcosa»: rimuovere lo sfondo,
                ridimensionare, i font e tutti i modelli sono inclusi senza
                pagare. Si paga per l&apos;AI usata tutti i giorni, per lo
                spazio e per lavorare in più persone.
              </p>
            </div>

            {/* ── IL SELETTORE ─────────────────────────────────────────────
                `aria-current` è il pezzo che conta: dice al lettore di schermo
                quale dei due è quello attivo. Senza, si sentono due link
                identici e si deve indovinare. */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <nav className="pz-periodo" aria-label="Periodo di pagamento" data-testid="prezzi-periodo">
                <Link
                  href={linkPeriodo("annuale")}
                  scroll={false}
                  aria-current={annuale ? "true" : undefined}
                  data-testid="periodo-annuale"
                >
                  Annuale
                  <span className="pz-sconto">
                    {proRegalo} mesi gratis
                  </span>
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
            </div>

            {/* ── LE TRE SCHEDE ──────────────────────────────────────────── */}
            <div className="pz-piani">
              {/* ── GRATIS ── */}
              <article className="plan card pz-piano" data-testid="piano-gratis">
                <h2>Gratis</h2>
                <div className="price">
                  <span className="amt">0 €</span>
                  <span className="per"> per sempre</span>
                </div>
                <p className="yr">Senza carta di credito. Non te la chiediamo nemmeno dopo.</p>
                <ul>
                  {COSA_RESTA_GRATIS.map((r) => (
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
                <div className="flex flex-wrap items-center gap-2">
                  <h2>Pro</h2>
                  <span className="pro-badge">Il più scelto</span>
                </div>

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
                  testidMese="prezzi-mese-equivalente"
                  testidAnno="prezzi-anno-alternativa"
                />

                {/* I due prezzi che le prove leggono stanno SEMPRE nel markup,
                    qualunque periodo sia scelto. Non è una concessione ai test:
                    è la stessa ragione per cui la riga sopra mostra l'altro
                    periodo — chi confronta ha bisogno di vedere due numeri. */}
                <p className="pz-dopo">
                  <span data-testid="prezzi-mese">{euroDaCentesimi(proMese)} €</span> al mese
                  {" · "}
                  <span data-testid="prezzi-anno">{euroDaCentesimi(proAnno)} €</span> all&apos;anno
                </p>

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
                    Questo prezzo vale per i primi dodici mesi. Dal secondo anno il
                    rinnovo è {euroDaCentesimi(LISTINO.pro.rinnovo.mensile)} € al mese
                    ({euroDaCentesimi(LISTINO.pro.rinnovo.annuale)} € all&apos;anno).
                  </p>
                )}

                <ul>
                  {COSA_C_E_NEL_PRO.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>

                {/* Il pulsante porta a `/sign-up` sia prima sia dopo
                    l'accensione dei pagamenti — cambia però che cosa PROMETTE.
                    Chiamarlo «Passa a Pro» quando il Pro non si compra fa
                    credere che il clic apra un pagamento. */}
                <div className="pz-cta">
                  <Link
                    href="/sign-up"
                    data-testid="prezzi-cta-pro"
                    className="btn btn-magia btn-block btn-lg"
                  >
                    {PIANI_A_PAGAMENTO_ATTIVI ? "Passa a Pro" : "Entra nella beta — è gratis"}
                  </Link>
                  {!PIANI_A_PAGAMENTO_ATTIVI && (
                    <p className="pz-dopo mt-3" data-testid="prezzi-avviso-beta">
                      I piani a pagamento non sono ancora attivi:{" "}
                      <strong>oggi non si può comprare nulla</strong>. Durante la beta
                      ogni funzione elencata qui sopra è già inclusa, gratis e senza
                      carta di credito. Questi prezzi dicono quanto costerà, non
                      quanto costa.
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
                <h2>Ultra</h2>
                <Prezzo meseCent={LISTINO.ultra.mensile} annoCent={LISTINO.ultra.annuale} />
                <p className="pz-dopo">
                  Nessun aumento programmato: l&apos;Ultra costa così anche al
                  rinnovo.
                </p>
                <ul>
                  {COSA_C_E_NELL_ULTRA.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                <div className="pz-cta">
                  <Link href="/sign-up" className="btn btn-ghost btn-block">
                    {PIANI_A_PAGAMENTO_ATTIVI ? "Passa a Ultra" : "Entra nella beta — è gratis"}
                  </Link>
                </div>
              </article>
            </div>

            {/* ── LE TRE OBIEZIONI VERE ─────────────────────────────────── */}
            <div className="pz-garanzie">
              <p className="pz-garanzia">
                <strong>Si disdice quando vuoi.</strong> Un clic dalle
                impostazioni, senza scrivere a nessuno e senza spiegare perché.
              </p>
              <p className="pz-garanzia">
                <strong>I progetti restano tuoi.</strong> Anche senza abbonamento
                puoi aprirli, modificarli e scaricarli: non si chiudono a chiave.
              </p>
              <p className="pz-garanzia">
                <strong>Prezzi IVA inclusa.</strong> Quello che vedi è quello che
                paghi — niente sorprese alla cassa.
              </p>
            </div>
          </div>
        </section>

        {/* ── IL CONFRONTO ─────────────────────────────────────────────────
            Due tabelle in una sezione sola: cosa cambia fra i nostri piani, e
            quanto costiamo rispetto a Canva. Chi arriva qui sta facendo
            entrambe le domande insieme. */}
        <section className="sec" data-testid="prezzi-confronto">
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
                    <th scope="col">Pro</th>
                    <th scope="col">Ultra</th>
                  </tr>
                </thead>
                <tbody>
                  {RIGHE_CONFRONTO.map((riga) => (
                    <tr key={riga.cosa}>
                      <th scope="row">{riga.cosa}</th>
                      <td data-piano="Gratis">
                        <Cella valore={riga.gratis} />
                      </td>
                      <td data-piano="Pro">
                        <Cella valore={riga.pro} />
                      </td>
                      <td data-piano="Ultra">
                        <Cella valore={riga.ultra} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="sec-head" style={{ marginTop: 46 }}>
              <h2>E rispetto a Canva</h2>
              <p className="lead">
                Prezzi di listino italiani, all&apos;anno. Listino Canva verificato il
                9 agosto 2026.
              </p>
            </div>

            <div className="pz-tabella-wrap">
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
            <p className="lead" style={{ marginTop: 18 }}>
              Siamo il <strong>{scontoSuCanva(proAnno / 100)}% in meno</strong> di Canva
              Pro. Ma la
              differenza vera non è il prezzo: rimuovere lo sfondo, ridimensionare un
              disegno e tenere un Brand Kit da loro sono funzioni a pagamento — da noi
              l&apos;editor completo è gratis.{" "}
              <Link href="/immaginia-vs-canva">Il confronto riga per riga</Link>.
            </p>
          </div>
        </section>

        {/* ── SCONTI E SEGNALAZIONI ──────────────────────────────────────── */}
        <section className="sec">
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
        <section className="sec">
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
        <section className="sec">
          <div className="container">
            <div className="sec-head">
              <h2>Si comincia dal piano gratuito</h2>
              <p className="lead">
                Non serve la carta, e non c&apos;è una prova che scade: il piano
                gratuito è un piano, non un assaggio.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/sign-up" className="btn btn-magia btn-lg">
                Crea il tuo account
              </Link>
              <Link href="/modelli" className="btn btn-ghost btn-lg">
                Guarda i modelli
              </Link>
            </div>
          </div>
        </section>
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
 * ⚠️ LE QUOTE SONO SCRITTE A MANO, E NON È UNA SVISTA — è la stessa decisione
 * già presa in `COSA_C_E_NEL_PRO`, per la stessa ragione misurata: importare
 * `KIT_PER_PIANO` da `features/brand` costa **+1.245 byte** sul pacchetto
 * iniziale dell'editor, perché trascina il listino in un chunk condiviso, e il
 * budget di qualità diventa rosso. A legare i due posti è
 * `tests/prezzi-verita.test.ts`, che importa entrambi — cosa che un test può
 * fare senza pesare su niente — e diventa rosso se divergono.
 */
const RIGHE_CONFRONTO: { cosa: string; gratis: Valore; pro: Valore; ultra: Valore }[] = [
  { cosa: "Editor completo, progetti illimitati", gratis: true, pro: true, ultra: true },
  { cosa: "Rimuovere lo sfondo, ridimensionare, tutti i font", gratis: true, pro: true, ultra: true },
  { cosa: "Modelli del catalogo libero", gratis: true, pro: true, ultra: true },
  { cosa: "Modelli riservati agli abbonati", gratis: false, pro: true, ultra: true },
  { cosa: "Brand Kit", gratis: "1", pro: "5", ultra: "15" },
  // ⚠️ 8/8: questa riga diceva ancora «5 GB» mentre l'elenco due blocchi sopra
  // diceva già 25, e la pagina si è contraddetta IN PRODUZIONE per un'ora.
  // Le quote stanno in `features/storage/quota.ts`: se cambiano lì e non qui,
  // il confronto mente. Non è un doppione da tollerare — è un difetto in attesa.
  { cosa: "Spazio per i progetti", gratis: "500 MB", pro: "25 GB", ultra: "100 GB" },
  { cosa: "Immagini AI che restano salvate", gratis: false, pro: "in arrivo", ultra: "in arrivo" },
  { cosa: "Bacheche condivise col team", gratis: false, pro: "in arrivo", ultra: "in arrivo" },
  { cosa: "Canzoni con voce, ogni mese", gratis: false, pro: false, ultra: "in arrivo" },
  { cosa: "Sottotitoli automatici ai video", gratis: true, pro: true, ultra: true },
  { cosa: "Profilo pubblico e galleria", gratis: true, pro: true, ultra: true },
];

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
