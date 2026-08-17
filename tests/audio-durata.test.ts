import assert from "node:assert/strict";
import test from "node:test";

import {
  MIN_DURATA_AUDIO,
  daMusicaLegacy,
  durataTraccia,
  filtroUscita,
  fineTraccia,
  formatoSuona,
  nuovaTraccia,
  serveAvvisoFormato,
  spostaTraccia,
  tagliaBordo,
  volumeA,
} from "../src/features/durata/audio";

const traccia = (sovrascritture: Partial<ReturnType<typeof nuovaTraccia>> = {}) => ({
  ...nuovaTraccia("asset-1", "canzone.mp3"),
  trimOut: 30,
  ...sovrascritture,
});

test("160: la traccia nuova nasce dal via, tutto il file, volume 0.8", () => {
  const t = nuovaTraccia("a1", "canzone.mp3");
  assert.equal(t.start, 0);
  assert.equal(t.trimIn, 0);
  assert.equal(t.trimOut, 0, "durata non ancora letta: zero, non un'ipotesi");
  assert.equal(durataTraccia(t), 0);
  assert.equal(t.volume, 0.8);
  assert.equal(t.fadeIn, 0);
  assert.equal(t.fadeOut, 0);
});

test("160: il taglio delle estremità — il bordo di inizio sposta contenuto e ora", () => {
  const t = traccia({ start: 5 });
  const accorciata = tagliaBordo(t, "inizio", 3, 30);
  assert.equal(accorciata.start, 8);
  assert.equal(accorciata.trimIn, 3, "tre secondi di canzone saltati: il contenuto resta quello che era");
  const allargata = tagliaBordo(t, "inizio", -2, 30);
  assert.equal(allargata.start, 5, "trimIn era già zero: non si torna prima dell'inizio del file");
  assert.equal(allargata.trimIn, 0);
});

test("160: il taglio non scende sotto il minimo afferrabile", () => {
  const t = traccia({ trimOut: 10 });
  const strozzata = tagliaBordo(t, "fine", -9.95, 30);
  assert.ok(
    (strozzata.trimOut ?? 0) - t.trimIn >= MIN_DURATA_AUDIO - 1e-9,
    "resta sempre almeno MIN_DURATA_AUDIO",
  );
});

test("160: il bordo di fine taglia dalla fine, il resto non si tocca", () => {
  const t = traccia({ start: 2, trimOut: 30 });
  // trascinare a sinistra di 5 secondi ACCORCIA la coda
  const accorciata = tagliaBordo(t, "fine", -5, 30);
  assert.equal(accorciata.trimOut, 25);
  assert.equal(accorciata.start, undefined, "il punto d'inizio non cambia tagliando la coda");
  // e trascinare a destra non oltrepassa la fine della sorgente
  const allargata = tagliaBordo({ ...t, ...accorciata }, "fine", 99, 30);
  assert.equal(allargata.trimOut, 30, "il taglio non si allunga oltre il file");
});

test("160: il punto d'inizio si sposta sulla timeline, senza uscire", () => {
  const t = traccia({ start: 4, trimOut: 10 });
  assert.deepEqual(spostaTraccia(t, 3, 40), { start: 7 });
  assert.deepEqual(spostaTraccia(t, -10, 40), { start: 0 });
  assert.deepEqual(spostaTraccia(t, 100, 40), { start: 40 });
});

test("160: il volume segue le dissolvenze — e fuori dal tempo è ZERO", () => {
  const t = traccia({ start: 10, trimOut: 30, volume: 0.8, fadeIn: 2, fadeOut: 4 });
  assert.equal(volumeA(t, 9.9), 0, "prima dell'inizio non suona");
  assert.equal(volumeA(t, 10), 0, "al primo istante della dissolvenza il guadagno è ancora zero");
  assert.ok(Math.abs(volumeA(t, 11) - 0.4) < 1e-9, "a metà entrata il volume è a metà");
  assert.equal(volumeA(t, 20), 0.8, "in mezzo, senza dissolvenze attive, il volume è quello scelto");
  assert.ok(Math.abs(volumeA(t, 38) - 0.4) < 1e-9, "a metà uscita il volume è a metà");
  assert.equal(volumeA(t, 40), 0, "dopo la fine la coda non suona");
  assert.equal(volumeA(t, 40.1), 0);
});

test("160: il filtro di uscita cuoce taglio, ritardo, volume e dissolvenze", () => {
  const integra = traccia({ trimOut: 0, volume: 1 });
  const semplice = filtroUscita(integra, 1);
  assert.equal(semplice, `[1:a][a${integra.id}]`, "un file integro senza ritardi né dissolvenze non ha filtri");
  const completa = filtroUscita(
    traccia({ start: 4, trimIn: 2, trimOut: 12, volume: 0.5, fadeIn: 1, fadeOut: 3 }),
    1,
  );
  assert.ok(completa.startsWith("[1:a]atrim=2.000:12.000,asetpts=N/SR/TB,adelay=4000|4000,volume=0.50"));
  assert.ok(completa.includes("afade=t=in:st=0:d=1.000"), "l'entrata parte dal via del pezzo, non della sorgente");
  assert.ok(completa.includes("afade=t=out:st=7.000:d=3.000"), "dieci secondi di pezzo meno tre di uscita: l'uscita comincia a sette");
  assert.ok(completa.endsWith("]"));
});

test("160: il filtro è deterministico — stesso stato, stessa riga", () => {
  const t = traccia({ start: 1.5, trimIn: 0.5, trimOut: 9.5, volume: 0.7, fadeIn: 0.5, fadeOut: 1 });
  assert.equal(filtroUscita(t, 2), filtroUscita(t, 2));
});

test("160: il formato che non suona si dice PRIMA, e solo se c'è dell'audio", () => {
  assert.equal(formatoSuona("mp4"), true);
  assert.equal(formatoSuona("webm"), true);
  assert.equal(formatoSuona("gif"), false, "una GIF non ha audio: è un formato che non suona");
  assert.equal(formatoSuona("png"), false);
  assert.equal(serveAvvisoFormato("gif", 1), true);
  assert.equal(serveAvvisoFormato("gif", 0), false, "senza audio il formato muto non è un problema");
  assert.equal(serveAvvisoFormato("mp4", 3), false);
});

test("160: la musica di una volta sola diventa una traccia, senza perdere niente", () => {
  const t = daMusicaLegacy({ assetId: "mus-1", name: "vecchia.mp3", volume: 0.6 });
  assert.ok(t);
  assert.equal(t!.assetId, "mus-1");
  assert.equal(t!.name, "vecchia.mp3");
  assert.equal(t!.volume, 0.6);
  assert.equal(t!.start, 0);
  assert.equal(durataTraccia(t!), 0, "la durata vera la guarisce la pagina appena legge il file");
  assert.equal(daMusicaLegacy(null), null);
  const clampa = daMusicaLegacy({ assetId: "x", name: "x", volume: 5 });
  assert.equal(clampa!.volume, 1, "il volume legacy fuori scala si clampa, non si copia");
});

test("160: fine e durata stanno d'accordo con start e trim", () => {
  const t = traccia({ start: 3, trimIn: 5, trimOut: 25 });
  assert.equal(durataTraccia(t), 20);
  assert.equal(fineTraccia(t), 23);
});
