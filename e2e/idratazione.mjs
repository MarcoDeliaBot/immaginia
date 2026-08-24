// ─────────────────────────────────────────────────────────────────────────────
// SI ASPETTA IL GESTORE, NON L'ELEMENTO (23/8)
//
// ── PERCHE' ESISTE ──
// Un elemento entra nel DOM con l'HTML che arriva dal server, e il suo
// `onClick` glielo attacca React qualche istante dopo, quando idrata. In mezzo
// c'e' una finestra in cui il pulsante **c'e', si vede, si puo' premere — e
// premerlo non fa niente**. Nessun errore: il clic parte, cade nel vuoto, e la
// prova va avanti a leggere uno stato che non e' cambiato.
//
// Cosi' `waitForSelector` e `locator.click()` non bastano: tutti e due
// guardano l'elemento, che c'e' gia'. L'unica domanda che distingue una pagina
// viva da una pagina disegnata e' **se il gestore e' agganciato**, e la si fa
// leggendo le props interne di React sul nodo (`__reactProps$…`).
//
// ── PERCHE' STA IN UN FILE DA SOLO ──
// Questa attesa era gia' scritta a mano in `smoke-migrate-contrasto.mjs` e in
// `test-planner-studio.mjs`: due copie della stessa idea, con due tempi
// diversi. Il 23/8 doveva diventarne una terza per `smoke-admin-ui.mjs`, ed e'
// il momento in cui una copia va promossa a funzione — tre rimedi uguali per
// lo stesso male sono tre cose da mantenere, e la prima che invecchia lo fa in
// silenzio.
//
// ── COME SI E' VISTO CHE SERVIVA, CON I NUMERI ──
// `smoke-admin-ui.mjs` con dodici sonde insieme sullo stesso server, 23/8:
//   FAIL l'interruttore cambia stato (true -> true)
//   FAIL il filtro scelto e' `aria-pressed`, e l'altro no
// Due blocchi diversi caduti nella stessa corsa, e per la stessa ragione: era
// il PRIMO clic della suite ad essere partito troppo presto, e il secondo lo
// seguiva a ruota. Da sola, sulla macchina scarica, la stessa identica
// revisione e' verde — cioe' il difetto non e' nel prodotto, e' nell'attesa.
//
// ⚠️ NON SI ALLUNGA IL TIMEOUT PER FARLA PASSARE. Aspettare di piu' la stessa
// cosa sbagliata rende il difetto piu' raro, non lo toglie: torna piu' avanti,
// su una macchina piu' carica, e con meno indizi.
//
// ── IL PUNTO CIECO, DICHIARATO ──
// Si guarda `__reactProps$…`, cioe' un dettaglio interno di React 18. Se un
// domani cambiasse nome, questa attesa scadrebbe invece di mentire: il
// messaggio d'errore qui sotto dice quale nodo e quale gestore cercava, ed e'
// l'indizio che serve per accorgersene subito.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Aspetta che React abbia agganciato un gestore al nodo indicato.
 *
 * @param {import("playwright").Page} pagina
 * @param {string} selettore  selettore CSS del nodo che si sta per premere
 * @param {{ gestore?: string, timeout?: number }} [opzioni]
 *        `gestore` e' il nome della prop React (`onClick` di default).
 */
export const attendiGestore = async (pagina, selettore, opzioni = {}) => {
  const { gestore = "onClick", timeout = 45_000 } = opzioni;
  try {
    await pagina.waitForFunction(
      ({ selettore, gestore }) => {
        const nodo = document.querySelector(selettore);
        if (!nodo) return false;
        const chiave = Object.keys(nodo).find((k) => k.startsWith("__reactProps$"));
        return Boolean(chiave && typeof nodo[chiave]?.[gestore] === "function");
      },
      { selettore, gestore },
      { timeout },
    );
  } catch (guasto) {
    // Il messaggio di Playwright direbbe solo «waitForFunction timeout»: senza
    // il selettore, chi legge il rosso non sa nemmeno quale pulsante e' morto.
    throw new Error(
      `idratazione mai arrivata: «${selettore}» non ha un ${gestore} agganciato dopo ${timeout}ms ` +
        `(l'elemento puo' esserci lo stesso: qui si chiede il GESTORE) — ${String(guasto).slice(0, 120)}`,
    );
  }
};
