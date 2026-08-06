import { sendTicketAlertEmail } from "@/lib/send-email";

// ─────────────────────────────────────────────────────────────────────────────
// L'AVVISO CHE UN TICKET È ARRIVATO (voce 59, chiesta da Marco il 6/8).
//
// ── PERCHÉ ESISTE ──
// Il 6/8 un cliente ha aperto **due** ticket alle 07:50 e alle 07:53. Erano nel
// database, e nessuno se n'è accorto: Marco l'ha saputo perché quella persona
// gli ha scritto a parte. Nello stesso momento il Centro assistenza era guasto
// da quattro giorni. Una coda che nessuno guarda non è una coda, è un cassetto.
//
// ── LE TRE REGOLE CHE LO TENGONO INNOCUO ──
//  1. **Non può far fallire l'apertura di un ticket.** Chi scrive ha già finito
//     il suo lavoro quando questa funzione parte: se la posta è giù, il ticket
//     resta e l'avviso si perde. Il contrario — un ticket rifiutato perché
//     l'SMTP non risponde — sarebbe il difetto peggiore dei due.
//  2. **Non stampa mai il messaggio del cliente nei log.** Nel corpo di un
//     ticket ci finiscono email, indirizzi, a volte password scritte per
//     sbaglio. Nei log va l'ID e basta.
//  3. **Se non c'è un destinatario, non fa niente e lo dice una volta.** Senza
//     `SUPERUSER_EMAIL` non c'è nessuno da avvisare: meglio un log che un
//     tentativo di invio a un indirizzo inventato.
//
// ⚠️ Sta qui e non dentro `tickets.ts` per la stessa ragione delle bozze e
// delle letture del pannello: la rotta tiene il controllo d'accesso, il lavoro
// vive in `lib/server`.
// ─────────────────────────────────────────────────────────────────────────────

export interface TicketDaAvvisare {
  id: string;
  oggetto: string;
  categoria: string;
  priorita: string;
  /** Chi ha scritto. Può mancare: un ticket può nascere senza email in chiaro. */
  daEmail?: string | null;
  messaggio: string;
}

/**
 * A chi va l'avviso. `SUPPORT_ALERT_TO` per sovrascrivere, altrimenti il
 * superuser — che è già configurato, perché è come il suo account viene
 * promosso. Esportata perché è la parte che si sbaglia in silenzio, e una
 * funzione pura si prova senza posta e senza database.
 */
export const destinatarioAvviso = (
  env: Record<string, string | undefined>,
): string | null => {
  const scelto = env.SUPPORT_ALERT_TO?.trim();
  if (scelto) return scelto;
  const superuser = env.SUPERUSER_EMAIL?.trim();
  return superuser || null;
};

/** Il link al ticket nel pannello. Assoluto: in una mail un link relativo è nulla. */
export const linkTicket = (
  id: string,
  env: Record<string, string | undefined>,
): string => {
  const base = (env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com").replace(/\/+$/, "");
  return `${base}/admin/tickets?id=${encodeURIComponent(id)}`;
};

/**
 * Manda l'avviso. Non lancia **mai**: torna `true` solo se la posta è partita.
 * Chi la chiama non deve avere un `try` attorno, e soprattutto non deve
 * aspettarla per rispondere al cliente.
 */
export const avvisaDelTicket = async (
  t: TicketDaAvvisare,
  env: Record<string, string | undefined> = process.env,
): Promise<boolean> => {
  try {
    const to = destinatarioAvviso(env);
    if (!to) {
      console.error("[tickets] nessun destinatario per l'avviso: manca SUPERUSER_EMAIL");
      return false;
    }
    const inviata = await sendTicketAlertEmail({
      to,
      oggetto: t.oggetto,
      categoria: t.categoria,
      priorita: t.priorita,
      daEmail: t.daEmail ?? null,
      messaggio: t.messaggio,
      link: linkTicket(t.id, env),
    });
    // ⚠️ Solo l'ID: il corpo del ticket non passa di qui (regola 2 in cima).
    if (!inviata) console.error(`[tickets] avviso non spedito per il ticket ${t.id}`);
    return inviata;
  } catch (errore) {
    console.error("[tickets] avviso non riuscito", errore);
    return false;
  }
};
