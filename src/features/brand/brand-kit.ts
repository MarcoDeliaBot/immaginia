// ─────────────────────────────────────────────────────────────────────────────
// BRAND KIT — la logica, senza browser e senza database (28/7, blocco 1c).
//
// Marco l'ha chiesto tre volte come voce di menu, e per tre volte ho risposto
// che dietro non c'era niente: un menu che porta a una pagina vuota insegna a
// non fidarsi del menu. Questo è il «dietro».
//
// ── CHE COS'È, E CHE COSA NON È ──
// È un posto dove tenere **logo, colori, caratteri e contatti** e ritrovarli
// mentre si disegna. Non è un sistema di identità visiva con regole, varianti e
// approvazioni: quella roba serve a chi ha un ufficio marketing, e chi usa
// Immaginia di solito è una persona sola che rifà lo stesso volantino ogni mese
// e ogni volta ricerca «che rosso avevo usato?».
//
// ── PERCHÉ UN SOLO KIT PER PERSONA ──
// Il multi-brand (agenzia con dieci clienti) è una richiesta vera, ma è anche
// il modo più rapido per rendere questa pagina un gestionale: selettore di
// contesto, kit attivo, cosa succede ai progetti quando cambi kit. Un kit solo
// non chiude quella porta — `brand_kit` ha `userId` come chiave, e diventare
// `(userId, kitId)` è una migrazione, non una riscrittura.
//
// ── LE REGOLE SUI COLORI, E PERCHÉ SONO QUESTE ──
// · **Massimo otto.** Una tavolozza di venti non è una tavolozza: è la
//   cronologia dei colori provati. Otto è quanto ne sta in una riga sola nel
//   selettore dell'editor, che è il posto dove servono davvero.
// · **Normalizzati a `#rrggbb` minuscolo.** Senza, `#FFF`, `#ffffff` e
//   `rgb(255,255,255)` sarebbero tre colori diversi nella stessa fila.
// · **Niente doppioni.** Due pallini identici affiancati sembrano un errore di
//   disegno, e chi li vede prova a capire la differenza che non c'è.
// ─────────────────────────────────────────────────────────────────────────────

import { normalizzaTavolozza } from "./brand-colors";

export { MAX_COLORI, normalizzaColore, normalizzaTavolozza } from "./brand-colors";

export interface BrandKit {
  nome: string;
  logoUrl: string | null;
  colori: string[];
  fontTitoli: string | null;
  fontTesto: string | null;
  email: string | null;
  telefono: string | null;
  sito: string | null;
}

export const KIT_VUOTO: BrandKit = {
  nome: "",
  logoUrl: null,
  colori: [],
  fontTitoli: null,
  fontTesto: null,
  email: null,
  telefono: null,
  sito: null,
};

/**
 * Porta un colore alla forma `#rrggbb`, o torna `null` se non è un colore.
 *
 * Accetta ciò che una persona incolla davvero: con o senza cancelletto, a tre
 * o sei cifre, maiuscolo o minuscolo, e `rgb(...)` — che è la forma che esce
 * dal selettore dell'editor e dagli strumenti di sistema.
 */


/** Un contatto vuoto è `null`, non stringa vuota: «non l'ho messo» ≠ «è vuoto». */
const testoOpzionale = (valore: unknown, max: number): string | null => {
  if (typeof valore !== "string") return null;
  const pulito = valore.trim().slice(0, max);
  return pulito ? pulito : null;
};

/**
 * Prende quello che arriva dal modulo o dal database e ne fa un kit valido.
 * Non lancia mai: una riga rovinata nel database deve dare un kit vuoto, non
 * una pagina che non si apre.
 */
export const normalizzaKit = (grezzo: unknown): BrandKit => {
  const o = (grezzo ?? {}) as Record<string, unknown>;
  return {
    nome: testoOpzionale(o.nome, 60) ?? "",
    logoUrl: testoOpzionale(o.logoUrl, 600),
    colori: normalizzaTavolozza(o.colori),
    fontTitoli: testoOpzionale(o.fontTitoli, 60),
    fontTesto: testoOpzionale(o.fontTesto, 60),
    email: testoOpzionale(o.email, 120),
    telefono: testoOpzionale(o.telefono, 40),
    sito: testoOpzionale(o.sito, 200),
  };
};

/**
 * Un kit «non c'è ancora» se è completamente vuoto. Serve alla pagina per
 * decidere fra il modulo pieno e l'invito iniziale, e all'editor per NON
 * mostrare una fila di colori vuota che sembrerebbe un guasto.
 */
export const kitVuoto = (kit: BrandKit): boolean =>
  !kit.nome &&
  !kit.logoUrl &&
  kit.colori.length === 0 &&
  !kit.fontTitoli &&
  !kit.fontTesto &&
  !kit.email &&
  !kit.telefono &&
  !kit.sito;

/**
 * Quanto è completo, da 0 a 100. Serve a dire a chi arriva **che cosa manca**,
 * invece di mostrargli un modulo vuoto e lasciarlo indovinare.
 *
 * I pesi non sono uguali di proposito: i colori sono la ragione per cui questa
 * pagina esiste — sono quelli che si ricercano ogni volta — mentre il telefono
 * è comodo e basta.
 */
export const completezza = (kit: BrandKit): number => {
  const voci: [boolean, number][] = [
    [kit.colori.length > 0, 30],
    [!!kit.logoUrl, 20],
    [!!kit.fontTitoli || !!kit.fontTesto, 20],
    [!!kit.nome, 10],
    [!!kit.email || !!kit.telefono || !!kit.sito, 20],
  ];
  return voci.reduce((somma, [fatto, peso]) => somma + (fatto ? peso : 0), 0);
};

/** La riga del database (colonne testo) → kit. `colori` è JSON, e può essere rotto. */
export const daRiga = (riga: Record<string, unknown> | null | undefined): BrandKit => {
  if (!riga) return { ...KIT_VUOTO };
  let colori: unknown = [];
  try {
    colori = typeof riga.colors === "string" ? JSON.parse(riga.colors) : [];
  } catch {
    colori = [];
  }
  return normalizzaKit({
    nome: riga.name,
    logoUrl: riga.logoUrl,
    colori,
    fontTitoli: riga.fontHeading,
    fontTesto: riga.fontBody,
    email: riga.contactEmail,
    telefono: riga.contactPhone,
    sito: riga.contactSite,
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// PIÙ DI UN KIT A TESTA (30/7 — voce «multi-brand» della coda)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Il tetto TECNICO, uguale per tutti: nessuno può superarlo, nemmeno pagando.
 *
 * Un tetto serve, e questo è alto abbastanza da non dare fastidio a nessuno:
 * chi lavora su marchi diversi ne ha tre o quattro, non venti. Senza limite,
 * l'elenco diventa un modo per riempire la tabella.
 *
 * ⚠️ **Non è il limite commerciale**: quello sta in `KIT_PER_PIANO` qui sotto.
 * Tenerli separati è ciò che permette di alzare il piano Ultra senza aprire la
 * porta a chi vuole riempire il database.
 */
export const MAX_KIT = 15;

/**
 * Quanti Brand Kit dà ogni piano (Marco, 5/8).
 *
 * ── PERCHÉ ESISTE, E CHE COSA CAMBIA ──
 * Fino al 5/8 il multi-brand era di tutti: la pagina prezzi lo vendeva come
 * funzione del Pro mentre il codice non lo limitava a nessuno. Marco ha deciso
 * la scala — **uno gratis, cinque col Pro, il massimo con l'Ultra** — e da qui
 * discende sia il tetto vero sia la riga che si legge sul listino.
 *
 * ⚠️ **L'ULTRA È IL TETTO TECNICO, NON «ILLIMITATO», E LA DIFFERENZA VA DETTA.**
 * Marco aveva detto «illimitato»; il tetto qui sopra esiste dal principio e vale
 * per chiunque. Scrivere «illimitato» sul listino mentre un tetto c'è sarebbe
 * esattamente la classe di frase che questo lavoro sta togliendo dalla pagina —
 * quindi il listino dice il numero, che è la verità ed è più di quanti ne usi
 * una persona vera.
 *
 * ⚠️ **Alzato da 12 a 15 il 5/8, su domanda di Marco («si può spostare a 15?»).**
 * Verificato prima di rispondere che dodici non era un vincolo ma un numero
 * scelto: le uniche dipendenze sono quattro `.limit(MAX_KIT)`, che leggono tre
 * righe in più, e nessun tetto sul payload di `/api/brand`. Il listino NON
 * importa questa costante — costerebbe 1.245 byte al pacchetto dell'editor,
 * misurati — quindi scrive il numero a mano, e a tenerli allineati è
 * `tests/prezzi-verita.test.ts`, che li importa entrambi.
 *
 * ⚠️ **Il limite NON cancella niente.** Chi ha più kit di quanti il suo piano
 * ne dia — succederà a molti il giorno in cui la beta si chiude, perché oggi
 * tutti risultano abbonati — se li tiene e continua a leggerli: quello che
 * viene rifiutato è **il prossimo**. Distruggere il lavoro di qualcuno per una
 * decisione di prezzo non è un limite, è una punizione.
 */
export const KIT_PER_PIANO = {
  gratis: 1,
  pro: 5,
  ultra: MAX_KIT,
} as const;

/** Quanti kit spettano a un piano. Sconosciuto = il minimo, mai il massimo. */
export const kitDelPiano = (piano: string | null | undefined): number =>
  KIT_PER_PIANO[piano as keyof typeof KIT_PER_PIANO] ?? KIT_PER_PIANO.gratis;

/**
 * Quale kit vince quando l'editor chiede «i colori del brand».
 *
 * ── PERCHÉ NON BASTA «IL PRIMO» ──
 * Con più kit, prendere il primo che torna dal database vuol dire prendere
 * quello che Postgres restituisce per primo — cioè uno a caso, che cambia. I
 * colori del selettore cambierebbero da soli fra una sessione e l'altra, e
 * nessuno capirebbe perché.
 *
 * L'ordine è dichiarato: il kit marcato **attivo**; se nessuno lo è (può
 * succedere solo cancellando l'attivo), il più recente; se non c'è nemmeno una
 * data, il primo. Torna `null` su un elenco vuoto — «non lo so» è una risposta.
 */
export const scegliAttivo = <T extends Record<string, unknown>>(
  righe: T[] | null | undefined,
): T | null => {
  if (!Array.isArray(righe) || !righe.length) return null;
  const marcato = righe.find((r) => r?.attivo === true);
  if (marcato) return marcato;
  const conData = righe
    .filter((r) => r?.updatedAt)
    .sort((a, b) => +new Date(String(b.updatedAt)) - +new Date(String(a.updatedAt)));
  return conData[0] ?? righe[0];
};

/**
 * Si può aggiungerne un altro?
 *
 * Separata perché la risposta va data **prima** di aprire un modulo: far
 * riempire un kit e poi rifiutarlo al salvataggio è il modo più fastidioso di
 * comunicare un limite.
 */
export const puoAggiungere = (quanti: number, max: number = MAX_KIT): boolean =>
  quanti < max;
