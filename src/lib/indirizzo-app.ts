// ─────────────────────────────────────────────────────────────────────────────
// L'INDIRIZZO DEL SITO, IN UNA FORMA CHE STRIPE ACCETTA (10/8)
//
// ── PERCHÉ ESISTE, E COSTA CARO SAPERLO ──
// ⚠️ Al primo collaudo live la sessione di pagamento **non è nata**, e la causa
// era questa: `success_url` e `cancel_url` venivano composti con
// `${process.env.NEXT_PUBLIC_APP_URL}` **senza ripiego**, e in produzione quella
// variabile non dà un indirizzo assoluto. Stripe ha risposto
// «Invalid URL: An explicit scheme (such as https) must be provided», la rotta
// è caduta, e **nessun cliente avrebbe mai potuto pagare** — il primo giorno di
// vendita sarebbe stato un giorno di zero incassi con un errore muto.
//
// La parte istruttiva: in tutto il resto del progetto quella variabile è letta
// **sempre** con un ripiego (`|| "https://www.immaginia.com"`) — venti punti su
// ventitré. Le uniche tre senza erano quelle della cassa. Cioè il difetto non
// era «una variabile mancante»: era **una lettura scritta in modo diverso dalle
// altre**, proprio nel punto che nessuno aveva mai eseguito.
//
// ── LA REGOLA ──
// Si prova la variabile del sito, poi il dominio vero. A ogni passo si aggiunge
// lo schema se manca e si verifica che sia un indirizzo davvero valido: una
// stringa che «sembra» un indirizzo non basta a Stripe.
//
// ⚠️ **Non si legge l'intestazione `Host` della richiesta**, che sarebbe la
// scorciatoia comoda: quel valore lo sceglie chi chiama, e finirebbe dentro
// `success_url` — cioè dove il cliente torna dopo aver pagato. Un indirizzo di
// ritorno deciso da chi manda la richiesta è un pagamento che si conclude su un
// sito che non è il nostro.
// ─────────────────────────────────────────────────────────────────────────────

/** Il dominio vero, l'ultima spiaggia. È lo stesso ripiego di tutto il resto. */
export const DOMINIO = "https://www.immaginia.com";

/**
 * L'origine assoluta del sito — `https://host`, senza barra finale.
 *
 * Torna **sempre** un indirizzo valido: questa funzione sta sotto un pagamento,
 * e un pagamento non può dipendere da come qualcuno ha scritto una variabile.
 */
export const indirizzoApp = (env: NodeJS.ProcessEnv = process.env): string => {
  // ⚠️ Solo la variabile del sito e il dominio, come le altre venti letture del
  // progetto. La prima stesura ripiegava anche su `VERCEL_URL`: il controllo
  // dell'ambiente l'ha bocciata — ogni variabile letta va dichiarata — e aveva
  // ragione a fermarmi. Su un'anteprima, per giunta, tornare al dominio vero e'
  // piu' giusto che tornare all'anteprima: li' non si incassa.
  for (const grezzo of [env.NEXT_PUBLIC_APP_URL, DOMINIO]) {
    const v = grezzo?.trim();
    if (!v) continue;
    const conSchema = /^https?:\/\//i.test(v) ? v : `https://${v}`;
    try {
      return new URL(conSchema).origin;
    } catch {
      // Non è un indirizzo: si prova il prossimo invece di propagare una
      // stringa rotta fino a Stripe.
    }
  }
  return DOMINIO;
};
