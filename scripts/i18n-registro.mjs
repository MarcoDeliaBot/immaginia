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
// ⚠️ Il TEDESCO resta fuori di proposito: «Sie» maiuscolo e' tanto la forma di
// cortesia quanto «essi/esse» a inizio frase, e su dodici righe segnalate sette
// erano «Sie» = «esse». Un cancello che sbaglia piu' di quanto prende si impara
// a ignorare. Il tedesco lo controlla la rilettura, non questo file.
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
  pt: /(?<![\p{L}])(você|vocês)(?![\p{L}])|(?<![\p{L}])(o|a|os|as)\s+(seu|sua|seus|suas)(?![\p{L}])/giu,
};

/** Una frase finta per lingua: la rete DEVE vederla. */
const PROVE = {
  ru: "Ваш проект", be: "Ваш праект", uk: "Ваш проєкт", bg: "Вашият проект",
  cs: "Váš projekt", sk: "Váš projekt", el: "το έργο σας", lt: "Jūsų projektas",
  lv: "Jūsu projekts", sl: "Vaš projekt", hr: "Vaš projekt", pt: "o seu projeto",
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
for (const [lang, re] of Object.entries(CORTESIA)) {
  const fuori = [];
  for (const [k, v] of leggi(`${lang}.ts`)) {
    if (LEGALI(k)) continue;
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

const n = Object.keys(CORTESIA).length;
console.log(
  `registro: ${difetti} righe di cortesia fuori dai blocchi legali · controlli positivi ${n - rotte}/${n}`,
);
if (difetti || rotte) process.exit(1);
