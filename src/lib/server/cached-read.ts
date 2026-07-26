// ─────────────────────────────────────────────────────────────────────────────
// LETTURE PUBBLICHE CON CACHE (26/7).
//
// Neon ha esaurito i 5 GB mensili di trasferimento del piano gratuito. La
// misura (`scripts/db-egress-audit.mjs`) ha detto dove va il traffico, e la
// risposta era netta: **cinque pagine pubbliche interrogavano il database a
// ogni singola visita**. Sono le voci che crescono da sole — ogni visitatore,
// ogni crawler, ogni anteprima di link su WhatsApp è una lettura.
//
// Una pagina con login costa quanto la usano le persone che hanno un account:
// un numero piccolo e prevedibile. Una pagina pubblica costa quanto Internet
// decide di visitarla, ed è lì che se ne va la quota.
//
// ── IL COMPROMESSO, DETTO INVECE CHE NASCOSTO ──
// Con la cache, una modifica al titolo di un design comparirà nelle anteprime
// dei link fino a cinque minuti dopo. È un ritardo vero, e va scelto sapendo
// cosa si compra: cinque minuti di ritardo valgono un ordine di grandezza di
// traffico in meno su una pagina che i crawler visitano in continuazione.
//
// Le durate non sono tutte uguali, e la differenza ha una ragione:
//
// · **Profili e design** (5 minuti) — cambiano di rado, li guardano in molti.
// · **Immagini di anteprima** (1 ora) — la miniatura di un design cambia solo
//   se il design cambia, e allora cambia anche la sua URL.
//
// ── PERCHÉ NON BASTA `force-dynamic` TOLTO ──
// Queste pagine devono restare dinamiche: il contenuto dipende dall'id nell'URL
// e da chi guarda. Quello che va tolto non è il rendering a richiesta, è la
// LETTURA a richiesta. `unstable_cache` fa esattamente questo: la pagina si
// costruisce ogni volta, i dati arrivano dalla memoria.
// ─────────────────────────────────────────────────────────────────────────────
import { unstable_cache } from "next/cache";

/** Cinque minuti: profili pubblici, schede design, metadati dei link. */
export const TTL_PUBBLICO = 300;

/** Un'ora: immagini di anteprima, che cambiano solo insieme all'URL. */
export const TTL_IMMAGINE = 3600;

/**
 * Avvolge una lettura pubblica in una cache condivisa fra tutti i visitatori.
 *
 * La chiave comprende gli argomenti: `cachedPublicRead("design-meta", ...)`
 * chiamata con id diversi tiene voci diverse, senza che il chiamante debba
 * costruirsi la chiave a mano — un lavoro che si sbaglia in silenzio e produce
 * la pagina di un altro.
 *
 * `tags` serve a invalidare a mano quando qualcosa cambia davvero (per esempio
 * alla pubblicazione di un design), invece di aspettare la scadenza.
 */
export const cachedPublicRead = <A extends unknown[], R>(
  nome: string,
  lettura: (...args: A) => Promise<R>,
  {
    revalidate = TTL_PUBBLICO,
    tags = [],
  }: { revalidate?: number; tags?: string[] } = {},
): ((...args: A) => Promise<R>) =>
  unstable_cache(lettura, [nome], { revalidate, tags: [nome, ...tags] });
