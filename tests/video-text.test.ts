import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  animationAt,
  hitTest,
  layoutText,
  overlayVisibleAt,
  wrapLines,
  type MeasureText,
} from "../src/features/video/text-layout";
import {
  canRedo,
  canUndo,
  initHistory,
  pushHistory,
  redo,
  undo,
} from "../src/features/video/history";
import {
  VIDEO_FORMATS,
  clamp01,
  newProject,
  newTextOverlay,
  projectDuration,
} from "../src/features/video/types";

// ─────────────────────────────────────────────────────────────────────────────
// «Gli elementi testuali non possono essere posizionati liberamente nella parte
// inferiore del video» (Marco).
//
// Il modello vecchio aveva `captionPos: "top" | "center" | "bottom"`: tre
// posizioni, e il testo apparteneva alla clip. Non c'era nessun posto dove
// scrivere una coordinata, quindi il difetto non era correggibile
// nell'interfaccia — andava cambiato il modello.
//
// Queste prove misurano i PIXEL calcolati, non l'aspetto: sono le stesse
// coordinate che l'anteprima e l'esportazione useranno per disegnare.
// ─────────────────────────────────────────────────────────────────────────────

/** Misura finta ma proporzionata: in Node non c'è `ctx.measureText`. */
const measure: MeasureText = (text, fontPx) => text.length * fontPx * 0.5;

describe("un testo si posiziona dove vuole l'utente", () => {
  it("in fondo al video, che era esattamente il caso impossibile", () => {
    const o = newTextOverlay({ text: "In basso", x: 0.5, y: 0.92, start: 0, end: 5 });
    const { width: W, height: H } = VIDEO_FORMATS["16:9"];
    const l = layoutText(o, W, H, 1, measure);

    assert.ok(
      l.box.y > H * 0.8,
      `il blocco deve stare nel quinto inferiore del fotogramma (y=${l.box.y}, H=${H})`,
    );
    assert.ok(l.box.y + l.box.height <= H, "e non deve uscire dal fotogramma");
  });

  it("in qualunque punto, non su tre posizioni predefinite", () => {
    const { width: W, height: H } = VIDEO_FORMATS["16:9"];
    const punti = [
      { x: 0.08, y: 0.1 },
      { x: 0.5, y: 0.5 },
      { x: 0.9, y: 0.97 },
      { x: 0.22, y: 0.66 },
    ];
    const centri = punti.map((p) => {
      const l = layoutText(newTextOverlay({ text: "x", ...p }), W, H, 0, measure);
      return { cx: l.box.x + l.box.width / 2, cy: l.box.y + l.box.height / 2 };
    });
    // Ogni punto chiesto produce un centro diverso: se il modello collassasse
    // di nuovo su poche posizioni, due di questi coinciderebbero.
    const unici = new Set(centri.map((c) => `${Math.round(c.cx)}:${Math.round(c.cy)}`));
    assert.equal(unici.size, punti.length, "ogni posizione chiesta è distinta");
    // E il centro corrisponde davvero a quello chiesto.
    punti.forEach((p, i) => {
      assert.ok(Math.abs(centri[i].cx - p.x * W) < 1, `x rispettata (${p.x})`);
      assert.ok(Math.abs(centri[i].cy - p.y * H) < 1, `y rispettata (${p.y})`);
    });
  });

  it("il trascinamento non può spingerlo fuori dal fotogramma", () => {
    assert.equal(clamp01(-0.4), 0);
    assert.equal(clamp01(1.7), 1);
    assert.equal(clamp01(0.33), 0.33);
  });
});

describe("anteprima ed esportazione mettono il testo nello stesso punto", () => {
  it("la posizione relativa non cambia con la risoluzione", () => {
    // È il requisito «deve corrispondere esattamente nell'anteprima e
    // nell'esportazione». L'anteprima disegna piccolo, l'export a piena
    // risoluzione: se il calcolo fosse in pixel assoluti, divergerebbero.
    const o = newTextOverlay({ text: "Titolo del video", x: 0.5, y: 0.88 });
    const anteprima = layoutText(o, 640, 360, 1, measure);
    const esporto = layoutText(o, 1920, 1080, 1, measure);

    const relA = {
      x: (anteprima.box.x + anteprima.box.width / 2) / 640,
      y: (anteprima.box.y + anteprima.box.height / 2) / 360,
    };
    const relE = {
      x: (esporto.box.x + esporto.box.width / 2) / 1920,
      y: (esporto.box.y + esporto.box.height / 2) / 1080,
    };
    assert.ok(Math.abs(relA.x - relE.x) < 0.002, `x coincide (${relA.x} vs ${relE.x})`);
    assert.ok(Math.abs(relA.y - relE.y) < 0.002, `y coincide (${relA.y} vs ${relE.y})`);
  });

  it("il corpo del testo scala col fotogramma invece di restare fisso", () => {
    const o = newTextOverlay({ fontSize: 0.075 });
    assert.equal(layoutText(o, 640, 360, 0, measure).fontPx, 0.075 * 360);
    assert.equal(layoutText(o, 1920, 1080, 0, measure).fontPx, 0.075 * 1080);
  });
});

describe("cambiare formato non sposta il testo", () => {
  it("da 16:9 a 9:16 resta in basso, non finisce a metà o fuori", () => {
    const o = newTextOverlay({ text: "In basso", x: 0.5, y: 0.9 });
    const orizz = VIDEO_FORMATS["16:9"];
    const vert = VIDEO_FORMATS["9:16"];

    const a = layoutText(o, orizz.width, orizz.height, 1, measure);
    const b = layoutText(o, vert.width, vert.height, 1, measure);

    const relA = (a.box.y + a.box.height / 2) / orizz.height;
    const relB = (b.box.y + b.box.height / 2) / vert.height;
    assert.ok(Math.abs(relA - relB) < 0.01, "resta alla stessa altezza relativa");
    assert.ok(relB > 0.8, "e quell'altezza è ancora «in basso»");
    assert.ok(b.box.y + b.box.height <= vert.height, "senza uscire dal fotogramma");
  });

  it("vale per tutti e quattro i formati richiesti", () => {
    const o = newTextOverlay({ x: 0.5, y: 0.9 });
    for (const f of Object.values(VIDEO_FORMATS)) {
      const l = layoutText(o, f.width, f.height, 1, measure);
      const rel = (l.box.y + l.box.height / 2) / f.height;
      assert.ok(
        Math.abs(rel - 0.9) < 0.01,
        `${f.id}: il testo resta a 0.9 dell'altezza (${rel.toFixed(3)})`,
      );
    }
  });
});

describe("a capo automatico", () => {
  it("spezza sulla larghezza massima e non a metà parola", () => {
    const righe = wrapLines(
      "una frase abbastanza lunga da dover andare a capo",
      200,
      20,
      700,
      "sans",
      measure,
    );
    assert.ok(righe.length > 1, "va a capo");
    assert.ok(
      righe.every((r) => !r.startsWith(" ") && !r.endsWith(" ")),
      "nessuna riga con spazi ai bordi",
    );
    assert.equal(
      righe.join(" ").replace(/\s+/g, " "),
      "una frase abbastanza lunga da dover andare a capo",
      "nessuna parola persa o spezzata",
    );
  });

  it("rispetta gli a capo scritti a mano", () => {
    const righe = wrapLines("prima\nseconda", 100000, 20, 700, "sans", measure);
    assert.deepEqual(righe, ["prima", "seconda"]);
  });

  it("un testo vuoto non fa cadere il calcolo", () => {
    assert.deepEqual(wrapLines("", 100, 20, 700, "sans", measure), [""]);
  });
});

describe("comparsa e animazione", () => {
  it("il testo esiste solo nel suo intervallo", () => {
    const o = newTextOverlay({ start: 2, end: 4 });
    assert.equal(overlayVisibleAt(o, 1.9), false);
    assert.equal(overlayVisibleAt(o, 3), true);
    assert.equal(overlayVisibleAt(o, 4.1), false);
  });

  it("«nessuna» non tocca l'opacità scelta", () => {
    const o = newTextOverlay({ animation: "none", opacity: 0.6, start: 0, end: 3 });
    assert.equal(animationAt(o, 0, 1080).alpha, 0.6);
  });

  it("la dissolvenza parte da zero e arriva a regime", () => {
    const o = newTextOverlay({ animation: "fade", start: 0, end: 5, opacity: 1 });
    assert.equal(animationAt(o, 0, 1080).alpha, 0);
    assert.ok(animationAt(o, 1, 1080).alpha > 0.99, "a regime è piena");
    assert.ok(animationAt(o, 5, 1080).alpha < 0.01, "e si spegne uscendo");
  });

  it("su un testo brevissimo ingresso e uscita non si accavallano", () => {
    // Con una rampa fissa, un testo da 0,2s avrebbe entrata e uscita
    // sovrapposte e non diventerebbe mai pienamente visibile.
    const o = newTextOverlay({ animation: "fade", start: 0, end: 0.2 });
    const meta = animationAt(o, 0.1, 1080);
    assert.ok(meta.alpha > 0.9, `a metà è visibile (${meta.alpha.toFixed(2)})`);
  });

  it("«rise» muove il testo, «pop» lo scala", () => {
    const rise = newTextOverlay({ animation: "rise", start: 0, end: 5 });
    assert.notEqual(animationAt(rise, 0.05, 1080).offsetY, 0);
    const pop = newTextOverlay({ animation: "pop", start: 0, end: 5 });
    assert.ok(animationAt(pop, 0.05, 1080).scale < 1);
  });
});

describe("afferrare un testo col mouse", () => {
  it("il clic dentro il riquadro lo prende, quello lontano no", () => {
    const o = newTextOverlay({ text: "Ciao", x: 0.5, y: 0.5 });
    const W = 1920;
    const H = 1080;
    const l = layoutText(o, W, H, 1, measure);
    assert.equal(hitTest(l, W, H, W / 2, H / 2), true, "al centro del testo");
    assert.equal(hitTest(l, W, H, 20, 20), false, "in un angolo lontano");
  });
});

describe("annulla e ripeti", () => {
  const conNome = (n: string) => ({ ...newProject(n), id: "fisso" });

  it("all'inizio non c'è niente da annullare", () => {
    const h = initHistory(conNome("a"));
    assert.equal(canUndo(h), false);
    assert.equal(canRedo(h), false);
  });

  it("annulla riporta lo stato precedente, ripeti lo rifà", () => {
    let h = initHistory(conNome("a"));
    h = pushHistory(h, conNome("b"));
    assert.equal(canUndo(h), true);

    const indietro = undo(h);
    assert.ok(indietro);
    assert.equal(indietro.project.name, "a");
    assert.equal(canRedo(indietro.state), true);

    const avanti = redo(indietro.state);
    assert.ok(avanti);
    assert.equal(avanti.project.name, "b");
  });

  it("uno stato identico non occupa un passo", () => {
    let h = initHistory(conNome("a"));
    h = pushHistory(h, conNome("a"));
    assert.equal(canUndo(h), false, "niente è cambiato, niente da annullare");
  });

  it("un trascinamento resta UN solo annulla", () => {
    // Senza accorpamento servirebbero decine di pressioni per tornare indietro
    // di un movimento del mouse: annulla smetterebbe di essere utile.
    let h = initHistory(conNome("a"));
    h = pushHistory(h, conNome("passo"));
    const passiPrima = h.past.length;
    for (let i = 0; i < 30; i++) {
      h = pushHistory(h, conNome("trascino-" + i), "gesto:xy");
    }
    assert.equal(
      h.past.length,
      passiPrima + 1,
      "trenta movimenti = UN passo nuovo (il punto di ritorno prima del gesto)",
    );
  });

  it("un gesto non inghiotte l'azione che lo precede", () => {
    // Difetto vero, trovato dalla prova in browser: il primo movimento del
    // trascinamento sostituiva il passo «testo aggiunto», e annullare
    // cancellava il testo invece di rimetterlo dov'era.
    let h = initHistory(conNome("vuoto"));
    h = pushHistory(h, conNome("aggiunto"));
    h = pushHistory(h, conNome("spostato-1"), "gesto:xy");
    h = pushHistory(h, conNome("spostato-2"), "gesto:xy");

    const primo = undo(h);
    assert.ok(primo);
    assert.equal(primo.project.name, "aggiunto", "annulla torna alla posizione di prima");
    const secondo = undo(primo.state);
    assert.ok(secondo);
    assert.equal(secondo.project.name, "vuoto", "e solo il secondo toglie il testo");
  });

  it("due gesti diversi non si fondono fra loro", () => {
    let h = initHistory(conNome("a"));
    h = pushHistory(h, conNome("sposto"), "gesto:xy");
    h = pushHistory(h, conNome("ingrandisco"), "gesto:size");
    assert.equal(h.past.length, 2, "spostare e ridimensionare restano due annulla");
  });

  it("una nuova modifica cancella il ramo futuro", () => {
    let h = initHistory(conNome("a"));
    h = pushHistory(h, conNome("b"));
    const indietro = undo(h);
    assert.ok(indietro);
    assert.equal(canRedo(indietro.state), true);
    const dopo = pushHistory(indietro.state, conNome("c"));
    assert.equal(canRedo(dopo), false, "«b» non si può più ripetere: è una storia abbandonata");
  });

  it("la cronologia non cresce all'infinito", () => {
    let h = initHistory(conNome("0"));
    for (let i = 1; i <= 200; i++) h = pushHistory(h, conNome(String(i)));
    assert.ok(h.past.length <= 60, `limitata (${h.past.length})`);
  });
});

describe("durata del montaggio", () => {
  it("un progetto vuoto dura zero, senza dividere per zero da nessuna parte", () => {
    assert.equal(projectDuration(newProject("vuoto")), 0);
  });
});
