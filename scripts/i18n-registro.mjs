// ─────────────────────────────────────────────────────────────────────────────
// i18n-registro — l'interfaccia da' del TU, e questo cancello lo tiene fermo
//
// ── LA DECISIONE ──
// Marco, 10/8: «Immaginia usa un tono informale, diretto e naturale
// nell'interfaccia ordinaria». Restano di cortesia soltanto i blocchi legali e
// amministrativi — `ordine.*`, `billing.*` e gli equivalenti — dove il «lei» e'
// la forma giusta anche in italiano e in tedesco.
//
// ── PERCHE' SERVE UN CANCELLO E NON BASTA LA REGOLA ──
// In dodici lingue il tu e il lei avevano finito per convivere nella stessa
// schermata: «Upravuješ pozadí» accanto a «ve vašem prohlížeči». Sono state
// riscritte 1.835 righe per rimetterle d'accordo. Senza qualcosa che guardi, la
// prima chiave nuova scritta di getto le rimischia — ed e' successo davvero
// due giorni dopo, con `elements.tec.desc` che in tedesco diceva «Tippen Sie».
//
// ── COSA GUARDA, E COSA NO ──
// Solo PRONOMI e POSSESSIVI di cortesia, che sono inequivocabili. I verbi no:
// in bulgaro «-те» e' anche l'articolo determinativo plurale («страниците» =
// le pagine) e in slovacco «-te» e' un locativo («v projekte»), quindi una rete
// sui verbi segnalerebbe centinaia di righe giuste.
// ⚠️ Il TEDESCO c'e' dal 10/8, ma a un patto. «Sie» maiuscolo e' tanto la forma
// di cortesia quanto «essi/esse» a inizio frase, e delle righe segnalate sette
// erano «Sie» = «esse»: un cancello che sbaglia piu' di quanto prende si impara
// a ignorare. Quindi quelle sette stanno in `ECCEZIONI_DE`, **con il testo
// esatto**: se qualcuno riscrive la frase, l'eccezione non combacia piu' e la
// riga torna sotto esame. Un'eccezione che non aggancia piu' niente e' un
// permesso dormiente ed e' anch'essa un errore, come nell'elenco delle
// identita' legittime.
//
// ── OGNI LINGUA PORTA IL SUO CONTROLLO POSITIVO ──
// «Zero» vale solo se la sonda sa vedere: la prima versione di questa misura
// rispondeva 0/0 su russo, bielorusso, ucraino, bulgaro e greco perche' usava
// `\b`, che sul cirillico e sul greco non aggancia niente, e sembrava una buona
// notizia. Adesso ogni lingua prova una frase finta che DEVE far scattare la
// rete; se una sola non scatta, il cancello esce rosso dicendo che la rotta e'
// la sonda.
//
//     node scripts/i18n-registro.mjs
// `I18N_DIR` permette di puntarlo a una copia dei dizionari.
// ─────────────────────────────────────────────────────────────────────────────
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR =
  process.env.I18N_DIR ?? join(dirname(fileURLToPath(import.meta.url)), "..", "src", "lib", "i18n");
const RIGA = /^ {2}("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")\s*,\s*\r?$/;

/** I blocchi che restano di cortesia per decisione di Marco. */
const LEGALI = (k) => /^(ordine|billing|legal|cookie|consenso|privacy|terms)\./.test(k);

/** Pronomi e possessivi di cortesia, per lingua. */
const CORTESIA = {
  ru: /(?<![\p{L}])(вы|вас|вам|вами|ваш\p{L}*)(?![\p{L}])/giu,
  be: /(?<![\p{L}])(вы|вас|вам|вамі|ваш\p{L}*)(?![\p{L}])/giu,
  uk: /(?<![\p{L}])(ви|вас|вам|вами|ваш\p{L}*)(?![\p{L}])/giu,
  bg: /(?<![\p{L}])(вие|Вие|ви|Ви|вас|ваш\p{L}*|Ваш\p{L}*)(?![\p{L}])/gu,
  cs: /(?<![\p{L}])(vy|vás|vám|váš|vaše|vaši|vašem|vašich|vaší)(?![\p{L}])/giu,
  sk: /(?<![\p{L}])(vy|vás|vám|váš|vaša|vaše|vašich|vašom)(?![\p{L}])/giu,
  el: /(?<![\p{L}])(σας|εσείς|εσάς)(?![\p{L}])/giu,
  lt: /(?<![\p{L}])(jūs|jūsų|jums)(?![\p{L}])/giu,
  lv: /(?<![\p{L}])(jūs|jūsu|jums)(?![\p{L}])/giu,
  sl: /(?<![\p{L}])(vi|vas|vam|vaš\p{L}*)(?![\p{L}])/giu,
  hr: /(?<![\p{L}])(vi|vas|vam|vaš\p{L}*)(?![\p{L}])/giu,
  // «você» NON e' cortesia: in portoghese brasiliano e' la forma informale
  // (quella di cortesia e' «o senhor / a senhora»). Resta «o seu / a sua».
  pt: /(?<![\p{L}])(o|a|os|as)\s+(seu|sua|seus|suas)(?![\p{L}])/giu,
  // Solo le maiuscole: «sie» e «ihr» minuscoli sono «essi» e «suo», non cortesia.
  de: /(?<![\p{L}])(Sie|Ihnen|Ihr|Ihre|Ihren|Ihrem|Ihrer|Ihres)(?![\p{L}])/gu,
  // ── Le otto lingue entrate il 2/9 (incarico 88) ──────────────────────────
  // Solo PRONOMI e POSSESSIVI non ambigui, con la stessa legge di sopra.
  // es: «usted/ustedes» è SEMPRE cortesia; «tu/te/tus» è il tu. «su/sus» no:
  // è anche «suo/loro», quindi resta fuori.
  es: /(?<![\p{L}])(usted|ustedes)(?![\p{L}])/giu,
  // ca: «vostè/vostès» sempre cortesia; il «teu» del tu non si tocca.
  ca: /(?<![\p{L}])(vostè|vostès)(?![\p{L}])/giu,
  // nl: «u/uw/uwe» sempre cortesia; il tu è «jij/je/jouw».
  nl: /(?<![\p{L}])(u|uw|uwe)(?![\p{L}])/giu,
  // pl: solo le maiuscole («Pan» = il signore come nome comune è minuscolo).
  pl: /(?<![\p{L}])(Pan|Pani|Państwo|Pana|Panią|Panu)(?![\p{L}])/gu,
  // ro: «dumneavoastră/dumneata» non ha omografi: la parola intera è cortesia.
  ro: /(?<![\p{L}])(dumneavoastră|dumneata|dumnealui|dumnealei)(?![\p{L}])/giu,
  // hu: solo «ön/önök»; «maga» è anche riflessivo («önmaga»), resta fuori.
  hu: /(?<![\p{L}])(ön|önök)(?![\p{L}])/gu,
  // et: «teie/teid/teil» è il formale; il tu è «sina/sa/su».
  et: /(?<![\p{L}])(teie|teid|teil)(?![\p{L}])/giu,
  // fi: come il tedesco, solo le maiuscole («Te» maiuscolo in mezzo alla
  // frase è cortesia; il plurale «te» minuscolo non lo è).
  fi: /(?<![\p{L}])(Te|Teid|Teille)(?![\p{L}])/gu,
};

// Le sette righe tedesche in cui «Sie»/«Ihr» maiuscoli NON sono cortesia:
// sei volte «essi/esse» a inizio frase o dopo i due punti, e una volta «ihr»
// plurale confidenziale («Ihr könnt euch…», che si rivolge a due amici).
// Il testo e' quello esatto: se cambia, l'eccezione decade da sola.
const ECCEZIONI_DE = {
  "messages.notFriends": "Ihr könnt euch nur als Freunde schreiben. Sende zuerst eine Freundschaftsanfrage!",
  "rep.subtitle": "Sie entsteht aus überprüften Fakten: hilfreiche Kritiken, freigegebene Projekte, veröffentlichte Arbeiten. Nicht aus Likes.",
  "attivita.privacy": "Dient nur dazu, dir deinen Verlauf zu zeigen. Sie wird nicht zur Profilbildung genutzt und niemand sonst kann sie lesen.",
  "collage.fillAllHint": "Wähle sie alle auf einmal: Sie füllen die leeren Zellen in Leserichtung, oben links zuerst.",
  "blocks.mine.hint": "Speichere deinen Kopfbereich mit dem Logo und finde ihn in jedem Projekt wieder. Sie bleiben auf diesem Rechner: in einem anderen Browser sind sie nicht da.",
  "brand.colorsHint": "Bis zu {n}. Sie erscheinen im Farbwähler unter «Deine Marke».",
  "diagram.aiDropped": "{n} Verbindungen verworfen: Sie zeigten auf nicht vorhandene Kästen oder wiederholten eine bereits gezeichnete.",
};

/** Una frase finta per lingua: la rete DEVE vederla. */
const PROVE = {
  ru: "Ваш проект", be: "Ваш праект", uk: "Ваш проєкт", bg: "Вашият проект",
  cs: "Váš projekt", sk: "Váš projekt", el: "το έργο σας", lt: "Jūsų projektas",
  lv: "Jūsu projekts", sl: "Vaš projekt", hr: "Vaš projekt", pt: "o seu projeto",
  de: "Klicken Sie auf Ihr Projekt",
  es: "¿Desea usted continuar?", ca: "vostè pot continuar",
  nl: "uw project met u", pl: "Czy Pan chce zapisać projekt",
  ro: "proiectul dumneavoastră", hu: "ön folytathatja a munkát",
  et: "teie projekt", fi: "Te voitte jatkaa",
};

const leggi = (f) => {
  const m = new Map();
  for (const r of readFileSync(join(DIR, f), "utf8").split("\n")) {
    const x = RIGA.exec(r);
    if (x) m.set(JSON.parse(x[1]), JSON.parse(x[2]));
  }
  return m;
};

let difetti = 0;
const eccezioniUsate = new Set();
for (const [lang, re] of Object.entries(CORTESIA)) {
  const fuori = [];
  for (const [k, v] of leggi(`${lang}.ts`)) {
    if (LEGALI(k)) continue;
    if (lang === "de" && ECCEZIONI_DE[k] === v) {
      eccezioniUsate.add(k);
      continue;
    }
    re.lastIndex = 0;
    if (re.test(v)) fuori.push(`${k}: ${v}`);
  }
  if (fuori.length) {
    console.log(`✖ ${lang}: ${fuori.length} righe danno del lei fuori dai blocchi legali`);
    for (const r of fuori) console.log(`   ${r}`);
  }
  difetti += fuori.length;
}

let rotte = 0;
for (const [lang, re] of Object.entries(CORTESIA)) {
  re.lastIndex = 0;
  if (re.test(PROVE[lang])) continue;
  console.log(`✖ controllo positivo ${lang}: la sonda non vede «${PROVE[lang]}»`);
  rotte++;
}

// Un'eccezione che non aggancia piu' niente e' un permesso dormiente: la frase
// e' stata riscritta, e l'esenzione resta li' pronta a coprire un'altra cosa.
let dormienti = 0;
for (const k of Object.keys(ECCEZIONI_DE)) {
  if (eccezioniUsate.has(k)) continue;
  console.log(`✖ eccezione tedesca dormiente: ${k} non combacia piu' con il testo dichiarato`);
  dormienti++;
}

const n = Object.keys(CORTESIA).length;
console.log(
  `registro: ${difetti} righe di cortesia fuori dai blocchi legali · ${dormienti} eccezioni dormienti · controlli positivi ${n - rotte}/${n}`,
);
if (difetti || rotte || dormienti) process.exit(1);
