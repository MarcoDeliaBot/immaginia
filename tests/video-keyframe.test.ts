import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  EASING,
  curva,
  espressioneFFmpeg,
  inquadraturaA,
  ordinaKeyframe,
  type Easing,
  type KeyframeInquadratura,
} from "@/features/video/keyframe";
import { INQUADRATURA_PIENA, type Inquadratura } from "@/features/video/inquadratura";

// ─────────────────────────────────────────────────────────────────────────────
// I KEYFRAME (voce 6, la seconda meta').
//
// ── SU COSA, E PERCHE' NON SU «UNA PROPRIETA' QUALSIASI» ──
// I keyframe di questa tranche animano **l'inquadratura**, non un valore
// generico. Cosi' ritaglio e keyframe sono UNA funzione sola (la panoramica e
// lo zoom dentro l'inquadratura) invece di due mezze funzioni, e la superficie
// resta una: lo stesso rettangolo, in istanti diversi.
// Un motore generico «anima qualunque numero» si scrive dopo, quando esistera'
// una seconda proprieta' da animare; scriverlo adesso significherebbe scegliere
// un'astrazione con un solo caso d'uso sotto.
//
// ── LA REGOLA CHE NON SI PUO' ROMPERE ──
// `inquadraturaA(ks, t)` e' una funzione PURA del tempo. L'anteprima la chiama
// a ogni `requestAnimationFrame`, l'esportazione la traduce in un'espressione
// per ffmpeg (misurato il 15/8: questo core accetta `t`, `if`, `min/max` e
// `pow` dentro `crop`, quindi il file si cuoce in una passata sola). Se le due
// strade dessero valori diversi, torneremmo al difetto di sempre.
// ─────────────────────────────────────────────────────────────────────────────

const kf = (t: number, i: Inquadratura, easing: Easing = "lineare"): KeyframeInquadratura => ({
  t,
  v: i,
  easing,
});
const rett = (x: number, y: number, w: number, h: number): Inquadratura => ({ x, y, w, h });

describe("keyframe · ordinamento deterministico", () => {
  it("ordina per istante", () => {
    const ks = [kf(2, INQUADRATURA_PIENA), kf(0, INQUADRATURA_PIENA), kf(1, INQUADRATURA_PIENA)];
    assert.deepEqual(ordinaKeyframe(ks).map((k) => k.t), [0, 1, 2]);
  });

  it("non modifica l'array che riceve", () => {
    // Il modello e' la fonte della verita' per anteprima, timeline ed export.
    // Una funzione che riordina sul posto trasforma un disegno in una modifica
    // del documento, e la cronologia registra un passo che l'utente non ha
    // fatto.
    const ks = [kf(2, INQUADRATURA_PIENA), kf(0, INQUADRATURA_PIENA)];
    const copia = JSON.parse(JSON.stringify(ks));
    ordinaKeyframe(ks);
    assert.deepEqual(ks, copia, "ordinaKeyframe ha modificato l'ingresso");
  });

  it("due keyframe sullo stesso istante: vince l'ultimo, sempre", () => {
    // Succede davvero: si trascina un keyframe su un altro. Se la scelta non e'
    // scritta, l'ordinamento dipende dall'implementazione di `sort` e
    // l'anteprima puo' mostrare un valore e l'export l'altro.
    const a = kf(1, rett(0, 0, 0.5, 0.5));
    const b = kf(1, rett(0.5, 0.5, 0.5, 0.5));
    const out = ordinaKeyframe([a, b]);
    assert.equal(out.length, 1, "i doppioni non sono stati fusi");
    assert.deepEqual(out[0].v, b.v);
  });

  it("lo stesso ingresso da' sempre la stessa uscita", () => {
    const ks = [kf(1, rett(0, 0, 1, 1)), kf(0.5, rett(0, 0, 0.5, 0.5)), kf(0, INQUADRATURA_PIENA)];
    assert.deepEqual(ordinaKeyframe(ks), ordinaKeyframe(ks));
  });
});

describe("keyframe · interpolazione", () => {
  it("nessun keyframe: la proprieta' non e' animata", () => {
    // `null` e non «il fotogramma intero»: chi chiama deve poter distinguere
    // «non animato, usa l'inquadratura fissa» da «animato, e adesso vale tutto
    // il fotogramma». Confonderli cancella il ritaglio statico.
    assert.equal(inquadraturaA([], 0), null);
  });

  it("un solo keyframe: valore costante", () => {
    const uno = rett(0.25, 0, 0.5, 1);
    const ks = [kf(1, uno)];
    assert.deepEqual(inquadraturaA(ks, 0), uno);
    assert.deepEqual(inquadraturaA(ks, 1), uno);
    assert.deepEqual(inquadraturaA(ks, 99), uno);
  });

  it("prima del primo e dopo l'ultimo si TIENE, non si estrapola", () => {
    // Estrapolando, una rampa di zoom continuerebbe oltre l'ultimo keyframe
    // fino a larghezza negativa: ffmpeg rifiuterebbe la riga e il ripiego
    // consegnerebbe la clip intera senza dirlo.
    const ks = [kf(1, rett(0, 0, 1, 1)), kf(2, rett(0.25, 0.25, 0.5, 0.5))];
    assert.deepEqual(inquadraturaA(ks, 0), ks[0].v);
    assert.deepEqual(inquadraturaA(ks, 5), ks[1].v);
  });

  it("a meta' fra due keyframe lineari il valore e' la media esatta", () => {
    const ks = [kf(0, rett(0, 0, 1, 1)), kf(2, rett(0.5, 0.5, 0.5, 0.5), "lineare")];
    const m = inquadraturaA(ks, 1)!;
    assert.ok(Math.abs(m.x - 0.25) < 1e-9, `x=${m.x}`);
    assert.ok(Math.abs(m.w - 0.75) < 1e-9, `w=${m.w}`);
  });

  it("l'easing usato e' quello del keyframe verso cui si va", () => {
    // Va scritto e provato, perche' le due convenzioni (uscente o entrante)
    // sono entrambe difendibili e producono curve diverse. Se anteprima ed
    // export ne scegliessero una ciascuna, il movimento nel file sarebbe
    // leggermente diverso da quello visto — il tipo di difetto che si nota solo
    // affiancando i due video.
    const lineare = [kf(0, rett(0, 0, 1, 1), "lineare"), kf(1, rett(0.5, 0, 0.5, 1), "lineare")];
    const morbido = [kf(0, rett(0, 0, 1, 1), "lineare"), kf(1, rett(0.5, 0, 0.5, 1), "morbido")];
    assert.notDeepEqual(inquadraturaA(lineare, 0.25), inquadraturaA(morbido, 0.25));
    // e il primo keyframe, che non ha «da dove venire», non cambia niente
    const primoDiverso = [kf(0, rett(0, 0, 1, 1), "morbido"), kf(1, rett(0.5, 0, 0.5, 1), "lineare")];
    assert.deepEqual(inquadraturaA(lineare, 0.25), inquadraturaA(primoDiverso, 0.25));
  });

  it("il risultato e' sempre un'inquadratura valida", () => {
    // Interpolare due rettangoli validi puo' comunque uscire dal fotogramma se
    // si interpolano larghezza e posizione separatamente senza ricontrollare.
    const ks = [kf(0, rett(0, 0, 1, 1)), kf(1, rett(0.9, 0.9, 0.1, 0.1))];
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const v = inquadraturaA(ks, t)!;
      assert.ok(v.x >= 0 && v.y >= 0, `negativo a t=${t}: ${JSON.stringify(v)}`);
      assert.ok(v.x + v.w <= 1 + 1e-9, `esce a destra a t=${t}`);
      assert.ok(v.y + v.h <= 1 + 1e-9, `esce in basso a t=${t}`);
    }
  });

  it("e' pura: due chiamate uguali, stesso risultato, ingresso intatto", () => {
    const ks = Object.freeze([kf(0, rett(0, 0, 1, 1)), kf(1, rett(0.5, 0, 0.5, 1))]) as KeyframeInquadratura[];
    assert.deepEqual(inquadraturaA(ks, 0.4), inquadraturaA(ks, 0.4));
  });
});

describe("keyframe · le curve", () => {
  it("sono quattro, non venti", () => {
    // Stessa scelta delle transizioni: un menu con cinquanta voci di cui
    // quarantasei nessuno usera' mai rende difficile trovare le quattro utili.
    assert.deepEqual([...EASING], ["lineare", "morbido", "entra", "esce"]);
  });

  it("ogni curva parte da 0 e arriva a 1", () => {
    // Senza questo, un keyframe non raggiunge il proprio valore: si mette il
    // rettangolo dove lo si vuole e il filmato si ferma poco prima.
    for (const e of EASING) {
      assert.ok(Math.abs(curva(e, 0) - 0) < 1e-9, `${e}(0) = ${curva(e, 0)}`);
      assert.ok(Math.abs(curva(e, 1) - 1) < 1e-9, `${e}(1) = ${curva(e, 1)}`);
    }
  });

  it("nessuna curva torna indietro", () => {
    // Una curva che oltrepassa e rientra (tipo «elastico») produce, su una
    // larghezza, valori fuori dal fotogramma a meta' strada. Fuori da questa
    // tranche.
    for (const e of EASING) {
      let prima = curva(e, 0);
      for (let p = 0.02; p <= 1.0001; p += 0.02) {
        const ora = curva(e, p);
        assert.ok(ora >= prima - 1e-9, `${e} scende fra ${p - 0.02} e ${p}`);
        assert.ok(ora >= -1e-9 && ora <= 1 + 1e-9, `${e}(${p}) = ${ora} fuori da [0,1]`);
        prima = ora;
      }
    }
  });
});

describe("keyframe · la stessa curva finisce nel file", () => {
  it("produce un'espressione `crop` che ffmpeg sa leggere", () => {
    // Misurato il 15/8 sul core self-hostato: `t`, `if(lt(...))`, `min`, `max`
    // e `pow` funzionano dentro `crop`, quindi il movimento si cuoce in una
    // passata sola invece di segmentare il tempo. La forma la fissa questa
    // prova; che ffmpeg la esegua davvero lo dice la prova in browser.
    const ks = [kf(0, rett(0, 0, 0.5, 1)), kf(1, rett(0.5, 0, 0.5, 1), "morbido")];
    const e = espressioneFFmpeg(ks, 1920, 1080);
    assert.ok(e, "nessuna espressione prodotta");
    assert.match(e!, /^crop=w=/, `forma inattesa: ${e}`);
    assert.ok(e!.includes("t"), "l'espressione non dipende dal tempo");
  });

  it("l'espressione vale gli STESSI numeri dell'anteprima agli istanti chiave", () => {
    // Non si puo' valutare un'espressione ffmpeg da qui, ma si puo' pretendere
    // che agli istanti dei keyframe l'espressione contenga i valori esatti che
    // `inquadraturaA` restituisce: e' li' che un errore di conversione
    // frazione→pixel si vedrebbe.
    const ks = [kf(0, rett(0, 0, 0.5, 1)), kf(1, rett(0.5, 0, 0.5, 1))];
    const e = espressioneFFmpeg(ks, 1920, 1080)!;
    const largo = Math.round(inquadraturaA(ks, 0)!.w * 1920);
    assert.ok(
      e.includes(`w=${largo}`) || e.includes(`w=${largo - 1}`) || e.includes(`w=${largo + 1}`),
      `larghezza attesa intorno a ${largo}, espressione: ${e}`,
    );
  });

  it("senza keyframe non c'e' espressione", () => {
    // Il ritaglio FERMO resta `crop=w:h:x:y` costante (piu' economico e gia'
    // provato); l'espressione col tempo si paga solo quando serve.
    assert.equal(espressioneFFmpeg([], 1920, 1080), null);
  });
});
