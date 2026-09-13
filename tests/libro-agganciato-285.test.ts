import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, describe, test } from "node:test";

import {
  riceviOperazioni,
  leggiLibro,
  libriInMemoria,
} from "../src/app/api/[[...route]]/libro-collaborativo";

// ─────────────────────────────────────────────────────────────────────────────
// 367/285 — IL LIBRO COLLABORATIVO AGGANCIATO (voce 151/316).
//
// Il pannello orfano sale nella zona condivisione della navbar con le props
// del suo contratto ({libroId, pagina, autore, ruolo}). Le prove qui:
// (a) l'aggancio sul sorgente — il pannello riceve projectId, pagina attiva,
//     identità di sessione e ruolo; la nota EFFIMERA è nella superficie;
//     Annulla è UN passo per operazione confermata e il passo del sondaggio
//     si accorcia solo col gancio E2E già consentito;
// (b) il comportamento sulla MANO VERA della rotta (riceviOperazioni /
//     leggiLibro, senza rete): due sessioni convergono, l'Annulla riscrive
//     il valore di prima, e a un lettore la rotta non scrive niente.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const NAVBAR = LEGGI("src/features/editor/components/navbar.tsx");
const PANNELLO = LEGGI("src/features/editor/components/pannello-libro-collaborativo.tsx");

describe("367/285: l'aggancio nella navbar (sorgente)", () => {
  test("il pannello è importato differito, come gli altri pannelli dell'editor", () => {
    assert.match(
      NAVBAR,
      /const PannelloLibroCollaborativo = dynamic\(/,
      "l'import deve essere dynamic({ ssr: false })",
    );
    assert.ok(NAVBAR.includes('import("./pannello-libro-collaborativo")'));
  });

  test("la voce vive nella zona condivisione, accanto al QR", () => {
    const qr = NAVBAR.indexOf('data-testid="share-qr"');
    const libro = NAVBAR.indexOf('data-testid="navbar-libro-collaborativo"');
    const collab = NAVBAR.indexOf('data-testid="navbar-collaboration"');
    assert.ok(qr > 0 && libro > qr, "la voce del libro viene dopo il QR");
    assert.ok(collab > libro, "e prima di «Gestisci collaborazione»");
  });

  test("il contratto: libroId = projectId, pagina attiva, autore e ruolo dalla sessione", () => {
    assert.ok(NAVBAR.includes("libroId={id}"), "il progetto È il libro");
    assert.ok(NAVBAR.includes("editor.getActivePageId()"), "pagina = pagina attiva");
    assert.ok(NAVBAR.includes('import { useSession } from "next-auth/react"'));
    // l'idioma UserButton: id, poi nome, poi email
    assert.match(NAVBAR, /user\?\.id\s*\|\|\s*session\.data\?\.user\?\.name/);
    // «autore» per chi ha sessione, lettore per chi non ce l'ha
    assert.match(NAVBAR, /\? \("autore" as const\) : \("lettore" as const\)/);
  });

  test("il gancio di identità delle prove è chiuso fuori dalla produzione", () => {
    assert.ok(NAVBAR.includes("__LIBRO_AUTORE__"), "le due sessioni di prova si firmano col gancio");
    // stesso cancello dei ganci E2E del repo: senza sviluppo/E2E il gancio è
    // ignorato e l'identità è SOLO quella della sessione vera
    assert.match(
      NAVBAR,
      /process\.env\.NODE_ENV === "development" \|\| process\.env\.NEXT_PUBLIC_E2E === "true"\)\s*\?\s*\(window as unknown as \{ __LIBRO_AUTORE__/,
      "il gancio vale solo in sviluppo/E2E",
    );
  });
});

describe("367/285: la tappa A dichiarata nel pannello (sorgente)", () => {
  test("la nota effimera è SEMPRE visibile, con il suo testid", () => {
    assert.ok(PANNELLO.includes('data-testid="libro-effimera"'));
    // non sta dietro a un condizionale: la riga prima è <p ... data-testid
    assert.match(PANNELLO, /<p className="text-xs italic text-muted-foreground" data-testid="libro-effimera">/);
  });

  test("Annulla è UN passo per operazione confermata, e non si ri-arma da solo", () => {
    assert.ok(PANNELLO.includes('data-testid="libro-annulla"'), "il bottone c'è");
    assert.ok(PANNELLO.includes("primaRef.current = null"), "usato una volta, sparisce");
    // il rimpiazzo passa da spedisci, che NON arma Annulla: solo scrivi arma
    const annulla = PANNELLO.slice(PANNELLO.indexOf("const annulla"));
    assert.ok(!annulla.includes("setAnnullabile(true)"), "l'Annulla non ri-arma se stesso");
    assert.match(PANNELLO, /const confermata = await spedisci/);
    assert.match(PANNELLO, /if \(confermata\) \{\s*primaRef\.current = /, "si arma solo su conferma");
  });

  test("il sondaggio resta a 2500 ms e si accorcia solo col gancio E2E", () => {
    assert.ok(PANNELLO.includes("INTERVALLO_SONDAGGIO_MS = 2500"));
    assert.ok(PANNELLO.includes("__SONDAGGIO_MS__"), "stesso gancio del motore di presenza");
    assert.ok(
      PANNELLO.includes('process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_E2E === "true"'),
      "stesso cancello di editor.tsx",
    );
  });
});

describe("367/285: due sessioni sulla mano vera della rotta", () => {
  beforeEach(() => {
    libriInMemoria.clear();
  });

  const op = (
    autore: string,
    clock: number,
    campo: "titolo" | "testo",
    valore: string,
  ) => ({
    id: `${autore}-${clock}-${campo}`,
    autore,
    clock,
    pagina: "pagina-1",
    campo,
    valore,
  });
  const ruoliAutore = { anna: "autore", bruno: "autore" } as const;

  test("anna scrive il titolo e bruno il testo: entrambi leggono lo stesso stato", () => {
    riceviOperazioni("progetto-1", [op("anna", 1, "titolo", "Capitolo primo")], ruoliAutore);
    const dopoBruno = riceviOperazioni("progetto-1", [op("bruno", 1, "testo", "C'era una volta")], ruoliAutore);
    const riletto = leggiLibro("progetto-1");
    assert.deepEqual(riletto, dopoBruno, "GET e POST rispondono lo stesso libro fuso");
    assert.equal(dopoBruno.pagine["pagina-1"]?.titolo?.valore, "Capitolo primo");
    assert.equal(dopoBruno.pagine["pagina-1"]?.testo?.valore, "C'era una volta");
    assert.equal(dopoBruno.operazioni.length, 2);
  });

  test("l'Annulla di anna riscrive il valore di prima: una operazione in più, il valore torna", () => {
    riceviOperazioni("progetto-2", [op("anna", 1, "titolo", "Prima")], ruoliAutore);
    riceviOperazioni("progetto-2", [op("anna", 2, "titolo", "Dopo")], ruoliAutore);
    const stato = riceviOperazioni("progetto-2", [op("anna", 3, "titolo", "Prima")], ruoliAutore);
    assert.equal(stato.pagine["pagina-1"]?.titolo?.valore, "Prima", "il valore è tornato");
    assert.equal(stato.operazioni.length, 3, "l'Annulla è lui stesso una operazione nella storia");
  });

  test("a un lettore la rotta non scrive niente", () => {
    const stato = riceviOperazioni(
      "progetto-3",
      [op("carla", 1, "testo", "non passo")],
      { carla: "lettore" },
    );
    assert.equal(stato.operazioni.length, 0);
    assert.equal(stato.pagine["pagina-1"]?.testo?.valore, undefined);
  });
});
