// ─────────────────────────────────────────────────────────────────────────────
// IL PIXEL, E IL CONSENSO CHE DEVE VENIRE PRIMA (30/7 — punto 1).
//
// ── PERCHÉ IL CONSENSO NON È UN EXTRA ──
// Marco ha deciso di fare pubblicità su Facebook e Instagram. Il pixel di Meta
// è uno strumento di **profilazione**: in Europa non si può caricare prima che
// qualcuno abbia detto di sì. Non è una formalità — è la differenza fra una
// campagna e una sanzione, e vendiamo a clienti italiani.
//
// Quindi il pixel **non esiste** finché non c'è un consenso esplicito. Non
// «parte e poi si spegne»: non viene proprio caricato, perché uno script di
// Meta caricato ha già fatto la sua richiesta al loro server.
//
// ── E PERCHÉ IL RIFIUTO È LA SCELTA PREDEFINITA ──
// Chi non sceglie non ha acconsentito. Un banner che tratta il silenzio come un
// sì è esattamente quello che le autorità hanno smesso di accettare, e sarebbe
// anche una scortesia verso chi non l'ha letto.
//
// ── GLI EVENTI SONO POCHI, E SONO QUELLI CHE CONTANO ──
// Un pixel che manda venti eventi produce venti numeri che nessuno guarda. Ne
// servono tre: chi arriva sulla pagina dei prezzi, chi si iscrive, chi paga.
// Con questi tre si sa quale annuncio funziona; senza, si spende alla cieca —
// ed è il motivo per cui questa consegna viene PRIMA di accendere le campagne.
// ─────────────────────────────────────────────────────────────────────────────

export const CHIAVE_CONSENSO = "immaginia.consenso";

export type Consenso = "si" | "no" | "non-scelto";

/**
 * Il consenso salvato.
 *
 * Tutto ciò che non è esattamente `"si"` o `"no"` vale «non scelto»: una
 * stringa storta nello storage non deve diventare un permesso.
 */
export const leggiConsenso = (grezzo: unknown): Consenso =>
  grezzo === "si" || grezzo === "no" ? grezzo : "non-scelto";

/**
 * Si può caricare il pixel?
 *
 * Servono **entrambe** le cose: un identificativo configurato e un sì
 * esplicito. Il silenzio non basta, e nemmeno un sì senza pixel configurato —
 * quello caricherebbe uno script verso un account che non esiste.
 */
export const puoTracciare = (consenso: Consenso, pixelId: string | undefined): boolean =>
  consenso === "si" && !!pixelId && pixelId.trim().length > 0;

/** `true` se va mostrato il banner: solo a chi non ha ancora deciso. */
export const vaChiesto = (consenso: Consenso, pixelId: string | undefined): boolean =>
  consenso === "non-scelto" && !!pixelId && pixelId.trim().length > 0;

/**
 * I tre eventi che servono davvero.
 *
 * Sono i nomi **standard** di Meta, non nostri: gli eventi personalizzati non
 * si possono usare per ottimizzare le campagne, che è l'unica ragione per cui
 * un pixel esiste.
 */
export const EVENTI = {
  /** Ha guardato i prezzi: è il primo segnale di intenzione vera. */
  prezzi: "ViewContent",
  /** Si è iscritto. */
  iscritto: "CompleteRegistration",
  /** Ha cominciato il pagamento. */
  cassa: "InitiateCheckout",
} as const;

export type NomeEvento = (typeof EVENTI)[keyof typeof EVENTI];

/**
 * Un evento è mandabile?
 *
 * Si controlla il consenso **a ogni evento** e non una volta sola all'avvio:
 * chi revoca il consenso mentre sta navigando deve smettere di essere seguito
 * subito, non alla prossima visita.
 */
export const puoMandare = (
  consenso: Consenso,
  pixelId: string | undefined,
  evento: string,
): boolean =>
  puoTracciare(consenso, pixelId) &&
  (Object.values(EVENTI) as string[]).includes(evento);
