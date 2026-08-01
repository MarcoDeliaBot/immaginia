// Prove del PERCHE' un upload fallisce (1/8).
//
// Il difetto che chiudono: un assistente ha ricevuto `upload-fallito` e basta,
// e non aveva nessun modo di sapere se doveva riprovare, cambiare file o
// fermarsi e chiedere a una persona. La classificazione e' la parte che si
// sbaglia, quindi sta fuori dalla rete e si verifica contando.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  descriviErroreUpload,
  diagnosiConfigurazione,
  ErroreUpload,
  senzaSegreti,
} from "@/lib/server/carica-asset";

const codice = (p: string) =>
  readFileSync(p, "utf8")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((r) => !r.trim().startsWith("//") && !r.trim().startsWith("*"))
    .join("\n");

describe("la configurazione si controlla prima di chiamare fuori", () => {
  it("senza niente, nomina la variabile che manca", () => {
    const d = diagnosiConfigurazione({});
    assert.match(String(d), /manca UPLOADTHING_SECRET/);
  });

  it("⚠️ con la variabile della v7 dice che l'SDK in uso legge l'altra", () => {
    // Il difetto vero: questo caso PASSAVA il controllo e falliva piu' avanti,
    // mandando le indagini su UploadThing invece che sull'ambiente. L'SDK
    // installato (v6) non nomina `UPLOADTHING_TOKEN` nemmeno una volta.
    const d = diagnosiConfigurazione({ UPLOADTHING_TOKEN: "ut_qualcosa" });
    assert.match(String(d), /UPLOADTHING_TOKEN/);
    assert.match(String(d), /UPLOADTHING_SECRET/);
  });

  it("una chiave del formato sbagliato si vede subito, non dopo un giro di rete", () => {
    assert.match(String(diagnosiConfigurazione({ UPLOADTHING_SECRET: "abc" })), /sk_/);
  });

  it("con la chiave giusta non ha niente da dire", () => {
    assert.equal(diagnosiConfigurazione({ UPLOADTHING_SECRET: "sk_live_xyz" }), null);
  });
});

describe("⚠️ nessun segreto esce nel messaggio d'errore", () => {
  it("una chiave dentro il testo viene cancellata", () => {
    // Un messaggio d'errore e' il posto piu' facile da cui far uscire una
    // credenziale senza accorgersene: viaggia fino all'assistente e finisce
    // nei suoi log.
    const t = senzaSegreti("chiave sk_live_abcdef123456 rifiutata");
    assert.doesNotMatch(t, /sk_live_abcdef123456/);
    assert.match(t, /sk_\*\*\*/);
  });

  it("anche un token lungo in altro formato", () => {
    assert.doesNotMatch(senzaSegreti("token eyJhbGciOiJIUzI1NiIsInR5cCI6"), /eyJhbGciOiJIUzI1/);
  });

  it("il testo non cresce senza limite", () => {
    assert.ok(senzaSegreti("x".repeat(5_000)).length <= 300);
  });
});

describe("la causa si distingue, o non serve a niente", () => {
  const errore = (messaggio: string, json?: unknown) =>
    Object.assign(new Error(messaggio), json === undefined ? {} : { json });

  it("credenziale: la chiave c'e' ma il servizio la rifiuta", () => {
    const d = descriviErroreUpload(errore("failed with status 401", { error: "Invalid API key" }));
    assert.equal(d.causa, "credenziale");
    assert.match(d.dettaglio, /rigenerata/);
  });

  it("tipo: il file non e' accettato", () => {
    const d = descriviErroreUpload(errore("failed with status 400", { error: "Invalid file type" }));
    assert.equal(d.causa, "tipo");
  });

  it("limite: dimensione o quota", () => {
    assert.equal(
      descriviErroreUpload(errore("failed with status 400", { error: "File too large" })).causa,
      "limite",
    );
    assert.equal(descriviErroreUpload(errore("failed with status 413")).causa, "limite");
  });

  it("rete: non ci siamo arrivati", () => {
    assert.equal(descriviErroreUpload(errore("fetch failed ECONNRESET")).causa, "rete");
  });

  it("provider: rifiutato senza dire quale delle altre", () => {
    assert.equal(descriviErroreUpload(errore("failed with status 400")).causa, "provider");
  });

  it("⚠️ il corpo della risposta arriva nel dettaglio: e' l'unica cosa che spiega", () => {
    // Prima si vedeva solo «Request to .../uploadFiles failed with status 400»:
    // nomina l'URL e il numero, cioe' un «non ha funzionato» piu' lungo.
    const d = descriviErroreUpload(
      errore("Request to https://uploadthing.com/api/uploadFiles failed with status 400", {
        error: "App is over storage quota",
      }),
    );
    assert.match(d.dettaglio, /over storage quota/);
  });

  it("legge il corpo anche se l'SDK lo annida sotto `cause`", () => {
    const dentro = Object.assign(new Error("boom"), { json: { message: "Invalid file type" } });
    const fuori = Object.assign(new Error("failed with status 400"), { cause: dentro });
    assert.equal(descriviErroreUpload(fuori).causa, "tipo");
  });

  it("⚠️ legge il corpo anche dietro una chiave SYMBOL, che e' dove sta davvero", () => {
    // Misurato l'1/8 riproducendo l'errore vero: l'SDK gira dentro Effect, e il
    // corpo finisce in e[Symbol.for("effect/Runtime/FiberFailure/Cause")].error.json.
    // La prima versione seguiva solo `cause` per nome, non trovava niente, ed e'
    // uscita in produzione dicendo ancora «failed with status 400» — cioe' il
    // difetto che doveva chiudere. `Object.keys` non vede i Symbol.
    const interno = { message: "Request failed", json: { error: "Invalid API key" } };
    const causa = { error: interno };
    const fiber = Object.assign(new Error("Request to ... failed with status 401"), {
      [Symbol.for("effect/Runtime/FiberFailure/Cause")]: causa,
    });
    const d = descriviErroreUpload(fiber);
    assert.equal(d.causa, "credenziale");
    assert.match(d.dettaglio, /Invalid API key/);
  });

  it("un oggetto con riferimenti circolari non manda in stallo la diagnosi", () => {
    const a: Record<string, unknown> = { nome: "a" };
    a.se_stesso = a;
    const e = Object.assign(new Error("failed with status 400"), { cause: a });
    assert.equal(descriviErroreUpload(e).causa, "provider");
  });

  it("un ErroreUpload gia' classificato non viene riclassificato", () => {
    const d = descriviErroreUpload(new ErroreUpload("configurazione", "manca la chiave"));
    assert.equal(d.causa, "configurazione");
    assert.equal(d.dettaglio, "manca la chiave");
  });
});

describe("⚠️ atomicita': niente progetto se l'asset non sale", () => {
  const rotta = codice("src/app/api/[[...route]]/mcp.ts");

  it("il caricamento viene PRIMA della insert, e si verifica l'ordine", () => {
    // Un progetto che punta a un'immagine mai caricata lascia in dashboard una
    // grafica rotta che nessuno sa perche' e' rotta, e il difetto si scopre
    // aprendola, cioe' tardi. Qui conta l'ORDINE: e' l'unica parte che si puo'
    // rompere spostando righe, e non darebbe nessun errore.
    const completo = rotta.slice(rotta.indexOf('"/projects/completo"'));
    const upload = completo.indexOf("caricaAssetProgetto(");
    const insert = completo.indexOf(".insert(projects)");
    assert.ok(upload >= 0 && insert >= 0, "non trovo i due passaggi");
    assert.ok(upload < insert, "la insert viene prima del caricamento: progetto parziale possibile");
  });

  it("l'errore del caricamento esce, non viene ingoiato", () => {
    // Se il catch tornasse una lista vuota invece di rispondere, il progetto
    // verrebbe creato lo stesso: senza immagini e senza che nessuno lo sappia.
    const completo = rotta.slice(rotta.indexOf('"/projects/completo"'));
    const blocco = completo.slice(0, completo.indexOf(".insert(projects)"));
    assert.match(blocco, /catch[\s\S]{0,400}return c\.json\(\{ error: "upload-fallito"/);
  });

  it("la configurazione e la credenziale NON si travestono da guasto altrui", () => {
    // 502 vuol dire «il servizio a valle ha detto no». Se la chiave e' nostra e
    // sbagliata, un 502 manda a incolpare UploadThing di un errore nostro.
    assert.match(rotta, /nostro \? 500 : 502/);
  });
});
