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
// ⚠️ I Termini hanno la LORO data. Fino all’8/8 usavano quella della
// Privacy, quindi riscrivere il contratto avrebbe fatto dichiarare
// all’informativa una revisione che non c’e’ stata.
const TERMS_UPDATED_IT = "Ultimo aggiornamento: 8 agosto 2026";
const TERMS_UPDATED_EN = "Last updated: 8 August 2026";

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
      updated: TERMS_UPDATED_IT,
      intro:
        "Benvenuto su Immaginia. Usando www.immaginia.com accetti questi Termini. Se non li accetti, ti preghiamo di non utilizzare il servizio. Se acquisti un piano a pagamento, questi Termini sono il contratto fra te e noi: te li mandiamo insieme alla conferma dell’ordine.",
      sections: [
        {
          h: "1. Il servizio",
          p: [
            "Immaginia è un editor grafico online: si usa dal browser, senza installare niente. Le funzioni cambiano nel tempo — se ne aggiungono, alcune si sostituiscono — e le modifiche importanti te le comunichiamo (sezione 14).",
            "Oggi i piani a pagamento non sono ancora attivi: non si può comprare nulla. Siamo in beta aperta e ogni funzione è gratuita per chi si iscrive. Le sezioni da 7 a 13 descrivono come funzioneranno gli abbonamenti quando li accenderemo, e cominceranno a valere per te solo dal momento in cui acquisterai qualcosa. Prima di accenderli te lo comunicheremo, come spiegato nella sezione 16.",
            "Le funzioni indicate come «in arrivo» sulle nostre pagine non fanno parte di quello che ti forniamo oggi: sono in lavorazione, e non si comprano.",
          ],
        },
        {
          h: "2. Chi può iscriversi, e il tuo account",
          p: [
            "Devi avere almeno 14 anni. Sei responsabile della riservatezza delle tue credenziali e di quello che succede con il tuo account.",
            "I dati che ci dai devono essere veri e aggiornati: la ricevuta, la fattura e le comunicazioni importanti arrivano all’indirizzo email dell’account.",
          ],
        },
        {
          h: "3. Uso accettabile",
          p: [
            "Ti impegni a non usare Immaginia per contenuti illegali, diffamatori o che violano i diritti di altri (compreso il diritto d’autore) o la loro riservatezza; a non caricare software dannoso; a non tentare di violare, aggirare o sovraccaricare il servizio; a non abusare delle funzioni sociali con spam o molestie.",
          ],
        },
        {
          h: "4. I tuoi contenuti",
          p: [
            "I design e i file che crei o carichi restano tuoi. Ci dai soltanto la licenza limitata, non esclusiva e revocabile che serve a conservarli, elaborarli e mostrarteli per farti funzionare il servizio.",
            "Se pubblichi un contenuto nella galleria pubblica, permetti anche agli altri utenti di vederlo finché resta pubblicato. Sei responsabile di avere i diritti sui materiali che carichi.",
          ],
        },
        {
          h: "5. Contenuti e strumenti di Immaginia",
          p: [
            "Font, modelli e strumenti che mettiamo a disposizione restano di Immaginia o dei rispettivi titolari, e ti sono concessi per l’uso dentro il servizio.",
          ],
        },
        {
          h: "6. Il piano gratuito",
          p: [
            "Il piano gratuito è un piano, non una prova a tempo: non scade e non ti chiediamo la carta di credito. Anche il piano gratuito è un contratto fra te e noi, e valgono tutte le regole di questo documento tranne quelle che riguardano il pagamento.",
            "Ha dei limiti — lo spazio e il numero di Brand Kit — indicati sulla pagina dei prezzi. Possiamo cambiarli in futuro, con il preavviso della sezione 14.",
          ],
        },
        {
          h: "7. I piani a pagamento",
          p: [
            "I piani, il loro contenuto e il loro prezzo sono quelli pubblicati su www.immaginia.com/prezzi nel momento in cui acquisti. Tutti i prezzi sono in euro e comprendono l’IVA quando dovuta.",
            "Prima di confermare l’acquisto vedi sempre, nella stessa schermata, che cosa stai comprando, quanto paghi in totale, ogni quanto ti verrà addebitato e quando puoi disdire. Il pulsante che chiude l’ordine dice espressamente che l’ordine comporta un obbligo di pagare.",
            "Subito dopo l’acquisto ti mandiamo per email la conferma dell’ordine con questi Termini: è la prova di che cosa abbiamo concordato, e il prezzo scritto lì è quello che vale fra noi due.",
            "Il contratto dura per il periodo che hai scelto — un mese o un anno — e si rinnova come spiegato nella sezione 10.",
          ],
        },
        {
          h: "8. Il prezzo riservato ai primi clienti",
          p: [
            "Se entri quando la promozione «primi 500» è attiva, il prezzo che paghi alla prima attivazione resta lo stesso a ogni rinnovo, finché l’abbonamento non si interrompe. Non è uno sconto temporaneo: è il tuo prezzo.",
            "Vale un posto per cliente pagante, qualunque periodicità tu scelga. La disponibilità la determiniamo noi al momento del pagamento riuscito, non alla scelta del piano.",
            "Il prezzo si conserva anche se cambi periodicità fra mese e anno, e anche se passi a un piano superiore e poi torni indietro.",
            "Un pagamento non riuscito NON è una disdetta: se la carta viene rifiutata hai il tempo indicato nella sezione 10 per sistemarla, e il tuo prezzo resta.",
            "Perdi il prezzo riservato solo se disdici e in seguito ti riabboni: in quel caso vale il prezzo pubblicato in quel momento. Anche esercitare il diritto di recesso della sezione 11 non ti fa perdere il posto se ti riabboni entro trenta giorni.",
          ],
        },
        {
          h: "9. Come si paga, ricevuta e fattura",
          p: [
            "Il pagamento avviene con carta o con PayPal, tramite il nostro fornitore Stripe. Non conserviamo i dati della tua carta.",
            "La ricevuta arriva per email a tutti. Se inserisci i dati fiscali ricevi una fattura intestata: non serve la partita IVA per abbonarsi.",
          ],
        },
        {
          h: "10. Rinnovo automatico e disdetta",
          p: [
            "L’abbonamento si rinnova da solo alla fine di ogni periodo, allo stesso prezzo, finché non lo disdici.",
            "Puoi disdire quando vuoi, con un clic dalle impostazioni del tuo account: non devi scrivere a nessuno e non devi spiegare perché. La disdetta ha effetto alla fine del periodo che hai già pagato — quindi non perdi i giorni pagati, e non ti addebitiamo più niente.",
            "Il pannello dove disdici, cambi la carta e scarichi le ricevute è gestito da Stripe, il nostro fornitore dei pagamenti: si apre dal tuo account e si trova su un altro sito.",
            "Se un pagamento non riesce ti avvisiamo per email e hai tre giorni di tolleranza per sistemarlo, durante i quali continui a usare il servizio. Passati quelli, l’accesso alle funzioni a pagamento si ferma, ma il tuo account e i tuoi progetti restano, e il prezzo che avevi resta il tuo: un pagamento non riuscito non è una disdetta.",
          ],
        },
        {
          h: "11. Il diritto di recesso di 14 giorni",
          p: [
            "Se sei un consumatore — cioè compri per scopi che non riguardano la tua attività professionale — hai 14 giorni dalla conclusione del contratto per cambiare idea, senza dover dare nessuna motivazione.",
            "Per esercitarlo basta scriverci a info@immaginia.com prima che i 14 giorni finiscano. Non serve un modulo particolare: bastano il tuo nome, l’indirizzo email dell’account e una frase come «recedo dal contratto concluso il [data]». Se preferisci puoi copiare questa formula, che è quella prevista dalla legge: «Con la presente comunico il recesso dal contratto di fornitura del servizio Immaginia concluso il [data]. Nome: [—]. Email dell’account: [—]. Data: [—].»",
            "Il nostro è un servizio digitale continuativo, non un contenuto che si scarica una volta: quindi non perdi il diritto di recesso per il fatto che il servizio sia già attivo.",
            "Quanto ti rimborsiamo dipende da una cosa sola: se al momento dell’ordine ti abbiamo chiesto, con una spunta dedicata, di attivare il servizio subito, spiegandoti che in caso di recesso avresti pagato la parte proporzionale. Se quella spunta c’era, paghi solo i giorni in cui hai avuto il servizio, calcolati sul prezzo totale concordato. Se non c’era, ti rimborsiamo tutto, senza trattenere niente.",
            "Il rimborso arriva entro 14 giorni dalla tua comunicazione, con lo stesso mezzo di pagamento che hai usato, senza costi per te.",
            "Se invece acquisti come professionista o come impresa, il diritto di recesso di 14 giorni non si applica: restano valide le regole sulla disdetta della sezione 10.",
          ],
        },
        {
          h: "12. Rimborsi",
          p: [
            "Entro i 14 giorni di recesso il rimborso proporzionale è sempre dovuto, come spiegato nella sezione 11.",
            "Dopo i 14 giorni non facciamo rimborsi per il periodo già pagato: quando disdici il servizio resta attivo fino alla scadenza, e non ti addebitiamo il rinnovo successivo.",
            "Restano fermi i tuoi diritti quando il servizio non funziona come promesso: quelli sono nella sezione 17, e non li tocca nessuna di queste regole.",
          ],
        },
        {
          h: "13. Se cambiamo i prezzi",
          p: [
            "Un aumento non vale mai su un periodo che hai già pagato: può valere soltanto dal rinnovo successivo.",
            "Ti avvisiamo per email almeno 30 giorni prima, in tempo perché tu possa disdire prima che l’aumento abbia effetto. Se non disdici, dal rinnovo si applica il prezzo nuovo. Il tuo silenzio non vale come accettazione di nient’altro.",
            "Se hai il prezzo riservato della sezione 8, gli aumenti del listino non ti riguardano.",
          ],
        },
        {
          h: "14. Se cambiamo il servizio",
          p: [
            "Miglioriamo Immaginia in continuazione, e la maggior parte dei cambiamenti aggiunge cose. Possiamo anche modificare o togliere funzioni, per esempio quando una tecnologia diventa insostenibile o poco sicura.",
            "Se una modifica peggiora in modo non trascurabile il modo in cui usi il servizio, te lo comunichiamo per email almeno 30 giorni prima, e per 30 giorni da quella comunicazione puoi risolvere il contratto senza costi, con il rimborso della parte non goduta.",
          ],
        },
        {
          h: "15. Quando cambi piano: cosa succede ai tuoi progetti",
          p: [
            "I tuoi progetti restano tuoi. Anche passando a un piano inferiore, o tornando al piano gratuito, puoi sempre aprirli, modificarli e scaricarli: non li chiudiamo a chiave e non li cancelliamo per farti pagare.",
            "Quello che cambia sono i limiti: lo spazio, e il numero di Brand Kit — cioè le raccolte di colori, caratteri e logo che tieni pronte per un marchio.",
            "Se dopo il cambio superi lo spazio del piano nuovo, tieni tutto quello che hai e continui a lavorarci, ma non puoi caricare altro finché non rientri nel limite.",
            "Se hai più Brand Kit di quanti ne preveda il piano nuovo, restano tutti e li puoi usare; non puoi crearne di nuovi finché non rientri nel numero.",
            "Passando a un piano superiore paghi solo la differenza per i giorni che restano. Tornando a un piano inferiore il cambio ha effetto dal rinnovo successivo, senza perdere i giorni già pagati.",
            "I progetti che metti nel cestino vengono cancellati definitivamente 60 giorni dopo il giorno in cui ce li hai messi, come indicato nell’Informativa sulla privacy. Fino ad allora li puoi recuperare.",
          ],
        },
        {
          h: "16. La fine della beta gratuita",
          p: [
            "Oggi ogni persona iscritta ha accesso a tutte le funzioni gratuitamente, perché siamo in beta aperta. Quando la beta finirà, gli account passeranno al piano gratuito con i suoi limiti.",
            "Non succederà senza preavviso: te lo comunicheremo per email almeno 30 giorni prima, spiegando che cosa cambia per te e che cosa puoi fare. Anche in quel caso vale la regola della sezione 15: i progetti restano tuoi.",
          ],
        },
        {
          h: "17. Se il servizio non funziona come promesso",
          p: [
            "Ci impegniamo a fornirti un servizio conforme a quello che abbiamo descritto — su questo sito, nella pagina dei prezzi e nella conferma d’ordine — e adatto all’uso per cui serve normalmente un editor grafico online. Le nostre dichiarazioni pubbliche fanno parte di quello che ti dobbiamo.",
            "Ti forniamo gli aggiornamenti necessari perché il servizio resti conforme per tutta la durata del contratto.",
            "Se qualcosa non è conforme, scrivici a info@immaginia.com oppure aprine una segnalazione dal centro assistenza dentro il prodotto.",
            "Hai diritto prima di tutto a farlo mettere a posto: lo facciamo gratuitamente, in un tempo ragionevole da quando ce lo segnali e senza crearti complicazioni.",
            "Hai diritto a una riduzione del prezzo, oppure a chiudere il contratto, quando: sistemarlo è impossibile o ci costerebbe in modo sproporzionato; non l’abbiamo sistemato in un tempo ragionevole, o l’abbiamo fatto creandoti notevoli complicazioni; il difetto si ripresenta nonostante il nostro intervento; ti abbiamo detto — o è comunque evidente — che non lo sistemeremo; oppure il difetto è tanto serio da giustificare subito una delle due cose.",
            "Puoi chiudere il contratto sempre, tranne quando il difetto è di lieve entità: e in quel caso tocca a noi dimostrare che lo era, non a te.",
            "Per tutta la durata dell’abbonamento sta a noi dimostrare che il servizio era conforme, non a te dimostrare che non lo era.",
            "Se chiudi il contratto per questo motivo, ti rimborsiamo la parte di periodo che non hai potuto usare, entro 14 giorni.",
            "Facciamo il possibile per tenere il servizio sempre disponibile, ma non possiamo garantire che non ci siano mai interruzioni: manutenzioni, guasti dei fornitori e cause fuori dal nostro controllo possono capitare. Ti consigliamo comunque di tenere una copia dei lavori importanti.",
          ],
        },
        {
          h: "18. Limitazione di responsabilità",
          p: [
            "Se sei un consumatore, non limitiamo la nostra responsabilità in nessun modo. Rispondiamo dei danni che ti causiamo secondo la legge, e restano interi tutti i rimedi della sezione 17. Se una frase di questi Termini dovesse avere l’effetto di ridurre quei diritti, semplicemente non si applica.",
            "Se acquisti come professionista o come impresa, valgono questi limiti: non rispondiamo dei mancati guadagni, della perdita di occasioni commerciali o dei risparmi che contavi di fare, né dei danni che non erano prevedibili quando abbiamo concluso il contratto; e la nostra responsabilità complessiva, per ogni anno di contratto, non supera quello che ci hai pagato nei dodici mesi precedenti.",
            "Questi limiti non valgono mai quando il danno è causato da noi apposta o con colpa grave, quando riguarda la persona, e quando riguarda la protezione dei tuoi dati personali.",
            "Dei nostri fornitori rispondiamo come se fossero noi.",
          ],
        },
        {
          h: "19. Sospensione e chiusura dell'account",
          p: [
            "Possiamo sospendere o chiudere un account che viola questi Termini o che mette a rischio il servizio o le altre persone. Salvo i casi urgenti o quando la legge lo impone, prima ti scriviamo spiegando il motivo e ti diamo modo di rispondere o di rimediare.",
            "Se sospendiamo o chiudiamo un account a pagamento senza che tu abbia violato niente, ti rimborsiamo la parte non goduta.",
            "Puoi chiudere il tuo account quando vuoi dalle impostazioni. Prima di farlo, scarica quello che vuoi tenere.",
          ],
        },
        {
          h: "20. Reclami e controversie",
          p: [
            "Se qualcosa non va, i posti dove scrivere sono due: info@immaginia.com, oppure il centro assistenza dentro il prodotto, che tiene traccia della conversazione. Rispondiamo entro 5 giorni lavorativi e cerchiamo di risolvere direttamente.",
            "Non aderiamo a un organismo di conciliazione: se vuoi rivolgerti a uno di quelli riconosciuti dal Ministero puoi farlo, ma noi non siamo obbligati a parteciparvi. Restano sempre aperte le vie ordinarie della sezione 21.",
            "La piattaforma europea per la risoluzione delle controversie online non esiste più: è stata chiusa nel luglio 2025. Se trovi ancora quel collegamento su un altro sito, non porta da nessuna parte.",
          ],
        },
        {
          h: "21. Legge applicabile e foro competente",
          p: [
            "Questi Termini sono regolati dalla legge italiana.",
            "Se sei un consumatore residente in Italia, per le controversie decide il giudice del luogo dove abiti: è un tuo diritto e nessuna clausola può togliertelo. Vale anche al contrario — se dobbiamo agire noi contro di te, possiamo farlo solo lì.",
            "Se sei un consumatore residente in un altro Paese dell’Unione Europea, puoi agire davanti al giudice del tuo Paese, e noi possiamo agire solo lì. Restano ferme le tutele più favorevoli previste dalla legge di casa tua.",
            "Se invece acquisti come professionista o come impresa, per le controversie decide soltanto il tribunale di Roma.",
          ],
        },
        {
          h: "22. Modifiche a questi Termini",
          p: [
            "Possiamo aggiornare questi Termini. Se la modifica ti riguarda in modo significativo te la comunichiamo per email almeno 30 giorni prima, e in quei 30 giorni puoi disdire senza costi se non la accetti.",
            "Per le correzioni che non cambiano i tuoi diritti — refusi, riferimenti, chiarimenti — aggiorniamo la data in alto e basta. La versione che vale per il tuo contratto è quella che ti abbiamo mandato con la conferma d’ordine, insieme agli aggiornamenti comunicati come sopra.",
          ],
        },
        {
          h: "23. Contatti e dati societari",
          p: [
            "Per qualsiasi domanda: info@immaginia.com.",
            "Immaginia è un servizio di Web Agency S.r.l.s. (società a responsabilità limitata semplificata), con sede legale in Via Roberto Lepetit 19, 00155 Roma. Partita IVA e Codice Fiscale 16018121000. Codice Destinatario per la fatturazione elettronica (SDI): M5UXCR1.",
          ],
        },
      ],
    },
    en: {
      title: "Terms of Service",
      updated: TERMS_UPDATED_EN,
      intro:
        "Welcome to Immaginia. By using www.immaginia.com you accept these Terms. If you do not accept them, please do not use the service. If you buy a paid plan, these Terms are the contract between you and us: we send them to you with your order confirmation. This English text is a translation for convenience — the Italian version is the one that governs.",
      sections: [
        {
          h: "1. The service",
          p: [
            "Immaginia is an online graphic editor: it runs in your browser, with nothing to install. Features change over time — some are added, some are replaced — and we tell you about the important changes (section 14).",
            "The paid plans are not switched on yet: right now nothing can be bought. We are in open beta and every feature is free for anyone who signs up. Sections 7 to 13 describe how subscriptions will work once we switch them on, and they will start to apply to you only from the moment you buy something. We will tell you before we switch them on, as described in section 16.",
            "Features marked «coming soon» on our pages are not part of what we supply today: they are being built, and they are not for sale.",
          ],
        },
        {
          h: "2. Who can sign up, and your account",
          p: [
            "You must be at least 14 years old. You are responsible for keeping your credentials confidential and for what happens through your account.",
            "The details you give us must be true and up to date: receipts, invoices and important notices go to the email address on the account.",
          ],
        },
        {
          h: "3. Acceptable use",
          p: [
            "You agree not to use Immaginia for unlawful or defamatory content, or content that infringes other people’s rights (including copyright) or privacy; not to upload harmful software; not to try to breach, circumvent or overload the service; and not to abuse the social features with spam or harassment.",
          ],
        },
        {
          h: "4. Your content",
          p: [
            "The designs and files you create or upload remain yours. You grant us only the limited, non-exclusive and revocable licence needed to store, process and display them so the service can work for you.",
            "If you publish content in the public gallery, you also allow other users to view it for as long as it stays published. You are responsible for holding the rights to the material you upload.",
          ],
        },
        {
          h: "5. Immaginia's content and tools",
          p: [
            "Fonts, templates and tools we make available remain ours or their respective owners’, and are licensed to you for use inside the service.",
          ],
        },
        {
          h: "6. The free plan",
          p: [
            "The free plan is a plan, not a timed trial: it does not expire and we do not ask for a card. The free plan is also a contract between you and us, and every rule in this document applies except those about payment.",
            "It has limits — storage and number of Brand Kits — shown on the pricing page. We may change them in future, with the notice described in section 14.",
          ],
        },
        {
          h: "7. The paid plans",
          p: [
            "The plans, what they include and what they cost are those published at www.immaginia.com/prezzi at the time you buy. All prices are in euro and include VAT where applicable.",
            "Before you confirm, the same screen always shows what you are buying, the total you will pay, how often you will be charged and how you can cancel. The button that places the order states expressly that the order carries an obligation to pay.",
            "Immediately after purchase we email you the order confirmation together with these Terms: that is the record of what we agreed, and the price written there is the one that applies between us.",
            "The contract runs for the period you chose — one month or one year — and renews as described in section 10.",
          ],
        },
        {
          h: "8. The price reserved for early customers",
          p: [
            "If you join while the «first 500» offer is running, the price you pay at first activation stays the same at every renewal, for as long as the subscription is not interrupted. It is not a temporary discount: it is your price.",
            "One place per paying customer, whichever billing period you choose. We determine availability when payment succeeds, not when you pick a plan.",
            "You keep the price if you switch between monthly and yearly, and if you move up a plan and then back down.",
            "A failed payment is NOT a cancellation: if your card is declined you have the time described in section 10 to fix it, and your price stays.",
            "You lose the reserved price only if you cancel and later subscribe again: in that case the price published at that time applies. Exercising the right of withdrawal under section 11 does not cost you your place if you subscribe again within thirty days.",
          ],
        },
        {
          h: "9. Paying, receipts and invoices",
          p: [
            "Payment is by card or PayPal, through our provider Stripe. We do not store your card details.",
            "Everyone gets a receipt by email. If you enter tax details you receive an invoice in your name: a VAT number is not required to subscribe.",
          ],
        },
        {
          h: "10. Automatic renewal and cancellation",
          p: [
            "Your subscription renews by itself at the end of each period, at the same price, until you cancel it.",
            "You can cancel whenever you like, with one click in your account settings: you do not have to write to anyone and you do not have to give a reason. Cancellation takes effect at the end of the period you have already paid for — so you do not lose paid days, and we charge you nothing further.",
            "The panel where you cancel, change your card and download receipts is run by Stripe, our payments provider: it opens from your account and lives on another site.",
            "If a payment fails we email you and you have three days’ grace to sort it out, during which you keep using the service. After that, access to paid features stops, but your account and your projects remain, and the price you had stays yours: a failed payment is not a cancellation.",
          ],
        },
        {
          h: "11. The 14-day right of withdrawal",
          p: [
            "If you are a consumer — that is, you are buying for purposes outside your trade or profession — you have 14 days from entering the contract to change your mind, with no reason needed.",
            "To exercise it, just write to info@immaginia.com before the 14 days are up. No particular form is required: your name, the account email address and a sentence such as «I withdraw from the contract entered into on [date]» will do. If you prefer, you can copy this wording, which is the one the law provides: «I hereby give notice that I withdraw from the contract for the supply of the Immaginia service entered into on [date]. Name: [—]. Account email: [—]. Date: [—].»",
            "Ours is a continuing digital service, not a one-off download: so you do not lose the right of withdrawal merely because the service is already running.",
            "How much we refund depends on one thing only: whether, when you ordered, we asked you with a dedicated tick box to start the service immediately, explaining that on withdrawal you would pay the proportionate part. If that tick box was there, you pay only for the days you had the service, calculated on the total agreed price. If it was not, we refund everything, with nothing withheld.",
            "The refund reaches you within 14 days of your notice, by the same payment method you used, at no cost to you.",
            "If instead you buy as a professional or a business, the 14-day right of withdrawal does not apply: the cancellation rules in section 10 still do.",
          ],
        },
        {
          h: "12. Refunds",
          p: [
            "Within the 14-day withdrawal period the proportionate refund is always due, as described in section 11.",
            "After those 14 days we do not refund the period already paid: when you cancel, the service stays active until it expires and we do not charge the next renewal.",
            "Your rights when the service does not work as promised are unaffected: those are in section 17, and none of these rules touches them.",
          ],
        },
        {
          h: "13. If we change prices",
          p: [
            "An increase never applies to a period you have already paid for: it can only apply from the next renewal.",
            "We email you at least 30 days beforehand, in time for you to cancel before the increase takes effect. If you do not cancel, the new price applies from renewal. Your silence does not count as acceptance of anything else.",
            "If you hold the reserved price described in section 8, list price increases do not affect you.",
          ],
        },
        {
          h: "14. If we change the service",
          p: [
            "We improve Immaginia continuously, and most changes add things. We may also modify or remove features, for instance when a technology becomes unsustainable or unsafe.",
            "If a change impairs how you use the service in more than a minor way, we email you at least 30 days beforehand, and for 30 days from that notice you may terminate the contract at no cost, with a refund of the unused part.",
          ],
        },
        {
          h: "15. When you change plan: what happens to your projects",
          p: [
            "Your projects stay yours. Even when you move to a lower plan, or back to the free plan, you can always open, edit and download them: we do not lock them and we do not delete them to make you pay.",
            "What changes are the limits: storage, and the number of Brand Kits — the sets of colours, fonts and logo you keep ready for a brand.",
            "If after the change you are over the new plan’s storage, you keep everything you have and can carry on working on it, but you cannot upload more until you are back within the limit.",
            "If you have more Brand Kits than the new plan allows, they all stay and you can use them; you cannot create new ones until you are back within the number.",
            "Moving up a plan, you pay only the difference for the remaining days. Moving down, the change takes effect at the next renewal, without losing days already paid for.",
            "Projects you put in the bin are permanently deleted 60 days after the day you put them there, as stated in the Privacy Policy. Until then you can restore them.",
          ],
        },
        {
          h: "16. The end of the free beta",
          p: [
            "Today everyone who signs up has access to every feature free of charge, because we are in open beta. When the beta ends, accounts will move to the free plan with its limits.",
            "This will not happen without notice: we will email you at least 30 days beforehand, explaining what changes for you and what you can do. Section 15 applies then too: your projects stay yours.",
          ],
        },
        {
          h: "17. If the service does not work as promised",
          p: [
            "We undertake to supply a service that matches what we have described — on this site, on the pricing page and in the order confirmation — and that is fit for what an online graphic editor is normally used for. Our public statements are part of what we owe you.",
            "We provide the updates needed to keep the service conforming for the whole duration of the contract.",
            "If something does not conform, write to info@immaginia.com or open a report from the support centre inside the product.",
            "You are entitled first of all to have it put right: we do that free of charge, within a reasonable time from when you tell us, and without causing you significant inconvenience.",
            "You are entitled to a price reduction, or to end the contract, when: putting it right is impossible or would cost us disproportionately; we have not put it right within a reasonable time, or we did so causing you significant inconvenience; the defect comes back despite our fix; we have told you — or it is otherwise clear — that we will not fix it; or the defect is serious enough to justify one of the two straight away.",
            "You can always end the contract, except where the defect is minor: and in that case it is for us to prove that it was minor, not for you.",
            "For the whole duration of the subscription it is for us to prove that the service was conforming, not for you to prove that it was not.",
            "If you end the contract for this reason, we refund the part of the period you could not use, within 14 days.",
            "We do our best to keep the service available at all times, but we cannot guarantee there will never be interruptions: maintenance, supplier failures and causes outside our control can happen. We still recommend keeping a copy of important work.",
          ],
        },
        {
          h: "18. Limitation of liability",
          p: [
            "If you are a consumer, we do not limit our liability in any way. We are liable for the damage we cause you according to the law, and all the remedies in section 17 remain intact. If any sentence in these Terms would have the effect of reducing those rights, it simply does not apply.",
            "If you buy as a professional or a business, these limits apply: we are not liable for lost profits, lost business opportunities or expected savings, nor for damage that was not foreseeable when we entered into the contract; and our total liability, for each year of the contract, does not exceed what you paid us in the previous twelve months.",
            "These limits never apply where the damage is caused by us intentionally or through gross negligence, where it affects a person, or where it concerns the protection of your personal data.",
            "We are liable for our suppliers as if they were us.",
          ],
        },
        {
          h: "19. Suspension and account closure",
          p: [
            "We may suspend or close an account that breaches these Terms or puts the service or other people at risk. Except in urgent cases or where the law requires otherwise, we write to you first explaining why and giving you the chance to reply or put things right.",
            "If we suspend or close a paid account when you have breached nothing, we refund the unused part.",
            "You can close your account whenever you like from the settings. Before you do, download whatever you want to keep.",
          ],
        },
        {
          h: "20. Complaints and disputes",
          p: [
            "If something is wrong, there are two places to write: info@immaginia.com, or the support centre inside the product, which keeps a record of the conversation. We reply within 5 working days and try to resolve it directly.",
            "We do not subscribe to an alternative dispute resolution body: you are free to approach one of those recognised by the Italian Ministry, but we are not obliged to take part. The ordinary routes in section 21 always remain open.",
            "The European online dispute resolution platform no longer exists: it was shut down in July 2025. If you still find that link on another site, it leads nowhere.",
          ],
        },
        {
          h: "21. Governing law and jurisdiction",
          p: [
            "These Terms are governed by Italian law.",
            "If you are a consumer resident in Italy, disputes are decided by the court of the place where you live: that is your right and no clause can take it away. It works the other way round too — if we have to bring a claim against you, we can only do it there.",
            "If you are a consumer resident in another European Union country, you may bring a claim before the courts of your own country, and we may only bring one there. Any more favourable protections under the law of your country still apply.",
            "If instead you buy as a professional or a business, disputes are decided by the courts of Rome only.",
          ],
        },
        {
          h: "22. Changes to these Terms",
          p: [
            "We may update these Terms. If a change affects you significantly we email you at least 30 days beforehand, and within those 30 days you may cancel at no cost if you do not accept it.",
            "For corrections that do not change your rights — typos, references, clarifications — we simply update the date at the top. The version that governs your contract is the one we sent you with the order confirmation, together with any updates notified as above.",
          ],
        },
        {
          h: "23. Contact and company details",
          p: [
            "For any question: info@immaginia.com.",
            "Immaginia is a service of Web Agency S.r.l.s. (a simplified Italian limited liability company), registered office at Via Roberto Lepetit 19, 00155 Rome, Italy. VAT and Tax Code 16018121000. Electronic invoicing recipient code (SDI): M5UXCR1.",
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
