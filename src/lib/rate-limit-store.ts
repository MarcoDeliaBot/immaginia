// ─────────────────────────────────────────────────────────────────────────────
// ADAPTER DEL RATE-LIMIT (blocco 3 della coda autonoma).
//
// Il limitatore in memoria funziona, ma in serverless ogni istanza ha il
// proprio contenitore: dieci istanze = dieci volte il limite. Questo modulo
// separa il **contratto** dall'implementazione, così il giorno in cui esiste
// un Redis (o il VPS) si sostituisce lo store senza toccare una sola rotta.
//
// Confine dichiarato: qui c'è tutto il codice: l'attivazione di uno store
// condiviso richiede l'infrastruttura, non altro sviluppo.
// ─────────────────────────────────────────────────────────────────────────────

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  /** Secondi da attendere prima di riprovare (≥ 1). */
  retryAfter: number;
}

export interface RateLimitStore {
  /** Nome leggibile, esposto dalla diagnostica Admin. */
  readonly name: string;
  /** true quando il conteggio è condiviso fra tutte le istanze. */
  readonly distributed: boolean;
  consume(key: string, limit: number, windowMs: number): RateLimitDecision;
  reset(key: string): void;
}

type Bucket = { count: number; resetAt: number };

const MAX_BUCKETS = 10_000;

/**
 * Store in memoria: il comportamento storico, estratto qui senza modifiche.
 * `now` è iniettabile per i test (nessuna dipendenza dall'orologio reale).
 */
export const createMemoryRateLimitStore = (
  now: () => number = () => Date.now(),
): RateLimitStore => {
  const buckets = new Map<string, Bucket>();

  const cleanExpired = (current: number) => {
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt <= current) buckets.delete(key);
    }
    while (buckets.size > MAX_BUCKETS) {
      const oldest = buckets.keys().next().value as string | undefined;
      if (!oldest) break;
      buckets.delete(oldest);
    }
  };

  return {
    name: "memoria",
    distributed: false,
    consume(key, limit, windowMs) {
      const current = now();
      if (buckets.size >= MAX_BUCKETS) cleanExpired(current);

      const existing = buckets.get(key);
      const bucket =
        !existing || existing.resetAt <= current
          ? { count: 0, resetAt: current + windowMs }
          : existing;

      bucket.count += 1;
      buckets.set(key, bucket);

      return {
        allowed: bucket.count <= limit,
        remaining: Math.max(0, limit - bucket.count),
        retryAfter: Math.max(1, Math.ceil((bucket.resetAt - current) / 1000)),
      };
    },
    reset(key) {
      buckets.delete(key);
    },
  };
};

let active: RateLimitStore = createMemoryRateLimitStore();

/**
 * Sostituisce lo store attivo. Serve ai test e sarà il punto in cui, con un
 * Redis raggiungibile, si inserisce lo store condiviso senza altre modifiche.
 */
export const setRateLimitStore = (store: RateLimitStore) => {
  active = store;
};

export const getRateLimitStore = (): RateLimitStore => active;

/** Diagnostica per il pannello Admin: che cosa sta davvero limitando. */
export const describeRateLimitStore = () => {
  // VOCE 10, tranche 2 (lettera 228): la descrizione dice anche la MODALITÀ
  // scelta (memoria / postgres) e se il conteggio dei freni condivisi è
  // davvero distribuito. ⚠️ `store`, `distributed` e il testo
  // «distributed: false» restano: è il cancello di resilienza (5.5) a
  // pretenderli, e descrivono lo store SINCRONO, che resta per istanza.
  const modalita = process.env.RATE_LIMIT_STORE?.trim().toLowerCase() || "memoria";
  const condiviso = modalita === "postgres";
  return {
    store: active.name,
    distributed: active.distributed,
    modalita,
    condiviso,
    note: condiviso
      ? "Freni condivisi accesi: il conteggio sta nella tabella rate_limit_bucket (migrazione 0012), vale su tutte le istanze."
      : active.distributed
        ? "Il conteggio è condiviso fra tutte le istanze."
        : "Conteggio per istanza: blocca raffiche e brute force, non una botnet distribuita. Per il conteggio condiviso serve RATE_LIMIT_STORE=postgres (e la tabella, 201 T3 f3).",
  };
};
