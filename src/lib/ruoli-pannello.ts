// ─────────────────────────────────────────────────────────────────────────────
// CHI APRE IL PANNELLO — UNA REGOLA, IN UN POSTO SOLO (voce 157, 17/8)
//
// Marco, il 16/8: «Solo il super user deve avere accesso al pannello di
// controllo /Admin.»
//
// ── PERCHE' UN FILE APPOSTA ──
// La stessa domanda — «questa persona apre il pannello?» — se la facevano
// CINQUE punti diversi, ognuno con la sua copia della risposta scritta a mano:
//   src/lib/server/admin-auth.ts                  → le 37 rotte /api/admin
//   src/app/api/storage-status/route.ts           → la prova di scrittura su R2
//   src/app/admin/page.tsx                        → l'ingresso dal browser
//   src/features/auth/components/user-button.tsx  → la voce del menu
//   src/app/(dashboard)/projects-section.tsx      → il pulsante «modello»
// Cinque copie sono cinque occasioni di cambiarne quattro, ed e' esattamente
// cosi' che siamo arrivati qui: il ruolo `admin` apriva tutto, e non c'era un
// posto dove togliergli il permesso una volta per tutte.
//
// ── PERCHE' NON DENTRO `admin-auth.ts`, che sarebbe il posto ovvio ──
// Perche' due di quei cinque punti vivono nel BROWSER, e `admin-auth.ts`
// importa il database: mettere la regola li' dentro trascinerebbe Drizzle e
// Neon nel pacchetto del menu utente. Questo file non importa NIENTE — pesa
// quanto le righe che contiene, e lo puo' leggere sia il server sia il client.
// `admin-auth.ts` resta l'unico cancello delle rotte: chiede qui il permesso.
//
// ⚠️ IL RUOLO `admin` NON E' STATO CANCELLATO, ed e' voluto: `set-role` lo
// assegna ancora, `proposte.ts` lo usa come etichetta e alcuni utenti ce
// l'hanno gia'. Da oggi pero' NON apre piu' niente — vale quanto `user`. Se un
// domani dovra' tornare a contare qualcosa, si cambia QUI e cambia ovunque:
// e' l'unico motivo per cui questo file esiste.
// ─────────────────────────────────────────────────────────────────────────────

/** L'unico ruolo che apre la console `/admin` e le sue rotte. */
export const RUOLO_DEL_PANNELLO = "superuser";

/** Questo ruolo apre il pannello? Unica risposta, per il server e per il browser. */
export const apreIlPannello = (ruolo?: string | null): boolean =>
  ruolo === RUOLO_DEL_PANNELLO;

/**
 * Cosa fa la PAGINA `/admin` davanti a chi bussa.
 *
 * - `superuser` → si apre;
 * - `vietato`   → non esiste (404): niente telaio, niente richieste, niente;
 * - `bootstrap` → si apre il guscio con il solo modulo della chiave, perche'
 *   nel sistema non c'e' ANCORA nessun superuser.
 *
 * ⚠️ Il terzo caso non e' una scorciatoia, e' la condizione dell'installazione.
 * A database vuoto la colonna `role` non esiste nemmeno, quindi nessuno e'
 * superuser: chiudendo la pagina a chi non lo e', il primo superuser non si
 * potrebbe piu' creare — la chiave `ADMIN_SETUP_KEY` si consegna da li'. La
 * porta si richiude DA SOLA nell'istante in cui il primo capo esiste, e finche'
 * e' aperta non mostra alcun dato: le rotte rispondono comunque 401 a chi non
 * ha la chiave.
 */
export type EsitoPannello = "superuser" | "bootstrap" | "vietato";

export const decidiAccessoPannello = (
  ruolo: string | null | undefined,
  cEUnSuperuserNelSistema: boolean,
): EsitoPannello =>
  apreIlPannello(ruolo)
    ? "superuser"
    : cEUnSuperuserNelSistema
      ? "vietato"
      : "bootstrap";
