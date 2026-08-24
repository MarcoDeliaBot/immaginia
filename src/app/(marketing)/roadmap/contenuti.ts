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
  dataAggiornamento: "24 August 2026",
  titolo: "A creative product that is richer, simpler and more reliable.",
  sottotitolo:
    "This page shows results, priorities and product direction. It does not publish people, internal financial data, credentials, operational incidents or confidential infrastructure details.",
  revisioneServita: "Revision served:",
  verificaProduzione: "Check production",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Available now",
  colonnaCorsoEyebrow: "Priority",
  colonnaCorsoTitolo: "Being consolidated",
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
    "Keeping the public roadmap concise and professional, free of personal data, internal financials and confidential operating instructions",
    "Verifying the native proportions of generated images from the model output all the way to the editor",
    "Consolidating saving, reopening, safe exit and conflicts between simultaneous edits",
    "Unifying light, dark and system modes across every area of the product",
    "Improving editor quality, variety and performance with repeatable checks",
    "Making the most recent creative features reliable on desktop and mobile before extending them",
  ],
  prossimi: [
    {
      title: "Online version and last update",
      text: "Admin and footer will read the same receipt from the last successful deploy. A commit that is only local will be shown as a build in preparation, never as online.",
    },
    {
      title: "A richer creative library",
      text: "Mosaics, charts, animated icons, type pairings, patterns and curated shapes, with verifiable licences and a consistent experience.",
    },
    {
      title: "Professional tables",
      text: "Tables that are genuinely editable, readable and suited to presentations, reports and social content.",
    },
    {
      title: "Editable mosaics",
      text: "Flexible photo grids with drag and drop, replacement, cropping and controlled spacing.",
    },
    {
      title: "Backgrounds and patterns",
      text: "An original, well-ordered collection of backgrounds, textures and parametric motifs that scale without losing quality.",
    },
    {
      title: "Full image translation",
      text: "Recognising, translating and recomposing visible text while preserving hierarchy, style and editability.",
    },
    {
      title: "Parametric shapes",
      text: "Beautiful, customisable shapes with simple controls for geometry, fill, border, shadow and proportions.",
    },
    {
      title: "Template Center",
      text: "A broad, searchable catalogue curated by goal, format and industry, with consistent previews and editable content.",
    },
    {
      title: "Comparing versions",
      text: "Placing two saved states of the same project side by side and understanding clearly what changed.",
    },
    {
      title: "Real-time collaboration",
      text: "Presence, cursors and simultaneous edits on the same project, once asynchronous collaboration is consolidated.",
    },
    {
      title: "Protected professional contacts",
      text: "Letting creators declare availability and receive relevant enquiries without exposing personal data.",
    },
    {
      title: "A premium visual experience",
      text: "Clear hierarchy, spacing, curves, subtle animation and progressive controls for a product that feels harmonious on every screen.",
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
  dataAggiornamento: "24 agosto 2026",
  titolo: "Un prodotto creativo più ricco, semplice e affidabile.",
  sottotitolo:
    "Questa pagina mostra risultati, priorità e direzione del prodotto. Non pubblica persone, dati economici interni, credenziali, incidenti operativi o dettagli riservati dell’infrastruttura.",
  revisioneServita: "Revisione servita:",
  verificaProduzione: "Verifica produzione",
  colonnaLiveEyebrow: "Live",
  colonnaLiveTitolo: "Disponibile adesso",
  colonnaCorsoEyebrow: "Priorità",
  colonnaCorsoTitolo: "Consolidamento in corso",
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
    "Rendere la roadmap pubblica sintetica, professionale e priva di dati personali, economici interni o istruzioni operative riservate",
    "Verificare le proporzioni native delle immagini generate dall'uscita del modello fino all'editor",
    "Consolidare salvataggio, riapertura, uscita sicura e conflitti tra più modifiche",
    "Uniformare modalità giorno, notte e sistema in tutte le aree del prodotto",
    "Migliorare qualità, varietà e prestazioni dell'editor con controlli ripetibili",
    "Rendere affidabili su desktop e mobile le funzioni creative più recenti prima di ampliarle",
  ],
  prossimi: [
    {
      title: "Versione online e ultimo aggiornamento",
      text: "Admin e footer leggeranno la stessa ricevuta dell'ultimo deploy riuscito. Un commit soltanto locale sarà indicato come versione in preparazione, mai come online.",
    },
    {
      title: "Libreria creativa più ricca",
      text: "Mosaici, grafici, icone animate, coppie tipografiche, pattern e forme curate, con licenze verificabili e un'esperienza coerente.",
    },
    {
      title: "Tabelle professionali",
      text: "Tabelle realmente modificabili, leggibili e adatte a presentazioni, report e contenuti social.",
    },
    {
      title: "Mosaici modificabili",
      text: "Griglie fotografiche flessibili con trascinamento, sostituzione, ritaglio e spaziatura controllata.",
    },
    {
      title: "Sfondi e pattern",
      text: "Una raccolta originale e ordinata di sfondi, texture e motivi parametrici, adattabili senza perdere qualità.",
    },
    {
      title: "Traduzione completa delle immagini",
      text: "Riconoscere, tradurre e ricomporre i testi visibili mantenendo gerarchia, stile e modificabilità.",
    },
    {
      title: "Forme parametriche",
      text: "Forme belle e personalizzabili con controlli semplici per geometria, riempimento, bordo, ombra e proporzioni.",
    },
    {
      title: "Template Center",
      text: "Catalogo ampio, ricercabile e curato per obiettivo, formato e settore, con anteprime coerenti e contenuti modificabili.",
    },
    {
      title: "Confronto tra versioni",
      text: "Affiancare due salvataggi dello stesso progetto e capire con chiarezza che cosa è cambiato.",
    },
    {
      title: "Collaborazione in tempo reale",
      text: "Presenza, cursori e modifiche simultanee sullo stesso progetto, dopo il consolidamento della collaborazione asincrona.",
    },
    {
      title: "Contatti professionali protetti",
      text: "Permettere a chi crea di dichiarare disponibilità e ricevere contatti pertinenti senza esporre dati personali.",
    },
    {
      title: "Esperienza visiva premium",
      text: "Gerarchie chiare, spaziatura, curve, animazioni sottili e controlli progressivi per un prodotto armonioso su ogni schermo.",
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
