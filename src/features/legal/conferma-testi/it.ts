import type { TestiConferma } from "./tipo";

// ─────────────────────────────────────────────────────────────────────────────
// ITALIANO — LA SORGENTE, e la versione autoritativa del contratto.
//
// Le altre trentuno lingue si traducono da qui. Quando una frase cambia qui,
// cambia in tutte: c'e' un cancello che conta le chiavi e uno che verifica i
// segnaposto, ma NESSUNO puo' accorgersi che una traduzione e' rimasta indietro
// nel significato — quello lo deve fare chi modifica.
// ─────────────────────────────────────────────────────────────────────────────
export const it: TestiConferma = {
  oggetto: "Conferma d'ordine — {piano} {periodo}",
  periodoMensile: "mensile",
  periodoAnnuale: "annuale",
  titolo: "Il tuo ordine è confermato",
  salutoCon: "Ciao {nome},",
  salutoSenza: "Ciao,",
  intro:
    "{saluto} grazie. Qui sotto trovi la conferma del contratto che hai appena concluso. Conservala: contiene le informazioni che per legge dobbiamo darti in una forma che tu possa rileggere quando vuoi, e i Termini che hai accettato sono allegati a questa email.",
  pulsante: "Apri Immaginia",
  piede:
    "Ricevi questa email perché hai acquistato un abbonamento su Immaginia: è la conferma del tuo ordine, non un messaggio pubblicitario. In allegato trovi i Termini di Servizio nella versione che hai accettato.",

  s1Titolo: "Che cosa hai comprato",
  s1Cosa: "{piano}, abbonamento {periodo}.",
  s1Descrizione:
    "Immaginia è un editor grafico che funziona nel browser. Il piano {livello} comprende: {caratteristiche}.",
  carSpazio: "{valore} di spazio per i tuoi progetti",
  carAi: "{valore} operazioni di intelligenza artificiale al mese",
  carBrand: "{valore} kit del marchio",
  carMusica: "{valore} brani musicali al mese",

  s2Titolo: "Quanto costa",
  s2Prezzo: "{importo} € {perPeriodo}, IVA inclusa. Non ci sono costi aggiuntivi.",
  perPeriodoMensile: "al mese",
  perPeriodoAnnuale: "all'anno",
  s2OggiZero:
    "Oggi non ti abbiamo addebitato niente: stai usando i mesi che hai guadagnato con i premi. Il prezzo qui sopra è quello che pagherai quando finiranno.",
  s2OggiMeno:
    "Oggi ti abbiamo addebitato {importo} €, perché hai usato uno sconto. Il prezzo qui sopra è quello del contratto.",
  s2Rincaro:
    "Dopo dodici mesi il prezzo di rinnovo diventa {importo} € {perPeriodo}. Te lo diciamo adesso perché fa parte del contratto: non è un aumento deciso dopo.",
  s2Primi500:
    "Sei fra i primi 500 clienti: questo prezzo resta il tuo anche ai rinnovi, finché non interrompi l'abbonamento.",

  s3Titolo: "Quando parte e come hai pagato",
  s3Data: "Ordine del {data}.",
  s3Pagamento:
    "Hai pagato con carta o PayPal attraverso Stripe, che gestisce il pagamento per noi: i dati della tua carta non passano dai nostri server.",
  s3Attivo:
    "Il servizio è attivo da subito: puoi entrare e usare tutte le funzioni del tuo piano appena ricevi questa email.",
  s3Rinnovo: "Il prossimo rinnovo è previsto per il {data}.",

  s4Titolo: "Durata, rinnovo e disdetta",
  s4DurataMensile:
    "Il contratto dura un mese e si rinnova da solo ogni mese, finché non lo disdici.",
  s4DurataAnnuale:
    "Il contratto dura un anno e si rinnova da solo ogni anno, finché non lo disdici.",
  s4NessunVincolo: "Non c'è nessuna durata minima: non sei legato per nessun periodo.",
  s4Disdetta:
    "Puoi disdire quando vuoi dalle impostazioni del tuo account ({url}), con un clic e senza dover dare spiegazioni. La disdetta ha effetto alla fine del periodo che hai già pagato: fino a quel giorno continui a usare tutto.",

  s5Titolo: "Il tuo diritto di recesso",
  s5Diritto:
    "Se compri come consumatore hai 14 giorni dalla conclusione del contratto per cambiare idea, senza dover dare nessuna motivazione.",
  s5Come:
    "Per esercitarlo basta una tua dichiarazione esplicita: scrivi a {email} prima che i 14 giorni finiscano. Non serve un modulo particolare — va bene qualunque frase da cui si capisca che vuoi recedere.",
  s5Rimborso:
    "Ti rimborsiamo entro 14 giorni dalla tua comunicazione, con lo stesso mezzo di pagamento che hai usato, senza nessun costo per te.",
  s5ConSpunta:
    "Hai chiesto di attivare il servizio subito, prima della scadenza dei 14 giorni. Se receti in quei giorni ti addebitiamo solo la quota proporzionale ai giorni in cui hai avuto il servizio, calcolata sul prezzo totale concordato: il resto te lo restituiamo.",
  s5SenzaSpunta:
    "Non ci hai chiesto di attivare il servizio prima della scadenza dei 14 giorni. Lo abbiamo attivato lo stesso, perché ci sembra sbagliato farti aspettare due settimane dopo che hai pagato — ma la conseguenza è a tuo favore: se receti entro i 14 giorni ti restituiamo l'intero importo, senza trattenere niente per i giorni che hai usato.",
  s5Continuativo:
    "Il nostro è un servizio digitale continuativo, non un file che si scarica una volta: il diritto di recesso non si perde per il fatto che il servizio sia già attivo.",

  s6Titolo: "Modulo di recesso tipo",
  s6Avvertenza: "(compilalo e mandacelo solo se vuoi recedere dal contratto)",
  s6Destinatario: "Destinatario: {venditore}",
  s6Dichiarazione:
    "Con la presente io/noi (*) notifichiamo il recesso dal mio/nostro (*) contratto di fornitura del seguente servizio:",
  s6Ordinato: "Ordinato il (*) / ricevuto il (*):",
  s6Nome: "Nome del/dei consumatore(i):",
  s6Indirizzo: "Indirizzo del/dei consumatore(i):",
  s6Firma:
    "Firma del/dei consumatore(i) (solo se il modulo è inviato in versione cartacea):",
  s6Data: "Data:",
  s6Nota: "(*) Cancellare la dicitura inutile.",

  s7Titolo: "Che cosa hai spuntato, e quando",
  s7Spunta1: "Il {data} hai spuntato: «{spunta}»",
  s7Spunta2Si: "E hai spuntato anche: «{spunta}»",
  s7Spunta2No:
    "Non hai spuntato la richiesta di attivazione immediata: la casella era vuota e l'hai lasciata vuota.",
  s7Termini:
    "Hai accettato i Termini di Servizio, versione {versione}. Li trovi allegati a questa email come file di testo: conservali insieme a lei, perché sono la versione applicabile al tuo contratto.",
  s7TerminiAltraLingua:
    "Hai accettato i Termini di Servizio, versione {versione}. Li trovi allegati a questa email come file di testo, in {lingua}: il contratto esiste solo in italiano e in inglese, e la versione italiana è quella che fa fede. Se ti serve una spiegazione nella tua lingua, scrivici e te la diamo.",

  s8Titolo: "La garanzia legale di conformità",
  s8Garanzia:
    "Come per ogni servizio digitale venduto a un consumatore, hai diritto alla garanzia legale di conformità prevista dagli articoli 135-octies e seguenti del Codice del Consumo: se il servizio non funziona come promesso, puoi chiederci di ripristinarlo e, se non ci riusciamo, ottenere una riduzione del prezzo o la fine del contratto con il rimborso della parte non goduta.",
  s8Aggiornamenti:
    "Gli aggiornamenti necessari a mantenere il servizio conforme sono compresi nel prezzo, per tutta la durata dell'abbonamento.",

  s9Titolo: "Come funziona e con che cosa",
  s9Browser:
    "Immaginia funziona in un browser aggiornato (Chrome, Edge, Firefox o Safari), su computer, tablet e telefono: non c'è niente da installare e non serve un sistema operativo particolare.",
  s9Export:
    "Puoi esportare i tuoi progetti in PNG, JPG, WebP, SVG e PDF, e salvarne il file di lavoro per ricaricarlo. Non mettiamo filigrane sulle esportazioni del tuo piano e non blocchiamo il download.",
  s9Fine:
    "Se un giorno disdici o passi al piano gratuito, i tuoi progetti restano tuoi: puoi sempre aprirli, modificarli e scaricarli. Tornano a valere i limiti del piano gratuito, ma non chiudiamo niente a chiave.",

  s10Titolo: "Reclami e assistenza",
  s10Reclami:
    "Per qualunque problema o reclamo scrivi a {email}, oppure apri una richiesta da {url}. Rispondiamo entro due giorni lavorativi.",
  s10Indirizzo: "L'indirizzo per i reclami scritti è lo stesso della sede: {indirizzo}.",

  s11Titolo: "Chi ti ha venduto il servizio",
  s11Societa: "{riga}.",
  s11Contatti:
    "Posta elettronica: {email}. Codice destinatario per la fattura elettronica: {sdi}.",
};
