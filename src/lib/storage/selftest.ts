// ─────────────────────────────────────────────────────────────────────────────
// LA PROVA CHE LO STORAGE FUNZIONA DAVVERO (27/7).
//
// ── PERCHÉ `configured: true` NON BASTAVA ──
// `/api/storage-status` diceva soltanto **quali variabili d'ambiente ci sono**.
// Una coppia di chiavi sbagliata, un token con i soli permessi di lettura, un
// bucket cancellato: tutti e tre danno `configured: true` e poi falliscono al
// primo salvataggio vero, in silenzio.
//
// Il 27 luglio la cosa è diventata concreta: `STORAGE_SECRET_KEY` era stata
// riempita, `configured` era passato a `true`, e non c'era **nessun modo** di
// sapere se la chiave fosse quella giusta — perché la verifica naturale
// («salva un progetto con una foto e guarda se l'oggetto compare») passa dal
// database, che in quel momento rifiutava ogni query per quota esaurita.
//
// ── PERCHÉ SCRITTURA E NON SOLO LETTURA ──
// Un controllo di sola lettura (elencare il bucket) proverebbe meno di quello
// che serve: l'applicazione ci SCRIVE. Un token con i soli permessi di lettura
// passerebbe il controllo e fallirebbe in produzione — cioè il controllo
// mentirebbe, che è il difetto che stiamo togliendo, non aggiungendo.
//
// Quindi: scrive, rilegge, confronta il contenuto, cancella. Su una chiave
// FISSA sotto `_diagnostica/`, quindi nessuno può riempire il bucket
// ripetendola, e il contenuto è una manciata di byte.
// ─────────────────────────────────────────────────────────────────────────────
import { getStorage } from "@/lib/storage";

export type StorageCheck =
  /** Scritto, riletto identico e cancellato: la configurazione funziona. */
  | "ok"
  /** Le variabili non ci sono nemmeno tutte: non c'è niente da provare. */
  | "non-configurato"
  /** Le credenziali sono state rifiutate. */
  | "credenziali-rifiutate"
  /** Il token non può scrivere: legge e basta. */
  | "senza-permesso-scrittura"
  /** Il bucket non esiste o non è raggiungibile a quell'indirizzo. */
  | "bucket-irraggiungibile"
  /** Ha scritto, ma rileggendo è tornato altro: qualcosa non torna. */
  | "riletto-diverso"
  /** Ha fallito per un motivo che non rientra nei casi noti. */
  | "errore-sconosciuto";

/** La chiave di prova. Fissa: ripeterla non fa crescere niente. */
export const CHIAVE_PROVA = "_diagnostica/immaginia-selftest.txt";

/**
 * Il codice d'errore grezzo di S3/R2, ripulito.
 *
 * ── PERCHE' SERVE, E PERCHE' NON BASTA LA CLASSIFICAZIONE ──
 * `credenziali-rifiutate` copre DUE guasti con rimedi diversi:
 * `InvalidAccessKeyId` (l'Access Key ID non esiste piu': il token e' stato
 * rigenerato) e `SignatureDoesNotMatch` (l'ID e' buono, e' il Secret a non
 * corrispondere). Senza il codice si aggiornano tutte e due le variabili
 * tirando a indovinare — ed e' esattamente quello che stava succedendo il 27/7.
 *
 * Non e' un segreto: sono nomi pubblici del protocollo S3. Ma si ripulisce
 * comunque — solo lettere, e al massimo quaranta — perche' da un errore di rete
 * puo' arrivare di tutto, indirizzi compresi.
 */
export const rawErrorCode = (errore: unknown): string | null => {
  let corrente: unknown = errore;
  for (let i = 0; i < 5 && corrente; i += 1) {
    const o = corrente as { Code?: unknown; code?: unknown; name?: unknown };
    for (const v of [o.Code, o.code, o.name]) {
      if (typeof v === "string" && /^[A-Za-z]{3,40}$/.test(v) && v !== "Error") return v;
    }
    corrente = (corrente as { cause?: unknown })?.cause;
  }
  return null;
};

const testoDi = (errore: unknown): string => {
  const pezzi: string[] = [];
  let corrente: unknown = errore;
  for (let i = 0; i < 5 && corrente; i += 1) {
    if (corrente instanceof Error) pezzi.push(corrente.message, corrente.name);
    else if (typeof corrente === "string") pezzi.push(corrente);
    else if (typeof corrente === "object") {
      const o = corrente as { message?: unknown; Code?: unknown; name?: unknown };
      for (const v of [o.message, o.Code, o.name]) if (typeof v === "string") pezzi.push(v);
    }
    corrente = (corrente as { cause?: unknown })?.cause;
  }
  return pezzi.join(" | ").toLowerCase();
};

/**
 * Classifica il fallimento in un motivo che dice cosa cambiare.
 *
 * «Non ha funzionato» manda a rifare tutto da capo. «Il token non può
 * scrivere» dice quale casella spuntare su Cloudflare.
 */
export const classifyStorageError = (errore: unknown): StorageCheck => {
  const t = testoDi(errore);
  if (!t) return "errore-sconosciuto";
  if (
    t.includes("signaturedoesnotmatch") ||
    t.includes("invalidaccesskeyid") ||
    t.includes("invalid credentials") ||
    t.includes("unauthorized")
  ) {
    return "credenziali-rifiutate";
  }
  if (t.includes("accessdenied") || t.includes("forbidden") || t.includes("403")) {
    return "senza-permesso-scrittura";
  }
  if (
    t.includes("nosuchbucket") ||
    t.includes("enotfound") ||
    t.includes("econnrefused") ||
    t.includes("fetch failed")
  ) {
    return "bucket-irraggiungibile";
  }
  return "errore-sconosciuto";
};

/** Le frasi, una per esito: dicono cosa fare, non solo cosa è successo. */
export const STORAGE_CHECK_HINT: Record<StorageCheck, string> = {
  ok: "Scritto, riletto identico e cancellato: lo storage funziona davvero.",
  "non-configurato":
    "Mancano ancora delle variabili: guarda l'elenco qui sopra per sapere quali.",
  "credenziali-rifiutate":
    "La coppia di chiavi non e' valida. Guarda `code`: InvalidAccessKeyId significa che l'Access Key ID non esiste piu' (token rigenerato, aggiorna entrambe); SignatureDoesNotMatch significa che l'ID e' giusto e sbaglia solo il Secret.",
  "senza-permesso-scrittura":
    "Le chiavi sono valide ma il token non puo' scrivere. Su Cloudflare serve il permesso «Object Read & Write», non solo lettura.",
  "bucket-irraggiungibile":
    "Il bucket non risponde a quell'indirizzo: controlla STORAGE_BUCKET e STORAGE_ENDPOINT.",
  "riletto-diverso":
    "Ha scritto ma ha riletto un contenuto diverso: c'e' qualcosa in mezzo che altera gli oggetti.",
  "errore-sconosciuto":
    "Non ha funzionato per un motivo non riconosciuto: guarda i log del deployment.",
};

/**
 * Scrive, rilegge, confronta e cancella. Torna l'esito e quanto ci ha messo.
 *
 * La cancellazione sta in un `finally` senza `await` bloccante sull'esito: se
 * il `delete` fallisce, il controllo e' comunque riuscito — resterebbe un file
 * da qualche byte, che e' un problema molto minore di un falso rosso.
 */
export const runStorageSelfTest = async (): Promise<{
  result: StorageCheck;
  hint: string;
  ms: number;
  code?: string;
}> => {
  const start = Date.now();
  const esito = (result: StorageCheck, errore?: unknown) => {
    const code = errore === undefined ? null : rawErrorCode(errore);
    return {
      result,
      hint: STORAGE_CHECK_HINT[result],
      ms: Date.now() - start,
      ...(code ? { code } : {}),
    };
  };

  const storage = getStorage();
  if (!storage.isConfigured()) return esito("non-configurato");

  // Un contenuto che cambia a ogni prova: se rileggessimo una copia in cache
  // invece dell'oggetto vero, un testo fisso non lo farebbe notare.
  const atteso = `immaginia selftest ${Date.now()}`;
  try {
    // ⚠️ Dalla porticina: rispetta le scritture bloccate e conta l'operazione.
    const { scriviSonda } = await import("@/lib/server/storage-guard");
    await scriviSonda(CHIAVE_PROVA, atteso);
  } catch (errore) {
    return esito(classifyStorageError(errore), errore);
  }

  try {
    // ⚠️ Anche questa rilettura e' una Class B e va contata: la scrittura
    // accanto passa gia' da `scriviSonda`.
    const { prenotaLettura } = await import("@/lib/server/storage-guard");
    await prenotaLettura("sistema");
    const letto = await storage.get(CHIAVE_PROVA);
    const testo = letto ? new TextDecoder().decode(letto) : null;
    if (testo !== atteso) return esito("riletto-diverso");
  } catch (errore) {
    return esito(classifyStorageError(errore), errore);
  } finally {
    try {
      await storage.delete(CHIAVE_PROVA);
    } catch {
      // Un file da venti byte rimasto indietro non e' una ragione per
      // dichiarare fallito un controllo che e' riuscito.
    }
  }

  return esito("ok");
};
