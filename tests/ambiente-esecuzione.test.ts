// Prove del riconoscimento dell'ambiente e dell'impronta del database (2/8).
//
// ⚠️ LA COSA CHE CONTA: che in produzione il cartello NON compaia, e che
// l'impronta NON contenga niente della stringa di connessione. Sono i due modi
// in cui questo lavoro potrebbe fare danno invece di evitarlo: un avviso «sei
// in prova» sul sito vero e' un danno di credibilita' peggiore del problema che
// risolve, e un indirizzo di database su una rotta pubblica e' una cortesia a
// chi cerca superfici.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import {
  ambienteEsecuzione,
  improntaDatabase,
  quadroEsecuzione,
} from "@/lib/ambiente-esecuzione";

const CONNESSIONE =
  "postgresql://utente:passwordSegretissima@ep-cool-block-123.eu-central-1.aws.neon.tech/immaginia?sslmode=require";

describe("dove sto girando", () => {
  it("Vercel production e' produzione", () => {
    assert.equal(ambienteEsecuzione({ VERCEL_ENV: "production" }), "produzione");
  });

  it("⚠️ ogni anteprima e' PROVA, senza bisogno di configurare niente", () => {
    // `VERCEL_ENV` la mette Vercel da sola. Se il riconoscimento dipendesse da
    // una variabile da impostare a mano, il primo gemello acceso di fretta
    // sarebbe indistinguibile dal sito vero — cioe' il caso che questo lavoro
    // esiste per impedire.
    assert.equal(ambienteEsecuzione({ VERCEL_ENV: "preview" }), "prova");
  });

  it("fuori da Vercel: build di produzione = produzione, il resto sviluppo", () => {
    assert.equal(ambienteEsecuzione({ NODE_ENV: "production" }), "produzione");
    assert.equal(ambienteEsecuzione({ NODE_ENV: "test" }), "sviluppo");
    assert.equal(ambienteEsecuzione({}), "sviluppo");
  });

  it("un valore inatteso non diventa «produzione» per sbaglio", () => {
    // Sbagliare da questa parte vuol dire mostrare il cartello dove non serve:
    // fastidioso. Sbagliare dall'altra vuol dire nasconderlo su un gemello:
    // pericoloso. Nel dubbio si sceglie il fastidio.
    assert.notEqual(ambienteEsecuzione({ VERCEL_ENV: "qualcosaltro" }), "produzione");
  });
});

describe("⚠️ l'impronta identifica senza descrivere", () => {
  it("non contiene NIENTE della stringa di connessione", () => {
    const impronta = String(improntaDatabase(CONNESSIONE));
    for (const pezzo of [
      "passwordSegretissima",
      "utente",
      "immaginia",
      "neon.tech",
      "ep-cool-block-123",
      "sslmode",
    ]) {
      assert.ok(!impronta.includes(pezzo), `l'impronta contiene «${pezzo}»`);
    }
  });

  it("e' corta e stabile: serve a confrontare, non a leggere", () => {
    assert.equal(improntaDatabase(CONNESSIONE)?.length, 8);
    assert.equal(improntaDatabase(CONNESSIONE), improntaDatabase(CONNESSIONE));
  });

  it("⚠️ due host diversi danno impronte diverse — e' tutto il punto", () => {
    // Se due database diversi dessero la stessa impronta, il confronto fra
    // gemello e produzione direbbe «uguale» quando non lo e': il contrario di
    // quello che serve.
    const altra = CONNESSIONE.replace("ep-cool-block-123", "ep-staging-999");
    assert.notEqual(improntaDatabase(CONNESSIONE), improntaDatabase(altra));
  });

  it("cambia solo l'HOST: utente e password non entrano nel calcolo", () => {
    // Altrimenti ruotare una password farebbe sembrare cambiato il database, e
    // il confronto perderebbe senso proprio quando serve.
    const stessaMacchina = CONNESSIONE.replace("passwordSegretissima", "altraPassword");
    assert.equal(improntaDatabase(CONNESSIONE), improntaDatabase(stessaMacchina));
  });

  it("senza connessione, o con una illeggibile, torna null e non inventa", () => {
    // Due `null` si riconoscono; due valori inventati si confrontano e mentono.
    assert.equal(improntaDatabase(undefined), null);
    assert.equal(improntaDatabase("   "), null);
    assert.equal(improntaDatabase("non-e-un-indirizzo"), null);
  });
});

describe("⚠️ il cartello non deve MAI comparire sul sito vero", () => {
  it("in produzione `eProduzione` e' vero", () => {
    assert.equal(quadroEsecuzione({ VERCEL_ENV: "production" }).eProduzione, true);
  });

  it("in anteprima e' falso, cioe' il cartello si vede", () => {
    assert.equal(quadroEsecuzione({ VERCEL_ENV: "preview" }).eProduzione, false);
  });

  it("il componente esce SUBITO in produzione, prima di rendere qualsiasi cosa", () => {
    // Verificato sul sorgente e non solo sul comportamento: e' una riga che
    // qualcuno potrebbe spostare piu' in basso senza accorgersene, e da li' in
    // poi il sito vero manderebbe il cartello al browser.
    const componente = readFileSync("src/components/cartello-prova.tsx", "utf8");
    assert.match(componente, /if \(eProduzione\) return null;/);
  });

  it("il cartello sta nel layout RADICE, o non si vede ovunque", () => {
    assert.match(readFileSync("src/app/layout.tsx", "utf8"), /<CartelloProva \/>/);
  });
});
