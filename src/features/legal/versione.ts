/**
 * La versione dei Termini di Servizio, in una forma che il server può scrivere.
 *
 * ── PERCHÉ ESISTE UN FILE APPOSTA ──
 * Il consenso a un ordine si registra insieme a **quale contratto** la persona
 * aveva davanti. Fra un anno, se qualcuno contesta, la domanda sarà «cosa aveva
 * accettato», e «i Termini» non è una risposta: i Termini cambiano.
 *
 * ⚠️ Non si può leggere la data da `legal-content.tsx`: quel file comincia con
 * `"use client"` e monta React. Il server che scrive il consenso non lo può
 * importare senza trascinarsi dietro mezza interfaccia.
 *
 * ⚠️ E non si può nemmeno lasciare che i due numeri vivano separati: sono la
 * stessa cosa scritta in due posti, cioè la premessa di una divergenza. A
 * legarli c'è `tests/versione-termini.test.ts`, che legge tutti e due i file e
 * diventa rosso se la data cambia da una parte sola.
 *
 * Quando si modificano i Termini si cambia **questa** riga e la data dentro
 * `legal-content.tsx`, insieme.
 */
export const VERSIONE_TERMINI = "2026-08-10";

/** Come la stessa data compare, per esteso, nella pagina italiana. */
export const VERSIONE_TERMINI_IT = "10 agosto 2026";

/** E in quella inglese. */
export const VERSIONE_TERMINI_EN = "10 August 2026";
