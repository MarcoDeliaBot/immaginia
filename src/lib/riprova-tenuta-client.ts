// ─────────────────────────────────────────────────────────────────────────────
// LA RIPROVA DEL SALVATAGGIO, DAL LATO DEL BROWSER (voce 131, 15/8).
//
// ── PERCHÉ ESISTE UN MODULO, E NON DUE COPIE ──
// La stessa riprova viveva scritta due volte: in `/genera-immagini` e nella
// barra dell'editor. Accanto a una delle due c'era già la frase giusta — «due
// copie divergono al primo difetto corretto in una sola» — e questo è
// esattamente quel momento: l'annullamento andava aggiunto a tutte e due, e
// aggiungerlo due volte vuol dire sbagliarlo una volta.
//
// Qui dentro non c'è React e non c'è il DOM: è una funzione pura con le sue
// dipendenze iniettate. È quello che la rende **provabile davvero**, invece che
// guardata da lontano da una prova in browser che sostituisce la rotta con una
// finta.
//
// ── LE TRE COSE CHE QUESTO GESTORE GARANTISCE ──
//
//   1. **Una sola richiesta viva per immagine.** Un tentativo nuovo interrompe
//      quello di prima, invece di lasciarlo viaggiare. Serve a chi riprova
//      dopo aver aspettato: la richiesta di prima smette di occupare la rete.
//
//      ⚠️ **E NON È QUELLO CHE FERMA IL DOPPIO CLIC**, detto invece che
//      lasciato intendere. `abort()` chiude una richiesta che è **già
//      partita**: due pressioni dentro lo stesso fotogramma arrivano al server
//      tutte e due, e la seconda ne annulla una che il server ha già visto.
//      Chi conta le richieste — la prova in browser lo fa, e ha ragione — ne
//      conta due. Il doppio clic si ferma prima, e si ferma nel cancello qui
//      sotto (`creaScattoRiprove`), che è **sincrono**: nell'istante del clic,
//      non al render dopo.
//
//   2. **Solo il tentativo corrente può scrivere sullo schermo.** Ogni
//      tentativo si porta il suo numero; quando torna, se non è più il
//      corrente si butta. Serve alle risposte tardive: un «riuscita» che
//      arriva in ritardo cancellerebbe un presente più vero di lui.
//
//   3. **Un annullamento non è un guasto.** Chi interrompe siamo noi: mostrare
//      «non è riuscita» perché abbiamo chiuso noi la richiesta sarebbe un
//      cartello rosso per una cosa che non è successa.
//
// ── ⚠️ QUELLO CHE ANNULLARE **NON** FA, DETTO INVECE CHE LASCIATO INTENDERE ──
// `abort()` chiude la richiesta dal lato del browser: non dice al server di
// fermarsi. Un tentativo annullato può quindi arrivare a scrivere lo stesso, e
// il successivo trovarselo davanti. Non è un problema qui e non per fortuna: la
// riprova è idempotente per costruzione — la chiave sta dentro la ricevuta
// firmata, il nome dell'oggetto discende da lei, e la riga passa da
// `ON CONFLICT DO NOTHING`. Due tentativi sulla stessa ricevuta producono un
// file solo e una riga sola. È la ragione per cui interrompere e ripartire è
// una scelta sicura invece che una scommessa.
// ─────────────────────────────────────────────────────────────────────────────

/** Dove si trova il salvataggio di UNA immagine, dal punto di vista di chi guarda. */
export type FaseRiprova = "da-riprovare" | "in-corso" | "recuperata" | "non-ripetibile";

/** Quello che si rimanda al server: la ricevuta, i byte, il prompt. Nient'altro. */
export interface RichiestaRiprova {
  /** Il gettone firmato dal server: opaco, si rimanda e basta. */
  readonly ricevuta: string;
  /** Gli stessi byte appena consegnati, come data URL. */
  readonly data: string;
  readonly prompt: string;
}

/** La risposta ridotta a ciò che decide: lo stato HTTP e il campo `ok` del corpo. */
export interface RispostaRiprova {
  readonly ok: boolean;
  /**
   * Lo stato HTTP: serve a distinguere il rifiuto DEFINITIVO (400: ricevuta
   * scaduta o alterata) dal guasto TEMPORANEO (503). Facoltativo perche non
   * ogni chiamante lo conosce; assente = si tratta come ripetibile, la scelta
   * prudente (mai togliere la riprova per un dato che non abbiamo).
   */
  readonly stato?: number;
  readonly corpo: { readonly ok?: boolean };
}

export interface DipendenzeRiprova {
  /**
   * Manda la richiesta. Riceve il segnale e **deve passarlo a `fetch`**: è lì
   * che l'annullamento smette di essere una parola e diventa una connessione
   * chiusa.
   */
  readonly invia: (
    richiesta: RichiestaRiprova,
    segnale: AbortSignal,
  ) => Promise<RispostaRiprova>;
  /** Sposta lo stato di quella immagine. Chiamata solo dal tentativo corrente. */
  readonly aggiorna: (id: string, fase: FaseRiprova) => void;
  /** Il lieto fine, per chi deve rileggere l'elenco dal server. */
  readonly suRecupero?: (id: string) => void;
}

export interface GestoreRiprove {
  /** Riprova il salvataggio di quella immagine, sostituendo il tentativo in corso. */
  riprova(id: string, richiesta: RichiestaRiprova): Promise<void>;
  /** Interrompe il tentativo di quella immagine, se ce n'è uno. */
  interrompi(id: string): void;
  /** L'uscita di scena: interrompe tutto e non lascia più aggiornare niente. */
  smonta(): void;
  inCorso(id: string): boolean;
  readonly attive: number;
}

/**
 * È un annullamento nostro, o un guasto vero?
 *
 * ⚠️ Si guarda `name`, non il messaggio: il testo di `AbortError` cambia fra
 * browser e versioni di Node, e riconoscere una frase è il genere di controllo
 * che smette di funzionare in silenzio.
 */
export const eInterruzione = (errore: unknown): boolean =>
  typeof errore === "object" &&
  errore !== null &&
  (errore as { name?: unknown }).name === "AbortError";

/**
 * Un rifiuto DEFINITIVO: riprovare la STESSA ricevuta dara lo stesso esito.
 *
 * WARN 400 e il caso che conta — ricevuta scaduta o alterata: la firma non
 * torna valida ripetendo la richiesta, e un pulsante che riprova fallirebbe
 * per sempre. Si considera definitiva l'intera famiglia 4xx TRANNE i due codici
 * che significano "riprova piu tardi" (408 timeout, 429 troppe richieste). Un
 * 5xx e un guasto del server: temporaneo per definizione, la riprova resta.
 */
export const eRifiutoDefinitivo = (stato: number): boolean =>
  stato >= 400 && stato < 500 && stato !== 408 && stato !== 429;

/**
 * IL CANCELLO DEL PULSANTE: UNA PRESSIONE PER VOLTA, PER IMMAGINE (15/8).
 *
 * ── PERCHÉ NON BASTA L'ANNULLAMENTO ──
 * `disabled` diventa effettivo al render **successivo**: due pressioni dentro
 * lo stesso fotogramma leggono lo stesso stato e partono tutte e due. Il
 * gestore qui sotto le rende innocue per lo STATO — la seconda annulla la
 * prima — ma non per il SERVER: due richieste sono comunque partite, e chi le
 * conta ne conta due.
 *
 * Questo è il pezzo sincrono: si chiude nell'istante del clic, prima di
 * qualunque `await`, e la seconda pressione non manda niente.
 *
 * ⚠️ È **per immagine** e non globale: su `/genera-immagini` le immagini in
 * elenco sono tante, e un cancello unico spegnerebbe la riprova di tutte
 * quelle diverse da quella in volo.
 *
 * ⚠️ E si riapre **sempre** — riuscita, guasto o annullamento — perché un
 * cancello che resta chiuso spegne la riprova per sempre, e in silenzio: è il
 * modo peggiore in cui una cosa del genere può rompersi.
 */
export interface ScattoRiprove {
  /** Manda la riprova, se per quella immagine non ce n'è già una in volo. Dice se è partita. */
  premi(id: string, richiesta: RichiestaRiprova): boolean;
  inVolo(id: string): boolean;
}

export const creaScattoRiprove = (gestore: GestoreRiprove): ScattoRiprove => {
  const inVolo = new Set<string>();
  return {
    inVolo: (id: string) => inVolo.has(id),
    premi: (id: string, richiesta: RichiestaRiprova) => {
      if (inVolo.has(id)) return false;
      inVolo.add(id);
      void gestore.riprova(id, richiesta).finally(() => void inVolo.delete(id));
      return true;
    },
  };
};

/** Quel tanto di una conservazione che basta a riconoscerla sullo schermo. */
export interface TenutaMostrata {
  /** ⚠️ La RICEVUTA FIRMATA, che è ciò che identifica davvero quella conservazione. */
  readonly ricevuta: string;
  readonly fase: FaseRiprova;
}

/**
 * Sposta la fase **solo se lo schermo mostra ancora quella conservazione** (15/8).
 *
 * ── IL DIFETTO CHE CHIUDE ──
 * Nella barra dell'editor lo stato è uno solo — l'ultima immagine generata — e
 * la riprova era registrata sotto una chiave costante. Bastava questo: riprova
 * dell'immagine A ancora in volo, si genera l'immagine B, B non riesce a
 * salvarsi, A torna dicendo «riuscita» — e quella parola finiva su B. A chi
 * guarda si diceva che B è al sicuro, e B non è al sicuro.
 *
 * ⚠️ Il confronto è sulla ricevuta e non su un contatore nostro: la ricevuta è
 * firmata dal server e vale per QUELLA conservazione, quindi è l'unica cosa che
 * non può dire di sì a un'immagine diversa.
 */
export const applicaSeStessaTenuta = <T extends TenutaMostrata>(
  corrente: T | null,
  id: string,
  fase: FaseRiprova,
): T | null => {
  if (corrente === null || corrente.ricevuta !== id) return corrente;
  return { ...corrente, fase };
};

export const creaGestoreRiprove = (dipendenze: DipendenzeRiprova): GestoreRiprove => {
  /** Il controllore vivo per ogni immagine: c'è solo mentre la richiesta viaggia. */
  const controllori = new Map<string, AbortController>();
  /** Quanti tentativi ha avuto ogni immagine: serve a sapere chi è il corrente. */
  const tentativi = new Map<string, number>();
  let smontato = false;

  const interrompi = (id: string): void => {
    const controllore = controllori.get(id);
    if (!controllore) return;
    // ⚠️ PRIMA SI REVOCA LA PROPRIETÀ, POI SI ANNULLA (giro correttivo 15/8).
    //
    // `abort()` chiude la connessione; non è una promessa che chi invia se ne
    // accorga. Un `invia` scritto senza passare il segnale — o una risposta
    // già arrivata e ferma in coda ad essere letta — risolve lo stesso. E se
    // il numero del tentativo restasse il suo, quel ritorno si troverebbe
    // ancora **corrente**: scriverebbe sullo schermo, o avviserebbe di un
    // recupero, dopo che qualcuno l'aveva chiuso. Alzare il contatore lo manda
    // in pensione prima che possa succedere, e non dipende dalla buona
    // educazione di chi invia.
    tentativi.set(id, (tentativi.get(id) ?? 0) + 1);
    // ⚠️ E si toglie dalla mappa prima di annullare: `abort()` fa partire
    // subito il rifiuto della promessa, e trovarsi ancora registrati vorrebbe
    // dire cancellare il controllore di chi è appena subentrato.
    controllori.delete(id);
    controllore.abort();
  };

  const smonta = (): void => {
    smontato = true;
    for (const id of [...controllori.keys()]) interrompi(id);
  };

  const riprova = async (id: string, richiesta: RichiestaRiprova): Promise<void> => {
    if (smontato) return;
    // Un tentativo nuovo SOSTITUISCE il precedente: prima lo si chiude.
    interrompi(id);

    const numero = (tentativi.get(id) ?? 0) + 1;
    tentativi.set(id, numero);
    const controllore = new AbortController();
    controllori.set(id, controllore);
    /** Sono ancora io il tentativo corrente, e c'è ancora qualcuno che guarda? */
    const mio = () => !smontato && tentativi.get(id) === numero;

    dipendenze.aggiorna(id, "in-corso");
    try {
      const risposta = await dipendenze.invia(richiesta, controllore.signal);
      if (!mio()) return;
      if (risposta.ok && risposta.corpo.ok === true) {
        dipendenze.aggiorna(id, "recuperata");
        dipendenze.suRecupero?.(id);
        return;
      }
      // WARN RIFIUTO DEFINITIVO vs GUASTO TEMPORANEO (Correzione D).
      // Un 400 — ricevuta scaduta o alterata — non cambia ripetendo la stessa
      // richiesta: insistere terrebbe in vita un pulsante che fallirebbe per
      // sempre. Si smette di offrire la riprova (non-ripetibile), ma il
      // fallimento resta VISIBILE: la superficie mostra comunque «generata ma
      // non salvata». Nessun ciclo: la fase terminale non ripropone la riprova.
      if (risposta.stato !== undefined && eRifiutoDefinitivo(risposta.stato)) {
        dipendenze.aggiorna(id, "non-ripetibile");
        return;
      }
      // Un guasto TEMPORANEO (503, o una rete caduta) si puo ancora ripetere:
      // una riprova che sparisce dopo il primo no lascia la persona senza
      // niente da fare proprio nel momento in cui le serve.
      dipendenze.aggiorna(id, "da-riprovare");
    } catch (errore) {
      // ⚠️ PRIMA di `mio()`: un annullamento non è mai da mostrare, nemmeno
      // quando chi l'ha subìto è ancora il tentativo corrente — succede allo
      // smontaggio, dove non c'è più nessuno schermo da aggiornare.
      if (eInterruzione(errore)) return;
      if (!mio()) return;
      dipendenze.aggiorna(id, "da-riprovare");
    } finally {
      // Solo se il registrato è ancora il mio: se qualcuno è subentrato, il
      // controllore nella mappa è il suo e va lasciato in pace.
      if (controllori.get(id) === controllore) controllori.delete(id);
    }
  };

  return {
    riprova,
    interrompi,
    smonta,
    inCorso: (id: string) => controllori.has(id),
    get attive() {
      return controllori.size;
    },
  };
};
