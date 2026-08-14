// ─────────────────────────────────────────────────────────────────────────────
// CHI VINCE QUANDO DUE SCRITTURE SI INCONTRANO (2/8)
//
// ── IL DIFETTO CHE CHIUDE ──
// `PATCH /api/projects/:id` non aveva NESSUN controllo di concorrenza: nessun
// confronto su `updatedAt`, nessuna colonna di versione, nessun `If-Match`.
// Chiunque arrivasse per ultimo vinceva, anche portando un documento letto
// un'ora prima — e senza lasciare traccia.
//
// ⚠️ UNA DEDUZIONE CHE IL BROWSER HA SMENTITO, e vale la pena tenerla scritta.
// Avevo concluso dal codice che aprire un progetto lo riscrive sempre:
// `loadFromJSON` inserisce gli oggetti, ogni inserimento emette `object:added`,
// e il gestore chiama `save()` (`hooks/use-canvas-events.ts`). La catena esiste,
// ma la MISURA in browser (3/8) dice zero salvataggi all'apertura: dentro
// `save()` c'è una guardia che si ferma prima di chiamare il salvataggio quando
// il foglio non è ancora a posto. Quindi quel meccanismo NON è dimostrato come
// causa, e non lo si scrive come se lo fosse.
//
// Il difetto vero resta e non dipende da quella deduzione: senza confronto,
// qualunque scrittura tardiva vince su una più recente, in silenzio.
//
// ── ⚠️ IL VINCOLO CHE VIENE PRIMA DI TUTTO ──
// Questa guardia non deve MAI impedire di salvare. Il repository ha già una
// cicatrice su questo: la prima versione della protezione delle immagini
// rifiutava il salvataggio, e Marco «si è ritrovato il progetto di sola
// lettura». Proteggere il lavoro impedendo di lavorare non è protezione.
//
// Perciò il costo massimo di un difetto qui è **un giro di rete in più**, mai
// una modifica persa: il controllo è facoltativo lato server (chi non manda il
// riferimento scrive come prima) e, se scatta su un disegno vero, il client
// riprova con il riferimento aggiornato invece di arrendersi.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Legge il riferimento temporale che il client ha in mano, in millisecondi.
 *
 * ⚠️ TORNA `null` DAVANTI A QUALUNQUE COSA STRANA, e il `null` significa
 * «scrivi senza controllo». È la scelta che rende impossibile a questa
 * funzione di bloccare un salvataggio: se non capisce, si fa da parte.
 */
export const riferimentoInMillisecondi = (
  grezzo: string | number | Date | null | undefined,
): number | null => {
  if (grezzo === null || grezzo === undefined || grezzo === "") return null;
  const data = grezzo instanceof Date ? grezzo : new Date(grezzo);
  const ms = data.getTime();
  return Number.isFinite(ms) ? ms : null;
};

export type AzioneSulConflitto = "abbandona" | "riprova";

/**
 * Che cosa fare quando il server dice «qualcun altro ha scritto».
 *
 * ⚠️ LA DISTINZIONE È TUTTA QUI, e la misura il chiamante con `canUndo()`.
 *
 * - Se **non c'è niente da annullare**, l'utente non ha cambiato niente: quel
 *   salvataggio non contiene il lavoro di nessuno. Insistere vorrebbe dire
 *   cancellare la scrittura di un altro **per riscrivere quello che avevamo
 *   letto prima che lui arrivasse**. Si abbandona: non si perde niente, e si
 *   dice alla persona di ricaricare.
 *
 * - Se invece c'è qualcosa da annullare, quel salvataggio porta il disegno di
 *   una persona. Lì la scelta è fra perdere il lavoro di chi sta disegnando e
 *   perdere quello di un'automazione, che può rifarlo. Vince la persona — ma
 *   lo si dice, perché una precedenza silenziosa è il modo in cui si scopre
 *   troppo tardi che una modifica era sparita.
 *
 * ⚠️ Il nome conta: la prima stesura chiamava questo parametro «eco di
 * apertura», basandosi sull'idea che l'apertura producesse un salvataggio. Il
 * browser ha detto di no, e un nome che descrive un meccanismo inesistente
 * manda fuori strada chi legge.
 */
export const decidiSulConflitto = (nienteDaAnnullare: boolean): AzioneSulConflitto =>
  nienteDaAnnullare ? "abbandona" : "riprova";

/**
 * Il rifiuto per conflitto, distinto da qualunque altro guasto di rete.
 *
 * ⚠️ Serve un tipo, non un controllo sul testo del messaggio: chi legge
 * `err.message.includes("conflitto")` scrive un difetto che si sveglia il
 * giorno in cui qualcuno traduce quel messaggio.
 */
export class ConflittoDiSalvataggio extends Error {
  readonly updatedAt: number | null;

  constructor(updatedAt: string | number | null | undefined) {
    super("conflitto-di-salvataggio");
    this.name = "ConflittoDiSalvataggio";
    this.updatedAt = riferimentoInMillisecondi(updatedAt);
  }
}

export const eConflitto = (errore: unknown): errore is ConflittoDiSalvataggio =>
  errore instanceof ConflittoDiSalvataggio;

/**
 * Il salvataggio interrotto da NOI, non fallito.
 *
 * ⚠️ LA DIFFERENZA NON È UN DETTAGLIO (voce 108). Quando qualcuno sceglie
 * «esci senza salvare» la richiesta in volo viene abortita: `fetch` solleva un
 * `AbortError`. Trattarlo come un guasto vorrebbe dire mostrare «salvataggio
 * fallito» a chi ha appena chiesto di NON salvare — un allarme su un'azione
 * riuscita.
 *
 * Si guarda il `name`, non il messaggio: il messaggio cambia da browser a
 * browser ed è tradotto, il nome no. `DOMException` non esiste su ogni
 * ambiente (i test unitari girano in Node senza DOM), quindi il controllo è
 * strutturale invece che `instanceof`.
 */
export const eAnnullato = (errore: unknown): boolean =>
  typeof errore === "object" &&
  errore !== null &&
  (errore as { name?: unknown }).name === "AbortError";

/**
 * La riga che descrive un conflitto per chi lo leggerà dopo.
 *
 * ⚠️ IL NUMERO CHE CONTA È IL RITARDO, non il fatto.
 * «C'è stato un conflitto» non fa capire niente. **Quanto era vecchio** il
 * documento di chi ha perso separa due cause completamente diverse: due
 * millisecondi sono una corsa fra due salvataggi della stessa persona; tre
 * quarti d'ora sono una scheda dimenticata aperta, un'automazione in ritardo,
 * o un lavoro di manutenzione. Senza quel numero si torna a chiedere «ti
 * ricordi quando è successo?».
 *
 * Escono solo due istanti e una sottrazione: niente id, niente contenuto del
 * disegno, niente che somigli a un segreto.
 */
export const descriviConflitto = (
  riferimentoClient: number | null,
  updatedAtServer: Date,
): string => {
  const adesso = updatedAtServer.toISOString();
  if (riferimentoClient === null) return `ritardo=? · adesso=${adesso}`;
  const ritardo = Math.round((updatedAtServer.getTime() - riferimentoClient) / 1000);
  return `ritardo=${ritardo}s · aveva=${new Date(riferimentoClient).toISOString()} · adesso=${adesso}`;
};
