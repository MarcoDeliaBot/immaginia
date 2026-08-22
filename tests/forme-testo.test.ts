// Prove delle FORME del testo (voce 62, 8/8).
//
// ── PERCHÉ ESISTE QUESTO FILE ──
// Fino a oggi la deformazione del testo era una sola — l'arco — e il conto che
// la produce viveva dentro `applyCurve`, cioè in una funzione che per essere
// provata pretende un canvas Fabric e un browser. Il risultato è che quel
// conto non era provato affatto: si vedeva solo guardando lo schermo.
//
// Aggiungendo tre forme il rischio si moltiplica, e non è astratto: una
// stringa di path sbagliata NON dà errore. Fabric prova a leggerla, non ci
// riesce e disegna il testo dritto — cioè il difetto si presenta come «la
// forma non fa niente», che è indistinguibile da un pulsante scollegato.
//
// Per questo `pathDellaForma` è stata estratta come funzione PURA: prende
// larghezza e intensità, torna una stringa. Qui si prova lei, senza browser.
// La parte che ha bisogno del canvas — che il path venga applicato
// all'oggetto — la prova `e2e/smoke-forme-testo.mjs` in un browser vero.
import { strict as assert } from "node:assert";
import { test, describe } from "node:test";

import {
  applyTextShape,
  inchiostroDelMotivo,
  parametriMotivo,
  pathDellaForma,
  senzaTracciatiDelTesto,
  TEXT_SHAPES,
  TEXT_TEXTURES,
} from "../src/features/editor/utils/text-effects";
import { ANTEPRIME_EFFETTI } from "../src/features/editor/catalogs/anteprime-effetti";

/** I numeri veri dentro una stringa di path, in ordine. */
const numeri = (d: string): number[] =>
  (d.match(/-?\d+(\.\d+)?(e-?\d+)?/g) ?? []).map(Number);

describe("le forme del testo producono un tracciato leggibile", () => {
  for (const { value: forma } of TEXT_SHAPES) {
    test(`«${forma}» produce un path con soli numeri finiti`, () => {
      const d = pathDellaForma(forma, 300, 60);
      assert.ok(d.startsWith("M "), `${forma}: un path comincia con M — «${d}»`);
      const n = numeri(d);
      assert.ok(n.length > 0, `${forma}: nessun numero nel path`);
      // ⚠️ IL CONTROLLO CHE CONTA. `Infinity` e `NaN` finiscono nella stringa
      // come "Infinity"/"NaN", che Fabric non sa leggere: smette di disegnare
      // SENZA dare errore, e il testo resta dritto. È il modo esatto in cui
      // questa famiglia di difetti si nasconde.
      for (const v of n) {
        assert.ok(Number.isFinite(v), `${forma}: numero non finito nel path — «${d}»`);
      }
      assert.ok(!/(NaN|Infinity)/.test(d), `${forma}: path con NaN/Infinity — «${d}»`);
    });
  }
});

describe("l'intensità cambia davvero il tracciato", () => {
  for (const { value: forma } of TEXT_SHAPES) {
    test(`«${forma}»: intensità diverse danno tracciati diversi`, () => {
      // Se una forma ignorasse `amount`, il cursore non farebbe niente e il
      // difetto sarebbe invisibile a un controllo che guarda solo la sintassi.
      assert.notEqual(
        pathDellaForma(forma, 300, 20),
        pathDellaForma(forma, 300, 90),
        `${forma}: il tracciato non cambia con l'intensità`,
      );
    });
  }

  test("il verso negativo non produce lo stesso tracciato del positivo", () => {
    for (const { value: forma } of TEXT_SHAPES) {
      assert.notEqual(
        pathDellaForma(forma, 300, 60),
        pathDellaForma(forma, 300, -60),
        `${forma}: il segno dell'intensità non cambia niente`,
      );
    }
  });
});

describe("i casi che rompono i conti", () => {
  test("intensità 0 sull'arco non genera un raggio infinito", () => {
    // `sin(0)` è 0 e il raggio diverrebbe Infinity. Chi chiama non ci arriva
    // — a zero la forma si toglie — ma la funzione è pubblica e si difende.
    //
    // ⚠️ QUESTO CONTROLLO ERA VERDE CON IL DIFETTO DENTRO, e vale la pena
    // scrivere perché: `numeri()` cerca CIFRE, e la stringa "Infinity" non ne
    // contiene una. Quindi il ciclo su `numeri(d)` non trovava niente da
    // guardare e la prova passava — verde per il motivo sbagliato, cioè il
    // difetto peggiore. Trovato collaudandola: tolto il clamp, restava verde.
    // Il rimedio è cercare la PAROLA, non il numero.
    const d = pathDellaForma("arco", 300, 0);
    assert.ok(!/(NaN|Infinity)/.test(d), `raggio non finito: «${d}»`);
    for (const v of numeri(d)) assert.ok(Number.isFinite(v), `raggio non finito: «${d}»`);
  });

  test("un'intensità oltre il massimo viene tenuta a bada", () => {
    for (const { value: forma } of TEXT_SHAPES) {
      const d = pathDellaForma(forma, 300, 999);
      for (const v of numeri(d)) {
        assert.ok(Number.isFinite(v), `${forma}: 999 rompe il conto — «${d}»`);
      }
      assert.equal(
        d,
        pathDellaForma(forma, 300, 100),
        `${forma}: oltre 100 deve comportarsi come 100`,
      );
    }
  });

  test("una larghezza minima non produce numeri non finiti", () => {
    for (const { value: forma } of TEXT_SHAPES) {
      const d = pathDellaForma(forma, 1, 50);
      for (const v of numeri(d)) {
        assert.ok(Number.isFinite(v), `${forma}: larghezza 1 rompe il conto — «${d}»`);
      }
    }
  });
});

// ── Il difetto trovato l'8/8: un testo deformato non si riapriva ────────────
// Misurato in browser: `loadJson` su un progetto con testo curvo falliva con
// «e.isNotVisible is not a function», e lo stesso testo senza deformazione si
// riapriva benissimo. Vivo dal #57 (luglio): le forme di oggi l'hanno fatto
// vedere, non l'hanno introdotto. Il tracciato è un derivato e si toglie prima
// del caricamento; qui si prova che si toglie davvero, e solo dove serve.
describe("i tracciati escono dal progetto prima di riaprirlo", () => {
  const progetto = () => ({
    version: "5.3.0",
    objects: [
      { type: "textbox", text: "A", curve: 60, textShape: "onda", path: { type: "path", path: [["M", 0, 0]] } },
      { type: "textbox", text: "B", curve: 0 },
      { type: "rect", name: "clip", path: { non: "toccare" } },
    ],
  });

  test("il tracciato di un testo deformato viene tolto", () => {
    const d = senzaTracciatiDelTesto(progetto());
    assert.equal((d.objects[0] as { path?: unknown }).path, undefined);
  });

  test("ma i dati che lo RICOSTRUISCONO restano", () => {
    // Se sparissero anche questi, il testo si riaprirebbe dritto: il difetto
    // cambierebbe faccia invece di chiudersi.
    const d = senzaTracciatiDelTesto(progetto());
    const t = d.objects[0] as { curve?: number; textShape?: string };
    assert.equal(t.curve, 60);
    assert.equal(t.textShape, "onda");
  });

  test("non tocca gli oggetti che non sono testo", () => {
    // Un `path` su un rettangolo è un'altra cosa: toglierlo romperebbe forme
    // vere. Il filtro sul tipo è la riga che lo impedisce.
    const d = senzaTracciatiDelTesto(progetto());
    assert.deepEqual((d.objects[2] as { path?: unknown }).path, { non: "toccare" });
  });

  test("un JSON di forma inattesa non fa esplodere niente", () => {
    // Viene chiamata sul percorso di apertura di OGNI progetto: se lanciasse,
    // un file storto non si aprirebbe più affatto.
    for (const strano of [null, undefined, {}, { objects: null }, { objects: [null, 7, "x"] }]) {
      assert.doesNotThrow(() => senzaTracciatiDelTesto(strano as never));
    }
  });
});

// ── La TEXTURE dentro le lettere (voce 62, 8/8) ─────────────────────────────
// Il motivo si disegna su un canvas, quindi il disegno si prova in browser.
// Qui si prova la parte che decide se la texture SI VEDE: il colore. Un motivo
// troppo vicino al colore di fondo produce lettere che sembrano piatte — cioè
// un effetto acceso che non si distingue da uno spento, il difetto peggiore
// perché nessuno lo chiama guasto.

/** I tre canali di un `#rrggbb`. */
const canali = (c: string): [number, number, number] => {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/** Lo stacco fra due colori: la distanza piu' larga fra canali omologhi. */
const stacco = (a: string, b: string): number => {
  const [ar, ag, ab] = canali(a);
  const [br, bg, bb] = canali(b);
  return Math.max(Math.abs(ar - br), Math.abs(ag - bg), Math.abs(ab - bb));
};

/**
 * ⚠️ LA SOGLIA E' RICOPIATA QUI DI PROPOSITO, non importata. Se domani
 * qualcuno abbassasse `STACCO_MINIMO` nel sorgente per far passare un caso
 * scomodo, una prova che importa la costante scenderebbe insieme a lui e
 * resterebbe verde: sarebbe un metro che si adatta a cio' che misura. Questo
 * 16 e' il patto, e cambiarlo deve costare due modifiche e una discussione.
 */
const STACCO_PRETESO = 16;

describe("il colore del motivo si stacca dal fondo", () => {
  test("sui colori chiari scurisce, come ha sempre fatto", () => {
    // ⚠️ Questi quattro NON devono cambiare aspetto: la cura del 22/8 riguarda
    // solo il fondo della scala. Se il verso cambiasse anche qui, ogni
    // progetto gia' salvato con una trama si riaprirebbe diverso.
    for (const c of ["#ffffff", "#FFB13D", "#7C3AED", "#123456", "#1A1533"]) {
      const s = inchiostroDelMotivo(c);
      assert.match(s, /^#[0-9a-f]{6}$/i, `${c} → «${s}» non è un colore`);
      assert.notEqual(s.toLowerCase(), c.toLowerCase(), `${c} non è cambiato`);
      const val = (x: string) => parseInt(x.slice(1), 16);
      assert.ok(val(s) < val(c), `${c} → ${s}: non si è scurito`);
    }
  });

  // ── IL DIFETTO DEL 22/8, E LA PROVA CHE LO TIENE CHIUSO ──────────────────
  // La funzione si chiamava `scurisci` e scuriva sempre, moltiplicando per
  // 0,55. Ma `0 x 0,55 = 0`: su un testo NERO il motivo veniva disegnato nero
  // su nero, e il quadratino usciva con UN SOLO colore dentro invece dei 21-35
  // di ogni altra tinta. Misurato nel browser. Il nero è il colore di testo
  // piu' comune che esista: chi lo usava applicava la trama e non succedeva
  // niente, senza un avviso.
  //
  // ⚠️ La prova di prima diceva `assert.equal(scurisci("#000000"), "#000000")`.
  // Era verde, ed era la fotografia del difetto: proteggeva la cosa sbagliata
  // — che il nero restasse nero — invece della cosa giusta, che il motivo si
  // veda. Al suo posto c'è la pretesa vera, e vale per OGNI colore.
  test("qualunque colore riceve un inchiostro che si vede — nero compreso", () => {
    const scarsi: string[] = [];
    // tutta la scala dei grigi, un capo all'altro: è li' che il difetto viveva
    for (let v = 0; v <= 255; v++) {
      const c = `#${v.toString(16).padStart(2, "0").repeat(3)}`;
      if (stacco(c, inchiostroDelMotivo(c)) < STACCO_PRETESO) scarsi.push(c);
    }
    // e un giro di tinte vere, per non provare solo i grigi
    for (const c of [
      "#7C3AED", "#FFB13D", "#1A1533", "#c026d3", "#22d3ee", "#ef4444",
      "#010203", "#0a0a14", "#170000", "#001700", "#000017", "#123456",
      "#fdfdfd", "#020202",
    ]) {
      if (stacco(c, inchiostroDelMotivo(c)) < STACCO_PRETESO) scarsi.push(c);
    }
    assert.deepEqual(
      scarsi,
      [],
      `inchiostro indistinguibile dal testo su ${scarsi.length} colori: ${scarsi
        .slice(0, 8)
        .map((c) => `${c}→${inchiostroDelMotivo(c)}`)
        .join(", ")}`,
    );
  });

  test("i due estremi, scritti a mano: il nero e il bianco", () => {
    // ⚠️ Espliciti e non dentro il ciclo, perché sono i due casi che un
    // conto proporzionale sbaglia per costruzione: sul nero non c'è niente da
    // togliere, sul bianco non c'è niente da aggiungere. Escono specchiati —
    // stesso stacco, verso opposto — e questo è il patto, non un caso.
    const nero = inchiostroDelMotivo("#000000");
    const bianco = inchiostroDelMotivo("#FFFFFF");
    assert.notEqual(nero, "#000000", "sul nero il motivo tornerebbe invisibile");
    assert.equal(stacco("#000000", nero), 115, `nero → ${nero}`);
    assert.equal(stacco("#ffffff", bianco), 115, `bianco → ${bianco}`);
    assert.equal(
      stacco("#000000", nero),
      stacco("#ffffff", bianco),
      "i due estremi non ricevono lo stesso trattamento",
    );
  });

  test("nessun canale esce dalla stringa", () => {
    // ⚠️ Un canale negativo o oltre 255 uscirebbe come «#-1-1-1» o «#1ff…»:
    // il canvas lo rifiuterebbe e il motivo sparirebbe, senza errore.
    for (let v = 0; v <= 255; v += 1) {
      const c = `#${v.toString(16).padStart(2, "0").repeat(3)}`;
      assert.match(inchiostroDelMotivo(c), /^#[0-9a-f]{6}$/, `${c}`);
    }
  });

  test("un riempimento che non è un colore non fa esplodere il disegno", () => {
    // Qui arrivano anche gradienti e motivi: `fill` non è sempre una stringa
    // esadecimale. Un'eccezione fermerebbe il rendering dell'intero canvas.
    for (const strano of ["", "rgb(1,2,3)", "url(#x)", "trasparente", "#fff"]) {
      assert.doesNotThrow(() => inchiostroDelMotivo(strano));
      assert.match(inchiostroDelMotivo(strano), /^#[0-9a-f]{6}$/i);
    }
  });
});

describe("le misure del motivo sono sensate", () => {
  for (const { value } of TEXT_TEXTURES) {
    test(`«${value}»: il passo sta dentro il quadratino`, () => {
      const { lato, passo, spessore } = parametriMotivo(value);
      assert.ok(lato > 0 && passo > 0 && spessore > 0, `${value}: misure a zero`);
      // un passo più grande del lato disegnerebbe un solo segno, o nessuno:
      // il motivo sembrerebbe assente.
      assert.ok(passo <= lato, `${value}: passo ${passo} oltre il lato ${lato}`);
      assert.ok(spessore < passo, `${value}: spessore ${spessore} riempie il passo ${passo}`);
    });
  }
});

describe("il cerchio si chiude", () => {
  test("il tracciato del cerchio torna al punto di partenza", () => {
    // Un cerchio che non si chiude lascia un salto visibile fra l'ultima
    // lettera e la prima: è il difetto che si nota per primo guardando.
    const d = pathDellaForma("cerchio", 300, 50);
    assert.ok(d.endsWith("0 0"), `il cerchio non torna all'origine — «${d}»`);
    // due archi: uno solo non può chiudere un giro completo
    assert.equal((d.match(/A /g) ?? []).length, 2, `il cerchio non usa due archi — «${d}»`);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// LA MEMORIA DELLA LARGHEZZA (voce 189 — difetto segnalato da Marco il 20/8)
//
// Applicando una forma il riquadro viene allargato apposta, per togliere il
// ritorno a capo. Fino al 20/8 quell'allargamento non tornava mai indietro:
// «ONDA VERA» a corpo 56 dentro un riquadro da 180 diventava 330 su una riga,
// e riportando l'intensità a zero restava 330 su una riga — due righe perse
// per sempre, senza un errore che lo dicesse.
//
// Qui si prova la parte che si può provare senza browser: il ramo che TOGLIE.
// Tocca quattro proprietà e nient'altro, quindi basta una casella finta. La
// parte che ha bisogno di un canvas — che sullo schermo il testo torni a due
// righe — la misura `e2e/smoke-forme-testo.mjs` contando i pixel dipinti.
// ─────────────────────────────────────────────────────────────────────────────
const cassettaFinta = (larghezza: number, rigaPiuLunga: number) => {
  const o = {
    width: larghezza,
    textLines: ["una riga sola"],
    dirty: false,
    calcTextWidth: () => rigaPiuLunga,
    initDimensions: () => {},
    set(valori: Record<string, unknown>) {
      Object.assign(o, valori);
      return o;
    },
  } as unknown as Record<string, unknown> & { width: number };
  return o;
};

describe("togliendo la forma il riquadro torna com'era (voce 189)", () => {
  test("la larghezza vera viene rimessa, e la memoria si svuota", () => {
    const t = cassettaFinta(330, 330);
    t.textWidthBeforeShape = 180;
    applyTextShape(t as never, "onda", 0);
    assert.equal(t.width, 180, "il riquadro doveva tornare a 180");
    assert.equal(t.textWidthBeforeShape, undefined, "e la memoria doveva svuotarsi");
  });

  // ⚠️ CONTROLLO POSITIVO. Se questa passasse per caso, la riga sopra non
  // proverebbe niente: qui la larghezza NON deve tornare indietro.
  test("ma se il riquadro è stato ridimensionato a mano, comanda la persona", () => {
    const t = cassettaFinta(500, 330);
    t.textWidthBeforeShape = 180;
    applyTextShape(t as never, "onda", 0);
    assert.equal(t.width, 500, "un riquadro spostato a mano non si rimette da solo");
    assert.equal(t.textWidthBeforeShape, undefined, "ma la memoria si svuota lo stesso");
  });

  test("senza memoria non si inventa niente", () => {
    const t = cassettaFinta(330, 330);
    applyTextShape(t as never, "onda", 0);
    assert.equal(t.width, 330, "nessuna memoria: la larghezza resta quella che è");
  });

  test("e il tracciato viene tolto in ogni caso", () => {
    const t = cassettaFinta(330, 330);
    t.path = { finto: true };
    applyTextShape(t as never, "onda", 0);
    assert.equal(t.path, undefined, "senza intensità il testo deve tornare dritto");
  });
});


// ── Le ANTEPRIME «Aa» delle trame (22/8) ────────────────────────────────────
// Il difetto che questa prova chiude: le quattro trame chiedevano la tinta a
// `currentColor` e nella STESSA regola scrivevano `color: "transparent"`. Ma
// `currentColor` E' il valore calcolato di `color` su quell'elemento, quindi
// valeva `transparent`: il gradiente dipingeva trasparente dentro lettere
// trasparenti. Misurato in Chromium su un riquadro 120x60: **zero** pixel su
// 7.200, tutte e quattro, senza un errore in console.
//
// ⚠️ Perche' la prova sta qui e non in un browser: il difetto NON e' nel
// disegno, e' nella regola — due proprieta' che si annullano a vicenda. Si
// legge dai dati, e leggerla dai dati costa un millesimo di un editor aperto.
// La conferma in browser c'e' stata (0 → 45..94 pixel dipinti sulle quattro),
// ma non e' lei a fare la guardia: e' questa riga.
describe("le anteprime delle trame dipingono davvero", () => {
  for (const { value } of TEXT_TEXTURES) {
    test(`«${value}»: la tinta non si annulla da sola`, () => {
      const stile = ANTEPRIME_EFFETTI[value]?.testo as
        | Record<string, string | undefined>
        | undefined;
      assert.ok(stile, `${value}: manca l'anteprima nel catalogo`);
      const sfondo = String(stile!.background ?? "");
      assert.ok(
        sfondo.includes("currentColor"),
        `${value}: l'anteprima non usa piu' currentColor — «${sfondo}»`,
      );
      // ⚠️ IL CONTROLLO CHE CONTA: con `currentColor` nel gradiente, svuotare
      // `color` svuota anche il gradiente. Si svuota il riempimento del
      // glifo, che lascia `color` intatto.
      assert.notEqual(
        stile!.color,
        "transparent",
        `${value}: color trasparente insieme a currentColor = riquadro vuoto`,
      );
      assert.equal(
        stile!.WebkitTextFillColor,
        "transparent",
        `${value}: senza -webkit-text-fill-color il glifo copre la trama`,
      );
      assert.equal(
        stile!.backgroundClip ?? stile!.WebkitBackgroundClip,
        "text",
        `${value}: senza background-clip:text la trama esce dalle lettere`,
      );
    });
  }

  test("«gradiente» resta com'e': le sue tinte sono scritte a mano", () => {
    // Controllo negativo della sezione. Se un domani qualcuno «uniformasse»
    // anche questa voce, la prova sopra continuerebbe a passare e nessuno si
    // accorgerebbe che il caso sano e quello malato sono stati confusi.
    const g = ANTEPRIME_EFFETTI.gradiente?.testo as Record<string, string>;
    assert.ok(!String(g.background).includes("currentColor"));
    assert.equal(g.color, "transparent");
  });
});
