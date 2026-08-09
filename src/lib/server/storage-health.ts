// ─────────────────────────────────────────────────────────────────────────────
// LA DIAGNOSTICA DELLO STORAGE (estratta il 7/8 da `api/admin.ts`).
//
// ── PERCHE' E' USCITA ──
// `admin.ts` ha un tetto bloccante di 1.108 righe e stava a **1.107**: una
// riga sotto. Aggiungere la rotta della prova a vuoto del cestino — sette
// righe — lo sfondava. La regola del progetto e' che una funzione nuova **paga
// il suo posto** invece di alzare il tetto, e questo blocco era il candidato
// giusto: 103 righe che non hanno niente a che vedere col mestiere di una
// rotta. Sono diagnostica, e adesso stanno dove si possono anche provare.
//
// La rotta si tiene l'unica cosa che una rotta deve sapere: **chi puo'
// entrare**. E' lo stesso taglio gia' fatto per le migrazioni
// (`admin-migrations.ts`), le query degli utenti (`admin-users.ts`) e le bozze
// dei ticket (`ticket-bozze.ts`).
//
// ⚠️ IL COMPORTAMENTO NON CAMBIA DI UNA VIRGOLA. Questa e' un'estrazione, non
// una riscrittura: stesse risposte, stessi campi, stessi messaggi. Se un
// giorno serve cambiare qualcosa, si cambia qui — ma non e' successo oggi, e
// mischiare un'estrazione con una modifica e' il modo di non sapere piu' quale
// delle due ha rotto cosa.
// ─────────────────────────────────────────────────────────────────────────────

/** Quali env sono davvero indispensabili, e quali no. */
const REQUIRED = ["endpoint", "bucket", "accessKey", "secret", "publicUrl"] as const;

/**
 * Prova lo storage per davvero: scrive, rilegge, cancella.
 *
 * Torna l'oggetto che la rotta consegna tale e quale. Non solleva mai: un
 * guasto dello storage e' **un dato**, non un errore del pannello.
 */
export const diagnosticaStorage = async (): Promise<Record<string, unknown>> => {
  const { getStorage, readStorageEnv, isStorageConfigured } = await import("@/lib/storage");
  const env = readStorageEnv();
  const present = {
    endpoint: Boolean(env.endpoint?.trim()),
    region: Boolean(env.region?.trim()),
    bucket: Boolean(env.bucket?.trim()),
    accessKey: Boolean(env.accessKeyId?.trim()),
    secret: Boolean(env.secretAccessKey?.trim()),
    publicUrl: Boolean(env.publicUrl?.trim()),
  };
  let endpointHost: string | null = null;
  try {
    endpointHost = env.endpoint ? new URL(env.endpoint).host : null;
  } catch {}
  // Senza questa distinzione il pannello mostrava STORAGE_PUBLIC_URL con la
  // croce accanto a «chiavi indispensabili», facendo sembrare bloccante una
  // variabile facoltativa (segnalato da Marco il 24/7).
  const missingRequired = REQUIRED.filter((name) => !present[name]);
  const base = {
    present,
    required: REQUIRED,
    optional: ["region"], // `publicUrl` obbligatoria dal 28/7 (link 401)
    missingRequired,
    endpointHost,
    bucket: env.bucket ?? null,
    region: env.region ?? null,
  };

  if (!isStorageConfigured(env)) {
    const names = missingRequired
      .map((name) =>
        name === "accessKey"
          ? "STORAGE_ACCESS_KEY"
          : name === "secret"
            ? "STORAGE_SECRET_KEY"
            : `STORAGE_${name.toUpperCase()}`,
      )
      .join(", ");
    // `pending`: previsto, non guasto — un rosso su uno stato normale insegna
    // a ignorare i rossi (26/7).
    return {
      ok: false,
      configured: false,
      pending: true,
      step: "config",
      error: `Storage non ancora configurato: manca ${names}. È previsto — le miniature restano nel database. Questa variabile conterrà il segreto di SeaweedFS al cutover sul VPS.`,
      ...base,
    };
  }

  const storage = getStorage();
  // ⚠️ CHIAVE FISSA, non piu' con il timestamp (8/8). Con una chiave nuova a
  // ogni corsa, ogni cancellazione fallita lasciava un orfano nel bucket **per
  // sempre**: byte pagati che nessun registro conosce, prodotti proprio dallo
  // strumento che serve a controllare la salute. Con la chiave fissa la corsa
  // dopo riscrive sopra, e gli orfani sono al massimo uno.
  const key = "_diagnostica/health.txt";
  const payload = `immaginia storage health ${new Date().toISOString()}`;
  const steps: Record<string, string> = {};
  try {
    const t0 = Date.now();
    // ⚠️ Dalla porticina, non da `storage.put`: cosi' la sonda rispetta le
    // scritture bloccate e conta la sua operazione (vedi `scriviSonda`).
    const { scriviSonda } = await import("@/lib/server/storage-guard");
    await scriviSonda(key, payload);
    steps.put = `ok (${Date.now() - t0}ms)`;
    // ⚠️ La rilettura e' una Class B, e fino a stasera non la contava
    // nessuno: la scrittura passava da `scriviSonda` e questa no — meta'
    // operazione contata e meta' no.
    const { prenotaLettura } = await import("@/lib/server/storage-guard");
    await prenotaLettura("sistema");
    const got = await storage.get(key);
    const text = got ? Buffer.from(got).toString("utf8") : null;
    steps.get = !got
      ? "null — scritto ma non rileggo l'oggetto"
      : text === payload
        ? "ok (contenuto combacia)"
        : "letto ma contenuto DIVERSO";
    await storage.delete(key);
    steps.delete = "ok";
    const roundTrip = got != null && text === payload;
    return {
      ok: roundTrip,
      configured: true,
      provider: storage.name,
      keyTested: key,
      steps,
      message: roundTrip
        ? "Round-trip R2 riuscito: scrittura, rilettura e cancellazione OK. Lo storage funziona."
        : "Storage configurato ma il round-trip NON combacia: controlla permessi del token e nome bucket.",
      ...base,
    };
  } catch (e) {
    // ⚠️ UN RIFIUTO DEL TETTO NON E' UN GUASTO (9/8).
    //
    // Chiudere le scritture e' il gesto prudente che il pannello presenta come
    // sempre permesso — e fino a stasera farlo **accendeva un rosso qui**: la
    // sonda chiama `scriviSonda`, che con le scritture chiuse lancia, e
    // l'eccezione finiva in questo catch generico. Quindi il bollino diceva
    // «storage guasto» mentre lo storage stava benissimo ed era chiuso apposta.
    //
    // ⚠️ Un rosso che compare quando fai la cosa giusta insegna a ignorare i
    // rossi, ed e' il modo in cui muore un controllo di salute.
    //
    // Stesso discorso per il tetto delle letture pieno, che dall'8/8 fa
    // lanciare anche la rilettura: e' una sospensione voluta, non un difetto.
    // ⚠️ MA «IL CONTATORE NON RISPONDE» NON E' UNA SOSPENSIONE VOLUTA (10/8).
    // Il ramo qui sotto trasforma ogni rifiuto del tetto in un verde con la
    // dicitura «sospesa», ed e' giusto per le scritture chiuse e per un tetto
    // pieno: sono decisioni. Ma dal 10/8 esiste un rifiuto che non e' una
    // decisione — il database non risponde — e farlo passare di li' vorrebbe
    // dire mostrare un bollino verde mentre Postgres e' giu': un controllo di
    // salute che nasconde il guasto piu' grosso che possa esserci.
    const bloccato = e as { name?: string; motivo?: string; message?: string };
    if (
      bloccato?.name === "StorageBloccato" &&
      bloccato.motivo !== "contatore-irraggiungibile"
    ) {
      const perche =
        bloccato.motivo === "bloccato"
          ? "Le scritture sono chiuse dal pannello: la prova non e' stata eseguita."
          : `Il tetto ha sospeso l'operazione (${bloccato.motivo}): la prova non e' stata eseguita.`;
      return {
        // ⚠️ `ok: true` perche' NIENTE E' ROTTO. Ma `sospesa` lo dice, cosi'
        // nessuno legge questo verde come «round-trip riuscito»: la prova non
        // e' passata, non e' proprio partita — e sono due cose diverse.
        ok: true,
        sospesa: true,
        configured: true,
        provider: storage.name,
        keyTested: key,
        steps,
        message: perche,
        ...base,
      };
    }
    return {
      ok: false,
      configured: true,
      provider: storage.name,
      keyTested: key,
      steps,
      error: e instanceof Error ? `${e.name}: ${e.message}` : String(e),
      ...base,
    };
  }
};
