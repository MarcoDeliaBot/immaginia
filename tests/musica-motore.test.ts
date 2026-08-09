import assert from "node:assert/strict";
import test from "node:test";

import {
  DURATA_MAX,
  DURATA_MIN,
  DURATA_PREDEFINITA,
  MOTORE,
  SPAZIO_GRATUITO,
  canzoniDelPiano,
  corpoSpazio,
  descrizioneValida,
  durataValida,
  flussoSenzaCapacita,
  ordineFornitori,
  statoCanzoni,
  urlDaSse,
  vaRiprovatoSenzaToken,
  byteDaDataUrl,
  nomeCanzone,
} from "../src/features/musica/motore";
import { LISTINO, QUOTE } from "../src/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// IL MOTORE MUSICALE (voce 65 / blocco L10, 9/8)
//
// Il piano Ultra vendeva «30 canzoni al mese, più 10 di bonus» con il motore
// **non ancora scelto**. Queste prove inchiodano le tre cose su cui si regge
// la scelta — licenza, costo, e la regola del bonus — perché sono esattamente
// quelle che, cambiate senza accorgersene, trasformano una riga di listino in
// una promessa che non si può mantenere.
// ─────────────────────────────────────────────────────────────────────────────

test("⚠️ la licenza permette l'uso commerciale, e sta scritta", () => {
  // Regola 7 del progetto: MIT/Apache/BSD si possono usare, GPL/AGPL/CC-NC no.
  // Verificato alla fonte il 9/8: codice MIT su github.com/ace-step/ACE-Step-1.5,
  // pesi `license: apache-2.0` su huggingface.co/ACE-Step/ACE-Step-v1-3.5B.
  assert.ok(["MIT", "Apache-2.0", "BSD"].includes(MOTORE.licenzaCodice));
  assert.ok(["MIT", "Apache-2.0", "BSD"].includes(MOTORE.licenzaPesi));
});

test("⚠️ la promessa dell'Ultra sta dentro il suo prezzo", () => {
  // È il conto che autorizza la riga del listino invece di cancellarla, e va
  // rifatto qui: se un domani il costo per canzone triplicasse, o la quota
  // salisse, questa riga lo dice prima che lo dica la fattura.
  const { base, bonus } = canzoniDelPiano("ultra");
  const costoMensileUsd = ((base + bonus) * MOTORE.costoCentesimiUsd) / 100;
  const prezzoUltraEuro = LISTINO.ultra.mensile / 100;
  // Con 40 canzoni a 0,021 $ fa 0,84 $: meno del 10% di un Ultra da 14,99 €.
  assert.ok(
    costoMensileUsd < prezzoUltraEuro * 0.1,
    `la musica costa ${costoMensileUsd.toFixed(2)} $ su ${prezzoUltraEuro} € di ricavo`,
  );
});

test("solo l'Ultra ha la musica, e gli altri lo sanno", () => {
  for (const piano of ["gratis", "pro"] as const) {
    const s = statoCanzoni(0, piano);
    assert.equal(s.fuoriPiano, true, piano);
    assert.equal(s.esaurite, true, piano);
    assert.equal(s.disponibili, 0, piano);
  }
  assert.equal(statoCanzoni(0, "ultra").fuoriPiano, false);
});

test("⚠️ il bonus è un TRAGUARDO, non dieci in più a tutti", () => {
  // Il listino dice «30 al mese, PIÙ 10 DI BONUS SE FINISCI LE PRIME». Con
  // «40 e basta» la frase resterebbe vera nel totale e falsa nel modo, e
  // l'interfaccia non potrebbe dire «te ne restano 4, e se le finisci ne
  // arrivano altre 10».
  const meta = statoCanzoni(15, "ultra");
  assert.equal(meta.bonusSbloccato, false);
  assert.equal(meta.disponibili, QUOTE.ultra.canzoniMese);
  assert.equal(meta.restanti, 15);

  const alTraguardo = statoCanzoni(30, "ultra");
  assert.equal(alTraguardo.bonusSbloccato, true);
  assert.equal(alTraguardo.disponibili, 40);
  assert.equal(alTraguardo.restanti, 10);
  assert.equal(alTraguardo.esaurite, false);
});

test("finite tutte e quaranta, si ferma", () => {
  const finite = statoCanzoni(40, "ultra");
  assert.equal(finite.esaurite, true);
  assert.equal(finite.restanti, 0);
  // E oltre non va in numeri negativi: due richieste in parallelo possono
  // superare la quota di una, e il conto deve reggerlo.
  assert.equal(statoCanzoni(45, "ultra").restanti, 0);
});

test("un contatore storto sbaglia in favore di chi guarda", () => {
  for (const brutto of [-3, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.equal(statoCanzoni(brutto, "ultra").usate, 0, String(brutto));
    assert.equal(statoCanzoni(brutto, "ultra").esaurite, false, String(brutto));
  }
});

test("una descrizione troppo corta non si manda: costa due centesimi a tentativo", () => {
  assert.equal(descrizioneValida(""), null);
  assert.equal(descrizioneValida("  "), null);
  assert.equal(descrizioneValida("ok"), null);
  assert.equal(descrizioneValida(null), null);
  assert.equal(descrizioneValida(42), null);
  assert.equal(descrizioneValida("x".repeat(601)), null);
  // Gli spazi si normalizzano, così due richieste uguali lo sono davvero.
  assert.equal(descrizioneValida("  rock   lento  "), "rock lento");
  assert.equal(descrizioneValida("x".repeat(600))?.length, 600);
});

test("una durata storta si accorcia, non fa fallire", () => {
  // Rifiutare una richiesta perché il cursore è finito a 3 secondi sarebbe
  // rispondere con un errore a una cosa che si può solo sistemare.
  assert.equal(durataValida(0), DURATA_MIN);
  assert.equal(durataValida(9999), DURATA_MAX);
  assert.equal(durataValida("abc"), DURATA_PREDEFINITA);
  assert.equal(durataValida(undefined), DURATA_PREDEFINITA);
  assert.equal(durataValida(45.4), 45);
  assert.ok(DURATA_MIN <= DURATA_PREDEFINITA && DURATA_PREDEFINITA <= DURATA_MAX);
});

test("⚠️ un `data:` URL si DECODIFICA, non si scarica", () => {
  // La prima stesura faceva `fetch(dataUrl)` ed e' fallita in browser: la CSP
  // del sito non elenca `data:` fra le origini a cui ci si puo' connettere.
  // Sarebbe successo identico a una persona vera, con un «Failed to fetch» che
  // non spiega niente. Queste righe sono la cura, e la prova che regge.
  const d = byteDaDataUrl("data:audio/mpeg;base64,SUQz");
  assert.ok(d);
  assert.equal(d?.tipo, "audio/mpeg");
  assert.deepEqual(Array.from(d!.byte), [0x49, 0x44, 0x33]); // "ID3"
});

test("una stringa storta non rompe la pagina che ha appena ricevuto una canzone", () => {
  for (const brutto of [null, 42, "", "non-un-data-url", "data:audio/mpeg;base64,", "data:audio/mpeg;base64,!!!"]) {
    assert.equal(byteDaDataUrl(brutto), null, String(brutto));
  }
});

test("il tipo si legge dal data URL, e se manca si ripiega su un audio", () => {
  assert.equal(byteDaDataUrl("data:audio/wav;base64,SUQz")?.tipo, "audio/wav");
  assert.equal(byteDaDataUrl("data:;base64,SUQz")?.tipo, "audio/mpeg");
});

// ─────────────────────────────────────────────────────────────────────────────
// LA STRADA GRATUITA (9/8) — «io non devo spendere un centesimo di più»
// ─────────────────────────────────────────────────────────────────────────────

test("⚠️ il gratuito è SEMPRE primo, e il pagamento non si accende da sé", () => {
  // È la richiesta di Marco tradotta in codice. Le tre righe che contano:
  // senza niente si va gratis; **avere la chiave a pagamento non basta**; e
  // solo l'interruttore acceso a mano autorizza la spesa — come secondo.
  assert.deepEqual(ordineFornitori({}), ["gratuito"]);
  assert.deepEqual(ordineFornitori({ REPLICATE_API_TOKEN: "r8_x" }), ["gratuito"]);
  assert.deepEqual(ordineFornitori({ REPLICATE_API_TOKEN: "r8_x", MUSICA_PAGA: "1" }), [
    "gratuito",
    "replicate",
  ]);
  // L'interruttore senza la chiave non inventa un fornitore che non c'è.
  assert.deepEqual(ordineFornitori({ MUSICA_PAGA: "1" }), ["gratuito"]);
  // E una parola qualsiasi non vale per «sì»: si accende con intenzione.
  for (const forse of ["0", "no", "", "false", "boh"]) {
    assert.deepEqual(
      ordineFornitori({ REPLICATE_API_TOKEN: "r8_x", MUSICA_PAGA: forse }),
      ["gratuito"],
      forse,
    );
  }
});

test("⚠️ i ventidue argomenti dello Space stanno nell'ordine giusto", () => {
  // GRADIO GUARDA LE POSIZIONI, NON I NOMI. Un valore infilato una casella più
  // in là non produce un errore: produce una canzone che dura dieci secondi
  // invece di sessanta, o che ignora la descrizione. Questa prova è l'unica
  // cosa che sta fra quel difetto e un cliente. Nomi e valori letti il 9/8 da
  // `GET /gradio_api/info` dello Space, non dedotti.
  const { data } = corpoSpazio("chitarra acustica, calma", 45);
  assert.equal(data.length, 22, "lo Space ne vuole esattamente ventidue");
  assert.equal(data[0], 45, "0 = audio_duration");
  assert.equal(data[1], "chitarra acustica, calma", "1 = prompt");
  assert.equal(data[2], "[inst]", "2 = lyrics, strumentale");
  assert.equal(data[3], 60, "3 = infer_step");
  assert.equal(data[4], 15, "4 = guidance_scale");
  assert.equal(data[5], "euler", "5 = scheduler_type");
  assert.equal(data[6], "apg", "6 = cfg_type");
  assert.equal(data[8], null, "8 = manual_seeds: a caso, mai fisso");
  assert.equal(data[18], false, "18 = audio2audio_enable");
  assert.equal(data[21], "none", "21 = lora_name_or_path");
});

// Il flusso vero dello Space, ripreso dalla chiamata riuscita del 9/8: prima
// una riga di avanzamento, poi il risultato. Accorciato nei percorsi, non
// nella forma.
const SSE_VERO = `event: generating
data: {"msg": "process_generating"}

event: complete
data: [{"path": "/tmp/gradio/8c29f5/output_0.mp3", "url": "${SPAZIO_GRATUITO}/gradio_api/file=/tmp/gradio/8c29f5/output_0.mp3", "orig_name": "output_0.mp3", "meta": {"_type": "gradio.FileData"}}, {"task": "text2music", "audio_duration": 20}]

`;

test("⚠️ dal flusso a eventi si legge l'ULTIMA riga, non la prima", () => {
  // Le righe prima del risultato dicono «sto ancora lavorando». Leggerne una a
  // caso vuol dire scambiare un avanzamento per una canzone.
  assert.equal(
    urlDaSse(SSE_VERO),
    `${SPAZIO_GRATUITO}/gradio_api/file=/tmp/gradio/8c29f5/output_0.mp3`,
  );
});

test("se lo Space dà solo il percorso interno, l'indirizzo si ricompone", () => {
  const solo = `event: complete\ndata: [{"path": "/tmp/gradio/ab/x.mp3"}]\n`;
  assert.equal(urlDaSse(solo), `${SPAZIO_GRATUITO}/gradio_api/file=/tmp/gradio/ab/x.mp3`);
});

test("una risposta storta dello Space torna `null`, non solleva", () => {
  // Un fornitore che risponde male deve produrre un rifiuto che si spiega, non
  // una rotta caduta: la quota è già stata controllata, e a valle c'è qualcuno
  // che ha premuto un pulsante.
  for (const brutta of [
    "",
    null,
    42,
    "event: heartbeat\n",
    'data: {"msg": "process_starts"}\n', // solo avanzamento, nessun file
    "data: [{}]\n", // oggetto senza url né path
    "data: [[]]\n",
    "data: non-json\n",
    'data: [{"url": ""}]\n', // url vuoto: vale come assente
  ]) {
    assert.equal(urlDaSse(brutta), null, JSON.stringify(brutta));
  }
});

test("⚠️ «finita la capacità» si distingue da «non ha funzionato»", () => {
  // MISURATO il 9/8: dopo cinque canzoni (~35 s di GPU) lo Space accetta la
  // richiesta con un HTTP 200 e poi il flusso risponde `event: error` con
  // `data: null`, senza una parola. Confermato con un controllo su un secondo
  // Space — anche FLUX cadeva nello stesso momento: due Space che cadono
  // insieme non sono due guasti, sono una quota.
  assert.equal(flussoSenzaCapacita("event: error\ndata: null\n"), true);
  assert.equal(flussoSenzaCapacita("event: generating\ndata: {}\n\nevent: error\ndata: null\n"), true);

  // ⚠️ E NON deve scattare su una generazione riuscita, altrimenti direbbe
  // «al completo» a chi ha appena ricevuto la canzone.
  assert.equal(flussoSenzaCapacita(SSE_VERO), false);
  assert.equal(flussoSenzaCapacita('event: complete\ndata: [{"url": "x"}]\n'), false);
  // Né su un testo che contiene la parola per caso, dentro il risultato.
  assert.equal(flussoSenzaCapacita('event: complete\ndata: [{"orig_name": "event: error"}]\n'), false);
  for (const brutto of [null, 42, "", undefined]) {
    assert.equal(flussoSenzaCapacita(brutto), false, String(brutto));
  }
});

test("⚠️ un token rifiutato non vale MENO di nessun token", () => {
  // Il 9/8 Marco ha configurato `HF_TOKEN` su Vercel. Cosa giusta — ma la
  // prima stesura, davanti a un token rifiutato, rispondeva «errore» mentre la
  // stessa chiamata **senza** token riusciva: aggiungere una credenziale
  // poteva SPEGNERE una funzione che senza credenziali funziona. E il guasto
  // si sarebbe visto solo quando un cliente Ultra preme il pulsante.
  assert.equal(vaRiprovatoSenzaToken(401, true), true);
  assert.equal(vaRiprovatoSenzaToken(403, true), true);

  // Senza token il secondo tentativo sarebbe identico al primo: tempo regalato
  // dentro una rotta che ne ha 60 secondi in tutto.
  assert.equal(vaRiprovatoSenzaToken(401, false), false);
  assert.equal(vaRiprovatoSenzaToken(403, false), false);

  // E si riprova SOLO per un rifiuto d'identità: un 500 o un 429 col token
  // toltogli darebbe lo stesso 500 o 429, più l'attesa.
  for (const stato of [200, 429, 500, 502, 503, 404]) {
    assert.equal(vaRiprovatoSenzaToken(stato, true), false, String(stato));
  }
});

test("lo Space gratuito è lo stesso modello, non un cugino", () => {
  // Se un domani qualcuno cambiasse Space, cambierebbero anche licenza e
  // qualità senza che nessuno se ne accorga: qui si dichiara chi è.
  assert.ok(SPAZIO_GRATUITO.startsWith("https://"));
  assert.ok(/ace-step/.test(SPAZIO_GRATUITO));
});

test("il nome del file esce da quello che la persona ha scritto", () => {
  assert.equal(nomeCanzone("chitarra acustica, calma"), "chitarra acustica calma.mp3");
  // Niente barre o due punti: finirebbero in un nome di file.
  assert.equal(nomeCanzone("rock/lento:2026"), "rocklento2026.mp3");
  // E una descrizione fatta di soli simboli non produce un file senza nome.
  assert.equal(nomeCanzone("!!!"), "canzone.mp3");
  assert.ok(nomeCanzone("x".repeat(100)).length <= 28);
});
