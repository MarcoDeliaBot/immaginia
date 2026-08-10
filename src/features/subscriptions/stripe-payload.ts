// ─────────────────────────────────────────────────────────────────────────────
// LEGGERE STRIPE QUANDO STRIPE HA SPOSTATO I CAMPI (10/8)
//
// ── IL DIFETTO, E PERCHÉ NON DAVA ERRORE ──
// Il codice leggeva `invoice.subscription` e `subscription.current_period_end`
// al primo livello. Dalla versione **2025-03-31** dell'API di Stripe quei due
// campi non stanno più lì:
//
//   · `Invoice.subscription` → `invoice.parent.subscription_details.subscription`
//     (e, riga per riga, `line.parent.subscription_item_details.subscription`);
//   · `Subscription.current_period_end` → `subscription.items.data[].current_period_end`,
//     perché con più abbonamenti nella stessa sottoscrizione il periodo è
//     dell'ELEMENTO, non della sottoscrizione.
//
// ⚠️ **`apiVersion` non protegge dai webhook.** La versione fissata in
// `lib/stripe.ts` vale per le chiamate che facciamo NOI; il carico degli eventi
// è serializzato con la versione dell'**endpoint**, che si sceglie nel cruscotto
// e che per un account creato oggi nasce recente. Quindi il tipo TypeScript dice
// che il campo c'è, e a runtime è `undefined`.
//
// Che cosa sarebbe successo, misurato leggendo i rami:
//   · `invoice.payment_succeeded` usciva con **200 senza fare niente** → la data
//     di rinnovo non si aggiornava mai più, e chi paga risulta scaduto al primo
//     rinnovo;
//   · `invoice.payment_failed` idem → nessun `past_due`, **nessuna mail** a chi
//     ha la carta scaduta;
//   · `customer.subscription.updated` faceva `new Date(undefined * 1000)` =
//     Invalid Date → l'UPDATE alzava → 503 → Stripe ritenta per sempre.
// Sul cruscotto i primi due risultano **consegnati con successo**.
//
// ── LA FORMA DI QUESTO FILE ──
// Funzioni pure, senza `stripe` e senza database: si provano con un oggetto
// scritto a mano nelle DUE forme, che è l'unico modo di coprire una versione
// dell'API che su questa macchina non esiste. Chi le usa non deve sapere quale
// versione sta parlando — ed è il punto: **funziona con tutte e due**.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Quel poco che ci serve di una fattura, in tutte e due le forme.
 *
 * ⚠️ Non è il tipo dei parametri — quelli prendono `unknown`, e il perché sta
 * più sotto. Sta qui perché è **la descrizione delle due forme**, ed è la cosa
 * che chi legge questo file deve capire per prima.
 */
export interface FatturaLetta {
  id?: string | null;
  /** Forma ≤ 2024-06-20: l'id (o l'oggetto) sta al primo livello. */
  subscription?: string | { id?: string | null } | null;
  /** Forma ≥ 2025-03-31. */
  parent?: {
    subscription_details?: { subscription?: string | { id?: string | null } | null } | null;
  } | null;
  lines?: {
    data?: {
      parent?: {
        subscription_item_details?: {
          subscription?: string | { id?: string | null } | null;
        } | null;
      } | null;
      subscription?: string | { id?: string | null } | null;
    }[];
  } | null;
  billing_reason?: string | null;
}

/** Quel poco che ci serve di una sottoscrizione, in tutte e due le forme. */
export interface AbbonamentoLetto {
  id?: string | null;
  status?: string | null;
  /** Forma ≤ 2024-06-20. */
  current_period_end?: number | null;
  /** Forma ≥ 2025-03-31: il periodo sta sull'elemento. */
  items?: { data?: { current_period_end?: number | null }[] } | null;
}

// ── ⚠️ PERCHÉ QUESTE FUNZIONI PRENDONO `unknown` ─────────────────────────────
// Perché i tipi dell'SDK **descrivono la versione sbagliata**. `stripe@16.2.0`
// dichiara `LatestApiVersion = '2024-06-20'`, quindi `SubscriptionItem` non ha
// nemmeno il campo `current_period_end` e passare una `Subscription` vera a una
// funzione che lo cerca **non compila**. Il compilatore non sta proteggendo
// niente: sta affermando una cosa falsa sul carico che arriva davvero.
//
// Quindi si prende `unknown` e si guarda dentro a mano. È l'unico punto del
// progetto dove è la scelta giusta, ed è per questo che sta in un file suo, con
// le sue prove: fuori di qui i tipi valgono.
const campo = (o: unknown, k: string): unknown =>
  o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined;

const elenco = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Un riferimento a una sottoscrizione può essere una stringa o un oggetto. */
const idDi = (v: unknown): string | null => {
  if (typeof v === "string") return v.trim() ? v : null;
  if (v && typeof v === "object" && "id" in v) {
    const id = (v as { id?: unknown }).id;
    return typeof id === "string" && id.trim() ? id : null;
  }
  return null;
};

/**
 * L'id dell'abbonamento a cui si riferisce una fattura, in qualunque forma.
 *
 * ⚠️ **Si guardano anche le righe**, e non è ridondanza: su alcune versioni
 * `parent` è valorizzato solo sulle righe e non sulla fattura. Cercare in un
 * posto solo è esattamente l'errore che questo file esiste per chiudere.
 *
 * Torna `null` **solo** quando non c'è nessun riferimento da nessuna parte —
 * cioè una fattura che con un abbonamento non c'entra. Chi chiama deve
 * distinguere quel caso da un guasto, e dirlo.
 */
export const idAbbonamentoDi = (fattura: unknown): string | null => {
  if (!fattura) return null;
  const dirette = [
    campo(fattura, "subscription"),
    campo(campo(campo(fattura, "parent"), "subscription_details"), "subscription"),
  ];
  for (const v of dirette) {
    const id = idDi(v);
    if (id) return id;
  }
  for (const riga of elenco(campo(campo(fattura, "lines"), "data"))) {
    const id =
      idDi(
        campo(campo(campo(riga, "parent"), "subscription_item_details"), "subscription"),
      ) ?? idDi(campo(riga, "subscription"));
    if (id) return id;
  }
  return null;
};

/**
 * La fine del periodo pagato, in secondi epoch, in qualunque forma.
 *
 * ⚠️ Con più elementi si prende **il più lontano**: è la data fino a cui la
 * persona ha diritto ad accedere, e sbagliarla per difetto vorrebbe dire
 * chiudere fuori qualcuno che ha pagato.
 */
export const finePeriodoDi = (abbonamento: unknown): number | null => {
  if (!abbonamento) return null;
  const valido = (n: unknown): n is number =>
    typeof n === "number" && Number.isFinite(n) && n > 0;
  const alPrimoLivello = campo(abbonamento, "current_period_end");
  if (valido(alPrimoLivello)) return alPrimoLivello;
  const dalleVoci = elenco(campo(campo(abbonamento, "items"), "data"))
    .map((v) => campo(v, "current_period_end"))
    .filter(valido);
  return dalleVoci.length ? Math.max(...dalleVoci) : null;
};

/**
 * La stessa cosa, già come `Date`, o `null`.
 *
 * ⚠️ Esiste per togliere di mezzo `new Date(undefined * 1000)`, che non è un
 * errore: è **`Invalid Date`**, che passa i controlli di tipo, arriva fino
 * all'`UPDATE` e fa alzare il driver del database molto lontano dal punto in
 * cui la lettura è andata storta.
 */
export const dataFinePeriodo = (abbonamento: unknown): Date | null => {
  const secondi = finePeriodoDi(abbonamento);
  return secondi === null ? null : new Date(secondi * 1000);
};

/**
 * Una riga di diagnosi da mettere nel log quando la lettura non riesce.
 *
 * Dice **quali chiavi c'erano davvero**, che è l'unica informazione che serve
 * per capire con quale versione dell'API sta parlando l'endpoint — e che non si
 * può ricavare dopo, quando l'evento è passato.
 */
export const chiaviDi = (o: unknown): string =>
  o && typeof o === "object" ? Object.keys(o).sort().join(",") : String(o);
