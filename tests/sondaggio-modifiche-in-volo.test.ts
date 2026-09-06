import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { describe, it, type TestContext } from "node:test";
import { fabric } from "fabric";
import { attaccaSondaggio } from "../src/features/editor/utils/sondaggio-progetto";
import { daOperazioniProgetto, vistaOggetto } from "../src/features/editor/utils/progetto-collaborativo";
import { installaSerializzazioneTesto } from "../src/features/editor/utils/text-interaction";

const assesta = async () => { for (let i = 0; i < 5; i++) await setImmediate(); };
const differita = () => {
  let risolvi!: () => void;
  const promessa = new Promise<void>((r) => { risolvi = r; });
  return { promessa, risolvi };
};
const rettangolo = (id = "foto") => Object.assign(
  new fabric.Rect({ left: 10, top: 20, width: 100, height: 80, scaleX: 1, fill: "red" }),
  { objectId: id },
);

async function banco(t: TestContext) {
  const oggetto = rettangolo();
  const oggetti: fabric.Object[] = [oggetto];
  const tela = {
    getObjects: () => oggetti,
    add: (o: fabric.Object) => { oggetti.push(o); },
    remove: (o: fabric.Object) => { const i = oggetti.indexOf(o); if (i >= 0) oggetti.splice(i, 1); },
    requestRenderAll() {},
    moveTo() {},
  };
  let pagina: string | null = "p1";
  const registro: any[] = [];
  let seq = 0;
  let orologio!: () => void;
  let pausa: { fase: string; entrata: ReturnType<typeof differita>; uscita: ReturnType<typeof differita> } | null = null;
  let letture = 0;
  const attendi = async (fase: string) => {
    if (pausa?.fase !== fase) return;
    const questa = pausa;
    pausa = null;
    questa.entrata.risolvi();
    await questa.uscita.promessa;
  };
  t.mock.method(globalThis, "setInterval", (callback: () => void) => {
    orologio = callback;
    return 1 as unknown as ReturnType<typeof setInterval>;
  });
  t.mock.method(globalThis, "clearInterval", () => {});
  t.mock.method(globalThis, "fetch", async (url: string, init?: RequestInit) => {
    assert.ok(url.startsWith("/api/collaboration/projects/prova_locale/ops"));
    if (init?.method === "POST") {
      for (const op of JSON.parse(String(init.body)).ops) {
        if (!registro.some((r) => r.id === op.id)) registro.push({ ...op, autore: "u1", seq: ++seq });
      }
      await attendi("POST");
      return { ok: true, status: 200, json: async () => ({ data: {} }) } as Response;
    }
    letture++;
    const after = Number(new URL(url, "https://locale.invalid").searchParams.get("after"));
    const ops = registro.filter((op) => op.seq > after);
    const data = { ops, cursore: seq, presenti: [], me: "u1" };
    await attendi("GET");
    return { ok: true, status: 200, json: async () => { await attendi("JSON"); return { data }; } } as Response;
  });
  const stacca = attaccaSondaggio(tela as unknown as fabric.Canvas, "prova_locale", {
    pagina: () => pagina === null ? null : { attiva: pagina, prima: "p1", pagine: 2 },
  });
  t.after(stacca);
  const giro = async () => { orologio(); await assesta(); };
  await assesta();
  await giro(); // Il secondo giro termina il riscaldamento del motore reale.
  return {
    oggetto, oggetti, tela, registro, giro, stacca,
    get letture() { return letture; },
    pagina: (p: string | null) => { pagina = p; },
    sospendi: (fase: string) => {
      const p = { fase, entrata: differita(), uscita: differita() };
      pausa = p;
      t.after(p.uscita.risolvi);
      return { iniziata: p.entrata.promessa, rilascia: p.uscita.risolvi };
    },
    remoto: (campo: string, valore: unknown, autore = "u2") => {
      registro.push({ id: `remota_${++seq}`, seq, autore, clock: 100 + seq, oggetto: "p::p1::foto", campo, valore });
    },
  };
}

describe("i blocchi temporanei del testo non diventano collaborazione", () => {
  for (const separati of [false, true]) it(`recupera i campi di una vecchia sessione (${separati ? "due lotti" : "un lotto"})`, async (t) => {
    const b = await banco(t);
    Object.assign(b.oggetto, { type: "textbox", editable: true });
    await b.giro();
    b.remoto("selectable", false);
    if (separati) await b.giro();
    b.remoto("hasControls", false);
    await b.giro();
    assert.equal(b.oggetto.selectable, true);
    assert.equal(b.oggetto.hasControls, true);
    await b.giro();
    assert.equal(b.oggetto.selectable, true, "il recupero non oscilla al giro successivo");
  });

  it("fotografa e trasmette il testo in editing senza spedire i blocchi né applicarli al vivo", async (t) => {
    installaSerializzazioneTesto();
    const b = await banco(t);
    Object.assign(b.oggetto, { type: "textbox", editable: true, text: "prima" });
    await b.giro();
    Object.assign(b.oggetto, {
      isEditing: true, selectable: false, hasControls: false, text: "dopo",
      _savedProps: { selectable: true, hasControls: true },
    });
    await b.giro();
    assert.ok(!b.registro.some((op) => ["selectable", "hasControls"].includes(op.campo) && op.valore === false));
    b.remoto("selectable", false);
    b.remoto("hasControls", false);
    await b.giro();
    assert.equal(b.oggetto.selectable, false, "durante editing il trascinamento deve restare spento");
    Object.assign(b.oggetto, { isEditing: false, selectable: true, hasControls: true });
    await b.giro();
    assert.equal(b.oggetto.selectable, true);
  });
});

describe("i gesti conclusi durante una risposta non tornano indietro", () => {
  for (const fase of ["GET", "POST", "JSON"]) {
    for (const gesto of ["sposta", "scala", "elimina"]) {
      it(`${gesto} mentre si attende ${fase}: conserva e trasmette il gesto più recente`, async (t) => {
        const b = await banco(t);
        b.oggetto.set({ left: 11 });
        const pausa = b.sospendi(fase);
        await b.giro();
        await pausa.iniziata;
        if (gesto === "sposta") b.oggetto.set({ left: 13 });
        if (gesto === "scala") b.oggetto.set({ scaleX: 1.2 });
        if (gesto === "elimina") b.tela.remove(b.oggetto);
        pausa.rilascia();
        await assesta();
        await b.giro();
        const corrente = b.oggetti.find((o: any) => o.objectId === "foto");
        const ricevuto = vistaOggetto(daOperazioniProgetto(b.registro), "p::p1::foto");
        if (gesto === "elimina") {
          assert.equal(corrente, undefined, "la risposta vecchia non deve ricreare l'oggetto");
          assert.equal(ricevuto, null, "la cancellazione deve arrivare anche nella storia condivisa");
        } else {
          const campo = gesto === "sposta" ? "left" : "scaleX";
          const atteso = gesto === "sposta" ? 13 : 1.2;
          assert.equal(corrente?.[campo], atteso);
          assert.equal(ricevuto?.campi[campo], atteso, "il gesto non deve essere assorbito dalla fotografia");
        }
      });
    }
  }

  it("controllo sequenziale: conserva le modifiche fatte dopo la risposta", async (t) => {
    const b = await banco(t);
    b.oggetto.set({ left: 11 });
    await b.giro();
    b.oggetto.set({ left: 13, scaleX: 1.2 });
    await b.giro();
    assert.equal(b.oggetto.left, 13);
    assert.equal(b.oggetto.scaleX, 1.2);
    b.tela.remove(b.oggetto);
    await b.giro();
    assert.equal(b.oggetti.length, 0);
  });

  it("fonde un colore remoto con lo spostamento locale fatto durante la risposta", async (t) => {
    const b = await banco(t);
    b.oggetto.set({ left: 11 });
    await b.giro();
    b.remoto("fill", "blue");
    const pausa = b.sospendi("GET");
    await b.giro();
    await pausa.iniziata;
    b.oggetto.set({ left: 13 });
    pausa.rilascia();
    await assesta();
    await b.giro();
    assert.equal(b.oggetto.left, 13);
    assert.equal(b.oggetto.fill, "blue");
    assert.equal(vistaOggetto(daOperazioniProgetto(b.registro), "p::p1::foto")?.campi.left, 13);
  });

  it("riceve le modifiche di un'altra sessione dello stesso account", async (t) => {
    const b = await banco(t);
    b.oggetto.set({ left: 11 });
    await b.giro();
    b.remoto("left", 40, "u1");
    await b.giro();
    assert.equal(b.oggetto.left, 40);
  });

  it("un pattern caricato in ritardo non assorbe spostamento e colore locali", async (t) => {
    const b = await banco(t);
    b.oggetto.set({ left: 11 });
    await b.giro();
    let completa!: (patterns: unknown[]) => void;
    const util = fabric.util as unknown as { enlivenPatterns: (patterns: unknown[], cb: typeof completa) => void };
    t.mock.method(util, "enlivenPatterns", (_patterns: unknown[], cb: typeof completa) => { completa = cb; });
    b.remoto("fill", { source: "foto-remota", repeat: "repeat" });
    await b.giro();
    assert.equal(typeof completa, "function");
    b.oggetto.set({ left: 13, fill: "green" });
    completa([new fabric.Pattern({ source: "" })]);
    await b.giro();
    assert.equal(b.oggetto.fill, "green");
    const ricevuto = vistaOggetto(daOperazioniProgetto(b.registro), "p::p1::foto");
    assert.equal(ricevuto?.campi.left, 13);
    assert.equal(ricevuto?.campi.fill, "green");
  });

  it("la conferma POST non svuota i gesti raccolti da una callback nel frattempo", async (t) => {
    const b = await banco(t);
    b.oggetto.set({ left: 11 });
    await b.giro();
    let completa!: (patterns: unknown[]) => void;
    const util = fabric.util as unknown as { enlivenPatterns: (patterns: unknown[], cb: typeof completa) => void };
    t.mock.method(util, "enlivenPatterns", (_patterns: unknown[], cb: typeof completa) => { completa = cb; });
    b.remoto("fill", { source: "foto-remota", repeat: "repeat" });
    await b.giro();
    b.oggetto.set({ left: 12 });
    const pausa = b.sospendi("POST");
    await b.giro();
    await pausa.iniziata;
    b.oggetto.set({ left: 13, fill: "green" });
    completa([new fabric.Pattern({ source: "" })]);
    pausa.rilascia();
    await assesta();
    await b.giro();
    assert.equal(b.oggetto.left, 13);
    const ricevuto = vistaOggetto(daOperazioniProgetto(b.registro), "p::p1::foto");
    assert.equal(ricevuto?.campi.left, 13, "il gesto raccolto durante POST deve ancora essere inviato");
    assert.equal(ricevuto?.campi.fill, "green");
  });

  it("un oggetto eliminato durante la reidratazione remota non rinasce", async (t) => {
    const b = await banco(t);
    b.oggetto.set({ left: 11 });
    await b.giro();
    b.tela.remove(b.oggetto);
    await b.giro();
    const partita = differita();
    let completa!: () => void;
    t.mock.method(fabric.util, "enlivenObjects", (_objects: unknown[], cb: (v: fabric.Object[]) => void) => {
      completa = () => cb([rettangolo()]);
      partita.risolvi();
    });
    b.remoto("crea", b.oggetto.toObject());
    await b.giro();
    await partita.promessa;
    b.remoto("elimina", true);
    await b.giro();
    completa();
    await assesta();
    assert.equal(b.oggetti.length, 0);
  });

  it("una risposta in volo non modifica la pagina aperta nel frattempo", async (t) => {
    const b = await banco(t);
    b.oggetto.set({ left: 11 });
    await b.giro();
    b.remoto("left", 40);
    const pausa = b.sospendi("GET");
    await b.giro();
    await pausa.iniziata;
    const altra = rettangolo();
    altra.left = 800;
    b.oggetti.splice(0, b.oggetti.length, altra);
    b.pagina("p2");
    pausa.rilascia();
    await assesta();
    await b.giro();
    assert.equal(altra.left, 800);
    assert.equal(b.registro.filter((op) => op.campo === "elimina").length, 0);
    b.oggetti.splice(0, b.oggetti.length, b.oggetto);
    b.pagina("p1");
    await b.giro();
    assert.equal(b.oggetto.left, 40, "la modifica remota resta per la pagina corretta");
  });
});
