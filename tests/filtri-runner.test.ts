import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applicaFiltriFuoriThread,
  type CorsaFiltro,
  type DipendenzeFiltro,
  type Risultato,
} from "../src/features/editor/utils/filtri-fuori-thread";

// ─────────────────────────────────────────────────────────────────────────────
// LA CORSA DEI FILTRI FUORI DAL THREAD, PROVATA DETERMINISTICA (voce 95).
//
// Le dipendenze (worker, DOM, frame, stato) sono iniettate, quindi le cose che
// l'audit ha chiesto si provano SENZA un browser:
//  #1 `salva` una volta sola, DOPO installazione + frame, prima di «completata»;
//  #2 un secondo clic mentre si lavora torna «occupato» e NON muta i filtri;
//  #7 se `completa` solleva dopo il salvataggio, lo stato diventa ERRORE, non
//     resta appeso;
//  · un filtro ignoto o un worker in errore: niente installato, niente salvato;
//  · un'immagine rimossa a meta': il suo risultato si chiude, nessun falso
//    completamento.
// ─────────────────────────────────────────────────────────────────────────────

const brightness = () => ({ type: "Brightness", brightness: 0.3, isNeutralState: () => false });
const resizeIgnoto = () => ({ type: "Resize", scaleX: 0.5, isNeutralState: () => false });

const mkStato = (log: string[]) => {
  let inCorso = false;
  const c = { completa: 0, errore: 0, fine: 0 };
  const deps = {
    inCorso: () => inCorso,
    avvia: () => {
      if (inCorso) return false;
      inCorso = true;
      log.push("avvia");
      return true;
    },
    completa: () => { inCorso = false; c.completa++; log.push("completa"); },
    errore: () => { inCorso = false; c.errore++; log.push("errore"); },
    fine: () => { inCorso = false; c.fine++; log.push("fine"); },
  };
  return { deps, c, corso: () => inCorso };
};

const mkImg = () => ({ _originalElement: { fonte: true }, filters: [] as any[] });

const mkRis = (over: Partial<{ close: () => void }> = {}): Risultato => ({
  bitmap: { close: over.close ?? (() => {}) },
  width: 4,
  height: 4,
});

const harness = (over: Partial<DipendenzeFiltro> = {}) => {
  const log: string[] = [];
  const stato = mkStato(log);
  const deps: DipendenzeFiltro = {
    ottieniBitmap: async () => { log.push("bitmap"); return { close() {} } as any; },
    calcola: async () => { log.push("calcola"); return mkRis(); },
    installa: (_i, _ris) => { log.push("installa"); return true; }, // il runner chiude il risultato
    installaNeutro: () => { log.push("neutro"); },
    ancoraSulCanvas: () => true,
    chiudiBitmap: (b) => (b as any)?.close?.(),
    render: () => { log.push("render"); },
    attendiFrame: async () => { log.push("frame"); },
    ...stato.deps,
    ...over,
  };
  return { deps, log, stato };
};

const corsa = (img: any, over: Partial<CorsaFiltro> = {}): CorsaFiltro => ({
  canvas: {} as any,
  ancora: {} as any,
  immagini: [img],
  preparaCatena: () => { img.filters = [brightness()]; },
  messaggio: "elab.generico" as any,
  testoErrore: "errore",
  riprova: () => {},
  salva: async () => {},
  ...over,
});

const tick = () => new Promise((r) => setTimeout(r, 0));

describe("filtri-runner: la corsa completa", () => {
  it("#1 successo: ordine avvia→bitmap→calcola→installa→render→frame→salva→completa, salva UNA volta", async () => {
    const { deps, log, stato } = harness();
    const img = mkImg();
    let salvaN = 0;
    const esito = await applicaFiltriFuoriThread(
      corsa(img, { preparaCatena: () => { log.push("prepara"); img.filters = [brightness()]; }, salva: async () => { log.push("salva"); salvaN++; } }),
      deps,
    );
    assert.equal(esito, "fatto");
    assert.deepEqual(log, ["avvia", "prepara", "bitmap", "calcola", "installa", "render", "frame", "salva", "completa"]);
    assert.equal(salvaN, 1, "salva esattamente una volta");
    assert.equal(stato.c.completa, 1);
    assert.equal(stato.corso(), false, "la fila e' libera dopo il completamento");
  });

  it("#2 rapid-click: il secondo clic torna «occupato» e NON muta i filtri", async () => {
    let rilasciaA: (r: Risultato) => void = () => {};
    const log: string[] = [];
    const stato = mkStato(log);
    const deps: DipendenzeFiltro = {
      ottieniBitmap: async () => ({ close() {} } as any),
      calcola: () => new Promise<Risultato>((res) => { rilasciaA = res; }),
      installa: (_i, _ris) => true, // il runner chiude il risultato
      installaNeutro: () => {},
      ancoraSulCanvas: () => true,
      chiudiBitmap: (b) => (b as any)?.close?.(),
      render: () => {},
      attendiFrame: async () => {},
      ...stato.deps,
    };
    const canvas = {} as any;
    const imgA = mkImg(); const imgB = mkImg();
    let prepA = 0; let prepB = 0;
    const pA = applicaFiltriFuoriThread(corsa(imgA, { canvas, preparaCatena: () => { prepA++; imgA.filters = [brightness()]; } }), deps);
    await tick(); // A raggiunge la `calcola` sospesa
    const eB = await applicaFiltriFuoriThread(corsa(imgB, { canvas, preparaCatena: () => { prepB++; imgB.filters = [brightness()]; } }), deps);
    assert.equal(eB, "occupato");
    assert.equal(prepB, 0, "B non ha toccato i filtri: mutex PRIMA della mutazione");
    assert.deepEqual(imgB.filters, [], "i filtri di B restano vuoti");
    rilasciaA(mkRis());
    assert.equal(await pA, "fatto");
    assert.equal(prepA, 1);
  });

  it("#7 se `completa` solleva dopo il salvataggio → ERRORE, non stato appeso", async () => {
    let salvaN = 0;
    const { deps, stato } = harness({ completa: () => { throw new Error("completa rotta"); } });
    const img = mkImg();
    const esito = await applicaFiltriFuoriThread(corsa(img, { salva: async () => { salvaN++; } }), deps);
    assert.equal(esito, "fallito");
    assert.equal(salvaN, 1, "il salvataggio era gia' avvenuto");
    assert.equal(stato.c.errore, 1, "lo stato diventa errore invece di restare appeso");
    assert.equal(stato.corso(), false);
  });

  it("filtro IGNOTO: niente installato, niente salvato, stato di errore", async () => {
    let salvaN = 0;
    const { deps, log, stato } = harness();
    const img = mkImg();
    const esito = await applicaFiltriFuoriThread(
      corsa(img, { preparaCatena: () => { img.filters = [resizeIgnoto()]; }, salva: async () => { salvaN++; } }),
      deps,
    );
    assert.equal(esito, "fallito");
    assert.ok(!log.includes("installa"), "non si installa niente");
    assert.equal(salvaN, 0, "non si salva");
    assert.equal(stato.c.errore, 1);
  });

  it("worker in ERRORE: niente installato, niente salvato", async () => {
    let salvaN = 0;
    const { deps, log, stato } = harness({ calcola: async () => { throw new Error("worker morto"); } });
    const img = mkImg();
    const esito = await applicaFiltriFuoriThread(corsa(img, { salva: async () => { salvaN++; } }), deps);
    assert.equal(esito, "fallito");
    assert.ok(!log.includes("installa"));
    assert.equal(salvaN, 0);
    assert.equal(stato.c.errore, 1);
  });

  it("STALE: l'immagine rimossa mentre il worker lavora → risultato chiuso, nessun falso completamento", async () => {
    let chiusa = 0;
    let salvaN = 0;
    let n = 0;
    const { deps, stato } = harness({
      // vera al controllo iniziale (FASE 1), falsa all'installazione (FASE 2)
      ancoraSulCanvas: () => { n++; return n <= 1; },
      calcola: async () => mkRis({ close: () => { chiusa++; } }),
    });
    const img = mkImg();
    const esito = await applicaFiltriFuoriThread(corsa(img, { salva: async () => { salvaN++; } }), deps);
    assert.equal(esito, "annullato");
    assert.equal(chiusa, 1, "il risultato sorpassato si chiude");
    assert.equal(salvaN, 0, "niente salvataggio su un annullamento");
    assert.equal(stato.c.fine, 1, "lo stato si spegne, senza «completata»");
    assert.equal(stato.c.completa, 0);
  });

  it("senza immagini o senza canvas → «senza-immagine», niente stato", async () => {
    const { deps } = harness();
    assert.equal(await applicaFiltriFuoriThread(corsa(mkImg(), { immagini: [] }), deps), "senza-immagine");
    assert.equal(await applicaFiltriFuoriThread(corsa(mkImg(), { canvas: null }), deps), "senza-immagine");
  });
});
