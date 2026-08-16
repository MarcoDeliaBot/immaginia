import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  INQUADRATURA_PIENA,
  riquadroFotogramma,
  type Inquadratura,
} from "@/features/video/inquadratura";
import {
  inquadraturaA,
  inquadraturaResaA,
  spostaKeyframe,
  type KeyframeInquadratura,
} from "@/features/video/keyframe";
import { ritaglioDi, type ClipFiltrabile } from "@/features/video/catena-filtri";

// ─────────────────────────────────────────────────────────────────────────────
// IL CONFINE DI SCRITTURA, E LA GEOMETRIA CHE NON SI RICORDA (15/8, voce 6).
//
// ── I DUE DIFETTI CHE QUESTE PROVE CHIUDONO ──
// 1) Si potevano AUTORIZZARE keyframe che l'esportazione non sa fare. ffmpeg
//    valuta `x` e `y` a ogni fotogramma ma `w` e `h` una volta sola, in
//    configurazione: lo zoom animato non esiste in `crop`. Il modello lo
//    interpolava, l'esportazione ripiegava sul ritaglio fermo, e fra le due
//    non c'era nessuno a impedire di crearlo. Adesso c'e' UN solo modo di
//    scrivere un'inquadratura su dei keyframe, e quel modo blocca la misura.
// 2) La geometria del fotogramma sul canvas viveva in un `useRef` scritto dal
//    ciclo di disegno. Selezionando una seconda clip senza muovere la testina,
//    quella clip non veniva disegnata, il riferimento restava alla PRIMA, e le
//    maniglie si posizionavano sulla geometria di un'altra clip. Adesso non si
//    ricorda niente: si calcola.
// ─────────────────────────────────────────────────────────────────────────────

const rett = (x: number, y: number, w: number, h: number): Inquadratura => ({ x, y, w, h });
const kf = (
  t: number,
  v: Inquadratura,
  easing: "lineare" | "morbido" = "lineare",
): KeyframeInquadratura => ({ t, v, easing });

const clip = (p: Partial<ClipFiltrabile> = {}): ClipFiltrabile => ({
  kind: "video",
  rotate: 0,
  speed: 1,
  filter: "none",
  fade: false,
  durata: 4,
  sorgente: { larghezza: 1920, altezza: 1080 },
  ...p,
});

describe("autore · la misura non si tocca finche' ci sono keyframe", () => {
  const base = [kf(0, rett(0, 0, 0.5, 1)), kf(2, rett(0.5, 0, 0.5, 1))];

  it("una scrittura che cambia la LARGHEZZA non passa", () => {
    // E' il difetto: il pannello lasciava ridimensionare, l'anteprima animava
    // lo zoom e il file consegnava un ritaglio fermo.
    const dopo = spostaKeyframe(base, 1, rett(0.2, 0, 0.2, 1));
    const posato = dopo.find((k) => Math.abs(k.t - 1) < 1e-6);
    assert.ok(posato, "il keyframe non e' stato posato");
    assert.equal(posato!.v.w, 0.5, `larghezza cambiata: ${posato!.v.w}`);
  });

  it("una scrittura che cambia l'ALTEZZA non passa", () => {
    const dopo = spostaKeyframe(base, 1, rett(0.2, 0.1, 0.5, 0.4));
    const posato = dopo.find((k) => Math.abs(k.t - 1) < 1e-6)!;
    assert.equal(posato.v.h, 1, `altezza cambiata: ${posato.v.h}`);
  });

  it("SPOSTARE invece si puo', ed e' il gesto che resta", () => {
    const dopo = spostaKeyframe(base, 1, rett(0.3, 0, 0.5, 1));
    const posato = dopo.find((k) => Math.abs(k.t - 1) < 1e-6)!;
    assert.equal(posato.v.x, 0.3);
    assert.equal(posato.v.w, 0.5);
  });

  it("spostando fino al bordo il rettangolo si ferma, non si stringe", () => {
    // Stringersi al bordo sarebbe un ridimensionamento mascherato: la misura
    // cambierebbe senza che nessuno l'abbia chiesto, e il file smetterebbe di
    // corrispondere all'anteprima.
    const dopo = spostaKeyframe(base, 1, rett(0.9, 0, 0.5, 1));
    const posato = dopo.find((k) => Math.abs(k.t - 1) < 1e-6)!;
    assert.equal(posato.v.w, 0.5, "la larghezza si e' stretta sul bordo");
    assert.ok(posato.v.x + posato.v.w <= 1 + 1e-9, "esce dal fotogramma");
    assert.equal(posato.v.x, 0.5);
  });

  it("la misura di riferimento e' quella del PRIMO keyframe, sempre", () => {
    // Se fosse quella del keyframe piu' vicino, due scritture consecutive
    // potrebbero far scivolare la misura di poco ogni volta: dopo venti gesti
    // il ritaglio sarebbe un altro e nessuno saprebbe dire quando e' cambiato.
    const dopo = spostaKeyframe(base, 1.5, rett(0.1, 0, 0.9, 1));
    for (const k of dopo) assert.equal(k.v.w, 0.5, `t=${k.t} ha larghezza ${k.v.w}`);
  });

  it("scrivere su un istante che esiste gia' ne conserva la curva", () => {
    const conCurva = [kf(0, rett(0, 0, 0.5, 1)), kf(2, rett(0.5, 0, 0.5, 1), "morbido")];
    const dopo = spostaKeyframe(conCurva, 2, rett(0.4, 0, 0.5, 1));
    assert.equal(dopo.find((k) => Math.abs(k.t - 2) < 1e-6)!.easing, "morbido");
    assert.equal(dopo.length, 2, "e' nato un doppione invece di sostituire");
  });

  it("non modifica l'elenco che riceve", () => {
    const copia = JSON.parse(JSON.stringify(base));
    spostaKeyframe(base, 1, rett(0.3, 0, 0.5, 1));
    assert.deepEqual(base, copia);
  });

  it("senza keyframe non inventa niente", () => {
    // Il ritaglio fermo ha la sua strada: qui non si deve creare un primo
    // keyframe di nascosto, o accendere l'animazione diventerebbe un effetto
    // collaterale del trascinamento.
    assert.deepEqual(spostaKeyframe([], 1, rett(0.3, 0, 0.5, 1)), []);
  });
});

describe("autore · l'anteprima mostra cio' che il file conterra'", () => {
  const zoom = [kf(0, rett(0, 0, 1, 1)), kf(2, rett(0.25, 0.25, 0.5, 0.5))];

  it("il MODELLO continua a interpolare tutto: non mente sui propri dati", () => {
    const m = inquadraturaA(zoom, 1)!;
    assert.ok(Math.abs(m.w - 0.75) < 1e-9, `w=${m.w}`);
  });

  it("ma cio' che si RENDE, se lo zoom non e' esportabile, e' il fermo", () => {
    // ⚠️ E' la regola «l'anteprima non promette quello che il file non
    // consegna». Un progetto scritto a mano puo' contenere keyframe con misure
    // diverse: l'anteprima deve mostrare il ripiego, non lo zoom.
    const reso = inquadraturaResaA(zoom, 1, 1920, 1080)!;
    assert.deepEqual(reso, inquadraturaResaA(zoom, 0, 1920, 1080));
    assert.ok(Math.abs(reso.w - 1) < 1e-9, `w reso = ${reso.w}, atteso il fermo`);
  });

  it("con una panoramica pura, reso e modello coincidono", () => {
    const pan = [kf(0, rett(0, 0, 0.5, 1)), kf(2, rett(0.5, 0, 0.5, 1))];
    assert.deepEqual(inquadraturaResaA(pan, 1, 1920, 1080), inquadraturaA(pan, 1));
  });

  it("senza keyframe non c'e' niente da rendere", () => {
    assert.equal(inquadraturaResaA([], 1, 1920, 1080), null);
  });
});

describe("autore · l'esportazione classifica, non finge", () => {
  it("misure diverse: dichiarato NON esprimibile, e mai «animato»", () => {
    const e = ritaglioDi(
      clip({ keyframes: [kf(0, rett(0, 0, 1, 1)), kf(2, rett(0.25, 0.25, 0.5, 0.5))] }),
    );
    assert.equal(e.esito, "animazione-non-esprimibile");
    assert.notEqual(e.esito, "animato");
    assert.ok(e.filtro === null || /^crop=\d/.test(e.filtro), `ripiego inatteso: ${e.filtro}`);
  });

  it("panoramica pura: «animato», con un'espressione nel tempo", () => {
    const e = ritaglioDi(
      clip({ keyframes: [kf(0, rett(0, 0, 0.5, 1)), kf(2, rett(0.5, 0, 0.5, 1))] }),
    );
    assert.equal(e.esito, "animato");
    assert.match(e.filtro!, /^crop=w=/);
  });

  it("un ritaglio fermo resta «fermo», e non fa scattare nessun avviso", () => {
    const e = ritaglioDi(clip({ inquadratura: rett(0.25, 0, 0.5, 1) }));
    assert.equal(e.esito, "fermo");
  });
});

describe("geometria · il fotogramma sul canvas si calcola, non si ricorda", () => {
  it("un verticale dentro una cornice orizzontale sta in mezzo, con le bande", () => {
    const q = riquadroFotogramma({ larghezza: 1080, altezza: 1920 }, 0, { w: 1920, h: 1080 });
    assert.deepEqual(q, { x: 656.25, y: 0, w: 607.5, h: 1080 });
  });

  it("ruotando di 90° la stessa sorgente riempie la cornice", () => {
    const q = riquadroFotogramma({ larghezza: 1080, altezza: 1920 }, 90, { w: 1920, h: 1080 });
    assert.deepEqual(q, { x: 0, y: 0, w: 1920, h: 1080 });
  });

  it("270° si comporta come 90°, 180° come 0°", () => {
    const s = { larghezza: 1080, altezza: 1920 };
    const c = { w: 1920, h: 1080 };
    assert.deepEqual(riquadroFotogramma(s, 270, c), riquadroFotogramma(s, 90, c));
    assert.deepEqual(riquadroFotogramma(s, 180, c), riquadroFotogramma(s, 0, c));
  });

  it("cambiando formato del progetto cambia il riquadro", () => {
    const s = { larghezza: 1080, altezza: 1920 };
    const orizzontale = riquadroFotogramma(s, 0, { w: 1920, h: 1080 });
    const verticale = riquadroFotogramma(s, 0, { w: 1080, h: 1920 });
    assert.notDeepEqual(orizzontale, verticale);
    assert.deepEqual(verticale, { x: 0, y: 0, w: 1080, h: 1920 });
  });

  it("DUE CLIP DIVERSE DANNO DUE RIQUADRI DIVERSI", () => {
    // ⚠️ E' la prova che riproduce il difetto: prima la geometria stava in un
    // `useRef` scritto solo per la clip DISEGNATA. Selezionando una seconda
    // clip senza muovere la testina, quella non veniva disegnata e le maniglie
    // restavano sulla geometria della prima. Una funzione che dipende solo
    // dalla sorgente non puo' sbagliare clip: non ha memoria da sbagliare.
    const c = { w: 1920, h: 1080 };
    const verticale = riquadroFotogramma({ larghezza: 1080, altezza: 1920 }, 0, c);
    const orizzontale = riquadroFotogramma({ larghezza: 1920, altezza: 1080 }, 0, c);
    assert.notDeepEqual(verticale, orizzontale);
    // Due sorgenti misurate danno sempre un riquadro: se qui arrivasse `null`
    // la prova deve dirlo, non morire su un accesso a proprieta' di nulla.
    if (!verticale || !orizzontale) throw new Error("due sorgenti misurate, nessun riquadro");
    assert.equal(orizzontale.x, 0);
    assert.ok(verticale.x > 0, "il verticale dovrebbe avere bande laterali");
  });

  it("una sorgente non ancora misurata non produce un riquadro finto", () => {
    // Le dimensioni arrivano dai metadati del media: finche' valgono zero, un
    // riquadro «0×0 al centro» farebbe posare le maniglie in un angolo.
    assert.equal(riquadroFotogramma({ larghezza: 0, altezza: 0 }, 0, { w: 1920, h: 1080 }), null);
  });

  it("il fotogramma intero disegnato coincide col riquadro", () => {
    // Il legame fra le due funzioni: quello che il canvas disegna in modalita'
    // inquadratura e quello su cui si posano le maniglie devono essere la
    // stessa cosa, o le maniglie tornano a stare altrove.
    const s = { larghezza: 1920, altezza: 1080 };
    const q = riquadroFotogramma(s, 0, { w: 1080, h: 1920 })!;
    assert.equal(q.w, 1080);
    assert.equal(q.h, 607.5);
    assert.equal(q.y, (1920 - 607.5) / 2);
    assert.ok(INQUADRATURA_PIENA.w === 1);
  });
});
