import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { attaccaSondaggio } from "../src/features/editor/utils/sondaggio-progetto";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 229 — LA STORIA GIÀ AVVELENATA DAL DIFETTO VECCHIO (revisione 26/8).
//
// Il progetto di Marco (0f26ce72) ha in pancia le operazioni scritte dal
// sondaggio CIECO alla pagina, quello di prima di fbfc2d88: quando la tela
// passava alla pagina 2, il diff confrontava la fotografia della pagina 1 con
// la tela della pagina 2 e spediva
//   · `elimina` FALSI per tutti gli oggetti della pagina 1 («spariti»),
//   · `crea` FALSI, a chiave NUDA, per gli oggetti della pagina 2 («nati»).
// Quelle operazioni ORMAI SONO nella storia, con chiavi senza prefisso.
//
// La domanda della revisione: riaprendo quel progetto col codice NUOVO, la
// pagina 1 resta intera? Gli `elimina` falsi hanno `seq` oltre il segnalibro
// (o non c'è segnalibro affatto: busta vecchia, cursore 0 → TUTTO è «oltre»),
// quindi la riconciliazione li tratta da operazioni nuove e valide; la chiave
// nuda li attribuisce alla prima pagina — cioè ESATTAMENTE alla pagina vera
// dei loro oggetti. Se si applicano, cancellano il contenuto per davvero, e
// l'autosalvataggio successivo scrive la perdita nel project.json.
//
// Banco: lo stesso di sondaggio-pagine.test.ts (motore VERO su tela finta e
// fetch finto). Qui la prova è una SENTINELLA di non-regressione sul dato
// delle persone: se torna rossa, non si pubblica.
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

/**
 * La storia avvelenata, com'è DAVVERO nel registro del progetto di Marco:
 * tutte chiavi nude (il mondo vecchio non conosceva le pagine).
 *  seq 1 · crea obj_a           — la nascita vera, sulla pagina 1;
 *  seq 2 · crea obj_b (FALSO)   — l'oggetto della pagina 2, «nato» agli occhi
 *                                 del diff quando la tela è diventata la 2;
 *  seq 3 · elimina obj_a (FALSO)— lo stesso diff l'ha visto «sparire».
 */
const storiaAvvelenata = () => servitoreFinto([
  { id: "op_nascita_a", autore: "u1", clock: 1, oggetto: "obj_a", campo: "crea", valore: { type: "rect", objectId: "obj_a", fill: "#336699" } },
  { id: "op_veleno_crea_b", autore: "u1", clock: 2, oggetto: "obj_b", campo: "crea", valore: { type: "rect", objectId: "obj_b", fill: "#993366" } },
  { id: "op_veleno_del_a", autore: "u1", clock: 3, oggetto: "obj_a", campo: "elimina", valore: true },
]);

/** Il banco di sondaggio-pagine.test.ts: progetto multipagina, pagina 1 attiva. */
const apriSullaPaginaUno = async (
  oggetti: any[],
  servitore: ReturnType<typeof servitoreFinto>,
  opzioni: Record<string, unknown>,
  giriDiAttesa: number,
) => {
  const fetchOriginale = (globalThis as any).fetch;
  (globalThis as any).fetch = servitore.fetchFinto;
  let stacca: (() => void) | null = null;
  try {
    stacca = attaccaSondaggio(telaFinta(oggetti) as any, "prog_0f26ce72", {
      intervalloMs: 5,
      pagina: () => ({ attiva: "p1", prima: "p1", pagine: 2 }),
      ...opzioni,
    });
    await giri(giriDiAttesa);
  } finally {
    stacca?.();
    (globalThis as any).fetch = fetchOriginale;
  }
};

describe("voce 229 (revisione): la storia avvelenata dal difetto vecchio non deve cancellare la pagina 1", () => {
  it("busta VECCHIA (nessun segnalibro): l'elimina falso non porta via l'oggetto vero, e il crea falso non copia la pagina 2 sulla 1", async () => {
    // Il json della pagina 1 ha obj_a (mai cancellato da nessuno): la tela
    // appena caricata lo mostra. La busta è di prima della 229: cursore 0,
    // quindi TUTTA la storia — veleno compreso — sembra «nuova e valida».
    const servitore = storiaAvvelenata();
    const oggetti: any[] = [rettFinto("obj_a", "#336699")];
    await apriSullaPaginaUno(oggetti, servitore, {}, 100);

    assert.equal(
      oggetti.filter((o: any) => o.objectId === "obj_a").length,
      1,
      "LA PAGINA 1 DEVE RESTARE INTERA: l'elimina falso del sondaggio cieco (chiave nuda, seq oltre il cursore) non è una cancellazione dell'utente",
    );
    assert.equal(
      oggetti.filter((o: any) => o.objectId === "obj_b").length,
      0,
      "e il crea falso (l'oggetto della pagina 2 a chiave nuda) non deve materializzare una copia sulla pagina 1",
    );
  });

  it("busta NUOVA salvata PRIMA del veleno (segnalibro a 1): stesso attacco, stesso obbligo", async () => {
    // Il salvataggio con cursore 1 è avvenuto prima che una sessione vecchia
    // ancora aperta avvelenasse la storia (seq 2 e 3): il veleno è oltre il
    // segnalibro e la riconciliazione lo scambia per collaborazione fresca.
    const servitore = storiaAvvelenata();
    const oggetti: any[] = [rettFinto("obj_a", "#336699")];
    await apriSullaPaginaUno(oggetti, servitore, { cursoreSalvato: 1 }, 100);

    assert.equal(
      oggetti.filter((o: any) => o.objectId === "obj_a").length,
      1,
      "il segnalibro non copre il veleno: l'elimina nudo oltre il cursore non deve comunque battere il json appena caricato",
    );
    assert.equal(
      oggetti.filter((o: any) => o.objectId === "obj_b").length,
      0,
      "niente copia della pagina 2 sulla 1 nemmeno qui",
    );
  });

  it("il canale legittimo resta aperto: un elimina COL PREFISSO oltre il segnalibro si applica ancora", async () => {
    // Un collaboratore col codice nuovo cancella obj_a dopo il nostro
    // salvataggio: la sua operazione porta la pagina nella chiave, e deve
    // arrivare — la guardia sul mondo vecchio non deve spegnere quella nuova.
    const servitore = servitoreFinto([
      { id: "op_nascita_a", autore: "u1", clock: 1, oggetto: "obj_a", campo: "crea", valore: { type: "rect", objectId: "obj_a", fill: "#336699" } },
      { id: "op_del_vero", autore: "u2", clock: 2, oggetto: "p::p1::obj_a", campo: "elimina", valore: true },
    ]);
    const oggetti: any[] = [rettFinto("obj_a", "#336699")];
    await apriSullaPaginaUno(oggetti, servitore, { cursoreSalvato: 1 }, 100);

    assert.equal(
      oggetti.filter((o: any) => o.objectId === "obj_a").length,
      0,
      "la cancellazione vera di un collaboratore (chiave con pagina) si applica come sempre",
    );
  });
});
