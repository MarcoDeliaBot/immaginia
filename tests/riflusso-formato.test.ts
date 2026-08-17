import assert from "node:assert/strict";
import test from "node:test";

import {
  MIN_FONT,
  dentroIlFormato,
  nessunaSovrapposizione,
  rifluisci,
} from "../src/features/editor/utils/riflusso-formato";

const quadrato = { larghezza: 1080, altezza: 1080 };
const storia = { larghezza: 1080, altezza: 1920 };
const banner = { larghezza: 1920, altezza: 640 };

const telaBase = [
  { id: "titolo", tipo: "titolo", x: 60, y: 60, larghezza: 960, altezza: 90, testo: "Festa a sorpresa", dimensioneFont: 64 },
  { id: "sotto", tipo: "sottotitolo", x: 60, y: 170, larghezza: 960, altezza: 40, testo: "sabato, dalle 18", dimensioneFont: 28 },
  { id: "img1", tipo: "immagine", x: 60, y: 240, larghezza: 460, altezza: 340 },
  { id: "img2", tipo: "immagine", x: 560, y: 240, larghezza: 460, altezza: 340 },
  { id: "corpo", tipo: "corpo", x: 60, y: 620, larghezza: 960, altezza: 200, testo: "Porta qualcosa da mangiare e il tuo sorriso: ci sarà musica, giochi e una torta a tre piani preparata dalla zia.", dimensioneFont: 18 },
] as const;

test("152: il riflusso è deterministico — stessa tela, stesso risultato", () => {
  const a = rifluisci(telaBase, quadrato, storia);
  const b = rifluisci(telaBase, quadrato, storia);
  assert.deepEqual(a.oggetti, b.oggetti);
  assert.deepEqual(a.avvisi, b.avvisi);
});

test("152: testo e immagini non si sovrappongono mai, e restano nel formato", () => {
  for (const destinazione of [storia, banner, quadrato, { larghezza: 400, altezza: 700 }]) {
    const esito = rifluisci(telaBase, quadrato, destinazione);
    assert.ok(
      nessunaSovrapposizione(esito.oggetti),
      `niente sovrapposizioni su ${destinazione.larghezza}×${destinazione.altezza}`,
    );
    assert.ok(
      dentroIlFormato(esito.oggetti, destinazione),
      `tutto dentro ${destinazione.larghezza}×${destinazione.altezza}`,
    );
  }
});

test("152: il testo lungo resta leggibile: mai sotto il minimo, mai nascosto", () => {
  const stress = [
    { id: "titolo", tipo: "titolo", x: 60, y: 60, larghezza: 960, altezza: 90, testo: "Convegno", dimensioneFont: 64 },
    { id: "corpo", tipo: "corpo", x: 60, y: 620, larghezza: 960, altezza: 200, testo: "Parola ".repeat(200).trim(), dimensioneFont: 18 },
  ] as const;
  const esito = rifluisci(stress, quadrato, { larghezza: 500, altezza: 500 });
  const corpo = esito.oggetti.find((o) => o.id === "corpo")!;
  assert.ok(corpo.dimensioneFont! >= MIN_FONT, `il corpo non scende sotto ${MIN_FONT}px`);
  // niente sovrapposizioni nemmeno nel caso impossibile: i blocchi si rispettano
  assert.ok(nessunaSovrapposizione(esito.oggetti));
  // e quando nemmeno il minimo basta, LO DICE: non finge di essere bastato
  assert.ok(
    esito.avvisi.some((a) => a.includes("non entra")),
    "il formato insufficiente si dichiara negli avvisi",
  );
});

test("152: molte immagini diventano una griglia senza sovrapposizioni", () => {
  const dodici = [
    ...telaBase,
    ...Array.from({ length: 10 }, (_, i) => ({
      id: "extra-" + i,
      tipo: "immagine" as const,
      x: 60 + (i % 5) * 190,
      y: 840 + Math.floor(i / 5) * 190,
      larghezza: 180,
      altezza: 180,
    })),
  ];
  const esito = rifluisci(dodici, quadrato, storia);
  const immagini = esito.oggetti.filter((o) => o.tipo === "immagine");
  assert.equal(immagini.length, 12, "nessuna immagine persa");
  assert.ok(nessunaSovrapposizione(esito.oggetti));
  assert.ok(dentroIlFormato(esito.oggetti, storia));
  // la griglia è regolare: le prime celle stanno sulla stessa riga
  const ordinate = [...immagini].sort((a, b) => a.y - b.y || a.x - b.x);
  assert.ok(ordinate[0]!.y === ordinate[1]!.y, "almeno due immagini per riga");
});

test("152: l'undo è UNO solo e riporta la tela com'era", () => {
  const esito = rifluisci(telaBase, quadrato, banner);
  const tornato = esito.annulla();
  assert.deepEqual(
    tornato.map((o) => o.id),
    telaBase.map((o) => o.id),
  );
  for (const originale of telaBase) {
    const o = tornato.find((t) => t.id === originale.id)!;
    assert.equal(o.x, originale.x);
    assert.equal(o.y, originale.y);
    assert.equal(o.larghezza, originale.larghezza);
    assert.equal(o.altezza, originale.altezza);
  }
});

test("152: niente rasterizzazione — il testo resta testo, con la sua misura", () => {
  const esito = rifluisci(telaBase, quadrato, storia);
  const titolo = esito.oggetti.find((o) => o.id === "titolo")!;
  assert.equal(titolo.tipo, "titolo");
  assert.ok(titolo.testo !== undefined, "il titolo ha ancora il suo testo");
  assert.ok(titolo.dimensioneFont! > 0, "il titolo ha una misura di font");
  // il font è proporzionato al formato di arrivo, non stirato da quello vecchio
  const inBanner = rifluisci(telaBase, quadrato, banner).oggetti.find((o) => o.id === "titolo")!;
  assert.ok(inBanner.dimensioneFont! >= 20);
});

test("152: le forme scalano col formato e possono stare dietro al testo", () => {
  const conBanda = [
    ...telaBase,
    { id: "banda", tipo: "forma", x: 0, y: 980, larghezza: 1080, altezza: 100 },
  ] as const;
  const esito = rifluisci(conBanda, quadrato, storia);
  const banda = esito.oggetti.find((o) => o.id === "banda")!;
  // il formato è passato da 1080 a 1920 d'altezza: la banda segue in proporzione
  assert.equal(banda.altezza, 178);
  assert.ok(banda.y > 1700);
  // e la sovrapposizione forma/testo non è un difetto: la forma sta DIETRO
  assert.ok(dentroIlFormato(esito.oggetti, storia));
});
