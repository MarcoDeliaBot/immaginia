// ─────────────────────────────────────────────────────────────────────────────
// «2 ORE FA» SENZA UNA LIBRERIA: LO SA FARE IL BROWSER (voce 82, 8/8)
//
// Prima qui c'era `date-fns`, e portava con sé due cose che non servivano:
//
//   1. **Il peso.** `formatDistanceToNow` + il dizionario delle distanze + la
//      lingua italiana viaggiavano nel pacchetto iniziale della Dashboard, che
//      è la pagina più pesante del sito e la prima che chiunque apre.
//   2. **Trentuno lingue sbagliate.** L'unica lingua caricata era l'italiano
//      (`lang === "it" ? locale : {}`): chi aveva il sito in tedesco, in polacco
//      o in greco leggeva «about 2 hours ago» in inglese, in mezzo a
//      un'interfaccia tradotta. Non era un difetto segnalato da nessuno perché
//      chi lo vede non sa che dovrebbe essere diverso.
//
// `Intl.RelativeTimeFormat` risolve entrambe: costa **zero byte** (sta nel
// browser) e conosce tutte e trentadue le lingue del sito, con le forme
// irregolari giuste — «ieri», «yesterday», «gestern», «wczoraj».
//
// ⚠️ NON è un rimpiazzo riga per riga di `date-fns`: quello diceva «about 2
// hours ago», questo dice «2 ore fa». È la formulazione che usano Canva,
// GitHub e Google Drive, ed è più corta — sulla scheda di un progetto lo
// spazio è quello.
//
// Sul supporto: `Intl.RelativeTimeFormat` c'è da Chrome 71, Safari 14 e Firefox
// 65 (2018-2020). Next 15 compila già per browser più recenti di così, quindi
// non c'è nessuna versione capace di aprire il sito e incapace di leggere
// questa riga.
// ─────────────────────────────────────────────────────────────────────────────

type Unita = Intl.RelativeTimeFormatUnit;

/**
 * La scala, dal grande al piccolo. I secondi di mese e anno sono quelli
 * **medi del calendario gregoriano** (365,2425 giorni), non 30 e 365: con i
 * numeri tondi «12 mesi fa» e «1 anno fa» cadevano a distanze diverse e a fine
 * anno comparivano scritte come «13 mesi fa».
 */
const SCALA: { unita: Unita; sec: number }[] = [
  { unita: "year", sec: 31_556_952 },
  { unita: "month", sec: 2_629_746 },
  { unita: "week", sec: 604_800 },
  { unita: "day", sec: 86_400 },
  { unita: "hour", sec: 3_600 },
  { unita: "minute", sec: 60 },
  { unita: "second", sec: 1 },
];

/**
 * Sceglie l'unità e il numero da mostrare per una distanza in secondi
 * (negativa = passato, come vuole `Intl`).
 *
 * Due regole, e la seconda è quella che nessuno scrive e tutti pagano:
 *
 *   1. Si prende il gradino **più grande che ci sta dentro**: 44 minuti restano
 *      «44 minuti», non diventano «1 ora». Arrotondare per primo (44/60 = 0,73
 *      → 1) fa sparire tre quarti d'ora di informazione dalla scheda.
 *   2. Se l'arrotondamento *dentro quel gradino* arriva fino al gradino di
 *      sopra, si sale. È l'unica riga che evita **«60 minuti fa»** (a 59'40")
 *      e **«24 ore fa»** (a 23h50'): il valore è ancora sotto la soglia, ma il
 *      numero da scrivere non lo è più.
 *
 * Esportata perché è la parte provabile senza un browser: `Intl` cambia le
 * parole fra una versione e l'altra di Node, i numeri no.
 */
export const scalaDi = (secondi: number): { unita: Unita; valore: number } => {
  const verso = Math.sign(secondi);
  const quanto = Math.abs(secondi);
  for (let i = 0; i < SCALA.length; i++) {
    const { unita, sec } = SCALA[i];
    if (quanto < sec) continue;
    const valore = Math.round(quanto / sec);
    const sopra = SCALA[i - 1];
    if (sopra && valore * sec >= sopra.sec) {
      return { unita: sopra.unita, valore: verso * Math.round(quanto / sopra.sec) };
    }
    return { unita, valore: verso * valore };
  }
  return { unita: "second", valore: 0 };
};

// Costruire un formattatore costa: la Dashboard ne chiederebbe uno per ogni
// scheda, a ogni render. Se ne tiene uno per lingua.
const formattatori = new Map<string, Intl.RelativeTimeFormat>();

const formattatore = (lang: string): Intl.RelativeTimeFormat => {
  const gia = formattatori.get(lang);
  if (gia) return gia;
  let f: Intl.RelativeTimeFormat;
  try {
    f = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  } catch {
    // Un codice lingua che `Intl` non riconosce alza `RangeError`. Senza questa
    // rete l'eccezione salirebbe fino al render e lascerebbe la Dashboard
    // bianca: una data sbagliata è un difetto, una pagina vuota è un guasto.
    f = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  }
  formattatori.set(lang, f);
  return f;
};

/**
 * «2 ore fa», «ieri», «adesso» — nella lingua dell'interfaccia.
 *
 * ⚠️ `adesso` è un parametro perché questa funzione **dipende dall'orologio**,
 * e chi la chiama nel render lo sa già: `projects-view.tsx` la lascia muta
 * finché il browser non ha montato, altrimenti l'ora del server e quella del
 * browser producono due HTML diversi e React ridisegna tutto (errore #418, già
 * pagato il 30/7). Nelle prove serve a fissare l'istante.
 */
export const tempoRelativo = (
  data: Date | string | number,
  lang: string,
  adesso: Date = new Date(),
): string => {
  const quando = data instanceof Date ? data : new Date(data);
  const ms = quando.getTime();
  if (!Number.isFinite(ms)) return "";
  const { unita, valore } = scalaDi((ms - adesso.getTime()) / 1000);
  return formattatore(lang).format(valore, unita);
};
