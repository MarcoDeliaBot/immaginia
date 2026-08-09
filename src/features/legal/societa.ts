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
 * Chi è il venditore, come lo pretendono l'art. 49 del Codice del Consumo e
 * l'art. 2250 del Codice Civile.
 *
 * ⚠️ **COMPLETATA IL 9/8 dalla visura camerale**, che Marco ha mandato dopo che
 * gliel'avevo chiesta tre volte. I tre dati che mancavano — e mancavano davvero,
 * non per prudenza — vengono dal documento n. T 424459126 del Registro Imprese
 * di Roma, estratto il 12/02/2021:
 *  · **numero REA** RM-1629213 (art. 2250 comma 1);
 *  · **capitale sociale** 1.000,00 €, deliberato, sottoscritto e interamente
 *    versato (art. 2250 comma 2);
 *  · **socio unico** — la società è unipersonale, e l'art. 2250 comma 4
 *    pretende che lo si dica negli atti e nella corrispondenza. Questo non
 *    l'avevo nemmeno chiesto: è saltato fuori leggendo la visura.
 *
 * ⚠️ Il capitale viene da un documento del **2021**. Per una S.r.l.s. cambiarlo
 * richiede un atto e comparirebbe in una visura nuova, quindi è quasi certamente
 * ancora quello — ma «quasi certamente» su una cifra pubblicata in un contratto
 * si scrive, non si nasconde: se un giorno cambia, cambia qui e il cancello
 * pretende che cambi anche nei Termini.
 */
export const SOCIETA = {
  ragioneSociale: "Web Agency S.r.l.s.",
  via: "Via Roberto Lepetit 19",
  citta: "00155 Roma",
  partitaIva: "16018121000",
  /** Camera di commercio presso cui è iscritta. */
  registroImprese: "Roma",
  /** Il numero di Repertorio Economico Amministrativo, con la sigla provincia. */
  rea: "RM-1629213",
  /** Interamente versato: lo dice la visura, deliberato = sottoscritto = versato. */
  capitaleSociale: "1.000,00",
  /** Il codice destinatario per la fattura elettronica. */
  sdi: "M5UXCR1",
  email: "info@immaginia.com",
} as const;

/**
 * Una riga sola, per il piè di pagina di una mail, di un contratto, di una
 * fattura.
 *
 * ⚠️ Non è un ornamento: è la riga che l'art. 2250 pretende, e ci stanno dentro
 * tutte e quattro le cose che chiede — sede, ufficio del Registro delle Imprese
 * e numero, capitale come effettivamente versato, e il fatto che il socio è uno
 * solo.
 */
export const RIGA_SOCIETA_IT = `${SOCIETA.ragioneSociale}, società con socio unico — ${SOCIETA.via}, ${SOCIETA.citta} — Partita IVA e Codice Fiscale ${SOCIETA.partitaIva} — Registro delle Imprese di ${SOCIETA.registroImprese}, REA ${SOCIETA.rea} — capitale sociale ${SOCIETA.capitaleSociale} € interamente versato`;

export const RIGA_SOCIETA_EN = `${SOCIETA.ragioneSociale}, a single-shareholder company — ${SOCIETA.via}, ${SOCIETA.citta}, Italy — VAT and Tax Code ${SOCIETA.partitaIva} — Rome Companies Register, REA ${SOCIETA.rea} — share capital ${SOCIETA.capitaleSociale} €, fully paid up`;
