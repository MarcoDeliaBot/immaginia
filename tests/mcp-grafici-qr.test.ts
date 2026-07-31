// Prove di TORTA, LINEA e QR per l'MCP (31/7, voce 18 — l'ultimo pezzo).
//
// Sono tre grafiche il cui difetto tipico **non produce nessun errore**:
//   · una torta con gli spicchi staccati di mezzo grado ha delle fessure bianche
//     che si vedono solo in stampa;
//   · una polilinea con `fill` pieno diventa una macchia, e il JSON e' valido;
//   · un QR con le corse unite male e' un quadrato bellissimo che il telefono
//     non legge.
// Nessuna delle tre si scopre guardando lo schermo per due secondi. Si scoprono
// contando — che e' esattamente il motivo per cui il compilatore e' puro.
import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { compilaProgetto, progettoCompletoSchema } from "@/features/mcp/progetto-completo";
import {
  CONTRASTO_QR_MINIMO,
  contrasto,
  corseScure,
  MARGINE_QR,
  matriceQr,
  motivoQrIllegibile,
} from "@/features/mcp/qr-mcp";

type Ogg = Record<string, any>;

// I livelli passano per lo SCHEMA e non si costruiscono a mano: e' la strada
// vera — validazione compresa, valori di riposo compresi — e senza, una prova
// come «chi non dice `stile` ha ancora le barre» verificherebbe una cosa che in
// produzione non succede mai.
const foglio = (livelli: unknown[]) => {
  const spec = progettoCompletoSchema.parse({
    nome: "Prova",
    larghezza: 1000,
    altezza: 800,
    livelli,
  });
  const esito = compilaProgetto(spec, [], "p1");
  const canvas = JSON.parse(JSON.parse(esito.json).pages[0].json);
  return { canvas, esito, oggetti: canvas.objects as Ogg[] };
};

/** Il gruppo del grafico/QR: quello che NON e' il foglio. */
const gruppoDi = (livelli: unknown[]) => {
  const { oggetti, esito } = foglio(livelli);
  const g = oggetti.find((o) => o.name !== "clip");
  return { gruppo: g as Ogg, esito };
};

const DATI = [
  { etichetta: "Gennaio", valore: 40 },
  { etichetta: "Febbraio", valore: 30 },
  { etichetta: "Marzo", valore: 30 },
];

describe("la torta: gli spicchi si toccano, e il dato a zero non sparisce", () => {
  const torta = (dati = DATI) =>
    gruppoDi([
      { tipo: "grafico", stile: "torta", x: 0, y: 0, larghezza: 600, altezza: 400, dati },
    ]).gruppo;

  const spicchi = (g: Ogg) => (g.objects as Ogg[]).filter((o) => o.type === "polygon");

  it("un poligono per spicchio, piu' la legenda", () => {
    const g = torta();
    assert.equal(spicchi(g).length, 3);
    // Legenda: un quadretto e un testo per voce.
    assert.equal((g.objects as Ogg[]).filter((o) => o.type === "rect").length, 3);
    assert.equal((g.objects as Ogg[]).filter((o) => o.type === "textbox").length, 3);
  });

  it("⚠️ gli spicchi SI TOCCANO: la fine di uno e' l'inizio del successivo", () => {
    // Il difetto che questa prova impedisce: spicchi calcolati ognuno per conto
    // suo, che lasciano fessure bianche di frazioni di grado. A schermo non si
    // vedono, in stampa si'.
    const s = spicchi(torta());
    for (let i = 0; i < s.length - 1; i++) {
      const fine = (s[i].points as { x: number; y: number }[]).at(-1)!;
      const inizio = (s[i + 1].points as { x: number; y: number }[])[1];
      assert.ok(
        Math.abs(fine.x - inizio.x) < 1e-9 && Math.abs(fine.y - inizio.y) < 1e-9,
        `fessura fra lo spicchio ${i} e il ${i + 1}`,
      );
    }
  });

  it("il primo spicchio parte dalle ore 12, come una torta disegnata a mano", () => {
    const primo = spicchi(torta())[0];
    const punti = primo.points as { x: number; y: number }[];
    // punti[0] e' il centro, punti[1] e' l'inizio dell'arco: deve stare sopra.
    assert.ok(punti[1].y < punti[0].y, "la torta non parte dall'alto");
    assert.ok(Math.abs(punti[1].x - punti[0].x) < 1e-6, "non parte in verticale");
  });

  it("⚠️ ogni figlio e' posizionato dove dicono i suoi punti", () => {
    // La trappola dei gruppi in Fabric: i figli si scrivono relativi al CENTRO.
    // Sbagliarla apre il grafico SCOMPOSTO, senza nessun errore.
    const g = torta();
    for (const s of spicchi(g)) {
      const punti = s.points as { x: number; y: number }[];
      const minX = Math.min(...punti.map((p) => p.x));
      const minY = Math.min(...punti.map((p) => p.y));
      assert.ok(Math.abs(s.left - (minX - 600 / 2)) < 1e-9, "left non segue i punti");
      assert.ok(Math.abs(s.top - (minY - 400 / 2)) < 1e-9, "top non segue i punti");
    }
  });

  it("le percentuali della legenda sono quelle dei dati", () => {
    const testi = (torta().objects as Ogg[])
      .filter((o) => o.type === "textbox")
      .map((o) => o.text as string);
    assert.deepEqual(testi, ["Gennaio · 40%", "Febbraio · 30%", "Marzo · 30%"]);
  });

  it("⚠️ un valore a ZERO non disegna lo spicchio ma RESTA nella legenda", () => {
    // Un poligono largo zero non e' una fetta sottile: e' un oggetto degenere
    // che nel pannello Livelli non si riesce a prendere. Ma togliere anche la
    // riga della legenda perderebbe il dato, e un dato che vale zero e'
    // un'informazione, non un buco.
    const g = torta([...DATI, { etichetta: "Aprile", valore: 0 }]);
    assert.equal(spicchi(g).length, 3, "lo spicchio da zero non va disegnato");
    const testi = (g.objects as Ogg[]).filter((o) => o.type === "textbox");
    assert.equal(testi.length, 4);
    assert.equal(testi[3].text, "Aprile · 0%");
  });

  it("tutti a zero: nessuno spicchio, e la legenda dice 0% invece di inventare", () => {
    const g = torta([
      { etichetta: "A", valore: 0 },
      { etichetta: "B", valore: 0 },
    ]);
    assert.equal(spicchi(g).length, 0);
    const testi = (g.objects as Ogg[]).filter((o) => o.type === "textbox");
    assert.deepEqual(testi.map((t) => t.text), ["A · 0%", "B · 0%"]);
  });

  it("un dato solo fa una torta intera, non uno spicchio", () => {
    const s = spicchi(torta([{ etichetta: "Tutto", valore: 7 }]));
    assert.equal(s.length, 1);
    const punti = s[0].points as { x: number; y: number }[];
    const larg = Math.max(...punti.map((p) => p.x)) - Math.min(...punti.map((p) => p.x));
    const alt = Math.max(...punti.map((p) => p.y)) - Math.min(...punti.map((p) => p.y));
    // Un giro completo: il riquadro e' il diametro in tutte e due i versi.
    assert.ok(Math.abs(larg - alt) < 1, `non e' un cerchio: ${larg}×${alt}`);
  });

  it("la torta non invade la legenda", () => {
    const g = torta();
    const dentro = spicchi(g).flatMap((s) => s.points as { x: number; y: number }[]);
    const maxX = Math.max(...dentro.map((p) => p.x));
    // Larghezza 600 → legenda 240 (il 42%, col tetto a 240), torta fino a 360.
    // Il quadretto della legenda parte a 368, quindi non si sovrappongono.
    assert.ok(maxX <= 360, `la torta arriva a ${maxX} e invade la legenda`);
    const primoQuadretto = (g.objects as Ogg[]).find((o) => o.type === "rect")!;
    assert.ok(primoQuadretto.left + 600 / 2 > maxX, "la legenda parte prima della fine della torta");
  });
});

describe("la linea: una polilinea piena sarebbe una macchia", () => {
  const linea = (dati = DATI) =>
    gruppoDi([
      { tipo: "grafico", stile: "linea", x: 0, y: 0, larghezza: 600, altezza: 400, dati },
    ]).gruppo;

  it("⚠️ la polilinea ha `fill` vuoto", () => {
    // Con un riempimento, Fabric chiude la spezzata e il grafico diventa una
    // chiazza colorata. Il JSON resta validissimo.
    const p = (linea().objects as Ogg[]).find((o) => o.type === "polyline");
    assert.ok(p, "manca la polilinea");
    assert.equal(p!.fill, "");
  });

  it("⚠️ la griglia e' fatta di rettangoli, non di `line`", () => {
    // Sta in CLAUDE.md fra i difetti gia' pagati: dentro un gruppo stilizzato
    // `fabric.Line` non compensa lo `strokeWidth` e la riga si sposta.
    const tipi = new Set((linea().objects as Ogg[]).map((o) => o.type));
    assert.equal(tipi.has("line"), false, "e' tornata una fabric.Line dentro il gruppo");
  });

  it("c'e' un pallino per dato, e i valori sono scritti", () => {
    const g = linea();
    assert.equal((g.objects as Ogg[]).filter((o) => o.type === "circle").length, 3);
    const testi = (g.objects as Ogg[]).filter((o) => o.type === "textbox").map((t) => t.text);
    assert.ok(testi.includes("40") && testi.includes("Gennaio"));
  });

  it("il valore piu' alto sta piu' in alto: la scala non e' capovolta", () => {
    // Una scala invertita disegna un grafico perfetto che racconta il contrario.
    const g = linea([
      { etichetta: "Basso", valore: 10 },
      { etichetta: "Alto", valore: 90 },
    ]);
    const punti = (g.objects as Ogg[]).find((o) => o.type === "polyline")!.points as {
      x: number;
      y: number;
    }[];
    assert.ok(punti[1].y < punti[0].y, "il 90 non sta sopra il 10");
  });

  it("i punti avanzano da sinistra a destra, e coprono tutta la larghezza", () => {
    const punti = (linea().objects as Ogg[]).find((o) => o.type === "polyline")!.points as {
      x: number;
    }[];
    assert.equal(punti[0].x, 0);
    assert.equal(punti.at(-1)!.x, 600);
    for (let i = 1; i < punti.length; i++) assert.ok(punti[i].x > punti[i - 1].x);
  });

  it("un dato solo: niente linea, ma il pallino c'e' e sta in mezzo", () => {
    // Una polilinea di un punto non e' una linea: disegnarla comunque darebbe
    // un oggetto invisibile che pero' occupa una riga nel pannello Livelli.
    const g = linea([{ etichetta: "Solo", valore: 5 }]);
    const figli = g.objects as Ogg[];
    assert.equal(figli.filter((o) => o.type === "polyline").length, 0);
    assert.equal(figli.filter((o) => o.type === "polygon").length, 0);
    const pallino = figli.find((o) => o.type === "circle")!;
    assert.equal(pallino.left + 6 - -600 / 2, 300, "il punto solo non e' centrato");
  });

  it("l'area sotto la linea si chiude sul fondo, non a mezz'aria", () => {
    const area = (linea().objects as Ogg[]).find((o) => o.type === "polygon")!;
    const punti = area.points as { x: number; y: number }[];
    const fondo = Math.max(...punti.map((p) => p.y));
    assert.equal(punti.at(-1)!.y, fondo);
    assert.equal(punti.at(-2)!.y, fondo);
  });
});

describe("le barre non sono cambiate, e chi non dice `stile` le ha ancora", () => {
  it("senza `stile` esce lo stesso identico grafico della rel. 82", () => {
    // Il valore di riposo e' l'unica cosa che protegge le chiamate scritte
    // prima: cambiarlo avrebbe cambiato il risultato di chi non ha cambiato
    // niente, in silenzio.
    const senza = gruppoDi([
      { tipo: "grafico", x: 0, y: 0, larghezza: 600, altezza: 400, dati: DATI },
    ]).gruppo;
    const con = gruppoDi([
      { tipo: "grafico", stile: "barre", x: 0, y: 0, larghezza: 600, altezza: 400, dati: DATI },
    ]).gruppo;
    assert.deepEqual(senza, con);
  });

  it("tutti e tre gli stili portano il marchio `chart` dell'editor", () => {
    for (const stile of ["barre", "torta", "linea"] as const) {
      const g = gruppoDi([
        { tipo: "grafico", stile, x: 0, y: 0, larghezza: 600, altezza: 400, dati: DATI },
      ]).gruppo;
      assert.equal(g.name, "chart", `lo stile «${stile}» non e' riconosciuto come grafico`);
    }
  });
});

describe("il QR: le corse ricostruiscono la matrice, modulo per modulo", () => {
  it("⚠️ ogni modulo scuro e' coperto una volta sola, nessun chiaro e' coperto", () => {
    // LA prova del QR. Unire male le corse da' un quadrato plausibilissimo che
    // nessun telefono legge — e non c'e' niente, a schermo, che lo riveli.
    for (const testo of ["https://www.immaginia.com", "A", "x".repeat(120)]) {
      const m = matriceQr(testo);
      const coperto = m.scuri.map((r) => r.map(() => 0));
      for (const c of corseScure(m)) {
        for (let i = 0; i < c.lunghezza; i++) coperto[c.riga][c.colonna + i]++;
      }
      for (let r = 0; r < m.lato; r++) {
        for (let c = 0; c < m.lato; c++) {
          assert.equal(
            coperto[r][c],
            m.scuri[r][c] ? 1 : 0,
            `modulo ${r},${c} di «${testo.slice(0, 12)}» coperto ${coperto[r][c]} volte`,
          );
        }
      }
    }
  });

  it("unire le corse riduce davvero gli oggetti: non e' una complicazione gratis", () => {
    // Misurato il 31/7: 310 moduli scuri → 166 rettangoli, cioe' 1,9 volte
    // meno. La soglia sta a 0,75 per lasciare spazio a un contenuto diverso
    // senza permettere che l'unione smetta di servire a qualcosa.
    for (const testo of ["https://www.immaginia.com", "https://www.immaginia.com/u/marco?x=1"]) {
      const m = matriceQr(testo);
      const scuriTotali = m.scuri.flat().filter(Boolean).length;
      const corse = corseScure(m).length;
      assert.ok(
        corse < scuriTotali * 0.75,
        `${corse} corse su ${scuriTotali} moduli: l'unione non serve a niente`,
      );
    }
  });

  const qr = (extra: Record<string, unknown> = {}) =>
    gruppoDi([
      { tipo: "qr", x: 0, y: 0, lato: 400, testo: "https://www.immaginia.com", ...extra },
    ]);

  it("esce come rettangoli veri, non come immagine", () => {
    // Un QR raster sgranato non e' brutto: e' un QR che il telefono non legge.
    const g = qr().gruppo;
    const figli = g.objects as Ogg[];
    assert.ok(figli.length > 50);
    assert.ok(figli.every((o) => o.type === "rect"), "c'e' un figlio che non e' un rettangolo");
  });

  it("⚠️ la zona di silenzio c'e': nessun modulo scuro tocca il bordo", () => {
    // Senza i 4 moduli di margine dello standard lo scanner non trova i bordi
    // del codice. E' la parte che sembra «spazio vuoto da togliere».
    const g = qr().gruppo;
    const figli = (g.objects as Ogg[]).slice(1); // il primo e' lo sfondo
    const m = matriceQr("https://www.immaginia.com");
    const passo = 400 / (m.lato + MARGINE_QR * 2);
    const bordo = passo * MARGINE_QR - 1e-9;
    // I figli sono relativi al centro del gruppo: si riporta all'angolo.
    for (const f of figli) {
      const x = f.left + 400 / 2;
      const y = f.top + 400 / 2;
      assert.ok(x >= bordo && y >= bordo, `un modulo entra nel margine (${x}, ${y})`);
      assert.ok(x + f.width <= 400 - bordo + 1, "un modulo esce a destra");
      assert.ok(y + f.height <= 400 - bordo + 1, "un modulo esce in basso");
    }
  });

  it("lo sfondo copre tutto il quadrato: il QR non eredita il colore del foglio", () => {
    const g = qr().gruppo;
    const sfondo = (g.objects as Ogg[])[0];
    assert.equal(sfondo.width, 400);
    assert.equal(sfondo.height, 400);
    assert.equal(sfondo.fill, "#FFFFFF");
  });

  it("⚠️ colori che lo renderebbero illeggibile: SALTATO, col motivo scritto", () => {
    // Il contrario di quello che viene facile: disegnarlo lo stesso. Un QR che
    // non si legge e' peggio di un QR che manca, perche' nessuno lo riprova.
    const { esito } = qr({ colore: "#FFFFFF", sfondo: "#000000" });
    assert.equal(esito.saltati.length, 1);
    assert.match(esito.saltati[0].motivo, /chiaro su scuro/);
  });

  it("un grigio troppo tenue viene rifiutato con la misura, non con «no»", () => {
    const { esito } = qr({ colore: "#999999", sfondo: "#FFFFFF" });
    assert.equal(esito.saltati.length, 1);
    assert.match(esito.saltati[0].motivo, /contrasto 2\.8:1/);
  });

  it("i colori del marchio, se scuri su chiaro, passano", () => {
    const { esito, gruppo } = qr({ colore: "#7C3AED", sfondo: "#FFFFFF" });
    assert.deepEqual(esito.saltati, []);
    assert.ok(contrasto("#7C3AED", "#FFFFFF") >= CONTRASTO_QR_MINIMO);
    assert.equal((gruppo.objects as Ogg[])[1].fill, "#7C3AED");
  });

  it("il nero su bianco non ha niente da ridire", () => {
    assert.equal(motivoQrIllegibile("#000000", "#FFFFFF"), null);
    assert.equal(motivoQrIllegibile("#1A1533", "#FFFFFF"), null);
  });

  it("piu' testo = piu' moduli, e il lato chiesto resta quello", () => {
    // Il codice cresce in moduli, non in pixel: un QR che sfora il riquadro
    // chiesto rovinerebbe l'impaginazione di chi l'ha ordinato.
    const corto = matriceQr("ciao").lato;
    const lungo = matriceQr("x".repeat(200)).lato;
    assert.ok(lungo > corto, `${lungo} non e' piu' di ${corto}`);
    const g = qr({ testo: "x".repeat(200) }).gruppo;
    assert.equal(g.width, 400);
    assert.equal((g.objects as Ogg[])[0].width, 400);
  });
});
