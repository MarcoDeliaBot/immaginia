// ────────────────────────────────────────────────────────────────────────────
// QUALE LINGUA PARLA LA CONFERMA D'ORDINE (9/8)
//
// ⚠️ UN `import()` PER LINGUA, SCRITTO A MANO E NON COSTRUITO DAL CODICE.
// `import(`./${lingua}`)` sembrerebbe piu' corto, ma fa impacchettare al
// costruttore **tutte e trentadue** le lingue dentro la funzione che manda la
// mail: duecento chilobyte di contratto caricati per spedirne uno. Cosi'
// invece ogni lingua e' un pezzo a se', e se ne carica una sola per acquisto.
//
// ⚠️ E il tipo `Record<Lang, ...>` e' la difesa vera: aggiungere una lingua
// all'interfaccia senza aggiungerla qui **non compila**. Su trentadue voci che
// nessuno rilegge, e' l'unica difesa che regge.
// ────────────────────────────────────────────────────────────────────────────
import type { Lang } from "@/lib/i18n";

import type { TestiConferma } from "./tipo";

const CARICATORI: Record<Lang, () => Promise<TestiConferma>> = {
  en: () => import("./en").then((m) => m.en),
  it: () => import("./it").then((m) => m.it),
  es: () => import("./es").then((m) => m.es),
  fr: () => import("./fr").then((m) => m.fr),
  de: () => import("./de").then((m) => m.de),
  pt: () => import("./pt").then((m) => m.pt),
  nl: () => import("./nl").then((m) => m.nl),
  pl: () => import("./pl").then((m) => m.pl),
  ro: () => import("./ro").then((m) => m.ro),
  el: () => import("./el").then((m) => m.el),
  sv: () => import("./sv").then((m) => m.sv),
  cs: () => import("./cs").then((m) => m.cs),
  sq: () => import("./sq").then((m) => m.sq),
  fi: () => import("./fi").then((m) => m.fi),
  ru: () => import("./ru").then((m) => m.ru),
  be: () => import("./be").then((m) => m.be),
  uk: () => import("./uk").then((m) => m.uk),
  hu: () => import("./hu").then((m) => m.hu),
  bg: () => import("./bg").then((m) => m.bg),
  ca: () => import("./ca").then((m) => m.ca),
  eu: () => import("./eu").then((m) => m.eu),
  da: () => import("./da").then((m) => m.da),
  hr: () => import("./hr").then((m) => m.hr),
  et: () => import("./et").then((m) => m.et),
  ga: () => import("./ga").then((m) => m.ga),
  lv: () => import("./lv").then((m) => m.lv),
  lt: () => import("./lt").then((m) => m.lt),
  mt: () => import("./mt").then((m) => m.mt),
  sk: () => import("./sk").then((m) => m.sk),
  sl: () => import("./sl").then((m) => m.sl),
  no: () => import("./no").then((m) => m.no),
  is: () => import("./is").then((m) => m.is),
  ar: () => import("./ar").then((m) => m.ar),
  zh: () => import("./zh").then((m) => m.zh),
  ja: () => import("./ja").then((m) => m.ja),
  ko: () => import("./ko").then((m) => m.ko),
};

/** Tutte le lingue in cui la conferma d'ordine sa parlare. */
export const LINGUE_CONFERMA = Object.keys(CARICATORI) as Lang[];

/**
 * Le parole della conferma, nella lingua del cliente.
 *
 * ⚠️ Il ripiego e' l'**inglese**, non l'italiano, ed e' una scelta: chi arriva
 * qui con una lingua ignota e' quasi certamente fuori dall'Italia. Ma non
 * dovrebbe succedere mai — `Lang` copre tutte e trentadue, e la colonna del
 * database viene riempita da un valore gia' validato.
 */
export const testiConfermaDi = async (lingua: Lang): Promise<TestiConferma> => {
  const carica = CARICATORI[lingua] ?? CARICATORI.en;
  return carica();
};
