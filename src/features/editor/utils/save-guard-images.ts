// ─────────────────────────────────────────────────────────────────────────────
// IL SALVATAGGIO NON PUÒ CANCELLARE UN'IMMAGINE (28/7 — segnalazione di Marco:
// «quando apro qualunque progetto le immagini inserite spariscono»).
//
// ── COME SI PERDE UNA FOTO, PASSO PER PASSO ──
// 1. L'immagine sta nel disegno come indirizzo (dopo la bonifica che le ha
//    spostate fuori dal database).
// 2. All'apertura quel caricamento **fallisce una volta**: rete lenta, CORS,
//    401, un file non ancora propagato. Fabric tiene l'oggetto — posizione,
//    misure, rotazione — ma senza elemento immagine dentro.
// 3. Basta un tocco qualsiasi e parte il salvataggio automatico. Fabric
//    serializza quell'oggetto e, non avendo un elemento da cui leggere
//    l'indirizzo, scrive **`src: ""`**.
// 4. Da quel momento il riferimento **non esiste più**: il file su R2 può
//    essere perfettamente sano, ma il progetto non sa più dove sia. Nei livelli
//    resta un riquadro vuoto, che è esattamente quello che Marco ha visto.
//
// Il punto grave è il passo 3: **un errore temporaneo di lettura diventa una
// perdita definitiva**, e la causa e l'effetto sono separati da giorni. Chi
// apre un progetto e non tocca niente non perde nulla; chi lo apre e sposta un
// testo distrugge la foto senza saperlo.
//
// ── LA REGOLA ──
// Un salvataggio che porta via un'immagine **non si fa**. Meglio non salvare
// una modifica — che l'utente può rifare — che salvare la perdita di un lavoro,
// che nessuno può rifare. È lo stesso principio del «meglio pesante che
// mancante» della bonifica, applicato al momento in cui il danno diventa
// permanente.
// ─────────────────────────────────────────────────────────────────────────────

// Il video della tela (voce 159) seriale lo stesso `src` di una foto: la
// stessa modalita' di perdita vuole lo stesso rimedio, o il giorno in cui un
// video perde l'indirizzo il salvataggio lo cementerebbe come fa con le foto.
const TIPI_IMMAGINE = new Set(["image", "video"]);

const analizza = (json: unknown): unknown => {
  if (typeof json !== "string" || !json.trim()) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
};

/** Un oggetto immagine senza indirizzo: è il danno che stiamo cercando. */
const senzaSorgente = (nodo: Record<string, unknown>): boolean =>
  TIPI_IMMAGINE.has(String(nodo.type ?? "")) &&
  (typeof nodo.src !== "string" || !nodo.src.trim());

/**
 * Quante immagini **hanno perso l'indirizzo** in questo documento.
 *
 * Guarda anche dentro le pagine dei progetti multipagina, che sono documenti
 * JSON annidati come stringhe: fermarsi al primo livello vorrebbe dire
 * proteggere solo la prima pagina, cioè quasi niente su un deck.
 */
export const immaginiSenzaSorgente = (json: unknown): number => {
  let rotte = 0;
  const visita = (nodo: unknown, profondita: number) => {
    if (profondita > 8) return;
    if (Array.isArray(nodo)) {
      for (const figlio of nodo) visita(figlio, profondita + 1);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    if (senzaSorgente(record)) rotte += 1;
    for (const valore of Object.values(record)) {
      if (valore && typeof valore === "object") {
        visita(valore, profondita + 1);
      } else if (
        typeof valore === "string" &&
        valore.length > 20 &&
        valore.trimStart().startsWith("{")
      ) {
        // Una pagina annidata: si apre e si guarda dentro.
        const dentro = analizza(valore);
        if (dentro) visita(dentro, profondita + 1);
      }
    }
  };
  visita(analizza(json), 0);
  return rotte;
};

/**
 * Il salvataggio è sicuro? Lo è quando **non toglie** immagini rispetto a ciò
 * che c'era prima.
 *
 * Il confronto è col documento precedente e non con lo zero assoluto: un
 * progetto che conteneva già un'immagine rotta deve restare salvabile,
 * altrimenti chi ha subito il danno ieri non può più lavorare. Si blocca solo
 * il **peggioramento**, che è il momento in cui la perdita avviene.
 */
/**
 * Quante immagini contiene il documento, rotte comprese.
 *
 * Serve al caso che la prima versione di questa guardia NON copriva, ed è
 * quello che ha fatto perdere la foto a Marco: quando Fabric non riesce a
 * caricare un'immagine, l'oggetto può **sparire del tutto** dal foglio invece
 * di restare con l'indirizzo vuoto. Contare gli indirizzi vuoti dava zero — e
 * lo zero era giusto: era la domanda a essere sbagliata.
 */
export const immaginiTotali = (json: unknown): number => {
  let quante = 0;
  const visita = (nodo: unknown, profondita: number) => {
    if (profondita > 8) return;
    if (Array.isArray(nodo)) {
      for (const figlio of nodo) visita(figlio, profondita + 1);
      return;
    }
    if (!nodo || typeof nodo !== "object") return;
    const record = nodo as Record<string, unknown>;
    if (TIPI_IMMAGINE.has(String(record.type ?? ""))) quante += 1;
    for (const valore of Object.values(record)) {
      if (valore && typeof valore === "object") visita(valore, profondita + 1);
      else if (
        typeof valore === "string" &&
        valore.length > 20 &&
        valore.trimStart().startsWith("{")
      ) {
        const dentro = analizza(valore);
        if (dentro) visita(dentro, profondita + 1);
      }
    }
  };
  visita(analizza(json), 0);
  return quante;
};

/**
 * Il caricamento ha perso delle immagini?
 *
 * Si guarda **subito dopo l'apertura**, prima che l'utente tocchi qualcosa: se
 * il foglio contiene meno immagini del documento salvato, non le ha tolte lui
 * — non ha ancora fatto niente. Le ha perse il caricamento, e salvare adesso
 * renderebbe definitiva quella perdita.
 *
 * È l'unico momento in cui la differenza si può attribuire con certezza: dopo,
 * un'immagine in meno può benissimo essere una cancellazione voluta, e
 * impedirla sarebbe peggio del problema.
 */
export const caricamentoHaPersoImmagini = (
  jsonCaricato: unknown,
  jsonAttuale: unknown,
): boolean => immaginiTotali(jsonAttuale) < immaginiTotali(jsonCaricato);

export const salvataggioSicuro = (
  jsonNuovo: unknown,
  jsonPrecedente: unknown,
): boolean => immaginiSenzaSorgente(jsonNuovo) <= immaginiSenzaSorgente(jsonPrecedente);

/**
 * Rimette nel documento le immagini che il caricamento ha perso.
 *
 * ── PERCHÉ QUESTA FUNZIONE SOSTITUISCE IL RIFIUTO (29/7) ──
 * La prima versione della guardia si limitava a NON salvare, e Marco ci è
 * finito dentro: un'immagine che non si carica bloccava ogni salvataggio
 * successivo — non solo quello — perché il blocco scattava prima di
 * disarmarsi. Risultato: il progetto diventava di sola lettura, con un avviso
 * che invitava a ricaricare la pagina. Proteggere il lavoro impedendo di
 * lavorare non è protezione: è lo stesso danno con un'altra faccia.
 *
 * Qui invece non si rifiuta niente: si RIMETTE l'oggetto sparito dentro al
 * documento che si sta per salvare. L'immagine resta nel progetto (con il suo
 * indirizzo, la sua posizione e le sue misure), l'utente continua a lavorare,
 * e al prossimo caricamento riuscito ricompare da sola.
 *
 * Si guardano solo gli oggetti di PRIMO livello: un'immagine dentro un gruppo
 * andrebbe rimessa nel gruppo giusto, e sbagliare gruppo sposterebbe la foto
 * altrove nel foglio — meglio non toccarla che spostarla senza saperlo.
 */
export const rimettiImmaginiPerse = (
  jsonCaricato: unknown,
  jsonAttuale: unknown,
): string | null => {
  const prima = analizza(jsonCaricato) as { objects?: Record<string, unknown>[] } | null;
  const dopo = analizza(jsonAttuale) as { objects?: Record<string, unknown>[] } | null;
  if (!prima?.objects || !dopo?.objects) return null;

  const chiave = (o: Record<string, unknown>) =>
    `${String(o.type ?? "")}|${String(o.src ?? "")}|${Math.round(Number(o.left ?? 0))}|${Math.round(Number(o.top ?? 0))}`;
  const presenti = new Set(dopo.objects.map(chiave));
  const perse = prima.objects.filter(
    (o) => TIPI_IMMAGINE.has(String(o.type ?? "")) && !presenti.has(chiave(o)),
  );
  if (!perse.length) return null;

  // In coda: l'ordine dei livelli cambia il meno possibile, e comunque meno di
  // quanto cambierebbe perdendo l'oggetto.
  return JSON.stringify({ ...dopo, objects: [...dopo.objects, ...perse] });
};
