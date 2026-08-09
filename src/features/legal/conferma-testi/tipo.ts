// ─────────────────────────────────────────────────────────────────────────────
// LE PAROLE DELLA CONFERMA D'ORDINE, UNA LINGUA PER FILE (9/8)
//
// ── PERCHE' NON STANNO NEI DIZIONARI DI `src/lib/i18n/` ──
// Perche' quelli li carica il BROWSER. Queste sono cinquantasei stringhe che
// vede solo il server, una volta per acquisto, e metterle li' vorrebbe dire far
// scaricare un contratto a chiunque apra l'editor. Il progetto ha gia' pagato
// questa lezione: nove chiavi del paywall dentro `en.ts` sono costate 564 byte
// a ogni pagina, editor compreso.
//
// ── ⚠️ E PERCHE' UN TIPO, E NON UN OGGETTO QUALSIASI ──
// Perche' una stringa che manca in una lingua non deve essere una mail monca:
// deve essere un errore di compilazione. Ogni file dichiara
// `: TestiConferma`, quindi togliere una riga da `pl.ts` ferma il build. E'
// l'unica difesa che funziona su trentadue file che nessuno rilegge tutti.
//
// ── LE FORMULE CHE NON SONO SLOGAN ──
// Tre di queste stringhe sono formule di legge, e tradurle a orecchio le rompe:
//  · `s5ConSpunta` e' l'avviso dell'art. 49 c.1 lett. l). Senza, l'art. 57 c.4
//    dice che il consumatore non sostiene ALCUN costo: si rimborsa tutto.
//  · `s5Continuativo` e' la frase che impedisce di far credere che il recesso
//    sia perduto. Il contrario e' la contestazione piu' frequente dell'AGCM.
//  · le nove righe `s6*` sono il modulo tipo dell'Allegato I parte B, che va
//    RIPRODOTTO. Descriverlo soltanto porta il termine per recedere a dodici
//    mesi e quattordici giorni (art. 53).
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Le parole di una conferma d'ordine, in una lingua.
 *
 * I segnaposto `{...}` sono gli stessi in tutte le lingue e vanno riportati
 * identici: `riempi()` li sostituisce a mano, e uno tradotto resterebbe scritto
 * dentro la mail. C'e' una prova che lo verifica per tutte e trentadue.
 */
export interface TestiConferma {
  /** `{piano}` = «Immaginia Pro», `{periodo}` = periodoMensile/periodoAnnuale */
  oggetto: string;
  periodoMensile: string;
  periodoAnnuale: string;
  titolo: string;
  /** `{nome}` */
  salutoCon: string;
  salutoSenza: string;
  /** `{saluto}` */
  intro: string;
  pulsante: string;
  piede: string;

  s1Titolo: string;
  /** `{piano}` `{periodo}` */
  s1Cosa: string;
  /** `{livello}` = Pro/Ultra, `{caratteristiche}` = elenco gia' composto */
  s1Descrizione: string;
  /** `{valore}` */
  carSpazio: string;
  /** `{valore}` */
  carAi: string;
  /** `{valore}` */
  carBrand: string;
  /** `{valore}` */
  carMusica: string;

  s2Titolo: string;
  /** `{importo}` `{perPeriodo}` */
  s2Prezzo: string;
  perPeriodoMensile: string;
  perPeriodoAnnuale: string;
  s2OggiZero: string;
  /** `{importo}` */
  s2OggiMeno: string;
  /** `{importo}` `{perPeriodo}` */
  s2Rincaro: string;
  s2Primi500: string;

  s3Titolo: string;
  /** `{data}` */
  s3Data: string;
  s3Pagamento: string;
  s3Attivo: string;
  /** `{data}` */
  s3Rinnovo: string;

  s4Titolo: string;
  s4DurataMensile: string;
  s4DurataAnnuale: string;
  s4NessunVincolo: string;
  /** `{url}` */
  s4Disdetta: string;

  s5Titolo: string;
  s5Diritto: string;
  /** `{email}` */
  s5Come: string;
  s5Rimborso: string;
  /** ⚠️ Art. 49 c.1 lett. l): senza, non si puo' trattenere niente. */
  s5ConSpunta: string;
  s5SenzaSpunta: string;
  /** ⚠️ Dice che il recesso NON si perde. Non si puo' rovesciare. */
  s5Continuativo: string;

  s6Titolo: string;
  s6Avvertenza: string;
  /** `{venditore}` */
  s6Destinatario: string;
  s6Dichiarazione: string;
  s6Ordinato: string;
  s6Nome: string;
  s6Indirizzo: string;
  s6Firma: string;
  s6Data: string;
  s6Nota: string;

  s7Titolo: string;
  /** `{data}` `{spunta}` — la spunta e' il testo VERO letto dal dizionario */
  s7Spunta1: string;
  /** `{spunta}` */
  s7Spunta2Si: string;
  s7Spunta2No: string;
  /** `{versione}` */
  s7Termini: string;
  /** `{versione}` `{lingua}` — quando l'allegato non e' nella sua lingua */
  s7TerminiAltraLingua: string;

  s8Titolo: string;
  s8Garanzia: string;
  s8Aggiornamenti: string;

  s9Titolo: string;
  s9Browser: string;
  s9Export: string;
  s9Fine: string;

  s10Titolo: string;
  /** `{email}` `{url}` */
  s10Reclami: string;
  /** `{indirizzo}` */
  s10Indirizzo: string;

  s11Titolo: string;
  /** `{riga}` */
  s11Societa: string;
  /** `{email}` `{sdi}` */
  s11Contatti: string;
}

/** I nomi delle due lingue in cui esiste il contratto, per `s7TerminiAltraLingua`. */
export const NOME_LINGUA_ALLEGATO = { it: "italiano", en: "inglese" } as const;

/**
 * Sostituisce i segnaposto `{chiave}`.
 *
 * ⚠️ Non usa `replace` con una espressione regolare costruita dal valore: un
 * importo o un nome possono contenere caratteri speciali, e `$&` dentro un nome
 * proprio riscriverebbe la frase. Si scandisce il testo una volta sola.
 */
export const riempi = (
  testo: string,
  valori: Record<string, string | number>,
): string =>
  testo.replace(/\{(\w+)\}/g, (intero, chiave: string) =>
    chiave in valori ? String(valori[chiave]) : intero,
  );
