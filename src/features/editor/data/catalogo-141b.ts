// ─────────────────────────────────────────────────────────────────────────────
// VOCE 141-B (lettera 413) — IL CATALOGO SI ALLARGA PER COMBINAZIONE.
//
// Quaranta contenuti d'esempio (un'attività, una voce, un invito: testi veri,
// NON il segnaposto ripetuto) × i quattro formati del generatore = cento
// sessanta template nuovi, ognuno generato da `generaLayout` (voce 141) e
// passato dal SUO cancello di resa prima di entrare nel catalogo. La palette
// ruota sulle CINQUE VERIFICATE (contrasto ≥ 4,5 già provato), il pattern
// ruota sui quattro layout: nessun doppione, perché il contenuto è unico per
// ricetta e il formato cambia le misure.
//
// ⚠️ Nessuna immagine: solo rect e textbox. Nessun font nuovo: i testi
// ereditano il font del foglio. Le miniature sono SVG generato dalla stessa
// geometria — niente asset da licenziare.
// ─────────────────────────────────────────────────────────────────────────────
import {
  FORMATI,
  generaLayout,
  PALETTE_VERIFICATE,
  type PatternLayout,
} from "../utils/generatore-layout";

export interface ModelloCatalogo {
  id: string;
  name: string;
  json: string;
  width: number;
  height: number;
  isPro: false;
  thumbnailUrl: string;
  cancello: { passa: boolean; violazioni: readonly string[] };
}

interface Contenuto {
  slug: string;
  nome: string;
  titolo: string;
  sottotitolo: string;
  contenuto: string;
}

const CONTENUTI: readonly Contenuto[] = [
  { slug: "trattoria", nome: "Trattoria da Marco", titolo: "La cucina di una volta", sottotitolo: "Ogni giorno due primi, uno sconto e nessuna fretta.", contenuto: "Prenota il tavolo" },
  { slug: "palestra-quotes", nome: "Palestra Ferrata", titolo: "Il risultato si misura", sottotitolo: "Attestati ogni dodici settimane, coach sempre presenti.", contenuto: "Prima lezione gratis" },
  { slug: "dentista", nome: "Studio Dentistico Sorriso", titolo: "Denti sani senza paura", sottotitolo: "Visita e panoramica in un giorno solo.", contenuto: "Chiama oggi" },
  { slug: "libreria", nome: "Libreria All'Angolo", titolo: "Libri che non trovi online", sottotitolo: "Consigli letti davvero, caffè sempre offerto.", contenuto: "Passa a trovarci" },
  { slug: "barbiere", nome: "Barbiere Uno", titolo: "Il taglio che ti somiglia", sottotitolo: "Appuntamento al minuto, barba compresa.", contenuto: "Prenota la poltrona" },
  { slug: "fattoria", nome: "Fattoria del Colle", titolo: "Dalla campagna alla tavola", sottotitolo: "Cassetta di stagione, zero chilometro, consegna sabato.", contenuto: "Abbonati alla cassetta" },
  { slug: "corso-cucina", nome: "Corso di Cucina Base", titolo: "Sei sere in cucina", sottotitolo: "Impari i tagli, le salse e i tempi. Ricette incluse.", contenuto: "Iscriviti al corso" },
  { slug: "associazione", nome: "Associazione Il Quadrante", titolo: "Il tempo libero si decide insieme", sottotitolo: "Escursioni, letture e laboratori per i soci.", contenuto: "Diventa socio" },
  { slug: "fotografo", nome: "Fotografo di Famiglia", titolo: "I ricordi non si riverificano", sottotitolo: "Servizi di famiglia e matrimoni,album stampato incluso.", contenuto: "Guarda il portfolio" },
  { slug: "idraulico", nome: "Idraulico Rapido", titolo: "Arrivo in ventiquattro ore", sottotitolo: "Preventivo scritto prima di lavorare, nessuna sorpresa.", contenuto: "Chiedi il preventivo" },
  { slug: "pizzeria", nome: "Pizzeria Il Forno", titolo: "Impasto lievitato ventiquattr'ore", sottotitolo: "Ingredienti scelti a mercato, forno a legna.", contenuto: "Ordina ora" },
  { slug: "conferenza-tech", nome: "Incontro Tech della Città", titolo: "Costruire software che dura", sottotitolo: "Dieci relatori, un pomeriggio, domande aperte.", contenuto: "Registrati" },
  { slug: "fiorista", nome: "Fiorista La Pergola", titolo: "Fiori che durano l'anno", sottotitolo: "Abbonamento fiori per casa e ufficio.", contenuto: "Scegli l'abbonamento" },
  { slug: "hamburgeria", nome: "Hamburgeria del Porto", titolo: "Carne scelta, pane fatto in casa", sottotitolo: "Dodici hamburgers, uno più testardo dell'altro.", contenuto: "Prenota il tavolo" },
  { slug: "baberse-songwriter", nome: "Serata Songwriter", titolo: "Una voce e una chitarra", sottotitolo: "Quattro autori, dodici canzoni,Zero amplificatori.", contenuto: "Biglietto in prevendita" },
  { slug: "ragiona-contabile", nome: "Studio Contabile Primo", titolo: "Le tesse le facciamo noi", sottotitolo: "Dichiarazioni, bilanci e consulenza in un solo studio.", contenuto: "Fissa un appuntamento" },
  { slug: "nursery", nome: "Nido Il Girasole", titolo: "Un nido che somiglia a casa", sottotitolo: "Piccoli gruppi, maestre laureate, cortile al sole.", contenuto: "Richiedi l'ingresso" },
  { slug: "bici-riparazioni", nome: "Officina delle Bici", titolo: "Torna a pedalare in un giorno", sottotitolo: "Revisione completa, ricambi originali, garanzia scritta.", contenuto: "Porta la bici" },
  { slug: "agriturismo", nome: "Agriturismo Le Siepi", titolo: "Vacanze al ritmo delle stagioni", sottotitolo: "Camere in pietra, colazione della fattoria, piscina.", contenuto: "Prenota la settimana" },
  { slug: "grafico", nome: "Designer Indipendente", titolo: "Il marchio che ti somiglia", sottotitolo: "Loghi, brand book e stampa: un solo referente.", contenuto: "Scrivi due righe" },
  { slug: "pensione-cani", nome: "Pensione Cani Felici", titolo: "Vacanze anche per lui", sottotitolo: "Giardino recintato, video in diretta, passeggiate doppie.", contenuto: "Prenota le vacanze" },
  { slug: "yoga", nome: "Spazio Yoga Quieto", titolo: "Un'ora tutte per te", sottotitolo: "Corsi piccoli, mattina e sera, primo ingresso libero.", contenuto: "Inizia questa settimana" },
  { slug: "sartoria", nome: "Sartoria del Filo", titolo: "Vestiti che entrano bene", sottotitolo: "Sartoria su misura e ritagli che durano.", contenuto: "Prova il vestito" },
  { slug: "chiosco-spiaggia", nome: "Chiosco Delle Ombrellone", titolo: "Il posto è già tuo", sottotitolo: "Ombrellone, due lettini e caffè al risveglio.", contenuto: "Riserva la fila" },
  { slug: "ricerche-storiche", nome: "Circolo di Storia Locale", titolo: "La città raccontata dai documenti", sottotitolo: "Incontri mensili con archivisti e autori.", contenuto: "Entra nel circolo" },
  { slug: "panificio", nome: "Panificio Grano Antico", titolo: "Pane di grani antichi", sottotitolo: "Lievito madre, quattro sfornate al giorno.", contenuto: "Ordina la cesta" },
  { slug: "vivaio", nome: "Vivaio Le Rampe", titolo: "Piante che sopravvivono a te", sottotitolo: "Consiglio vero, garanzia sulle radici.", contenuto: "Vieni a scegliere" },
  { slug: "internet-point", nome: "Punto Digitale", titolo: "Fascicolo digitale senza stress", sottotitolo: "SPID, moduli e carte sanitarie: un aiuto vero.", contenuto: "Prenota un orario" },
  { slug: "ceramiche", nome: "Ceramiche La Ruota", titolo: "Fatto al tornio, dipinto a mano", sottotitolo: "Pezzi unici per la tavola e per la casa.", contenuto: "Visita il laboratorio" },
  { slug: "scuola-musica", nome: "Scuola di Musica Aperta", titolo: "Il primo strumento si sceglie qui", sottotitolo: "Lezioni per età e per livello, saggio a fine anno.", contenuto: "Prova una lezione" },
  { slug: "ristorante-pesce", nome: "Ristorante del Molo", titolo: "Il pescato decide il menu", sottotitolo: "Crudo, primi e grigliata del giorno.", contenuto: "Guarda il menu del giorno" },
  { slug: "autolavaggio", nome: "Autolavaggio del Ponte", titolo: "Torna a splendere in quaranta minuti", sottotitolo: "Lavaggio a mano, trattamento cerato incluso.", contenuto: "Passa oggi" },
  { slug: "centro-copie", nome: "Centro Copie Veloce", titolo: "Tesi, menu e manifesti in giornata", sottotitolo: "Rilegatura, plastificazione e consegna in città.", contenuto: "Manda il file" },
  { slug: "camerieri-eventi", nome: "Catering delle Feste", titolo: "La festa si gusta, non si organizza", sottotitolo: "Menu su misura, personale in divisa, rottami zero.", contenuto: "Richiedi il menu" },
  { slug: "pilates", nome: "Studio Pilates Equilibrio", titolo: "Forza che parte dal centro", sottotitolo: "Gruppi di sei, programmi su misura.", contenuto: "Prenota la prova" },
  { slug: "bistro", nome: "Bistrot del Corte", titolo: "Aperitivi che diventano cena", sottotitolo: "Vini al calice e piatti piccoli da condividere.", contenuto: "Segna il tavolo" },
  { slug: "informatica-corsi", nome: "Corsi PC per Tutti", titolo: "Il computer smette di spaventare", sottotitolo: "Lezioni individuali, a casa tua o in sede.", contenuto: "Chiama e inizia" },
  { slug: "lavanderia", nome: "Lavanderia Centro", titolo: "Ritiri pulito e piegato", sottotitolo: "Cicli delicati e indennizzo per danni.", contenuto: "Trova il punto" },
  { slug: "horto-urbano", nome: "Orti Urbani in Città", titolo: "L'orto che curi tu", sottotitolo: "Box riscaldati, irrigazione a goccia, corso base.", contenuto: "Scegli il box" },
  { slug: "parrucchiere", nome: "Parrucchiere Contrasto", titolo: "Un colore che regge il tempo", sottotitolo: "Consulenza visagistica e trattamenti inclusi.", contenuto: "Prenota la consulenza" },
];

const PATTERN: readonly PatternLayout[] = ["hero-testo", "centrato", "split-alto-basso", "tre-righe"];

/** La miniatura: SVG generato dalla STESSA geometria degli oggetti. */
const miniaturaDi = (
  oggetti: readonly { type: string; left: number; top: number; width: number; height: number; fill?: string; text?: string; fontSize?: number }[],
  larghezza: number,
  altezza: number,
): string => {
  const scala = 480 / larghezza;
  const pezzi = oggetti.map((o) => {
    const x = (o.left * scala).toFixed(1);
    const y = (o.top * scala).toFixed(1);
    const w = (o.width * scala).toFixed(1);
    const h = (o.height * scala).toFixed(1);
    if (o.type === "rect") {
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${o.fill ?? "#ddd"}"/>`;
    }
    const corpo = Math.max(7, Math.round((o.fontSize ?? 24) * scala));
    const testo = (o.text ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;");
    return `<text x="${x}" y="${(Number(y) + corpo).toFixed(1)}" font-size="${corpo}" fill="${o.fill ?? "#333"}" font-family="sans-serif">${testo}</text>`;
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="${Math.round(altezza * scala)}" viewBox="0 0 ${larghezza} ${altezza}">${pezzi.join("")}</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const costruisci = (contenuto: Contenuto, indiceContenuto: number): ModelloCatalogo[] =>
  FORMATI.map((formato, indiceFormato) => {
    const pattern = PATTERN[(indiceContenuto + indiceFormato) % PATTERN.length];
    const palette = PALETTE_VERIFICATE[(indiceContenuto * 3 + indiceFormato * 2) % PALETTE_VERIFICATE.length];
    const layout = generaLayout(formato, pattern, palette, contenuto.titolo, contenuto.sottotitolo, contenuto.contenuto);
    if (!layout.cancello.passa) {
      throw new Error(
        `il template «${contenuto.nome}» su ${formato.nome} non passa il cancello: ${layout.cancello.violazioni.join("; ")}`,
      );
    }
    const slugFormato = formato.nome.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    return {
      id: `builtin-cat-${contenuto.slug}-${slugFormato}`,
      name: `${contenuto.nome} — ${formato.nome}`,
      json: JSON.stringify({ version: "5.3.0", objects: layout.oggetti }),
      width: formato.larghezza,
      height: formato.altezza,
      isPro: false as const,
      thumbnailUrl: miniaturaDi(layout.oggetti, formato.larghezza, formato.altezza),
      cancello: layout.cancello,
    };
  });

export const CATALOGO_141B: readonly ModelloCatalogo[] =
  CONTENUTI.flatMap((contenuto, indiceContenuto) => costruisci(contenuto, indiceContenuto));
