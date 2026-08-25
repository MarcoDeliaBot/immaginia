import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// ─────────────────────────────────────────────────────────────────────────────
// «METTILA IN UN DOCUMENTO CHE POSSO RILEGGERE» (Marco, 7/8)
//
// ── PERCHÉ SI GENERA E NON SI SCRIVE ──
// Marco ha chiesto un documento unico, leggibile con dislessia e ADHD: ordine,
// stato reale, responsabile e prossimo passo devono stare nella stessa riga.
// Scriverlo a mano sarebbe stato più veloce e **sbagliato**: un
// elenco copiato dalla roadmap invecchia alla prima voce chiusa, e questo
// progetto ha passato il 6 e il 7 agosto a pagare esattamente quel difetto —
// 29 richieste ritrovate rileggendo due mesi di conversazioni, tredici delle
// quali vivevano solo in una chat o in un commento.
//
// Qui il documento è **derivato**: `npm run lista` lo rigenera da ROADMAP.md in
// mezzo secondo. Se le due cose divergono, ha ragione la roadmap.
//
// ── PERCHÉ ESISTE, VISTO CHE LA ROADMAP C'È GIÀ ──
// Perché ROADMAP.md è lungo 800.000 caratteri e la tabella delle priorità dà il
// numero della voce, non il nome per esteso. Marco il 7/8: «*io vedo che manca
// sempre qualche pezzo… queste cose io non le leggo, fammi capire dove sono
// scritte*». Erano tutte in coda: illeggibili, non assenti. Questo file mette
// **il nome intero accanto a ogni posizione**. Dal 12/8 unisce anche i passi di
// Marco e degli esterni: non esistono più una lista «mia» e una «sua» che si
// contraddicono. Le completate e lo storico restano visibili, ma fuori coda.
//
// ── PERCHÉ ESPONE UNA FUNZIONE E SCRIVE SOLO SE LO ESEGUI (8/8) ──
// La frase «se le due cose divergono ha ragione la roadmap» era una **buona
// intenzione senza esecutore**: nessun controllo la faceva rispettare, e il
// documento è stato ritoccato a mano — misurato l'8/8, dichiarava 62 voci
// aperte quando erano 61. La prova che fosse una mano e non questo script sta
// nel ciclo qui sotto, che nella prima colonna stampa **sempre un numero**:
// la riga `| ✅ | 98 |` che si trovava nel file non poteva averla scritta lui.
// Adesso la costruzione è una funzione pura di (roadmap, data), quindi
// `check-roadmap-consistency.mjs` la richiama, **rigenera in memoria** e
// confronta con il file su disco. Non è sorvegliato il conteggio: è sorvegliato
// il file intero.
// ⚠️ La scrittura è dietro la guardia «mi hanno eseguito?»: senza, importare
// questo modulo per confrontare **riscriverebbe il file che sta confrontando**,
// e il controllo sarebbe verde per costruzione — la forma peggiore di verifica,
// quella che passa sempre.
// ─────────────────────────────────────────────────────────────────────────────

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Toglie il grassetto e i richiami, lasciando il testo leggibile. */
const pulisci = (t) =>
  t
    .replace(/\*\*/g, "")
    .replace(/&apos;/g, "'")
    .replace(/&laquo;/g, "«")
    .replace(/&raquo;/g, "»")
    .replace(/&amp;/g, "&")
    .replace(/&egrave;/g, "è")
    .replace(/&agrave;/g, "à")
    .replace(/&ugrave;/g, "ù")
    .replace(/`/g, "")
    .trim();

// ─────────────────────────────────────────────────────────────────────────────
// LO STATO NON SI INDOVINA DAL COLORE DELLA RIGA (12/8)
//
// La vecchia lista chiamava tutte le 69 voci «aperte»: una voce mai cominciata,
// una col codice completo che aspettava una prova vera e una bloccata da una
// decisione sembravano la stessa cosa. Questi insiemi classificano il RESIDUO,
// non l'importanza. Il controllo di coerenza pretende più sotto che ogni voce
// aperta riceva esattamente uno stato.
//
// Regole:
//   · non iniziata: nessun criterio della voce è stato consegnato;
//   · parziale: almeno un criterio è consegnato, ma il confine non è chiuso;
//   · in lavorazione: qualcuno ci sta lavorando adesso, non «prima o poi»;
//   · bloccata: il prossimo passo non può partire senza una decisione, un dato
//     o un servizio esterno;
//   · completata: non vive più fra le aperte e porta una prova nello storico.
// ─────────────────────────────────────────────────────────────────────────────
const PARZIALI = new Set([
  "4", "6", "9", "10", "25", "29", "32", "33", "35", "36", "37",
  "38", "40", "42", "53", "61", "64",
  "67", "68", "71", "78", "82", "89", "90", "91", "93", "94", "15", "69", "92", "137",
  "95", "96", "97", "100", "101", "102", "110", "112", "113", "115",
  "117", "121", "122", "123", "126", "127", "128",
  "106", "119", "120", "132", "134", "136", "139", "140",
  // 14/8: la 105 e' implementata, verificata e integrata localmente su main
  // — build di produzione verde e prova anonima 60/60 — ma NON inviata e non
  // rilasciata: nessun deploy, nessuna verifica in produzione. «Parziale» e'
  // esattamente questo: il lavoro esiste, la consegna no. Lasciarla fra le
  // non iniziate avrebbe fatto dire alla stessa riga due cose opposte.
  // ⚠️ E il testo non nomina piu' l'assenza di commit: e' una frase che si
  // invalida da sola appena un commit esiste, ed e' successo lo stesso giorno.
  // 23/8: la 143 e la 147 escono da qui perche' sono CHIUSE. La 143 diceva
  // «commit locale non integrato»: il commit e' `facc038a`, in main dal 16/8.
  // La 147 aspettava la sola verifica sul vivo, fatta il 23/8 con controllo
  // positivo e negativo. Nessuna delle due e' stata riaperta: nessuno aveva
  // aggiornato la riga, ed e' il difetto che il censimento del 23/8 misura.
  "142", "146",
  // 16/8: le tre richieste video/audio di Marco NON sono a zero, ed e' la cosa
  // che la misura ha corretto. «Estrai audio» esiste gia' (158), un video si
  // inserisce gia' nello Studio Video (159) e un audio entra gia' come musica
  // di sottofondo (160): quello che manca e' scritto voce per voce.
  "160",
  // 17/8: la 157 entra qui. Il commento che stava in questa riga diceva che
  // restava fuori «perche' li' non e' consegnato niente, perche' chiede di
  // TOGLIERE un accesso»: era vero il 16/8 e non lo e' piu'. Marco si e'
  // corretto il 17/8 — «157 entrambi» — quindi la voce non toglie un accesso,
  // lo ridefinisce, ed e' consegnata: admin e superuser entrano, solo il
  // superuser cambia i ruoli, integrata nel main locale con 9eec0330.
  // «Parziale» perche' non e' pubblicata e non e' provata sul database vero.
  // ⚠️ Questo insieme e' l'UNICA fonte dell'icona di stato per le voci
  // numeriche: `profiloVoce` la prende da qui, mentre `statoDaCella` legge il
  // marcatore nel testo solo per le voci esterne X. Un «🟡 PARZIALE» scritto
  // in ROADMAP.md non basta, e il 17/8 e' costato un giro per scoprirlo.
  ]);
const IN_LAVORAZIONE = new Set(["138"]);
const BLOCCATE = new Set(["11", "22", "26", "73", "79"]);

// «Miei» significa che posso scrivere il codice, non sempre che posso anche
// accenderlo, spendere, firmare o approvarlo su un servizio di terzi.
const CONDIVISE_CON_MARCO = new Set([
  "10", "22", "25", "26", "33", "73", "79", "89", "92", "93",
  "100", "101", "102", "119", "120",
  // 22/8, notte: le tre voci di grafica misurate e non riparate. Non sono
  // «mie» perche' il prossimo gesto e' una SCELTA di Marco, non una riga di
  // codice: che cosa fa la carta del marketing di notte (199), di che colore
  // diventa l'hover del pulsante d'azione del cruscotto (200), e come si tratta
  // di notte un idioma di grafica che vive in otto file (201). Scritte «mie»
  // gli direbbero che non sta aspettando nessuno, e non e' vero.
  "199", "200", "201",
  // 17/8, POMERIGGIO: la 164 esce da qui. Ci era entrata la mattina perche' la
  // visibilita' dei modelli dati alla comunita' era una decisione commerciale
  // di Marco ancora da prendere; nel pomeriggio l'ha presa — approvato vuol
  // dire Pro e Ultra, il libero per tutti e' un secondo gesto del superuser —
  // e il codice adesso e' tutto mio. Resta suo il GESTO di rendere libero un
  // singolo modello, ma quella e' una decisione dentro il prodotto finito, non
  // un blocco sul lavoro: tenerla qui direbbe a Marco che sta aspettando lui.
]);
const CONDIVISE_CON_ESTERNI = new Set([
  "53", "71", "94", "109", "112", "117", "129", "135",
]);

const STATI = {
  non_iniziata: { icona: "🔴", etichetta: "NON INIZIATA" },
  parziale: { icona: "🟡", etichetta: "PARZIALE" },
  in_lavorazione: { icona: "🔵", etichetta: "IN LAVORAZIONE" },
  bloccata: { icona: "⛔", etichetta: "BLOCCATA" },
  completata: { icona: "✅", etichetta: "COMPLETATA" },
};

// Le richieste più recenti hanno un confine lungo e più frasi storiche. Il
// riepilogo automatico non deve scambiare una premessa per il prossimo gesto.
const PROSSIMI_ESPLICITI = new Map([
  ["33", "Attivare davvero la Template Factory sul nostro n8n, programmarla e misurare che pubblichi nuovi modelli con continuità; la promessa «ogni giorno» si chiude solo con corse reali."],
  ["53", "Completare ricerca di anteriorità, classi e rischi del marchio; preparare costi e raccomandazione. Deposito e parere finale restano a Marco e a un professionista."],
  ["54", "Marco sceglie se vuole davvero il dominio .ai dopo disponibilità e costo; io configuro il collegamento soltanto dopo acquisto."],
  ["63", "Misurare PageSpeed Insights e dati CrUX del sito vivo su telefono e desktop, salvare la base e trasformare i peggiori scarti in interventi verificabili."],
  ["78", "Chiudere il posizionamento scegliendo pubblico prioritario, problema ricorrente, messaggio, canali e prova di domanda; poi misurare una campagna piccola prima di spendere davvero."],
  ["100", "Eseguire un acquisto controllato e verificare che il prezzo del primo anno non torni dopo interruzione o riattivazione; il codice è pronto, manca la prova Stripe viva."],
  ["101", "Eseguire un acquisto annuale controllato e verificare assegnazione atomica e permanente di uno dei primi 500 posti; il codice è pronto, manca la prova Stripe viva."],
  ["102", "Completare email e procedura di preavviso, poi verificarle su un aumento simulato senza cambiare il prezzo di nessun cliente reale."],
  // 17/8: il passo che stava qui chiedeva di «fissare o sostituire il percorso
  // di generazione che oggi restituisce 1024×1024». Era vero fino al 16/8 e non
  // lo e' piu': lo Space ufficiale e' la strada primaria e unica, i cinque
  // preset passano width/height esatti e una risposta fuori misura viene
  // rifiutata. Un prossimo passo che descrive un difetto gia' chiuso manda a
  // rifare un lavoro fatto, ed e' il motivo per cui questa riga si riscrive.
  ["106", "Lo Space ufficiale e' integrato in locale e verificato con i test. Restano la pubblicazione ufficiale e la prova autenticata dei cinque preset sui byte reali: finche' quella prova non e' verde la voce resta parziale."],
  ["107", "Aggiungere sul server una traduzione/ottimizzazione visiva italiano→inglese che conserva nomi, numeri, colori e negazioni; mostrare il prompt interpretato e usare l'originale se il passaggio fallisce."],
  ["109", "Progettare consenso Drive separato, cartella scelta e permesso minimo; salvare progetto modificabile e anteprima aggiornando lo stesso file. Verificare prima limiti e revisione OAuth di Google."],
  ["110", "Costruire una raccolta fissa di scene e un confronto su geometria, materiali, luce, fedeltà e proporzioni, così ogni cambio di modello rende visibile un peggioramento."],
  ["112", "Prima di scegliere un motore, verificare uso commerciale di codice, singoli pesi e dati; se supera il controllo, progettare ritocco volto lato server e gli effetti come capacità interne."],
  ["113", "Trasformare la sola gomma in tre pennelli espliciti — aggiungi, togli, ricolora — con risultato modificabile, undo unico e nessun campo di testo obbligatorio."],
  ["114", "Aggiungere un confronto prima/dopo trascinabile dentro le operazioni AI, accessibile da tastiera e gesto, senza duplicare il file né alterare l'undo."],
  ["115", "Prototipare un import deterministico: OCR→caselle di testo, geometria semplice→forme, resto→immagine dichiarata; misurare fedeltà e tempo prima di promettere PPTX completo."],
  ["117", "Creare schema/migrazione e pipeline con generationId, ricetta completa versionata, file ed esiti; poi una console Admin paginata, filtrabile e con registro di ogni apertura/esportazione."],
  ["119", "Con la migrazione già applicata, provare in anteprima con due account ownership, salvataggio, nuova pubblicazione, ritiro, copia e revisioni; chiudere soltanto dopo il collaudo vivo."],
  ["120", "Con la migrazione già applicata, provare con due account salvataggio, riapertura, conflitto fra schede, quote 3/50/250, recupero e PDF identico dopo riapertura."],
  ["121", "Misurare su anteprima Vercel il pacchetto font da circa 52 MiB e il picco memoria Unicode/456; poi fare una prova di stampa. PDF/X e CMYK restano fuori dal confine attuale."],
  ["122", "Dopo le migrazioni, eseguire E2E autenticato con due account e database; rendere permanente anche il confronto raster. Gli altri gate 91/456, Unicode, KDP, mobile, build e budget sono già verdi."],
  ["123", "Configurare e provare OAuth Google con due account, poi aggiungere selezione delle suddivisioni regionali e completare le etichette PDF; schema, paese, durata e festività sono già collegati."],
  ["125", "Collegare al client ricerca e paginazione già disponibili; aggiungere autore, attribuzione, preferiti, segnalazioni, moderazione Admin, licenza e audit."],
  ["126", "Esporre Importa/Esporta tema con anteprima, backup, migrazione di schema e scelta esplicita nei conflitti fra copia locale e cloud."],
  ["127", "Aggiungere gestione Admin/versionata, traduzioni, ricerca e nuove collezioni licenziate al catalogo built-in già funzionante."],
  ["128", "Definire con Marco e un legale licenza commerciale e seller kit; soltanto dopo progettare nome, SKU, prezzi, checkout, SSO, sconto Pro e accesso Ultra del prodotto separato."],
  ["129", "Costruire gli stati Privata→Candidata→Pubblicata, consenso separato, coda editoriale Admin, ritiro e scheda pubblica con prompt/ricetta approvati e segnalazione."],
  ["130", "Usare il rapporto aggiornato per redigere Privacy, Condizioni, AUP, Gallery, archivio separato, ricorsi e procedura autorità; attivare solo dopo revisione di un legale italiano e traduzioni."],
  ["132", "Creare un provider globale Giorno/Notte/Sistema, migrare le superfici a token comuni, persistere la scelta e provare tutte le pagine chiave in entrambi i temi senza lampi o contrasti insufficienti."],
  ["134", "Prototipare due sessioni sullo stesso progetto con presenza e CRDT, confrontare trasporto gestito e VPS su costi/affidabilità, poi provare convergenza, permessi e riconnessione senza perdite."],
  ["135", "Costruire rimozione dalla raccolta e archivio separato con ricetta completa, cifratura, accessi motivati e scadenze; prima dell'attivazione far validare Privacy, basi giuridiche, durate e procedura autorità."],
  ["136", "Completare il prototipo del core PhotoBook e della prima proposta intelligente: import robusto, curation, famiglie estetiche, geometria unica editor/PDF e prova di stampa. Non introdurre un secondo canvas o renderer senza una misura che lo giustifichi."],
  ["137", "Definire una ricevuta canonica dell'ultimo deploy riuscito e far leggere la stessa sorgente ad Admin e footer; distinguere sempre versione online e checkout in preparazione, con prove su successo, fallimento e commit locale avanti."],
  ["138", "Completare foglio vuoto guidato, ricerca trasversale, preferiti/recenti comuni, upload font sicuro e catalogo template/layout. Sono già verdi localmente 8 mosaici, quantità vere, 9 grafici, icone animate e 12 coppie tipografiche."],
  ["139", "Aprire un grafico già inserito e modificarne dati, assi, legenda, etichette, palette/Brand Kit e riepilogo accessibile; poi provare riapertura, undo ed export. I 9 tipi e l'import testo/CSV/TSV/JSON sono già verdi localmente."],
  ["140", "Ampliare i preset già verdi con adesivi animati a provenienza verificata, preferiti, velocità, riduci movimento, fallback statico e una matrice chiara degli export. Le 12.294 icone MIT sono già animabili come SVG senza duplicare il catalogo."],
  ["141", "Costruire il Template Studio e portare il catalogo per tappe ad almeno 60 layout e 200 template modificabili, con categorie, densità, limiti di contenuto, Brand Kit e prove sui casi estremi."],
  // 17/8: le quattro decisioni di Marco. Il riassunto automatico qui non
  // funziona, e per una ragione di forma: queste voci si aprono con la
  // DECISIONE — «regalare costa soldi veri», «i numeri sono questi» — e la
  // prima frase che contiene «serve» o «manca» arriva molto dopo, dentro la
  // misura di com'e' fatto il codice oggi. Senza queste righe la lista di
  // Marco leggerebbe come prossimo passo una premessa.
  ["161", "Separare nel server i due poteri: l'admin frena o sospende, solo il superuser aumenta la quota oltre il piano pagato. Il pulsante vietato si mostra disabilitato con la spiegazione, e ogni regalo entra nel registro della voce 133 con chi, quando, quanto e perche'."],
  ["162", "Portare l'Ultra da 1.500 a 1.200 al mese ovunque sia scritto, costruire il tetto giornaliero che oggi non esiste (circa 5 Free, 25 Pro, nessuno per Ultra) e spostare l'anti-raffica dall'indirizzo di rete alla persona. In pubblico si dichiara solo il mese, scritto «fino a»; il numero giornaliero va nelle condizioni d'uso e nel messaggio del blocco, e il conto interno si tiene a crediti. Poi le quattro leve: messaggio del blocco che vende, ricarica una-tantum, primo muro sbloccabile una volta sola, rollover al 20%."],
  ["163", "Aggiungere revisore e moderatore ai tre ruoli di oggi, scrivendo per ognuno anche cio' che NON puo' fare, e costruire coda delle segnalazioni, motivazione scritta, appello a una persona diversa e registro non riscrivibile. La notte e' decisa: si risponde la mattina e lo si dichiara, poi un sistema automatico propone e una persona decide, motiva e risponde ai ricorsi."],
  ["164", "Costruire le tre porte — progetto, template, comunita' — con consenso separato, approvazione nostra e ritiro che non tocca le copie altrui. La visibilita' e' decisa: proposto, poi approvato e visibile a Pro e Ultra, poi eventualmente reso libero per tutti dal solo superuser, con ogni passaggio registrato e sempre reversibile."],
]);

// ── LA GRAMMATICA DEI SIMBOLI ───────────────────────────────────────────────
// ⚠️ RIFATTA IL 23/8, e la versione del 19/8 diceva una cosa falsa.
//
// La riga della graduatoria comincia con un'emoji, ma quell'emoji non dice
// sempre la stessa cosa: a volte è lo STATO della voce, a volte è il TIPO di
// lavoro. La legenda di ROADMAP.md è esplicita — «solo queste icone indicano
// lo stato» — e 🐛 non è fra quelle: 🐛 vuol dire «correzione bug», ed è la
// stessa icona che le righe di dettaglio usano nel campo «**Tipi:**». Il
// censimento del 19/8 contò le emoji della graduatoria senza distinguere i due
// vocabolari, e scrisse `🐛 → parziale`.
//
// MISURATO il 23/8, ed è la prova che quella riga mentiva: delle sei voci col
// ragnetto, CINQUE hanno la riga di dettaglio che dichiara «🔴 NON INIZIATA»
// (185, 190, 191, 195, 197). Chiamarle «parziali» avrebbe fatto dire alla
// lista il contrario di quello che la roadmap scrive due tabelle più sotto.
//
// Quindi i vocabolari sono DUE e non si mescolano:
//   · SIMBOLI_STATO — le icone che la legenda ammette come stato;
//   · SIMBOLI_TIPO  — le icone che dicono che LAVORO è, e sullo stato tacciono.
// Quando in testa alla riga c'è un TIPO, lo stato non è dichiarato lì: si va a
// prenderlo nel campo «Stato:» della riga di dettaglio, dove chi ha aperto la
// voce l'ha scritto per esteso. Se non c'è nemmeno lì si ROMPE, perché «non
// iniziata per esclusione» è il difetto della 177 — e il 23/8 aveva già colpito
// la 198, che nel dettaglio dice 🟡 e nella lista usciva «non iniziata».
const SIMBOLI_STATO = {
  "🟡": "parziale",
  "🟠": "parziale",
  "🔶": "parziale",
  "🔵": "in_lavorazione",
  "⛔": "bloccata",
  "🔴": "non_iniziata",
};
/** Icone del campo «Tipi:» che compaiono anche in testa alla graduatoria.
 *  NON sono stati: dicono che genere di lavoro è la voce, e tacciono su
 *  quanto ne sia fatto. */
const SIMBOLI_TIPO = new Set(["🐛", "✨", "🎨", "🔧", "🔭"]);
const SIMBOLI_NOTI = new Set([...Object.keys(SIMBOLI_STATO), ...SIMBOLI_TIPO, ""]);

/** Lo stato scritto per esteso nella riga di dettaglio: «**Stato: 🟡 …**».
 *  `pulisci()` ha già tolto il grassetto, quindi si cerca il testo nudo. */
const statoDelDettaglio = (dettaglio, voce) => {
  const campo = String(dettaglio).match(/Stato:\s*(\P{ASCII})/u);
  if (!campo) return null;
  const stato = SIMBOLI_STATO[campo[1]];
  if (!stato) {
    throw new Error(
      `la voce ${voce} dichiara «Stato: ${campo[1]}», che non è uno stato conosciuto — ` +
        `aggiungilo a SIMBOLI_STATO o correggi la riga di dettaglio`,
    );
  }
  return stato;
};

const profiloVoce = (voce, simbolo = "", statoDichiarato = null) => {
  // ── LA GUARDIA (23/8) ──────────────────────────────────────────────────────
  // Fino a ieri questa riga non poteva scattare: chi leggeva il simbolo lo
  // cercava con un elenco chiuso, quindi tutto ciò che non era in elenco
  // arrivava qui come stringa vuota — cioè «nota». Adesso il lettore consegna
  // il simbolo VERO, e un'icona che nessuno ha dichiarato ferma la corsa.
  if (!SIMBOLI_NOTI.has(simbolo)) {
    throw new Error(`simbolo sconosciuto in graduatoria: «${simbolo}» (voce ${voce}) — aggiungilo a SIMBOLI_STATO (se è uno stato) o a SIMBOLI_TIPO (se dice che lavoro è), oppure correggi la riga`);
  }
  if (SIMBOLI_TIPO.has(simbolo) && !statoDichiarato) {
    throw new Error(
      `la voce ${voce} porta in graduatoria «${simbolo}», che è un simbolo di TIPO e non dichiara nessuno stato, ` +
        `e la sua riga di dettaglio non ha il campo «**Stato: <icona> …**». Scrivilo lì: senza, la voce ` +
        `scivolerebbe in «non iniziata» per esclusione, che è il difetto della 177 e della 198`,
    );
  }
  const id = String(voce).replace(/[a-z]$/i, "");
  // ⚠️ I TRE SET SONO OVERRIDE, NON FONTE (19/8). Prima la sola fonte:
  // chi non compariva in nessuno dei tre era «non iniziata» per esclusione.
  // Il simbolo della riga — che chi ha chiuso o aperto la voce HA scritto —
  // è la fonte primaria; il Set vince soltanto quando c'è, per i casi in cui
  // la sfumatura è più fine del simbolo (una voce 🟡 che in realtà è 🔵).
  const stato = BLOCCATE.has(id)
    ? "bloccata"
    : IN_LAVORAZIONE.has(id)
      ? "in_lavorazione"
      : PARZIALI.has(id)
        ? "parziale"
        : (SIMBOLI_STATO[simbolo] ?? statoDichiarato ?? "non_iniziata");
  const chi = CONDIVISE_CON_MARCO.has(id)
    ? "🤝 Io + Marco"
    : CONDIVISE_CON_ESTERNI.has(id)
      ? "🌍 Io + esterno"
      : "🤖 Io";
  return { stato, chi };
};

const riduci = (testo, massimo = 220) => {
  const pulito = pulisci(testo)
    .replace(/^[🔴🟡🟠🔵🔶⛔✅⚠️⬆️⚡\s]+/u, "")
    .replace(/\s+/g, " ");
  if (pulito.length <= massimo) return pulito;
  const taglio = pulito.slice(0, massimo + 1);
  return `${taglio.slice(0, Math.max(taglio.lastIndexOf(" "), massimo - 35)).trim()}…`;
};

const prossimoPasso = (dettaglio, motivo) => {
  const frasi = pulisci(dettaglio)
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
  const azione = frasi.find((frase) =>
    /\b(serve|resta|manca|va |vanno |deve |devono |si costruisce|prima versione|il confine|il lavoro vero)\b/i.test(frase),
  );
  return riduci(azione || dettaglio || motivo);
};

const statoDaCella = (cella) => {
  if (cella.includes("✅")) return "completata";
  if (cella.includes("🔵")) return "in_lavorazione";
  if (cella.includes("🟡")) return "parziale";
  if (cella.includes("⛔")) return "bloccata";
  return "non_iniziata";
};

/**
 * Costruisce «Dove siamo» dal testo di ROADMAP.md. Pura: stesso ingresso,
 * stessa uscita — è ciò che permette al gate di confrontarla col disco.
 */
export const costruisciLista = (roadmap, oggi) => {
  const fetta = (da, a) => {
    const i = roadmap.indexOf(da);
    const j = roadmap.indexOf(a, i);
    if (i < 0 || j < 0) throw new Error(`sezione non trovata: ${da}`);
    return roadmap.slice(i, j);
  };

  const ordine = fetta("### 🔢 L'ORDINE DI PRIORITÀ", "### Miei — li posso fare da solo");
  const miei = fetta("### Miei — li posso fare da solo", "\n### Non miei");
  const nonMiei = fetta("\n### Non miei", "\n## ");

  // ── L'ordine: `| **N** | **M** — titolo *(nota)* | motivo |` ────────────────
  const POSIZIONI = [...ordine.matchAll(/^\| \*\*(\d+)\*\* \|([^|]*)\|([^|]*)\|/gm)].map((m) => {
    const voce = m[2].match(/\*\*(\d+[a-z]?)\*\*/)?.[1] ?? "?";
    const titolo = pulisci(m[2].replace(/^\s*[^*]*\*\*\d+[a-z]?\*\*\s*—\s*/, "").replace(/\*\([^)]*\)\*/g, ""));
    // ⚠️ VOCE 2 DEL BLOCCO A (19/8): il SIMBOLO della riga è la FONTE dello
    // stato. Fino ad allora lo decidevano solo i tre Set scritti a mano, e una
    // voce che nessuno aveva aggiunto a un Set risultava «non iniziata» per
    // esclusione — anche quando la sua correzione era già online (la 177).
    //
    // ⚠️ E LA RIGA CHE LO LEGGEVA ERA ROTTA IN TRE MODI (misurato il 23/8):
    //   · `match(/[🔴🟡🟠🔵⛔✅⚠️]/u)?.[1]` — una classe di caratteri non ha
    //     gruppi di cattura, quindi `[1]` è SEMPRE `undefined`: quel ramo non è
    //     mai stato eseguito in nessuna corsa, da quando è stato scritto;
    //   · il ramo di ripiego portava un elenco RICOPIATO A MANO da
    //     SIMBOLI_STATO, e aveva già smesso di combaciare — senza 🐛 e senza
    //     🔶 — così sei voci uscivano «non iniziata» per esclusione;
    //   · cercava «da qualche parte nella cella», dove un'emoji del titolo
    //     poteva farsi leggere come stato.
    // Adesso l'elenco non si ricopia — non c'è proprio più un elenco qui — e si
    // legge il primo carattere non-ASCII IN TESTA alla cella, prima del numero
    // in grassetto, che è dove la grammatica lo mette. Quello che si trova va
    // in `profiloVoce`, che lo confronta coi due vocabolari e rompe se non lo
    // conosce: è lì la guardia che il commento del 19/8 prometteva.
    const simbolo = /^\s*(\P{ASCII})\uFE0F?\s*\*\*/u.exec(m[2])?.[1] ?? "";
    return { pos: Number(m[1]), voce, titolo, perche: pulisci(m[3]), simbolo };
  });

  // Se una voce chiude, non può restare per mesi in un insieme di stato o di
  // responsabilità. È la stessa protezione già usata per l'ordine canonico:
  // i metadati della lista devono descrivere esattamente la coda di oggi.
  const idAperti = new Set(POSIZIONI.map((p) => p.voce.replace(/[a-z]$/i, "")));
  const insiemiStato = [PARZIALI, IN_LAVORAZIONE, BLOCCATE];
  const duplicatiStato = [...idAperti].filter(
    (id) => insiemiStato.filter((insieme) => insieme.has(id)).length > 1,
  );
  if (duplicatiStato.length) {
    throw new Error(`stato multiplo per le voci: ${duplicatiStato.join(", ")}`);
  }
  const metadatiStantii = [
    ...new Set([
      ...PARZIALI,
      ...IN_LAVORAZIONE,
      ...BLOCCATE,
      ...CONDIVISE_CON_MARCO,
      ...CONDIVISE_CON_ESTERNI,
    ]),
  ].filter((id) => !idAperti.has(id));
  if (metadatiStantii.length) {
    throw new Error(`metadati rimasti su voci non aperte: ${metadatiStantii.join(", ")}`);
  }

  // ── La tabella «Miei»: nome intero e confine completo della voce ───────────
  const DETTAGLI = new Map();
  for (const riga of miei.split(/\r?\n/)) {
    // ⚠️ NON `slice(1, -1)` (23/8): quella forma PRESUME la barra di chiusura, e
    // cinque righe di ROADMAP.md non ce l'avevano (22, 32, 78, 82, 177). Su
    // quelle buttava via proprio la cella del confine, in silenzio, e la voce
    // finiva nella lista col motivo sintetico della graduatoria al posto del
    // testo lungo — cioè il documento diceva MENO di quanto la roadmap sapesse,
    // senza che niente diventasse rosso. Qui la barra finale si toglie solo se
    // c'è davvero, e una riga senza cella del confine ferma la corsa.
    if (!riga.startsWith("|")) continue;
    const grezze = riga.split("|").slice(1);
    if (grezze.at(-1)?.trim() === "") grezze.pop();
    const celle = grezze.map((c) => c.trim());
    if (!/^\d+[a-z]?$/.test(celle[0] ?? "") || !celle[1]) continue;
    const voce = celle[0];
    if (celle.length < 3) {
      throw new Error(`la riga di dettaglio della voce ${voce} non ha la cella del confine: la tabella «Miei» vuole tre colonne`);
    }
    const titolo = pulisci(celle[1].replace(/\*\([^)]*\)\*/g, "").replace(/—\s*$/, ""));
    const dettaglio = pulisci(celle.slice(2).join(" | "));
    DETTAGLI.set(voce, { titolo, dettaglio, stato: statoDelDettaglio(dettaglio, voce) });
  }

  // ── VOCE 220 (25/8): LA VOCE INVISIBILE ─────────────────────────────────────
  // È successo davvero: cinque voci scritte nella tabella di dettaglio e
  // committate (`9d457a2f`), zero visibili nella lista, totale identico —
  // perché l'ordine di priorità non le conteneva e nessuno confrontava i due
  // elenchi. Non cancella niente, rende invisibile: è il difetto che fa
  // perdere le cose in silenzio. Qui la lista si rifiuta di nascere se una
  // voce sta in una tabella e non nell'altra, NEI DUE VERSI.
  const senzaPosto = [...DETTAGLI.keys()].filter(
    (voce) => !idAperti.has(voce.replace(/[a-z]$/i, "")),
  );
  if (senzaPosto.length) {
    throw new Error(
      `la tabella di dettaglio nomina voci che l'ordine di priorita' non contiene: ${senzaPosto.join(", ")} — o mancano dalla tavola dell'ordine, o sono chiuse e la loro riga di dettaglio e' rimasta indietro`,
    );
  }
  const senzaDettaglio = [...idAperti].filter((voce) => {
    if (voce.endsWith("b")) return !DETTAGLI.has(voce);
    // una voce puo' avere il suffisso nella dettaglio (29b) o no: si guarda
    // a entrambe le forme prima di dichiararla mancante.
    return !DETTAGLI.has(voce) && !DETTAGLI.has(`${voce}b`);
  });
  if (senzaDettaglio.length) {
    throw new Error(
      `l'ordine di priorita' contiene voci senza riga di dettaglio: ${senzaDettaglio.join(", ")} — la lista le mostrerebbe col solo motivo sintetico, cioe' direbbe meno della roadmap`,
    );
  }

  // ── Interventi esterni strutturati ─────────────────────────────────────────
  // Il nuovo formato vive nella stessa sezione «Non miei» di ROADMAP.md:
  // | ordine decimale | ID | stato | chi | cosa | prossimo | dove/tempo |
  // Il decimale permette di inserire l'intervento fra due voci senza mantenere
  // a mano una seconda numerazione. La lista finale torna 1..N.
  const ESTERNI = [];
  for (const riga of nonMiei.split(/\r?\n/)) {
    const celle = riga.split("|").slice(1, -1).map((c) => c.trim());
    if (!/^(?:\d+(?:\.\d+)?|—)$/.test(celle[0] ?? "") || !/^X\d+$/.test(celle[1] ?? "")) continue;
    const stato = statoDaCella(celle[2] ?? "");
    ESTERNI.push({
      ordine: celle[0] === "—" ? Number.POSITIVE_INFINITY : Number(celle[0]),
      id: celle[1],
      stato,
      chi: pulisci(celle[3] ?? "🌍 Esterno"),
      titolo: pulisci(celle[4] ?? ""),
      prossimo: pulisci(celle[5] ?? ""),
      dove: pulisci(celle.slice(6).join(" | ")),
    });
  }
  const idEsterni = ESTERNI.map((x) => x.id);
  const duplicatiEsterni = idEsterni.filter((id, indice) => idEsterni.indexOf(id) !== indice);
  if (duplicatiEsterni.length) {
    throw new Error(`ID esterno duplicato: ${[...new Set(duplicatiEsterni)].join(", ")}`);
  }
  const esterniIncompleti = ESTERNI.filter(
    (x) =>
      !x.titolo ||
      !x.prossimo ||
      !x.dove ||
      (x.stato === "completata" ? Number.isFinite(x.ordine) : !Number.isFinite(x.ordine)),
  );
  if (esterniIncompleti.length) {
    throw new Error(
      `azione esterna senza titolo, prova, luogo/tempo o ordine valido: ${esterniIncompleti
        .map((x) => x.id)
        .join(", ")}`,
    );
  }

  const ATTIVE = POSIZIONI.map((p) => {
    // Alcune voci hanno un suffisso solo nell'ordine (25b, 29b), mentre la
    // tabella canonica conserva il numero base. Senza il secondo lookup la
    // lista mostrerebbe il motivo sintetico al posto del confine completo.
    const dettaglio = DETTAGLI.get(p.voce) ?? DETTAGLI.get(p.voce.replace(/[a-z]$/, "")) ?? {
      titolo: p.titolo,
      dettaglio: p.perche,
    };
    const profilo = profiloVoce(p.voce, p.simbolo, dettaglio.stato ?? null);
    return {
      ordine: p.pos,
      id: p.voce,
      ...profilo,
      titolo: dettaglio.titolo,
      prossimo:
        PROSSIMI_ESPLICITI.get(p.voce.replace(/[a-z]$/i, "")) ??
        prossimoPasso(dettaglio.dettaglio, p.perche),
      dettaglio: dettaglio.dettaglio,
      motivo: p.perche,
      dove: "",
    };
  });
  for (const e of ESTERNI.filter((x) => x.stato !== "completata")) {
    ATTIVE.push({
      ordine: e.ordine,
      id: e.id,
      stato: e.stato,
      chi: e.chi,
      titolo: e.titolo,
      prossimo: riduci(e.prossimo),
      dettaglio: e.prossimo,
      motivo: "",
      dove: e.dove,
    });
  }
  ATTIVE.sort((a, b) => a.ordine - b.ordine || String(a.id).localeCompare(String(b.id)));

  // ── Completate che erano davvero nella coda ────────────────────────────────
  const COMPLETATE = [...ordine.matchAll(/^\| ✅ \|([^|]*)\|([^|]*)\|/gm)].map((m, indice) => {
    const voce = m[1].match(/\*\*([^*]+)\*\*/)?.[1] ?? `C${indice + 1}`;
    const titolo = pulisci(
      m[1]
        .replace(/~~/g, "")
        .replace(/^\s*[^*]*\*\*[^*]+\*\*\s*—\s*/, "")
        .replace(/\*\([^)]*\)\*/g, ""),
    );
    return { id: voce, titolo: titolo || pulisci(m[1]), prova: riduci(m[2], 260) };
  });
  for (const e of ESTERNI.filter((x) => x.stato === "completata")) {
    COMPLETATE.push({ id: e.id, titolo: e.titolo, prova: riduci(e.prossimo || e.dove, 260) });
  }

  // Lo storico lungo non compete con la priorità, ma non sparisce. Ogni
  // intestazione datata/di release completata della roadmap entra qui.
  const STORICO = [
    ...roadmap.matchAll(/^## ✅ (.+)$/gm),
    ...roadmap.matchAll(/^## Fatto \(([^)]+)\)\s*[—-]\s*(.+)$/gm),
  ].map((m) => pulisci(m[2] ? `${m[1]} — ${m[2]}` : m[1]));
  const STORICO_UNICO = [...new Set(STORICO)];

  const conteggi = Object.fromEntries(Object.keys(STATI).map((stato) => [stato, ATTIVE.filter((x) => x.stato === stato).length]));
  const soloIo = ATTIVE.filter((x) => x.chi === "🤖 Io").length;
  const condivise = ATTIVE.length - soloIo;

  let out = `# Roadmap unica — tutto Immaginia, senza liste parallele

> **Questo è il documento da leggere.** È generato da \`ROADMAP.md\` con
> \`npm run lista\` e non si modifica a mano. Il controllo automatico lo
> rigenera in memoria: se cambia una voce, questo file deve cambiare con lei.
>
> **Ordine unico:** attività mie, decisioni di Marco e interventi esterni sono
> nella stessa graduatoria. Il criterio resta il costo di lasciarle aperte un
> mese. Le completate stanno sotto e non rientrano in coda.
>
> Aggiornato: ${oggi}

## Legenda fissa

| Simbolo | Significato |
|---|---|
| 🔴 **NON INIZIATA** | Nessun criterio della voce è stato ancora consegnato |
| 🟡 **PARZIALE** | Una parte verificabile c'è, ma il risultato non è completo |
| 🔵 **IN LAVORAZIONE** | Qualcuno ci sta lavorando adesso |
| ⛔ **BLOCCATA** | Il prossimo passo aspetta una decisione, un dato o un servizio esterno |
| ✅ **COMPLETATA** | Tutti i criteri sono verificati; non è più nella coda |
| 🤖 **Io** | Posso portarla avanti autonomamente |
| 🤝 **Io + Marco** | Posso fare il lavoro, ma una decisione o un accesso finale è di Marco |
| 🌍 **Esterno** | Serve anche un legale, una piattaforma o un altro soggetto |

## Il quadro in 20 secondi

| Totale attivo | Non iniziate | Parziali | In lavorazione | Bloccate | Posso farle io | Condivise/esterne |
|---:|---:|---:|---:|---:|---:|---:|
| **${ATTIVE.length}** | **${conteggi.non_iniziata}** | **${conteggi.parziale}** | **${conteggi.in_lavorazione}** | **${conteggi.bloccata}** | **${soloIo}** | **${condivise}** |

## Lista operativa completa, in ordine di priorità

| # | Stato | Chi | ID | Cosa | Prossimo passo |
|---:|---|---|---:|---|---|
`;

  for (const [indice, voce] of ATTIVE.entries()) {
    const stato = STATI[voce.stato];
    out += `| **${indice + 1}** | ${stato.icona} **${stato.etichetta}** | ${voce.chi} | **${voce.id}** | **${voce.titolo}** | ${voce.prossimo || "Vedi il confine completo sotto"} |\n`;
  }

  out += `
<details>
<summary><strong>Apri i dettagli completi delle ${ATTIVE.length} attività</strong></summary>

`;
  for (const [indice, voce] of ATTIVE.entries()) {
    const stato = STATI[voce.stato];
    out += `### ${indice + 1} · ${voce.id} · ${voce.titolo}

**${stato.icona} ${stato.etichetta}** · **${voce.chi}**

**Prossimo passo:** ${voce.prossimo || "Definito nel confine completo."}

${voce.dove ? `**Dove e tempo:** ${voce.dove}\n\n` : ""}**Confine completo:** ${voce.dettaglio || voce.motivo}

---

`;
  }
  out += `</details>

## Completate — non tornano nella coda

Queste sono le attività che comparivano nell'ordine corrente e sono state
chiuse con una prova. Sono separate perché una cosa finita non deve rubare una
posizione a ciò che resta da fare.

| Stato | ID | Cosa | Prova sintetica |
|---|---:|---|---|
`;
  for (const voce of COMPLETATE) {
    out += `| ✅ **COMPLETATA** | **${voce.id}** | **${voce.titolo}** | ${voce.prova} |\n`;
  }

  out += `
<details>
<summary><strong>Apri lo storico completo delle ${STORICO_UNICO.length} consegne e release</strong></summary>

Lo storico non è una seconda coda: documenta le consegne precedenti, dalla più
recente alla più antica. Il dettaglio e le prove restano in \`ROADMAP.md\`.

`;
  for (const titolo of STORICO_UNICO) out += `- ✅ ${titolo}\n`;
  out += `
</details>

---

*Generato da \`scripts/genera-lista.mjs\` leggendo \`ROADMAP.md\`.*
`;

  return {
    testo: out,
    aperte: ATTIVE.length,
    bloccate: conteggi.bloccata,
    completate: COMPLETATE.length,
    storico: STORICO_UNICO.length,
  };
};

/** Il nome del file derivato, in un posto solo: lo usa anche il controllo. */
export const PERCORSO_LISTA = "docs/DOVE-SIAMO.md";

// ⚠️ Scrive SOLO se questo file è stato eseguito, non importato: vedi la nota
// in cima. `pathToFileURL` perché su Windows `process.argv[1]` è `C:\…` e non
// coinciderebbe mai con `import.meta.url`, che è un URL `file:///C:/…`.
const eseguito = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (eseguito) {
  const roadmap = readFileSync(path.join(root, "ROADMAP.md"), "utf8");
  const oggi = process.env.DATA_LISTA || new Date().toISOString().slice(0, 10);
  const { testo, aperte, bloccate, completate, storico } = costruisciLista(roadmap, oggi);
  writeFileSync(path.join(root, PERCORSO_LISTA), testo, "utf8");
  console.log(
    `✓ ${PERCORSO_LISTA} — ${aperte} attive, ${bloccate} bloccate, ` +
      `${completate} completate correnti, ${storico} consegne nello storico`,
  );
}
