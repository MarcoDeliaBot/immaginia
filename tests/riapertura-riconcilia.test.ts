import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { attaccaSondaggio } from "../src/features/editor/utils/sondaggio-progetto";
import {
  daOperazioniProgetto,
  fantasmiDaSanare,
} from "../src/features/editor/utils/progetto-collaborativo";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 229 — LE DUE MEMORIE SI RICONCILIANO ALL'APERTURA.
//
// Il progetto ha due memorie: il project.json (la fotografia che l'editor
// carica) e la storia delle operazioni (che il sondaggio rilegge da cursore
// 0). Se un'operazione si perde per strada ma il json viene salvato, le due
// memorie divergono PER SEMPRE — e all'apertura vinceva la storia, cioe' la
// memoria VECCHIA:
//  · un `elimina` perso → l'oggetto cancellato rimaterializzato a ogni
//    apertura (la foto di Marco che torna da sola, 26/8);
//  · un cambio di campo perso → il valore vecchio della storia riapplicato
//    sopra quello nuovo del json (il simmetrico, trovato leggendo il codice).
//
// La regola nuova: il json salvato porta il cursore della storia che gia'
// riflette (`collabCursore` → opzione `cursoreSalvato`). All'apertura le
// operazioni fino a quel cursore NON possono contraddire la fotografia; solo
// cio' che e' arrivato DOPO il salvataggio si applica. E un oggetto vivo per
// la sola storia vecchia ma assente dal json e' un fantasma: chi apre emette
// l'`elimina` mancante (la sanatura), cosi' convergono anche gli altri.
//
// Stile del banco: sondaggio VERO invocato su tela finta e fetch finto, come
// `sondaggio-eco-pattern.test.ts`.
// ─────────────────────────────────────────────────────────────────────────────

const tick = () => new Promise((r) => setTimeout(r, 5));
const giri = async (n: number) => { for (let i = 0; i < n; i++) await tick(); };

const telaFinta = (oggetti: any[]) => {
  const base: any = {
    getObjects: () => oggetti,
    add: (o: any) => { oggetti.push(o); },
    remove: (o: any) => { const i = oggetti.indexOf(o); if (i >= 0) oggetti.splice(i, 1); },
    requestRenderAll: () => {},
    moveTo: () => {},
  };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => undefined) });
};

const rettFinto = (id: string, fill: string) => {
  const rett: any = {
    objectId: id,
    fill,
    set: (campi: Record<string, unknown>) => { Object.assign(rett, campi); },
    setCoords: () => {},
    toObject: () => ({ type: "rect", objectId: id, fill: rett.fill }),
  };
  return rett;
};

/** Il registro finto col contratto delle rotte vere, pre-popolabile. */
const servitoreFinto = (giaInStoria: Array<{ id: string; autore: string; clock: number; oggetto: string; campo: string; valore: unknown }>) => {
  const registro: any[] = [];
  let seq = 0;
  for (const op of giaInStoria) registro.push({ ...op, seq: ++seq });
  const fetchFinto = async (url: string, init?: any) => {
    if (init?.method === "POST") {
      const corpo = JSON.parse(init.body);
      for (const op of corpo.ops ?? []) {
        if (registro.some((r) => r.id === op.id)) continue;
        registro.push({ ...op, autore: "u1", seq: ++seq });
      }
      return { ok: true, json: async () => ({ data: { ricevute: (corpo.ops ?? []).length } }) };
    }
    const after = Number(new URL(url, "http://x").searchParams.get("after") ?? 0);
    const ops = registro.filter((r) => r.seq > after);
    return {
      ok: true,
      json: async () => ({
        data: { ops, cursore: ops.length ? ops[ops.length - 1].seq : after, presenti: [], me: "u1" },
      }),
    };
  };
  return { registro, fetchFinto };
};

const conSondaggio = async (
  oggetti: any[],
  servitore: ReturnType<typeof servitoreFinto>,
  opzioni: Record<string, unknown>,
  giriDiAttesa: number,
) => {
  const fetchOriginale = (globalThis as any).fetch;
  (globalThis as any).fetch = servitore.fetchFinto;
  let stacca: (() => void) | null = null;
  try {
    stacca = attaccaSondaggio(telaFinta(oggetti) as any, "prog_229", { intervalloMs: 5, ...opzioni });
    await giri(giriDiAttesa);
  } finally {
    stacca?.();
    (globalThis as any).fetch = fetchOriginale;
  }
};

describe("voce 229: all'apertura la fotografia salvata batte la storia vecchia (sondaggio INVOCATO davvero)", () => {
  it("un elimina perso non fa tornare l'oggetto: niente rimaterializzazione, e la storia viene SANATA", async () => {
    // La storia conosce l'oggetto (crea consegnato, seq 1); il json salvato
    // dopo la cancellazione NON lo contiene (tela vuota) e dichiara di aver
    // gia' visto tutto fino a seq 1: l'elimina si e' perso per strada.
    const servitore = servitoreFinto([
      { id: "op_crea", autore: "u1", clock: 1, oggetto: "obj_foto", campo: "crea", valore: { type: "rect", objectId: "obj_foto", fill: "#336699" } },
    ]);
    const oggetti: any[] = [];
    await conSondaggio(oggetti, servitore, { cursoreSalvato: 1 }, 80);

    assert.equal(
      oggetti.filter((o) => o.objectId === "obj_foto").length,
      0,
      "l'oggetto cancellato (elimina perso, ma json salvato senza di lui) NON deve essere rimaterializzato all'apertura",
    );
    assert.ok(
      servitore.registro.some((r) => r.oggetto === "obj_foto" && r.campo === "elimina"),
      "chi riapre deve sanare la storia: l'elimina mancante va emesso, o le altre sessioni vedranno il fantasma per sempre",
    );
  });

  it("il simmetrico: un cambio di campo perso non viene riportato indietro dalla storia vecchia", async () => {
    // La storia dice fill blu (seq 1-2); l'utente l'ha fatto rosso, l'op si
    // e' persa, ma il json salvato (rosso) dichiara visto-fino-a seq 2.
    const servitore = servitoreFinto([
      { id: "op_crea", autore: "u1", clock: 1, oggetto: "obj_rett", campo: "crea", valore: { type: "rect", objectId: "obj_rett", fill: "#0000bb" } },
      { id: "op_fill", autore: "u1", clock: 2, oggetto: "obj_rett", campo: "fill", valore: "#0000bb" },
    ]);
    const rett = rettFinto("obj_rett", "#ff0000");
    await conSondaggio([rett], servitore, { cursoreSalvato: 2 }, 60);

    assert.equal(
      rett.fill,
      "#ff0000",
      "il valore del json salvato e' PIU' RECENTE della storia fino al cursore: non va riportato indietro",
    );
  });

  it("cio' che arriva DOPO il salvataggio si applica ancora: il cursore non spegne la collaborazione", async () => {
    // Un collaboratore ha cambiato il fill DOPO il nostro ultimo salvataggio
    // (seq 3 > cursore 2): quel cambio deve arrivare sulla tela.
    const servitore = servitoreFinto([
      { id: "op_crea", autore: "u1", clock: 1, oggetto: "obj_rett", campo: "crea", valore: { type: "rect", objectId: "obj_rett", fill: "#0000bb" } },
      { id: "op_fill", autore: "u1", clock: 2, oggetto: "obj_rett", campo: "fill", valore: "#0000bb" },
      { id: "op_dopo", autore: "u2", clock: 3, oggetto: "obj_rett", campo: "fill", valore: "#00cc44" },
    ]);
    const rett = rettFinto("obj_rett", "#0000bb");
    await conSondaggio([rett], servitore, { cursoreSalvato: 2 }, 60);

    assert.equal(rett.fill, "#00cc44", "l'operazione dopo il cursore salvato deve applicarsi normalmente");
  });

  it("un oggetto CREATO dopo il salvataggio non e' un fantasma: si materializza", async () => {
    // Fantasma (crea seq 1 ≤ cursore, assente dal json) accanto a una nascita
    // vera (crea seq 2 > cursore): si sana il primo, si materializza il secondo.
    const servitore = servitoreFinto([
      { id: "op_vecchio", autore: "u1", clock: 1, oggetto: "obj_fantasma", campo: "crea", valore: { type: "rect", objectId: "obj_fantasma", fill: "#333333" } },
      { id: "op_nuovo", autore: "u2", clock: 2, oggetto: "obj_nato", campo: "crea", valore: { type: "rect", objectId: "obj_nato", fill: "#00cc44" } },
    ]);
    const oggetti: any[] = [];
    await conSondaggio(oggetti, servitore, { cursoreSalvato: 1 }, 100);

    assert.equal(
      oggetti.filter((o: any) => o.objectId === "obj_fantasma").length,
      0,
      "il fantasma (vivo solo per la storia vecchia) non torna",
    );
    assert.equal(
      oggetti.filter((o: any) => o.objectId === "obj_nato").length,
      1,
      "la nascita arrivata dopo il salvataggio si materializza come sempre",
    );
  });
});

describe("voce 229: fantasmiDaSanare (il criterio, puro)", () => {
  const crea = (oggetto: string, clock: number, id = `op_${oggetto}_${clock}`) =>
    ({ id, autore: "u1", clock, oggetto, campo: "crea", valore: {} });
  const elimina = (oggetto: string, clock: number, id = `op_del_${oggetto}_${clock}`) =>
    ({ id, autore: "u1", clock, oggetto, campo: "elimina", valore: true });

  it("vivo per la sola storia vecchia e assente dalla tela → fantasma", () => {
    const stato = daOperazioniProgetto([crea("a", 1)]);
    assert.deepEqual(fantasmiDaSanare(stato, [], new Set()), ["a"]);
  });

  it("presente sulla tela → non e' un fantasma", () => {
    const stato = daOperazioniProgetto([crea("a", 1)]);
    assert.deepEqual(fantasmiDaSanare(stato, [], new Set(["a"])), []);
  });

  it("rinato DOPO il salvataggio (crea fra le nuove) → non si sana", () => {
    const nuove = [crea("a", 5, "op_rinascita")];
    const stato = daOperazioniProgetto([crea("a", 1), ...nuove]);
    assert.deepEqual(fantasmiDaSanare(stato, nuove, new Set()), []);
  });

  it("gia' morto per la storia → niente da sanare", () => {
    const stato = daOperazioniProgetto([crea("a", 1), elimina("a", 2)]);
    assert.deepEqual(fantasmiDaSanare(stato, [], new Set()), []);
  });
});
