"use client";

import Link from "next/link";
import { Briciole } from "@/components/briciole";
import { ArrowLeft } from "lucide-react";

import { useI18n } from "@/lib/i18n";

// ── Pagine legali (bozza 20/7) ────────────────────────────────────────────
// Testo AUTORITATIVO in italiano (Titolare italiano, P.IVA IT), con versione
// inglese per il pubblico internazionale. Le altre lingue vedono l'inglese:
// la traduzione legale in 32 lingue sarebbe imprecisa e rischiosa. Contenuti
// veri, su misura di ciò che Immaginia fa davvero (account, design salvati,
// AI NEL BROWSER, niente vendita dati). Da rivedere con un legale prima del
// lancio ufficiale.

type Section = { h: string; p: string[] };
type Doc = { title: string; updated: string; intro: string; sections: Section[] };

const UPDATED_IT = "Ultimo aggiornamento: 20 luglio 2026";
const UPDATED_EN = "Last updated: 20 July 2026";

const CONTENT: Record<"privacy" | "terms", Record<"it" | "en", Doc>> = {
  privacy: {
    it: {
      title: "Informativa sulla Privacy",
      updated: UPDATED_IT,
      intro:
        "Immaginia (“noi”, il “Titolare”) rispetta la tua privacy. Questa informativa spiega quali dati trattiamo quando usi www.immaginia.com e i suoi strumenti, perché lo facciamo e quali diritti hai. Per qualsiasi domanda: info@immaginia.com.",
      sections: [
        {
          h: "1. Titolare del trattamento",
          p: [
            "Il Titolare del trattamento è Web Agency S.r.l.s., che gestisce il servizio “Immaginia”, con sede legale in Via Roberto Lepetit 19, 00155 Roma (RM) — P.IVA e Codice Fiscale 16018121000. Contatti: info@immaginia.com.",
          ],
        },
        {
          h: "2. Quali dati raccogliamo",
          p: [
            "Dati dell’account: email, nome visualizzato e password. La password è conservata solo come hash cifrato, mai in chiaro. Se accedi con Google o GitHub, riceviamo da loro il tuo indirizzo email, il nome e la foto profilo.",
            "Contenuti che crei: i progetti, i design e i file che carichi, per poterteli salvare e mostrare quando torni.",
            "Dati minimi di funzionamento: log tecnici e cookie strettamente necessari all’autenticazione e alla sicurezza.",
            "Statistiche di traffico aggregate e anonime tramite Vercel Analytics, senza cookie di profilazione e senza identificarti personalmente.",
          ],
        },
        {
          h: "3. Le elaborazioni AI girano nel tuo browser",
          p: [
            "Molte “magie” di Immaginia — rimozione dello sfondo, Livelli Magici, riconoscimento del testo (OCR), gomma magica — vengono eseguite direttamente nel tuo browser. Le immagini su cui lavori NON vengono inviate ai nostri server per queste operazioni: restano sul tuo dispositivo.",
          ],
        },
        {
          h: "4. Perché trattiamo i dati",
          p: [
            "Per fornirti il servizio ed erogare le funzioni che richiedi (esecuzione del contratto).",
            "Per autenticarti e mantenere sicuro il tuo account (legittimo interesse ed esecuzione del contratto).",
            "Per l’accesso con Google/GitHub e per i cookie tecnici, sulla base dell’uso del servizio e del tuo consenso.",
            "Per prevenire abusi, spam e attività fraudolente (legittimo interesse).",
          ],
        },
        {
          h: "5. Con chi condividiamo i dati",
          p: [
            "Non vendiamo i tuoi dati personali. Ci appoggiamo a fornitori che li trattano per nostro conto, solo per far funzionare il servizio: hosting (Vercel), database (Neon), caricamento file (UploadThing), invio email (il nostro provider SMTP o Resend) e accesso social (Google, GitHub). Possiamo divulgare dati solo se richiesto dalla legge o da un’autorità competente.",
          ],
        },
        {
          h: "6. Contenuti pubblici",
          p: [
            "Se scegli di pubblicare un design nella galleria della community, quel contenuto e il tuo nome utente diventano visibili pubblicamente. Puoi rimuoverlo in qualsiasi momento dalle tue impostazioni.",
          ],
        },
        {
          h: "7. Per quanto tempo li conserviamo",
          p: [
            "Conserviamo i dati dell’account e i tuoi progetti finché l’account resta attivo. Puoi cancellare i singoli progetti o richiedere la cancellazione dell’account: i dati vengono rimossi, salvo eventuali obblighi di legge.",
            // ── IL CESTINO (voce 79, 7/8) ──
            // ⚠️ Questa riga e' l'AVVISO, e viene prima del codice che
            // cancella: e' l'unico posto, insieme al conto alla rovescia sulla
            // scheda, in cui una persona puo' leggere che fra due mesi le sue
            // cose spariranno. Dice il numero di giorni, da quando parte il
            // conto e che la scadenza si vede mentre c'e' ancora tempo.
            "Un progetto che sposti nel cestino resta recuperabile per 60 giorni, poi viene cancellato definitivamente insieme ai file che contiene. Il conto alla rovescia è scritto sulla scheda del progetto, dentro il cestino, così puoi recuperarlo finché sei in tempo. Per i progetti già nel cestino il conto parte dal 7 agosto 2026, cioè da quando questa regola è stata pubblicata: nessun progetto viene cancellato prima del 6 ottobre 2026.",
          ],
        },
        {
          h: "8. I tuoi diritti (GDPR)",
          p: [
            "Hai diritto di accedere ai tuoi dati, correggerli, cancellarli, limitarne od opporti al trattamento, e alla portabilità. Per esercitarli scrivi a info@immaginia.com. Puoi inoltre proporre reclamo all’autorità di controllo (in Italia, il Garante per la protezione dei dati personali).",
          ],
        },
        {
          h: "9. Minori",
          p: [
            "Immaginia non è destinato ai minori di 14 anni. Non raccogliamo consapevolmente dati personali di bambini.",
          ],
        },
        {
          h: "10. Cookie",
          p: [
            "I cookie tecnici, necessari all’accesso e alla sessione, ci sono sempre: senza, il sito non ti riconosce.",
            "Oltre a questi usiamo strumenti di misurazione di terze parti — Google Analytics, per capire quali pagine servono davvero, e il pixel di Meta quando facciamo pubblicità. Sono cookie di profilazione, e li trattiamo come tali: non vengono caricati finché non ci dici di sì con il banner, e se non scegli la risposta è no. Non «partono e poi si spengono»: se non hai acconsentito, quegli script non vengono proprio richiesti.",
            "Puoi cambiare idea quando vuoi cancellando i dati del sito dal tuo browser: al ritorno la domanda ricompare.",
          ],
        },
        {
          h: "11. Trasferimenti internazionali",
          p: [
            "Alcuni fornitori possono trattare i dati anche fuori dall’UE/SEE, adottando garanzie adeguate (ad esempio le clausole contrattuali standard della Commissione europea).",
          ],
        },
        {
          h: "12. Modifiche a questa informativa",
          p: [
            "Possiamo aggiornare questa informativa nel tempo. La data indicata in alto segnala l’ultima versione in vigore.",
          ],
        },
      ],
    },
    en: {
      title: "Privacy Policy",
      updated: UPDATED_EN,
      intro:
        "Immaginia (“we”, the “Controller”) respects your privacy. This policy explains what data we process when you use www.immaginia.com and its tools, why, and what rights you have. Questions: info@immaginia.com.",
      sections: [
        {
          h: "1. Data Controller",
          p: [
            "The data controller is Web Agency S.r.l.s., which operates the “Immaginia” service, with registered office at Via Roberto Lepetit 19, 00155 Rome (RM), Italy — VAT and Tax Code 16018121000. Contact: info@immaginia.com.",
          ],
        },
        {
          h: "2. What data we collect",
          p: [
            "Account data: email, display name and password. The password is stored only as an encrypted hash, never in clear text. If you sign in with Google or GitHub, we receive your email, name and profile picture from them.",
            "Content you create: the projects, designs and files you upload, so we can save and show them back to you.",
            "Minimal operational data: technical logs and cookies strictly necessary for authentication and security.",
            "Aggregated, anonymous traffic statistics via Vercel Analytics, with no profiling cookies and without identifying you personally.",
          ],
        },
        {
          h: "3. AI processing runs in your browser",
          p: [
            "Many of Immaginia’s “magic” features — background removal, Magic Layers, text recognition (OCR), magic eraser — run directly in your browser. The images you work on are NOT sent to our servers for these operations: they stay on your device.",
          ],
        },
        {
          h: "4. Why we process data",
          p: [
            "To provide the service and the features you request (performance of the contract).",
            "To authenticate you and keep your account secure (legitimate interest and performance of the contract).",
            "For Google/GitHub sign-in and technical cookies, based on your use of the service and your consent.",
            "To prevent abuse, spam and fraudulent activity (legitimate interest).",
          ],
        },
        {
          h: "5. Who we share data with",
          p: [
            "We do not sell your personal data. We rely on providers that process data on our behalf, only to run the service: hosting (Vercel), database (Neon), file uploads (UploadThing), email delivery (our SMTP provider or Resend) and social sign-in (Google, GitHub). We may disclose data only where required by law or a competent authority.",
          ],
        },
        {
          h: "6. Public content",
          p: [
            "If you choose to publish a design in the community gallery, that content and your username become publicly visible. You can remove it at any time from your settings.",
          ],
        },
        {
          h: "7. How long we keep it",
          p: [
            "We keep account data and your projects while your account is active. You can delete individual projects or request account deletion: data is removed, subject to any legal obligations.",
          ],
        },
        {
          h: "8. Your rights (GDPR)",
          p: [
            "You have the right to access, correct, delete, restrict or object to the processing of your data, and to data portability. To exercise them, write to info@immaginia.com. You may also lodge a complaint with a supervisory authority (in Italy, the Garante per la protezione dei dati personali).",
          ],
        },
        {
          h: "9. Minors",
          p: [
            "Immaginia is not intended for children under 14. We do not knowingly collect personal data from children.",
          ],
        },
        {
          h: "10. Cookies",
          p: [
            "Technical cookies, needed for sign-in and sessions, are always there: without them the site cannot recognise you.",
            "Beyond those we use third-party measurement tools — Google Analytics, to understand which pages are actually useful, and the Meta pixel when we run ads. These are profiling cookies and we treat them as such: they are not loaded until you say yes in the banner, and if you do not choose, the answer is no. They do not “load and then switch off”: without your consent those scripts are never even requested.",
            "You can change your mind at any time by clearing this site’s data in your browser: the question comes back on your next visit.",
          ],
        },
        {
          h: "11. International transfers",
          p: [
            "Some providers may process data outside the EU/EEA, with appropriate safeguards in place (for example the European Commission’s standard contractual clauses).",
          ],
        },
        {
          h: "12. Changes to this policy",
          p: [
            "We may update this policy over time. The date shown at the top indicates the latest version in force.",
          ],
        },
      ],
    },
  },
  terms: {
    it: {
      title: "Termini di Servizio",
      updated: UPDATED_IT,
      intro:
        "Benvenuto su Immaginia. Usando www.immaginia.com accetti questi Termini. Se non li accetti, ti preghiamo di non utilizzare il servizio.",
      sections: [
        {
          h: "1. Il servizio",
          p: [
            "Immaginia è un editor grafico online gratuito, attualmente in beta aperta. Le funzioni possono cambiare, essere aggiunte o sospese mentre miglioriamo il prodotto.",
          ],
        },
        {
          h: "2. Account",
          p: [
            "Per alcune funzioni serve un account. Sei responsabile della riservatezza delle tue credenziali e delle attività svolte con il tuo account. Devi avere almeno 14 anni per registrarti.",
          ],
        },
        {
          h: "3. Uso accettabile",
          p: [
            "Ti impegni a non usare Immaginia per contenuti illegali, diffamatori o che violano diritti altrui (incluso il copyright) o la privacy di terzi; a non caricare software dannoso; a non tentare di violare, aggirare o sovraccaricare il servizio; a non abusare delle funzioni sociali con spam o molestie.",
          ],
        },
        {
          h: "4. I tuoi contenuti",
          p: [
            "Mantieni la piena proprietà dei design e dei file che crei o carichi. Ci concedi soltanto la licenza limitata, non esclusiva e revocabile, necessaria a ospitare, elaborare e mostrarti i tuoi contenuti per erogare il servizio.",
            "Se pubblichi un contenuto nella galleria pubblica, concedi anche la sua visualizzazione agli altri utenti finché resta pubblicato. Sei responsabile di avere i diritti sui materiali che carichi.",
          ],
        },
        {
          h: "5. Contenuti e strumenti di Immaginia",
          p: [
            "Font, modelli e strumenti messi a disposizione restano di Immaginia o dei rispettivi titolari e ti sono concessi per l’uso all’interno del servizio.",
          ],
        },
        {
          h: "6. Beta e assenza di garanzie",
          p: [
            "Il servizio è fornito “così com’è” e “come disponibile”, senza garanzie. Trattandosi di una beta gratuita, possono verificarsi interruzioni, errori o perdite di dati: conserva sempre una copia dei lavori importanti.",
          ],
        },
        {
          h: "7. Limitazione di responsabilità",
          p: [
            "Nei limiti massimi consentiti dalla legge, Immaginia non è responsabile per danni indiretti o per la perdita di dati derivanti dall’uso del servizio.",
          ],
        },
        {
          h: "8. Sospensione",
          p: [
            "Possiamo sospendere o chiudere gli account che violano questi Termini o che mettono a rischio il servizio o gli altri utenti.",
          ],
        },
        {
          h: "9. Prezzo",
          p: [
            "Durante la beta aperta il servizio è gratuito. Se in futuro introdurremo piani a pagamento, te lo comunicheremo in anticipo e le funzioni gratuite resteranno chiaramente indicate.",
          ],
        },
        {
          h: "10. Legge applicabile",
          p: [
            "Questi Termini sono regolati dalla legge italiana. Per le controversie è competente il foro del luogo del Titolare, fatti salvi i diritti inderogabili riconosciuti al consumatore.",
          ],
        },
        {
          h: "11. Modifiche ai Termini",
          p: [
            "Possiamo aggiornare questi Termini; la data in alto indica l’ultima versione. L’uso continuato del servizio dopo le modifiche vale come accettazione.",
          ],
        },
        {
          h: "12. Contatti e dati societari",
          p: [
            "Per qualsiasi domanda: info@immaginia.com.",
            "Dati societari: Web Agency S.r.l.s. — sede legale Via Roberto Lepetit 19, 00155 Roma (RM) — P.IVA e Codice Fiscale 16018121000 — Codice Destinatario (SDI) M5UXCR1.",
          ],
        },
      ],
    },
    en: {
      title: "Terms of Service",
      updated: UPDATED_EN,
      intro:
        "Welcome to Immaginia. By using www.immaginia.com you accept these Terms. If you do not accept them, please do not use the service.",
      sections: [
        {
          h: "1. The service",
          p: [
            "Immaginia is a free online graphic editor, currently in open beta. Features may change, be added or be suspended as we improve the product.",
          ],
        },
        {
          h: "2. Account",
          p: [
            "Some features require an account. You are responsible for keeping your credentials confidential and for the activity carried out with your account. You must be at least 14 years old to register.",
          ],
        },
        {
          h: "3. Acceptable use",
          p: [
            "You agree not to use Immaginia for illegal or defamatory content, or content that infringes others’ rights (including copyright) or privacy; not to upload malicious software; not to attempt to breach, bypass or overload the service; and not to abuse the social features with spam or harassment.",
          ],
        },
        {
          h: "4. Your content",
          p: [
            "You keep full ownership of the designs and files you create or upload. You grant us only the limited, non-exclusive, revocable licence needed to host, process and show your content back to you in order to run the service.",
            "If you publish content in the public gallery, you also allow other users to view it while it remains published. You are responsible for having the rights to the materials you upload.",
          ],
        },
        {
          h: "5. Immaginia content and tools",
          p: [
            "Fonts, templates and tools made available remain the property of Immaginia or their respective owners and are licensed to you for use within the service.",
          ],
        },
        {
          h: "6. Beta and no warranty",
          p: [
            "The service is provided “as is” and “as available”, without warranties. As a free beta, interruptions, errors or data loss may occur: always keep a copy of important work.",
          ],
        },
        {
          h: "7. Limitation of liability",
          p: [
            "To the maximum extent permitted by law, Immaginia is not liable for indirect damages or for loss of data arising from use of the service.",
          ],
        },
        {
          h: "8. Suspension",
          p: [
            "We may suspend or close accounts that violate these Terms or put the service or other users at risk.",
          ],
        },
        {
          h: "9. Price",
          p: [
            "During the open beta the service is free. If we introduce paid plans in the future, we will tell you in advance and the free features will remain clearly indicated.",
          ],
        },
        {
          h: "10. Governing law",
          p: [
            "These Terms are governed by Italian law. Disputes fall under the jurisdiction of the courts of the controller’s location, without prejudice to any mandatory consumer rights.",
          ],
        },
        {
          h: "11. Changes to the Terms",
          p: [
            "We may update these Terms; the date at the top indicates the latest version. Continued use of the service after changes constitutes acceptance.",
          ],
        },
        {
          h: "12. Contact and company details",
          p: [
            "Any questions: info@immaginia.com.",
            "Company details: Web Agency S.r.l.s. — registered office Via Roberto Lepetit 19, 00155 Rome (RM), Italy — VAT and Tax Code 16018121000 — Recipient Code (SDI) M5UXCR1.",
          ],
        },
      ],
    },
  },
};

interface LegalPageProps {
  doc: "privacy" | "terms";
}

export const LegalPage = ({ doc }: LegalPageProps) => {
  const { lang } = useI18n();
  const locale: "it" | "en" = lang === "it" ? "it" : "en";
  const data = CONTENT[doc][locale];
  const otherHref = doc === "privacy" ? "/termini" : "/privacy";
  const otherLabel =
    doc === "privacy"
      ? locale === "it"
        ? "Termini di Servizio"
        : "Terms of Service"
      : locale === "it"
        ? "Informativa sulla Privacy"
        : "Privacy Policy";
  const backLabel = locale === "it" ? "Torna al sito" : "Back to site";
  const authNote =
    locale === "it"
      ? "Versione autoritativa: italiano. Le altre lingue sono fornite per comodità."
      : "Authoritative version: Italian. Other languages are provided for convenience.";

  return (
    <main className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-3xl px-5 pt-6"><Briciole percorso={`/${doc === "privacy" ? "privacy" : "termini"}`} className="flex flex-wrap items-center gap-1.5 text-[14px] text-slate-500" /></div>
      <div className="mx-auto max-w-3xl px-6 py-10 md:py-16">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[15px] font-medium text-violet-700 hover:underline"
        >
          <ArrowLeft className="size-4" />
          {backLabel}
        </Link>

        <h1 className="mt-8 text-3xl md:text-4xl font-bold tracking-tight">
          {data.title}
        </h1>
        <p className="mt-2 text-[15px] text-slate-500">{data.updated}</p>

        <p className="mt-8 text-[17px] md:text-lg leading-relaxed text-slate-700">
          {data.intro}
        </p>

        <div className="mt-10 space-y-9">
          {data.sections.map((section) => (
            <section key={section.h}>
              <h2 className="text-xl md:text-2xl font-semibold tracking-tight">
                {section.h}
              </h2>
              <div className="mt-3 space-y-3">
                {section.p.map((paragraph, i) => (
                  <p
                    key={i}
                    className="text-[17px] md:text-lg leading-relaxed text-slate-700"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        {/* Contrasto WCAG (24/7): era slate-400 a 13px — sotto 4.5:1 e al limite
            della regola "mai micro-testo". Trovato dall'audit esteso a dieci
            pagine: prima /termini e /privacy non erano controllate affatto. */}
        <p className="mt-12 text-[14px] leading-6 text-slate-600">{authNote}</p>

        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t pt-6 text-[15px]">
          <Link href={otherHref} className="text-violet-700 hover:underline">
            {otherLabel}
          </Link>
          <Link href="/" className="text-slate-500 hover:underline">
            {backLabel}
          </Link>
          <a
            href="mailto:info@immaginia.com"
            className="text-slate-500 hover:underline"
          >
            info@immaginia.com
          </a>
        </div>
      </div>
    </main>
  );
};
