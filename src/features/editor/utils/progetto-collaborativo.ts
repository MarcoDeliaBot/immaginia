// ─────────────────────────────────────────────────────────────────────────────
// VOCE 134 — LA CONVERGENZA DEL PROGETTO, GENERALIZZATA DAL LIBRO (voce 151).
//
// Questo modulo è `libro-collaborativo.ts` portato dagli oggetti di un libro
// (pagina, tre campi fissi) agli oggetti del canvas (id qualunque, campi
// qualunque: left, top, angle, fill, text… più tre operazioni speciali —
// crea, elimina, ordina — che sono campi anch'esse). Le tre risposte
// difficili NON cambiano, si riusano:
//  · per ogni oggetto e ogni campo vince l'operazione con (clock, autore)
//    più alto, con l'id come spareggio finale — mai una moneta in aria;
//  · la granularità è PER CAMPO: chi sposta e chi colora lo stesso oggetto
//    sopravvivono entrambi, il conflitto vero esiste solo sullo stesso campo;
//  · i permessi si respingono ALLA FONTE (`applica`): un'operazione di chi
//    non può scrivere non entra nella storia, quindi non può vincere una
//    fusione dopo una riconnessione.
//
// Il modulo è PURO: non sa da dove arrivano le operazioni. Che arrivino da un
// sondaggio ogni 2-3 secondi (tappa A) o un domani da un WebSocket (tappa B),
// `fondi()` produce lo stesso risultato — è ciò che rende le due tappe una
// cosa sola.
//
// ⚠️ Gotcha noto: sugli oggetti Fabric il campo `name` è riservato — gli
// identificativi leggibili stanno in `label`. Qui `oggetto` è l'id
// dell'oggetto, mai il suo nome.
// ─────────────────────────────────────────────────────────────────────────────

import { can, type ProjectRole } from "@/lib/project-workflow";

/** I ruoli sono quelli GIÀ scritti in `project-workflow.ts` (owner/approver/
 *  editor/commenter): qui non se ne inventa un sistema parallelo. */
export type RuoloProgetto = ProjectRole;

/** I tre campi speciali: nascere, morire, cambiare piano. Il resto sono
 *  proprietà dell'oggetto Fabric (left, top, angle, fill, text, …). */
export const CAMPO_CREA = "crea";
export const CAMPO_ELIMINA = "elimina";
export const CAMPO_ORDINA = "ordina";

/** Un'operazione: la marca del tempo è LOGICA, non da muro. */
export interface OperazioneProgetto {
  readonly id: string;
  readonly autore: string;
  readonly clock: number;
  /** L'id dell'oggetto Fabric (il nome utente sta in `label`, non qui). */
  readonly oggetto: string;
  readonly campo: string;
  /** Un valore serializzabile in JSON: numero, stringa, oggetto Fabric intero per `crea`. */
  readonly valore: unknown;
}

/** Un registro «ultima scrittura vince»: il valore, e chi l'ha scritto con che orologio. */
export interface RegistroCampo {
  readonly valore: unknown;
  readonly clock: number;
  readonly autore: string;
}

export interface OggettoProgetto {
  readonly campi: Readonly<Record<string, RegistroCampo>>;
}

export interface StatoProgetto {
  /** La storia è l'insieme delle operazioni: fondersi è fare l'UNIONE, e l'unione non perde mai. */
  readonly operazioni: readonly OperazioneProgetto[];
  readonly oggetti: Readonly<Record<string, OggettoProgetto>>;
}

export const PROGETTO_VUOTO: StatoProgetto = { operazioni: [], oggetti: {} };

// ── La pagina dentro la chiave (voce 229, seconda metà) ──────────────────────
//
// La stanza della collaborazione è il PROGETTO (i permessi, il registro, il
// cursore), ma gli oggetti vivono su UNA pagina: un'operazione che non dice
// quale pagina tocca è ambigua, e l'ambiguità materializzava gli oggetti
// della pagina 1 sulla pagina 2. La pagina viaggia DENTRO la chiave
// (`p::<pagina>::<oggetto>`): nessuna colonna nuova sul server, nessuna
// migrazione — per il registro è una stringa opaca come prima.
//
// Le operazioni VECCHIE (senza prefisso) restano leggibili: `spaccaChiave`
// le riconosce (pagina null) e chi le applica le attribuisce alla prima
// pagina del progetto — che per i progetti a pagina singola, cioè tutti
// quelli della prima metà della 229, è l'unica lettura possibile e identica
// a prima. Il prefisso `p::` non collide con gli id veri: gli oggetti
// dell'editor nascono `obj_<uuid>` (object-id.ts).

export const chiaveDiPagina = (pagina: string, oggetto: string): string =>
  `p::${pagina}::${oggetto}`;

export interface ChiaveSpaccata {
  /** null = operazione vecchia, senza pagina: si attribuisce alla prima. */
  readonly pagina: string | null;
  readonly oggetto: string;
}

export const spaccaChiave = (chiave: string): ChiaveSpaccata => {
  if (chiave.startsWith("p::")) {
    const fine = chiave.indexOf("::", 3);
    if (fine > 3) return { pagina: chiave.slice(3, fine), oggetto: chiave.slice(fine + 2) };
  }
  return { pagina: null, oggetto: chiave };
};

// ── I permessi: il ruolo decide se si scrive il disegno ──────────────────────

/** Scrive chi può `edit` secondo i permessi già scritti: owner ed editor.
 *  L'approver approva ma non tocca il canvas; il commenter guarda e commenta. */
export function puoScrivereProgetto(ruolo: RuoloProgetto | null): boolean {
  return can(ruolo, "edit");
}

/**
 * Applica un'operazione a uno stato, SE il ruolo dell'autore glielo permette.
 * Le operazioni di chi non può sono respinte alla fonte: non entrano nella
 * storia, quindi non possono nemmeno vincere una fusione per sbaglio dopo
 * una riconnessione. È lo stesso cancello di `applica()` del libro.
 */
export function applicaProgetto(
  stato: StatoProgetto,
  op: OperazioneProgetto,
  ruoli: Readonly<Record<string, RuoloProgetto>>,
): StatoProgetto {
  const ruolo = ruoli[op.autore] ?? null;
  if (!puoScrivereProgetto(ruolo)) return stato;
  const operazioni = [...stato.operazioni, op];
  return { operazioni, oggetti: ricalcolaProgetto(operazioni) };
}

// ── La fusione: unione di storie, non scelta fra vincitori ───────────────────

/**
 * Fonde due stati: l'UNIONE delle operazioni, senza doppioni, in un ordine
 * DETERMINISTICO — poi lo stato si ricalcola da capo. Due sessioni che si
 * sono scambiate tutto convergono: stessa unione, stesso ordine, stesso
 * disegno. E una riconnessione non perde niente, perché l'unione tiene anche
 * le operazioni che l'altra non ha ancora visto.
 */
export function fondiProgetto(a: StatoProgetto, b: StatoProgetto): StatoProgetto {
  const viste = new Set<string>();
  const operazioni: OperazioneProgetto[] = [];
  for (const op of [...a.operazioni, ...b.operazioni]) {
    if (viste.has(op.id)) continue;
    viste.add(op.id);
    operazioni.push(op);
  }
  operazioni.sort(ordineStabile);
  return { operazioni, oggetti: ricalcolaProgetto(operazioni) };
}

/** Dal più forte al più debole: clock, poi autore, poi id. Mai il caso. */
function ordineStabile(a: OperazioneProgetto, b: OperazioneProgetto): number {
  const perClock = b.clock - a.clock;
  if (perClock !== 0) return perClock;
  const perAutore = a.autore.localeCompare(b.autore);
  if (perAutore !== 0) return perAutore;
  return a.id.localeCompare(b.id);
}

/**
 * Lo stato derivato: per ogni oggetto e ogni campo vince l'operazione con
 * (clock, autore) più alto. `ordinate` va dal più forte al più debole, quindi
 * la PRIMA che arriva su un campo è quella buona e le altre non lo toccano.
 */
export function ricalcolaProgetto(
  operazioni: readonly OperazioneProgetto[],
): StatoProgetto["oggetti"] {
  const oggetti: Record<string, { campi: Record<string, RegistroCampo> }> = {};
  const ordinate = [...operazioni].sort(ordineStabile);
  for (const op of ordinate) {
    const o = (oggetti[op.oggetto] ??= { campi: {} });
    if (op.campo in o.campi) continue;
    o.campi[op.campo] = { valore: op.valore, clock: op.clock, autore: op.autore };
  }
  return oggetti;
}

/**
 * Uno stato da una storia qualunque — anche arrivata dal filo in un ordine
 * qualsiasi, anche con doppioni: viene NORMALIZZATA (unione, ordine stabile)
 * prima di diventare disegno. È la fusione fatta da una parte sola.
 */
export function daOperazioniProgetto(
  operazioni: readonly OperazioneProgetto[],
): StatoProgetto {
  return fondiProgetto(PROGETTO_VUOTO, { operazioni, oggetti: {} });
}

// ── La vista che legge chi apre il progetto ──────────────────────────────────

/**
 * Un oggetto è vivo se qualcuno l'ha creato e nessuna eliminazione più forte
 * l'ha spento: fra `crea` ed `elimina` vince il registro con (clock, autore)
 * più alto, con lo stesso spareggio di tutto il resto. Deterministico anche
 * qui: due sessioni calcolano la stessa vita e la stessa morte.
 */
export function eVivo(stato: StatoProgetto, oggetto: string): boolean {
  const o = stato.oggetti[oggetto];
  if (!o) return false;
  const crea = o.campi[CAMPO_CREA];
  if (!crea) return false;
  const elimina = o.campi[CAMPO_ELIMINA];
  if (!elimina) return true;
  return piuForte(crea, elimina);
}

/** `a` batte `b` con la stessa regola dell'ordine stabile. */
function piuForte(a: RegistroCampo, b: RegistroCampo): boolean {
  if (a.clock !== b.clock) return a.clock > b.clock;
  const perAutore = a.autore.localeCompare(b.autore);
  if (perAutore !== 0) return perAutore < 0;
  return false;
}

export interface VistaOggetto {
  /** Le proprietà correnti (senza i campi speciali). */
  readonly campi: Readonly<Record<string, unknown>>;
  /** Il valore di `crea`: l'oggetto serializzato con cui è nato. */
  readonly base: unknown;
  /** Il piano dell'oggetto, se qualcuno l'ha ordinato. */
  readonly ordine: number | null;
}

/** La vista di un oggetto vivo, o null se non esiste o è stato eliminato. */
export function vistaOggetto(stato: StatoProgetto, oggetto: string): VistaOggetto | null {
  if (!eVivo(stato, oggetto)) return null;
  const o = stato.oggetti[oggetto];
  const campi: Record<string, unknown> = {};
  for (const [campo, registro] of Object.entries(o.campi)) {
    if (campo === CAMPO_CREA || campo === CAMPO_ELIMINA || campo === CAMPO_ORDINA) continue;
    campi[campo] = registro.valore;
  }
  const ordina = o.campi[CAMPO_ORDINA];
  return {
    campi,
    base: o.campi[CAMPO_CREA].valore,
    ordine: typeof ordina?.valore === "number" ? ordina.valore : null,
  };
}

/** Gli id degli oggetti vivi, nell'ordine deterministico dei piani. */
export function oggettiVivi(stato: StatoProgetto): string[] {
  return Object.keys(stato.oggetti)
    .filter((id) => eVivo(stato, id))
    .sort((a, b) => {
      const ordineA = ordineDi(stato, a);
      const ordineB = ordineDi(stato, b);
      if (ordineA !== ordineB) return ordineA - ordineB;
      return a.localeCompare(b);
    });
}

function ordineDi(stato: StatoProgetto, oggetto: string): number {
  const registro = stato.oggetti[oggetto]?.campi[CAMPO_ORDINA];
  return typeof registro?.valore === "number" ? registro.valore : 0;
}

// ── La fotografia del foglio, e il diff che trasforma i gesti in operazioni ──

/** Un oggetto fotografato: le sue proprietà serializzate e il suo piano. */
export interface FotoOggetto {
  readonly campi: Readonly<Record<string, unknown>>;
  readonly indice: number;
}

/** La fotografia del canvas: un oggetto per id. Pura: niente Fabric qui. */
export type FotoCanvas = Readonly<Record<string, FotoOggetto>>;

/** Un cambio locale, pronto a diventare operazione (manca id/autore/clock). */
export interface CambioLocale {
  readonly oggetto: string;
  readonly campo: string;
  readonly valore: unknown;
}

/**
 * Confronta due fotografie e produce i cambi: chi appare è un `crea`, chi
 * sparisce un `elimina`, un campo diverso è un'operazione su quel campo, un
 * piano diverso un `ordina`. È il diff che rende il trasporto indifferente a
 * COME l'utente ha fatto il gesto (trascinamento, pannello, tastiera): si
 * misura l'effetto sul foglio, non l'evento.
 */
export function diffFoto(prima: FotoCanvas, dopo: FotoCanvas): CambioLocale[] {
  const cambi: CambioLocale[] = [];
  for (const [id, adesso] of Object.entries(dopo)) {
    const eri = prima[id];
    if (!eri) {
      cambi.push({ oggetto: id, campo: CAMPO_CREA, valore: adesso.campi });
      if (adesso.indice > 0) cambi.push({ oggetto: id, campo: CAMPO_ORDINA, valore: adesso.indice });
      continue;
    }
    const nomi = new Set([...Object.keys(eri.campi), ...Object.keys(adesso.campi)]);
    for (const nome of nomi) {
      if (nome === "objectId") continue;
      if (JSON.stringify(eri.campi[nome]) !== JSON.stringify(adesso.campi[nome])) {
        cambi.push({ oggetto: id, campo: nome, valore: adesso.campi[nome] ?? null });
      }
    }
    if (eri.indice !== adesso.indice) {
      cambi.push({ oggetto: id, campo: CAMPO_ORDINA, valore: adesso.indice });
    }
  }
  for (const id of Object.keys(prima)) {
    if (!(id in dopo)) cambi.push({ oggetto: id, campo: CAMPO_ELIMINA, valore: true });
  }
  return cambi;
}

// ── L'orologio logico del prossimo gesto ─────────────────────────────────────

/**
 * Il clock della prossima operazione: uno più del massimo mai visto, così un
 * gesto nuovo batte tutto ciò che la sessione conosce — e chi ha visto di
 * più scrive più forte, che è l'unico vantaggio giusto da dare.
 */
export function prossimoClock(stato: StatoProgetto): number {
  let massimo = 0;
  for (const op of stato.operazioni) if (op.clock > massimo) massimo = op.clock;
  return massimo + 1;
}

// ── La riconciliazione delle due memorie all'apertura (voce 229) ─────────────

/**
 * I FANTASMI: vivi per la storia, assenti dalla fotografia salvata.
 *
 * Il progetto ha due memorie — il project.json e la storia delle operazioni —
 * e possono divergere: se un `elimina` si perde per strada ma il json viene
 * salvato senza l'oggetto, la storia lo dice vivo PER SEMPRE, e chi riapre se
 * lo vede rimaterializzare a ogni apertura (la foto di Marco, 26/8).
 *
 * Il criterio: il json salvato dichiara fin dove ha visto la storia
 * (`collabCursore`); la fotografia è quindi PIÙ RECENTE di tutte le operazioni
 * fino a quel cursore. Un oggetto vivo per lo stato complessivo, assente dalla
 * tela appena caricata, e NON tenuto in vita da un'operazione arrivata dopo il
 * salvataggio (`nuove`), è un fantasma: la cancellazione è nel json ma
 * l'operazione si è persa. Chi apre emette l'`elimina` mancante — la sanatura
 * — così anche le altre sessioni convergono, non solo questa.
 *
 * ⚠️ `nuove` decide la vita DA SOLA (`eVivo` sulle sole nuove): un `crea`
 * arrivato dopo il salvataggio è una nascita vera e non si sana; un semplice
 * cambio di campo dopo il salvataggio invece NON riporta in vita — la vita si
 * decide fra `crea` ed `elimina`, come in tutto il nucleo.
 *
 * ⚠️ `dellaTela` (voce 229, seconda metà): la tela che si guarda è UNA
 * pagina, non il progetto — un oggetto di un'altra pagina è legittimamente
 * assente e NON è un fantasma. Senza questo confine la sanatura emetteva
 * `elimina` veri per tutta la pagina 1 quando la si guardava dalla pagina 2:
 * una sessione aperta sulla pagina 1 se li vedeva sparire davanti agli occhi.
 * Assente = nessun confine, comportamento a pagina singola.
 */
export function fantasmiDaSanare(
  stato: StatoProgetto,
  nuoveDopoIlSalvataggio: readonly OperazioneProgetto[],
  presentiSuTela: ReadonlySet<string>,
  dellaTela?: (chiave: string) => boolean,
): string[] {
  const statoNuovo = daOperazioniProgetto(nuoveDopoIlSalvataggio);
  return Object.keys(stato.oggetti).filter(
    (id) =>
      (!dellaTela || dellaTela(id)) &&
      eVivo(stato, id) &&
      !presentiSuTela.has(id) &&
      !eVivo(statoNuovo, id),
  );
}
