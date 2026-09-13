// ─────────────────────────────────────────────────────────────────────────────
// I CONTENUTI DELLA PAGINA DELL'ONESTÀ (voce 294, lettera 229).
//
// Due sezioni pubbliche: «Cosa non faremo MAI» e «Cosa non abbiamo (ancora),
// e perché». Ogni riga è una PROMESSA PUBBLICA: le righe esatte le approva
// Marco prima della pubblicazione — questa tranche porta `en` e `it`; le altre
// 34 lingue appoggiano l'inglese come fa la roadmap (meccanismo identico:
// `contenutiPerLingua` con ripiego `en`, MAI con testo inventato).
//
// ⚠️ I contenuti editoriali NON stanno in `src/lib/i18n/*.ts`: sono testo di
// pagina, non chiavi dell'interfaccia (stessa regola della roadmap, voce 186).
// ─────────────────────────────────────────────────────────────────────────────

export type RigaOnesta = {
  title: string;
  why: string;
  /** Percorso interno di approfondimento, se c'è. */
  link?: string;
};

export type ContenutiOnesta = {
  metaTitle: string;
  metaDescription: string;
  titolo: string;
  sottotitolo: string;
  maiTitolo: string;
  maiIntro: string;
  mai: RigaOnesta[];
  ancoraTitolo: string;
  ancoraIntro: string;
  ancora: RigaOnesta[];
  /** La promessa in fondo alla pagina: ogni riga entra nel registro e si tiene. */
  notaPromessa: string;
};

const en: ContenutiOnesta = {
  metaTitle: "The honesty page · Immaginia",
  metaDescription:
    "What we'll never do — no ads, no selling your data, no traps on the way out — and what we haven't built yet, with the reason.",
  titolo: "The honesty page",
  sottotitolo:
    "What we'll never build — no ads, no selling your data, no obstacles to leaving — and what we haven't built yet, with the reason.",
  maiTitolo: "What we'll never do",
  maiIntro: "Every line below is a public promise: it goes in the register, and we keep it.",
  mai: [
    {
      title: "No advertising, ever",
      why: "You came here to design: the product is paid for when you choose to, not when someone pays to interrupt you.",
    },
    {
      title: "We don't sell your data and we don't train on your projects",
      why: "Your designs and your account stay yours: no sales, no advertising profiles, no training on what you create.",
    },
    {
      title: "No obstacles to leaving",
      why: "You export everything, always: your files are yours, and taking them away is never a punishment.",
    },
    {
      title: "The essential functions stay free",
      why: "Creating and exporting basic designs costs nothing: the paid plans add power, they don't take the essentials away.",
    },
  ],
  ancoraTitolo: "What we haven't built (yet), and why",
  ancoraIntro: "Saying it out loud is part of the product: here is what is missing, and the reason.",
  ancora: [
    {
      title: "Server-side PSD export",
      why: "Today that gate lives in the browser, and we tell you so; the server version is on the roadmap.",
      link: "/roadmap",
    },
    {
      title: "Editable sharing",
      why: "Waiting for our own controls: shared work must be safe by design, not by promise.",
      link: "/roadmap",
    },
  ],
  notaPromessa: "Every line on this page is a public promise: it goes in the register, and we keep it.",
};

const it: ContenutiOnesta = {
  metaTitle: "Cosa non faremo mai — e cosa non abbiamo (ancora) · Immaginia",
  metaDescription:
    "Quello che non faremo mai — niente pubblicità, niente vendita dei tuoi dati, niente ostacoli all'uscita — e cosa non abbiamo ancora costruito, con il motivo.",
  titolo: "La pagina dell'onestà",
  sottotitolo:
    "Quello che non costruiremo mai — niente pubblicità, niente vendita dei tuoi dati, niente ostacoli all'uscita — e cosa non abbiamo ancora costruito, con il motivo.",
  maiTitolo: "Cosa non faremo MAI",
  maiIntro: "Ogni riga qui sotto è una promessa pubblica: entra nel registro e si tiene.",
  mai: [
    {
      title: "Niente pubblicità, mai",
      why: "Sei qui per progettare: il prodotto si paga quando scegli tu, non quando qualcuno paga per interromperti.",
    },
    {
      title: "Non vendiamo i tuoi dati e non ci addestriamo con i tuoi progetti",
      why: "I tuoi disegni e il tuo account restano tuoi: nessuna vendita, nessun profilo pubblicitario, nessun addestramento su quello che crei.",
    },
    {
      title: "Nessun ostacolo all'uscita",
      why: "Esporti tutto, sempre: i tuoi file sono tuoi, e portarli via non dev'essere mai una punizione.",
    },
    {
      title: "Le funzioni essenziali restano gratis",
      why: "Creare ed esportare i disegni di base non costa niente: i piani a pagamento aggiungono potenza, non tolgono l'essenziale.",
    },
  ],
  ancoraTitolo: "Cosa non abbiamo (ancora), e perché",
  ancoraIntro: "Dirlo ad alta voce fa parte del prodotto: ecco cosa manca, e il motivo.",
  ancora: [
    {
      title: "Export PSD lato server",
      why: "Quel cancello oggi sta nel browser, e te lo diciamo; la versione sul server è sulla roadmap.",
      link: "/roadmap",
    },
    {
      title: "Condivisione modificabile",
      why: "In attesa dei nostri controlli: il lavoro condiviso deve essere sicuro per costruzione, non per promessa.",
      link: "/roadmap",
    },
  ],
  notaPromessa: "Ogni riga di questa pagina è una promessa pubblica: entra nel registro e si tiene.",
};

export const CONTENUTI: Record<string, ContenutiOnesta> = { en, it };

/** Le lingue che hanno un testo scritto a mano. Tutte le altre appoggiano `en`. */
export const BOZZE_NON_VERIFICATE: readonly string[] = [];

/** La lingua base. Non è un ripiego: è la lingua nativa del prodotto. */
export const LINGUA_BASE = "en";

/**
 * Dal codice lingua ai contenuti, con ripiego sull'inglese (copia della
 * roadmap): accetta sia `it` sia `it-IT`, perché il cookie e i locale lunghi
 * devono finire sulla stessa pagina senza una seconda tabella da allineare.
 */
export const contenutiPerLingua = (
  lingua: string | null | undefined,
): ContenutiOnesta => {
  const corta = String(lingua ?? "").trim().toLowerCase().slice(0, 2);
  return CONTENUTI[corta] ?? CONTENUTI[LINGUA_BASE];
};

/** Le lingue tradotte davvero, per le prove e per il censimento. */
export const LINGUE_TRADOTTE = Object.keys(CONTENUTI);
