import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  CHIAVE_COOKIE_CAMPAGNA,
  GIORNI_COOKIE_CAMPAGNA,
  MASSIMO_VALORE,
  catturaCampagna,
  intestazioneCookieCampagna,
  leggiCampagna,
  serializzaCampagna,
} from "../src/lib/server/campagna-cattura";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 89 (lettera 443) — LA CATTURA DELLA PROVENIENZA, ARRESTO ALLA COLONNA.
//
// I cinque gesti della lettera: URL con utm → valori da cookie; URL senza utm
// → nessun cookie; controllo positivo col parametro da 10.000 caratteri; la
// rilettura del cookie; e la chiave/durata dichiarate.
// ⚠️ La REGISTRAZIONE accanto all'utente non è qui: serve una colonna nuova
// (arresto della lettera) — la proposta di schema sta nel documento.
// ─────────────────────────────────────────────────────────────────────────────

const parametriDi = (url: string): URLSearchParams => new URL(url).searchParams;

describe("89: la cattura dei parametri di campagna", () => {
  it("URL con utm → i quattro valori puliti, versione in testa", () => {
    const parametri = parametriDi(
      "https://immaginia.com/it?utm_source=google&utm_medium=cpc&utm_campaign=primavera",
    );
    assert.deepEqual(catturaCampagna(parametri), {
      v: 1,
      s: "google",
      m: "cpc",
      c: "primavera",
      r: null,
    });
  });

  it("ref da solo basta: il link senza utm viene comunque attribuito", () => {
    const parametri = parametriDi("https://immaginia.com/it?ref=newsletter-sette");
    assert.deepEqual(catturaCampagna(parametri), {
      v: 1,
      s: null,
      m: null,
      c: null,
      r: "newsletter-sette",
    });
  });

  it("URL senza utm e senza ref → null: nessun cookie senza campagna", () => {
    assert.equal(catturaCampagna(parametriDi("https://immaginia.com/it")), null);
    assert.equal(catturaCampagna(new URLSearchParams("pagina=3")), null);
  });

  it(`controllo positivo: un parametro da 10.000 caratteri viene tagliato a ${MASSIMO_VALORE}`, () => {
    const lumaca = "x".repeat(10_000);
    const parametri = parametriDi(
      `https://immaginia.com/it?utm_source=${lumaca}&utm_medium=cpc`,
    );
    const cattura = catturaCampagna(parametri)!;
    assert.equal(cattura.s!.length, MASSIMO_VALORE);
    assert.equal(cattura.m, "cpc");
  });

  it("i caratteri di controllo non passano la pulizia", () => {
    assert.equal(catturaCampagna(new URLSearchParams("utm_source=a\u0000b"))!.s, "ab");
  });

  it("il cookie: chiave, durata a 30 giorni e contenuto esatto", () => {
    const intestazione = intestazioneCookieCampagna({
      v: 1, s: "google", m: "cpc", c: "primavera", r: null,
    });
    assert.ok(intestazione.startsWith(`${CHIAVE_COOKIE_CAMPAGNA}=`));
    assert.ok(intestazione.includes("Max-Age=" + GIORNI_COOKIE_CAMPAGNA * 24 * 60 * 60));
    assert.ok(intestazione.includes("SameSite=Lax"));
    assert.ok(intestazione.includes("Path=/"));
    // la rilettura del valore torna i valori della campagna
    const valore = intestazione.split(";")[0].split("=").slice(1).join("=");
    assert.deepEqual(leggiCampagna(decodeURIComponent(valore)), {
      v: 1, s: "google", m: "cpc", c: "primavera", r: null,
    });
  });

  it("la rilettura rifiuta il formato sbagliato senza lanciare", () => {
    assert.equal(leggiCampagna(undefined), null);
    assert.equal(leggiCampagna("non è json"), null);
    assert.equal(leggiCampagna('{"versione":9}'), null);
    assert.equal(leggiCampagna('{"v":1}'), null, "cookie con solo versione: nessuna campagna");
  });

  it("serializzazione stabile: le stesse campagne, lo stesso cookie", () => {
    const a = serializzaCampagna({ v: 1, s: "google", m: null, c: null, r: null });
    const b = serializzaCampagna({ v: 1, s: "google", m: null, c: null, r: null });
    assert.equal(a, b);
    assert.deepEqual(leggiCampagna(a), { v: 1, s: "google", m: null, c: null, r: null });
  });
});
