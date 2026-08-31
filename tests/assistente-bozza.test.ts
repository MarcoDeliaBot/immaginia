import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  LUNGHEZZA_MINIMA,
  decidiSeProporre,
  ripulisci,
} from "../src/lib/server/assistente-bozza";
import { leggiConfig } from "../src/lib/server/assistente-llm";
import { NESSUNA_BOZZA, REGOLE_ASSISTENTE } from "../src/lib/server/assistente-regole";

// ─────────────────────────────────────────────────────────────────────────────
// L'ASSISTENTE CHE PROPONE LE BOZZE (8/8)
//
// ⚠️ Le prove sono scritte sugli **otto ticket veri** letti in produzione l'8/8,
// non su casi inventati. Sei di quegli otto non contengono niente a cui
// rispondere, e le prove qui sotto pretendono che l'assistente taccia su tutti
// e sei: se un giorno diventassero verdi con una bozza, vorrebbe dire che
// qualcuno ha allentato la rete.
//
// Il caso che conta piu' di tutti e' l'ultimo gruppo: **la modalita' a
// pagamento non deve ripiegare da sola sui modelli gratuiti**. Non e' un
// dettaglio di configurazione — e' il motivo per cui la scelta esiste.
// ─────────────────────────────────────────────────────────────────────────────

/** Un ticket minimo, con i valori normali gia' messi. */
const t = (
  testoCliente: string,
  extra: Partial<Parameters<typeof decidiSeProporre>[0]> = {},
) => ({
  stato: "aperto",
  categoria: "bug",
  messaggi: [{ daAssistenza: false, testo: testoCliente, bozza: false }],
  ...extra,
});

// ── I SEI TICKET VERI SU CUI SI DEVE TACERE ──────────────────────────────────

test("«non funziona» non merita una bozza", () => {
  const v = decidiSeProporre(t("non funziona"));
  assert.equal(v.proponi, false);
  assert.match(v.motivo, /troppo pochi/);
});

test("«qwerty» nemmeno", () => {
  assert.equal(decidiSeProporre(t("qwerty")).proponi, false);
});

test("«Test 123456» nemmeno", () => {
  assert.equal(decidiSeProporre(t("Test 123456")).proponi, false);
});

test("un titolo senza testo nemmeno", () => {
  assert.equal(decidiSeProporre(t("la grafica delle icone")).proponi, false);
});

test("le credenziali si fermano PRIMA del modello", () => {
  // Il ticket vero era catalogato `account`, ma questa e' la rete per quelli
  // catalogati male: il testo basta da solo.
  const perCategoria = decidiSeProporre(t("ho perso la password", { categoria: "account" }));
  assert.equal(perCategoria.proponi, false);
  assert.match(perCategoria.motivo, /account/);

  const perTesto = decidiSeProporre(
    t("Buongiorno, non riesco piu' a entrare e credo di aver sbagliato la password diverse volte, mi aiutate?"),
  );
  assert.equal(perTesto.proponi, false, "il testo nomina una password e passa lo stesso");
  assert.match(perTesto.motivo, /credenzial/);
});

test("un ticket chiuso o risolto non si tocca", () => {
  for (const stato of ["chiuso", "risolto"]) {
    const v = decidiSeProporre(t("x".repeat(200), { stato }));
    assert.equal(v.proponi, false, `stato ${stato}`);
  }
});

// ── L'UNICO SU CUI SI PUO' RISPONDERE ────────────────────────────────────────

test("il report vero di Federico merita una bozza", () => {
  const federico =
    "Progetto in bozza (appena aperto e con dentro nulla). Lo vedo nella dashboard. " +
    "Scendo giu' e lo sposto nel cestino. Procedo ma nel cestino non c'e' nulla, che fine ha fatto?";
  assert.ok(federico.length > LUNGHEZZA_MINIMA);
  const v = decidiSeProporre(t(federico));
  assert.equal(v.proponi, true, v.motivo);
});

// ── LE DUE REGOLE DI CONVERSAZIONE ───────────────────────────────────────────

test("se l'ultima parola e' dell'assistenza, non si risponde da soli", () => {
  // Sarebbe una risposta a una domanda che nessuno ha fatto.
  const v = decidiSeProporre(
    t("x", {
      messaggi: [
        { daAssistenza: false, testo: "y".repeat(200), bozza: false },
        { daAssistenza: true, testo: "Le rispondiamo al piu' presto", bozza: false },
      ],
    }),
  );
  assert.equal(v.proponi, false);
  assert.match(v.motivo, /assistenza/);
});

test("una bozza gia' in attesa non ne genera una seconda", () => {
  const v = decidiSeProporre(
    t("x", {
      messaggi: [
        { daAssistenza: false, testo: "y".repeat(200), bozza: false },
        { daAssistenza: true, testo: "bozza precedente", bozza: true },
      ],
    }),
  );
  assert.equal(v.proponi, false);
  assert.match(v.motivo, /gia' una bozza/);
});

// ── COSA ESCE DI CASA ────────────────────────────────────────────────────────

test("l'email del cliente non parte verso il modello", () => {
  const pulito = ripulisci("scrivetemi a federico@primosugoogle.com grazie");
  assert.doesNotMatch(pulito, /federico@primosugoogle\.com/);
  assert.match(pulito, /\[email\]/);
});

test("un codice lungo non parte verso il modello", () => {
  const pulito = ripulisci(`la mia chiave e ${"a1b2c3d4".repeat(6)} ecco`);
  assert.match(pulito, /\[codice\]/);
});

// ── L'INTERRUTTORE A TRE POSIZIONI ───────────────────────────────────────────

test("senza configurazione si parte a pagamento", () => {
  const c = leggiConfig({ OPENROUTER_API_KEY: "k" });
  assert.equal(c.modalita, "pagamento");
  assert.equal(c.modelli[0], "anthropic/claude-3.5-haiku");
});

test("⚠️ a pagamento NON si ripiega di nascosto sui gratuiti", () => {
  // La prova che vale piu' di tutte in questo file. Se un giorno diventasse
  // rossa, vorrebbe dire che i ticket possono finire a un fornitore che li
  // conserva senza che nessuno lo abbia deciso.
  const c = leggiConfig({ OPENROUTER_API_KEY: "k" });
  assert.equal(c.modelli.length, 1, `sono ${c.modelli.length}: c'e' un ripiego non chiesto`);
  assert.ok(!c.modelli.some((m) => m.endsWith(":free")));
});

test("il ripiego esiste, ma si accende a mano", () => {
  const c = leggiConfig({ OPENROUTER_API_KEY: "k", ASSISTENTE_RIPIEGO_GRATUITO: "1" });
  assert.ok(c.modelli.length > 1);
  assert.ok(c.modelli.some((m) => m.endsWith(":free")));
  assert.equal(c.modelli[0], "anthropic/claude-3.5-haiku", "il pagato resta il primo");
});

test("modalita' gratuita: solo modelli :free", () => {
  const c = leggiConfig({ OPENROUTER_API_KEY: "k", ASSISTENTE_MODALITA: "gratuito" });
  assert.equal(c.modalita, "gratuito");
  assert.ok(c.modelli.length > 1);
  assert.ok(c.modelli.every((m) => m.endsWith(":free")), c.modelli.join(", "));
});

test("modalita' locale: Ollama, nessuna chiave, niente esce", () => {
  const c = leggiConfig({ ASSISTENTE_MODALITA: "locale" });
  assert.equal(c.indirizzo, "http://127.0.0.1:11434/v1/chat/completions");
  assert.equal(c.chiave, null, "in locale non si inventa una chiave finta");
  assert.ok(!c.modelli.some((m) => m.includes("/")), "nessun modello remoto in locale");
});

test("l'indirizzo di Ollama si puo' cambiare, anche con la barra in fondo", () => {
  const c = leggiConfig({ ASSISTENTE_MODALITA: "locale", OLLAMA_URL: "http://casa:11434/v1/" });
  assert.equal(c.indirizzo, "http://casa:11434/v1/chat/completions");
});

test("una modalita' scritta male ricade sulla piu' prudente", () => {
  // ⚠️ Un refuso in una variabile d'ambiente non deve spedire i ticket ai
  // modelli gratuiti: ricade su `pagamento`, che e' la scelta cauta.
  const c = leggiConfig({ OPENROUTER_API_KEY: "k", ASSISTENTE_MODALITA: "Gratuitoo" });
  assert.equal(c.modalita, "pagamento");
});

// ── LE REGOLE DETTE AL MODELLO ───────────────────────────────────────────────

test("le regole insegnano a tacere, e dicono come", () => {
  assert.ok(REGOLE_ASSISTENTE.includes(NESSUNA_BOZZA));
  for (const dovere of ["Lei", "password", "provocazioni", "Nel dubbio"]) {
    assert.ok(REGOLE_ASSISTENTE.includes(dovere), `le regole non dicono niente su «${dovere}»`);
  }
});

test("le regole non promettono tempi ne' nominano l'AI", () => {
  assert.match(REGOLE_ASSISTENTE, /Non promettere di ricontattare/);
  assert.match(REGOLE_ASSISTENTE, /Non nominare mai intelligenza artificiale/);
});

test("⚠️ c'e' spazio per il ragionamento, o la risposta esce vuota", () => {
  // Misurato l'8/8 contro Ollama, non stimato: i modelli che ragionano scrivono
  // il pensiero in un campo a parte ma lo pagano con lo STESSO budget. Su
  // gemma4 il ragionamento era 2.434 caratteri, e con `max_tokens: 600` il
  // conto finiva prima della risposta — HTTP 200, `finish_reason: "length"`,
  // contenuto VUOTO. Tredici secondi e nessuna bozza, senza niente da leggere.
  // Con spazio a sufficienza la stessa domanda produce una risposta corretta in
  // 733 token.
  const llm = readFileSync(
    new URL("../src/lib/server/assistente-llm.ts", import.meta.url),
    "utf8",
  );
  // ⚠️ DEBITO 31/8 — prova aggiornata al contratto della voce 265 (5f80c947):
  // `max_tokens` non è più un numero fisso, è `opzioni?.maxTokens ?? DEFAULT`
  // (chi scrive un articolo chiede più spazio di una bozza di ticket). Il
  // CONTRATTO della prova resta intatto e resta controllato: il DEFAULT deve
  // essere ≥ 1500, perché è quello che pagano i chiamanti che non passano
  // nulla — gli assistenti che ragionano bruciano il budget col pensiero.
  // La forma vecchia (`max_tokens: 2000` letterale) resta accettata perché la
  // prova deve rompersi se qualcuno RIMPICCIOLISCE il budget, non se la
  // riscrive con lo stesso senso.
  const m =
    llm.match(/max_tokens:\s*(?:opzioni\?\.)?maxTokens\s*\?\?\s*(\d+)/) ??
    llm.match(/max_tokens:\s*(\d+)/);
  assert.ok(m, "manca `max_tokens` (né fisso né con default)");
  assert.ok(
    Number(m[1]) >= 1500,
    `max_tokens di default e' ${m[1]}: sotto i 1500 un modello che ragiona non arriva alla risposta`,
  );
  // E la risposta vuota con stato 200 deve lasciare una traccia, altrimenti e'
  // indistinguibile da un'astensione voluta.
  assert.match(llm, /risposta vuota/);
  assert.match(llm, /finish_reason/);
});

test("⚠️ `after` si importa STATICAMENTE, o su Vercel la bozza non nasce", () => {
  // Il difetto che questa prova tiene fermo l'ho scritto io l'8/8 e trovato
  // rileggendo: `await import("next/server")` fa slittare la chiamata di un
  // giro della coda, e su Vercel la funzione puo' essere gia' congelata —
  // `after()` lancia, si cade nel ramo di riserva col `void`, e quella promessa
  // puo' non finire mai. E' identico al guasto del 6/8 che fece sparire le mail
  // di avviso dei ticket.
  // ⚠️ In locale non si vede: il modulo e' in cache e l'import risolve subito.
  // Quindi non c'e' nessuna prova a runtime che possa prenderlo — solo questa,
  // che guarda la forma dell'import.
  const sorgente = readFileSync(
    new URL("../src/lib/server/assistente-bozza.ts", import.meta.url),
    "utf8",
  );
  const nudo = sorgente.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.match(nudo, /^import \{ after \} from "next\/server";$/m);
  assert.doesNotMatch(
    nudo,
    /await import\(\s*["']next\/server["']/,
    "`after` torna a essere importato in modo asincrono",
  );
});
