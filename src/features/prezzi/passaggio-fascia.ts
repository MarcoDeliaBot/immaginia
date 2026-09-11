import { type Ambiente, risolviPrezzoIn } from "@/features/prezzi/listino-prezzi";
import type { FasePro, Periodicita, Piano } from "@/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// IL RINCARO DOPO DODICI MESI, DECISO QUI E BASTA (8/8, blocco 4)
//
// ── COSA DEVE SUCCEDERE ──
// Dal cliente 501 in poi il Pro costa 7,90 al mese (o 79 all'anno) **per i primi
// dodici mesi**, e poi 8,90 (o 89). Sono due prezzi diversi su Stripe, e Stripe
// **non passa dall'uno all'altro da solo**: senza qualcuno che glielo dica, i
// due prezzi di rinnovo non li userebbe mai nessuno e il rincaro annunciato non
// avverrebbe. Non è un dettaglio di configurazione: è metà della decisione
// commerciale che sta scritta sulla pagina dei prezzi.
//
// ── PERCHÉ LA DECISIONE STA IN UN FILE PURO ──
// La chiamata a Stripe è tre righe; la parte in cui si sbaglia è **quali** fasi
// programmare, e per chi. Qui non si parla con nessuno: si ricevono l'ambiente e
// la fascia comprata, e si torna il programma — o `null`, che vuol dire «questo
// abbonamento non deve cambiare prezzo mai».
//
// Così le tre regole che contano hanno delle prove vere, invece di vivere dentro
// un `if` in mezzo a un webhook che nessun test può eseguire:
//
//   1. **I primi 500 non cambiano mai.** «Chi entra a 5,90 lo tiene per sempre»
//      è una promessa contrattuale: programmargli un rincaro sarebbe
//      esattamente l'inadempimento che quella frase esclude.
//   2. **L'Ultra non cambia mai.** Non ha aumenti programmati, e la pagina dei
//      prezzi lo dice.
//   3. **Chi è già al prezzo di rinnovo non cambia**: è già arrivato.
//
// ── LA DURATA È IN GIRI DI FATTURAZIONE, NON IN MESI ──
// Dodici mesi su un piano mensile sono dodici fatture; su un piano annuale sono
// **una**. Contarli in mesi su entrambi darebbe a chi paga l'annuale dodici anni
// al prezzo scontato — che è lo stesso errore, con un altro vestito, del premio
// in mesi applicato a una fattura annuale.
// ─────────────────────────────────────────────────────────────────────────────

/** Una fase del programma: quale prezzo, e per quanti giri di fatturazione. */
export interface FaseProgrammata {
  priceId: string;
  /** Quanti rinnovi dura. Assente sull'ultima fase: quella non finisce. */
  giri?: number;
}

export interface ProgrammaPrezzo {
  /** Prima il prezzo scontato, poi quello di rinnovo. Sempre due. */
  fasi: [FaseProgrammata, FaseProgrammata];
  /** Per i messaggi e per le prove: quanti giri dura la prima fase. */
  giriPrimaFase: number;
}

/**
 * Quanti giri di fatturazione durano dodici mesi, per questa periodicità.
 *
 * ⚠️ Dodici, non uno, non «12 mesi»: Stripe conta le **iterazioni**, cioè i
 * rinnovi. Su un piano annuale una iterazione è già un anno.
 */
export const giriPerUnAnno = (periodicita: Periodicita): number =>
  periodicita === "mensile" ? 12 : 1;

/**
 * Che programma di prezzo serve a questo abbonamento — o `null` se nessuno.
 *
 * `null` non è un errore: è la risposta giusta per i primi 500, per l'Ultra e
 * per chi è già al prezzo di rinnovo. Chi chiama non deve programmare niente.
 *
 * ⚠️ Torna `null` **anche** se uno dei due prezzi non è configurato, e con
 * questo verso: meglio lasciare qualcuno sul prezzo scontato più a lungo del
 * dovuto che programmargli un rincaro verso un prezzo che non esiste. Fra i due
 * sbagli, solo il primo non fa arrabbiare nessuno.
 */
export const programmaDopoIlPrimoAnno = (
  env: Ambiente,
  fascia: { piano: Piano; periodicita: Periodicita; fase: FasePro },
  // VOCE 100 (lettera 222): i giri RESTANTI del primo anno, per chi riattiva
  // a orologio già partito. Assente → i dodici di sempre.
  giri?: number,
): ProgrammaPrezzo | null => {
  if (fascia.piano !== "pro") return null;
  if (fascia.fase !== "primoAnno") return null;

  const primoAnno = risolviPrezzoIn(env, "pro", fascia.periodicita, "primoAnno");
  const rinnovo = risolviPrezzoIn(env, "pro", fascia.periodicita, "rinnovo");
  if (!primoAnno || !rinnovo) return null;

  // ⚠️ Se per un errore di configurazione i due prezzi fossero lo stesso, il
  // programma non servirebbe a niente e aggiungerebbe solo un oggetto in più da
  // mantenere su Stripe. `prezziDuplicatiIn` lo segnala già altrove; qui si
  // evita di costruirci sopra.
  if (primoAnno.priceId === rinnovo.priceId) return null;

  const durata = giri ?? giriPerUnAnno(fascia.periodicita);
  return {
    fasi: [{ priceId: primoAnno.priceId, giri: durata }, { priceId: rinnovo.priceId }],
    giriPrimaFase: durata,
  };
};

/**
 * Quanto costerà dal tredicesimo mese, in centesimi — o `null` se non cambia.
 *
 * ⚠️ Serve alla conferma d'ordine, e passa **dalla stessa funzione** che decide
 * il programma su Stripe invece di ricontrollare le fasce per conto suo. Non è
 * eleganza: è l'unico modo di garantire che le due cose non divergano mai. Le
 * due bugie possibili sono simmetriche e costano entrambe —
 *  · annunciare un rincaro che poi non viene programmato è una cifra scritta in
 *    un documento contrattuale e mai applicata;
 *  · programmarne uno senza averlo annunciato è un aumento di prezzo che il
 *    cliente non ha accettato, e l'art. 49 comma 5 del Codice del Consumo dice
 *    che le informazioni date formano parte integrante del contratto.
 * Con questa derivazione, se una delle due condizioni cade cadono tutte e due.
 */
export const prezzoDopoUnAnno = (
  env: Ambiente,
  fascia: { piano: Piano; periodicita: Periodicita; fase: FasePro },
): number | null => {
  if (!programmaDopoIlPrimoAnno(env, fascia)) return null;
  return risolviPrezzoIn(env, "pro", fascia.periodicita, "rinnovo")?.centesimi ?? null;
};
