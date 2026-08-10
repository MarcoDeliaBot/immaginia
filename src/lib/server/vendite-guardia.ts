// ─────────────────────────────────────────────────────────────────────────────
// CHI PUÒ APRIRE LA CASSA — E LO DECIDE IL SERVER (10/8)
//
// ── IL BUCO CHE QUESTO FILE CHIUDE ──
// ⚠️ Fino a oggi `POST /api/subscriptions/checkout` **non guardava affatto**
// l'interruttore del lancio: lo guardava soltanto la pagina `/acquista`. Cioè
// la protezione stava nella grafica, e la grafica non è una protezione —
// bastava una richiesta scritta a mano da un account qualunque per farsi aprire
// una sessione di pagamento **live** mentre il sito dichiarava «non si può
// comprare nulla». Nessuno l'ha fatto perché nessuno lo sapeva; è esattamente
// il tipo di difetto che si scopre il giorno in cui qualcuno lo prova.
//
// ── COME SI VERIFICA CHI SEI ──
// Il ruolo si legge **dal database**, per l'identificativo che sta nella
// sessione firmata (`getAdminRole`). Non da un parametro nell'indirizzo, non da
// un'intestazione, non da un campo del corpo, non da un cookie che il browser
// può riscrivere: tutte cose che chi sta dall'altra parte controlla.
//
// ⚠️ E **NON** si accetta la chiave `ADMIN_SETUP_KEY`, che altrove va benissimo.
// Qui la porta si apre su una cassa **viva**, e una chiave è un segreto che
// viaggia in un'intestazione: se finisce in un registro o in una cronologia,
// apre. Il ruolo sul database non viaggia da nessuna parte. Per il collaudo la
// chiave non serve — Marco entra con la sua sessione — quindi toglierla non
// costa niente e chiude una strada.
//
// ── PERCHÉ UNA FUNZIONE E NON UN `if` NELLA ROTTA ──
// Perché la stessa decisione la devono prendere **due** superfici: la rotta che
// crea la sessione e la pagina che mostra il modulo d'ordine. Scritta due volte,
// prima o poi dicono due cose diverse — e la volta che diverge è quella in cui
// la pagina dice di no e la cassa dice di sì.
// ─────────────────────────────────────────────────────────────────────────────
import {
  ULTRA_ACQUISTABILE,
  pianiVendibili,
  type ModalitaVendite,
  type Piano,
} from "@/features/prezzi/listino";

/** Perché la cassa è chiusa. Ogni motivo ha un messaggio suo: vedi la rotta. */
export type MotivoRifiuto =
  /** Le vendite sono spente per tutti. */
  | "spente"
  /** Siamo in collaudo e chi bussa non è l'amministratore. */
  | "solo-collaudo"
  /** Il piano non è in vendita (oggi: l'Ultra, sempre). */
  | "piano-non-vendibile";

export type EsitoVendita =
  | { ok: true; modo: ModalitaVendite }
  | { ok: false; motivo: MotivoRifiuto; modo: ModalitaVendite };

/**
 * La regola, **pura**: dato lo stato del mondo, si può comprare o no.
 *
 * Separata dalla lettura del database di proposito — così le prove possono
 * girarla su tutte e nove le combinazioni (tre modalità × tre tipi di persona)
 * senza un server e senza un database. È la parte che, sbagliata, non dà
 * nessun errore: apre e basta.
 */
export const puoAprireLaCassa = (opts: {
  modo: ModalitaVendite;
  piano: Piano;
  /** Il ruolo **letto dal database**, non quello dichiarato da chi chiede. */
  ruolo: string | null;
}): EsitoVendita => {
  const { modo, piano, ruolo } = opts;

  // ⛔ Prima di tutto il resto: un piano che non vendiamo non lo vendiamo in
  // nessuna modalità, nemmeno a chi ha i permessi. L'Ultra è escluso per
  // decisione di prodotto, non per prudenza tecnica — e un amministratore che
  // per sbaglio aprisse una sessione Ultra creerebbe un abbonamento vero a una
  // promessa che non possiamo mantenere.
  if (!pianiVendibili(modo).includes(piano)) {
    return { ok: false, motivo: modo === "spente" ? "spente" : "piano-non-vendibile", modo };
  }

  if (modo === "aperte") return { ok: true, modo };

  if (modo === "collaudo") {
    // ⚠️ Solo `superuser`. Non `admin`: il collaudo apre una cassa **live**, e
    // «il mio account amministratore» sono le parole di Marco — il superuser è
    // l'unico ruolo che la migrazione assegna a lui e a nessun altro.
    return ruolo === "superuser"
      ? { ok: true, modo }
      : { ok: false, motivo: "solo-collaudo", modo };
  }

  return { ok: false, motivo: "spente", modo };
};

/**
 * La stessa regola, letta dal mondo vero: ruolo dal database, modalità dal
 * codice. `undefined` come utente = **anonimo**, e non è un caso speciale: un
 * anonimo non ha ruolo, quindi cade nel ramo di tutti gli altri.
 */
export const venditaConsentitaA = async (
  userId: string | null | undefined,
  piano: Piano,
  /**
   * La modalità. Se non arriva, la si legge dall'ambiente.
   *
   * ⚠️ La lettura è un `import()` **dentro** la funzione, non in cima al file, e
   * non è un vezzo: `modalita-vendite.ts` comincia con `import "server-only"`,
   * che è la riga che impedisce a un componente del browser di tirarselo
   * dietro — e che, importata in cima, renderebbe questo file **impossibile da
   * provare** (`Cannot find module 'server-only'`, misurato). È la stessa
   * trappola già documentata in `listino-prezzi.ts`. Così la regola resta
   * provabile e la barriera resta in piedi.
   */
  modo?: ModalitaVendite,
): Promise<EsitoVendita> => {
  const attuale =
    modo ?? (await import("@/lib/server/modalita-vendite")).modalitaVendite();
  // Nessuna lettura inutile: se la modalità non dipende dal ruolo, non si
  // interroga il database. In `aperte` e in `spente` la risposta è la stessa
  // per tutti, e una query in meno su una rotta di pagamento è una cosa in meno
  // che può fallire.
  if (attuale !== "collaudo") return puoAprireLaCassa({ modo: attuale, piano, ruolo: null });
  if (!userId) return puoAprireLaCassa({ modo: attuale, piano, ruolo: null });

  const { ruoloDiUtente } = await import("@/lib/server/ruolo-utente");
  return puoAprireLaCassa({ modo: attuale, piano, ruolo: await ruoloDiUtente(userId) });
};

/** Quello che si dice a chi bussa. Mai «riprova», che non serve a niente. */
export const messaggioRifiuto = (motivo: MotivoRifiuto): string =>
  motivo === "solo-collaudo"
    ? "I pagamenti sono in collaudo: oggi può comprare solo l'amministratore."
    : motivo === "piano-non-vendibile"
      ? "Questo piano non è ancora acquistabile."
      : "I piani a pagamento non sono ancora attivi: oggi non si può comprare nulla.";

export { ULTRA_ACQUISTABILE };
