// ─────────────────────────────────────────────────────────────────────────────
// UN ARTICOLO SCRITTO DAL PANNELLO, RIPULITO (30/7).
//
// ── LA REGOLA NON NEGOZIABILE DEL PROGETTO ──
// **Niente markup libero salvato nel database.** Dai contenuti si genera l'HTML
// nel codice, sempre. Un articolo che arrivasse dal database con dentro
// dell'HTML sarebbe una pagina pubblica che può rompersi o diventare un rischio
// — ed è la ragione per cui `src/lib/blog.ts` tiene gli articoli come
// **struttura** (paragrafi, titoli, elenchi, citazioni, tabelle) e non come
// testo.
//
// Quando l'articolo lo scrive una persona dal pannello, quella regola smette di
// essere una convenzione e diventa un **filtro**: qui dentro. Tutto ciò che
// arriva viene ricostruito pezzo per pezzo; ciò che non riconosciamo non passa.
//
// ── PERCHÉ NON BASTA `sanitizePageContent` ──
// La tabella è la stessa (`page_content`, chiave `blog:<slug>`) ma la FORMA no:
// un blocco di landing è «titolo + testo + pulsante», un articolo è una
// sequenza di paragrafi, elenchi e tabelle. Riusare quel sanificatore
// appiattirebbe l'articolo in qualcosa che non è.
//
// ── COSA SUCCEDE A CIÒ CHE È SBAGLIATO ──
// **Si scarta, non si corregge.** Un blocco di tipo ignoto sparisce; una tabella
// con righe di lunghezza diversa viene pareggiata; uno slug fuori formato fa
// tornare `null` per l'articolo intero. Salvare metà articolo «aggiustato» è
// peggio che rifiutarlo: chi lo ha scritto crede di aver pubblicato una cosa e
// ne ha pubblicata un'altra.
// ─────────────────────────────────────────────────────────────────────────────
import type { Articolo, BlocoArticolo } from "@/lib/blog";

/** Limiti: non sono opinioni, sono la difesa contro un incolla da un megabyte. */
export const LIMITI = {
  slug: 80,
  titolo: 200,
  descrizione: 300,
  domanda: 300,
  lang: 12,
  /** Indirizzo della copertina. Generoso: gli URL dei caricamenti sono lunghi. */
  copertinaSrc: 500,
  /** Testo alternativo della copertina: una frase, non un paragrafo. */
  copertinaAlt: 250,
  /** La didascalia di un'immagine (voce 265): una frase, non un paragrafo. */
  didascalia: 250,
  /** Un tag è una parola o due, non una frase. */
  tag: 40,
  /** Quanti tag per immagine o per articolo. Un blog non ha bisogno di nuvole. */
  tags: 10,
  testo: 4_000,
  voci: 30,
  righe: 60,
  colonne: 8,
  blocchi: 120,
} as const;

const stringa = (v: unknown, max: number): string =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

/** Minuscolo, lettere numeri e trattini. Lo stesso formato degli slug esistenti. */
// ─────────────────────────────────────────────────────────────────────────────
// LA COPERTINA (4/8, voce 24)
//
// ── ⚠️ GLI HOST SONO UN ELENCO CHIUSO, E NON È PIGNOLERIA ──
// Questo indirizzo finisce in un `<img>` di una **pagina pubblica**, e ci
// arriva dal pannello, cioè dal database. Un indirizzo esterno libero è:
// · un contenuto che **cambia sotto di noi** — chi lo ospita può sostituire la
//   foto con qualunque cosa, il giorno dopo, sulla nostra pagina;
// · nel caso peggiore un **pixel che traccia i lettori** dal nostro dominio,
//   cioè esattamente quello che `/privacy` dichiara di non fare.
// Quindi: o è un percorso interno, o è uno degli host dei nostri caricamenti —
// gli stessi che `next.config.mjs` già autorizza per `next/image`. Fuori da lì
// la copertina **non esiste**, e l'articolo esce senza: meglio senza immagine
// che con un'immagine di cui non rispondiamo.
const HOST_COPERTINA = ["utfs.io", "ufs.sh"] as const;

const srcCopertinaValido = (grezzo: string): string | null => {
  const s = grezzo.trim();
  if (!s) return null;
  // Percorso interno: `/qualcosa`. ⚠️ `//host` NO — in un browser è un
  // indirizzo assoluto verso un altro dominio, scritto in modo da sembrare
  // interno. È la forma con cui questo controllo si aggira, se lo si scrive
  // guardando solo la prima barra.
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  let url: URL;
  try {
    url = new URL(s);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  const permesso = HOST_COPERTINA.some((h) => host === h || host.endsWith(`.${h}`));
  return permesso ? url.toString() : null;
};

/**
 * La copertina sanificata, oppure `null`.
 *
 * ⚠️ Senza `alt` non c'è copertina: il tipo lo pretende, e qui si pretende
 * anche dai dati che arrivano dal database — dove il tipo non è mai passato.
 *
 * Voce 265: la copertina può portare didascalia e tags — ma una copertina
 * che oggi non li ha resta com'era: sono campi **aggiuntivi**, e il valore
 * mancante non è un difetto.
 */
export const copertinaValida = (
  v: unknown,
): { src: string; alt: string; didascalia?: string; tags?: string[] } | null => {
  if (!v || typeof v !== "object") return null;
  const c = v as Record<string, unknown>;
  const src = srcCopertinaValido(stringa(c.src, LIMITI.copertinaSrc));
  if (!src) return null;
  const alt = stringa(c.alt, LIMITI.copertinaAlt);
  if (!alt) return null;
  const didascalia = stringa(c.didascalia, LIMITI.didascalia);
  const tags = tagsValidi(c.tags);
  return {
    src,
    alt,
    ...(didascalia ? { didascalia } : {}),
    ...(tags.length ? { tags } : {}),
  };
};

/** I tag di un'immagine o di un articolo: corti, in numero limite, puliti. */
export const tagsValidi = (v: unknown): string[] =>
  (Array.isArray(v) ? v : [])
    .map((t) => stringa(t, LIMITI.tag))
    .filter(Boolean)
    .slice(0, LIMITI.tags);

export const slugValido = (v: unknown): string | null => {
  const s = stringa(v, LIMITI.slug).toLowerCase();
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) ? s : null;
};

/** `YYYY-MM-DD`, e dev'essere una data vera: `2026-13-45` non lo è. */
export const dataValida = (v: unknown): string | null => {
  const s = stringa(v, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  // `2026-02-31` passa il formato e diventa il 3 marzo: si confronta il
  // risultato con la stringa per accorgersene.
  return d.toISOString().slice(0, 10) === s ? s : null;
};

/** Un blocco alla volta. `null` = tipo ignoto o blocco vuoto: si scarta. */
export const sanificaBlocco = (grezzo: unknown): BlocoArticolo | null => {
  if (!grezzo || typeof grezzo !== "object") return null;
  const b = grezzo as Record<string, unknown>;
  switch (b.tipo) {
    case "paragrafo":
    case "titolo":
    case "sottotitolo": {
      const testo = stringa(b.testo, LIMITI.testo);
      return testo ? ({ tipo: b.tipo, testo } as BlocoArticolo) : null;
    }
    // ── L'IMMAGINE NEL CORPO (voce 265) ──────────────────────────────────────
    // Stesso contratto della copertina: l'indirizzo passa da
    // `srcCopertinaValido` (percorso interno o host dei nostri caricamenti —
    // le stesse due vie, niente terze), l'`alt` è obbligatorio, e senza
    // l'uno o l'altro il blocco NON esiste: meglio un'immagine in meno che
    // un'immagine di cui non rispondiamo in una pagina pubblica.
    case "immagine": {
      const src = srcCopertinaValido(stringa(b.src, LIMITI.copertinaSrc));
      const alt = stringa(b.alt, LIMITI.copertinaAlt);
      if (!src || !alt) return null;
      const didascalia = stringa(b.didascalia, LIMITI.didascalia);
      const tags = tagsValidi(b.tags);
      return {
        tipo: "immagine",
        src,
        alt,
        ...(didascalia ? { didascalia } : {}),
        ...(tags.length ? { tags } : {}),
      };
    }
    case "citazione": {
      const testo = stringa(b.testo, LIMITI.testo);
      if (!testo) return null;
      const fonte = stringa(b.fonte, LIMITI.titolo);
      return fonte ? { tipo: "citazione", testo, fonte } : { tipo: "citazione", testo };
    }
    case "elenco": {
      const voci = Array.isArray(b.voci)
        ? b.voci.map((v) => stringa(v, LIMITI.testo)).filter(Boolean).slice(0, LIMITI.voci)
        : [];
      return voci.length ? { tipo: "elenco", voci } : null;
    }
    case "tabella": {
      const intestazioni = Array.isArray(b.intestazioni)
        ? b.intestazioni.map((v) => stringa(v, LIMITI.titolo)).slice(0, LIMITI.colonne)
        : [];
      if (!intestazioni.length) return null;
      const righe = (Array.isArray(b.righe) ? b.righe : [])
        .slice(0, LIMITI.righe)
        .map((r) =>
          Array.isArray(r)
            ? // Pareggiata sulle intestazioni: una riga con una cella in meno
              // non da' errore, rende una tabella storta — e lo si scopre
              // guardando la pagina pubblicata.
              Array.from({ length: intestazioni.length }, (_, i) =>
                stringa((r as unknown[])[i], LIMITI.testo),
              )
            : null,
        )
        .filter((r): r is string[] => !!r);
      return righe.length ? { tipo: "tabella", intestazioni, righe } : null;
    }
    default:
      return null;
  }
};

/**
 * L'articolo intero. `null` se manca qualcosa senza cui non è un articolo.
 *
 * Le cose senza cui non esiste sono quattro: uno **slug** (è l'indirizzo), un
 * **titolo**, una **descrizione** (finisce nei motori di ricerca) e almeno un
 * blocco. Le altre hanno un valore predefinito ragionevole.
 */
export const sanificaArticolo = (grezzo: unknown): Articolo | null => {
  if (!grezzo || typeof grezzo !== "object") return null;
  const a = grezzo as Record<string, unknown>;

  const slug = slugValido(a.slug);
  if (!slug) return null;
  const titolo = stringa(a.titolo, LIMITI.titolo);
  if (!titolo) return null;
  const descrizione = stringa(a.descrizione, LIMITI.descrizione);
  if (!descrizione) return null;

  const corpo = (Array.isArray(a.corpo) ? a.corpo : [])
    .slice(0, LIMITI.blocchi)
    .map(sanificaBlocco)
    .filter((b): b is BlocoArticolo => !!b);
  if (!corpo.length) return null;

  // ⚠️ QUESTO `return` RICOSTRUISCE IL LITERAL CAMPO PER CAMPO, e non fa spread.
  // È voluto — così un campo sconosciuto che arriva dal database non entra in
  // una pagina pubblica — ma ha un prezzo che va detto a chi aggiunge un campo
  // all'interfaccia: **se non lo aggiungi anche qui, compila e sparisce**, due
  // volte, in scrittura e in lettura. Il guasto peggiore possibile per una prova
  // a mano: l'articolo del **seme** mostrerebbe la copertina (non passa di qui)
  // e quello scritto dal pannello no. La copertina è il primo campo aggiunto
  // dopo che questa trappola è stata scritta in ROADMAP.md, e ci sono prove
  // unitarie che la seguono in tutte e due le direzioni — scrittura e rilettura.
  const copertina = copertinaValida(a.copertina);

  // I tag dell'articolo (voce 265): come i blocchi, ricostruiti e non
  // fidati — ciò che non è un tag non passa.
  const tags = tagsValidi(a.tags);
  return {
    slug,
    titolo,
    descrizione,
    ...(copertina ? { copertina } : {}),
    corpo,
    ...(tags.length ? { tags } : {}),
    // La lingua non è limitata alle 32 dell'interfaccia: vedi la testa di
    // `blog.ts` — il giorno che si scrive in swahili non si tocca niente.
    lang: stringa(a.lang, LIMITI.lang) || "it",
    data: dataValida(a.data) ?? new Date().toISOString().slice(0, 10),
    domanda: stringa(a.domanda, LIMITI.domanda) || titolo,
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// TOGLIERE UN ARTICOLO, SENZA CANCELLARE UNA RIGA (30/7)
//
// `page_content` è **versionata**: ogni salvataggio INSERISCE, non sovrascrive,
// e la lettura prende la riga più recente per chiave. È la stessa proprietà che
// ci ha regalato la cronologia degli articoli senza scrivere una riga di codice.
//
// Una `DELETE` la butterebbe via. Quindi «archivia» non cancella niente:
// inserisce una riga che dice «da qui in poi questo indirizzo non c'è più». La
// versione precedente resta nella tabella, e ripubblicare lo stesso slug lo
// riporta in vita — perché la riga nuova è di nuovo la più recente.
//
// È anche l'unica forma sicura: cancellare per davvero un articolo pubblicato
// vuol dire perdere il testo e basta, mentre quasi sempre quello che serve è
// «toglilo dal sito adesso», non «distruggilo».
// ─────────────────────────────────────────────────────────────────────────────
export const MARCATORE_ARCHIVIATO = { archiviato: true } as const;

/** `true` se questa riga è una lapide, non un articolo. */
export const eArchiviato = (contenuto: unknown): boolean =>
  !!contenuto &&
  typeof contenuto === "object" &&
  (contenuto as Record<string, unknown>).archiviato === true;

/** La chiave con cui l'articolo vive in `page_content`. Nessuna tabella nuova. */
export const chiaveArticolo = (slug: string): string => `blog:${slug}`;

/** Lo slug dentro una chiave, o `null` se non è la chiave di un articolo. */
export const slugDaChiave = (chiave: unknown): string | null => {
  const s = typeof chiave === "string" ? chiave : "";
  return s.startsWith("blog:") ? slugValido(s.slice(5)) : null;
};
