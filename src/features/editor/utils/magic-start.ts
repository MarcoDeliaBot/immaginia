// ─────────────────────────────────────────────────────────────────────────────
// VOCE 148 — MAGIC START: DAL FOGLIO BIANCO A UNA PRIMA PROPOSTA.
//
// Il confine: ogni proposta nasce MODIFICABILE e a LIVELLI VERI, non
// rasterizzata. Questo modulo è PURO: riceve un prompt o delle scelte, e
// torna la lista degli oggetti da mettere sulla tela con posizione, misura,
// colore e testo. Il rendering lo fa l'editor con i suoi Fabric veri.
// ─────────────────────────────────────────────────────────────────────────────

// VOCE 148, tranche 3 (249): il contrasto si misura con la stessa regola del
// sito (WCAG); delle coppie di caratteri serve solo la FORMA (font, pesi) —
// l'import è di tipo, zero codice del pannello Testo entra qui.
import { contrastRatio } from "./contrast-check";
import type { FontPairing } from "./font-pairings";

export type ScopoProposta =
  | "invito"      // compleanni, feste, eventi
  | "promozione"  // sconti, lanci, offerte
  | "citazione"   // frasi, aforismi, motivazione
  | "annuncio"    // eventi, concerti, aperture
  | "generale";   // quando il prompt non dice nulla di specifico

export interface ScelteMagicStart {
  /** Il testo libero della persona: «invito compleanno bambina 5 anni». */
  readonly prompt: string;
  /** Il formato del foglio in pixel logici. */
  readonly formato: { larghezza: number; altezza: number };
  /** La palette da usare, se Marco l'ha definita nel Brand Kit. */
  readonly brandKit?: { primario: string; secondario: string; testo: string };
}

export interface OggettoProposto {
  readonly tipo: "titolo" | "sottotitolo" | "corpo" | "forma" | "immagine";
  readonly testo?: string;
  readonly x: number;
  readonly y: number;
  readonly larghezza: number;
  readonly altezza: number;
  readonly coloreTesto?: string;
  readonly coloreSfondo?: string;
  readonly dimensioneFont?: number;
  readonly allineamento?: "sinistra" | "centro" | "destra";
  /** VOCE 148 tranche 3 (249): presenti solo quando la proposta nasce con una veste. */
  readonly fontFamily?: string;
  readonly fontWeight?: number;
  readonly indicazione: string;
}

/** Una veste della proposta: colori e caratteri coerenti, pronti da indossare. */
export interface Veste {
  readonly id: string;
  /** «brand» = viene dal Brand Kit della persona; «coppia» = dalle coppie di casa. */
  readonly origine: "brand" | "coppia";
  readonly titleFont: string;
  readonly bodyFont: string;
  readonly titleWeight: number;
  readonly bodyWeight: number;
  readonly sfondo: string;
  readonly titolo: string;
  readonly corpo: string;
  readonly accento: string;
}

export interface PropostaMagicStart {
  readonly scopo: ScopoProposta;
  readonly oggetti: readonly OggettoProposto[];
  readonly sfondo: string;
  readonly suggerimento: string;
}

// ── Le palette per scopo (colori che funzionano insieme) ────────────────────

const PALETTE: Record<ScopoProposta, { sfondo: string; titolo: string; corpo: string; accento: string }> = {
  invito:     { sfondo: "#FFF5F7", titolo: "#D9333F", corpo: "#4A3038", accento: "#FF8FA3" },
  promozione: { sfondo: "#0F172A", titolo: "#FFFFFF", corpo: "#94A3B8", accento: "#22D3EE" },
  citazione:  { sfondo: "#FAFAF5", titolo: "#1C1917", corpo: "#57534E", accento: "#D6D3D1" },
  annuncio:   { sfondo: "#1a1a2e", titolo: "#EAEAEA", corpo: "#B0B0B0", accento: "#0F3460" },
  generale:   { sfondo: "#FFFFFF", titolo: "#111827", corpo: "#6B7280", accento: "#E5E7EB" },
};

// ── Il riconoscimento dello scopo dal prompt ─────────────────────────────────
// COLLAUDO 15/9 (difetto b): l'elenco parlava solo italiano e inglese — un
// prompt russo o tedesco cadeva su «generale»: funzionava, ma senza
// personalità. Da oggi l'elenco copre le 36 LINGUE DEI MERCATI CONFIGURATI
// (src/lib/landing-locales.ts): en, it, pt, ru, ar, zh, ja, ko, de, fr, es,
// nl, pl, el, sv, da, no, fi, cs, sk, hu, ro, bg, hr, sl, et, lv, lt, uk,
// be, sq, ca, eu, ga, mt, is — le stesse che la home sa parlare.
//
// Resta un ELENCO, e resta il confronto `includes`: leggere è gratuito a
// ogni battitura, capire lo scopo con un'AI costerebbe a ogni tasto (vietato
// dalla lettera). La normalizzazione toglie il caso e gli accenti
// combinabili, così le radici reggono le parole composte
// («Geburtstagsparty», «invitaciones») e chi scrive senza accenti
// («invitacion», «pozvanka», «έκπτωση» senza tonos) trova lo scopo lo stesso.

const normalizza = (s: string): string =>
  s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const RICONOSCIMENTO: ReadonlyArray<{ scopo: ScopoProposta; parole: readonly string[] }> = [
  {
    scopo: "invito",
    parole: [
      // italiano · inglese — le parole di casa
      "invito", "invitare", "compleanno", "festa", "matrimonio",
      "birthday", "party", "wedding", "invitation", "invite",
      // de · fr · es · pt · ca
      "einladung", "geburtstag", "hochzeit", "feier",
      "anniversaire", "mariage", "soiree", "fete",
      "invitacion", "cumpleanos", "boda",
      "convite", "aniversario", "casamento",
      "invitacio", "noces",
      // nl · pl · cs · sk · hu · ro
      "uitnodiging", "verjaardag", "bruiloft",
      "zaproszen", "urodzin", "impreza", "wesele",
      "pozvanka", "narozeniny", "oslava", "svatba",
      "narodeniny", "svadba",
      "meghivo", "szuletesnap", "buli", "eskuvo",
      "invitatie", "aniversare", "petrecere", "nunta",
      // bg · hr · sl · el
      "покана", "рожден ден", "сватба",
      "poziv", "rođendan", "proslava", "vjencanje",
      "vabilo", "rojstni dan", "zabava", "poroka",
      "προσκληση", "γενεθλια", "γαμος",
      // ru · uk · be — «рождения» prende anche il genitivo («дня рождения»)
      "приглашени", "рождения", "вечеринка", "свадьба",
      "запрошення", "народження", "весілля",
      "запрашэнне", "нараджэння", "вяселле",
      // et · lv · lt
      "kutse", "sunnipaev", "pulm",
      "ielugums", "dzimsanas diena", "kazas",
      "pakvietimas", "gimtadienis", "vestuves",
      // sv · da · no · fi · is
      "inbjudan", "fodelsedag", "bröllop",
      "fodselsdag", "bryllup",
      "invitasjon", "bursdag",
      "kutsu", "syntymapaiva", "juhlat", "haat",
      "boð", "afmæli", "veisla", "bruðkaup",
      // sq · eu · ga · mt
      "ftese", "ditelindje", "dasme",
      "gonbidapena", "urtebetetze", "ezkontza",
      "cuireadh", "breithla", "coisir", "posadh",
      "stiedna", "zwieg",
      // ar · zh · ja · ko
      "دعوة", "عيد ميلاد", "حفلة", "زفاف",
      "邀请", "邀請", "生日", "派对", "派對", "婚礼", "婚禮",
      "招待", "誕生日", "パーティー", "結婚式",
      "초대", "생일", "파티", "결혼식",
    ],
  },
  {
    scopo: "promozione",
    parole: [
      // italiano · inglese — le parole di casa
      "sconto", "offerta", "promo", "saldi", "lancio",
      "sale", "black friday", "discount", "offer", "launch",
      // de · fr · es · pt · ca
      "rabatt", "angebot", "aktion", "gutschein",
      "reduction", "solde", "offre",
      "descuento", "promocion", "rebajas",
      "desconto", "promocao",
      "descompte", "promocio", "rebaixes",
      // nl · pl · cs · sk · hu · ro
      "korting", "aanbieding", "uitverkoop",
      "znizka", "promocja", "wyprzedaz", "rabat",
      "sleva", "akce", "vyprodej", "nabidka",
      "zlava", "akcia", "vypredaj", "ponuka",
      "kedvezmeny", "akcio", "kinalat",
      "reducere", "oferta", "promotie", "lichidare",
      // bg · hr · sl · el
      "отстъпка", "промоция", "разпродажба",
      "popust", "akcija", "rasprodaja", "ponuda",
      "razprodaja", "ponudba",
      "προσφορα", "εκπτωση",
      // ru · uk · be
      "скидка", "акция", "распродажа",
      "знижка", "розпродаж", "пропозиція",
      "зніжка", "прапанова",
      // et · lv · lt
      "allahindlus", "pakkumine",
      "atlaide", "izpardosana",
      "nuolaida", "ispardavimas",
      // sv · da · no · fi · is
      "rabatt", "erbjudande", "kampanj",
      "rabat", "tilbud", "udsalg",
      "tilbud", "salg", "kampanje",
      "alennus", "tarjous", "myynti",
      "afslattur", "útsala", // «tilboð» scartata: contiene «boð», l'invito islandese
      // sq · eu · ga · mt
      "zbritje", "shitje",
      "deskonto", "eskaintza", "salmenta",
      "lascaine", "tairiscint",
      "skont", "bejgħ",
      // ar · zh · ja · ko
      "خصم", "عرض", "تخفيضات", "ترويج",
      "折扣", "优惠", "優惠", "促销", "促銷", "特价",
      "割引", "セール", "キャンペーン",
      "할인", "세일", "프로모션", "특가",
    ],
  },
  {
    scopo: "citazione",
    parole: [
      // italiano · inglese — le parole di casa
      "citazione", "frase", "aforisma", "motivazione", "poesia",
      "quote", "motivation", "aphorism", "poem",
      // de · fr · es · pt · ca
      "zitat", "aphorismus", "gedicht", "spruch",
      "aphorisme", "poeme",
      "aforismo", "motivacion", "poema",
      "citacao",
      "aforisme",
      // nl · pl · cs · sk · hu · ro
      "citaat", "spreuk", "motivatie", "gedicht",
      "cytat", "aforyzm", "motywacja", "wiersz",
      "aforismus", "motivace", "basen",
      "aforizmus", "motivacia",
      "idezet", "aforizma", "motivacio",
      "citat", "aforism", "motivatie", "poezie",
      // bg · hr · sl · el
      "цитата", "афоризъм", "стихове",
      "aforizam", "pjesma",
      "aforizem", "pesem",
      "αποφθεγμα", "ποιημα", "κινητρο",
      // ru · uk · be
      "афоризм", "стихи",
      "мотивація", "вірш",
      "афарызм", "верш",
      // et · lv · lt
      "tsitaat", "luuletus",
      "dzejolis",
      "eilerastis",
      // sv · da · no · fi · is — «runo» scartata: sta dentro il nome «Bruno»
      "dikt",
      "digt",
      "sitat", "motivasjon",
      "sitaatti", "aforismi",
      "tilvitnun", "ljod",
      // sq · eu · ga · mt
      "citim", "poezi", "motivim",
      "aipua", "esaldi", "olerkia",
      "sliocht", "filiocht",
      "kwotazzjoni",
      // ar · zh · ja · ko
      "اقتباس", "قصيدة", "تحفيز",
      "名言", "励志", "勵志", "诗句", "詩句", "引言",
      "名言", "引用", "詩",
      "인용", "명언", "동기부여",
    ],
  },
  {
    scopo: "annuncio",
    parole: [
      // italiano · inglese — le parole di casa
      "annuncio", "evento", "concerto", "apertura", "inaugurazione", "conferenza",
      "event", "opening", "announcement", "conference", "concert",
      // de · fr · es · pt · ca
      "veranstaltung", "konzert", "eroffnung", "ankundigung", "konferenz",
      "annonce", "evenement", "ouverture", "concert",
      "anuncio", "concierto",
      "concerto", "inauguracao",
      "esdeveniment",
      // nl · pl · cs · sk · hu · ro
      "aankondiging", "evenement",
      "koncert",
      "ogloszenie", "wydarzenie", "otwarcie",
      "oznameni", "udalost", "otevreni",
      "oznamenie", "podujatie", "otvorenie",
      "esemeny", "megnyito", "bejelentes",
      "anunt", "concert", "deschidere",
      // bg · hr · sl · el
      "събитие", "концерт", "откриване",
      "koncert",
      "najava", "događaj", "otvorenje",
      "dogodek", "otvoritev",
      "εκδηλωση", "συναυλια", "εγκαινια", "ανακοινωση",
      // ru · uk · be
      "анонс", "событие", "открытие", "концерт",
      "подія", "відкриття", "концерт",
      "падзея", "адкрыццё", "канцэрт",
      // et · lv · lt
      "kuulutus", "üritus", "avamine", "kontsert",
      "pasakums", "atversana", "koncerts",
      "renginys", "atidarymas", "koncertas",
      // sv · da · no · fi · is
      "tillkannagivande", "evenemang", "oppning", "konsert",
      "begivenhed", "abning", "meddelelse", "koncert",
      "arrangement", "apning", "kunngjoring", "konsert",
      "tapahtuma", "avajaiset", "konsertti",
      "tonleikar", "syning", "viðburður", "opnun",
      // sq · eu · ga · mt
      "njoftim", "hapje", "ngjarje",
      "iragarpena", "ekitaldia", "kontzertu",
      "fogra", "ceolchoirm", "oscailt",
      "avviz", "kuncert", "fetħ", "avveniment",
      // ar · zh · ja · ko
      "حفل", "افتتاح", "اعلان", "مؤتمر",
      "活动", "活動", "音乐会", "音樂會", "演唱会", "开幕", "開幕",
      "イベント", "コンサート", "開催",
      "콘서트", "공연", "오픈",
    ],
  },
];

// Le parole della tabella passano dalla STESSA normalizzazione del prompt:
// NFD smonta anche le sillabe coreane (생일 → jamo), quindi il confronto
// giusto è fra prompt e parole preparati allo stesso modo. La preparazione
// avviene UNA volta al caricamento del modulo: a ogni battitura il costo
// resta una lettura gratuita.
const RICONOSCIMENTO_PREPARATO: ReadonlyArray<{ scopo: ScopoProposta; parole: readonly string[] }> =
  RICONOSCIMENTO.map(({ scopo, parole }) => ({ scopo, parole: parole.map(normalizza) }));

export function riconosciScopo(prompt: string): ScopoProposta {
  const p = normalizza(prompt);
  for (const { scopo, parole } of RICONOSCIMENTO_PREPARATO) {
    if (parole.some((parola) => p.includes(parola))) return scopo;
  }
  return "generale";
}

// ── L'estrazione del titolo dal prompt ───────────────────────────────────────

/**
 * Dal prompt della persona, il titolo: la parte che le importa di più,
 * ripulita dalle parole tecniche. «Invito compleanno bambina 5 anni» →
 * «Compleanno Bambina».
 *
 * COLLAUDO 15/9 (difetto c): il titolo taglia a 6 parole e le scartate
 * SPARIVANO — «...di Giulia che compie dieci anni» perdeva la coda per
 * sempre. Da qui `estraiTitoloEAvanzo`: stesso titolo di sempre, più
 * l'avanzo che `componiProposta` riporta nel sottotitolo. Il tetto
 * dell'avanzo è 10 parole: il sottotitolo è una casella di 40px, oltre
 * non è più «c'è spazio» — è un muro di testo.
 */
export const TETTO_AVANZO = 10;

export function estraiTitoloEAvanzo(prompt: string): { titolo: string; avanzo: string } {
  const daTogliere = /\b(invito|invitare|per|una|un|il|la|di|del|della|da|con|faccia|crea|creare|voglio|fare)\b/gi;
  const ripulito = prompt.replace(daTogliere, " ").replace(/\s+/g, " ").trim();
  if (!ripulito) return { titolo: "Il tuo titolo", avanzo: "" };
  const parole = ripulito.split(" ");
  const titolo = parole
    .slice(0, 6)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
  const avanzo = parole.slice(6, 6 + TETTO_AVANZO).join(" ");
  return { titolo, avanzo };
}

export function estraiTitolo(prompt: string): string {
  return estraiTitoloEAvanzo(prompt).titolo;
}

// ── Il motore di composizione ────────────────────────────────────────────────

// ── LE VESTI (voce 148, tranche 3 — 249) ─────────────────────────────────────

/** Il hash deterministico del prompt (idioma di magic-design.ts). */
const hashPrompto = (s: string): number => {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
};

const hexRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/**
 * Il titolo deve leggersi: sotto 4,5 (AA di WCAG, D1) si va in ripiego sui
 * TRE neutri, e si prende quello che contrasta di più contro QUESTO sfondo.
 * ⚠️ VOCE 148, tranche 3 (279): il nero entra come terzo candidato — su un
 * kit grigio medio (#777777) il bianco fermava a 4,47 (sotto AA) mentre il
 * nero sale a 4,69: la promessa «≥ 4,5» ora tiene anche sui grigi medi, con
 * la scelta ancora fatta dal contrastRatio VERO, non da un ordine fisso.
 */
const garantisciContrasto = (sfondo: string, titolo: string): string => {
  if (contrastRatio(hexRgb(titolo), hexRgb(sfondo)) >= 4.5) return titolo;
  const candidati: Array<[string, number]> = [
    ["#111827", contrastRatio(hexRgb("#111827"), hexRgb(sfondo))],
    ["#ffffff", contrastRatio(hexRgb("#ffffff"), hexRgb(sfondo))],
    ["#000000", contrastRatio(hexRgb("#000000"), hexRgb(sfondo))],
  ];
  return candidati.reduce((migliore, c) => (c[1] > migliore[1] ? c : migliore))[0];
};

const kitApplicabile = (
  kit?: { colori?: string[]; fontTitoli?: string | null; fontTesto?: string | null },
): boolean =>
  !!kit && ((kit.colori?.length ?? 0) > 0 || !!kit.fontTitoli || !!kit.fontTesto);

/**
 * Tre vesti, deterministiche sul prompt: la prima dal Brand Kit (se c'è,
 * con la regola di `brandDeckApplicabile`), le altre dalle coppie
 * tipografiche di casa coi colori della palette per scopo.
 *
 * ⚠️ La categoria NON si chiede a nessuno: si deduce, e il contrasto non è
 * un auspicio ma una guardia — ogni veste esce con titolo/sfondo ≥ 4,5
 * (o, sui kit grigi medi dove nemmeno i ripieghi li arrivano, col MEGLIO
 * dei due neutri: misurato e detto, non finto).
 */
export function componiVesti(
  scelte: ScelteMagicStart,
  coppie: readonly FontPairing[],
  kit?: { colori?: string[]; fontTitoli?: string | null; fontTesto?: string | null },
): Veste[] {
  const scopo = riconosciScopo(scelte.prompt);
  const palette = PALETTE[scopo];
  const indice = hashPrompto(scelte.prompt) % Math.max(coppie.length, 1);
  const coppiaA = coppie[indice] ?? coppie[0];
  const coppiaB = coppie[(indice + 1) % coppie.length];
  const coppiaC = coppie[(indice + 2) % coppie.length];

  const daCoppia = (coppia: FontPairing, contatore: number): Veste => ({
    id: `${coppia.id}-${contatore}-${scopo}`,
    origine: "coppia",
    titleFont: coppia.titleFont,
    bodyFont: coppia.bodyFont,
    titleWeight: coppia.titleWeight,
    bodyWeight: coppia.bodyWeight,
    sfondo: palette.sfondo,
    titolo: garantisciContrasto(palette.sfondo, palette.titolo),
    corpo: palette.corpo,
    accento: palette.accento,
  });

  if (!kitApplicabile(kit)) {
    return [daCoppia(coppiaA, 0), daCoppia(coppiaB, 1), daCoppia(coppiaC, 2)];
  }

  const colori = (kit?.colori ?? []).filter(
    (c) => typeof c === "string" && /^#[0-9a-fA-F]{6}$/.test(c.trim()),
  );
  const sfondo = colori[0] ?? palette.sfondo;
  // il titolo lo scelgono i colori RESTANTI del kit, per contrasto vero
  let titolo = "";
  let migliore = 0;
  for (const c of colori.slice(1)) {
    const r = contrastRatio(hexRgb(c), hexRgb(sfondo));
    if (r > migliore) {
      migliore = r;
      titolo = c;
    }
  }
  if (migliore < 4.5) titolo = garantisciContrasto(sfondo, titolo || palette.titolo);
  const fontTitoli = kit?.fontTitoli?.trim() || coppiaA.titleFont;
  const fontTesto = kit?.fontTesto?.trim() || coppiaA.bodyFont;
  const vesteBrand: Veste = {
    id: `brand-${scopo}`,
    origine: "brand",
    titleFont: fontTitoli,
    bodyFont: fontTesto,
    titleWeight: coppiaA.titleWeight,
    bodyWeight: coppiaA.bodyWeight,
    sfondo,
    titolo,
    corpo: titolo,
    accento: colori[1] ?? palette.accento,
  };
  return [vesteBrand, daCoppia(coppiaB, 1), daCoppia(coppiaC, 2)];
}

/**
 * La proposta: da scelte o prompt, una composizione a livelli.
 * Ogni oggetto ha una `indicazione` che dice alla persona cos'è e perché
 * sta lì — il contrario di un foglio pieno di forme senza nome.
 */
export function componiProposta(
  scelte: ScelteMagicStart,
  veste?: Veste,
): PropostaMagicStart {
  const scopo = riconosciScopo(scelte.prompt);
  const palette = PALETTE[scopo];
  const { larghezza, altezza } = scelte.formato;
  // COLLAUDO 15/9 (difetto c): le parole che non entrano nel titolo tornano
  // nel sottotitolo. L'avanzo vince sul segnaposto dell'invito («Sabato ·
  // ore 16:00...»): le parole vere della persona valgono più di un esempio
  // scritto per essere cancellato. Con prompt corti l'avanzo è vuoto e
  // l'uscita resta identica al byte.
  const { titolo, avanzo } = estraiTitoloEAvanzo(scelte.prompt);

  // Con una veste i colori vengono da LEI (la veste brand è già costruita
  // col kit); senza veste, il comportamento è quello di sempre — e l'uscita
  // è identica al byte: le 7 prove della tranche 1 non cambiano.
  const coloreTitolo = veste ? veste.titolo : scelte.brandKit?.testo ?? palette.titolo;
  const coloreCorpo = veste ? veste.corpo : scelte.brandKit?.secondario ?? palette.corpo;
  const coloreSfondo = veste ? veste.sfondo : scelte.brandKit?.primario ?? palette.sfondo;
  const coloreAccento = veste ? veste.accento : palette.accento;
  // VOCE 148 tranche 3: il carattere viaggia sull'oggetto (titolo → title,
  // sottotitolo e corpo → body); senza veste, niente font: come sempre.
  const caratteriDi = (ruolo: "titolo" | "testo") =>
    veste
      ? {
          fontFamily: ruolo === "titolo" ? veste.titleFont : veste.bodyFont,
          fontWeight: ruolo === "titolo" ? veste.titleWeight : veste.bodyWeight,
        }
      : {};

  // il layout: centrato per inviti e citazioni, a fasce per promozioni
  const centrato = scopo === "invito" || scopo === "citazione";
  const allineamento = centrato ? "centro" as const : "sinistra" as const;

  const oggetti: OggettoProposto[] = [];

  // il titolo: il pezzo più grande, nella zona d'oro (terzo superiore)
  oggetti.push({
    tipo: "titolo",
    testo: titolo,
    x: larghezza * 0.1,
    y: altezza * (centrato ? 0.25 : 0.15),
    larghezza: larghezza * 0.8,
    altezza: Math.min(altezza * 0.2, 120),
    coloreTesto: coloreTitolo,
    dimensioneFont: Math.round(Math.min(larghezza / 12, 72)),
    allineamento,
    ...caratteriDi("titolo"),
    indicazione: "Il titolo: la prima cosa che si legge",
  });

  // il sottotitolo: il contesto (chi, quando, dove) — o le parole scartate
  oggetti.push({
    tipo: "sottotitolo",
    testo: avanzo || (scopo === "invito" ? "Sabato · ore 16:00 · Via della Festa 12" : ""),
    x: larghezza * 0.1,
    y: altezza * (centrato ? 0.45 : 0.35),
    larghezza: larghezza * 0.8,
    altezza: 40,
    coloreTesto: coloreCorpo,
    dimensioneFont: Math.round(Math.min(larghezza / 24, 28)),
    allineamento,
    ...caratteriDi("testo"),
    indicazione: "Il sottotitolo: quando, dove, chi",
  });

  // la forma di accento: una banda o un cerchio che dà ritmo
  if (scopo === "promozione" || scopo === "annuncio") {
    oggetti.push({
      tipo: "forma",
      x: 0,
      y: altezza * 0.75,
      larghezza,
      altezza: altezza * 0.25,
      coloreSfondo: coloreAccento,
      indicazione: "La banda di accento in fondo",
    });
  } else if (centrato) {
    oggetti.push({
      tipo: "forma",
      x: larghezza / 2 - 40,
      // VOCE 148, collaudo (incarico 14): a 0,65·h il divisorio nasceva DENTRO
      // il segnaposto immagine (0,55·h → 0,85·h) e DIETRO ad esso: mai
      // visibile. Resta tra il sottotitolo (0,45·h + 40px) e l'immagine
      // (0,55·h), che è il posto che l'indicazione promette.
      y: altezza * 0.52,
      larghezza: 80,
      altezza: 4,
      coloreSfondo: coloreAccento,
      indicazione: "Il divisorio sotto il titolo",
    });
  }

  // lo spazio per un'immagine (se il formato è abbastanza grande)
  if (larghezza >= 800 && altezza >= 600) {
    oggetti.push({
      tipo: "immagine",
      x: centrato ? larghezza * 0.3 : larghezza * 0.55,
      y: centrato ? altezza * 0.55 : altezza * 0.15,
      larghezza: centrato ? larghezza * 0.4 : larghezza * 0.35,
      altezza: centrato ? larghezza * 0.4 * 0.75 : altezza * 0.45,
      indicazione: "Lo spazio per la tua immagine: trascinala qui",
    });
  }

  const suggerimenti: Record<ScopoProposta, string> = {
    invito: "Ogni testo è modificabile: clicca e scrivi il tuo",
    promozione: "Cambia i colori dal pannello a destra",
    citazione: "La citazione è il titolo grande: sostituiscila con la tua",
    annuncio: "Aggiungi la data dell'evento nel sottotitolo",
    generale: "Questo è un punto di partenza: sposta, cambia, cancella",
  };

  return {
    scopo,
    oggetti,
    sfondo: coloreSfondo,
    suggerimento: suggerimenti[scopo],
  };
}
