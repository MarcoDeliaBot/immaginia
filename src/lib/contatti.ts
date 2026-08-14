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
 * Un portfolio esiste per essere trovato: se i contatti nascessero chiusi, la
 * voce 36 sarebbe una funzione che non succede mai a nessuno. Il consenso
 * esplicito resta dov'è utile — **sulla singola richiesta**, che va accettata
 * prima che esista una conversazione — e chi non vuole essere cercato ha
 * `nessuno` a un clic, nelle impostazioni dell'account.
 */
export const PREDEFINITO_CONTATTI: ChiPuoContattare = "tutti";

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
 * Conta anche i `www.` e i domini scritti senza schema, perché è esattamente
 * così che si aggira un conteggio che guarda solo `http`.
 */
export const contaCollegamenti = (testo: string): number => {
  const normalizzato = testo.normalize("NFKC");
  const trovati =
    normalizzato.match(
      /(https?:\/\/|www\.)[^\s]+|\b[a-z0-9-]+\.(com|net|org|io|it|eu|dev|shop|xyz|info|biz|top|link|click)\b/gi,
    ) ?? [];
  return trovati.length;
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
  | "limite-raggiunto";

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
): 400 | 403 | 409 | 429 => {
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
