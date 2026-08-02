// ⚠️ LE REGOLE DI SICUREZZA DEL FLUSSO OAUTH, ESEGUITE UNA PER UNA (2/8).
//
// Sono le prove che nella pratica non si scrivono, perché per vederle fallire
// servirebbero un database, un browser e un giro completo — e allora si prova
// il caso facile e si guarda il codice per gli altri cinque. Qui la decisione
// è una funzione pura (`lib/oauth/decisioni.ts`) che riceve la riga già letta,
// quindi ogni «no» si esegue davvero.
//
// ⚠️ E SI ASSERISCE IL MOTIVO, NON SOLO IL RIFIUTO. Un test che pretende
// «rifiutato» passa anche quando la funzione rifiuta per la ragione sbagliata:
// è il difetto del proxy immagini del 27/7, che leggeva un 403 per
// `bad-signature` credendo di leggere quello dell'anti-SSRF, e sarebbe rimasto
// verde cancellando la whitelist.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ambitiDelRinnovo,
  esitoAccesso,
  esitoCodice,
  esitoRinnovo,
} from "@/lib/oauth/decisioni";
import { calcolaSfida } from "@/lib/oauth/protocollo";

const ADESSO = new Date("2026-08-02T12:00:00Z");
const FRA_UN_MINUTO = new Date("2026-08-02T12:01:00Z");
const UN_MINUTO_FA = new Date("2026-08-02T11:59:00Z");

// Un verificatore vero: 43 caratteri dell'alfabeto ammesso da RFC 7636.
const VERIFICATORE = "a".repeat(43);
const SFIDA = calcolaSfida(VERIFICATORE);

const codice = (modifiche: Partial<Parameters<typeof esitoCodice>[0]> = {}) => ({
  clientId: "img_cli_uno",
  redirectUri: "https://chatgpt.com/connector/oauth/abc123",
  codeChallenge: SFIDA,
  codeChallengeMethod: "S256",
  expiresAt: FRA_UN_MINUTO,
  usedAt: null,
  ...modifiche,
});

const richiesta = (modifiche: Partial<Parameters<typeof esitoCodice>[1]> = {}) => ({
  clientId: "img_cli_uno",
  redirectUri: "https://chatgpt.com/connector/oauth/abc123",
  verificatore: VERIFICATORE,
  ...modifiche,
});

describe("3 · PKCE: corretto e sbagliato", () => {
  it("il verificatore giusto passa", () => {
    assert.deepEqual(esitoCodice(codice(), richiesta(), ADESSO), { ok: true });
  });

  it("⚠️ un verificatore diverso viene rifiutato per PKCE, non per altro", () => {
    const esito = esitoCodice(
      codice(),
      richiesta({ verificatore: "b".repeat(43) }),
      ADESSO,
    );
    assert.deepEqual(esito, { ok: false, motivo: "pkce-fallito" });
  });

  it("⚠️ `plain` è un rifiuto anche quando il verificatore combacerebbe", () => {
    // Con `plain` la sfida È il verificatore. Se accettassimo il metodo,
    // questa riga passerebbe — ed è esattamente il caso che OAuth 2.1 ha
    // tolto: chi intercetta la prima richiesta ha già tutto.
    const esito = esitoCodice(
      codice({ codeChallenge: VERIFICATORE, codeChallengeMethod: "plain" }),
      richiesta(),
      ADESSO,
    );
    assert.deepEqual(esito, { ok: false, motivo: "pkce-fallito" });
  });

  it("un verificatore troppo corto è malformato, e non passa", () => {
    const corto = "a".repeat(42);
    const esito = esitoCodice(
      codice({ codeChallenge: calcolaSfida(corto) }),
      richiesta({ verificatore: corto }),
      ADESSO,
    );
    assert.deepEqual(esito, { ok: false, motivo: "pkce-fallito" });
  });
});

describe("4 · la redirect URI dello scambio", () => {
  it("⚠️ deve essere IDENTICA a quella dell'autorizzazione", () => {
    const esito = esitoCodice(
      codice(),
      richiesta({ redirectUri: "https://chatgpt.com/connector/oauth/altro" }),
      ADESSO,
    );
    assert.deepEqual(esito, { ok: false, motivo: "redirect-diversa" });
  });

  it("⚠️ nemmeno una barra finale in più: nessuna normalizzazione", () => {
    const esito = esitoCodice(
      codice(),
      richiesta({ redirectUri: "https://chatgpt.com/connector/oauth/abc123/" }),
      ADESSO,
    );
    assert.deepEqual(esito, { ok: false, motivo: "redirect-diversa" });
  });

  it("un codice di un altro client non si spende", () => {
    const esito = esitoCodice(codice(), richiesta({ clientId: "img_cli_due" }), ADESSO);
    assert.deepEqual(esito, { ok: false, motivo: "altro-client" });
  });
});

describe("5 · il codice scaduto o riutilizzato", () => {
  it("scaduto: rifiutato, e il motivo è la scadenza", () => {
    const esito = esitoCodice(codice({ expiresAt: UN_MINUTO_FA }), richiesta(), ADESSO);
    assert.deepEqual(esito, { ok: false, motivo: "scaduto" });
  });

  it("⚠️ scade all'istante esatto, non un millisecondo dopo", () => {
    // Il confine si prova, perché è dove si sbaglia: `<` invece di `<=`
    // lascerebbe vivo un codice per il millisecondo della sua morte, e nessun
    // test scritto «a occhio» lo troverebbe mai.
    assert.deepEqual(esitoCodice(codice({ expiresAt: ADESSO }), richiesta(), ADESSO), {
      ok: false,
      motivo: "scaduto",
    });
  });

  it("⚠️ già speso: rifiutato PER RIUSO, che è il caso da riconoscere", () => {
    // Distinguere «già speso» da «non esiste» è tutta la contromisura: due
    // copie in giro significano che una l'ha rubata qualcuno, e la reazione
    // (spegnere i token nati da quel codice) dipende da questo motivo.
    const esito = esitoCodice(codice({ usedAt: UN_MINUTO_FA }), richiesta(), ADESSO);
    assert.deepEqual(esito, { ok: false, motivo: "gia-speso" });
  });

  it("il riuso vince sulla scadenza: prima si riconosce il furto", () => {
    const esito = esitoCodice(
      codice({ usedAt: UN_MINUTO_FA, expiresAt: UN_MINUTO_FA }),
      richiesta(),
      ADESSO,
    );
    assert.equal(esito.ok, false);
    assert.equal(esito.ok === false && esito.motivo, "gia-speso");
  });
});

describe("6 · l'access token valido e quello revocato", () => {
  const RISORSA = "https://www.immaginia.com/mcp";
  const token = (m: Partial<Parameters<typeof esitoAccesso>[0]> = {}) => ({
    kind: "access",
    resource: RISORSA,
    expiresAt: FRA_UN_MINUTO,
    revokedAt: null,
    ...m,
  });

  it("valido: passa", () => {
    assert.deepEqual(esitoAccesso(token(), RISORSA, ADESSO), { ok: true });
  });

  it("revocato: non passa", () => {
    assert.deepEqual(esitoAccesso(token({ revokedAt: UN_MINUTO_FA }), RISORSA, ADESSO), {
      ok: false,
      motivo: "revocato",
    });
  });

  it("scaduto: non passa", () => {
    assert.deepEqual(esitoAccesso(token({ expiresAt: UN_MINUTO_FA }), RISORSA, ADESSO), {
      ok: false,
      motivo: "scaduto",
    });
  });

  it("⚠️ un REFRESH token non vale come access token", () => {
    // Stessa tabella, stessa impronta, stesso formato, trenta giorni di vita.
    // Senza questo controllo tutto funzionerebbe — ed è per questo che è il
    // difetto che non si vede.
    assert.deepEqual(esitoAccesso(token({ kind: "refresh" }), RISORSA, ADESSO), {
      ok: false,
      motivo: "tipo-sbagliato",
    });
  });

  it("⚠️ un token nato per un ALTRO server non vale qui", () => {
    const esito = esitoAccesso(
      token({ resource: "https://altro.example.com/mcp" }),
      RISORSA,
      ADESSO,
    );
    assert.deepEqual(esito, { ok: false, motivo: "altro-destinatario" });
  });

  it("la barra finale non fa differenza sul destinatario", () => {
    assert.deepEqual(
      esitoAccesso(token({ resource: `${RISORSA}/` }), RISORSA, ADESSO),
      { ok: true },
    );
  });

  it("un token senza destinatario vale: è più vecchio del campo", () => {
    assert.deepEqual(esitoAccesso(token({ resource: null }), RISORSA, ADESSO), {
      ok: true,
    });
  });
});

describe("il rinnovo, e la rotazione", () => {
  const rinnovo = (m: Partial<Parameters<typeof esitoRinnovo>[0]> = {}) => ({
    kind: "refresh",
    clientId: "img_cli_uno",
    expiresAt: FRA_UN_MINUTO,
    revokedAt: null,
    replacedBy: null,
    ...m,
  });

  it("valido: passa", () => {
    assert.deepEqual(esitoRinnovo(rinnovo(), "img_cli_uno", ADESSO), { ok: true });
  });

  it("⚠️ già ruotato: è un furto, e ha un motivo tutto suo", () => {
    // `gia-ruotato` scatena la revoca di tutta la famiglia. Se collassasse in
    // «revocato», quella reazione non partirebbe — e il ladro terrebbe
    // l'accesso.
    assert.deepEqual(
      esitoRinnovo(rinnovo({ replacedBy: "impronta-del-nuovo" }), "img_cli_uno", ADESSO),
      { ok: false, motivo: "gia-ruotato" },
    );
  });

  it("un access token non si può usare per rinnovare", () => {
    assert.deepEqual(esitoRinnovo(rinnovo({ kind: "access" }), "img_cli_uno", ADESSO), {
      ok: false,
      motivo: "tipo-sbagliato",
    });
  });

  it("il refresh di un altro client non vale", () => {
    assert.deepEqual(esitoRinnovo(rinnovo(), "img_cli_due", ADESSO), {
      ok: false,
      motivo: "altro-client",
    });
  });

  it("scaduto: non passa", () => {
    assert.deepEqual(
      esitoRinnovo(rinnovo({ expiresAt: UN_MINUTO_FA }), "img_cli_uno", ADESSO),
      { ok: false, motivo: "scaduto" },
    );
  });
});

describe("gli ambiti al rinnovo si possono restringere, mai allargare", () => {
  const avuti = ["projects:read", "projects:write"];

  it("senza richiesta si tengono quelli di prima", () => {
    assert.deepEqual(ambitiDelRinnovo(avuti, null), { ok: true, ambiti: avuti });
  });

  it("restringere si può", () => {
    assert.deepEqual(ambitiDelRinnovo(avuti, ["projects:read"]), {
      ok: true,
      ambiti: ["projects:read"],
    });
  });

  it("⚠️ allargare NON si può, ed è un errore dichiarato", () => {
    // Un client che crede di aver ottenuto di più fallirebbe più tardi, in un
    // punto che non somiglia alla causa.
    assert.deepEqual(ambitiDelRinnovo(["projects:read"], ["projects:write"]), {
      ok: false,
    });
  });
});
