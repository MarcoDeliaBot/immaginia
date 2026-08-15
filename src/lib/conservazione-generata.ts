// ─────────────────────────────────────────────────────────────────────────────
// CONSERVARE UN'IMMAGINE GENERATA: TRE ESITI CHE NON SONO DUE (voce 131, 13/8).
//
// ── IL DIFETTO CHE QUESTO MODULO CHIUDE ──
// Fino a oggi `salvaImmagineGenerata` tornava `string | null`, e quel `null`
// voleva dire **tre cose diverse**:
//   · «questa persona non ha un piano che conserva» — normale, previsto;
//   · «non c'è nessuna sessione» — nemmeno un errore, una richiesta anonima;
//   · «ci ho provato e non ci sono riuscito» — un guasto vero.
// Chi legge la risposta non poteva distinguerli, quindi la pagina taceva in
// tutti e tre i casi. Il terzo è quello che conta: chi paga il Pro legge «le
// ritrovi qui anche domani» e non ha modo di accorgersi che una volta non è
// successo, né di riprovare senza rigenerare — cioè senza pagare una seconda
// operazione.
//
// ── PERCHÉ LA DISTINZIONE STA QUI, PURA ──
// Perché è una **decisione**, non una query: quale esito merita un avviso,
// quale merita una riprova, e quale non deve dire niente. Provarla non richiede
// né database né spazio S3 — e su questo computer non ce n'è nessuno dei due.
// La parte che tocca il mondo sta in `lib/server/immagini-generate.ts`.
//
// ── ⚠️ «NON PREVISTO» NON È UN ERRORE, E NON DEVE SEMBRARLO ──
// È la regola che questo modulo esiste per far rispettare. Un cartello rosso a
// chi usa il piano gratuito — che non ha mai comprato la conservazione —
// racconterebbe un guasto dove c'è solo un piano diverso: manderebbe a
// riprovare, a scrivere all'assistenza, e a credere che il prodotto sia rotto.
// Perciò `conservazionePubblica` **non offre la riprova** fuori da «fallita»:
// non è una scelta grafica, è la differenza fra dire il vero e mentire.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Perché la conservazione non è riuscita, in parole che stanno in un registro.
 *
 * ⚠️ Sono **categorie**, non messaggi: il messaggio lo scrive chi legge, nella
 * lingua di chi guarda. Qui servono a due cose sole — decidere se ha senso
 * riprovare subito, e far vedere all'Admin **da dove** vengono i guasti.
 */
export type MotivoConservazione =
  /** Il piano di quella persona, o il bacino comune, è pieno. */
  | "spazio-pieno"
  /** Lo spazio ha rifiutato la scrittura (sospesa, non configurata, in conflitto). */
  | "spazio-non-disponibile"
  /** Le scritture sono chiuse per manutenzione o il tetto di operazioni è finito. */
  | "spazio-sospeso"
  /** Il contatore non ha risposto: non è «pieno», è «non lo so». */
  | "spazio-non-risponde"
  /** L'oggetto c'era, la riga no: l'oggetto è stato ritirato per non lasciarlo orfano. */
  | "registro"
  /**
   * Non si è potuto sapere se a questa persona la conservazione spetti (15/8).
   *
   * ⚠️ Non è «non prevista», ed è la distinzione che questa voce esiste per
   * fare: lì il piano lo conosciamo e non la comprende, qui il registro dei
   * piani non ha risposto e non sappiamo niente. Il primo è muto perché non
   * c'è niente da dire; questo si dice e si riprova, perché fra dieci secondi
   * la risposta può essere diversa.
   *
   * ⚠️ E non nomina nessun piano: è la stessa parola per chi paga e per chi
   * no, perché una parola diversa direbbe a chi guarda qualcosa del suo
   * abbonamento che in questo momento non abbiamo il diritto di affermare —
   * non sapendolo.
   */
  | "stato-non-verificabile"
  /** Qualunque altra cosa. Si registra lo stesso, perché sparire è peggio. */
  | "imprevisto";

/**
 * Che fine ha fatto la copia conservata.
 *
 * ⚠️ Quattro stati e non due. `conservata` e `fallita` sono i due ovvi; gli
 * altri due esistono perché **non tutto ciò che non è riuscito è un errore**.
 */
export type EsitoConservazione =
  | { readonly stato: "conservata"; readonly indirizzo: string }
  /** Il piano di questa persona non prevede la conservazione. Previsto, non rotto. */
  | { readonly stato: "non-prevista" }
  /** Nessuna sessione: non c'è nessuno a cui conservarla. */
  | { readonly stato: "non-autorizzata" }
  | { readonly stato: "fallita"; readonly motivo: MotivoConservazione };

/**
 * Quello che di questa faccenda esce dalla rotta e arriva al browser.
 *
 * ⚠️ **Manca apposta quando è andato tutto bene**: l'indirizzo della copia
 * viaggia già in `tenuta`, e un campo in più direbbe la stessa cosa due volte.
 */
export interface ConservazionePubblica {
  readonly stato: "non-prevista" | "non-autorizzata" | "fallita";
  readonly motivo?: MotivoConservazione;
  /**
   * La RICEVUTA FIRMATA con cui ripetere **solo il salvataggio** (15/8).
   *
   * ⚠️ Prima qui c'era la chiave in chiaro, e bastava averne una qualunque
   * della forma giusta per farsi scrivere un file: la rotta controllava la
   * FORMA di quella stringa, non la sua provenienza. Adesso è un gettone opaco
   * firmato dal server, che lega persona, chiave, byte, tipo, misure, prompt e
   * scadenza; il browser lo rimanda e basta, senza poterne fabbricare uno.
   *
   * C'è **soltanto** quando riprovare ha senso, e solo se si è potuta firmare:
   * la sua presenza È l'offerta della riprova, così il browser non deve
   * dedurla da uno stato — e non può dedurla male.
   */
  readonly ricevuta?: string;
}

/** Riprovare ha senso solo se c'è stato un guasto: negli altri casi non c'è niente da ripetere. */
export const siPuoRiprovare = (esito: EsitoConservazione): boolean =>
  esito.stato === "fallita";

/**
 * La faccia pubblica dell'esito, con la chiave della riprova quando serve.
 *
 * `undefined` = non c'è niente da dire a nessuno (è stata conservata).
 */
export const conservazionePubblica = (
  esito: EsitoConservazione,
  ricevuta: string | null,
): ConservazionePubblica | undefined => {
  if (esito.stato === "conservata") return undefined;
  if (esito.stato === "fallita") {
    // ⚠️ `ricevuta` può mancare: succede quando la firma non è disponibile
    // (nessun `AUTH_SECRET`). Allora si dice comunque che non è stata messa
    // via, ma non si offre una riprova che nessuno saprebbe verificare — mai
    // una riprova insicura pur di averne una.
    return { stato: "fallita", motivo: esito.motivo, ...(ricevuta ? { ricevuta } : {}) };
  }
  return { stato: esito.stato };
};

/**
 * Da che cosa è fallita la scrittura, letto sull'errore che è arrivato.
 *
 * ⚠️ Si guarda il **motivo** dichiarato da `StorageBloccato`, mai il testo del
 * messaggio: riconoscere una frase è il genere di controllo che smette di
 * funzionare il giorno in cui qualcuno la riscrive meglio, e lo fa in silenzio.
 * Il tipo non si importa da `lib/server/storage-guard` di proposito — quel
 * modulo apre una connessione al database appena lo si tocca, e questo file
 * deve poter girare in una prova senza niente intorno.
 */
export const motivoDaErrore = (errore: unknown): MotivoConservazione => {
  const e = errore as { name?: unknown; motivo?: unknown } | null;
  if (!e || e.name !== "StorageBloccato" || typeof e.motivo !== "string") {
    return "imprevisto";
  }
  switch (e.motivo) {
    case "utente":
    case "globale":
      return "spazio-pieno";
    case "bloccato":
    case "classA":
    case "classB":
      return "spazio-sospeso";
    case "contatore-irraggiungibile":
      return "spazio-non-risponde";
    case "contatore":
      return "spazio-non-disponibile";
    default:
      return "imprevisto";
  }
};

/**
 * La chiave di idempotenza, ripulita — oppure `null` se non è utilizzabile.
 *
 * ⚠️ **Si pretende la forma di un UUID, e non è pedanteria.** Questa chiave
 * torna dal browser e finisce dentro il nome dell'oggetto su R2
 * (`generate/<utente>/<chiave>.png`). Accettare una stringa qualunque
 * vorrebbe dire lasciare che qualcuno scriva `../` nel percorso di un file, o
 * che occupi con una chiave scelta da lui un nome che poi non si può più
 * riusare. Il prefisso con l'identificativo della persona impedisce già di
 * toccare la roba altrui; questo controllo chiude l'altra metà.
 *
 * ⚠️ E una chiave vuota **non è una chiave**: due richieste diverse che
 * mandassero `""` verrebbero prese per la stessa. È la stessa lezione di
 * `lib/idempotenza.ts`, e vale il doppio qui, dove in gioco c'è un file.
 */
const FORMA_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export const chiaveConservazioneValida = (grezza: unknown): string | null => {
  if (typeof grezza !== "string") return null;
  const pulita = grezza.trim().toLowerCase();
  return FORMA_UUID.test(pulita) ? pulita : null;
};

/**
 * Il nome dell'evento che l'Admin conta. Uno solo, con dentro il motivo: due
 * nomi diversi vorrebbero dire due query e due grafici per la stessa domanda.
 */
export const EVENTO_CONSERVAZIONE_FALLITA = "immagine.conservazione.fallita";
/** E quello che dice che una riprova ha rimesso a posto le cose. */
export const EVENTO_CONSERVAZIONE_RECUPERATA = "immagine.conservazione.recuperata";

// ─────────────────────────────────────────────────────────────────────────────
// IL TIPO SI LEGGE SUI BYTE, NON SU CHI LI MANDA (voce 131, 15/8).
//
// ── IL DIFETTO CHE QUESTE DUE FUNZIONI CHIUDONO ──
// «Da lei [la chiave] discende il nome dell'oggetto su R2, quindi due riprove
// sulla stessa chiave scrivono lo stesso file, non due»: era scritto in tre
// punti, ed era **falso**. Il nome è `generate/<utente>/<chiave>.<estensione>`,
// e l'estensione la decide `estensione(contentType)` — cioè il tipo
// **dichiarato**, non la chiave. Nella riprova quel tipo arriva
// dall'intestazione del data URL che rimanda il browser: la stessa immagine,
// con la stessa chiave, rispedita come `image/jpeg` invece che `image/png`
// produce una SECONDA chiave. Quindi un secondo oggetto su R2, una seconda
// prenotazione di byte e una seconda riga nell'elenco — perché
// `ON CONFLICT ("chiave") DO NOTHING` non scatta mai su due chiavi diverse.
// L'idempotenza si reggeva su un dato che arriva da fuori.
//
// ── LA CORREZIONE, IN UNA RIGA ──
// Il tipo con cui si conserva si ricava dai **byte**, che sono gli stessi al
// primo tentativo e alla riprova. Due passaggi sulla stessa immagine non
// possono più dichiarare due tipi diversi, perché non è più una dichiarazione.
//
// ⚠️ **E si annusa, non si rifiuta.** Un formato che non sappiamo riconoscere
// tiene il tipo dichiarato e prosegue: la conservazione continua a funzionare
// esattamente com'era. Cambia solo che quando i byte parlano, sono loro ad
// avere ragione. Un riconoscitore che bloccasse l'ignoto trasformerebbe una
// correzione di idempotenza in una regressione di formato.
// ─────────────────────────────────────────────────────────────────────────────

/** PNG: gli otto byte della firma, non i primi due. */
const FIRMA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** JPEG: SOI seguito dall'inizio del primo marcatore. */
const FIRMA_JPEG = Buffer.from([0xff, 0xd8, 0xff]);

/**
 * Il tipo vero dei byte, oppure `null` se non lo riconosciamo.
 *
 * ⚠️ WebP vuole **tutti e due** i pezzi: `RIFF` in testa e `WEBP` all'ottavo
 * byte. `RIFF` da solo è anche un WAV e un AVI, e quattro byte che cominciano
 * per `RIFF` non sono niente. Dare un tipo a una cosa che non l'ha è peggio
 * che non darne uno.
 */
export const tipoImmagineDaiByte = (dati: Buffer): string | null => {
  if (dati.length >= 8 && dati.subarray(0, 8).equals(FIRMA_PNG)) return "image/png";
  if (dati.length >= 3 && dati.subarray(0, 3).equals(FIRMA_JPEG)) return "image/jpeg";
  if (
    dati.length >= 12 &&
    dati.subarray(0, 4).toString("latin1") === "RIFF" &&
    dati.subarray(8, 12).toString("latin1") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
};

/**
 * Il tipo con cui conservare: quello dei byte se si riconosce, altrimenti
 * quello dichiarato.
 *
 * È l'unica porta da cui deve passare un `contentType` destinato a diventare
 * il nome di un file.
 */
export const tipoImmagineReale = (dati: Buffer, dichiarato: string): string =>
  tipoImmagineDaiByte(dati) ?? dichiarato;

// ─────────────────────────────────────────────────────────────────────────────
// PRENDERE NOTA NON PUÒ CAMBIARE L'ESITO (voce 131, 15/8).
//
// ── IL DIFETTO CHE QUESTA FUNZIONE CHIUDE ──
// In `ai.ts` la nota che registra un salvataggio non riuscito stava **fuori**
// dal `try`. Sembra innocuo perché `recordProductEvent` inghiotte già i propri
// errori — ma la nota si raggiunge con un `import()` dinamico, e quel modulo
// carica `@/db/drizzle`, che **solleva durante il caricamento** quando
// `DATABASE_URL` è impostata ma vuota (vedi il commento in `db/drizzle.ts`: è
// successo davvero su un deployment). In quello stato ogni generazione riuscita
// tornava 500: l'immagine c'era, era stata pagata, e andava persa — per non
// essere riusciti a prendere nota che non si era riusciti a conservarla.
//
// È il difetto che la voce 131 esiste per impedire, riprodotto dalla riga
// scritta per segnalarlo.
//
// ⚠️ Il rimedio non è un `try` in più scritto con attenzione: è che
// **l'attenzione non serva**. Chi prende nota passa di qui, e di qui l'esito
// esce sempre intatto. Il `catch` è vuoto di proposito — quello che c'era da
// dire sul guasto è già nei registri del server, e un errore sollevato mentre
// si prova a registrare un errore non ha nessun posto dove andare.
// ─────────────────────────────────────────────────────────────────────────────
export const conEsitoIntatto = async <T>(
  esito: T,
  annota: () => Promise<void>,
): Promise<T> => {
  try {
    // ⚠️ Dentro il `try` c'è anche la CHIAMATA, non solo l'attesa: `annota`
    // può sollevare prima ancora di restituire una promessa, ed è proprio il
    // caso dell'`import()` di un modulo che non si carica.
    await annota();
  } catch (errore) {
    console.error("[immagini] non si e' riusciti a prendere nota", errore);
  }
  return esito;
};
