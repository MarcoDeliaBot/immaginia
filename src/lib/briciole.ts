// ─────────────────────────────────────────────────────────────────────────────
// LE BRICIOLE DI PANE (1/8, voce 17 — trovata negli screenshot di Search
// Console mandati da Marco).
//
// Search Console contava **3-4 elementi validi**. Il motivo non era un difetto:
// `BreadcrumbList` esisteva solo su `/modelli/[slug]` e
// `/modelli/[slug]/[template]`, cioè su **2 URL su 37**. Sulle altre trentacinque
// non era mai stata scritta.
//
// ── ⚠️ IL CONFINE, CHE È LA PARTE DIFFICILE ──
// «La scala di briciole deve rispecchiare la **navigazione vera**, non inventare
// livelli che nel sito non esistono, o Google la segnala come non valida.»
//
// La tentazione ovvia era raggruppare le cinque pagine-strumento sotto
// `Home › Strumenti › Collage`. **Non esiste nessuna pagina `/strumenti`**: quel
// livello sarebbe un anello che punta a un indirizzo che non c'è — e una briciola
// che promette una pagina inesistente è peggio di nessuna briciola, perché chi
// la clicca finisce su un 404 e Google la marca non valida.
//
// Quindi le pagine-strumento stanno a **un livello solo**, come sono davvero.
//
// ── PERCHÉ UN ELENCO SCRITTO A MANO E NON UNA REGOLA SUL PERCORSO ──
// Derivare il nome dall'URL (`/immaginia-vs-canva` → «Immaginia vs canva»)
// sarebbe automatico e sbagliato: le briciole le legge una persona, e il nome
// che compare su Google dev'essere quello che userebbe lei. L'elenco costa una
// riga per pagina nuova, e un controllo automatico verifica che **ogni URL della
// sitemap** sia coperto: dimenticarsene diventa rosso, non silenzioso.
// ─────────────────────────────────────────────────────────────────────────────

import { LANDING_LOCALE_CODES } from "@/lib/landing-locales";

export interface Briciola {
  /** Il nome che vede una persona. */
  nome: string;
  /** Percorso assoluto sul sito, senza dominio. */
  percorso: string;
}

/**
 * Le pagine che **sono** la radice: la home e le sue versioni localizzate.
 * Una briciola su di loro direbbe «Home › Home».
 *
 * ⚠️ L'elenco delle lingue si DERIVA da `LANDING_LOCALE_CODES` invece di essere
 * ricopiato: scrivendolo a mano avevo messo `it_it` e `en_us` e dimenticato
 * `pt_pt` e `ru_ru` — due home che il controllo ha subito segnalato come prive
 * di percorso. Una lingua nuova domani entra da sola.
 */
export const RADICI: readonly string[] = [
  "/",
  ...LANDING_LOCALE_CODES.map((codice) => `/${codice}`),
];

/**
 * Il nome di ogni pagina di primo livello, **scritto come lo direbbe una
 * persona**. La chiave è il percorso; il valore è ciò che compare su Google.
 */
export const NOMI_PRIMO_LIVELLO: Record<string, string> = {
  "/modelli": "Modelli",
  "/gallery": "Community",
  "/blog": "Blog",
  "/prezzi": "Prezzi",
  "/roadmap": "Roadmap",
  "/onesta": "Onestà",
  "/changelog": "Novità",
  "/beta": "Beta",
  "/immaginia-vs-canva": "Immaginia o Canva?",
  "/demo": "Editor",
  "/video": "Studio Video",
  "/converti-video-audio": "Converti video in audio",
  "/sign-up": "Crea un account",
  "/privacy": "Privacy",
  "/termini": "Termini di servizio",
  // Le cinque pagine-strumento. Stanno a un livello solo, e sopra c'è scritto
  // perché: `/strumenti` non esiste, quindi non si inventa.
  "/rimuovi-sfondo": "Rimuovi lo sfondo",
  "/genera-immagini": "Genera immagini con l'AI",
  "/collage": "Collage",
  "/diagrammi": "Diagrammi di flusso",
  "/sottotitoli": "Sottotitoli automatici",
  // La pagina del collegamento AI, nelle sue due lingue: la briciola la legge
  // chi sta su QUELLA pagina, quindi ognuna porta il nome nella sua lingua.
  "/integrazioni": "Assistenti AI",
  "/integrations": "AI assistants",
};

/**
 * Le pagine che **di proposito** non hanno una briciola, con il motivo scritto.
 * L'elenco è corto e va difeso, non allungato: ogni riga qui è una pagina che
 * Search Console conterà come priva di percorso, e dev'esserci una ragione
 * migliore di «non ci ho pensato».
 */
export const SENZA_BRICIOLE: Record<string, string> = {
  "/demo":
    "è l'editor a schermo intero: la pagina non ha intestazione visibile per scelta (il commento in `demo/page.tsx` lo dice dal 25/7), e una briciola ruberebbe spazio all'area di lavoro",
  "/sign-up":
    "è un modulo di iscrizione: chi ci arriva deve compilarlo, non navigare altrove — un percorso in cima è un invito ad andarsene",
};

/** Toglie la barra finale, tranne che alla radice. */
const pulisci = (percorso: string): string =>
  percorso.length > 1 && percorso.endsWith("/") ? percorso.slice(0, -1) : percorso;

export const eRadice = (percorso: string): boolean =>
  RADICI.includes(pulisci(percorso));

export interface NomiVeri {
  /** Il nome dell'ultimo anello: il titolo di un articolo, di un modello. */
  foglia?: string;
  /** Il nome dell'anello di mezzo: la categoria di un modello. */
  intermedio?: string;
}

/**
 * La scala di una pagina, **Home compresa**, con l'ultimo anello che non è un
 * collegamento perché è dove si è già.
 *
 * I nomi veri li passa il chiamante: dallo slug `social` non si ricava
 * «Social e post», e una briciola con dentro uno slug è una briciola scritta
 * per una macchina — mentre la legge una persona.
 */
export const briciolePer = (percorso: string, nomi: NomiVeri = {}): Briciola[] => {
  const p = pulisci(percorso);
  if (eRadice(p)) return [];

  const scala: Briciola[] = [{ nome: "Home", percorso: "/" }];
  const pezzi = p.split("/").filter(Boolean);

  // I due rami che hanno una gerarchia VERA: sotto `/modelli` c'è l'indice
  // delle categorie e sotto ogni categoria ci sono i modelli; sotto `/blog`
  // c'è l'indice degli articoli. Sono navigabili davvero, non per modo di dire.
  if (pezzi[0] === "modelli" || pezzi[0] === "blog") {
    scala.push({
      nome: NOMI_PRIMO_LIVELLO[`/${pezzi[0]}`] ?? pezzi[0],
      percorso: `/${pezzi[0]}`,
    });
    // La categoria intermedia di un modello: `/modelli/social/post-estate`.
    if (pezzi.length === 3 && pezzi[0] === "modelli") {
      scala.push({
        nome: nomi.intermedio ?? pezzi[1],
        percorso: `/${pezzi[0]}/${pezzi[1]}`,
      });
    }
    if (pezzi.length > 1) scala.push({ nome: nomi.foglia ?? pezzi.at(-1)!, percorso: p });
    return scala;
  }

  const nome = NOMI_PRIMO_LIVELLO[`/${pezzi[0]}`];
  // Una pagina senza nome NON prende una briciola inventata dall'URL: torna la
  // sola Home, che il chiamante interpreta come «niente da mostrare». Il
  // controllo automatico intanto è già diventato rosso.
  if (!nome) return [];
  scala.push({ nome, percorso: `/${pezzi[0]}` });
  return scala;
};

/**
 * Il `BreadcrumbList` di schema.org. Si costruisce **dalla stessa scala** che
 * disegna la briciola visibile: due sorgenti sarebbero due cose che divergono,
 * e la struttura che non corrisponde a ciò che si vede in pagina è proprio il
 * motivo per cui Google marca una briciola come non valida.
 */
export const bricioleJsonLd = (
  scala: Briciola[],
  sito: string,
): Record<string, unknown> | null => {
  if (scala.length < 2) return null;
  return {
    "@type": "BreadcrumbList",
    itemListElement: scala.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: b.nome,
      item: `${sito}${b.percorso === "/" ? "" : b.percorso}`,
    })),
  };
};
