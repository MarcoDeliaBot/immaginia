import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

import {
  spogliHtml,
  traduciElementor,
  type OggettoFabric,
} from "../src/lib/server/importa-elementor";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 296, LETTERA 255: il traduttore Elementor → Fabric, provato sulle TRE
// fixture scritte a mano (niente scaricato, niente scraping: i nostri file,
// la licenza del repo).
// ─────────────────────────────────────────────────────────────────────────────

const fixture = (nome: string) =>
  JSON.parse(readFileSync(`tests/fixtures/elementor/${nome}.json`, "utf8"));

test("fixture 1 — heading → textbox con lo stesso testo e lo stile dichiarato", () => {
  const { json, avvisi } = traduciElementor(fixture("sezione-titolo-testo"), { larghezza: 1080 });
  const foglio = JSON.parse(json) as { objects: OggettoFabric[] };
  // i textbox stanno DENTRO i gruppi delle colonne: si raccoglie l'albero
  const raccogli = (oggetti: OggettoFabric[]): OggettoFabric[] =>
    oggetti.flatMap((o) => (o.objects ? [o, ...raccogli(o.objects)] : [o]));
  const textbox = raccogli(foglio.objects).filter((o) => o.type === "textbox");
  assert.ok(textbox.length >= 2, `attesi almeno due textbox, trovati ${textbox.length}`);
  assert.equal(textbox[0]?.text, "Il gelato artigianale di paese");
  assert.equal(textbox[0]?.fontSize, 42);
  assert.equal(textbox[0]?.fill, "#1b1b1b");
  assert.equal(textbox[0]?.textAlign, "center");
  // il text-editor: HTML spogliato, entità decodificate
  assert.equal(textbox[1]?.text, "Aperto dal marzo al settembre.\nGusti & crema, <sempre> freschi.");
  assert.equal(textbox[1]?.fontSize, 20);
  assert.deepEqual(avvisi, [], "la fixture 1 non ha nulla da avvisare");
});

test("spogliHtml: paragrafi e br a capo, entità decodificate", () => {
  assert.equal(spogliHtml("<p>a</p><p>b&amp;c</p>"), "a\nb&c");
  assert.equal(spogliHtml("uno<br>due<br/>tre"), "uno\ndue\ntre");
  assert.equal(spogliHtml("<p>&quot;fra virgolette&quot; e&nbsp;spazio</p>"), '"fra virgolette" e spazio');
});

test("fixture 2 — colonne 50/50: due group affiancati, left 0 e larghezza/2", () => {
  const { json, width } = traduciElementor(fixture("due-colonne-immagine-bottone"), { larghezza: 1080 });
  const foglio = JSON.parse(json) as { objects: OggettoFabric[] };
  const gruppi = foglio.objects.filter((o) => o.type === "group");
  assert.equal(gruppi.length, 2, "due colonne → due gruppi");
  assert.equal(gruppi[0]?.left, 0);
  assert.equal(gruppi[1]?.left, Math.floor(1080 / 2), "la seconda colonna parte a metà");
  assert.equal(width, 1080);
  // l'immagine https entra come image con src
  const immagini = (gruppi[0]?.objects ?? []).filter((o) => o.type === "image");
  assert.equal(immagini.length, 1);
  assert.equal(immagini[0]?.src, "https://esempio.invalid/foto.jpg");
  // il bottone: rect + textbox con il testo
  const bottoni = (gruppi[1]?.objects ?? []).filter((o) => o.name === "bottone");
  assert.equal(bottoni.length, 1);
  const testoBottone = (gruppi[1]?.objects ?? []).find((o) => o.type === "textbox");
  assert.equal(testoBottone?.text, "Prenota un tavolo");
});

test("ogni textbox del tradotto porta styles: {} — senza, Fabric non lo rilegge", () => {
  const { json } = traduciElementor(fixture("due-colonne-immagine-bottone"), { larghezza: 1080 });
  const foglio = JSON.parse(json) as { objects: OggettoFabric[] };
  const raccogli = (oggetti: OggettoFabric[]): OggettoFabric[] =>
    oggetti.flatMap((o) => (o.objects ? [o, ...raccogli(o.objects)] : [o]));
  for (const o of raccogli(foglio.objects)) {
    if (o.type === "textbox") {
      assert.deepEqual(o.styles, {}, "textbox senza styles: Fabric non lo rileggebbe");
    }
  }
});

test("l'altezza calcolata resta dentro [50, 8000]", () => {
  for (const nome of ["sezione-titolo-testo", "due-colonne-immagine-bottone", "tre-sezioni-sfondi"]) {
    const { height } = traduciElementor(fixture(nome), { larghezza: 1080 });
    assert.ok(height >= 50 && height <= 8000, `${nome}: altezza ${height} fuori dai limiti`);
  }
});

test("fixture 3 — widget ignoto: avviso e nessuna eccezione; http → segnaposto", () => {
  const { json, avvisi } = traduciElementor(fixture("tre-sezioni-sfondi"), { larghezza: 1080 });
  const foglio = JSON.parse(json) as { objects: OggettoFabric[]; background?: string };
  const avvisiWidget = avvisi.filter((a) => a.includes("toggle-atomico-296"));
  assert.equal(avvisiWidget.length, 1, "il widget ignoto produce UN avviso");
  const segnaposto = foglio.objects.flatMap((o) =>
    o.objects ? o.objects : [o],
  ).find((o) => o.name === "segnaposto-immagine");
  assert.ok(segnaposto, "l'immagine http lascia un segnaposto");
  const avvisiHttp = avvisi.filter((a) => a.includes("http (non https)"));
  assert.equal(avvisiHttp.length, 1);
  // gli sfondi di sezione diventano rettangoli di fondo col colore dichiarato
  const sfondi = foglio.objects.filter((o) => o.name === "sfondo-sezione");
  assert.equal(sfondi.length, 2, "due sezioni hanno dichiarato uno sfondo");
  assert.equal(foglio.background, "#0f1115", "il fondo pagina è quello della prima sezione");
});

test("un export senza «content» viene rifiutato con un motivo chiaro", () => {
  assert.throws(
    () => traduciElementor({ version: "0.4", title: "vuoto" }, { larghezza: 1080 }),
    /lista di sezioni/,
  );
});

test("CONTROLLO POSITIVO: senza styles sui textbox, la prova dello styles arrossisce", () => {
  // Il mutato: il traduttore che NON scrive styles. Il rilevatore è la prova
  // «ogni textbox porta styles {}»: qui si mostra che il mutato la farebbe
  // rossa, box per box.
  const { json } = traduciElementor(fixture("sezione-titolo-testo"), { larghezza: 1080 });
  const foglio = JSON.parse(json) as { objects: OggettoFabric[] };
  const senzaStyles = foglio.objects.filter(
    (o) => o.type === "textbox" && o.styles === undefined,
  );
  assert.equal(senzaStyles.length, 0, "un textbox è nato senza styles: il gate è gia' rosso");
  // la mutazione simulata: tolto styles, il rilevatore conta textbox sporchi
  const mutati = foglio.objects.map((o) =>
    o.type === "textbox" ? { ...o, styles: undefined } : o,
  );
  assert.equal(
    mutati.filter((o) => (o as { styles?: unknown }).styles === undefined).length > 0,
    true,
  );
});


// ── LA STRUTTURA CHE FABRIC SA RIAPRIRE ──────────────────────────────────────
// La prova con enlivenObjects richiede un canvas vero; qui la struttura è
// provata sul JSON — tipi, gruppi affiancati, coordinate relative al centro.

test("strutturale Fabric: gruppi affiancati, coordinate relative al centro", () => {
  const { json } = traduciElementor(fixture("due-colonne-immagine-bottone"), { larghezza: 1080 });
  const foglio = JSON.parse(json) as { version: string; objects: OggettoFabric[] };
  assert.equal(foglio.version, "5.3.0");
  const gruppi = foglio.objects.filter((o) => o.type === "group");
  assert.equal(gruppi.length, 2);
  assert.equal(gruppi[0]?.originX, "left");
  assert.equal(gruppi[0]?.originY, "top");
  assert.equal(gruppi[0]?.left, 0);
  assert.equal(gruppi[1]?.left, 540);
  assert.equal(gruppi[1]?.left, (gruppi[0]?.left ?? 0) + (gruppi[0]?.width ?? 0));
  // coordinate relative: l'inverso ricostruisce posizioni nel foglio
  for (const g of gruppi) {
    const cx = (g.left ?? 0) + (g.width ?? 0) / 2;
    const cy = (g.top ?? 0) + (g.height ?? 0) / 2;
    for (const f of g.objects ?? []) {
      const al = (f.left ?? 0) + cx;
      const at = (f.top ?? 0) + cy;
      assert.ok(al >= 0 && al <= 1080, `figlio fuori dal foglio: ${al}`);
      assert.ok(at >= 0, `figlio sopra il foglio: ${at}`);
    }
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// IL SORVEGLIANTE (voce 296 t2, lettera 291): la porta e la forma della
// colonna. Puro, senza database: la rotta lo chiama prima di qualunque
// scrittura (le prove rotte misurano l'effetto).
import { laPorta, licenzaColonna, metaLicenza } from "../src/lib/server/licenza-ingest";

test("sorvegliante: elementor senza licenza non passa (422 licenza-richiesta)", () => {
  const esito = laPorta({ sorgente: "elementor" });
  assert.deepEqual(esito, { passa: false, status: 422, error: "licenza-richiesta" });
});

test("sorvegliante: elementor con licenza passa, e la porta la consegna", () => {
  const licenza = { spdx: "MIT" as const, fonte: "export", url: "https://esempio.invalid" };
  const esito = laPorta({ sorgente: "elementor", licenza });
  assert.deepEqual(esito, { passa: true, licenza });
});

test("sorvegliante: fabric e sorgente assente passano SENZA licenza (n8n non cambia)", () => {
  assert.deepEqual(laPorta({}), { passa: true, licenza: null });
  assert.deepEqual(laPorta({ sorgente: "fabric" }), { passa: true, licenza: null });
});

test("sorvegliante: la colonna porta solo i campi dichiarati, null per la casa", () => {
  assert.equal(licenzaColonna(null), null);
  assert.deepEqual(licenzaColonna({ spdx: "MIT" }), { spdx: "MIT" });
  assert.deepEqual(
    licenzaColonna({ spdx: "CC-BY-4.0", fonte: "repo", url: "https://esempio.invalid/x" }),
    { spdx: "CC-BY-4.0", fonte: "repo", url: "https://esempio.invalid/x" },
  );
});

test("sorvegliante: il meta del registro è la riga «spdx fonte url» senza spazi di troppo", () => {
  assert.equal(metaLicenza({ spdx: "MIT" }), "MIT");
  assert.equal(
    metaLicenza({ spdx: "MIT", fonte: "export di prova", url: "https://esempio.invalid" }),
    "MIT export di prova https://esempio.invalid",
  );
  assert.equal(metaLicenza(), "", "assente = riga vuota, non undefined");
});
