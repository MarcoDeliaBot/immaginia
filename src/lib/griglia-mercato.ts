import { FONT_PAIRINGS, type FontPairing } from "@/features/editor/utils/font-pairings";

// ─────────────────────────────────────────────────────────────────────────────
// LA GRIGLIA DELLE CATEGORIE DI MERCATO (voce 261, 31/8) — il generatore puro.
//
//   categoria × layout × coppia tipografica × palette × archetipo × slot → template JSON
//
// ── LE TRE LEGGI DEL MODULO ──
// · **Puro**: niente date, niente disco, niente caso. Due generazioni danno
//   lo stesso catalogo byte-per-byte, e la prova lo dimostra.
// · **La curatela è una TABELLA**: `COMBINAZIONI` sotto è scritta a mano, una
//   riga per template. La griglia non estrae a caso — ogni template è una
//   combinazione scelta, e chi cura sa dove guardare per cambiare una cosa
//   senza toccare le altre.
// · **Si cita, non si duplica**: le coppie tipografiche sono quelle del
//   catalogo vero (`FONT_PAIRINGS`, le stesse che l'Admin governa — voce 264)
//   citate per ID. Se un id sparisce dal catalogo, la combinazione NON si
//   rompe: ricade su `COPPIA_RIPIEGO` e la prova lo dimostra.
//
// ── GLI SLOT FOTO E LA VOCE 258 ──
// Le foto vere arrivano dalla voce 258 (oggi in attesa): ogni slot è un
// rettangolo col colore `slot` della palette e un'ETICHETTA che dice il suo
// ruolo («foto piatto», «foto copertina»). Il contratto per la 258 è il
// `name` dell'oggetto: **`slot-foto-<ruolo>`** — chi porta le foto vere cerca
// quel nome, sostituisce il contenuto del rettangolo e il generatore non
// cambia una riga.
// ─────────────────────────────────────────────────────────────────────────────

export interface CategoriaMercato {
  id: string;
  nome: string;
}

export const CATEGORIE_MERCATO: readonly CategoriaMercato[] = [
  { id: "ristorazione", nome: "Ristorazione e pizzeria" },
  { id: "palestra", nome: "Palestra e sport" },
  { id: "immobiliare", nome: "Immobiliare" },
  { id: "bellezza", nome: "Bellezza e benessere" },
  { id: "eventi", nome: "Eventi e matrimoni" },
  { id: "negozi", nome: "Negozi e promozioni" },
  { id: "professioni", nome: "Servizi professionali" },
  { id: "musica", nome: "Musica e concerti" },
  { id: "educazione", nome: "Educazione e corsi" },
  { id: "salute", nome: "Salute" },
  { id: "viaggi", nome: "Viaggi" },
  { id: "volontariato", nome: "Volontariato e no-profit" },
];

/** Le palette della griglia: dati curati del modulo. Il Brand Kit resta la
 * strada con cui l'UTENTE ricolora un template al volo (palette-swap già
 * esistente): qui i colori sono il punto di partenza neutro del catalogo. */
export interface PaletteGriglia {
  id: string;
  fondo: string;
  /** la tinta delle forme decorative e delle colonne */
  decor: string;
  /** il riempimento degli slot foto in attesa della voce 258 */
  slot: string;
}

export const PALETTE_GRIGLIA: readonly PaletteGriglia[] = [
  { id: "terrazzo", fondo: "#F4EDE3", decor: "#E2D3BE", slot: "#D8C5AC" },
  { id: "carbone", fondo: "#EFF2F4", decor: "#D5DDE3", slot: "#C2CDD6" },
  { id: "salvia", fondo: "#EFF4EC", decor: "#D7E3D2", slot: "#C4D4BD" },
  { id: "malva", fondo: "#F2EEF4", decor: "#DFD4E4", slot: "#CFC0D6" },
  { id: "sabbia", fondo: "#F5F1E8", decor: "#E6DCC6", slot: "#D9CBAD" },
  { id: "ghiaccio", fondo: "#EDF3F6", decor: "#D3E1E8", slot: "#BFD2DC" },
  { id: "corallo", fondo: "#FBEFEA", decor: "#F2D5C7", slot: "#E8C2B0" },
  { id: "lino", fondo: "#F4F2ED", decor: "#E2DED2", slot: "#D4CFC0" },
  { id: "menta", fondo: "#EBF4F0", decor: "#CDE4DA", slot: "#B8D6C9" },
  { id: "crema", fondo: "#FAF5EA", decor: "#EFE3C8", slot: "#E4D4B2" },
  { id: "nebbia", fondo: "#F0F1F3", decor: "#DBDDE2", slot: "#C8CBD3" },
  { id: "argilla", fondo: "#F5EFEA", decor: "#E4D5C8", slot: "#D6C2B1" },
];

type LayoutId = "hero-alto" | "fascia-bassa" | "colonna" | "cornice" | "agenda";
type Archetipo = "menu" | "promozione" | "annuncio" | "invito" | "orario";
type FormatoId = "post" | "volantino" | "banner" | "storia";

const FORMATI: Record<FormatoId, { w: number; h: number }> = {
  post: { w: 1080, h: 1080 },
  volantino: { w: 794, h: 1123 },
  banner: { w: 1200, h: 628 },
  storia: { w: 1080, h: 1920 },
};

export interface Combinazione {
  /** `mercato-<categoria>-<n>`: deterministico, unico, citabile. */
  id: string;
  nome: string;
  categoria: string;
  formato: FormatoId;
  layout: LayoutId;
  /** L'id di una coppia di `FONT_PAIRINGS`: si CITA, non si duplica. */
  coppia: string;
  palette: string;
  archetipo: Archetipo;
  /** Il ruolo della foto attesa dalla voce 258; assente = template senza slot. */
  slot?: string;
  testi: {
    titolo: string;
    corpo: string;
    dettagli: string;
  };
}

/** La coppia su cui ricade una combinazione il cui id è sparito dal catalogo.
 * `modern`: sans neutro ad alta leggibilità, il meno sbagliato in assoluto. */
const COPPIA_RIPIEGO_ID = "modern";

const coppiaPerId = (id: string): FontPairing =>
  FONT_PAIRINGS.find((f) => f.id === id) ??
  FONT_PAIRINGS.find((f) => f.id === COPPIA_RIPIEGO_ID) ??
  FONT_PAIRINGS[0];

const palettePerId = (id: string): PaletteGriglia =>
  PALETTE_GRIGLIA.find((p) => p.id === id) ?? PALETTE_GRIGLIA[0];

// ── I LAYOUT ─────────────────────────────────────────────────────────────────
// Ogni layout è una funzione da (formato, palette, coppia, testi, slot) a
// oggetti fabric: percentuali del foglio, mai coordinate magiche separate
// dalla loro ragione.

type OggettoFabric = Record<string, unknown>;

const base = (o: OggettoFabric): OggettoFabric => ({
  version: "5.3.0",
  originX: "left",
  originY: "top",
  angle: 0,
  opacity: 1,
  ...o,
});

const rett = (
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
): OggettoFabric =>
  base({ type: "rect", name, left: x, top: y, width: w, height: h, fill, rx: 0, ry: 0 });

const testo = (
  name: string,
  x: number,
  y: number,
  w: number,
  fontSize: number,
  colore: string,
  contenuto: string,
  coppia: FontPairing,
  quale: "titolo" | "corpo",
): OggettoFabric =>
  base({
    type: "textbox",
    name,
    left: x,
    top: y,
    width: w,
    height: Math.round(fontSize * 1.3),
    fill: quale === "titolo" ? coppia.titleColor : coppia.bodyColor,
    text: contenuto,
    fontFamily: quale === "titolo" ? coppia.titleFont : coppia.bodyFont,
    fontWeight: quale === "titolo" ? coppia.titleWeight : coppia.bodyWeight,
    fontSize: Math.round(fontSize),
    textAlign: coppia.align === "center" ? "center" : "left",
    lineHeight: 1.25,
    // ⚠️ fabric 5 (stylesToArray) legge `styles` a ogni load: senza questa
    // mappa vuota il loadFromJSON lancia e il caricamento del progetto muore
    // a metà (trovato in e2e, non nel render: le due strade normalizzano
    // diversamente). Anche i built-in lo portano sempre.
    styles: {},
    textBaseline: "alphabetic",
  });

type Geometria = {
  layout: LayoutId;
  w: number;
  h: number;
  palette: PaletteGriglia;
  coppia: FontPairing;
  testi: Combinazione["testi"];
  slot?: string;
};

const oggettiLayout = (g: Geometria): OggettoFabric[] => {
  const { w, h, palette, coppia, testi } = g;
  const out: OggettoFabric[] = [rett("clip", 0, 0, w, h, palette.fondo)];
  const dimTitolo = Math.round(h * 0.082);
  const dimCorpo = Math.round(h * 0.032);

  if (g.layout === "hero-alto") {
    out.push(rett("decor", 0, 0, w, Math.round(h * 0.05), coppia.accent));
    out.push(testo("titolo", w * 0.1, h * 0.13, w * 0.8, dimTitolo, "", testi.titolo, coppia, "titolo"));
    out.push(testo("corpo", w * 0.1, h * 0.3, w * 0.8, dimCorpo, "", testi.corpo, coppia, "corpo"));
    out.push(testo("dettagli", w * 0.1, h * 0.52, w * 0.8, Math.round(h * 0.026), "", testi.dettagli, coppia, "corpo"));
  } else if (g.layout === "fascia-bassa") {
    out.push(testo("titolo", w * 0.08, h * 0.1, w * 0.84, dimTitolo, "", testi.titolo, coppia, "titolo"));
    out.push(testo("corpo", w * 0.08, h * 0.32, w * 0.84, dimCorpo, "", testi.corpo, coppia, "corpo"));
    out.push(rett("decor", 0, Math.round(h * 0.78), w, Math.round(h * 0.22), palette.decor));
    out.push(
      testo("dettagli", w * 0.08, h * 0.84, w * 0.84, Math.round(h * 0.028), "", testi.dettagli, coppia, "corpo"),
    );
  } else if (g.layout === "colonna") {
    out.push(rett("decor", 0, 0, Math.round(w * 0.34), h, palette.decor));
    out.push(testo("titolo", w * 0.42, h * 0.1, w * 0.5, dimTitolo, "", testi.titolo, coppia, "titolo"));
    out.push(testo("corpo", w * 0.42, h * 0.38, w * 0.5, dimCorpo, "", testi.corpo, coppia, "corpo"));
    out.push(testo("dettagli", w * 0.42, h * 0.66, w * 0.5, Math.round(h * 0.026), "", testi.dettagli, coppia, "corpo"));
  } else if (g.layout === "cornice") {
    out.push(
      base({
        type: "rect",
        name: "decor",
        left: Math.round(w * 0.04),
        top: Math.round(h * 0.04),
        width: Math.round(w * 0.92),
        height: Math.round(h * 0.92),
        fill: "rgba(0,0,0,0)",
        stroke: coppia.accent,
        strokeWidth: 6,
        rx: 0,
        ry: 0,
      }),
    );
    out.push(testo("titolo", w * 0.12, h * 0.18, w * 0.76, dimTitolo, "", testi.titolo, coppia, "titolo"));
    out.push(testo("corpo", w * 0.12, h * 0.42, w * 0.76, dimCorpo, "", testi.corpo, coppia, "corpo"));
    out.push(testo("dettagli", w * 0.12, h * 0.64, w * 0.76, Math.round(h * 0.026), "", testi.dettagli, coppia, "corpo"));
  } else {
    // agenda
    out.push(rett("decor", 0, 0, Math.round(w * 0.05), h, coppia.accent));
    out.push(testo("titolo", w * 0.12, h * 0.08, w * 0.82, dimTitolo, "", testi.titolo, coppia, "titolo"));
    out.push(testo("corpo", w * 0.12, h * 0.3, w * 0.82, dimCorpo, "", testi.corpo, coppia, "corpo"));
    out.push(
      testo("dettagli", w * 0.12, h * 0.62, w * 0.82, Math.round(h * 0.028), "", testi.dettagli, coppia, "corpo"),
    );
  }

  if (g.slot) {
    const sw = Math.round(w * 0.3);
    const sh = Math.round(h * 0.2);
    const sx = Math.round(w * 0.62);
    const sy = Math.round(h * 0.62);
    out.push(rett(`slot-foto-${g.slot}`, sx, sy, sw, sh, palette.slot));
    out.push(
      base({
        type: "textbox",
        name: "slot-etichetta",
        left: sx,
        top: Math.round(sy + sh / 2 - (h * 0.014)),
        width: sw,
        height: Math.round(h * 0.028),
        fill: coppia.bodyColor,
        text: `foto ${g.slot}`,
        fontFamily: coppia.bodyFont,
        fontWeight: 400,
        fontSize: Math.max(14, Math.round(h * 0.018)),
        textAlign: "center",
        lineHeight: 1.2,
        styles: {},
        textBaseline: "alphabetic",
      }),
    );
  }
  return out;
};

export interface TemplateGriglia {
  id: string;
  nome: string;
  categoria: string;
  width: number;
  height: number;
  json: string;
  thumbnailUrl: string;
  isPro: false;
}

/** Il generatore: una combinazione scritta → il template pronto per la semina.
 * Puro per costruzione: nessuna lettura, nessun tempo, nessun caso. */
export const generaTemplate = (c: Combinazione): TemplateGriglia => {
  const formato = FORMATI[c.formato];
  const coppia = coppiaPerId(c.coppia);
  const palette = palettePerId(c.palette);
  const doc = {
    version: "5.3.0",
    objects: oggettiLayout({
      layout: c.layout,
      w: formato.w,
      h: formato.h,
      palette,
      coppia,
      testi: c.testi,
      slot: c.slot,
    }),
    clipPath: rett("clip", 0, 0, formato.w, formato.h, palette.fondo),
  };
  return {
    id: c.id,
    nome: c.nome,
    categoria: c.categoria,
    width: formato.w,
    height: formato.h,
    json: JSON.stringify(doc),
    thumbnailUrl: `/templates/griglia/${c.id}.jpg`,
    isPro: false as const,
  };
};

// ── LA TABELLA DELLA CURATELA ────────────────────────────────────────────────
// Una riga per template: la combinazione è SCELTA, non estratta. Coppia e
// palette viaggiano per categoria con varietà controllata, e nessuna categoria
// è riempita con varianti della stessa combinazione.

export const COMBINAZIONI: readonly Combinazione[] = [
  // ── RISTORAZIONE ──
  { id: "mercato-ristorazione-1", nome: "Menu del giorno — Osteria", categoria: "ristorazione", formato: "volantino", layout: "colonna", coppia: "organic", palette: "terrazzo", archetipo: "menu", slot: "piatto", testi: { titolo: "Menu del giorno", corpo: "Osteria da Nerina\ncucina casalinga dal 1962", dettagli: "Antipasti · Primi · Secondi\ne il dolce della casa" } },
  { id: "mercato-ristorazione-2", nome: "Serata a tema — Trattoria", categoria: "ristorazione", formato: "post", layout: "hero-alto", coppia: "editorial", palette: "argilla", archetipo: "invito", slot: "tavola", testi: { titolo: "Venerdì di stagione", corpo: "Serata a tema con il menu dei funghi\nprenotazione consigliata", dettagli: "ore 20:00 · coperto 30 €\nVia Roma 12" } },
  { id: "mercato-ristorazione-3", nome: "Promo pranzo — Pizzeria", categoria: "ristorazione", formato: "banner", layout: "fascia-bassa", coppia: "bold", palette: "corallo", archetipo: "promozione", testi: { titolo: "Pranzo veloce 9 €", corpo: "Pizza e bibita, dal lunedì al venerdì\nfino alle 15:00", dettagli: "Pizzeria Da Luca · tel. 055 123 4567" } },
  { id: "mercato-ristorazione-4", nome: "Orari e contatti — Ristorante", categoria: "ristorazione", formato: "post", layout: "cornice", coppia: "classic", palette: "lino", archetipo: "orario", slot: "locale", testi: { titolo: "Ristorante Il Ponte", corpo: "cucina di pesce e di terra\nsala interna e terrazza sul fiume", dettagli: "mar–dom 12:00–14:30 · 19:00–22:30\nlunedì chiuso" } },
  { id: "mercato-ristorazione-5", nome: "Menu stagionale — Bistrot", categoria: "ristorazione", formato: "volantino", layout: "agenda", coppia: "elegant", palette: "sabbia", archetipo: "menu", slot: "piatto", testi: { titolo: "Autunno in tavola", corpo: "tre piatti, una stagione:\nil mercato decide ogni settimana", dettagli: "• zuppa di zucca e ceci\n• tagliatella al ragù di anatra\n• pere al vino e ricotta" } },

  // ── PALESTRA ──
  { id: "mercato-palestra-1", nome: "Offerta iscrizione — Palestra", categoria: "palestra", formato: "post", layout: "hero-alto", coppia: "bold", palette: "carbone", archetipo: "promozione", slot: "sala", testi: { titolo: "Iscriviti adesso", corpo: "il primo mese è nostro:\nabbonamento annuale a 29 € al mese", dettagli: "ingeresso illimitato · corsi inclusi\nPalestra Movida" } },
  { id: "mercato-palestra-2", nome: "Orari corsi — Fitness", categoria: "palestra", formato: "volantino", layout: "agenda", coppia: "tech", palette: "ghiaccio", archetipo: "orario", testi: { titolo: "Orario corsi", corpo: "dal lunedì al sabato\nsale A e B", dettagli: "• 07:00 spinning\n• 12:30 functional\n• 18:30 yoga · 20:00 pilates" } },
  { id: "mercato-palestra-3", nome: "Prova gratuita — Crossfit", categoria: "palestra", formato: "banner", layout: "fascia-bassa", coppia: "modern", palette: "carbone", archetipo: "promozione", slot: "wod", testi: { titolo: "Prima sessione gratis", corpo: "cross training per tutti i livelli\natto medico non richiesto per la prova", dettagli: "box CrossLAB · prenotazione su telefono" } },
  { id: "mercato-palestra-4", nome: "Torneo — Sport", categoria: "palestra", formato: "storia", layout: "cornice", coppia: "creative", palette: "menta", archetipo: "invito", testi: { titolo: "Torneo di primavera", corpo: "otto squadre, un weekend\niscrizioni aperte fino al 15 marzo", dettagli: "palazzetto comunale · ingresso libero" } },
  { id: "mercato-palestra-5", nome: "Percorso personale — Coach", categoria: "palestra", formato: "volantino", layout: "colonna", coppia: "minimal", palette: "nebbia", archetipo: "annuncio", slot: "coach", testi: { titolo: "Un percorso tuo", corpo: "allenamento personalizzato\ntre mesi, obiettivi misurati", dettagli: "valutazione iniziale inclusa\ncol coefficiente di recupero a zero" } },

  // ── IMMOBILIARE ──
  { id: "mercato-immobiliare-1", nome: "Annuncio appartamento — Agenzia", categoria: "immobiliare", formato: "post", layout: "hero-alto", coppia: "classic", palette: "ghiaccio", archetipo: "annuncio", slot: "soggiorno", testi: { titolo: "Trilocale con terrazza", corpo: "quarto piano con ascensore · 92 mq\ncantina e posto auto", dettagli: "classe C · € 189.000 trattabili\nAgenzia Case Oggi" } },
  { id: "mercato-immobiliare-2", nome: "Cerca case per noi — Agenzia", categoria: "immobiliare", formato: "volantino", layout: "colonna", coppia: "elegant", palette: "lino", archetipo: "annuncio", slot: "facciata", testi: { titolo: "Cerchi casa?", corpo: "selezioniamo per te tre opzioni\nsu misura del tuo budget", dettagli: "consulenza gratuita in agenzia\norario ufficio 9–18" } },
  { id: "mercato-immobiliare-3", nome: "Open house — Visita", categoria: "immobiliare", formato: "banner", layout: "fascia-bassa", coppia: "modern", palette: "carbone", archetipo: "invito", slot: "cucina", testi: { titolo: "Open house sabato", corpo: "villa a schiera, giardino 400 mq\nvisite libere dalle 10 alle 17", dettagli: "via dei Pioppi 8 · parcheggio interno" } },
  { id: "mercato-immobiliare-4", nome: "Vendita kino — Rustico", categoria: "immobiliare", formato: "post", layout: "cornice", coppia: "organic", palette: "terrazzo", archetipo: "annuncio", slot: "esterno", testi: { titolo: "Rustico da restaurare", corpo: "140 mq su due livelli · 2.000 mq di terreno\nvista collina, 10 minuti dal borgo", dettagli: "€ 145.000 · documenti in ordine" } },
  { id: "mercato-immobiliare-5", nome: "Locazioni ufficio — Spazi", categoria: "immobiliare", formato: "banner", layout: "agenda", coppia: "tech", palette: "nebbia", archetipo: "annuncio", slot: "ufficio", testi: { titolo: "Uffici pronti all'uso", corpo: "postazioni da 1 a 12\ncontratti flessibili da un mese", dettagli: "fibre 1 Gbps · sale riunioni · reception" } },

  // ── BELLEZZA ──
  { id: "mercato-bellezza-1", nome: "Trattamento del mese — Centro estetico", categoria: "bellezza", formato: "post", layout: "hero-alto", coppia: "elegant", palette: "malva", archetipo: "promozione", slot: "cabina", testi: { titolo: "Rituale del mese", corpo: "peeling enzimatico e maschera\n70 minuti solo per te", dettagli: "a 49 € invece di 65\nprenota entro fine mese" } },
  { id: "mercato-bellezza-2", nome: "Listino — Parrucchiere", categoria: "bellezza", formato: "volantino", layout: "agenda", coppia: "luxury", palette: "crema", archetipo: "orario", testi: { titolo: "Listino di sala", corpo: "taglio e piega\ncon consulenza del viso inclusa", dettagli: "• taglio donna da 28 €\n• piega da 20 €\n• colore da 45 €" } },
  { id: "mercato-bellezza-3", nome: "Nuovo studio — Barbiere", categoria: "bellezza", formato: "banner", layout: "fascia-bassa", coppia: "bold", palette: "carbone", archetipo: "annuncio", slot: "poltrona", testi: { titolo: "Ha aperto il studio", corpo: "taglio e barba senza appuntamento\naprto anche il lunedì", dettagli: "via Mazzini 4 · aperto 9:30–19:00" } },
  { id: "mercato-bellezza-4", nome: "Percorso sposa — Beauty", categoria: "bellezza", formato: "storia", layout: "cornice", coppia: "editorial", palette: "malva", archetipo: "invito", slot: "sposa", testi: { titolo: "Percorso sposa", corpo: "tre mesi con noi:\nprove, cura della pelle e make-up", dettagli: "consulenza iniziale gratuita" } },
  { id: "mercato-bellezza-5", nome: "Referral — Nail art", categoria: "bellezza", formato: "post", layout: "colonna", coppia: "friendly", palette: "corallo", archetipo: "promozione", slot: "mani", testi: { titolo: "Porta un'amica", corpo: "per voi due il refilling\na metà prezzo", dettagli: "offerta valida su martedì e mercoledì" } },

  // ── EVENTI E MATRIMONI ──
  { id: "mercato-eventi-1", nome: "Salvete data — Matrimonio", categoria: "eventi", formato: "post", layout: "cornice", coppia: "luxury", palette: "crema", archetipo: "invito", testi: { titolo: "Ci sposiamo!", corpo: "Elisa e Marco\n14 giugno, ore 16:30", dettagli: "chiesa di San Giovanni\ne poi, fino a tarda sera, in villa" } },
  { id: "mercato-eventi-2", nome: "Line-up — Concerto", categoria: "eventi", formato: "storia", layout: "hero-alto", coppia: "creative", palette: "carbone", archetipo: "invito", slot: "palco", testi: { titolo: "Piazza in Musica", corpo: "tre band, una piazza\ningresso libero", dettagli: "ore 21:00 · sabato 6 luglio" } },
  { id: "mercato-eventi-3", nome: "Save the date — Festa", categoria: "eventi", formato: "post", layout: "colonna", coppia: "friendly", palette: "sabbia", archetipo: "invito", slot: "festa", testi: { titolo: "Festa di quartiere", corpo: "cibo, musica e giochi per i bambini\ndomenica dalle 12:00", dettagli: "piazza Verdi · portare un piatto da condividere" } },
  { id: "mercato-eventi-4", nome: "Location — Ricevimenti", categoria: "eventi", formato: "banner", layout: "fascia-bassa", coppia: "luxury", palette: "argilla", archetipo: "annuncio", slot: "sala", testi: { titolo: "La vostra giornata, da noi", corpo: "location per ricevimenti fino a 120 ospiti\nparco secolare e sala vetrata", dettagli: "visite su appuntamento tutto l'anno" } },
  { id: "mercato-eventi-5", nome: "Workshop — Incontri", categoria: "eventi", formato: "volantino", layout: "agenda", coppia: "organic", palette: "salvia", archetipo: "annuncio", slot: "laboratorio", testi: { titolo: "Weekend di carta", corpo: "workshop di legatoria artistica\nsei ore in due giornate", dettagli: "• sabato 9:30–12:30\n• domenica 15:00–18:00\nmateriale incluso" } },

  // ── NEGOZI E PROMOZIONI ──
  { id: "mercato-negozi-1", nome: "Saldi — Negozio", categoria: "negozi", formato: "post", layout: "hero-alto", coppia: "bold", palette: "corallo", archetipo: "promozione", slot: "vitrina", testi: { titolo: "Fino al 50%", corpo: "saldi di stagione su tutto\nil reparto abbigliamento", dettagli: "negozio Aperto · via Roma 22" } },
  { id: "mercato-negozi-2", nome: "Nuovo arrivo — Shop", categoria: "negozi", formato: "post", layout: "colonna", coppia: "minimal", palette: "nebbia", archetipo: "annuncio", slot: "prodotto", testi: { titolo: "Sono arrivati", corpo: "le nuove forniture per la casa\nin edizione limitata", dettagli: "passa a trovarci in negozio" } },
  { id: "mercato-negozi-3", nome: "Fedeltà — Carta", categoria: "negozi", formato: "banner", layout: "fascia-bassa", coppia: "friendly", palette: "crema", archetipo: "promozione", testi: { titolo: "La carta che premia", corpo: "dieci bollette, una gratis\nfarla timbrare è facile", dettagli: "chiedila in cassa · è gratis" } },
  { id: "mercato-negozi-4", nome: "Chiusura straordinaria — Comunicazione", categoria: "negozi", formato: "post", layout: "cornice", coppia: "classic", palette: "lino", archetipo: "annuncio", testi: { titolo: "Saremo chiusi", corpo: "ferie annuali dal 12 al 26 agosto\nriapriamo mercoledì 27", dettagli: "gli ordini online partono regolarmente" } },
  { id: "mercato-negozi-5", nome: "Mercatino — Vendita diretta", categoria: "negozi", formato: "volantino", layout: "agenda", coppia: "handmade", palette: "sabbia", archetipo: "invito", slot: "bancarella", testi: { titolo: "Mercatino del sabato", corpo: "produttori locali in piazza\nfrutta, formaggi e pane", dettagli: "• ogni sabato 8:00–13:00\n• ingresso libero" } },

  // ── SERVIZI PROFESSIONALI ──
  { id: "mercato-professioni-1", nome: "Studio — Commercialista", categoria: "professioni", formato: "post", layout: "colonna", coppia: "classic", palette: "ghiaccio", archetipo: "annuncio", testi: { titolo: "Apertura partita IVA", corpo: "ti seguiamo dalla A alla Z\npreventivo chiaro, senza sorprese", dettagli: "studio Rossi & Partners\nprima consulenza sempre gratuita" } },
  { id: "mercato-professioni-2", nome: "Consulenza — Legale", categoria: "professioni", formato: "volantino", layout: "colonna", coppia: "editorial", palette: "nebbia", archetipo: "annuncio", slot: "studio", testi: { titolo: "Parlare con un avvocato", corpo: "primo colloquio conoscitivo\nsemmaire gratuito e riservato", dettagli: "appuntamento al telefono\nrisposta entro un giorno" } },
  { id: "mercato-professioni-3", nome: "Fotografo — Portfolio", categoria: "professioni", formato: "post", layout: "cornice", coppia: "minimal", palette: "carbone", archetipo: "annuncio", slot: "portfolio", testi: { titolo: "Fotografia per persone", corpo: "ritratti, eventi e piccoli matrimoni\nluce naturale, poco posato", dettagli: "guarda il portfolio e scrivimi" } },
  { id: "mercato-professioni-4", nome: "Preventivi — Edile", categoria: "professioni", formato: "banner", layout: "fascia-bassa", coppia: "tech", palette: "ghiaccio", archetipo: "promozione", slot: "cantiere", testi: { titolo: "Ristrutturazioni chiavi in mano", corpo: "prima visita e preventivo dettagliato\ngratuiti entro una settimana", dettagli: "impresa edile Berardi · dal 1998" } },
  { id: "mercato-professioni-5", nome: "Web design — Agenzia", categoria: "professioni", formato: "storia", layout: "hero-alto", coppia: "modern", palette: "nebbia", archetipo: "annuncio", testi: { titolo: "Il sito della tua attività", corpo: "fast, chiaro, trovabile\nin quattro settimane online", dettagli: "tre pacchetti, prezzi in Visione" } },

  // ── MUSICA E CONCERTI ──
  { id: "mercato-musica-1", nome: "Live — Pub", categoria: "musica", formato: "post", layout: "hero-alto", coppia: "creative", palette: "carbone", archetipo: "invito", slot: "palco", testi: { titolo: "Venerdì Live", corpo: "The Rooftops + primo set\ningresso con consumazione", dettagli: "ore 22:00 · Murphy's Pub" } },
  { id: "mercato-musica-2", nome: "Scuola musica — Corsi", categoria: "musica", formato: "volantino", layout: "agenda", coppia: "friendly", palette: "salvia", archetipo: "orario", testi: { titolo: "Corsi di musica", corpo: "chitarra, piano e canto\nper bambini e adulti", dettagli: "• lezioni individuali 30/60 min\n• prova gratuita a settembre" } },
  { id: "mercato-musica-3", nome: "Biglietti — Teatro", categoria: "musica", formato: "banner", layout: "fascia-bassa", coppia: "elegant", palette: "malva", archetipo: "promozione", testi: { titolo: "Abbonamento stagione", corpo: "cinque serate del cartellone\nal prezzo di tre", dettagli: "teatro comunale · biglietteria 10–13 e 17–20" } },
  { id: "mercato-musica-4", nome: "Jam session — Circolo", categoria: "musica", formato: "post", layout: "cornice", coppia: "handmade", palette: "argilla", archetipo: "invito", slot: "stage", testi: { titolo: "Jam session aperta", corpo: "porta il tuo strumento\ne si suona fino a tardi", dettagli: "circolo Arci · ogni giovedì dalle 21" } },
  { id: "mercato-musica-5", nome: "Registrazione — Studio", categoria: "musica", formato: "storia", layout: "colonna", coppia: "tech", palette: "nebbia", archetipo: "annuncio", slot: "cabina", testi: { titolo: "Il tuo primo disco", corpo: "registrazione, mix e mastering\nin un weekend", dettagli: "studio home · pacchetto demo 250 €" } },

  // ── EDUCAZIONE E CORSI ──
  { id: "mercato-educazione-1", nome: "Corso lingue — Iscrizioni", categoria: "educazione", formato: "post", layout: "hero-alto", coppia: "modern", palette: "ghiaccio", archetipo: "promozione", slot: "aula", testi: { titolo: "Inglese da zero", corpo: "gruppi piccoli, due volte a settimana\n16 settimane da ottobre", dettagli: "iscrizioni aperte fino al 30 settembre" } },
  { id: "mercato-educazione-2", nome: "Ripetizioni — Tutor", categoria: "educazione", formato: "banner", layout: "fascia-bassa", coppia: "classic", palette: "lino", archetipo: "annuncio", testi: { titolo: "Ripetizioni di matematica", corpo: "medie e superiori\nanche online, risultati garantiti nel metodo", dettagli: "disponibilità pomeridiana · 20 €/ora" } },
  { id: "mercato-educazione-3", nome: "Open day — Scuola", categoria: "educazione", formato: "storia", layout: "agenda", coppia: "friendly", palette: "menta", archetipo: "invito", slot: "cortile", testi: { titolo: "Open day di primavera", corpo: "visita le aule e parla con i docenti\nlaboratori aperti per i bambini", dettagli: "• sabato 10:00–16:00\n• ingresso da via delle Scuole" } },
  { id: "mercato-educazione-4", nome: "Corso computer — Over 60", categoria: "educazione", formato: "volantino", layout: "agenda", coppia: "friendly", palette: "crema", archetipo: "orario", testi: { titolo: "Computer senza paura", corpo: "piccolo corso per chi parte da zero\nspiegato piano e per bene", dettagli: "• martedì e giovedì 15:00–16:30\n• otto lezioni, 40 € in tutto" } },
  { id: "mercato-educazione-5", nome: "Masterclass — Accademia", categoria: "educazione", formato: "post", layout: "cornice", coppia: "luxury", palette: "nebbia", archetipo: "annuncio", slot: "aula magna", testi: { titolo: "Masterclass di disegno", corpo: "dieci lezioni con artisti attivi\nturno pomeridiano e serale", dettagli: "posti limitati a 18 persone" } },

  // ── SALUTE ──
  { id: "mercato-salute-1", nome: "Nuovo studio — Dentista", categoria: "salute", formato: "post", layout: "colonna", coppia: "minimal", palette: "ghiaccio", archetipo: "annuncio", slot: "studio", testi: { titolo: "Studio dentista Bianchi", corpo: "preventivo sempre gratis\npagamenti a rate senza interessi", dettagli: "aperto anche il sabato mattina" } },
  { id: "mercato-salute-2", nome: "Vaccinazioni — Farmacia", categoria: "salute", formato: "banner", layout: "fascia-bassa", coppia: "friendly", palette: "menta", archetipo: "annuncio", testi: { titolo: "Vaccino antinfluenzale", corpo: "in farmacia, senza appuntamento\nportare la tessera sanitaria", dettagli: "lun–sab 9:00–12:30 e 15:30–19:00" } },
  { id: "mercato-salute-3", nome: "Visita — Fisioterapista", categoria: "salute", formato: "volantino", layout: "colonna", coppia: "tech", palette: "nebbia", archetipo: "annuncio", slot: "palestrina", testi: { titolo: "Fisioterapia e riabilitazione", corpo: "perzzionato all'inizio del percorso\nesercizi guidati e misurati", dettagli: "convenzioni con le principali casse" } },
  { id: "mercato-salute-4", nome: "Donazione — Sangue", categoria: "salute", formato: "post", layout: "cornice", coppia: "bold", palette: "corallo", archetipo: "invito", testi: { titolo: "Doniamo il sangue", corpo: "quarta domenica del mese\nbasta un'ora del tuo tempo", dettagli: "avis comunale · dalle 8:00 alle 11:30" } },
  { id: "mercato-salute-5", nome: "Nutrizionista — Consulenza", categoria: "salute", formato: "storia", layout: "hero-alto", coppia: "organic", palette: "salvia", archetipo: "annuncio", slot: "consultorio", testi: { titolo: "Mangiare meglio", corpo: "piani alimentari su misura\nniente diete lampo", dettagli: "primo colloquio di conoscenza a 25 €" } },

  // ── VIAGGI ──
  { id: "mercato-viaggi-1", nome: "Partenza group — Agenzia", categoria: "viaggi", formato: "post", layout: "hero-alto", coppia: "editorial", palette: "ghiaccio", archetipo: "promozione", slot: "destinazione", testi: { titolo: "Settembre in Puglia", corpo: "sei giorni tra borgo e mare\nquota tutto incluso", dettagli: "partenza 7 settembre · posti limitati" } },
  { id: "mercato-viaggi-2", nome: "Weekend — Città", categoria: "viaggi", formato: "banner", layout: "fascia-bassa", coppia: "minimal", palette: "nebbia", archetipo: "promozione", testi: { titolo: "Weekend in città", corpo: "treno + hotel, due notti\ncolazione compresa", dettagli: "partenze ogni venerdì · da 129 €" } },
  { id: "mercato-viaggi-3", nome: "Trekking — Escursioni", categoria: "viaggi", formato: "storia", layout: "agenda", coppia: "organic", palette: "salvia", archetipo: "orario", slot: "sentiero", testi: { titolo: "Domeniche in montagna", corpo: "escursioni guidate per tutti\nritrovo in piazza, si torna per cena", dettagli: "• facile: 6 km · • medio: 11 km\n• ogni domenica, si prenota il sabato" } },
  { id: "mercato-viaggi-4", nome: "B& B — Camere", categoria: "viaggi", formato: "post", layout: "cornice", coppia: "editorial", palette: "terrazzo", archetipo: "annuncio", slot: "camera", testi: { titolo: "Camere nel centro storico", corpo: "colazione dolce fatta in casa\nterrazza sui tetti", dettagli: "doppie da 70 € a notte" } },
  { id: "mercato-viaggi-5", nome: "Crociera — Offerta", categoria: "viaggi", formato: "banner", layout: "fascia-bassa", coppia: "luxury", palette: "ghiaccio", archetipo: "promozione", slot: "nave", testi: { titolo: "Sette giorni nel Mediterraneo", corpo: "cabina con balcone\nquattro paesi in una settimana", dettagli: "partenza 3 maggio · da 790 €" } },

  // ── VOLONTARIATO E NO-PROFIT ──
  { id: "mercato-volontariato-1", nome: "Raccolta — Asilo", categoria: "volontariato", formato: "post", layout: "hero-alto", coppia: "friendly", palette: "menta", archetipo: "invito", slot: "mercatino", testi: { titolo: "Mercatino solidale", corpo: "il ricavo va al centro estivo\nportando un libro si entra con uno sconto", dettagli: "sabato e domenica · piazza delle Erbe" } },
  { id: "mercato-volontariato-2", nome: "Cercasi volontari — Associazione", categoria: "volontariato", formato: "volantino", layout: "colonna", coppia: "organic", palette: "sabbia", archetipo: "annuncio", testi: { titolo: "Cerchiamo braccia", corpo: "distribuzione pasti, due ore a settimana\nsi impara sul campo", dettagli: "associazione La Zattera · scrivici" } },
  { id: "mercato-volontariato-3", nome: "Cena di beneficenza — Pro Loco", categoria: "volontariato", formato: "banner", layout: "fascia-bassa", coppia: "handmade", palette: "argilla", archetipo: "invito", testi: { titolo: "Cena della solidarietà", corpo: "quindici euro, tre portate\nil ricavo resta in paese", dettagli: "sabato 19 ottobre · prenotare entro mercoledì" } },
  { id: "mercato-volontariato-4", nome: "Pulizia bosco — Gruppo", categoria: "volontariato", formato: "storia", layout: "agenda", coppia: "tech", palette: "salvia", archetipo: "invito", slot: "bosco", testi: { titolo: "Domenica nel bosco", corpo: "pulizia sentieri e piantumazione\nguanti e sacchi li diamo noi", dettagli: "• raduno ore 9:00 al parcheggio\n• finisce entro le 13:00" } },
  { id: "mercato-volontariato-5", nome: "Sostegno a distanza — ODV", categoria: "volontariato", formato: "post", layout: "cornice", coppia: "editorial", palette: "crema", archetipo: "annuncio", testi: { titolo: "Un sostegno che dura", corpo: "venticinque euro al mese\nuna famiglia in periferia del mondo", dettagli: "report annuale e ricevuta detraibile" } },
];

/** Il catalogo generato: la tabella → i template pronti per la semina. */
export const GRIGLIA_MERCATO: readonly TemplateGriglia[] = COMBINAZIONI.map(generaTemplate);

/** La mappa id → categoria di mercato: la legge il catalogo per filtrare
 * senza toccare lo schema del database. */
export const mercatoDi: ReadonlyMap<string, string> = new Map(
  GRIGLIA_MERCATO.map((t) => [t.id, t.categoria]),
);
