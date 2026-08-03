import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { JSDOM } from "jsdom";
import JsBarcode from "jsbarcode";

import { areaArtistica, estraiGeometria } from "@/features/barcode/geometria";
import {
  conIntensita,
  diagnosiSagoma,
  impedisceInserimento,
  mascheraDaBase64,
  mascheraInBase64,
  segmentiDiColonna,
  type MascheraCopertura,
  type SorgenteSagoma,
} from "@/features/barcode/maschera";
import { disegnaBarcode } from "@/features/barcode/disegna";
import { sanificaSvg } from "@/features/barcode/svg-sanifica";
import { sagomaPerId } from "@/features/barcode/sagome";
import {
  ALTEZZA_ARTE_MAX,
  DISTANZA_ARTE_MAX,
  configPredefinita,
  type FormatoBarcode,
} from "@/features/barcode/tipi";

// ─────────────────────────────────────────────────────────────────────────────
// ⚠️ QUI GIRA JsBarcode VERO, dentro jsdom.
//
// Un finto generatore avrebbe reso le prove più semplici e molto meno utili:
// ciò che va verificato è che il NOSTRO codice non tocchi la geometria che
// produce la libreria, e con una geometria inventata da noi la verifica
// direbbe soltanto che sappiamo copiare i nostri numeri.
// ─────────────────────────────────────────────────────────────────────────────
const dom = new JSDOM("<!doctype html><html><body></body></html>");
const finestra = dom.window;
const parse = (markup: string): Document =>
  new finestra.DOMParser().parseFromString(markup, "image/svg+xml") as unknown as Document;
const serialize = (nodo: Node): string =>
  new finestra.XMLSerializer().serializeToString(nodo as never);

const svgDiJsBarcode = (valore: string, formato: FormatoBarcode): string => {
  const svg = finestra.document.createElementNS("http://www.w3.org/2000/svg", "svg");
  JsBarcode(svg, valore, {
    format: formato,
    width: 3,
    height: 120,
    margin: 14,
    lineColor: "#1a1533",
    background: "#ffffff",
    displayValue: true,
    font: "Arial",
    fontSize: 24,
    textMargin: 8,
    xmlDocument: finestra.document as never,
  });
  return serialize(svg);
};

const geometriaDi = (valore: string, formato: FormatoBarcode) => {
  const g = estraiGeometria(svgDiJsBarcode(valore, formato), parse);
  assert.ok(g, `estrazione fallita per ${formato}`);
  return g;
};

/** Legge tutti i `<rect>` di un SVG: serve a confrontare prima e dopo. */
const rettangoli = (markup: string) =>
  Array.from(parse(markup).getElementsByTagName("rect")).map((r) => ({
    x: Number(r.getAttribute("x")),
    y: Number(r.getAttribute("y")),
    w: Number(r.getAttribute("width")),
    h: Number(r.getAttribute("height")),
  }));

describe("l'estrazione della geometria canonica", () => {
  it("trova le barre e NON scambia il fondo per una barra", () => {
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    assert.ok(g.barre.length > 20, `barre trovate: ${g.barre.length}`);
    assert.equal(g.sfondo, "#ffffff");
    // Nessuna barra larga quanto il disegno: sarebbe il rettangolo di fondo.
    for (const b of g.barre) assert.ok(b.larghezza < g.larghezza * 0.9);
  });

  it("⚠️ legge TUTTI i testi: su EAN-13 il numero è spezzato in più scritte", () => {
    // La prima versione ne leggeva uno e mostrava un EAN-13 con sotto la sola
    // cifra «5». JsBarcode emette la cifra fuori dal codice e i due gruppi
    // centrali come `<text>` separati, perché stanno in posizioni diverse.
    const g = geometriaDi("5901234123457", "EAN13");
    assert.ok(g.testi.length >= 2, `scritte trovate: ${g.testi.length}`);
    const insieme = g.testi.map((t) => t.contenuto).join("");
    assert.equal(insieme.replace(/\s/g, ""), "5901234123457");
  });

  it("le barre restano nell'ordine della codifica", () => {
    const g = geometriaDi("IMMAGINIA", "CODE39");
    for (let i = 1; i < g.barre.length; i += 1) {
      assert.ok(g.barre[i].x >= g.barre[i - 1].x, "ordine perso");
    }
  });

  it("un markup che non è un SVG non fa esplodere niente", () => {
    assert.equal(estraiGeometria("<p>ciao</p>", parse), null);
    assert.equal(estraiGeometria("", parse), null);
    assert.equal(estraiGeometria("<svg></svg>", parse), null);
  });
});

describe("l'area artistica e la fascia protetta", () => {
  it("la fascia protetta è la quota richiesta, misurata sulle BARRE", () => {
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    const a = areaArtistica(g, 0.5);
    const altezzaBarre = a.yFondo - a.yCima;
    assert.ok(Math.abs((a.yFondo - a.yProtetta) / altezzaBarre - 0.5) < 1e-6);
    // ⚠️ misurata sulle barre, non sul disegno: col numero visibile sotto le
    // barre c'è il testo, e includerlo sposterebbe la fascia dove barre non ce
    // ne sono.
    assert.ok(a.yFondo < g.altezza, "il disegno è più alto delle barre (c'è il testo)");
  });

  it("la quota non può essere azzerata, comunque la si chieda", () => {
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    const a = areaArtistica(g, 0);
    assert.ok(a.yProtetta < a.yFondo, "la fascia protetta è sparita");
    assert.ok((a.yFondo - a.yProtetta) / (a.yFondo - a.yCima) >= 0.4 - 1e-9);
  });
});

describe("il disegno artistico", () => {
  const formati: FormatoBarcode[] = ["CODE128", "EAN13", "EAN8", "UPC", "CODE39", "ITF14"];
  const valori: Record<FormatoBarcode, string> = {
    CODE128: "IMMAGINIA-2026",
    EAN13: "5901234123457",
    EAN8: "96385074",
    UPC: "012345678905",
    CODE39: "IMMAGINIA",
    ITF14: "10012345000017",
  };

  const sorgenteOnda: SorgenteSagoma = {
    tipo: "profilo",
    altezzaA: sagomaPerId("onda")!.altezzaA!,
  };

  it("⚠️ X E LARGHEZZA DI OGNI BARRA NON CAMBIANO, su tutti i formati", () => {
    // È il divieto principale dell'intera funzione. Si verifica confrontando
    // ogni barra prodotta con quella canonica, non fidandosi del codice.
    for (const formato of formati) {
      const g = geometriaDi(valori[formato], formato);
      const config = { ...configPredefinita(formato, valori[formato]), mode: "artistic" as const };
      const svg = disegnaBarcode({ geometria: g, config, sorgente: sorgenteOnda });
      const usciti = rettangoli(svg).filter((r) => r.w < g.larghezza * 0.9);
      const colonne = new Map<string, number>();
      for (const r of usciti) colonne.set(`${r.x}|${r.w}`, (colonne.get(`${r.x}|${r.w}`) ?? 0) + 1);
      for (const b of g.barre) {
        assert.ok(
          colonne.has(`${b.x}|${b.larghezza}`),
          `${formato}: la barra x=${b.x} w=${b.larghezza} non esiste più con la stessa geometria`,
        );
      }
      assert.equal(
        colonne.size,
        g.barre.length,
        `${formato}: il numero di colonne distinte è cambiato`,
      );
    }
  });

  it("⚠️ ogni barra arriva fino al fondo: la fascia protetta è COMPLETA", () => {
    const g = geometriaDi("5901234123457", "EAN13");
    const config = { ...configPredefinita("EAN13", "5901234123457"), mode: "artistic" as const, intensity: 100 };
    const svg = disegnaBarcode({ geometria: g, config, sorgente: sorgenteOnda });
    const usciti = rettangoli(svg).filter((r) => r.w < g.larghezza * 0.9);
    // ⚠️ DAL 3/8 IL DISEGNO CRESCE SOPRA IL CODICE, quindi tutto è traslato in
    // giù: confrontare col fondo canonico direbbe «non arriva più al fondo»
    // parlando di un'altra origine. Lo scostamento si LEGGE dal risultato —
    // l'SVG è più alto di tanto — invece di riscriverlo qui: una seconda
    // copia dello stesso numero è il modo in cui prova e codice divergono.
    const altezzaSvg = Number(/viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(svg)?.[1] ?? g.altezza);
    const giu = altezzaSvg - g.altezza;
    assert.ok(giu > 0, "l'area del disegno non si è aggiunta sopra il codice");
    for (const b of g.barre) {
      const suQuellaColonna = usciti.filter((r) => r.x === b.x && r.w === b.larghezza);
      const fondo = Math.max(...suQuellaColonna.map((r) => r.y + r.h));
      assert.ok(
        Math.abs(fondo - (b.y + b.altezza + giu)) < 0.01,
        `la barra x=${b.x} non arriva più al fondo (${fondo} invece di ${b.y + b.altezza + giu})`,
      );
    }
  });

  it("⚠️ la striscia del codice resta INTERA sotto il disegno (3/8)", () => {
    // La ragione per cui il modello è cambiato: prima la sagoma mangiava metà
    // delle barre e non si vedeva lo stesso. Adesso il codice esce identico a
    // quello del generatore — più leggibile di prima, non meno — e il disegno
    // vive nello spazio che si è aggiunto sopra.
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    const config = { ...configPredefinita("CODE128", "IMMAGINIA-2026"), mode: "artistic" as const, intensity: 100 };
    const svg = disegnaBarcode({ geometria: g, config, sorgente: sorgenteOnda });
    const altezzaSvg = Number(/viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(svg)?.[1] ?? 0);
    const giu = altezzaSvg - g.altezza;
    const usciti = rettangoli(svg).filter((r) => r.w < g.larghezza * 0.9);
    for (const b of g.barre) {
      const colonna = usciti.filter((r) => r.x === b.x && r.w === b.larghezza);
      // Un rettangolo che copra tutta la barra canonica, traslata.
      const copreTutta = colonna.some(
        (r) => r.y <= b.y + giu + 0.01 && r.y + r.h >= b.y + b.altezza + giu - 0.01,
      );
      assert.ok(copreTutta, `la barra x=${b.x} è stata tagliata dalla sagoma`);
    }
  });

  it("⚠️ la distanza dal codice si governa, e a ZERO si toccano davvero", () => {
    // La richiesta di Marco alla lettera: «dove il valore 0 si toccano».
    // Si misura sul disegno, non sul parametro: si prende una colonna che porta
    // sagoma e si guarda dove finisce il suo tratto artistico rispetto a dove
    // comincia la striscia del codice.
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    const base = {
      ...configPredefinita("CODE128", "IMMAGINIA-2026"),
      mode: "artistic" as const,
      intensity: 100,
    };
    /** Il vuoto più piccolo fra un tratto artistico e la cima del codice. */
    const distanzaVera = (gap: number) => {
      const svg = disegnaBarcode({
        geometria: g,
        config: { ...base, artGap: gap },
        sorgente: sorgenteOnda,
      });
      const altezzaSvg = Number(/viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(svg)?.[1] ?? 0);
      const giu = altezzaSvg - g.altezza;
      const cimaCodice = Math.min(...g.barre.map((b) => b.y)) + giu;
      const pezzi = rettangoli(svg).filter((r) => r.w < g.larghezza * 0.9);
      // I tratti che finiscono PRIMA della striscia: sono quelli del disegno.
      const artistici = pezzi.filter((r) => r.y + r.h < cimaCodice - 0.01);
      if (!artistici.length) return 0; // tutto saldato: si toccano
      return Math.min(...artistici.map((r) => cimaCodice - (r.y + r.h)));
    };
    const attaccati = distanzaVera(0);
    const staccati = distanzaVera(1);
    assert.ok(
      attaccati < 0.5,
      `a zero il disegno deve toccare il codice, invece dista ${attaccati.toFixed(2)}`,
    );
    assert.ok(
      staccati > attaccati + 10,
      `alzando la distanza lo spazio deve crescere (${attaccati.toFixed(1)} → ${staccati.toFixed(1)})`,
    );
    // Fuori scala si riporta dentro i limiti.
    assert.equal(distanzaVera(99), distanzaVera(DISTANZA_ARTE_MAX));
  });

  it("⚠️ la distanza si toglie al DISEGNO, mai al codice", () => {
    // Il rischio vero di questa funzione: allontanare il disegno accorciando le
    // barre. Sarebbe invisibile a occhio e fatale per il lettore.
    const g = geometriaDi("5901234123457", "EAN13");
    const base = {
      ...configPredefinita("EAN13", "5901234123457"),
      mode: "artistic" as const,
      intensity: 100,
    };
    for (const gap of [0, 0.5, DISTANZA_ARTE_MAX]) {
      const svg = disegnaBarcode({
        geometria: g,
        config: { ...base, artGap: gap },
        sorgente: sorgenteOnda,
      });
      const altezzaSvg = Number(/viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(svg)?.[1] ?? 0);
      const giu = altezzaSvg - g.altezza;
      const usciti = rettangoli(svg).filter((r) => r.w < g.larghezza * 0.9);
      for (const b of g.barre) {
        const colonna = usciti.filter((r) => r.x === b.x && r.w === b.larghezza);
        const copreTutta = colonna.some(
          (r) => r.y <= b.y + giu + 0.01 && r.y + r.h >= b.y + b.altezza + giu - 0.01,
        );
        assert.ok(copreTutta, `distanza ${gap}: la barra x=${b.x} è stata accorciata`);
      }
    }
  });

  it("l'altezza del disegno si può cambiare, e si vede nel risultato", () => {
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    const base = { ...configPredefinita("CODE128", "IMMAGINIA-2026"), mode: "artistic" as const };
    const alto = (h: number) => {
      const svg = disegnaBarcode({
        geometria: g,
        config: { ...base, artHeight: h },
        sorgente: sorgenteOnda,
      });
      return Number(/viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(svg)?.[1] ?? 0);
    };
    assert.ok(alto(3) > alto(1), "a moltiplicatore più grande il disegno è più alto");
    assert.equal(alto(0), g.altezza, "a zero si ricade sul comportamento di prima");
    // ⚠️ La costante, non il numero: scrivendo `4` a mano la prova è diventata
    // rossa appena il tetto è salito a 6 — e sarebbe stata rossa raccontando
    // un difetto che non c'era. Un limite ha un solo posto dove vive.
    assert.equal(alto(99), alto(ALTEZZA_ARTE_MAX));
  });

  it("⚠️ nell'SVG non ci sono maschere, script né immagini", () => {
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    const config = { ...configPredefinita("CODE128", "IMMAGINIA-2026"), mode: "artistic" as const };
    const svg = disegnaBarcode({ geometria: g, config, sorgente: sorgenteOnda });
    for (const vietato of ["<clipPath", "<mask", "<script", "<image", "<foreignObject", "url("]) {
      assert.ok(!svg.includes(vietato), `l'SVG contiene «${vietato}»`);
    }
    // Niente `id`: due barcode sulla stessa pagina non possono collidere.
    assert.ok(!/\sid=/.test(svg), "l'SVG contiene un id, quindi può collidere");
  });

  it("a intensità 0 il risultato torna quello standard", () => {
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    const base = configPredefinita("CODE128", "IMMAGINIA-2026");
    const standard = disegnaBarcode({ geometria: g, config: base, sorgente: null });
    const spento = disegnaBarcode({
      geometria: g,
      config: { ...base, mode: "artistic", intensity: 0 },
      sorgente: sorgenteOnda,
    });
    assert.equal(rettangoli(spento).length, rettangoli(standard).length);
  });

  it("lo stesso ingresso dà sempre lo stesso SVG", () => {
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    const config = { ...configPredefinita("CODE128", "IMMAGINIA-2026"), mode: "artistic" as const };
    const uno = disegnaBarcode({ geometria: g, config, sorgente: sorgenteOnda });
    const due = disegnaBarcode({ geometria: g, config, sorgente: sorgenteOnda });
    assert.equal(uno, due);
  });

  it("il testo si mostra o si nasconde, e non viene mai ritagliato", () => {
    const g = geometriaDi("5901234123457", "EAN13");
    const base = { ...configPredefinita("EAN13", "5901234123457"), mode: "artistic" as const };
    assert.ok(disegnaBarcode({ geometria: g, config: base, sorgente: sorgenteOnda }).includes("<text"));
    assert.ok(
      !disegnaBarcode({
        geometria: g,
        config: { ...base, displayValue: false },
        sorgente: sorgenteOnda,
      }).includes("<text"),
    );
  });

  it("lo sfondo trasparente non disegna nessun rettangolo di fondo", () => {
    const g = geometriaDi("IMMAGINIA-2026", "CODE128");
    const config = { ...configPredefinita("CODE128", "IMMAGINIA-2026"), backgroundColor: null };
    const svg = disegnaBarcode({ geometria: g, config, sorgente: null });
    assert.equal(rettangoli(svg).filter((r) => r.w >= g.larghezza * 0.9).length, 0);
  });
});

describe("dalla maschera ai segmenti", () => {
  /** Una griglia costruita a mano: piena solo nella metà bassa. */
  const grigliaMetaBassa = (l = 8, a = 8): MascheraCopertura => {
    const celle = new Uint8Array(l * a);
    for (let r = a / 2; r < a; r += 1) for (let c = 0; c < l; c += 1) celle[r * l + c] = 255;
    return { larghezza: l, altezza: a, celle };
  };

  it("una colonna piena in basso dà un segmento solo, in basso", () => {
    const s: SorgenteSagoma = { tipo: "maschera", maschera: grigliaMetaBassa(), soglia: 128, invert: false };
    const seg = segmentiDiColonna(s, 0.5);
    assert.equal(seg.length, 1);
    assert.ok(Math.abs(seg[0].da - 0.5) < 1e-6);
    assert.equal(seg[0].a, 1);
  });

  it("l'inversione ribalta il risultato", () => {
    const m = grigliaMetaBassa();
    const dritto = segmentiDiColonna({ tipo: "maschera", maschera: m, soglia: 128, invert: false }, 0.5);
    const rovescio = segmentiDiColonna({ tipo: "maschera", maschera: m, soglia: 128, invert: true }, 0.5);
    assert.equal(dritto[0].da, 0.5);
    assert.equal(rovescio[0].da, 0);
    assert.ok(Math.abs(rovescio[0].a - 0.5) < 1e-6);
  });

  it("la soglia decide che cosa è pieno", () => {
    const celle = new Uint8Array(4);
    celle.set([0, 100, 200, 255]);
    const m: MascheraCopertura = { larghezza: 1, altezza: 4, celle };
    const bassa = segmentiDiColonna({ tipo: "maschera", maschera: m, soglia: 50, invert: false }, 0);
    const alta = segmentiDiColonna({ tipo: "maschera", maschera: m, soglia: 220, invert: false }, 0);
    assert.equal(bassa[0].da, 0.25, "con soglia bassa entra anche il grigio scuro");
    assert.equal(alta[0].da, 0.75, "con soglia alta resta solo il quasi bianco");
  });

  it("«profilo superiore» tiene un tratto solo, dal bordo più alto in giù", () => {
    // Colonna a pettine: tre tratti separati.
    const celle = new Uint8Array(9);
    celle.set([255, 0, 255, 0, 255, 0, 0, 0, 0]);
    const m: MascheraCopertura = { larghezza: 1, altezza: 9, celle };
    const s: SorgenteSagoma = { tipo: "maschera", maschera: m, soglia: 128, invert: false };
    assert.ok(segmentiDiColonna(s, 0, { segmentoMinimo: 0 }).length > 1, "a silhouette sono più tratti");
    const profilo = segmentiDiColonna(s, 0, { modo: "top-profile", segmentoMinimo: 0 });
    assert.equal(profilo.length, 1);
    assert.equal(profilo[0].a, 1);
  });

  it("⚠️ l'intensità è QUANTO È ALTO IL DISEGNO, e a 0 non c'è disegno", () => {
    // ⚠️ Verso ribaltato il 3/8. Prima a zero si tornava `[{da:0,a:1}]` — la
    // colonna piena — perché la sagoma viveva DENTRO le barre e «meno effetto»
    // voleva dire barra più intera. Da quando il disegno sta sopra il codice
    // quella stessa formula riempiva l'intera area a intensità zero: più
    // inchiostro invece di meno, cioè l'opposto di quello che il cursore dice.
    const seg = [{ da: 0.6, a: 1 }];
    assert.deepEqual(conIntensita(seg, 100), seg);
    assert.deepEqual(conIntensita(seg, 0), [], "a zero non si disegna niente sopra il codice");
    const meta = conIntensita(seg, 50);
    assert.ok(meta[0].da > 0.6, `a metà il disegno è più basso: atteso >0.6, è ${meta[0].da}`);
    assert.equal(meta[0].a, 1, "resta appoggiato al fondo della sua area");
  });

  it("⚠️ e a QUALUNQUE intensità i vuoti della sagoma restano", () => {
    // È la ragione per cui il verso vecchio andava cambiato e non aggiustato:
    // fondeva i tratti in uno solo, quindi una testa staccata dal corpo — o le
    // orecchie di un gatto — sparivano appena si toccava il cursore.
    const conBuco = [
      { da: 0.1, a: 0.3 },
      { da: 0.6, a: 1 },
    ];
    for (const intensita of [30, 50, 80, 99]) {
      const esito = conIntensita(conBuco, intensita);
      assert.equal(esito.length, 2, `a ${intensita} i due tratti sono diventati ${esito.length}`);
      assert.ok(esito[0].a < esito[1].da, `a ${intensita} il vuoto fra i due è sparito`);
    }
  });

  it("la diagnosi riconosce vuoto, pieno e sottile — e solo il vuoto impedisce", () => {
    const piena: SorgenteSagoma = { tipo: "profilo", altezzaA: () => 1 };
    const vuota: SorgenteSagoma = { tipo: "profilo", altezzaA: () => 0 };
    const sottile: SorgenteSagoma = { tipo: "profilo", altezzaA: () => 0.06 };
    assert.equal(diagnosiSagoma(piena), "piena");
    assert.equal(diagnosiSagoma(vuota), "vuota");
    assert.equal(diagnosiSagoma(sottile), "troppo-sottile");
    assert.equal(diagnosiSagoma({ tipo: "profilo", altezzaA: sagomaPerId("onda")!.altezzaA! }), "ok");
    assert.equal(impedisceInserimento("vuota"), true);
    assert.equal(impedisceInserimento("troppo-sottile"), false, "un avviso non blocca");
  });

  it("la maschera va e torna da base64 senza perdere un byte", () => {
    for (const lunghezza of [1, 2, 3, 4, 5, 100, 257]) {
      const celle = new Uint8Array(lunghezza);
      for (let i = 0; i < lunghezza; i += 1) celle[i] = (i * 37) % 256;
      const tornata = mascheraDaBase64(mascheraInBase64(celle), lunghezza);
      assert.deepEqual([...tornata], [...celle], `lunghezza ${lunghezza}`);
    }
  });
});

describe("la sanificazione di un SVG caricato", () => {
  const sanifica = (markup: string) => sanificaSvg(markup, parse, serialize);
  const buono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M10 10 H 90 V 90 H 10 Z"/></svg>`;

  it("accetta un SVG semplice e lo restituisce", () => {
    const e = sanifica(buono);
    assert.equal(e.ok, true);
    if (!e.ok) return;
    assert.match(e.svg, /<path/);
    assert.deepEqual(e.viewBox, { larghezza: 100, altezza: 100 });
  });

  it("⚠️ toglie gli script, e lo DICE", () => {
    const e = sanifica(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>alert(1)</script><rect width="5" height="5"/></svg>`,
    );
    assert.equal(e.ok, true);
    if (!e.ok) return;
    assert.ok(!e.svg.includes("script"), "lo script è rimasto");
    assert.ok(!e.svg.includes("alert"), "il corpo dello script è rimasto");
    assert.ok(e.rimossi.includes("script"), "la rimozione non è stata dichiarata");
  });

  it("⚠️ toglie OGNI gestore, non un elenco di quelli noti", () => {
    const e = sanifica(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="5" height="5" onload="x()" onclick="y()" onmouseover="z()" onqualcosadinuovo="w()"/></svg>`,
    );
    assert.equal(e.ok, true);
    if (!e.ok) return;
    assert.ok(!/\son[a-z]+=/i.test(e.svg), `gestore rimasto: ${e.svg}`);
  });

  it("toglie foreignObject, image remote e riferimenti esterni", () => {
    const e = sanifica(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">` +
        `<foreignObject><div>ciao</div></foreignObject>` +
        `<image href="https://esempio.it/x.png" width="5" height="5"/>` +
        `<a href="javascript:alert(1)"><rect width="5" height="5"/></a>` +
        `<path d="M0 0 L5 5" fill="url(https://esempio.it/f)"/>` +
        `</svg>`,
    );
    assert.equal(e.ok, true);
    if (!e.ok) return;
    assert.ok(!e.svg.includes("foreignObject"));
    assert.ok(!e.svg.includes("<image"));
    assert.ok(!e.svg.includes("javascript:"));
    assert.ok(!e.svg.includes("esempio.it"), "una URL esterna è sopravvissuta");
  });

  it("toglie lo `style`, che è la porta di servizio per @import e url()", () => {
    const e = sanifica(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="5" height="5" style="fill:url(https://x.it/a)"/></svg>`,
    );
    assert.equal(e.ok, true);
    if (!e.ok) return;
    assert.ok(!e.svg.includes("style="));
  });

  it("⚠️ NON si fida del viewBox: se manca o è rotto, ne costruisce uno", () => {
    const e = sanifica(
      `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="60"><rect width="5" height="5"/></svg>`,
    );
    assert.equal(e.ok, true);
    if (!e.ok) return;
    assert.deepEqual(e.viewBox, { larghezza: 240, altezza: 60 });
    assert.match(e.svg, /viewBox="0 0 240 60"/);
    // Le misure assolute se ne vanno: la scala la decide l'area artistica.
    assert.ok(!/\swidth="240"/.test(e.svg));
  });

  it("rifiuta ciò che non è un SVG, il vuoto e il malformato", () => {
    assert.equal(sanifica("<html><body/></html>").ok, false);
    assert.equal(sanifica("   ").ok, false);
    const rotto = sanifica("<svg><rect");
    assert.equal(rotto.ok, false);
  });

  it("rifiuta un SVG senza nessuna geometria: non sarebbe una sagoma", () => {
    const e = sanifica(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><title>vuoto</title></svg>`);
    assert.equal(e.ok, false);
    if (!e.ok) assert.equal(e.motivo, "vuoto");
  });
});
