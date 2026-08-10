// ─────────────────────────────────────────────────────────────────────────────
// LA MODALITÀ DI VENDITA — DALL'AMBIENTE, E SOLO SUL SERVER (10/8)
//
// ── PERCHÉ NON STA PIÙ NEL CODICE ──
// Fino a stamattina era una costante in `listino.ts`: cambiarla voleva dire un
// commit, una distribuzione e otto minuti di attesa, e riportarla indietro
// altrettanto. Per un collaudo va male in tutti e due i versi — si è tentati di
// «lasciarla su ancora un po'», ed è la tentazione da togliere di mezzo, non da
// resistere. Adesso è una variabile d'ambiente: si gira su Vercel, si rilancia,
// e si torna indietro in un minuto senza toccare una riga.
//
// ── PERCHÉ **NON** È `NEXT_PUBLIC_` ──
// ⚠️ Una variabile con quel prefisso finisce **dentro il pacchetto JavaScript**
// che scarica chiunque apra il sito: sarebbe scritta nel browser di ogni
// visitatore. Qui non è un segreto in senso stretto, ma è la leva che decide se
// si incassa, e una leva del genere non si mette in mano al browser nemmeno in
// sola lettura — perché il passo dopo, sempre, è che qualcuno la usi per
// decidere qualcosa **nel** browser. Le decisioni le prende il server; al
// browser arriva il risultato.
//
// ── SI CHIUDE IN CASO DI DUBBIO ──
// Manca, è vuota, ha un valore sconosciuto, ha uno spazio di troppo: `spente`.
// La regola sta in `leggiModalita` (pura, provata su tutti i casi storti), e
// l'unico errore che questo file non può fare è **aprire per sbaglio**.
// ─────────────────────────────────────────────────────────────────────────────
import "server-only";

import {
  diagnosiModalitaDa,
  leggiModalita,
  venditeAlPubblico,
  type ModalitaVendite,
} from "@/features/prezzi/listino";

/** Il nome della variabile, in un posto solo: lo cita anche il pannello. */
export const NOME_VARIABILE_MODALITA = "MODALITA_VENDITE";

/**
 * La modalità **effettiva**, quella che comanda davvero.
 *
 * Si rilegge a ogni chiamata invece di essere calcolata una volta all'avvio:
 * su Vercel un cambio di variabile fa ripartire le funzioni, ma una costante di
 * modulo renderebbe il comportamento diverso fra una funzione appena avviata e
 * una tenuta calda — cioè due risposte diverse alla stessa domanda.
 */
export const modalitaVendite = (
  env: NodeJS.ProcessEnv = process.env,
// ⚠️ Letta in CHIARO, non con `env[NOME_VARIABILE_MODALITA]`: il controllo
// dell'ambiente riconosce le letture per nome, non l'accesso con una
// variabile fra parentesi. Scritta cosi' sarebbe risultata «mai letta», e
// nessuno si sarebbe accorto se sparisse da `.env.example`.
): ModalitaVendite => leggiModalita(env.MODALITA_VENDITE);

/** Se il **pubblico** può comprare. In `collaudo` è `false`, come a spente. */
export const venditeAperteAlPubblico = (env: NodeJS.ProcessEnv = process.env): boolean =>
  venditeAlPubblico(modalitaVendite(env));

/**
 * Che cosa c'era scritto nella variabile, per il pannello.
 *
 * ⚠️ Serve a distinguere «non l'ho impostata» da «l'ho scritta male»: sono due
 * situazioni identiche nel comportamento (tutte e due `spente`) e opposte per
 * chi deve capire perché la cassa non si apre. Il valore grezzo si mostra
 * **solo** in `/admin`, che è già dietro il ruolo.
 */
export const diagnosiModalita = (env: NodeJS.ProcessEnv = process.env) => ({
  ...diagnosiModalitaDa(env.MODALITA_VENDITE),
  /** Il valore grezzo si mostra **solo** in `/admin`, gia' dietro il ruolo. */
  grezzo: env.MODALITA_VENDITE ?? null,
});
