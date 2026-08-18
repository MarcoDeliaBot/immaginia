// ─────────────────────────────────────────────────────────────────────────────
// CONTATTO FRA CHI CREA E CHI CERCA — le regole, in un modulo puro (voce 36).
//
// ── IL PROBLEMA, DETTO COME LO DICE LA ROADMAP ──
// Portfolio, reputazione e critica ci sono già; manca **il contatto**, cioè il
// motivo per cui uno costruisce un portfolio. E il confine è il rumore: un modo
// di farsi contattare che non diventi una casella di spam.
//
// ── LE TRE DECISIONI CHE STANNO QUI DENTRO ──
// 1. **Una richiesta non è un messaggio.** Chi arriva da fuori non entra nella
//    chat: apre una RICHIESTA, che il destinatario accetta o rifiuta. La
//    conversazione nasce solo dopo il sì — è quello il consenso esplicito, e
//    senza consenso non esiste un filo aperto in cui insistere.
// 2. **Nessun indirizzo di posta cambia di mano.** Né in un verso né
//    nell'altro: chi scrive non vede l'email del creator, e il creator non vede
//    quella di chi scrive. Il contatto vive dentro Immaginia, dove ci sono il
//    blocco e la segnalazione; una email è un canale senza freni.
// 3. **Le regole sono qui, pure, e si applicano sul server.** Questo modulo non
//    legge il database e non guarda l'orologio: prende dei fatti e restituisce
//    un verdetto. È la stessa forma di `lib/critique.ts` e `lib/abuse-detection.ts`,
//    e serve a poterle provare TUTTE senza un database — comprese quelle che in
//    produzione non si riescono a far scattare a comando.
//
// ⚠️ Le stringhe di errore qui sotto sono un CONTRATTO: le legge l'interfaccia
// per scegliere che cosa dire, e le leggono le prove. Cambiarne una è cambiare
// una risposta dell'API.
// ─────────────────────────────────────────────────────────────────────────────

/** Perché si sta scrivendo. Elenco chiuso: il testo libero è il messaggio. */
export const MOTIVI_CONTATTO = [
  "lavoro",
  "collaborazione",
  "preventivo",
  "domanda",
  "altro",
] as const;

export type MotivoContatto = (typeof MOTIVI_CONTATTO)[number];

export const eMotivoContatto = (v: unknown): v is MotivoContatto =>
  typeof v === "string" && (MOTIVI_CONTATTO as readonly string[]).includes(v);

/**
 * Gli stati di una richiesta. Sono quattro e non tre: «ritirata» è di chi ha
 * scritto, «rifiutata» è di chi ha ricevuto, e confonderle vorrebbe dire non
 * saper più rispondere a «chi ha chiuso questa cosa».
 */
export const STATI_CONTATTO = [
  "in_attesa",
  "accettata",
  "rifiutata",
  "ritirata",
] as const;

export type StatoContatto = (typeof STATI_CONTATTO)[number];

export const eStatoContatto = (v: unknown): v is StatoContatto =>
  typeof v === "string" && (STATI_CONTATTO as readonly string[]).includes(v);

/**
 * Chi può aprire una richiesta verso di me.
 *
 * ⚠️ `nessuno` è l'interruttore vero: chi lo sceglie sparisce dai contatti, e
 * il rifiuto è **del server**, non del bottone nascosto. Un'impostazione che
 * vive solo nella grafica non è una protezione.
 */
export const CHI_PUO_CONTATTARE = ["tutti", "seguo", "nessuno"] as const;

export type ChiPuoContattare = (typeof CHI_PUO_CONTATTARE)[number];

export const eChiPuoContattare = (v: unknown): v is ChiPuoContattare =>
  typeof v === "string" && (CHI_PUO_CONTATTARE as readonly string[]).includes(v);

/**
 * Il valore di partenza, e il perché — che è una decisione, non un default
 * tecnico.
 *
 * ── ⚠️ ERA `tutti`, ED È STATO CAMBIATO (15/8, decisione del direttore) ──
 * L'argomento di prima era buono e resta vero per metà: un portfolio esiste per
 * essere trovato, e con i contatti chiusi la voce 36 non succede a nessuno.
 * Vale per chi arriva domani, apre le impostazioni e sceglie.
 *
 * Non vale per chi c'è già. La preferenza assente ripiegava su `tutti`, quindi
 * il giorno della migrazione ogni account esistente sarebbe diventato
 * contattabile **senza aver scelto niente**. Un consenso che nessuno ha dato
 * non si deduce da un valore predefinito: si chiede. E la differenza fra le due
 * strade non è simmetrica — chi parte chiuso e voleva essere trovato perde
 * qualche richiesta finché non se ne accorge; chi parte aperto e non lo voleva
 * ha già ricevuto quello che non voleva ricevere, e indietro non si torna.
 *
 * Quindi si parte da `nessuno`, e l'adesione è un gesto esplicito: le tre
 * scelte stanno nelle impostazioni dell'account, a un clic, e ci sono già.
 *
 * ⚠️ Il prezzo è dichiarato: finché una persona non sceglie, sul suo profilo
 * pubblico il bottone «Contatta» resta spento. È il comportamento voluto, non
 * un guasto — e `politicaContatto` lo disegna così di proposito.
 */
export const PREDEFINITO_CONTATTI: ChiPuoContattare = "nessuno";

/** Il messaggio più corto che si possa chiamare richiesta. */
export const LUNGHEZZA_MINIMA = 30;

/** E il più lungo: oltre, è un allegato travestito. */
export const LUNGHEZZA_MASSIMA = 1_000;

/**
 * Quanti collegamenti può contenere una richiesta.
 *
 * ⚠️ Due, non zero: un cliente vero allega il sito dell'evento o un riferimento,
 * e vietarglielo punirebbe il caso normale per colpire quello raro. Tre o più
 * in trenta righe invece non è una presentazione, è un volantino.
 */
export const MAX_COLLEGAMENTI = 2;

/** Dopo un rifiuto non si riprova per un mese. */
export const GIORNI_DOPO_RIFIUTO = 30;

/** E lo stesso testo non si spedisce a mezzo mondo nella stessa settimana. */
export const GIORNI_DUPLICATO = 7;

/**
 * Quante richieste può aprire una persona in un giorno.
 *
 * ── ⚠️ QUESTO NUMERO SI CONTA NEL DATABASE, NON IN UNA ISTANZA ──
 * C'era già un limite con lo stesso valore, e viveva in una mappa in memoria
 * (`lib/rate-limit.ts`): in serverless ogni istanza ha la sua, quindi «cinque
 * al giorno» diventava cinque al giorno PER ISTANZA. Per la difesa principale
 * della voce 36 — il numero più basso di tutta l'applicazione, messo lì
 * apposta — non è abbastanza: chi ripete la chiamata mentre la piattaforma
 * scala ottiene un multiplo che nessuno ha deciso.
 *
 * Il conteggio vero adesso è una lettura sulla tabella delle richieste, che
 * tutte le istanze condividono. Quello in memoria resta come freno alla
 * raffica: vede anche i tentativi che non diventano righe, e risponde senza
 * toccare il database. Guardano cose diverse, servono tutti e due.
 */
export const LIMITE_GIORNALIERO = 5;

/** La finestra su cui si conta, in ore. */
export const ORE_LIMITE_GIORNALIERO = 24;

/**
 * Il testo, ridotto alla sua sostanza: serve a riconoscere due richieste
 * uguali mandate a persone diverse, che è la forma del volantino.
 *
 * ⚠️ `NFKC` prima di tutto: senza, «ＣＩＡＯ» a larghezza piena e «ciao» sono due
 * stringhe diverse e il duplicato passa. È la stessa normalizzazione di
 * `normalizeSocialText` in `social-integrity.ts`, e non è un caso: se un
 * giorno divergessero, il duplicato dei commenti e quello dei contatti
 * risponderebbero in modo diverso alla stessa domanda.
 */
export const normalizzaTesto = (testo: string): string =>
  testo
    .normalize("NFKC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase()
    .slice(0, 500);

/**
 * L'impronta di una richiesta: motivo più testo normalizzato.
 *
 * Non è una firma crittografica e non pretende di esserlo — è una chiave di
 * confronto. Chi la legge sa che cosa confronta.
 */
export const improntaRichiesta = (
  motivo: string,
  messaggio: string,
): string => `${String(motivo).trim().toLowerCase()}|${normalizzaTesto(messaggio)}`;

/**
 * Quanti indirizzi web ci sono nel testo.
 *
 * ── ⚠️ PERCHÉ NON C'È PIÙ UN ELENCO DI SUFFISSI ──
 * Ce n'era uno, chiuso: com, net, org, io, it, eu, dev, shop, xyz, info, biz,
 * top, link, click. Fuori da lì il conteggio era zero — e dentro non c'era
 * nessuno degli accorciatori, che sono lo strumento tipico di chi manda
 * volantini. Misurato prima della correzione: tre `bit.ly` in un messaggio
 * davano 0, e lo stesso `t.co`, `t.me`, `.co`, `.ru`, `.app`. Il controllo
 * fermava il cliente onesto che allega il sito dell'evento e lasciava passare
 * esattamente il caso per cui era stato scritto.
 *
 * Adesso un suffisso è una sequenza di lettere da 2 a 24: vale per quelli di
 * oggi e per quelli che escono domani, senza che nessuno aggiorni un elenco.
 *
 * ── ⚠️ LE MAIUSCOLE: LA PRIMA VERSIONE LE PERDEVA TUTTE ──
 * Il riconoscitore leggeva solo minuscolo. La ragione era buona a metà —
 * respingere «ho finito.Il giorno dopo», il punto fermo senza spazio — ma il
 * prezzo non era stato misurato: gli host non distinguono maiuscole e
 * minuscole, e `BIT.LY`, `T.CO`, `T.ME`, `Example.PHOTOGRAPHY` tornavano tutti
 * a contare ZERO. Cioè il difetto di partenza, con il Bloc Maiusc premuto: un
 * volantino intero scritto in maiuscolo passava la soglia. Misurato.
 *
 * Quello che separa `BIT.LY` da `finito.Il` non è «minuscolo», è
 * l'**uniformità del suffisso**: un suffisso vero si scrive tutto minuscolo o
 * tutto maiuscolo, mentre `Il`, `Ok`, `Ma` sono Capitalizzati — che è la forma
 * dell'inizio di frase, non quella di un indirizzo.
 *
 * ── LE DIFESE, OGNUNA CON LA SUA PROVA ──
 *  · il suffisso vuole almeno DUE lettere (`e.g.`, `i.e.` non contano) ed è
 *    **uniforme**: `[a-z]{2,24}` oppure `[A-Z]{2,24}`, mai `Capitalizzato`;
 *  · l'etichetta subito prima del suffisso deve contenere una LETTERA. Serve
 *    solo da quando si accettano le maiuscole: senza, `3.IL` diventerebbe un
 *    indirizzo. Prima era respinto di riflesso dal vincolo minuscolo, non da
 *    una regola sua — e un riflesso non è una protezione;
 *  · quello che tocca una chiocciola è posta e non un collegamento, da tutte e
 *    due le parti: in `mario.rossi@esempio.com` non c'è niente da contare.
 *
 * ── ⚠️ LE ABBREVIAZIONI DI PROSA, E PERCHÉ «INNOCUE» ERA PREZZATO MALE ──
 * «p.es.» (it), «p.ej.» (es), «p.ex.» (pt/fr/ca) hanno la forma esatta di un
 * host: una lettera, punto, due lettere. Erano state dichiarate innocue perché
 * «la soglia è più di due, ne servirebbero tre». Il conto era sbagliato: il
 * conteggio è UNO SOLO, e le abbreviazioni si sommano ai collegamenti veri.
 * Il modo realistico di cadere non è scriverne tre, è
 *
 *     due riferimenti legittimi — il massimo consentito — PIÙ UNA abbreviazione
 *
 * cioè il cliente in buona fede che allega il sito dell'evento e il programma e
 * scrive «p.es.» una volta. Per chi scrive così la soglia effettiva non era
 * due: era due meno le abbreviazioni. E l'italiano è la lingua principale del
 * prodotto, lo spagnolo una di quelle supportate.
 *
 * ── L'ECCEZIONE, E PERCHÉ È STRETTA ──
 * Quello che separa l'abbreviazione dall'host non è il suffisso — quella strada
 * porta a un elenco di suffissi, che è la trappola da cui veniamo. È **il punto
 * fermo che l'abbreviazione si porta dietro**, unito a una prima etichetta di
 * UNA sola lettera. Vedi `paresAbbreviazione` più sotto.
 *
 * Non tocca né le maiuscole né la soglia: `t.co/xyz` è seguito da una barra,
 * `bit.ly` ha tre lettere davanti, `esempio.com.` a fine frase ne ha sette.
 *
 * ── I DUE RESIDUI, DICHIARATI ──
 *  · «p.es» SENZA punto finale: la forma è identica a `t.co` e l'eccezione non
 *    si applica. Raro, perché un'abbreviazione il punto ce l'ha per definizione;
 *  · «finito.IL», la frase nuova tutta maiuscola attaccata al punto fermo. Non
 *    esiste una regola generale che la separi da un host maiuscolo legittimo —
 *    `finito.IL` e `ESEMPIO.IT` hanno la stessa forma — e inventarne una ad hoc
 *    riaprirebbe il buco delle maiuscole. Resta, ed è raro: richiede una parola
 *    intera in maiuscolo subito dopo un punto senza spazio.
 *  · («Bit.Ly», il dominio in Iniziali Maiuscole, resta un falso negativo.)
 */
const CON_SCHEMA = /(?:https?:\/\/|www\.)[^\s<>"'()[\]«»]+/gi;

const HOST_NUDO =
  /(?<![@\w.-])(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)*[A-Za-z0-9]*[A-Za-z][A-Za-z0-9]*\.(?:[a-z]{2,24}|[A-Z]{2,24})(?![\w.-]*@)\b(?:\/[^\s<>"'()[\]«»]*)?/g;

/**
 * L'abbreviazione di prosa: prima etichetta di UNA lettera, e subito dopo la
 * corrispondenza il punto fermo che l'abbreviazione si porta dietro.
 *
 * ⚠️ Le due condizioni servono tutte e due, e nessuna da sola basterebbe:
 *  · solo il punto finale assolverebbe «esempio.com.» a fine frase;
 *  · solo l'etichetta di una lettera assolverebbe `t.co` e `t.me`, che sono
 *    accorciatori veri e vanno contati.
 * Insieme lasciano fuori esattamente `p.es.`, `p.ej.`, `p.ex.` e i loro pari,
 * senza nominare nessun suffisso e senza guardare le maiuscole.
 */
const paresAbbreviazione = (corrispondenza: string, carattereDopo: string | undefined): boolean =>
  carattereDopo === "." && corrispondenza.indexOf(".") === 1;

export const contaCollegamenti = (testo: string): number => {
  const normalizzato = testo.normalize("NFKC");

  // Prima quelli con schema o `www.`: sono certi, e occupano un tratto di testo
  // che l'host nudo non deve poi contare una seconda volta.
  const tratti: Array<[number, number]> = [];
  for (const trovato of normalizzato.matchAll(CON_SCHEMA)) {
    tratti.push([trovato.index, trovato.index + trovato[0].length]);
  }

  let nudi = 0;
  for (const trovato of normalizzato.matchAll(HOST_NUDO)) {
    const dentroUnAltro = tratti.some(
      ([da, a]) => trovato.index >= da && trovato.index < a,
    );
    if (dentroUnAltro) continue;
    const dopo = normalizzato[trovato.index + trovato[0].length];
    if (paresAbbreviazione(trovato[0], dopo)) continue;
    nudi += 1;
  }
  return tratti.length + nudi;
};

/** I motivi per cui una richiesta non parte. Stringhe stabili: sono un contratto. */
export type MotivoRifiuto =
  | "se-stesso"
  | "contatti-chiusi"
  | "solo-seguiti"
  | "bloccato"
  | "motivo-non-valido"
  | "troppo-corto"
  | "troppo-lungo"
  | "troppi-collegamenti"
  | "duplicato"
  | "gia-in-attesa"
  | "gia-accettata"
  | "rifiutata-di-recente"
  | "limite-raggiunto"
  /**
   * ⚠️ Il database non ha potuto scrivere, e non si sa altro. NON è
   * `gia-in-attesa`: quella frase afferma che esiste una richiesta aperta, e
   * qui non lo sappiamo. Vedi `EsitoScrittura` in `contatti-store.ts`.
   */
  | "non-disponibile";

export type Verdetto =
  | { ok: true }
  | { ok: false; motivo: MotivoRifiuto };

const NO = (motivo: MotivoRifiuto): Verdetto => ({ ok: false, motivo });
const SI: Verdetto = { ok: true };

/**
 * La FORMA della richiesta: motivo ammesso, testo di lunghezza sensata, non un
 * volantino di collegamenti. Non sa niente delle due persone coinvolte.
 */
export const validaRichiesta = (input: {
  motivo: unknown;
  messaggio: unknown;
}): Verdetto => {
  if (!eMotivoContatto(input.motivo)) return NO("motivo-non-valido");
  const messaggio = typeof input.messaggio === "string" ? input.messaggio.trim() : "";
  if (messaggio.length < LUNGHEZZA_MINIMA) return NO("troppo-corto");
  if (messaggio.length > LUNGHEZZA_MASSIMA) return NO("troppo-lungo");
  if (contaCollegamenti(messaggio) > MAX_COLLEGAMENTI) return NO("troppi-collegamenti");
  return SI;
};

/** I fatti sulle due persone, raccolti da chi ha il database. */
export interface FattiContatto {
  mittenteId: string;
  destinatarioId: string;
  /** L'impostazione del DESTINATARIO. */
  preferenza: ChiPuoContattare;
  /** Blocco in un verso qualsiasi. */
  bloccato: boolean;
  /** Il destinatario segue il mittente (serve per l'impostazione «seguo»). */
  destinatarioSegueMittente: boolean;
  /** C'è già una richiesta aperta fra i due. */
  giaInAttesa: boolean;
  /**
   * Fra i due c'è già un contatto ACCETTATO, in un verso qualsiasi.
   *
   * ⚠️ Questo fatto è arrivato per ultimo, e da una prova in browser. Il
   * profilo il bottone «Contatta» lo nasconde già quando il contatto è
   * accettato — ma nasconderlo è tutto quello che faceva: il server la
   * richiesta la scriveva lo stesso, e chi rifaceva la chiamata a mano poteva
   * continuare a far suonare la campanella di una persona che gli aveva già
   * detto di sì. Una regola che vive solo nell'interfaccia non è una regola.
   */
  giaAccettata: boolean;
  /** Il destinatario ha rifiutato una richiesta di recente. */
  rifiutataDiRecente: boolean;
  /** Lo stesso testo è già partito nei giorni scorsi (anche verso altri). */
  duplicata: boolean;
}

/**
 * Il verdetto sulla RELAZIONE. L'ordine dei controlli non è casuale: prima
 * quelli che valgono sempre (se stesso, blocco, porta chiusa), poi quelli che
 * dipendono dalla storia recente.
 *
 * ⚠️ **Il blocco viene prima della porta chiusa** di proposito: a chi è
 * bloccato si risponde come a chiunque altro trovi la porta chiusa? No — si
 * risponde `bloccato` al server e si dice *la stessa frase neutra* all'utente.
 * La distinzione serve al registro delle prove, non allo schermo di chi scrive:
 * far capire a qualcuno di essere stato bloccato è un modo di farglielo sapere.
 */
export const valutaRelazione = (fatti: FattiContatto): Verdetto => {
  if (fatti.mittenteId === fatti.destinatarioId) return NO("se-stesso");
  if (fatti.bloccato) return NO("bloccato");
  if (fatti.preferenza === "nessuno") return NO("contatti-chiusi");
  if (fatti.preferenza === "seguo" && !fatti.destinatarioSegueMittente) {
    return NO("solo-seguiti");
  }
  // Prima di «ce n'è già una aperta»: chi ha già detto sì non deve ricevere
  // richieste, deve ricevere messaggi. La chat è aperta, ed è quello il posto.
  if (fatti.giaAccettata) return NO("gia-accettata");
  if (fatti.giaInAttesa) return NO("gia-in-attesa");
  if (fatti.rifiutataDiRecente) return NO("rifiutata-di-recente");
  if (fatti.duplicata) return NO("duplicato");
  return SI;
};

/**
 * Lo stato HTTP giusto per ogni rifiuto.
 *
 * ⚠️ Non è pedanteria: un 400 dice «hai sbagliato tu, correggi», un 403 dice
 * «non puoi, non insistere», un 409 dice «c'è già», un 429 dice «riprova più
 * tardi». Un client che riceve sempre 400 riprova all'infinito con lo stesso
 * corpo — ed è esattamente il comportamento che qui vogliamo evitare.
 */
export const statoHttpDelRifiuto = (
  motivo: MotivoRifiuto,
): 400 | 403 | 409 | 429 | 503 => {
  switch (motivo) {
    case "motivo-non-valido":
    case "troppo-corto":
    case "troppo-lungo":
    case "troppi-collegamenti":
      return 400;
    case "gia-in-attesa":
    case "gia-accettata":
      return 409;
    case "limite-raggiunto":
      return 429;
    // ⚠️ 503 e non 409: un 409 dice «c'è già», cioè afferma l'esistenza di una
    // richiesta che nessuno ha visto. Un servizio muto è muto, e chi riprova
    // fra un minuto fa la cosa giusta.
    case "non-disponibile":
      return 503;
    default:
      return 403;
  }
};

/**
 * I codici che il server puo' mandare a chi scrive.
 *
 * ⚠️ SONO MENO DEI MOTIVI VERI, E QUESTA E' TUTTA LA FUNZIONE. Blocco, contatti
 * spenti e «solo chi seguo» diventano lo stesso codice: `chiusi`. Non e' una
 * semplificazione — e' la stessa protezione che c'e' sullo schermo, portata
 * dove conta davvero. Prima il testo era identico ma il corpo della risposta
 * portava la parola «bloccato»: bastava aprire gli strumenti del browser per
 * scoprire di essere stati bloccati, e una protezione che si aggira aprendo una
 * finestra non e' una protezione.
 *
 * Il motivo vero resta nel verdetto interno — che decide — e nelle prove, che
 * lo verificano. Fuori non esce.
 */
export const MOTIVI_PUBBLICI = [
  "chiusi",
  "se-stesso",
  "gia-in-attesa",
  "gia-in-contatto",
  "rifiutata",
  "duplicato",
  "limite",
  "corto",
  "lungo",
  "collegamenti",
  "motivo",
  "non-disponibile",
] as const;

export type MotivoPubblico = (typeof MOTIVI_PUBBLICI)[number];

export const motivoPubblico = (motivo: MotivoRifiuto): MotivoPubblico => {
  switch (motivo) {
    case "bloccato":
    case "contatti-chiusi":
    case "solo-seguiti":
      return "chiusi";
    case "se-stesso":
      return "se-stesso";
    case "gia-in-attesa":
      return "gia-in-attesa";
    // ⚠️ Ha un codice SUO e non riusa «gia-in-attesa»: le due frasi dicono cose
    // diverse a chi le legge. «Hai una richiesta in attesa» vuol dire aspetta;
    // «siete già in contatto» vuol dire vai in chat, che è un'altra azione.
    case "gia-accettata":
      return "gia-in-contatto";
    case "rifiutata-di-recente":
      return "rifiutata";
    case "duplicato":
      return "duplicato";
    case "limite-raggiunto":
      return "limite";
    case "troppo-corto":
      return "corto";
    case "troppo-lungo":
      return "lungo";
    case "troppi-collegamenti":
      return "collegamenti";
    // ⚠️ Non collassa su nessun altro codice: «non ho potuto scrivere» è una
    // cosa sua, e l'interfaccia la traduce con la frase generica invece di
    // inventare uno stato che non c'è.
    case "non-disponibile":
      return "non-disponibile";
    default:
      return "motivo";
  }
};

/**
 * I passaggi di stato ammessi, e da chi.
 *
 * Una richiesta accettata non torna in attesa, e una ritirata non si accetta:
 * senza questa tabella «lo stato» sarebbe solo una colonna di testo che
 * chiunque può riscrivere con una richiesta HTTP fatta a mano.
 */
export const AZIONI_CONTATTO = ["accetta", "rifiuta", "ritira"] as const;

export type AzioneContatto = (typeof AZIONI_CONTATTO)[number];

/**
 * ⚠️ Questa guardia serve alla ROTTA, e serve **prima dell'accesso**.
 *
 * `/api/contatti/:id/:azione` combacia anche con parole che non sono azioni —
 * `elimina`, `leggi`, qualunque cosa uno provi a mano. Se a filtrarle è solo il
 * validatore, che gira dopo `verifyAuth()`, un tentativo senza sessione riceve
 * 401: cioè «questo indirizzo esiste, entra e riprova». È poca cosa, ed è
 * comunque un'informazione che non abbiamo motivo di regalare. Con la guardia
 * davanti, una parola che non è un'azione riceve 404 senza toccare né la
 * sessione né il database.
 */
export const eAzioneContatto = (v: unknown): v is AzioneContatto =>
  typeof v === "string" && (AZIONI_CONTATTO as readonly string[]).includes(v);

export const attoreDellAzione: Record<AzioneContatto, "destinatario" | "mittente"> = {
  accetta: "destinatario",
  rifiuta: "destinatario",
  ritira: "mittente",
};

export const statoDopo: Record<AzioneContatto, StatoContatto> = {
  accetta: "accettata",
  rifiuta: "rifiutata",
  ritira: "ritirata",
};

/** Si agisce solo su una richiesta ancora in attesa. */
export const azioneAmmessa = (
  stato: StatoContatto,
  azione: AzioneContatto,
): boolean => stato === "in_attesa" && azione in statoDopo;

/**
 * Chi può scriversi in chat: gli amici (regola S4, invariata) **oppure** chi ha
 * una richiesta di contatto accettata. È l'unico punto in cui la voce 36 tocca
 * i messaggi privati, e lo fa allargando il permesso, non cambiandolo.
 */
export const possonoScriversi = (fatti: {
  amici: boolean;
  contattoAccettato: boolean;
}): boolean => fatti.amici || fatti.contattoAccettato;
