import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  contaMetodi,
  eProviderCollegabile,
  metodiSenza,
  puoScollegare,
  restaUnMetodoSenza,
  valutaScollega,
  type StatoAccessi,
} from "../src/features/auth/scollega-logica";

// ─────────────────────────────────────────────────────────────────────────────
// IL DIVIETO DI TOGLIERE L'ULTIMO METODO DI ACCESSO (voce 57).
//
// ⚠️ **CHE COSA PROVA QUESTO FILE, E CHE COSA NON PROVA.** Prova la REGOLA su
// una fotografia dello stato: date le righe e la password, si può togliere
// questo provider? Non prova — e non può — che due richieste simultanee non
// riescano a togliere una porta a testa: quella domanda ha una sola risposta
// onesta e la dà Postgres, in `scripts/prova-scollega-concorrenza.ts`.
//
// Tenere separate le due cose è il punto. Una regola giusta applicata su dati
// letti un millisecondo prima chiude fuori di casa lo stesso, e un file di
// prove unitarie verdi su questa regola **non dice niente** su quel rischio.
// ─────────────────────────────────────────────────────────────────────────────

const stato = (righeCollegate: string[], haPassword: boolean): StatoAccessi => ({
  righeCollegate,
  haPassword,
});

// ── PROVIDER MULTIPLI ────────────────────────────────────────────────────────
test("due provider e nessuna password: si può togliere l'uno o l'altro", () => {
  const s = stato(["google", "github"], false);
  assert.equal(valutaScollega(s, "google").esito, "fatto");
  assert.equal(valutaScollega(s, "github").esito, "fatto");
  assert.equal(contaMetodi(s), 2);
});

test("tolto uno dei due, il secondo NON si può più togliere", () => {
  // È il caso della vita vera: due scollegamenti uno dopo l'altro. Il primo
  // passa, il secondo deve trovare la porta chiusa.
  const dopoIlPrimo = stato(["github"], false);
  assert.equal(valutaScollega(dopoIlPrimo, "github").esito, "ultimo-metodo");
});

// ── PASSWORD + PROVIDER ──────────────────────────────────────────────────────
test("con la password, l'unico provider collegato si può togliere", () => {
  const s = stato(["google"], true);
  assert.equal(valutaScollega(s, "google").esito, "fatto");
  assert.equal(metodiSenza(s, "google"), 1, "resta la password");
});

test("senza la password, l'unico provider collegato NON si può togliere", () => {
  const s = stato(["google"], false);
  const esito = valutaScollega(s, "google");
  assert.equal(esito.esito, "ultimo-metodo");
  assert.equal(puoScollegare(s, "google"), false);
});

test("chi ha SOLO la password non perde niente: non c'è niente da togliere", () => {
  const s = stato([], true);
  assert.equal(valutaScollega(s, "google").esito, "gia-scollegato");
});

// ── DUE RIGHE DELLO STESSO PROVIDER ──────────────────────────────────────────
// La chiave della tabella `account` è (provider, providerAccountId): due righe
// «google» sono possibili, e il pulsante le toglie TUTTE E DUE.
test("due righe «google» e nessuna password: NON si può togliere google", () => {
  const s = stato(["google", "google"], false);
  assert.equal(
    valutaScollega(s, "google").esito,
    "ultimo-metodo",
    "toglierebbe entrambe le righe e lascerebbe zero porte",
  );
  // ⚠️ La contro-prova della scorciatoia sbagliata: chi avesse scritto
  // `righeCollegate.length > 1` avrebbe detto di sì proprio qui.
  assert.equal(s.righeCollegate.length > 1, true, "il conteggio ingenuo direbbe di sì");
  assert.equal(restaUnMetodoSenza(s, "google"), false, "la regola giusta dice di no");
});

test("due righe «google» PIÙ github: google si può togliere", () => {
  const s = stato(["google", "google", "github"], false);
  assert.equal(valutaScollega(s, "google").esito, "fatto");
  assert.equal(metodiSenza(s, "google"), 1, "resta la sola riga github");
});

// ── PROVIDER INESISTENTE ─────────────────────────────────────────────────────
test("un provider che non conosciamo viene rifiutato, comunque vada", () => {
  const conDueMetodi = stato(["google", "github"], true);
  for (const cattivo of [
    "facebook",
    "",
    "GOOGLE", // le maiuscole non sono lo stesso nome
    "google ",
    "../google",
    "'; DELETE FROM account; --",
  ]) {
    assert.equal(
      valutaScollega(conDueMetodi, cattivo).esito,
      "provider-sconosciuto",
      `«${cattivo}» doveva essere rifiutato`,
    );
  }
  for (const nonStringa of [null, undefined, 42, {}, ["google"], true]) {
    assert.equal(valutaScollega(conDueMetodi, nonStringa).esito, "provider-sconosciuto");
  }
});

test("a una richiesta malfatta non si dice quante porte ha quell'account", () => {
  // Non è pignoleria: il numero di metodi di accesso è un'informazione sul
  // conto di qualcun altro, e una richiesta con un nome inventato non se l'è
  // guadagnata.
  const esito = valutaScollega(stato(["google", "github"], true), "facebook");
  assert.equal(esito.esito, "provider-sconosciuto");
  assert.equal("metodiRimasti" in esito, false, "l'esito non deve portare il conteggio");
});

test("il riconoscitore dei nomi accetta solo i due veri", () => {
  assert.equal(eProviderCollegabile("google"), true);
  assert.equal(eProviderCollegabile("github"), true);
  assert.equal(eProviderCollegabile("gitlab"), false);
  assert.equal(eProviderCollegabile("credentials"), false);
});

// ── DOPPIO CLIC ──────────────────────────────────────────────────────────────
test("il secondo clic su un provider già tolto NON è un errore", () => {
  const dopo = stato(["github"], true);
  const esito = valutaScollega(dopo, "google");
  assert.equal(esito.esito, "gia-scollegato");
  assert.notEqual(esito.esito, "provider-sconosciuto", "google esiste, semplicemente non c'è più");
});

// ── LA REGOLA, DETTA COME LA DICE CODEX ──────────────────────────────────────
test("resta un metodo = password presente OPPURE una riga con un altro provider", () => {
  assert.equal(restaUnMetodoSenza(stato([], true), "google"), true, "solo password");
  assert.equal(restaUnMetodoSenza(stato(["github"], false), "google"), true, "altro provider");
  assert.equal(restaUnMetodoSenza(stato(["google"], false), "google"), false, "niente");
  assert.equal(restaUnMetodoSenza(stato([], false), "google"), false, "account senza porte");
});

// ── LA GUARDIA SUL CODICE DELLA ROTTA ────────────────────────────────────────
// ⚠️ Legge il SORGENTE: non esegue una richiesta, perché servirebbe un
// database. Vale come rete contro la regressione di SCRITTURA — il modo in cui
// questo difetto rientrerebbe — non come misura sul comportamento vero.
const sorgenteRotta = readFileSync(
  new URL("../src/app/api/[[...route]]/users.ts", import.meta.url),
  "utf8",
);

/** Toglie le righe di solo commento. Vedi il controllo positivo qui sotto. */
const soloCodice = (sorgente: string) =>
  sorgente
    .split("\n")
    .filter((r) => !/^\s*(\/\/|\*|\/\*)/.test(r))
    .join("\n");

// ⚠️ Si scartano i commenti prima di cercare: è la trappola già pagata tre
// volte in questo progetto — una ricerca testuale trova la prosa che SPIEGA la
// regola e risponde sul commento invece che sul codice.
const codiceRotta = soloCodice(sorgenteRotta);

// Il BLOCCO della sola rotta nuova: le ricerche che devono valere «qui dentro
// e non altrove» (per esempio le stampe) si fanno su questo, non su un file da
// cinquecento righe dove qualunque altra rotta le farebbe fallire.
const bloccoRotta = (() => {
  const da = codiceRotta.indexOf('.delete("/me/collegamenti/:provider"');
  assert.ok(da > 0, "la rotta che scollega non si trova più: è stata rinominata?");
  const a = codiceRotta.indexOf('.post("/send-verification"', da);
  assert.ok(a > da, "non trovo la fine del blocco della rotta che scollega");
  return codiceRotta.slice(da, a);
})();

test("CONTROLLO POSITIVO: il filtro dei commenti vede davvero i commenti", () => {
  // «Zero occorrenze» vale solo se la sonda sa vedere. Questa frase esiste UNA
  // volta sola in `users.ts` e sta dentro un commento: se dopo il filtro c'è
  // ancora, il filtro non funziona e tutte le ricerche qui sotto sono bugie.
  //
  // ⚠️ **TUTTA SU UNA RIGA, e non è un dettaglio.** La prima stesura cercava
  // «in pasto a qualunque estensione del browser», che nel sorgente è spezzata
  // da un a capo dopo «del»: la frase non esisteva, il controllo positivo è
  // diventato rosso, e aveva ragione. È la regola già scritta in `CLAUDE.md`:
  // mai cercare stringhe che attraversano un a capo.
  const soloNelCommento = "i token di Google in pasto";
  assert.ok(sorgenteRotta.includes(soloNelCommento), "la frase di controllo non c'è più nel file");
  assert.equal(
    codiceRotta.includes(soloNelCommento),
    false,
    "il filtro dei commenti non ha tolto una riga di commento: le ricerche qui sotto non valgono",
  );
});

test("la rotta non accetta il providerAccountId da fuori", () => {
  // La `unlinkAccount` dell'adapter Drizzle cancella per (provider,
  // providerAccountId) SENZA guardare di chi è la riga: accettare quel valore
  // dalla richiesta lascerebbe scollegare l'account di un altro.
  assert.doesNotMatch(codiceRotta, /providerAccountId/, "nessun providerAccountId nella rotta");
  assert.match(
    codiceRotta,
    /\.delete\("\/me\/collegamenti\/:provider"/,
    "la rotta prende solo il NOME del provider dall'indirizzo",
  );
});

test("la rotta passa dal lucchetto, non dalla connessione senza transazioni", () => {
  assert.match(codiceRotta, /scollegaProvider\(/, "chiama il modulo con la coda");
  // ⚠️ Un `db.delete(accounts)` scritto qui dentro salterebbe la transazione e
  // riaprirebbe il difetto delle due richieste simultanee.
  assert.doesNotMatch(
    codiceRotta,
    /db\s*\.\s*delete\s*\(\s*accounts/,
    "nessuna cancellazione diretta di `accounts` fuori dalla transazione",
  );
});

// ⚠️ **LA GUARDIA SULLA PASSWORD NON STA QUI, E IL MOTIVO È UN ERRORE PAGATO.**
// La prima stesura la metteva qui e cercava `password: users.password` su TUTTO
// `users.ts`. È diventata rossa, e aveva ragione: quella riga esiste tre volte
// (righe 75, 156, 238) nelle rotte del recupero password, che l'impronta la
// devono leggere per forza — è il loro mestiere. Cercare su tutto il file
// significava dire «non si legge mai la password» in un file il cui compito, in
// tre punti su sei, è proprio leggerla.
//
// La domanda giusta è più stretta: **esce dalla rotta `/me`?** Quella domanda
// si fa su una fetta di codice, e la fetta è già ritagliata in
// `tests/api-users-me-shape.test.ts`, dove la guardia adesso vive — insieme al
// controllo positivo che verifica che la fetta sia davvero quella giusta.

// ── LA GUARDIA SUL LUCCHETTO ─────────────────────────────────────────────────
const sorgenteLucchetto = readFileSync(
  new URL("../src/lib/server/scollega-provider.ts", import.meta.url),
  "utf8",
);
const codiceLucchetto = soloCodice(sorgenteLucchetto);

test("il lucchetto prende davvero il lock sulla riga dell'utente", () => {
  assert.match(codiceLucchetto, /getDbTx\(\)/, "usa la connessione che sa fare le transazioni");
  assert.match(codiceLucchetto, /\.transaction\(/, "apre una transazione");
  assert.match(codiceLucchetto, /FOR UPDATE/, "si mette in coda sulla riga");
  assert.match(
    codiceLucchetto,
    /FROM "user"[\s\S]{0,120}FOR UPDATE/,
    "la coda è sulla riga di `user`, che è il punto di serializzazione",
  );
});

test("il lucchetto legge SOLO la colonna provider dalla tabella account", () => {
  // La riga di `account` contiene i token con cui parlare con Google a nome
  // della persona: qui non servono, quindi non si leggono.
  assert.match(codiceLucchetto, /SELECT "provider" FROM "account"/);
  for (const vietato of [
    "access_token",
    "refresh_token",
    "id_token",
    "session_state",
    "SELECT \\* FROM \"account\"",
  ]) {
    assert.doesNotMatch(codiceLucchetto, new RegExp(vietato), `mai ${vietato}`);
  }
});

test("la cancellazione è legata al proprietario", () => {
  assert.match(
    codiceLucchetto,
    /DELETE FROM "account"[\s\S]{0,160}"userId" = \$\{userId\}/,
    "senza `userId` si scollegherebbe l'account di un altro",
  );
});

test("nei registri non finisce niente di sensibile", () => {
  // Un errore SQL si porta dietro il testo della query e i suoi parametri —
  // cioè l'identificativo della persona — e finirebbe nei registri in chiaro.
  for (const [nome, codice] of [
    ["il lucchetto", codiceLucchetto],
    ["la rotta che scollega", bloccoRotta],
  ] as const) {
    assert.doesNotMatch(codice, /console\.(log|error|warn|info|debug)/, `${nome} non stampa nulla`);
  }
  // ⚠️ E il `catch` non deve nemmeno raccogliere l'errore in una variabile: da
  // lì a rimandarlo al chiamante c'è una riga sola, e quella riga la scrive
  // qualcuno che sta cercando un difetto alle due di notte.
  assert.match(bloccoRotta, /\}\s*catch\s*\{/, "il catch della rotta non prende l'errore");
});
