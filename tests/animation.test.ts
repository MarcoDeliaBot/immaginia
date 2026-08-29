import assert from "node:assert/strict";
import test from "node:test";

import {
  DEFAULT_PAGE_SECONDS,
  defaultAnimation,
  easeOut,
  effectState,
  frameTimes,
  locate,
  loopState,
  objectStateAt,
  totalSeconds,
  type ObjectAnimation,
  type PageAnimation,
  statoSenzaMovimento,
} from "../src/features/editor/utils/animation";

const anim = (over: Partial<ObjectAnimation> = {}): ObjectAnimation => ({
  ...defaultAnimation("o1"),
  ...over,
});

test("un elemento senza animazioni è visibile e fermo, sempre", () => {
  const a = anim();
  for (const t of [0, 1, 2, 3.9]) {
    assert.deepEqual(objectStateAt(a, t, 4), { opacity: 1, dx: 0, dy: 0, scale: 1, angle: 0 });
  }
});

test("prima del ritardo l'elemento NON si vede: altrimenti il ritardo non serve", () => {
  const a = anim({ entry: "dissolvenza", delay: 2, duration: 0.6 });
  assert.equal(objectStateAt(a, 0, 6).opacity, 0);
  assert.equal(objectStateAt(a, 1.9, 6).opacity, 0);
  assert.ok(objectStateAt(a, 2.3, 6).opacity > 0);
});

test("un ritardo senza entrata non fa sparire l'elemento", () => {
  // Il caso che il controllo «prima del ritardo → invisibile» rovinerebbe se
  // fosse scritto senza pensarci: nessuna animazione, ma un ritardo rimasto.
  const a = anim({ entry: "nessuna", delay: 3 });
  assert.equal(objectStateAt(a, 0, 6).opacity, 1);
});

test("l'entrata arriva a regime, e ci resta", () => {
  const a = anim({ entry: "dissolvenza", delay: 0, duration: 1 });
  assert.equal(objectStateAt(a, 0, 8).opacity, 0);
  assert.equal(objectStateAt(a, 1.0001, 8).opacity, 1);
  assert.equal(objectStateAt(a, 5, 8).opacity, 1);
});

test("l'uscita finisce esattamente alla fine della pagina", () => {
  const a = anim({ exit: "dissolvenza", duration: 1 });
  assert.equal(objectStateAt(a, 3, 4).opacity, 1);
  assert.ok(objectStateAt(a, 3.5, 4).opacity < 1);
  assert.ok(objectStateAt(a, 4, 4).opacity < 0.01);
});

test("se entrata e uscita si accavallano vince l'uscita", () => {
  // Basta accorciare la pagina dopo aver impostato le animazioni. Se vincesse
  // l'entrata, l'elemento resterebbe impresso sulla pagina successiva.
  const a = anim({ entry: "dissolvenza", exit: "dissolvenza", delay: 0, duration: 2 });
  assert.ok(objectStateAt(a, 1.9, 2).opacity < 0.5, "a fine pagina sta sparendo, non entrando");
});

test("una pagina più corta della durata non produce NaN né tempi negativi", () => {
  const a = anim({ exit: "dissolvenza", duration: 5 });
  const s = objectStateAt(a, 0.5, 1);
  assert.ok(Number.isFinite(s.opacity) && s.opacity >= 0 && s.opacity <= 1);
});

test("gli scorrimenti si muovono nel verso giusto", () => {
  // «scorri-su» entra DA sotto: a metà entrata è ancora spostato in giù.
  assert.ok(effectState("scorri-su", 0.2, "entra").dy > 0);
  assert.ok(effectState("scorri-giu", 0.2, "entra").dy < 0);
  assert.ok(effectState("scorri-sinistra", 0.2, "entra").dx > 0);
  assert.ok(effectState("scorri-destra", 0.2, "entra").dx < 0);
  // e a fine entrata sono tutti a posto
  for (const k of ["scorri-su", "scorri-giu", "scorri-sinistra", "scorri-destra"] as const) {
    const s = effectState(k, 1, "entra");
    assert.ok(Math.abs(s.dx) < 1e-9 && Math.abs(s.dy) < 1e-9, `${k} non arriva a posto`);
  }
});

test("«ingrandisci» non nasce da un punto: sembrerebbe un difetto di disegno", () => {
  assert.equal(effectState("ingrandisci", 0, "entra").scale, 0.6);
  assert.equal(effectState("ingrandisci", 1, "entra").scale, 1);
});

test("il movimento è ammorbidito, non lineare", () => {
  // A metà tempo un'animazione ease-out è già oltre metà strada: è ciò che la
  // fa sembrare naturale invece che meccanica.
  assert.ok(easeOut(0.5) > 0.7);
  assert.equal(easeOut(0), 0);
  assert.equal(easeOut(1), 1);
});

test("il ciclo non si ferma durante entrata e uscita", () => {
  // Un elemento che pulsa e smette di pulsare mentre esce sembra bloccato.
  const a = anim({ entry: "dissolvenza", loop: "pulsa", duration: 1 });
  const durante = objectStateAt(a, 0.4, 6);
  assert.notEqual(durante.scale, 1, "il ciclo deve contribuire anche durante l'entrata");
});

test("un ciclo «nessuno» non contribuisce niente", () => {
  assert.deepEqual(loopState("nessuno", 1.2), {});
});

test("la durata totale somma le pagine, e una pagina a zero vale il predefinito", () => {
  const pagine: PageAnimation[] = [
    { seconds: 3, objects: [] },
    { seconds: 0, objects: [] },
  ];
  assert.equal(totalSeconds(pagine), 3 + DEFAULT_PAGE_SECONDS);
});

test("locate trova la pagina giusta e il punto dentro quella pagina", () => {
  const pagine: PageAnimation[] = [
    { seconds: 2, objects: [] },
    { seconds: 3, objects: [] },
  ];
  assert.deepEqual(locate(pagine, 0), { index: 0, local: 0 });
  assert.deepEqual(locate(pagine, 1.5), { index: 0, local: 1.5 });
  assert.deepEqual(locate(pagine, 2), { index: 1, local: 0 });
  assert.deepEqual(locate(pagine, 4.5), { index: 1, local: 2.5 });
});

test("oltre la fine si resta sull'ultimo fotogramma, non nel vuoto", () => {
  const pagine: PageAnimation[] = [{ seconds: 2, objects: [] }];
  assert.deepEqual(locate(pagine, 99), { index: 0, local: 2 });
  assert.equal(locate([], 1), null);
});

test("i fotogrammi includono l'ULTIMO istante", () => {
  // Con `t < totale` un filmato da 2 s a 25 fps finirebbe a 1,96 s, tagliando
  // la coda dell'ultima dissolvenza.
  const t = frameTimes(2, 25);
  assert.equal(t.length, 51);
  assert.equal(t[0], 0);
  assert.equal(t[t.length - 1], 2);
});

test("frameTimes regge numeri impossibili senza produrre elenchi infiniti", () => {
  assert.deepEqual(frameTimes(0, 25), []);
  assert.deepEqual(frameTimes(-3, 25), []);
  assert.equal(frameTimes(1, 0).length, 26); // fps non valido → 25
  assert.ok(frameTimes(1, 1000).length <= 61, "il frame rate è limitato a 60");
});

test("gli istanti non dipendono dal frame rate scelto oggi", () => {
  // È la riga che rende reversibile la scelta del codificatore: lo stesso
  // documento reso a 12 o a 50 fps deve dare gli stessi ESTREMI.
  const a = frameTimes(4, 12);
  const b = frameTimes(4, 50);
  assert.equal(a[0], b[0]);
  assert.equal(a[a.length - 1], b[b.length - 1]);
});

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 239 — il rimbalzo e il rispetto di chi chiede meno movimento.
// ─────────────────────────────────────────────────────────────────────────────
test("voce 239 — il rimbalzo supera il punto d'arrivo a metà corsa e ci rientra", () => {
  const meta = effectState("rimbalzo", 0.7, "entra");
  const fine = effectState("rimbalzo", 1, "entra");
  assert.ok((meta.scale ?? 1) > 1, "a metà supera 1 (" + meta.scale + ")");
  assert.equal(fine.scale, 1, "alla fine è a posto");
  assert.equal(fine.opacity, 1);
});

test("voce 239 — il rimbalzo non parte da un punto", () => {
  const inizio = effectState("rimbalzo", 0, "entra");
  assert.ok((inizio.scale ?? 0) > 0.05);
});

test("voce 239 — lo stato senza movimento tiene la dissolvenza e toglie il resto", () => {
  const s = statoSenzaMovimento({ opacity: 0.4, dx: 0.8, dy: -0.5, scale: 1.3, angle: 12 });
  assert.equal(s.opacity, 0.4);
  assert.equal(s.dx, 0);
  assert.equal(s.dy, 0);
  assert.equal(s.scale, 1);
  assert.equal(s.angle, 0);
});
