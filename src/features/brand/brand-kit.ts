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
 * Quanti kit può avere una persona.
 *
 * Un tetto serve, e questo è alto abbastanza da non dare fastidio a nessuno:
 * chi lavora su marchi diversi ne ha tre o quattro, non venti. Senza limite,
 * l'elenco diventa un modo per riempire la tabella.
 */
export const MAX_KIT = 12;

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
export const puoAggiungere = (quanti: number): boolean => quanti < MAX_KIT;
