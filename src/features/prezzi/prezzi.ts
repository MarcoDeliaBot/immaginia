// ─────────────────────────────────────────────────────────────────────────────
// I PREZZI — ORA SOLO UNA RESA DEL LISTINO (30/7, riscritto l'8/8)
//
// ── COSA È CAMBIATO L'8/8, E PERCHÉ ──
// Fino a ieri questo file ERA la verità: una manciata di numeri sciolti, uno
// per prezzo. Non regge più l'offerta definitiva, e per una ragione di forma
// prima ancora che di valori — il Pro non ha un prezzo, ne ha **tre fasi**:
//
//   primi 500   5,90/mese · 59/anno, e restano ai rinnovi
//   dal 501°    7,90/mese · 79/anno per dodici mesi
//   poi         8,90/mese · 89/anno
//
// Un `PREZZO_MESE = 7.9` chiamato «il prezzo pieno» non può descriverlo: 7,90
// non è più il prezzo pieno, è lo scalino di mezzo. E il prezzo pieno vero —
// 8,90 — nel codice **non esisteva da nessuna parte**.
//
// La verità è salita in `listino.ts`, in centesimi interi e senza import. Qui
// restano i nomi storici, DERIVATI da lì, perché cinque file li importano e
// cambiarli tutti in un commit solo sarebbe un modo di rompere il sito per
// ordine estetico. Si migrano uno alla volta.
//
// ⚠️ **DUE FIRME SONO CAMBIATE DI PROPOSITO** — `mesiRegalati` e `statoPromo`.
// Non è una svista: le loro forme vecchie producevano numeri sbagliati in
// silenzio, e cambiarle trasforma un difetto invisibile in un errore di
// compilazione che indica il punto esatto. Il perché è scritto accanto a
// ognuna.
// ─────────────────────────────────────────────────────────────────────────────

import {
  CANVA,
  LISTINO,
  POSTI_PROMO as POSTI,
  euroDaCentesimi,
  mesiRegalati as mesiRegalatiCent,
  scontoSuCanva as scontoCent,
} from "@/features/prezzi/listino";

export {
  CANVA,
  LISTINO,
  NOMI_VARIABILI_PREZZO,
  PIANI_A_PAGAMENTO_ATTIVI,
  POSTI_PROMO,
  QUOTE,
  VARIABILI_PREZZO,
  euroDaCentesimi,
  prezzoCentesimi,
} from "@/features/prezzi/listino";
export type { FasePro, Periodicita, Piano } from "@/features/prezzi/listino";

// ── I NOMI STORICI, in euro, derivati dal listino ────────────────────────────
// ⚠️ Nessuno di questi è più una decisione: sono viste. Chi deve scegliere un
// prezzo legge `LISTINO`, che sa anche di quale fase sta parlando.

/** Pro mensile del PRIMO ANNO ordinario (non è «il prezzo pieno»: quello è 8,90). */
export const PREZZO_MESE = LISTINO.pro.primoAnno.mensile / 100;
/** Pro annuale del primo anno ordinario. */
export const PREZZO_ANNO = LISTINO.pro.primoAnno.annuale / 100;
/** Pro dal secondo anno — il prezzo pieno vero, che prima non esisteva. */
export const PREZZO_MESE_RINNOVO = LISTINO.pro.rinnovo.mensile / 100;
export const PREZZO_ANNO_RINNOVO = LISTINO.pro.rinnovo.annuale / 100;

export const PREZZO_ULTRA_MESE = LISTINO.ultra.mensile / 100;
export const PREZZO_ULTRA_ANNO = LISTINO.ultra.annuale / 100;

/**
 * Il prezzo di lancio.
 *
 * ⚠️ `PREZZO_PROMO_ANNO` è NUOVO e mancava: la promozione era mensile e basta,
 * quindi i 59 €/anno dei primi 500 non avevano nessun posto dove stare. Il
 * paywall, di conseguenza, prometteva 5,90 e poi offriva l'annuale a 79.
 */
export const PREZZO_PROMO = LISTINO.pro.primi500.mensile / 100;
export const PREZZO_PROMO_ANNO = LISTINO.pro.primi500.annuale / 100;

/** Canva, listino italiano. */
export const CANVA_PRO_ANNO = CANVA.proAnno / 100;
export const CANVA_PRO_MESE = CANVA.proMese / 100;
export const CANVA_BUSINESS_ANNO = CANVA.businessAnno / 100;
export const CANVA_BUSINESS_MESE = CANVA.businessMese / 100;

/** `7,90` — mai `7.9`: in italiano il separatore decimale è la virgola. */
export const euro = (v: number): string => euroDaCentesimi(Math.round(v * 100));

/**
 * Quanti mesi si risparmiano prendendo l'anno.
 *
 * ⚠️ **NON HA PIÙ VALORI PREDEFINITI, ED È IL PUNTO.** Prima erano
 * `(PREZZO_MESE, PREZZO_ANNO)`, e il paywall la chiamava **senza argomenti**
 * mentre mostrava il prezzo promozionale: confrontava 5,90 con 79 e scriveva
 * «2 mesi in regalo» su una coppia che non esiste in nessun listino. Con tre
 * fasi quel difetto si moltiplicherebbe per tre. Adesso chi chiama deve dire
 * DI QUALE COPPIA sta parlando, e se se ne dimentica non compila.
 */
export const mesiRegalati = (meseEuro: number, annoEuro: number): number =>
  mesiRegalatiCent(Math.round(meseEuro * 100), Math.round(annoEuro * 100));

/** Di quanto siamo sotto Canva. Il perché del numero scelto sta in `listino.ts`. */
export const scontoSuCanva = (
  nostroEuro = PREZZO_ANNO,
  loroEuro = CANVA_PRO_ANNO,
): number => scontoCent(Math.round(nostroEuro * 100), Math.round(loroEuro * 100));

/**
 * Lo stato della promozione dei primi 500.
 *
 * ⚠️ **LA FORMA È CAMBIATA**, e la vecchia era sbagliata: `prezzo: number`, uno
 * scalare mensile. Non poteva esprimere «5,90 al mese **oppure** 59 all'anno»,
 * cioè metà dell'offerta di lancio, e infatti i 59 non li mostrava nessuno.
 * Adesso porta tutti e due i prezzi, in centesimi, già scelti fra promozione e
 * listino ordinario.
 *
 * `presi` arriva da fuori — è un conto vero sul database, non un numero
 * inventato che scende da solo.
 */
export interface StatoPromo {
  attiva: boolean;
  rimasti: number;
  /** Quanto paga chi si iscrive ADESSO, in centesimi. */
  mensileCent: number;
  annualeCent: number;
}

export const statoPromo = (presi: number, posti = POSTI): StatoPromo => {
  const usati = Number.isFinite(presi) ? Math.max(0, Math.floor(presi)) : posti;
  const rimasti = Math.max(0, posti - usati);
  const fascia = rimasti > 0 ? LISTINO.pro.primi500 : LISTINO.pro.primoAnno;
  return {
    attiva: rimasti > 0,
    rimasti,
    mensileCent: fascia.mensile,
    annualeCent: fascia.annuale,
  };
};

// ── COSA C'È DENTRO OGNI PIANO ───────────────────────────────────────────────

/**
 * Cosa c'è nel Pro. Una riga per cosa, e nessuna che non sia vera.
 *
 * ── RISCRITTA IL 5/8, E IL MOTIVO VALE PIÙ DELL'ELENCO ──
 * Marco ha chiesto «cosa promettiamo?». Cercando nel codice DOVE qualcosa è
 * davvero riservato agli abbonati si trova **un punto solo** — i modelli
 * `isPro` — e quel punto non era in questa lista. Le sei righe che c'erano
 * vendevano cose che avevano già tutti: «senza limite giornaliero» (un tetto
 * giornaliero non è mai esistito), «esportazione senza filigrana» (nessun
 * paywall sul menu Scarica), «rimozione dello sfondo» (gratis, e la lista dei
 * gratis lo dichiara trenta righe più sotto).
 *
 * ⚠️ **«— in arrivo» NON È UN ORPELLO**: distingue ciò che il Pro dà OGGI da
 * ciò che è in lavorazione. Senza quel suffisso una promessa futura si legge
 * come una funzione presente. Quando una arriva, si toglie il suffisso.
 *
 * ⚠️ **I NUMERI DELLE QUOTE SONO SCRITTI A MANO, E NON È UNA SVISTA.** La prima
 * stesura importava `KIT_PER_PIANO` da `features/brand`: misurato **+1.245
 * byte** sul pacchetto iniziale dell'editor, build rossa, perché quell'import
 * trascina il listino in un chunk condiviso. A legare i due posti è
 * `tests/prezzi-verita.test.ts`, che importa entrambi — cosa che un test può
 * fare — e diventa rosso se divergono.
 */
export const COSA_C_E_NEL_PRO = [
  "I modelli riservati agli abbonati: i più elaborati, quelli che non trovi nel catalogo libero",
  "Fino a 5 Brand Kit: un'identità per ogni marchio su cui lavori (con l'account gratuito ne hai uno)",
  "25 GB di spazio, cinquanta volte il piano gratuito",
  // La riga che la voce 88 esisteva per aggiungere: fino all'8/8 il Pro NON
  // offriva piu' AI del gratis — stesso limite per tutti — quindi la pagina
  // gli attribuiva un vantaggio che il codice non dava.
  "400 operazioni AI al mese invece di 40: dieci volte tanto",
  "Le immagini che generi restano tue, invece di perdersi chiudendo la pagina — in arrivo",
  "Bacheche condivise con il tuo team, con ruoli e avvisi — in arrivo",
  "Studio Video completo: sottotitoli automatici, velocità, musica — in arrivo",
] as const;

/** Cosa aggiunge l'Ultra sopra il Pro. Solo ciò che il Pro non ha. */
export const COSA_C_E_NELL_ULTRA = [
  "Tutto quello che c'è nel Pro, senza eccezioni",
  "Fino a 15 Brand Kit: il massimo che il sistema consente, a chiunque",
  "1.500 operazioni AI al mese: quasi quattro volte il Pro",
  "Canzoni con voce: 30 al mese, più 10 di bonus se finisci le prime — in arrivo",
  "100 GB di spazio: circa centomila foto compresse",
  "Le novità in prova per primo, prima che escano per tutti",
] as const;

/**
 * Cosa resta gratis. Dirlo è la cosa che ci distingue davvero.
 *
 * Ogni voce qui dentro corrisponde a una riga della tabella in
 * `/immaginia-vs-canva`: se una delle due cambia, l'altra va guardata.
 */
export const COSA_RESTA_GRATIS = [
  "L'editor completo, senza limiti di progetti",
  "Ridimensionare un disegno in tutti i formati",
  "Un Brand Kit: colori, font e logo sempre pronti",
  "500 MB di spazio per i tuoi progetti",
  // ⚠️ QUESTA RIGA NE SOSTITUISCE DUE, ED ERANO TUTTE E DUE FALSE (voce 88, 8/8).
  // «Generare immagini con l'AI, fino a 8 al minuto»: il codice ne dava 8 ogni
  // QUINDICI minuti — quindici volte meno di quanto promesso, su una pagina che
  // vende. E «rimuovere lo sfondo, quante volte vuoi» lo sarebbe diventata
  // l'8/8, perche' da quel giorno lo sfondo consuma la stessa quota.
  // ⚠️ Il numero e' SCRITTO A MANO come gli altri di questo file, e non e' una
  // svista: `QUOTE` qui e' **ri-esportato, non importato**, quindi non esiste
  // nello scope — e importarlo davvero costa byte sul pacchetto dell'editor
  // (misurato: +1.245 con `KIT_PER_PIANO`). A legare i due posti c'e'
  // `tests/prezzi-verita.test.ts`, che importa entrambi e diventa rosso se
  // divergono: e' la stessa rete gia' usata per lo spazio e i Brand Kit.
  "Rimuovere lo sfondo, generare immagini e usare la gomma magica: 40 operazioni al mese",
  "Sottotitoli automatici ai video, con l'audio che non lascia il tuo computer",
  "Il Controllo qualità, che ti avvisa prima che tu stampi male",
  "Tutti i modelli e tutti i font, senza filigrana sull'esportazione",
  "Il profilo pubblico e la galleria della community",
] as const;
