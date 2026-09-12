// ─────────────────────────────────────────────────────────────────────────────
// I CONTENUTI DELLE PAGINE DI MARKETING LOCALIZZATE, PER LINGUA
// (voce 183 tranche 3, lettera 266 — `/rimuovi-sfondo` e `/beta`).
//
// Forma PIATTA, la stessa di `tool-landing-contenuti.ts`: è la forma che
// `scripts/traduci-roadmap.mjs` sa leggere con `--modulo`. `it` sono i testi
// delle pagine di oggi, spostati parola per parola; `en` è scritto a mano.
// Le altre 34 lingue nascono dal generatore e stanno in `BOZZE_NON_VERIFICATE`
// finché una persona non le rilegge.
//
// I valori CALCOLATI (il peso del modello, i numeri della scala beta, il
// prezzo dell'anno) sono segnaposto `{modelloMb}`, `{s1}`, `{m1}`… riempiti
// al render con la stessa sostituzione di `i18n/index.ts` — il generatore
// li copia intatti, quindi una lingua bozza non può perdere un numero.
//
// ⚠️ Le FAQ sono DUE LISTE PARALLELE e non una lista di {d, r}: il generatore
// sa copiare liste di stringhe e liste di {title, text} — un'altra forma la
// romperebbe. Le lunghezze le verifica contro la base (applica rifiuta elenchi
// con un numero di elementi diverso).
//
// ⚠️ Questo file non importa niente da Next: lo legge il generatore da fuori.
// ─────────────────────────────────────────────────────────────────────────────

export interface BloccoLanding {
  title: string;
  text: string;
}

export type ContenutiLanding = {
  "avvisoBozza": string;
  "rimuovi-sfondo.meta.title": string;
  "rimuovi-sfondo.meta.description": string;
  "rimuovi-sfondo.pill": string;
  "rimuovi-sfondo.h1": string;
  "rimuovi-sfondo.h1.em": string;
  "rimuovi-sfondo.lead": string;
  "rimuovi-sfondo.badges": string[];
  "rimuovi-sfondo.steps": BloccoLanding[];
  "rimuovi-sfondo.faq.titolo": string;
  "rimuovi-sfondo.faq.sottotitolo": string;
  "rimuovi-sfondo.faq.domande": string[];
  "rimuovi-sfondo.faq.risposte": string[];
  "rimuovi-sfondo.cta.titolo.a": string;
  "rimuovi-sfondo.cta.titolo.b": string;
  "rimuovi-sfondo.cta.testo": string;
  "rimuovi-sfondo.cta.bottone": string;
  "beta.meta.title": string;
  "beta.meta.description": string;
  "beta.h1": string;
  "beta.lead": string;
  "beta.mesiPro": string;
  "beta.conSegnalazioni": string;
  "beta.dodiciMesi": string;
  "beta.criterio.titolo": string;
  "beta.criterio.intro": string;
  "beta.conta.titolo": string;
  "beta.conta": string[];
  "beta.nonConta.titolo": string;
  "beta.nonConta": string[];
  "beta.idee.a": string;
  "beta.idee.b": string;
  "beta.onesta": string;
  "beta.come.titolo": string;
  "beta.come": string[];
  "beta.cta.account": string;
  "beta.cta.roadmap": string;
  "beta.notaFinale": string;
};

const it: ContenutiLanding = {
  "avvisoBozza": "Questa traduzione è una bozza non ancora rileggeta da una persona: può contenere errori.",
  "rimuovi-sfondo.meta.title": "Rimuovi lo sfondo da un'immagine, gratis · Immaginia",
  "rimuovi-sfondo.meta.description": "Rimozione sfondo online gratis: carica una foto e ottieni un PNG trasparente in pochi secondi. Senza filigrana, senza account, e senza caricare niente.",
  "rimuovi-sfondo.pill": "Rimozione sfondo AI",
  "rimuovi-sfondo.h1": "Rimuovi lo sfondo da un'immagine.",
  "rimuovi-sfondo.h1.em": "Gratis.",
  "rimuovi-sfondo.lead": "Carica una foto, l'AI scontorna il soggetto e scarichi il PNG trasparente. Nessuna registrazione, nessuna filigrana — e la foto non lascia il tuo browser.",
  "rimuovi-sfondo.badges": ["100% gratis", "Senza filigrana", "Gira nel tuo browser"],
  "rimuovi-sfondo.steps": [
    { title: "Carica", text: "Trascini, incolli o scegli una foto. Persone, prodotti, animali, loghi." },
    { title: "La magia scontorna", text: "Il modello riconosce il soggetto e taglia lo sfondo, capelli inclusi." },
    { title: "Scarica o continua", text: "PNG trasparente gratis, oppure apri l'editor per cambiare sfondo e formato." },
  ],
  "rimuovi-sfondo.faq.titolo": "Domande frequenti",
  "rimuovi-sfondo.faq.sottotitolo": "Tutto quello che chiedono su Google.",
  "rimuovi-sfondo.faq.domande": [
    "Rimuovere lo sfondo è davvero gratis?",
    "Le mie immagini vengono caricate da qualche parte?",
    "Che qualità hanno i bordi?",
    "Quanto pesa la prima volta?",
    "Posso cambiare lo sfondo dopo averlo tolto?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Sì. Carichi, scontorni e scarichi il PNG trasparente senza pagare e senza registrarti. Nessuna filigrana sul risultato.",
    "No, e non è una promessa: è come funziona. Lo scontorno gira dentro il tuo browser, quindi la foto non parte mai verso un server — nostro o di altri. L'unica cosa che il browser scarica è il modello (~{modelloMb} MB, la prima volta), che poi resta in memoria per le volte successive.",
    "Il modello gestisce dettagli difficili come capelli, pelo e trasparenze. Nell'editor puoi poi rifinire il bordo a mano con il pennello di ripristino.",
    "Il modello è di circa {modelloMb} MB e si scarica una sola volta: dalla seconda immagine in poi parte subito. Su rete mobile conviene saperlo prima, ed è il motivo per cui c'è scritto qui invece che dopo.",
    "Sì, nell'editor: metti il soggetto su un colore, una foto o una scena generata con l'AI. Il PNG scaricato lo puoi anche riaprire dove preferisci.",
  ],
  "rimuovi-sfondo.cta.titolo.a": "Serviva solo togliere lo sfondo?",
  "rimuovi-sfondo.cta.titolo.b": "Puoi fare molto di più.",
  "rimuovi-sfondo.cta.testo": "Cambia formato, aggiungi testo, genera una scena. Sempre gratis.",
  "rimuovi-sfondo.cta.bottone": "Continua a modificare in Immaginia",
  "beta.meta.title": "Diventa beta tester — Immaginia",
  "beta.meta.description": "Segnalaci quello che non funziona e guadagni mesi di Pro: {s1} segnalazioni accettate valgono {m1} mesi, {s2} ne valgono {m2}.",
  "beta.h1": "Diventa beta tester",
  "beta.lead": "Immaginia è nuovo, e le cose che non funzionano le trova chi lo usa — non chi lo scrive. Se ce le dici, ti paghiamo in mesi di Pro.",
  "beta.mesiPro": "mesi di Pro gratis",
  "beta.conSegnalazioni": "con {n} segnalazioni accettate",
  "beta.dodiciMesi": "Dodici mesi di Pro valgono {prezzoAnno} €. Non è un buono sconto: è l'abbonamento intero.",
  "beta.criterio.titolo": "Cosa vuol dire «accettata»",
  "beta.criterio.intro": "Una segnalazione è accolta quando soddisfa tutte e tre queste condizioni. Sono verificabili: non è un giudizio nostro, e se non la accogliamo ti diciamo quale delle tre manca.",
  "beta.conta.titolo": "Conta",
  "beta.conta": [
    "«Il pulsante X non fa niente se prima faccio Y»",
    "«Su telefono questo testo esce dallo schermo»",
    "«Mi aspettavo che salvasse, e invece ho perso il lavoro»",
    "«Questo numero è sbagliato: dovrebbe dire X, dice Y»",
  ],
  "beta.nonConta.titolo": "Non conta",
  "beta.nonConta": [
    "«Bello», «Bravi», «Continuate così»",
    "«Non mi piace il viola»",
    "La stessa cosa segnalata due volte",
    "Cose che dipendono dal tuo computer o dalla tua rete",
    "«Manca una funzione che vorrei»",
  ],
  "beta.idee.a": "E le idee? Le vogliamo, e le leggiamo tutte — ma non contano per i mesi: la terza condizione chiede una funzione che esista già. Per quelle c'è la",
  "beta.idee.b": ", dove si vota cosa costruiamo prima.",
  "beta.onesta": "Lo diciamo prima perché è giusto: senza un criterio scritto, «feedback vero» diventa una promessa che qualcuno si sente tradire — e avrebbe ragione.",
  "beta.come.titolo": "Come si fa",
  "beta.come": [
    "Crea un account (è gratis) e usa Immaginia per quello che ti serve davvero — i difetti veri escono dall'uso vero, non dalle prove.",
    "Quando qualcosa non va, mandalo da Invia feedback, nella barra laterale. Scrivi cosa stavi facendo e cosa ti aspettavi.",
    "Le segnalazioni accettate le trovi contate nella pagina Premi, insieme ai mesi che hai guadagnato.",
  ],
  "beta.cta.account": "Crea un account gratis",
  "beta.cta.roadmap": "Guarda cosa stiamo costruendo",
  "beta.notaFinale": "I mesi guadagnati si applicano da soli quando ti abboni: li trovi già scontati alla cassa. Se ne guadagni {m2} usi Immaginia Pro per un anno senza pagare niente.",
};

const en: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.badges": ["100% free", "No watermark", "Runs in your browser"],
  "rimuovi-sfondo.steps": [
    { title: "Upload", text: "Drag, paste or pick a photo. People, products, animals, logos." },
    { title: "The magic cuts it out", text: "The model recognises the subject and cuts the background away, hair included." },
    { title: "Download or keep going", text: "A free transparent PNG, or open the editor to change background and format." },
  ],
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta.titolo": "Doesn't count",
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "es" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica es
const es: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "fr" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica fr
const fr: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "de" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica de
const de: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "pt" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica pt
const pt: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "nl" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica nl
const nl: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "pl" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica pl
const pl: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ro" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ro
const ro: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "el" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica el
const el: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sv" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sv
const sv: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "cs" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica cs
const cs: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sq" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sq
const sq: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "fi" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica fi
const fi: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ru" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ru
const ru: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "be" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica be
const be: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "uk" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica uk
const uk: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "hu" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica hu
const hu: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "bg" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica bg
const bg: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ca" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ca
const ca: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "eu" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica eu
const eu: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "da" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica da
const da: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "hr" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica hr
const hr: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "et" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica et
const et: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ga" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ga
const ga: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "lv" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica lv
const lv: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "lt" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica lt
const lt: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "mt" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica mt
const mt: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sk" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sk
const sk: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "sl" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica sl
const sl: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "no" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica no
const no: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "is" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica is
const is: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ar" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ar
const ar: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "zh" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica zh
const zh: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ja" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ja
const ja: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};


// ── ⚠️ BOZZA NON VERIFICATA (voce 186) ───────────────────────────────────────
// Traduzione assistita generata da scripts/traduci-roadmap.mjs: finché il
// codice "ko" sta in BOZZE_NON_VERIFICATE, una persona deve rileggerla
// prima che si consideri definitiva. Verifica con:
//   npx tsx scripts/traduci-roadmap.mjs verifica ko
const ko: ContenutiLanding = {
  "avvisoBozza": "This translation is a draft not yet reviewed by a person: it may contain mistakes.",
  "rimuovi-sfondo.meta.title": "Remove the background from an image, free · Immaginia",
  "rimuovi-sfondo.meta.description": "Free online background removal: upload a photo and get a transparent PNG in seconds. No watermark, no account, and nothing gets uploaded.",
  "rimuovi-sfondo.pill": "AI background removal",
  "rimuovi-sfondo.h1": "Remove the background from an image.",
  "rimuovi-sfondo.h1.em": "Free.",
  "rimuovi-sfondo.lead": "Upload a photo, the AI cuts the subject out and you download a transparent PNG. No sign-up, no watermark — and the photo never leaves your browser.",
  "rimuovi-sfondo.faq.titolo": "Frequently asked questions",
  "rimuovi-sfondo.faq.sottotitolo": "Everything people ask Google.",
  "rimuovi-sfondo.cta.titolo.a": "Was removing the background all you needed?",
  "rimuovi-sfondo.cta.titolo.b": "You can do much more.",
  "rimuovi-sfondo.cta.testo": "Change the format, add text, generate a scene. Always free.",
  "rimuovi-sfondo.cta.bottone": "Keep editing in Immaginia",
  "beta.meta.title": "Become a beta tester — Immaginia",
  "beta.meta.description": "Tell us what doesn't work and earn months of Pro: {s1} accepted reports are worth {m1} months, {s2} are worth {m2}.",
  "beta.h1": "Become a beta tester",
  "beta.lead": "Immaginia is new, and the person who finds what doesn't work is the one who uses it — not the one who wrote it. Tell us, and we pay you in months of Pro.",
  "beta.mesiPro": "months of Pro free",
  "beta.conSegnalazioni": "with {n} accepted reports",
  "beta.dodiciMesi": "Twelve months of Pro are worth {prezzoAnno} €. It isn't a discount voucher: it's the whole subscription.",
  "beta.criterio.titolo": "What «accepted» means",
  "beta.criterio.intro": "A report is accepted when it meets all three of these conditions. They are checkable: it isn't our judgement, and if we don't accept it we tell you which of the three is missing.",
  "beta.conta.titolo": "Counts",
  "beta.nonConta.titolo": "Doesn't count",
  "beta.idee.a": "And ideas? We want them, and we read them all — but they don't count for the months: the third condition asks for a feature that already exists. For those there is the",
  "beta.idee.b": ", where you vote on what we build first.",
  "beta.onesta": "We say it first because it's fair: without a written criterion, «real feedback» becomes a promise somebody feels betrayed by — and they would be right.",
  "beta.come.titolo": "How to do it",
  "beta.cta.account": "Create a free account",
  "beta.cta.roadmap": "See what we are building",
  "beta.notaFinale": "Earned months apply by themselves when you subscribe: they are already discounted at checkout. If you earn {m2}, you use Immaginia Pro for a year without paying anything.",
  "rimuovi-sfondo.badges": [
    "100% free",
    "No watermark",
    "Runs in your browser",
  ],
  "rimuovi-sfondo.steps": [
    {
      title: "Upload",
      text: "Drag, paste or pick a photo. People, products, animals, logos.",
    },
    {
      title: "The magic cuts it out",
      text: "The model recognises the subject and cuts the background away, hair included.",
    },
    {
      title: "Download or keep going",
      text: "A free transparent PNG, or open the editor to change background and format.",
    },
  ],
  "rimuovi-sfondo.faq.domande": [
    "Is removing the background really free?",
    "Are my images uploaded somewhere?",
    "How good are the edges?",
    "How heavy is the first time?",
    "Can I change the background after removing it?",
  ],
  "rimuovi-sfondo.faq.risposte": [
    "Yes. Upload, cut out and download the transparent PNG without paying or signing up. No watermark on the result.",
    "No, and it isn't a promise: it's how it works. The cut-out runs inside your browser, so the photo never leaves for a server — ours or anyone else's. The only thing your browser downloads is the model (~{modelloMb} MB, the first time), which then stays in memory for the next times.",
    "The model handles hard details like hair, fur and transparency. In the editor you can then refine the edge by hand with the restore brush.",
    "The model is about {modelloMb} MB and downloads once: from the second image on it starts right away. On mobile data it's better to know in advance — that's why it's written here instead of after.",
    "Yes, in the editor: put the subject over a colour, a photo or an AI-generated scene. The downloaded PNG can also be reopened wherever you like.",
  ],
  "beta.conta": [
    "«The X button does nothing when I do Y first»",
    "«On the phone this text goes off the screen»",
    "«I expected it to save, and instead I lost my work»",
    "«This number is wrong: it should say X, it says Y»",
  ],
  "beta.nonConta": [
    "«Nice», «Great job», «Keep it up»",
    "«I don't like the purple»",
    "The same thing reported twice",
    "Things that depend on your computer or your network",
    "«A feature I'd like is missing»",
  ],
  "beta.come": [
    "Create an account (it's free) and use Immaginia for what you actually need — real defects come out of real use, not from test plans.",
    "When something goes wrong, send it via Send feedback, in the side bar. Write what you were doing and what you expected.",
    "Accepted reports are counted for you on the Rewards page, together with the months you have earned.",
  ],
};

/** Le lingue che hanno un testo scritto a mano. Le altre 34 sono bozze del generatore. */
export const CONTENUTI: Record<string, ContenutiLanding> = { en, it, es, fr, de, pt, nl, pl, ro, el, sv, cs, sq, fi, ru, be, uk, hu, bg, ca, eu, da, hr, et, ga, lv, lt, mt, sk, sl, no, is, ar, zh, ja, ko };

/** Le lingue scritte a mano. Le altre 34 sono bozze del generatore. */
export const BOZZE_NON_VERIFICATE: readonly string[] = ["es","fr","de","pt","nl","pl","ro","el","sv","cs","sq","fi","ru","be","uk","hu","bg","ca","eu","da","hr","et","ga","lv","lt","mt","sk","sl","no","is","ar","zh","ja","ko"];

/** La lingua base. Non è un ripiego: è la lingua nativa del prodotto. */
export const LINGUA_BASE = "en";

/** Dal codice lingua ai contenuti, con ripiego sull'inglese (copia della 236). */
export const contenutiPerLingua = (
  lingua: string | null | undefined,
): ContenutiLanding => {
  const corta = String(lingua ?? "").trim().toLowerCase().slice(0, 2);
  return CONTENUTI[corta] ?? CONTENUTI[LINGUA_BASE];
};

export const LINGUE_TRADOTTE = Object.keys(CONTENUTI);
