import assert from "node:assert/strict";
import test from "node:test";

import { datiStrutturatiHome } from "../src/lib/dati-strutturati";

// ─────────────────────────────────────────────────────────────────────────────
// UN DATO STRUTTURATO E' UNA PROMESSA FATTA A UNA MACCHINA (7/8, voce 70)
//
// L'audit SEO verifica che i tre tipi COMPAIANO sulla home vera: e' il gate che
// conta, e gira nel gruppo `smoke`. Qui si guarda quello che l'audit non puo'
// vedere leggendo l'HTML — che le entita' siano **collegate fra loro** e che il
// prezzo sia **derivato** invece che scritto. Un grafo di tre isole e un prezzo
// a mano passerebbero l'audit e sarebbero comunque sbagliati.
// ─────────────────────────────────────────────────────────────────────────────

const tipi = (d: ReturnType<typeof datiStrutturatiHome>) =>
  (d["@graph"] as Array<{ "@type": string }>).map((n) => n["@type"]);

const nodo = (d: ReturnType<typeof datiStrutturatiHome>, tipo: string) =>
  (d["@graph"] as Array<Record<string, unknown>>).find((n) => n["@type"] === tipo)!;

test("la home dichiara chi siamo, com'e' fatto il sito e che cosa e' l'applicazione", () => {
  const d = datiStrutturatiHome("it_it", "it-IT");
  assert.deepEqual(tipi(d), ["Organization", "WebSite", "SoftwareApplication"]);
});

test("le tre entita' sono COLLEGATE, non tre isole", () => {
  const d = datiStrutturatiHome("it_it", "it-IT");
  const org = nodo(d, "Organization");
  const sito = nodo(d, "WebSite");
  const app = nodo(d, "SoftwareApplication");
  // Senza questi rimandi la macchina non sa che chi pubblica il sito e chi
  // sviluppa l'applicazione sono lo stesso soggetto: glielo lascia indovinare.
  assert.equal((sito.publisher as { "@id": string })["@id"], org["@id"]);
  assert.equal((app.publisher as { "@id": string })["@id"], org["@id"]);
});

test("la lingua arriva dalla pagina, e non e' sempre l'italiano", () => {
  // Nove home: uno schema che dichiara nove volte «it-IT» e' peggio di nessuno
  // schema, perche' dice a Google una cosa falsa invece di tacere.
  assert.equal(nodo(datiStrutturatiHome("ja_jp", "ja-JP"), "WebSite").inLanguage, "ja-JP");
  assert.equal(nodo(datiStrutturatiHome("ar_sa", "ar-SA"), "WebSite").inLanguage, "ar-SA");
  assert.match(String(nodo(datiStrutturatiHome("ar_sa", "ar-SA"), "WebSite").url), /\/ar_sa$/);
});

test("la ricerca dichiarata punta a una ricerca che ESISTE", () => {
  // `/gallery` legge `?q=` (gallery/page.tsx). Se un giorno sparisse, questa
  // riga va tolta nello stesso commit: un SearchAction verso il nulla viene
  // penalizzato e resta nell'indice per settimane.
  const azione = nodo(datiStrutturatiHome("it_it", "it-IT"), "WebSite")
    .potentialAction as { target: { urlTemplate: string } };
  assert.match(azione.target.urlTemplate, /\/gallery\?q=\{search_term_string\}$/);
});

test("il prezzo si DERIVA dallo stato delle vendite, non e' scritto a mano", () => {
  // ⚠️ Dal 10/8 lo stato delle vendite e' una variabile **solo-server**, quindi
  // non si puo' importare qui: arriva come argomento. Meglio cosi' — prima
  // questa prova aveva un `if` sulla costante, cioe' provava **un ramo solo**,
  // quello attivo quel giorno. Adesso li prova tutti e due, sempre.
  const prezzoCon = (aperte: boolean) =>
    (nodo(datiStrutturatiHome("it_it", "it-IT", aperte), "SoftwareApplication")
      .offers as { price?: string }).price;

  // A vendite chiuse il prodotto e' gratis, e va detto.
  assert.equal(prezzoCon(false), "0", "in beta e' gratis, e va detto");
  // Il giorno che si aprono, dichiarare «gratis» sarebbe una bugia viva su una
  // pagina indicizzata: il prezzo sparisce invece di mentire.
  assert.equal(prezzoCon(true), undefined, "a vendite aperte non si dichiara 0");
  // ⚠️ E il valore predefinito e' quello CHIUSO: se un chiamante si dimentica
  // di passarlo, si dichiara gratis — che e' vero finche' non si vende.
  assert.equal(
    (nodo(datiStrutturatiHome("it_it", "it-IT"), "SoftwareApplication").offers as { price?: string })
      .price,
    "0",
  );
});
