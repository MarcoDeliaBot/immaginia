// ─────────────────────────────────────────────────────────────────────────────
// I CONTENUTI DELLA ROADMAP PUBBLICA, PER LINGUA (voce 186, 19/8).
//
// Ordine del 19/8: «la roadmap pubblica deve essere tradotta in tutte le
// lingue, parti dall'inglese». Quindi:
//
// · l'INGLESE e' la base, non un ripiego. `DEFAULT_HTML_LANG = "en"` in
//   `request-locale.ts` dice gia' che l'applicazione e' inglese nativa;
// · l'ITALIANO e' la seconda lingua scritta a mano, perche' era il testo
//   originale e buttarlo via per ritradurlo dall'inglese sarebbe una perdita;
// · le altre 35 locale APPOGGIANO L'INGLESE finche' non hanno un testo loro.
//   (i locale sono 37, misurati eseguendo `Object.keys(LANDING_LOCALES)`:
//   un grep ne contava 74 perche' il file dichiara le stesse chiavi due volte)
//
// ⚠️ Il ripiego e' su `en`, MAI su `it`: una pagina in italiano servita a chi
// ha chiesto il polacco e' peggio di una pagina in inglese, perche' l'inglese
// almeno lo dichiariamo come lingua del prodotto.
//
// ⚠️ Perche' un dizionario per lingua e non `src/lib/i18n/*.ts`: quei file
// traducono l'INTERFACCIA dell'applicazione (96.350 righe, 36 lingue). Questi
// sono CONTENUTI editoriali che cambiano a ogni consegna e che una persona
// deve poter riscrivere senza toccare il dizionario dell'app. Tenerli separati
// evita che una consegna faccia divergere 36 file.
//
// COME SI AGGIUNGE UNA LINGUA: si copia il blocco `en`, si traduce, si mette
// la chiave (`fr`, `de`, …) in CONTENUTI. Niente altro da toccare: il ripiego
// smette da solo di intervenire per quella lingua.
// ─────────────────────────────────────────────────────────────────────────────

export type VoceProssima = { title: string; text: string };

export type ContenutiRoadmap = {
  metaTitle: string;
  metaDescription: string;
  navNovita: string;
  navEsplora: string;
  navBeta: string;
  badgePubblicata: string;
  badgeAnteprima: string;
  badgeRoadmap: string;
  badgeAggiornata: string;
  dataAggiornamento: string;
  titolo: string;
  sottotitolo: string;
  revisioneServita: string;
  verificaProduzione: string;
  colonnaLiveEyebrow: string;
  colonnaLiveTitolo: string;
  colonnaCorsoEyebrow: string;
  colonnaCorsoTitolo: string;
  consegneEyebrow: string;
  consegneTitolo: string;
  consegneTesto: string;
  consegneSenzaData: string;
  direzioneEyebrow: string;
  direzioneTitolo: string;
  direzioneTesto: string;
  ticketEyebrow: string;
  ticketTitolo: string;
  ticketTesto: string;
  piede: string;
  disponibile: string[];
  inCorso: string[];
  prossimi: VoceProssima[];
};

const en: ContenutiRoadmap = {
  metaTitle: "Public roadmap · Immaginia",
  metaDescription:
    "What Immaginia already does, what we are consolidating and what we are building next: status, priorities and upcoming features.",
  navNovita: "What's new",
  navEsplora: "Explore",
  navBeta: "Try the beta",
  badgePubblicata: "Published build",
  badgeAnteprima: "Local preview",
  badgeRoadmap: "Roadmap",
  badgeAggiornata: "Updated",
  dataAggiornamento: "29 August 2026",
  titolo: "A creative product that is richer, simpler and more reliable.",
  sottotitolo:
    "This page shows results, priorities and product direction. It does not publish people, internal financial data, credentials, operational incidents or confidential infrastructure details.",
  revisioneServita: "Revision served:",
  verificaProduzione: "Check production",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Available now",
  colonnaCorsoEyebrow: "Priority",
  colonnaCorsoTitolo: "Being consolidated",
  consegneEyebrow: "Delivered",
  consegneTitolo: "Delivered, with dates",
  consegneTesto:
    "Every line below is generated from the same work log that runs the project — never written by hand, so this page cannot drift from the truth. Dates are delivery dates. Repairs are listed too: a register that admits and fixes builds more trust than one that only celebrates.",
  consegneSenzaData: "earlier",
  direzioneEyebrow: "Product direction",
  direzioneTitolo: "What comes next",
  direzioneTesto:
    "We tackle these blocks in verifiable stages, giving precedence to quality, security, accessibility and a consistent experience.",
  ticketEyebrow: "From your tickets",
  ticketTitolo: "Requested by the community",
  ticketTesto:
    "Published requests are rewritten and moderated before they appear here. We show the content of the proposal, never who sent it.",
  piede:
    "Immaginia is in open beta. Technical audits, personal data, internal financial information and security details stay out of the public roadmap.",
  disponibile: [
    "Multi-page visual editor with text, images, shapes, layers, alignment, history and copy across projects",
    "Formats for social, print, presentations, documents, web heroes and coordinated campaigns",
    "Export to PNG, JPG, WebP, PDF, SVG, PPTX and project JSON",
    "Assisted generation of images and projects, with retouching and quality-control tools",
    "Brand Kit, palettes, fonts, templates, folders, favourites and a personal library",
    "Charts, tables, QR and barcodes, diagrams and bulk creation from data",
    "Local Video Studio with timeline, text, music, filters, speed and transitions",
    "Boards, comments, reviews, versions and protected links for working together",
    "Gallery, portfolio, profiles, structured critique and discovery tools",
    "Installable PWA, mobile interface, dark theme and multilingual support",
    "Sharing a project on WhatsApp with a ready review link, straight from the Share menu",
    "A project QR code shown on screen from the Share menu, with optional PNG download",
    "Layer names visible in the Layers panel, with custom renaming",
    "Grouping and ungrouping straight from the Layers panel",
    "Save status at a glance: saved, saving or failed, with one-click retry",
  ],
  inCorso: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    "Video Studio: a multi-track timeline, audio import, automatic reels and direct publishing to social networks",
    "One clear entry point for AI in the editor, with explicit retouch brushes — add, remove, recolour",
    "Magic Start and an AI canvas: from a blank page to a first proposal made of real, editable layers — you always confirm",
    "Full image translation, and OCR that recognises the original font as well as the words",
    "Verifiable quality for 3D renders, measured on a fixed collection of scenes",
    "A unified creative library: mosaics, charts you can reopen and edit, animated icons with verified provenance",
    "Growing template catalogues: curated collections, a richer Planner catalogue, and community templates with named contributors",
    "Reusable styles with a chain of attribution, and memory collections that are private by default",
    "Smarter import and reflow: PSD text that stays text, slides that come back editable, layouts that adapt when the format changes",
    "Interface care across the board: a lighter dashboard, tidier panels",
    "Speaking every language the home page promises, with no English leaking through",
    "A community that gives back: rewards you can feel, protected contacts between creators and clients, a feed that values quality and variety",
    "Commercial AI models inside the Pro plan, with fair-use limits that keep it sustainable",
  ],
  prossimi: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    {
      title: "Sharper upscaling and AI vectors",
      text: "Upscaling that reconstructs detail instead of stretching pixels, and a path from image to editable vector graphics.",
    },
    {
      title: "AI hero designs with separate layers",
      text: "Generated hero visuals where title, subtitle, button and logo stay editable — never baked into the image.",
    },
    {
      title: "Design and print 3D die-cuts",
      text: "Design a die-cut template and take it to print.",
    },
    {
      title: "Editorial and social calendar",
      text: "Planning content over time, next to the tools that create it.",
    },
    {
      title: "From project to template to community",
      text: "Share a project as a template with explicit consent, reviewed publication and a withdrawal that never touches other people's copies.",
    },
    {
      title: "Deeper audio editing",
      text: "Cutting a clip in the middle, precise dragging and multiple tracks.",
    },
    {
      title: "One photo behind a group of frames",
      text: "Group several frames and let a single image show through all of them, movable and resizable within the group.",
    },
    {
      title: "The generator hands its story to the editor",
      text: "Projects opened from the image generator carry prompt, format, style, model, timing and author in the notes.",
    },
    {
      title: "Hundreds of ready-made text styles",
      text: "The text panel grows past a hundred styles — pairings and effect presets — searchable and paginated, so the right look is one click away.",
    },
    {
      title: "Choose your own share link",
      text: "Paying users will pick their own short link — immaginia.com/s/your-name — with server-side rules against abuse and reserved words.",
    },
    {
      title: "Analytics for shared projects",
      text: "Total and unique visits per share link, over time, with CSV export — counts only, no visitor identities.",
    },
    {
      title: "undefined",
      text: "undefined",
    },
    {
      title: "undefined",
      text: "undefined",
    },
    {
      title: "undefined",
      text: "undefined",
    },
    {
      title: "undefined",
      text: "undefined",
    },
    {
      title: "undefined",
      text: "undefined",
    },
  ],
};

const it: ContenutiRoadmap = {
  metaTitle: "Roadmap pubblica · Immaginia",
  metaDescription:
    "Che cosa è già disponibile in Immaginia, che cosa stiamo consolidando e che cosa costruiremo: stato, priorità e prossime funzioni.",
  navNovita: "Novità",
  navEsplora: "Esplora",
  navBeta: "Prova la beta",
  badgePubblicata: "Versione pubblicata",
  badgeAnteprima: "Anteprima locale",
  badgeRoadmap: "Roadmap",
  badgeAggiornata: "Aggiornata",
  dataAggiornamento: "29 agosto 2026",
  titolo: "Un prodotto creativo più ricco, semplice e affidabile.",
  sottotitolo:
    "Questa pagina mostra risultati, priorità e direzione del prodotto. Non pubblica persone, dati economici interni, credenziali, incidenti operativi o dettagli riservati dell’infrastruttura.",
  revisioneServita: "Revisione servita:",
  verificaProduzione: "Verifica produzione",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Disponibile adesso",
  colonnaCorsoEyebrow: "Priorità",
  colonnaCorsoTitolo: "Consolidamento in corso",
  consegneEyebrow: "Consegnato",
  consegneTitolo: "Consegnato, con la data",
  consegneTesto:
    "Ogni riga qui sotto è generata dallo stesso registro di lavoro che guida il progetto — mai scritta a mano, così questa pagina non può scollarsi dalla verità. Le date sono date di consegna. Ci sono anche le riparazioni: un registro che ammette e ripara costruisce più fiducia di uno che solo festeggia.",
  consegneSenzaData: "prima",
  direzioneEyebrow: "Direzione prodotto",
  direzioneTitolo: "Prossimi lavori",
  direzioneTesto:
    "Affrontiamo questi blocchi in tranche verificabili, dando precedenza a qualità, sicurezza, accessibilità e coerenza dell’esperienza.",
  ticketEyebrow: "Dai vostri ticket",
  ticketTitolo: "Richiesto dalla comunità",
  ticketTesto:
    "Le richieste pubblicate sono riscritte e moderate prima di comparire qui. Mostriamo il contenuto della proposta, mai chi l’ha inviata.",
  piede:
    "Immaginia è in beta aperta. Audit tecnici, dati personali, informazioni economiche interne e dettagli di sicurezza restano fuori dalla roadmap pubblica.",
  disponibile: [
    "Editor visuale multipagina con testi, immagini, forme, livelli, allineamento, cronologia e copia tra progetti",
    "Formati per social, stampa, presentazioni, documenti, hero web e campagne coordinate",
    "Esportazione in PNG, JPG, WebP, PDF, SVG, PPTX e JSON di progetto",
    "Generazione assistita di immagini e progetti, con strumenti di ritocco e controllo qualità",
    "Brand Kit, tavolozze, font, modelli, cartelle, preferiti e raccolta personale",
    "Grafici, tabelle, codici QR e a barre, diagrammi e creazione in serie da dati",
    "Studio Video locale con timeline, testi, musica, filtri, velocità e transizioni",
    "Bacheche, commenti, revisioni, versioni e collegamenti protetti per collaborare",
    "Galleria, portfolio, profili, critica strutturata e strumenti di scoperta",
    "PWA installabile, interfaccia mobile, tema scuro e supporto multilingue",
    "Condividere un progetto su WhatsApp col link di revisione pronto, dal menu Condividi",
    "Il QR del progetto mostrato a schermo dal menu Condividi, con download PNG facoltativo",
    "I nomi dei livelli visibili nel pannello Livelli, con rinomina personale",
    "Raggruppare e separare direttamente dal pannello Livelli",
    "Lo stato del salvataggio a colpo d'occhio: salvato, in corso o non riuscito, con riprova immediata",
  ],
  inCorso: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    "Studio Video: timeline a più tracce, importazione dell'audio, reel automatici e pubblicazione diretta sulle reti sociali",
    "Un ingresso solo per l'AI dentro l'editor, con pennelli di ritocco espliciti — aggiungi, togli, ricolora",
    "Magic Start e una tela AI: dal foglio bianco a una prima proposta fatta di livelli veri e modificabili — confermi sempre tu",
    "La traduzione completa dell'immagine, e un OCR che riconosce anche il font originale, non solo le parole",
    "Qualità verificabile dei render 3D, misurata su una raccolta fissa di scene",
    "Una libreria creativa unificata: mosaici, grafici che si riaprono e si modificano, icone animate con provenienza verificata",
    "Cataloghi di modelli che crescono: collezioni curate, un catalogo Planner più ricco e template della community con i loro autori",
    "Stili riusabili con la catena di attribuzione, e raccolte di ricordi private per impostazione",
    "Import e riflusso più intelligenti: i testi dei PSD restano testo, le diapositive tornano modificabili, il layout si riadatta quando cambia il formato",
    "Cura dell'interfaccia dappertutto: una dashboard più leggera, schermate verificate da telefono, pannelli in ordine, gerarchia del testo più chiara e contrasti misurati",
    "Parlare davvero tutte le lingue che la home promette, senza inglese che sfugge",
    "Una community che restituisce: ricompense che si sentono, contatti protetti fra chi crea e chi cerca, un feed che premia qualità e varietà",
    "I modelli AI commerciali dentro il piano Pro, con limiti d'uso equi che lo rendono sostenibile",
  ],
  prossimi: [
    // ⛔ GENERATO da ROADMAP.md — npm run lavori:pubblici (non scrivere a mano)
    {
      title: "Ingrandimento più nitido e vettoriale AI",
      text: "Un ingrandimento che ricostruisce il dettaglio invece di stirare i pixel, e la strada dall'immagine alla grafica vettoriale modificabile.",
    },
    {
      title: "Hero generati con i livelli separati",
      text: "Immagini di testata generate dove titolo, sottotitolo, pulsante e logo restano modificabili — mai cotti dentro l'immagine.",
    },
    {
      title: "La fustella 3D si progetta e si stampa",
      text: "Progettare una fustella e portarla in stampa.",
    },
    {
      title: "Calendario editoriale e social",
      text: "Programmare i contenuti nel tempo, accanto agli strumenti che li creano.",
    },
    {
      title: "Dal progetto al template, dal template alla comunità",
      text: "Trasformare un progetto in template con un consenso esplicito, una pubblicazione rivista e un ritiro che non tocca mai le copie degli altri.",
    },
    {
      title: "Montaggio audio più profondo",
      text: "Tagliare una clip nel mezzo, trascinare con precisione, più tracce.",
    },
    {
      title: "Una foto sotto un gruppo di cornici",
      text: "Raggruppare più cornici e far vedere una sola immagine attraverso tutti i vuoti, spostabile e ingrandibile dentro il gruppo.",
    },
    {
      title: "Il generatore consegna la sua storia all’editor",
      text: "I progetti aperti dal generatore portano nelle note prompt, formato, stile, modello, tempo e autore.",
    },
    {
      title: "Centinaia di stili di testo pronti",
      text: "Il pannello Testo cresce oltre un centinaio di stili — coppie tipografiche e preset di effetto — con ricerca e paginazione: l'aspetto giusto è a un clic.",
    },
    {
      title: "Scegli il tuo link di condivisione",
      text: "Gli utenti paganti potranno scegliere il proprio link corto — immaginia.com/s/il-tuo-nome — con regole lato server contro abusi e parole riservate.",
    },
    {
      title: "Analisi dei progetti condivisi",
      text: "Visite totali e uniche per link di condivisione, nel tempo, con esportazione CSV — solo conteggi, nessuna identità dei visitatori.",
    },
    {
      title: "undefined",
      text: "undefined",
    },
    {
      title: "undefined",
      text: "undefined",
    },
    {
      title: "undefined",
      text: "undefined",
    },
    {
      title: "undefined",
      text: "undefined",
    },
    {
      title: "undefined",
      text: "undefined",
    },
  ],
};

/** Le lingue che hanno un testo scritto a mano. Tutte le altre appoggiano `en`. */
export const CONTENUTI: Record<string, ContenutiRoadmap> = { en, it };

/** La lingua base. Non e' un ripiego: e' la lingua nativa del prodotto. */
export const LINGUA_BASE = "en";

/**
 * Dal codice lingua ai contenuti, con ripiego sull'inglese.
 *
 * Accetta sia `it` sia `it-IT`: `LANDING_LOCALES[...].language` restituisce
 * la forma lunga (`pt-BR`), il cookie quella corta. Guardare solo le prime due
 * lettere le fa combaciare senza una seconda tabella da tenere allineata.
 */
export const contenutiPerLingua = (lingua: string | null | undefined): ContenutiRoadmap => {
  const corta = String(lingua ?? "").trim().toLowerCase().slice(0, 2);
  return CONTENUTI[corta] ?? CONTENUTI[LINGUA_BASE];
};

/** Le lingue tradotte davvero, per le prove e per il censimento. */
export const LINGUE_TRADOTTE = Object.keys(CONTENUTI);
