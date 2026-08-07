import assert from "node:assert/strict";
import test from "node:test";

import { PIANI_A_PAGAMENTO_ATTIVI } from "../src/features/prezzi/prezzi";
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

test("il prezzo si DERIVA dai piani, non e' scritto a mano", () => {
  const offerta = nodo(datiStrutturatiHome("it_it", "it-IT"), "SoftwareApplication")
    .offers as { price?: string };
  if (PIANI_A_PAGAMENTO_ATTIVI) {
    // Il giorno che si accendono, dichiarare «gratis» sarebbe una bugia viva
    // su una pagina indicizzata: qui il prezzo sparisce invece di mentire.
    assert.equal(offerta.price, undefined, "coi piani attivi non si dichiara 0");
  } else {
    assert.equal(offerta.price, "0", "in beta e' gratis, e va detto");
  }
});
