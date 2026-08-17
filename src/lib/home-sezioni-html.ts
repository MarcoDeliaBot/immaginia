// ─────────────────────────────────────────────────────────────────────────────
// DAL MODELLO ALLA HOMEPAGE (voce 44).
//
// Entra l'HTML della home **già tradotto**, esce l'HTML con le riscritture del
// pannello applicate, le sezioni nell'ordine scelto e quelle nascoste tolte.
// Modulo puro: entra una stringa, esce una stringa.
//
// ── DUE GARANZIE, e sono la ragione per cui questo file esiste ───────────────
//
// **(1) Senza riscritture, la pagina esce IDENTICA byte per byte.** Non «quasi
// uguale»: identica. Il taglio in sezioni conserva anche gli spazi e i commenti
// fra una sezione e l'altra, e ricomporre nell'ordine di partenza è la stessa
// stringa. `tests/home-sezioni-html.test.ts` lo verifica su tutte e 37 le
// lingue. È ciò che rende questa voce **invisibile** finché Marco non tocca
// niente: nessun rischio di aver spostato una virgola sulla pagina più vista
// del sito.
//
// **(2) Dal database non arriva mai markup.** Arrivano righe di testo,
// etichette, destinazioni interne e nomi di file del catalogo; i tag li
// scriviamo qui. Tutto ciò che entra passa da `escapeHtml`, che è la seconda
// porta dopo `ripulisciSezioniHome`: se un giorno la prima si aprisse per un
// difetto, qui il markup resterebbe lettere sullo schermo invece che codice.
//
// ── PERCHÉ SI LAVORA SULL'HTML E NON SI RIGENERA LA PAGINA ───────────────────
//
// La home è HTML curato a mano (`_landing.html`), con mockup, gradienti e
// disegni in linea che non hanno nessun motivo di diventare un modello di dati.
// Rigenerarla vorrebbe dire riscriverla, e riscriverla vorrebbe dire cambiarla.
// Qui invece si tocca **solo** il contenuto degli elementi che portano un
// `data-od-slot`: un elenco chiuso, dichiarato in `home-sezioni.ts` e verificato
// lingua per lingua.
// ─────────────────────────────────────────────────────────────────────────────

import {
  CAMPO_PER_CHIAVE,
  SEZIONE_PER_ID,
  sezioniHomeVuote,
  sezioniVisibili,
  type RigaTitolo,
  type SezioniHome,
} from "@/lib/home-sezioni";

/** Come in `page-content-html.ts`: qualunque cosa arrivi diventa testo. */
export const escapeHtml = (valore: string): string =>
  valore
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// ── TROVARE UN ELEMENTO DAL SUO `data-od-slot` ───────────────────────────────

interface Elemento {
  nome: string;
  /** Indice della `<` che apre il tag. */
  inizio: number;
  /** Indice del primo carattere del contenuto. */
  contenutoInizio: number;
  /** Indice della `<` che apre il tag di chiusura. */
  contenutoFine: number;
  /** Indice del primo carattere dopo la `>` di chiusura. */
  fine: number;
}

/**
 * La fine del tag di apertura, saltando le `>` che stanno **dentro** un
 * attributo. Non è un caso di scuola: la home ha attributi `style` pieni di
 * `>` dentro i gradienti e i `clip-path`.
 */
const fineTagApertura = (html: string, inizio: number): number => {
  let virgolette: '"' | "'" | null = null;
  for (let i = inizio; i < html.length; i += 1) {
    const carattere = html[i];
    if (virgolette) {
      if (carattere === virgolette) virgolette = null;
      continue;
    }
    if (carattere === '"' || carattere === "'") {
      virgolette = carattere;
      continue;
    }
    if (carattere === ">") return i + 1;
  }
  return -1;
};

/**
 * Il tag di chiusura che corrisponde davvero all'apertura, contando gli
 * annidamenti dello **stesso** nome. Un `<div>` dentro un `<div>` è la norma
 * in questa pagina: fermarsi al primo `</div>` chiuderebbe l'elemento
 * sbagliato e taglierebbe la pagina a metà.
 */
const chiusuraCorrispondente = (
  html: string,
  nome: string,
  da: number,
): number => {
  const apre = new RegExp(`<${nome}(?=[\\s/>])`, "gi");
  const chiude = new RegExp(`</${nome}\\s*>`, "gi");
  let profondita = 0;
  let posizione = da;
  for (;;) {
    apre.lastIndex = posizione;
    chiude.lastIndex = posizione;
    const prossimaApertura = apre.exec(html);
    const prossimaChiusura = chiude.exec(html);
    if (!prossimaChiusura) return -1;
    if (prossimaApertura && prossimaApertura.index < prossimaChiusura.index) {
      profondita += 1;
      posizione = prossimaApertura.index + 1;
      continue;
    }
    if (profondita === 0) return prossimaChiusura.index;
    profondita -= 1;
    posizione = prossimaChiusura.index + 1;
  }
};

/** L'elemento che porta quel `data-od-slot`, oppure `null` se non c'è. */
export const trovaSlot = (html: string, chiave: string): Elemento | null => {
  const marcatore = `data-od-slot="${chiave}"`;
  const posizione = html.indexOf(marcatore);
  if (posizione < 0) return null;
  const inizio = html.lastIndexOf("<", posizione);
  if (inizio < 0) return null;
  const nome = /^<([a-zA-Z][a-zA-Z0-9]*)/.exec(html.slice(inizio, posizione))?.[1];
  if (!nome) return null;
  const contenutoInizio = fineTagApertura(html, inizio);
  if (contenutoInizio < 0) return null;
  const contenutoFine = chiusuraCorrispondente(html, nome, contenutoInizio);
  if (contenutoFine < 0) return null;
  const fine = html.indexOf(">", contenutoFine) + 1;
  if (fine <= 0) return null;
  return { nome, inizio, contenutoInizio, contenutoFine, fine };
};

/** Sostituisce il **contenuto** di uno slot, lasciando intatto il tag. */
const scriviContenuto = (
  html: string,
  chiave: string,
  contenuto: string,
): string => {
  const elemento = trovaSlot(html, chiave);
  if (!elemento) return html;
  return (
    html.slice(0, elemento.contenutoInizio) +
    contenuto +
    html.slice(elemento.contenutoFine)
  );
};

/** Riscrive l'attributo `href` del tag di apertura di uno slot. */
const scriviHref = (html: string, chiave: string, href: string): string => {
  const elemento = trovaSlot(html, chiave);
  if (!elemento) return html;
  const apertura = html.slice(elemento.inizio, elemento.contenutoInizio);
  if (!/\shref="/.test(apertura)) return html;
  const nuova = apertura.replace(/\shref="[^"]*"/, ` href="${escapeHtml(href)}"`);
  return html.slice(0, elemento.inizio) + nuova + html.slice(elemento.contenutoInizio);
};

// ── LEGGERE I VALORI CORRENTI ────────────────────────────────────────────────
//
// Serve al pannello: i campi si aprono **con dentro il testo che c'è adesso in
// quella lingua**, non vuoti. Un campo vuoto in un modulo vuol dire «non ho
// scritto niente»; un campo che mostra il testo attuale vuol dire «questo è
// ciò che stai cambiando». E siccome il testo attuale si legge dalla **stessa**
// pagina che poi verrà riscritta, non può divergere da lei.

/** Da `A<br>B<br><span class="em">C</span>` alle righe con la loro evidenza. */
export const leggiRighe = (html: string): RigaTitolo[] =>
  html
    .split(/<br\s*\/?>/i)
    .map((pezzo) => {
      const evidenziato = /<span class="em">([\s\S]*?)<\/span>/i.exec(pezzo);
      const testo = (evidenziato ? evidenziato[1] : pezzo)
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, " ")
        .trim();
      return { testo, evidenzia: Boolean(evidenziato) };
    })
    .filter((riga) => riga.testo.length > 0);

/** Solo testo: via i tag (le icone sono `<svg>`, e non sono parole). */
const soloTesto = (html: string): string =>
  html
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export interface ValoreCorrente {
  /** Il testo così com'è adesso, in questa lingua. */
  testo?: string;
  /** Le righe, solo per il titolo di apertura. */
  righe?: RigaTitolo[];
  /** La destinazione attuale, solo per i pulsanti. */
  href?: string;
  /** L'immagine attuale, solo per i campi immagine. */
  immagine?: string;
}

/**
 * Che cosa c'è adesso in ogni campo, e **quali campi esistono davvero** in
 * questa lingua.
 *
 * ⚠️ Non tutte le sezioni esistono in tutte le lingue, ed è una cosa che si
 * scopre solo guardando: «Come funziona» c'è **solo in italiano** (misurato il
 * 13/8 — la riscrittura editoriale di `landing-editorial.ts` sostituisce in un
 * colpo solo tutto ciò che sta fra i vantaggi e i modelli, e se la porta via).
 * Il pannello deve saperlo, o si finisce a riscrivere un testo che non
 * comparirà mai da nessuna parte — che è esattamente il difetto per cui questa
 * voce è in coda.
 */
export const leggiValoriCorrenti = (
  html: string,
): Record<string, ValoreCorrente> => {
  const valori: Record<string, ValoreCorrente> = {};
  for (const [chiave, { campo }] of CAMPO_PER_CHIAVE) {
    if (campo.variabileCss) continue; // non sta nel markup: è una variabile CSS
    const elemento = trovaSlot(html, chiave);
    if (!elemento) continue;
    const contenuto = html.slice(elemento.contenutoInizio, elemento.contenutoFine);
    if (campo.tipo === "righe") {
      valori[chiave] = { righe: leggiRighe(contenuto) };
      continue;
    }
    if (campo.tipo === "immagine") {
      const immagine = /<img[^>]+src="([^"]*)"/i.exec(contenuto)?.[1];
      valori[chiave] = immagine ? { immagine } : {};
      continue;
    }
    const href = () =>
      /\shref="([^"]*)"/.exec(
        html.slice(elemento.inizio, elemento.contenutoInizio),
      )?.[1];
    if (campo.tipo === "destinazione") {
      // Il collegamento avvolge una scheda intera: il suo «testo» sarebbe
      // tutta la scheda, e nel pannello non vorrebbe dire niente.
      valori[chiave] = { href: href() };
      continue;
    }
    const valore: ValoreCorrente = { testo: soloTesto(contenuto) };
    if (campo.tipo === "azione") valore.href = href();
    valori[chiave] = valore;
  }
  return valori;
};

// ── IL TAGLIO IN SEZIONI ─────────────────────────────────────────────────────

interface Pezzo {
  id: string;
  /** Ciò che precede la sezione: spazi e commenti. Viaggia con lei. */
  prima: string;
  html: string;
}

interface MainDiviso {
  apertura: string;
  pezzi: Pezzo[];
  coda: string;
  chiusura: string;
}

const RE_SEZIONE = /<section\b[^>]*\bdata-od-id="([^"]+)"[^>]*>/gi;

/**
 * Taglia il `<main>` nelle sezioni conosciute.
 *
 * Ciò che sta **fra** due sezioni — righe vuote e commenti — non si butta e non
 * si normalizza: si attacca alla sezione che segue e viaggia con lei. È il
 * motivo per cui ricomporre nell'ordine di partenza restituisce la stessa
 * identica stringa, ed è anche il motivo per cui il commento che spiega perché
 * la sezione «beta» non va cancellata resta attaccato alla sezione «beta»
 * ovunque la si sposti.
 *
 * Una sezione che **non** è nel registro (oggi non ce ne sono) non diventa un
 * pezzo: resta dentro lo spazio che precede la successiva, quindi non si può
 * né nascondere né spostare, ma non si perde.
 */
export const dividiMain = (html: string): MainDiviso | null => {
  const aperturaMain = /<main\b[^>]*>/i.exec(html);
  if (!aperturaMain) return null;
  const inizioInterno = aperturaMain.index + aperturaMain[0].length;
  const inizioChiusura = html.lastIndexOf("</main>");
  if (inizioChiusura < inizioInterno) return null;

  const interno = html.slice(inizioInterno, inizioChiusura);
  const pezzi: Pezzo[] = [];
  let cursore = 0;

  RE_SEZIONE.lastIndex = 0;
  for (;;) {
    const trovata = RE_SEZIONE.exec(interno);
    if (!trovata) break;
    const id = trovata[1];
    if (!SEZIONE_PER_ID.has(id)) continue;
    const fineSezione = chiusuraCorrispondente(
      interno,
      "section",
      trovata.index + trovata[0].length,
    );
    if (fineSezione < 0) continue;
    const fine = interno.indexOf(">", fineSezione) + 1;
    if (fine <= 0) continue;
    pezzi.push({
      id,
      prima: interno.slice(cursore, trovata.index),
      html: interno.slice(trovata.index, fine),
    });
    cursore = fine;
    RE_SEZIONE.lastIndex = fine;
  }

  return {
    apertura: html.slice(0, inizioInterno),
    pezzi,
    coda: interno.slice(cursore),
    chiusura: html.slice(inizioChiusura),
  };
};

// ── APPLICARE IL MODELLO ─────────────────────────────────────────────────────

const applicaCampi = (
  htmlSezione: string,
  idSezione: string,
  modello: SezioniHome,
  lingua: string,
): string => {
  const sezione = SEZIONE_PER_ID.get(idSezione);
  if (!sezione) return htmlSezione;
  const perLingua = modello.testi[lingua] ?? {};
  let risultato = htmlSezione;

  for (const campo of sezione.campi) {
    const { chiave, tipo } = campo;

    if (tipo === "immagine") {
      if (campo.variabileCss) continue; // la applica la pagina, non il markup
      const file = modello.immagini[chiave];
      if (!file) continue;
      risultato = scriviContenuto(
        risultato,
        chiave,
        `<img src="${escapeHtml(file)}" alt="" loading="lazy" decoding="async"` +
          ` style="display:block;width:100%;height:100%;object-fit:cover;">`,
      );
      continue;
    }

    const valore = perLingua[chiave];

    if (tipo === "righe") {
      if (!Array.isArray(valore) || !valore.length) continue;
      risultato = scriviContenuto(
        risultato,
        chiave,
        valore
          .map((riga) =>
            riga.evidenzia
              ? `<span class="em">${escapeHtml(riga.testo)}</span>`
              : escapeHtml(riga.testo),
          )
          .join("<br>"),
      );
      continue;
    }

    if (tipo === "destinazione") {
      const href = modello.azioni[chiave];
      if (href) risultato = scriviHref(risultato, chiave, href);
      continue;
    }

    if (tipo === "azione") {
      // Etichetta e destinazione sono due campi distinti: si può cambiare solo
      // dove porta il pulsante senza toccarne il testo, e viceversa.
      if (typeof valore === "string" && valore) {
        risultato = scriviTesto(risultato, chiave, valore);
      }
      const href = modello.azioni[chiave];
      if (href) risultato = scriviHref(risultato, chiave, href);
      continue;
    }

    if (typeof valore === "string" && valore) {
      risultato = scriviTesto(risultato, chiave, valore);
    }
  }
  return risultato;
};

/**
 * Riscrive il testo di uno slot **conservando le icone che ha dentro**.
 *
 * Non è un caso raro: il pulsante secondario dell'apertura contiene il
 * triangolo del «riproduci», il titolo della prima scheda gratuita e la
 * pillola di chiusura contengono la scintilla. Sostituire tutto il contenuto
 * con del testo le cancellerebbe tutte e tre, e il difetto si vedrebbe solo
 * dopo che qualcuno ha già pubblicato.
 *
 * Si riscrive quindi **il tratto di testo più lungo** fra i tag — su un
 * titolo o un pulsante è la frase — lasciando al loro posto gli elementi di
 * servizio. Dove il contenuto è solo testo (la maggior parte dei casi) il
 * tratto più lungo è tutto il contenuto, e il comportamento è quello ovvio.
 */
const scriviTesto = (
  html: string,
  chiave: string,
  etichetta: string,
): string => {
  const elemento = trovaSlot(html, chiave);
  if (!elemento) return html;
  const contenuto = html.slice(elemento.contenutoInizio, elemento.contenutoFine);

  // ⚠️ Prendere il **primo** tratto di testo sarebbe sbagliato: nel pulsante
  // secondario il primo è la stringa vuota che precede l'icona.
  let migliore: { inizio: number; fine: number; lunghezza: number } | null = null;
  const testoFuoriDaiTag = /(^|>)([^<]*)/g;
  for (;;) {
    const trovato = testoFuoriDaiTag.exec(contenuto);
    if (!trovato) break;
    if (trovato[0].length === 0) {
      // una corrispondenza vuota non fa avanzare `lastIndex`: si spinge a mano,
      // altrimenti il ciclo non finisce mai
      testoFuoriDaiTag.lastIndex += 1;
      continue;
    }
    const testo = trovato[2];
    const lunghezza = testo.trim().length;
    if (!lunghezza) continue;
    if (!migliore || lunghezza > migliore.lunghezza) {
      const inizio = trovato.index + trovato[1].length;
      migliore = { inizio, fine: inizio + testo.length, lunghezza };
    }
  }

  const riscritto = migliore
    ? contenuto.slice(0, migliore.inizio) +
      escapeHtml(etichetta) +
      contenuto.slice(migliore.fine)
    : escapeHtml(etichetta);

  return (
    html.slice(0, elemento.contenutoInizio) +
    riscritto +
    html.slice(elemento.contenutoFine)
  );
};

/**
 * L'HTML della home con il modello applicato.
 *
 * Senza modello — o con un modello vuoto — restituisce **la stessa stringa**.
 * Non è un'ottimizzazione: è la garanzia che una migrazione non tocchi la
 * pagina più vista del sito finché non lo chiede qualcuno.
 */
export const applicaSezioniHome = (
  html: string,
  modello: SezioniHome | null | undefined,
  lingua: string,
): string => {
  if (sezioniHomeVuote(modello)) return html;
  const diviso = dividiMain(html);
  if (!diviso || !diviso.pezzi.length) return html;

  const perId = new Map(
    diviso.pezzi.map((pezzo) => [
      pezzo.id,
      { ...pezzo, html: applicaCampi(pezzo.html, pezzo.id, modello!, lingua) },
    ]),
  );

  // ⚠️ Due sezioni con lo stesso `data-od-id` sarebbero una sola chiave nella
  // mappa, e ricomponendo ne sparirebbe una **dalla pagina pubblica**. Oggi non
  // succede — ma «oggi non succede» è esattamente ciò che smette di essere vero
  // il giorno in cui qualcuno duplica una sezione per errore, e il difetto
  // sarebbe un pezzo di home che si volatilizza senza un messaggio. Meglio non
  // applicare niente.
  if (perId.size !== diviso.pezzi.length) return html;

  // Le sezioni volute, **limitate a quelle che questa lingua ha davvero**.
  const presenti = new Set(perId.keys());
  const ordinate = sezioniVisibili(modello).filter((id) => presenti.has(id));

  // ⚠️ Se il risultato fosse vuoto — o perdesse per strada una sezione che il
  // documento ha ma il registro no — si esce senza toccare niente. Una home a
  // metà è un guasto pubblico, non una scelta editoriale.
  if (!ordinate.length) return html;

  // Una sezione nascosta esce **per intero**, commenti compresi: quei commenti
  // spiegano il sorgente a chi lo legge, non servono al browser di nessuno.
  const corpo = ordinate
    .map((id) => {
      const pezzo = perId.get(id)!;
      return pezzo.prima + pezzo.html;
    })
    .join("");

  return diviso.apertura + corpo + diviso.coda + diviso.chiusura;
};
