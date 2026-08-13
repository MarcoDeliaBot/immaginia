// ─────────────────────────────────────────────────────────────────────────────
// IL LUCCHETTO CHE IMPEDISCE DI TOGLIERE L'ULTIMA PORTA (voce 57)
//
// La regola — «resta almeno un metodo?» — sta in
// `src/features/auth/scollega-logica.ts`. Qui c'è la parte che la rende VERA:
// leggere e cancellare **senza che nessun altro possa infilarsi in mezzo**.
//
// ── IL DIFETTO CHE QUESTO FILE ESISTE PER IMPEDIRE ──
// Una persona con Google e GitHub collegati e nessuna password ha due porte.
// Manda due richieste **insieme**, una per provider — due schede aperte, o un
// doppio clic su due pulsanti diversi. Scritto nel modo ovvio (conta, poi
// cancella) succede questo:
//
//     richiesta A legge: 2 metodi → posso togliere Google
//     richiesta B legge: 2 metodi → posso togliere GitHub
//     A cancella Google      B cancella GitHub
//     → zero porte. La persona ha perso l'account.
//
// Le due cancellazioni toccano **righe diverse**, quindi non si aspettano a
// vicenda: nessun lock naturale le mette in fila.
//
// ⚠️ **E NON BASTA UNA CANCELLAZIONE «FURBA»** che si porti il conteggio dentro
// la stessa istruzione (`DELETE … WHERE (SELECT count(*) …) > 1`). Sotto
// `READ COMMITTED` quel conteggio si legge sulla fotografia scattata a inizio
// istruzione, e la cancellazione dell'altra richiesta — non ancora confermata —
// **non si vede**. Resterebbe verde e sbagliata, che è il modo peggiore.
//
// ── LA SOLUZIONE, ED È QUELLA GIÀ IN CASA ──
// Ci si mette in coda sulla **riga dell'utente** (`SELECT … FOR UPDATE`) e si
// legge lo stato **dopo** aver ottenuto il posto. È lo stesso ragionamento
// scritto per esteso in `src/lib/server/storage-guard.ts`: sotto
// `READ COMMITTED`, quando un `SELECT … FOR UPDATE` si mette in coda e poi
// ottiene il lock, Postgres rilegge la versione appena confermata. La seconda
// richiesta vede quindi la cancellazione della prima e decide sul totale vero.
//
// La riga di `user` è il punto di serializzazione giusto perché è **l'unica che
// tutti i percorsi di quella persona toccano**, e perché è la stessa riga in cui
// vive la password: il conto dei metodi si fa tutto dietro un lucchetto solo.
//
// ── ⚠️ PERCHÉ `getDbTx()` E NON `db` ──
// `db` (`src/db/drizzle.ts`) parla col database via HTTP: **ogni istruzione è
// una chiamata a sé**, e non esiste un `BEGIN … COMMIT` che tenga insieme la
// lettura e la cancellazione. Su quella connessione un `FOR UPDATE` non
// proteggerebbe niente — il lock finirebbe con l'istruzione che l'ha preso.
// `getDbTx()` apre la connessione che le transazioni le sa fare, ed esiste
// esattamente per questo.
//
// ── ⚠️ COSA NON PROTEGGE, DETTO CHIARO ──
// La coda copre tutti i percorsi che TOLGONO un metodo, perché al 13/8 ce n'è
// uno solo ed è questo. Se un giorno nascesse un «togli la password», dovrà
// prendere **lo stesso lucchetto sulla stessa riga**, altrimenti il difetto qui
// sopra rientra da quella porta. Chi lo scriverà: è questa la riga da leggere.
// (Impostare o cambiare una password non toglie niente, quindi non ha bisogno
// della coda: al peggio uno scollegamento contemporaneo viene rifiutato per
// prudenza, che è il verso sicuro dell'errore.)
// ─────────────────────────────────────────────────────────────────────────────
import { sql } from "drizzle-orm";

import { getDbTx } from "@/db/drizzle-tx";
import { rowsOf } from "@/lib/server/sql-rows";
import {
  eProviderCollegabile,
  valutaScollega,
  type EsitoScollega,
  type StatoAccessi,
} from "@/features/auth/scollega-logica";

/** Come `EsitoScollega`, più il caso in cui la sessione punta a un utente sparito. */
export type EsitoScollegaServer = EsitoScollega | { esito: "utente-sconosciuto" };

/**
 * Toglie **tutte** le righe di un provider da un account, se e solo se dopo
 * resta almeno un modo di entrare.
 *
 * @param userId  Viene SEMPRE dalla sessione, mai dalla richiesta: vedi sotto.
 * @param richiesto  Il nome del provider come è arrivato da fuori: `unknown`
 *                   di proposito, perché è dato non fidato finché non passa
 *                   `eProviderCollegabile`.
 */
export const scollegaProvider = async (
  userId: string,
  richiesto: unknown,
): Promise<EsitoScollegaServer> => {
  // ⚠️ Il nome si controlla PRIMA di aprire la transazione: una richiesta
  // malfatta non merita né una connessione né un posto in coda.
  if (!eProviderCollegabile(richiesto)) return { esito: "provider-sconosciuto" };
  const provider = richiesto;

  const tx = await getDbTx();
  return tx.transaction(async (t) => {
    // ── 1. IL POSTO IN CODA, E LA PASSWORD SENZA FARLA USCIRE ──
    // ⚠️ Si chiede al database un **sì/no calcolato**, non la colonna: l'impronta
    // della password non esce di qui, non finisce in un oggetto di risposta e
    // non può essere stampata per sbaglio da un `console.log` messo mentre si
    // cerca un difetto.
    const utente = rowsOf<{ haPassword: boolean | null }>(
      await t.execute(sql`
        SELECT ("password" IS NOT NULL AND "password" <> '') AS "haPassword"
        FROM "user"
        WHERE "id" = ${userId}
        FOR UPDATE
      `),
    );
    if (!utente.length) return { esito: "utente-sconosciuto" };

    // ── 2. I COLLEGAMENTI, LETTI DIETRO IL LUCCHETTO ──
    // ⚠️ **SOLO la colonna `provider`.** La riga di `account` contiene
    // `access_token`, `refresh_token`, `id_token`, `scope` e
    // `providerAccountId`: sono le credenziali con cui parlare con Google a
    // nome della persona. Qui non servono, quindi non si leggono — un
    // `SELECT *` le porterebbe in memoria e da lì in un messaggio d'errore.
    // È la stessa regola che `tests/api-users-me-shape.test.ts` sorveglia
    // sull'altra lettura.
    //
    // ⚠️ Una riga per collegamento, NON i nomi distinti: la chiave della
    // tabella è (provider, providerAccountId), quindi due «google» sono
    // possibili e la cancellazione qui sotto le toglie tutte e due.
    const righe = rowsOf<{ provider: string }>(
      await t.execute(sql`SELECT "provider" FROM "account" WHERE "userId" = ${userId}`),
    );

    const stato: StatoAccessi = {
      righeCollegate: righe.map((r) => r.provider),
      // Confronto stretto: se un giorno il driver restituisse la stringa "t"
      // invece di un booleano, «non ha password» è il verso prudente — al
      // massimo si rifiuta uno scollegamento legittimo, non se ne concede uno
      // che chiude fuori.
      haPassword: utente[0].haPassword === true,
    };

    // ── 3. LA REGOLA ──
    const esito = valutaScollega(stato, provider);
    if (esito.esito !== "fatto") return esito;

    // ── 4. LA CANCELLAZIONE, LEGATA AL PROPRIETARIO ──
    // ⚠️ **`WHERE "userId" = …` NON È RIDONDANTE.** La funzione `unlinkAccount`
    // dell'adapter Drizzle cancella cercando (provider, providerAccountId) e
    // **non guarda di chi è la riga**: usata con un identificativo arrivato da
    // fuori, permetterebbe a chiunque di scollegare l'account di un altro. Qui
    // il proprietario arriva dalla sessione e l'identificativo non si accetta
    // affatto — si toglie «il tuo Google», non «quel Google lì».
    await t.execute(sql`
      DELETE FROM "account"
      WHERE "userId" = ${userId} AND "provider" = ${provider}
    `);
    return esito;
  });
};
