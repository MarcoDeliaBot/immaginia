// ─────────────────────────────────────────────────────────────────────────────
// CHI VENDE — I DATI DELLA SOCIETÀ, IN UN POSTO SOLO (9/8)
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// Fino a oggi l'identità del venditore stava scritta a mano dentro le frasi dei
// Termini, quattro volte (due sezioni × due lingue). Va bene finché nessun altro
// la deve dire — ma la **conferma d'ordine** la deve dire per obbligo di legge,
// e una quinta copia scritta a mano è una copia che un giorno divergerà dalle
// altre in silenzio. L'indirizzo di una società cambia; la partita IVA no, ma la
// sede sì, e ci si accorge dell'incoerenza quando la segnala un cliente.
//
// ⚠️ **I Termini NON importano da qui, e non è una dimenticanza.** Là dentro i
// dati stanno dentro frasi in prosa, in due lingue: sostituirli con
// un'interpolazione renderebbe il contratto più difficile da rileggere proprio
// nel punto in cui va riletto con più attenzione. Al posto della derivazione c'è
// un cancello, in `scripts/check-roadmap-consistency.mjs`, che pretende che
// ognuno di questi valori compaia identico dentro `legal-testi.ts`. Se qualcuno
// cambia la sede in un posto solo, i controlli automatici si fermano.
//
// ── ZERO IMPORT ──
// Come `listino.ts`, e per lo stesso motivo: questo file lo può leggere anche il
// browser, e non deve trascinarsi dietro niente.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Chi è il venditore, come lo pretende l'art. 49 del Codice del Consumo.
 *
 * ⚠️ **Mancano ancora due dati che l'art. 2250 del Codice Civile pretende** su
 * ogni comunicazione di una società di capitali: il **numero di iscrizione al
 * Registro delle Imprese** (con la sigla della provincia) e il **capitale
 * sociale** versato. Marco non li ha ancora forniti — sono su una visura, e
 * inventarli sarebbe peggio che ometterli. Quando arrivano si aggiungono qui e
 * il cancello li pretenderà anche nei Termini.
 */
export const SOCIETA = {
  ragioneSociale: "Web Agency S.r.l.s.",
  via: "Via Roberto Lepetit 19",
  citta: "00155 Roma",
  partitaIva: "16018121000",
  /** Il codice destinatario per la fattura elettronica. */
  sdi: "M5UXCR1",
  email: "info@immaginia.com",
} as const;

/** Una riga sola, per il piè di pagina di una mail o di una fattura. */
export const RIGA_SOCIETA_IT = `${SOCIETA.ragioneSociale} — ${SOCIETA.via}, ${SOCIETA.citta} — Partita IVA e Codice Fiscale ${SOCIETA.partitaIva}`;

export const RIGA_SOCIETA_EN = `${SOCIETA.ragioneSociale} — ${SOCIETA.via}, ${SOCIETA.citta}, Italy — VAT and Tax Code ${SOCIETA.partitaIva}`;
