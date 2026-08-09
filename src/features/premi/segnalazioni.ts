// ─────────────────────────────────────────────────────────────────────────────
// QUANDO UNA SEGNALAZIONE È ACCOLTA — UNA DEFINIZIONE SOLA (9/8)
//
// ── IL DIFETTO CHE QUESTO FILE CHIUDE ──
// Il prodotto dichiarava **due criteri diversi e incompatibili**, e il codice
// non applicava né l'uno né l'altro:
//
//   · i **Termini** (sez. 23, dall'8/8) dicono che una segnalazione è accolta
//     quando descrive un malfunzionamento **riproducibile** coi passi indicati,
//     **non già noto**, su una **funzione pubblicata** — e aggiungono «sono
//     condizioni verificabili, non un giudizio»;
//   · `/beta` e `/premi` dicevano «ha prodotto una correzione o è entrata nella
//     roadmap», che è **una decisione nostra** presa dopo;
//   · il codice faceva `UPDATE feedback SET accettato = true`, un clic, senza
//     motivo, senza traccia e senza dirlo a nessuno.
//
// I due criteri si escludevano su un caso scritto nero su bianco: `/beta`
// metteva fra le cose che **contano** «manca una cosa che uso ogni giorno»,
// cioè una richiesta di funzione — che la terza condizione dei Termini esclude.
// Chi leggeva la pagina e chi leggeva il contratto riceveva risposte opposte
// sullo stesso messaggio.
//
// ── PERCHÉ VINCONO I TERMINI ──
// Non è una preferenza di stile: è il documento **vincolante**, ed è quello che
// il cliente accetta prima di pagare. Se una pagina promette di più, quella
// pagina è la bugia. E la formulazione dei Termini è anche l'unica che regge
// dal lato di chi legge: «entrata nella roadmap» è una porta di cui la chiave
// ce l'abbiamo noi.
//
// ⚠️ **Il lessico non è cosmetica.** Un beneficio assegnato a nostra
// discrezione somiglia a un concorso a premi (DPR 430/2001: comunicazione al
// Ministero, regolamento, cauzione). Qui il beneficio è una riduzione del
// canone e le condizioni sono verificabili — ma lo diventano davvero solo se il
// codice le applica, ed è la ragione per cui questo file non contiene solo del
// testo: contiene anche i motivi di rifiuto, che il pannello deve scegliere e
// che la persona vede.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Le tre condizioni, nell'ordine in cui le dicono i Termini.
 *
 * ⚠️ Questo array è **l'unica** stesura: `/beta`, `/premi` e il pannello lo
 * leggono da qui. Prima le stesse frasi erano riscritte a mano in tre posti, ed
 * è così che se ne sono formate due versioni diverse senza che nessuno se ne
 * accorgesse. Un cancello verifica che i Termini contengano ancora le stesse
 * tre parole chiave.
 */
export const CONDIZIONI_SEGNALAZIONE = [
  {
    id: "riproducibile",
    titolo: "Si rivede seguendo i tuoi passi",
    spiega:
      "Descrive qualcosa che non funziona, e seguendo quello che hai scritto lo rivediamo anche noi.",
    /** Che cosa scriviamo alla persona quando è questa a mancare. */
    mancata: "Non siamo riusciti a rivederlo seguendo i passi che ci hai dato.",
  },
  {
    id: "nuova",
    titolo: "Non la sapevamo già",
    spiega: "Non l'ha già segnalata qualcun altro e non è già in un nostro elenco pubblico.",
    mancata: "Era già segnalata da qualcun altro, o già nota.",
  },
  {
    id: "pubblicata",
    titolo: "Riguarda una funzione che esiste già",
    spiega:
      "Una cosa che nel prodotto c'è, e non fa quello che dovrebbe. Le richieste di funzioni nuove sono un'altra cosa.",
    mancata: "Riguarda una funzione che non abbiamo ancora pubblicato.",
  },
] as const;

export type CondizioneSegnalazione = (typeof CONDIZIONI_SEGNALAZIONE)[number]["id"];

/**
 * Gli stessi tre identificativi, come tupla.
 *
 * Serve a `z.enum`, che pretende una tupla e non accetta un `map` — e un
 * `as const` su un array di oggetti non la produce. È l'unica duplicazione di
 * questo file, quindi c'è una prova unitaria che le tiene uguali: se qualcuno
 * aggiunge una quarta condizione e si dimentica di qui, la rotta la rifiuterebbe
 * con un 400 mentre il pannello la mostra.
 */
export const IDS_CONDIZIONE = ["riproducibile", "nuova", "pubblicata"] as const;

export const eCondizione = (v: unknown): v is CondizioneSegnalazione =>
  typeof v === "string" &&
  CONDIZIONI_SEGNALAZIONE.some((c) => c.id === v);

export const condizioneDi = (id: CondizioneSegnalazione) =>
  CONDIZIONI_SEGNALAZIONE.find((c) => c.id === id)!;

/**
 * A che punto è una segnalazione.
 *
 * ⚠️ **`in-attesa` esiste apposta e non è un dettaglio.** Prima c'era solo
 * `accettato = false`, che è **anche** lo stato di tutto quello che nessuno ha
 * ancora guardato: «non accolta» e «non ancora letta» erano lo stesso valore,
 * quindi era impossibile dire a una persona che la sua segnalazione era stata
 * valutata — e i Termini promettono esattamente quello.
 */
export const ESITI_SEGNALAZIONE = ["in-attesa", "accolta", "non-accolta"] as const;
export type EsitoSegnalazione = (typeof ESITI_SEGNALAZIONE)[number];

export const eEsito = (v: unknown): v is EsitoSegnalazione =>
  typeof v === "string" && (ESITI_SEGNALAZIONE as readonly string[]).includes(v);

/**
 * La frase che legge chi ha mandato la segnalazione.
 *
 * Sta qui e non nella pagina perché è **la promessa dei Termini messa in
 * pratica** — «se non accogliamo una segnalazione ti diciamo quale delle tre
 * condizioni manca» — e una promessa contrattuale non si lascia dentro un JSX
 * dove nessuna prova può leggerla.
 */
export const frasePerEsito = (
  esito: EsitoSegnalazione,
  condizione: CondizioneSegnalazione | null,
): string => {
  if (esito === "accolta") return "Accolta: conta per i tuoi mesi di Pro.";
  if (esito === "in-attesa") return "La stiamo ancora guardando.";
  return condizione
    ? `Non accolta: ${condizioneDi(condizione).mancata}`
    : // ⚠️ Non dovrebbe succedere: la rotta pretende la condizione quando
      // l'esito è «non accolta». Se succede lo si dice, invece di mostrare un
      // rifiuto muto — che è esattamente la cosa che i Termini vietano.
      "Non accolta. Scrivici e ti diciamo quale delle tre condizioni manca.";
};
