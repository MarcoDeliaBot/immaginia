// ─────────────────────────────────────────────────────────────────────────────
// LA RICEVUTA DELLA RIPROVA (voce 131, giro correttivo del 15/8).
//
// ── IL DIFETTO CHE QUESTO MODULO CHIUDE ──
// La riprova accettava, da chiunque avesse un account pagante, una chiave UUID
// inventata sul momento e byte qualunque che `sharp` sapesse leggere. Il
// prefisso `generate/<utente>/` impediva di scrivere sui file altrui — quello
// era vero e verificato — ma non diceva niente sul fatto che quei byte li
// avessimo generati noi. Una rotta chiamata «riprova» era un deposito di
// immagini arbitrarie.
//
// ── CHE COS'E' UNA RICEVUTA ──
// Un gettone firmato che chi consegna emette SOLO quando la conservazione non
// e' riuscita, e che dice: «a questa persona, per questa chiave, ho consegnato
// byte con questa impronta, di questo tipo, di queste misure, con un prompt di
// questa impronta, adesso, e fino a fra quindici minuti». La riprova non crede
// piu' a niente che arrivi dal browser: rilegge i byte e li confronta con
// quello che la ricevuta dichiara.
//
// ── ⚠️ NIENTE STATO, E NON PER PIGRIZIA ──
// L'alternativa era una tabella di riprove in sospeso. Ma la ricevuta si emette
// **proprio quando la conservazione e' appena fallita**, e nel caso peggiore ha
// fallito perche' il database non risponde: scrivere una riga li' vorrebbe dire
// non offrire nessuna riprova esattamente nel caso che questa voce esiste per
// chiudere. La firma non ha bisogno di niente che possa essere giu'.
// Il prezzo, detto invece che nascosto: dentro i quindici minuti la ricevuta
// non si puo' revocare. L'idempotenza continua a reggersi dove si reggeva
// prima — la chiave primaria di `immagine_generata` e `ON CONFLICT DO NOTHING`.
//
// ── ⚠️ E QUI IL SEGRETO NON HA UN RIPIEGO DI SVILUPPO ──
// `verify-token.ts`, `team-invite.ts` e `features/images/providers.ts` tornano
// una stringa fissa quando `AUTH_SECRET` manca fuori da produzione. Per questa
// firma sarebbe il difetto peggiore: con un segreto noto e costante chiunque
// costruisce una ricevuta valida, e la costruisce PROPRIO dove girano le prove
// che dovrebbero accorgersene. Qui si solleva sempre. Chi consegna se ne fa
// carico smettendo di offrire la riprova — mai offrendone una insicura.
// ─────────────────────────────────────────────────────────────────────────────
import { createHmac, timingSafeEqual } from "node:crypto";

/** La versione del formato: cambia con la forma di cio' che si firma. */
export const VERSIONE_RICEVUTA = "v1";

/**
 * Il dominio della firma.
 *
 * ⚠️ Sta DENTRO il messaggio firmato, non accanto: senza, un gettone firmato
 * altrove con lo stesso `AUTH_SECRET` — un invito, una verifica email, un URL
 * del proxy immagini — potrebbe valere anche qui.
 */
export const SCOPO_RICEVUTA = `immaginia/conservazione-riprova/${VERSIONE_RICEVUTA}`;

/**
 * Quanto vive una ricevuta, al massimo.
 *
 * ⚠️ E' un TETTO, non un valore predefinito da alzare: e' la finestra in cui
 * una ricevuta rubata resta spendibile, e non essendoci revoca e' l'unica cosa
 * che la limita. Quindici minuti sono anche il tempo oltre il quale la riprova
 * non serve piu' a nessuno: la pagina dice che ricaricando l'immagine sparisce.
 */
export const TTL_MASSIMO_MS = 15 * 60_000;

export interface DatiRicevuta {
  readonly userId: string;
  readonly chiave: string;
  /** SHA-256 esadecimale dei byte consegnati. */
  readonly sha256: string;
  /** Il tipo VERO, letto sui byte da `tipoImmagineReale`. */
  readonly contentType: string;
  readonly width: number;
  readonly height: number;
  /** SHA-256 esadecimale del prompt esatto: il testo non viaggia. */
  readonly promptSha256: string;
  readonly emessaIl: number;
  readonly scadeIl: number;
}

export type MotivoRifiuto = "formato" | "firma" | "scaduta" | "senza-segreto";

export type EsitoVerifica =
  | { readonly ok: true; readonly dati: DatiRicevuta }
  | { readonly ok: false; readonly motivo: MotivoRifiuto };

export interface OpzioniRicevuta {
  /** Iniettabile per le prove; in produzione manca e vale `segretoDiFirma`. */
  readonly segreto?: () => string;
  /** Iniettabile per le prove: una scadenza si prova con un orologio fermo. */
  readonly adesso?: () => number;
}

/**
 * Il segreto, con il ripiego legacy che il repository gia' ammette.
 *
 * ⚠️ Solleva SEMPRE se manca: vedi in cima. `AUTH_SECRET` e' obbligatoria in
 * `lib/ambiente.ts`, quindi in un ambiente configurato questo non capita mai.
 */
export const segretoDiFirma = (): string => {
  const valore =
    process.env.AUTH_SECRET?.trim() || process.env.NEXTAUTH_SECRET?.trim();
  if (!valore) {
    throw new Error("AUTH_SECRET is required to sign conservation retry receipts");
  }
  return valore;
};

/**
 * Il messaggio firmato, in forma canonica.
 *
 * ⚠️ OGNI CAMPO PORTA LA PROPRIA LUNGHEZZA (`12:image/png`), e non e'
 * pedanteria: separando con un carattere qualunque, un campo che contenesse il
 * separatore potrebbe spostare il confine con quello accanto e far leggere alla
 * verifica campi diversi da quelli firmati. Con la lunghezza davanti non esiste
 * nessuna coppia di campi diversi che produca la stessa stringa.
 */
const canonico = (d: DatiRicevuta): string => {
  const pezzo = (v: string | number) => {
    const s = String(v);
    return `${Buffer.byteLength(s, "utf8")}:${s}`;
  };
  return [
    SCOPO_RICEVUTA,
    pezzo(d.userId),
    pezzo(d.chiave),
    pezzo(d.sha256),
    pezzo(d.contentType),
    pezzo(d.width),
    pezzo(d.height),
    pezzo(d.promptSha256),
    pezzo(d.emessaIl),
    pezzo(d.scadeIl),
  ].join("");
};

const firma = (messaggio: string, segreto: string) =>
  createHmac("sha256", segreto).update(messaggio, "utf8").digest("base64url");

/** Rilegge la forma canonica. `null` se non e' quella che scriviamo noi. */
const daCanonico = (messaggio: string): DatiRicevuta | null => {
  if (!messaggio.startsWith(SCOPO_RICEVUTA)) return null;
  let resto = Buffer.from(messaggio.slice(SCOPO_RICEVUTA.length), "utf8");
  const campi: string[] = [];
  while (resto.length > 0) {
    const duePunti = resto.indexOf(0x3a);
    if (duePunti <= 0) return null;
    const lunghezza = Number(resto.subarray(0, duePunti).toString("latin1"));
    if (!Number.isSafeInteger(lunghezza) || lunghezza < 0) return null;
    const inizio = duePunti + 1;
    if (inizio + lunghezza > resto.length) return null;
    campi.push(resto.subarray(inizio, inizio + lunghezza).toString("utf8"));
    resto = resto.subarray(inizio + lunghezza);
  }
  if (campi.length !== 9) return null;
  const [userId, chiave, sha256, contentType, width, height, promptSha256, emessaIl, scadeIl] =
    campi;
  const numero = (s: string) => (/^\d+$/.test(s) ? Number(s) : Number.NaN);
  const dati: DatiRicevuta = {
    userId,
    chiave,
    sha256,
    contentType,
    width: numero(width),
    height: numero(height),
    promptSha256,
    emessaIl: numero(emessaIl),
    scadeIl: numero(scadeIl),
  };
  if (![dati.width, dati.height, dati.emessaIl, dati.scadeIl].every(Number.isSafeInteger)) {
    return null;
  }
  return dati;
};

/**
 * Emette la ricevuta. Solleva se il segreto manca: chi chiama decide se questo
 * significa «nessuna riprova offerta» (la consegna) o un guasto.
 */
export const emettiRicevuta = (
  campi: Omit<DatiRicevuta, "emessaIl" | "scadeIl">,
  opzioni: OpzioniRicevuta & { readonly ttlMs?: number } = {},
): string => {
  const segreto = (opzioni.segreto ?? segretoDiFirma)();
  const emessaIl = (opzioni.adesso ?? Date.now)();
  // ⚠️ Il tetto e' un minimo fra i due: chiedere di piu' non allunga niente.
  const ttl = Math.min(
    Math.max(1, Math.floor(opzioni.ttlMs ?? TTL_MASSIMO_MS)),
    TTL_MASSIMO_MS,
  );
  const dati: DatiRicevuta = { ...campi, emessaIl, scadeIl: emessaIl + ttl };
  const messaggio = canonico(dati);
  const payload = Buffer.from(messaggio, "utf8").toString("base64url");
  return `${payload}.${firma(messaggio, segreto)}`;
};

/**
 * Verifica firma, dominio e scadenza. **Non solleva mai**: un gettone
 * malformato e' un rifiuto, non un 500 — e un 500 e' un modo di dire a chi
 * prova «qui c'e' qualcosa».
 */
export const verificaRicevuta = (
  grezza: unknown,
  opzioni: OpzioniRicevuta = {},
): EsitoVerifica => {
  if (typeof grezza !== "string" || grezza.length === 0) {
    return { ok: false, motivo: "formato" };
  }
  const pezzi = grezza.split(".");
  if (pezzi.length !== 2 || !pezzi[0] || !pezzi[1]) {
    return { ok: false, motivo: "formato" };
  }

  let segreto: string;
  try {
    segreto = (opzioni.segreto ?? segretoDiFirma)();
  } catch {
    // ⚠️ SI CHIUDE. Senza segreto non si puo' distinguere una ricevuta vera da
    // una inventata, e «non lo so» qui deve valere «no».
    return { ok: false, motivo: "senza-segreto" };
  }

  let messaggio: string;
  try {
    messaggio = Buffer.from(pezzi[0], "base64url").toString("utf8");
  } catch {
    return { ok: false, motivo: "formato" };
  }

  const attesa = Buffer.from(firma(messaggio, segreto), "utf8");
  const arrivata = Buffer.from(pezzi[1], "utf8");
  // ⚠️ La lunghezza si confronta PRIMA: `timingSafeEqual` solleva su buffer di
  // lunghezze diverse, e un gettone corto diventerebbe un 500.
  if (attesa.length !== arrivata.length || !timingSafeEqual(attesa, arrivata)) {
    return { ok: false, motivo: "firma" };
  }

  const dati = daCanonico(messaggio);
  // La firma regge ma la forma non e' la nostra: e' comunque un rifiuto di
  // formato, non un'accettazione a meta'.
  if (!dati) return { ok: false, motivo: "formato" };

  const adesso = (opzioni.adesso ?? Date.now)();
  // ⚠️ All'istante esatto della scadenza e' gia' scaduta, e una emessa nel
  // futuro non vale: due confini scritti, non lasciati al caso.
  if (adesso >= dati.scadeIl || adesso < dati.emessaIl) {
    return { ok: false, motivo: "scaduta" };
  }
  return { ok: true, dati };
};
