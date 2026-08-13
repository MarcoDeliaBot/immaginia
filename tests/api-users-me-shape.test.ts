import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// LA RISPOSTA DI `/api/users/me` NON DEVE PORTARE FUORI I TOKEN (5/8).
//
// ── IL PERICOLO, CONCRETO ──
// Il 5/8 quella rotta ha cominciato a dire quali provider sono collegati, per i
// pulsanti «Collega Google/GitHub». La riga di `account` da cui viene quel dato
// contiene anche **`access_token`, `refresh_token`, `id_token`, `scope`,
// `token_type`, `session_state` e `providerAccountId`**: sono le credenziali con
// cui parlare con Google a nome dell'utente.
//
// Un `.select()` senza argomenti li porterebbe TUTTI dentro una risposta JSON
// che la Dashboard legge in chiaro — cioè i token di Google in pasto a qualunque
// estensione del browser, e nei log di qualunque proxy. Non è un difetto
// ipotetico: `.select()` nudo è la forma **più corta** da scrivere, quindi è
// quella in cui si scivola rifattorizzando.
//
// ⚠️ CHE COSA PROVA DAVVERO QUESTO FILE, DETTO CHIARO. Legge il SORGENTE della
// rotta: non esegue una richiesta HTTP, perché farlo pretenderebbe un database.
// È quindi una garanzia **strutturale** — che la query chieda una colonna sola e
// che la risposta non nomini gli altri campi — non una misura sulla risposta
// vera. Vale come rete contro la regressione di scrittura, che è il modo in cui
// questo difetto nascerebbe; non vale come prova che in produzione esca
// esattamente quello. Quella prova richiede una sessione reale.
// ─────────────────────────────────────────────────────────────────────────────

const CAMPI_VIETATI = [
  "access_token",
  "refresh_token",
  "id_token",
  "token_type",
  "scope",
  "session_state",
  "providerAccountId",
  "expires_at",
];

const sorgente = readFileSync(
  new URL("../src/app/api/[[...route]]/users.ts", import.meta.url),
  "utf8",
);

// Il blocco che legge la tabella `account`: dalla dichiarazione dell'elenco
// fino alla `return` della rotta `/me`.
const bloccoCollegati = (() => {
  const da = sorgente.indexOf("let linkedProviders");
  assert.ok(da > 0, "la lettura dei provider collegati non si trova più: è stata rinominata?");
  const a = sorgente.indexOf("return c.json", da);
  assert.ok(a > da, "non trovo la risposta della rotta /me");
  return sorgente.slice(da, a);
})();

test("la query sui provider collegati chiede SOLTANTO la colonna provider", () => {
  assert.match(
    bloccoCollegati,
    /\.select\(\{\s*provider:\s*accounts\.provider,?\s*\}\)/,
    "la select deve nominare esplicitamente la sola colonna `provider`",
  );
  // ⚠️ Il caso che fa il danno: `.select()` senza argomenti restituisce TUTTE
  // le colonne della riga, token compresi.
  assert.doesNotMatch(
    bloccoCollegati,
    /\.select\(\s*\)/,
    "`.select()` senza argomenti porta via anche i token: mai su `accounts`",
  );
});

// ⚠️ SI GUARDANO LE RIGHE DI CODICE, NON I COMMENTI — e non è pignoleria:
// questa prova è fallita alla prima esecuzione **per colpa del commento che
// spiega quali campi non devono uscire**. Il commento nomina `access_token` e
// `refresh_token` proprio per dire di tenerli fuori, e una ricerca testuale non
// sa distinguere il codice dalla prosa che ne parla.
//
// È la trappola già scritta in `CLAUDE.md` e già pagata due volte: il 27/7 con
// `aria-label="menu"`, il 3/8 con `PIANI_A_PAGAMENTO_ATTIVI`. Lì la ricerca
// restava VERDE per colpa del commento; qui diventa ROSSA. Stessa causa, e lo
// stesso rimedio: si scartano le righe di commento prima di cercare.
const senzaCommenti = (testo: string) =>
  testo
    .split(/\r?\n/)
    .filter((r) => {
      const t = r.trim();
      return !t.startsWith("//") && !t.startsWith("*") && !t.startsWith("/*");
    })
    .join("\n");

test("nessun campo sensibile della tabella account compare nel CODICE della rotta /me", () => {
  const rotta = senzaCommenti(
    sorgente.slice(sorgente.indexOf('.get("/me"'), sorgente.indexOf("send-verification")),
  );
  for (const campo of CAMPI_VIETATI) {
    assert.ok(
      !rotta.includes(campo),
      `«${campo}» compare nel codice della rotta /me: è un campo della tabella account e non deve uscire nella risposta`,
    );
  }
});

test("la risposta espone i provider con un nome esplicito, non l'intera riga", () => {
  assert.match(
    sorgente,
    /return c\.json\(\{ data: \{ [^}]*linkedProviders \} \}\)/,
    "la risposta deve esporre `linkedProviders`",
  );
  // Solo nomi di provider: l'unica trasformazione ammessa è leggere `.provider`
  // da ogni riga. Se un giorno si mappasse la riga intera, questo diventa rosso.
  assert.match(
    bloccoCollegati,
    /collegati\.map\(\(r\) => r\.provider\)/,
    "dalle righe si prende il solo nome del provider",
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// LA PASSWORD (voce 57, 13/8).
//
// Dal 13/8 `/me` dice anche SE esiste una password, perché la schermata Account
// deve poter spiegare perché un provider non si può scollegare. È un dato in
// più che esce da una rotta che la Dashboard legge in chiaro, quindi vale la
// stessa regola dei token: esce il SÌ/NO, mai l'impronta.
//
// ⚠️ La via corta e sbagliata è `password: users.password` dentro la `.select`:
// è più breve da scrivere di un'espressione SQL, quindi è quella in cui si
// scivola rifattorizzando — esattamente come `.select()` nudo per i token.
// ─────────────────────────────────────────────────────────────────────────────

const rottaMe = senzaCommenti(
  sorgente.slice(sorgente.indexOf('.get("/me"'), sorgente.indexOf("send-verification")),
);

test("l'impronta della password non viene MAI selezionata", () => {
  assert.doesNotMatch(
    rottaMe,
    /password:\s*users\.password/,
    "`password: users.password` porterebbe l'impronta dentro la risposta JSON",
  );
  assert.ok(
    !rottaMe.includes("users.password,"),
    "la colonna `password` non si nomina come campo della select",
  );
});

test("il sì/no sulla password lo calcola il DATABASE, non il server", () => {
  // Se il confronto lo facesse il server, l'impronta dovrebbe prima uscire dal
  // database e attraversare la memoria della funzione: è proprio ciò che si
  // evita chiedendo a Postgres un booleano già fatto.
  assert.match(
    rottaMe,
    /hasPassword:\s*sql<boolean>/,
    "`hasPassword` deve essere un'espressione SQL, non un confronto in JavaScript",
  );
  assert.match(
    rottaMe,
    /IS NOT NULL AND[\s\S]{0,40}<> ''/,
    "una password vuota non è una password",
  );
});

test("CONTROLLO POSITIVO: la fetta di codice esaminata è quella giusta", () => {
  // «Nessuna occorrenza» vale solo se stiamo guardando dove crediamo. Queste
  // due righe esistono di sicuro dentro la rotta /me: se non ci sono, la fetta
  // è sbagliata e i due controlli qui sopra non guardano niente.
  assert.ok(rottaMe.includes("linkedProviders"), "la fetta non contiene la rotta /me");
  assert.ok(rottaMe.includes("hasPassword"), "la fetta non contiene il campo nuovo");
});
