// ─────────────────────────────────────────────────────────────────────────────
// L'INTERRUTTORE DELLA CONDIVISIONE MODIFICABILE (voce 248, tranche 0, 3/9).
//
// Decisione di Marco del 2/9: la condivisione modificabile **si fonde, ma nasce
// SPENTA**. Fra queste tranche e la regola dei contenuti Pro (voce 293) c'e'
// una finestra in cui un ospite free potrebbe modificare elementi Pro — il
// contrario esatto di quello che e' stato deciso. Finche' la 293 non e' verde,
// il server rifiuta di creare un link `editor`. **L'accensione non e' di chi
// scrive il codice**: la fa Marco, dal pannello, quando la 293 e' verde.
//
// ── ⚠️ IL VERSO E' L'OPPOSTO DELL'INTERRUTTORE DELL'AI ──
// Li' «non riesco a leggere la configurazione» vuol dire ACCESO, perche'
// spegnere il prodotto a tutti per un problema nostro sarebbe far pagare agli
// utenti un guasto. Qui vuol dire SPENTO: la funzione che l'interruttore
// protegge non e' mai stata accesa a nessuno, e una lettura fallita non deve
// aprirla per sbaglio. Solo la stringa «1», scritta da una persona, accende.
//
// ── ⚠️ NON E' UN INTERRUTTORE FANTASMA ──
// Il precedente negativo di questa casa e' il tetto AI «costruito, fuso e
// spento» perche' nessuna rotta lo chiamava. Questo lo chiama la rotta di
// creazione del link (`collaboration.ts`), ha un nome in `app_setting`, si
// legge e si gira dal pannello (`/admin/condivisione`), e ha una prova che
// gira A SPENTO e verifica che la rotta rifiuti.
// ─────────────────────────────────────────────────────────────────────────────

/** La chiave in `app_setting`. Stringa, perche' quella tabella tiene stringhe. */
export const CHIAVE_CONDIVISIONE_MODIFICABILE = "collaborazione.condivisioneModificabile";

/** Il valore che accende. Qualunque altra cosa — assente, vuoto, «0», «true» — e' spento. */
export const VALORE_ACCESA = "1";

/**
 * La regola pura: acceso solo se qualcuno ha scritto esattamente «1».
 * `undefined` e' «mai configurato», ed e' spento: e' cosi' che nasce.
 */
export const condivisioneModificabileAccesa = (valore: string | null | undefined): boolean =>
  (valore ?? "").trim() === VALORE_ACCESA;

/** Il codice d'errore che la rotta risponde a interruttore spento (403). */
export const ERRORE_LINK_EDITOR_SPENTO = "editor-links-off";

/** Il codice d'errore quando il proprietario e' sul piano Gratis (403). */
export const ERRORE_PIANO_RICHIESTO = "plan-required";

/** Il codice d'errore quando il piano non si puo' leggere (503): non e' «gratis». */
export const ERRORE_PIANO_NON_LEGGIBILE = "plan-unavailable";
