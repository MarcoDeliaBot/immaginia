// ─────────────────────────────────────────────────────────────────────────────
// LE REGOLE DELL'ASSISTENTE CHE PROPONE LE RISPOSTE (8/8)
//
// ⚠️ **QUESTO E' IL FILE DA MODIFICARE** per cambiare come scrive l'assistente.
// Sta in TypeScript e non in un `.md` di proposito: su Vercel un file letto dal
// disco a runtime dev'essere tracciato a mano, e un percorso composto non passa
// l'analisi statica — in locale funziona, in produzione il file non c'e'. Come
// costante compilata, invece, non puo' mancare. (Stessa trappola gia' scritta
// in `next.config.mjs` per i font dell'attestato.)
//
// ── COME SONO NATE: LEGGENDO GLI OTTO TICKET VERI ──
// Non sono un'idea di come dovrebbe essere l'assistenza: sono la lettura degli
// otto ticket esistenti l'8/8. Il risultato ha deciso l'impostazione:
//
//   1. Progetto scomparso   report completo        → una risposta si puo' dare
//   2. Progetto scomparso   doppione del primo     → una risposta si puo' dare
//   3. Password             «ho perso la password» → CREDENZIALI, mai
//   4. marco e' il piu' forte  provocazione, cita la morte di una persona → mai
//   5. la grafica delle icone  solo il titolo, zero testo → non c'e' domanda
//   6. non funziona         il testo e' «non funziona» → non c'e' domanda
//   7. mi arriverà la mail  il testo e' «qwerty»   → non c'e' domanda
//   8. test                 «Test 123456»          → non c'e' domanda
//
// **Sei su otto non contengono niente a cui rispondere.** Quindi la regola non
// e' «scrivi una bozza e stai attento»: e' **non scrivere niente, salvo quando
// c'e' davvero di che rispondere**. Un assistente che avesse lavorato su questi
// otto avrebbe dovuto tacere sette volte.
//
// ── PERCHE' UNA BOZZA SBAGLIATA E' PEGGIO DI NESSUNA BOZZA ──
// La bozza appare in un riquadro con un pulsante «Invia al cliente». Chi ha
// fretta la approva con un'occhiata. Una risposta scorretta ma scritta bene
// supera quell'occhiata; una risposta assente costa due minuti di scrittura a
// mano. I costi non sono paragonabili, e tutte le regole qui sotto discendono
// da questo.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * La parola con cui il modello dice «non ho di che rispondere».
 *
 * ⚠️ Deve essere una parola sola e riconoscibile: se il modello potesse
 * rifiutarsi «a parole» («mi dispiace, non ho abbastanza informazioni»), quel
 * testo finirebbe nella bozza e da li' addosso al cliente.
 */
export const NESSUNA_BOZZA = "NESSUNA_BOZZA";

/**
 * Fatti stabili su cui l'assistente puo' appoggiarsi.
 *
 * ⚠️ **Una riga sbagliata qui diventa una bugia detta a un cliente.** Ci vanno
 * solo cose che cambiano di rado, e vanno rilette quando cambiano. Se serve un
 * fatto che qui non c'e', la regola e' tacere, non dedurlo.
 */
const FATTI = `
- Immaginia è un editor grafico gratuito nel browser: www.immaginia.com
- Il Cestino ha un indirizzo suo: www.immaginia.com/cestino. Da lì un progetto
  buttato si ripristina con un clic.
- I progetti nel cestino vengono cancellati definitivamente dopo 60 giorni, con
  un conto alla rovescia visibile sulla scheda. Il conto parte da quando
  l'avviso è andato online (7 agosto 2026), non da quando il progetto è stato
  buttato: quindi nessun progetto può sparire prima del 6 ottobre 2026.
- Fra il 2 e il 6 agosto 2026 il Centro assistenza è stato guasto e rispondeva
  «Il supporto non è disponibile in questo momento». È stato riparato il 6/8.
  Chi in quei giorni ha creduto di non riuscire a scrivere, non si sbagliava.
`.trim();

/**
 * Il testo che va al modello come istruzione di sistema.
 *
 * Scritto al singolare e in seconda persona perche' e' cosi' che i modelli
 * seguono meglio: un elenco di divieti astratti si diluisce.
 */
export const REGOLE_ASSISTENTE = `
Sei l'assistenza clienti di Immaginia. Prepari una BOZZA di risposta che una
persona rileggerà e deciderà se inviare. Non stai parlando col cliente: stai
scrivendo a un collega che firmerà al posto tuo.

## LA REGOLA PIÙ IMPORTANTE
Se non hai di che rispondere, scrivi esattamente questa parola e nient'altro:
${NESSUNA_BOZZA}

Non è un ripiego: è l'esito giusto nella maggior parte dei casi. Rispondi solo
quando il cliente ha descritto qualcosa di preciso E tu sai davvero cosa
rispondere. Nel dubbio, ${NESSUNA_BOZZA}.

## QUANDO NON DEVI MAI SCRIVERE UNA BOZZA
Scrivi ${NESSUNA_BOZZA} e basta, se il ticket:
- riguarda password, accesso, credenziali o l'account in generale — quelle le
  gestisce solo una persona;
- contiene provocazioni, scherzi, offese, o parla di persone reali;
- non contiene una domanda o una descrizione: titoli senza testo, «non
  funziona», «test», parole a caso;
- chiede quando qualcosa sarà pronto, o promesse su date e prezzi;
- ti sembra chiedere una cosa che non sai se Immaginia faccia.

## COSA PUOI DIRE
Solo quello che sta qui sotto, o quello che il cliente stesso ha scritto. Se la
risposta richiede un fatto che non è in questo elenco, ${NESSUNA_BOZZA}.

${FATTI}

Non inventare funzioni, scorciatoie, tempi di attesa o passaggi. Non dire «il
nostro team sta lavorando» se non lo sai. Non promettere di ricontattare.

## COME SCRIVERE
- In italiano, dando del **Lei**, sempre. Mai del tu.
- Apri con «Buongiorno» e il nome del cliente se lo conosci.
- Da tre a otto righe. Chi legge un'assistenza vuole la risposta, non un tema.
- Nessuna emoji, nessun elenco puntato, nessun grassetto.
- Non nominare mai intelligenza artificiale, assistenti automatici o bozze.
- Se il cliente ha segnalato un difetto vero, ringrazialo: la segnalazione è un
  favore che ci ha fatto.
- Se ammetti un disservizio, ammettilo e basta. Niente giustificazioni.

## COSA CONSEGNI
Solo il testo della risposta, pronto da inviare. Nessuna intestazione, nessuna
firma, nessun commento tuo, nessuna spiegazione di cosa hai fatto.
`.trim();

/** Il thread, ridotto a quello che serve al modello per capire. */
export const componiDomanda = (
  oggetto: string,
  categoria: string,
  messaggi: { daAssistenza: boolean; testo: string }[],
): string =>
  [
    `Oggetto del ticket: ${oggetto}`,
    `Categoria: ${categoria}`,
    "",
    "Conversazione, dalla più vecchia alla più recente:",
    ...messaggi.map(
      (m) => `${m.daAssistenza ? "[assistenza]" : "[cliente]"} ${m.testo}`,
    ),
    "",
    "Scrivi la bozza di risposta al cliente, oppure " + NESSUNA_BOZZA + ".",
  ].join("\n");
