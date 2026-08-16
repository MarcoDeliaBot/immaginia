import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

import { caricaJsonProgetto } from "../src/features/editor/utils/project-envelope";

// ─────────────────────────────────────────────────────────────────────────────
// PROVE LEGATE AI CALLSITE VERI (voce 95, audit migrazione).
//
// Non piu' finte attorno a `caricaEProsegui`: qui si INVOCA la funzione vera
// (`caricaJsonProgetto`) e si LEGGONO i sorgenti veri (undo/redo, cambio pagina).
// Se il fix viene tolto, la prova diventa rossa.
// ─────────────────────────────────────────────────────────────────────────────

const tick = () => new Promise((r) => setTimeout(r, 0));

// Una tela finta tollerante: `getObjects` vuota, ogni altro metodo e' un no-op.
const telaFinta = (over: any = {}) => {
  const base: any = {
    getObjects: () => [],
    loadFromJSON: (_j: any, cb: any) => cb(),
    width: 900, height: 1200,
    getWidth: () => 900, getHeight: () => 1200,
    ...over,
  };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => undefined) });
};

const leggiRaw = (f: string) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
// ⚠️ Senza commenti: un `save(true)` scritto in una spiegazione non deve falsare
// il contratto d'ordine (e' successo: il commento a fianco cita `save(true)`).
const senzaCommenti = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, "").replace(/([^:])\/\/.*$/gm, "$1");
const leggi = (f: string) => senzaCommenti(leggiRaw(f));

describe("project-envelope: caricaJsonProgetto (INVOCATA davvero)", () => {
  it("al SUCCESSO salva UNA volta, e `save` vede lo skipSave RIPRISTINATO al valore precedente", async () => {
    const skipSave = { current: false }; // previousSkip = false
    let saveN = 0;
    let skipVistoDalSave: boolean | null = null;
    caricaJsonProgetto({
      json: JSON.stringify({ objects: [] }), // singolo foglio, non una busta
      canvas: telaFinta() as any,
      sostituisciPagine: () => {},
      azzeraCronologia: () => {},
      comunicaPagine: () => {},
      save: () => { saveN++; skipVistoDalSave = skipSave.current; },
      autoZoom: () => {},
      skipSave: skipSave as any,
    });
    await tick(); await tick();
    assert.equal(saveN, 1, "salva esattamente una volta");
    assert.equal(skipVistoDalSave, false, "save gira con skipSave gia' ripristinato (non soppresso)");
    assert.equal(skipSave.current, false, "skipSave torna al valore precedente");
  });

  it("al FALLIMENTO del load NON salva, e ripristina comunque skipSave", async () => {
    const skipSave = { current: false };
    let saveN = 0;
    caricaJsonProgetto({
      json: JSON.stringify({ objects: [] }),
      canvas: telaFinta({ loadFromJSON: () => { throw new Error("load rotto"); } }) as any,
      sostituisciPagine: () => {},
      azzeraCronologia: () => {},
      comunicaPagine: () => {},
      save: () => { saveN++; },
      autoZoom: () => {},
      skipSave: skipSave as any,
    });
    await tick(); await tick();
    assert.equal(saveN, 0, "su restore fallito NON si salva");
    assert.equal(skipSave.current, false, "skipSave ripristinato anche su fallimento");
  });
});

describe("use-history: contratto d'ordine sul SORGENTE VERO (undo + redo)", () => {
  const src = leggi("src/features/editor/hooks/use-history.ts");
  const corpo = (nome: string) => {
    const i = src.indexOf(`const ${nome} = useCallback`);
    assert.ok(i >= 0, `non trovo ${nome}`);
    const j = src.indexOf("\n  }, [", i);
    return src.slice(i, j < 0 ? undefined : j);
  };
  for (const nome of ["undo", "redo"]) {
    it(`${nome}: rilascia skipSave PRIMA di save(true), e save NON e' in sempre`, () => {
      const c = corpo(nome);
      assert.ok(/caricaEProsegui\(/.test(c), `${nome} passa dal confine asincrono`);
      const iRel = c.indexOf("skipSave.current = false");
      const iSave = c.indexOf("save(true)");
      assert.ok(iRel >= 0 && iSave >= 0, `${nome}: manca release o save`);
      assert.ok(iRel < iSave, `${nome}: skipSave va RILASCIATO prima di save(true) (altrimenti no-op)`);
      const iSempre = c.indexOf("sempre:");
      assert.ok(iSempre >= 0, `${nome}: manca il fallback sempre`);
      assert.ok(!c.slice(iSempre).includes("save(true)"), `${nome}: save NON deve stare nel sempre (fallback)`);
    });
  }
});

describe("carica-pagina: contratto del cambio pagina (SORGENTE VERO)", () => {
  const src = leggi("src/features/editor/utils/carica-pagina.ts");
  it("il JSON si parsa PRIMA di svuotare la tela e armare la transizione, con guardia", () => {
    const iParse = src.indexOf("datiPagina = senzaTracciatiDelTesto(JSON.parse(json)");
    const iArma = src.indexOf("pageTransitionRef.current = true");
    const iClear = src.indexOf("canvas.clear();");
    assert.ok(iParse >= 0 && iArma >= 0, "manca il parse o l'arma della transizione");
    assert.ok(iParse < iArma, "il parse deve precedere `pageTransitionRef.current = true`");
    assert.ok(iParse < iClear, "il parse deve precedere `canvas.clear()`");
    // guardia: un JSON malformato ritorna (senza toccare la tela) fra parse e arma
    const fra = src.slice(iParse, iArma);
    assert.ok(
      /catch \(e\)/.test(fra) && /return false;/.test(fra),
      "un JSON malformato deve annullare (catch + return false) prima di toccare la tela",
    );
  });
  it("al successo: ensureWorkspace -> normalizzaSfondoPagina -> normalizzaFormeTesto -> finish, in ordine", () => {
    const iSucc = src.indexOf("suSuccesso:");
    const iErr = src.indexOf("suErrore:");
    assert.ok(iSucc >= 0 && iErr >= 0 && iSucc < iErr, "manca il blocco suSuccesso/suErrore");
    const s = src.slice(iSucc, iErr);
    const iEns = s.indexOf("ensureWorkspace(");
    const iSfo = s.indexOf("normalizzaSfondoPagina(");
    const iForme = s.indexOf("normalizzaFormeTesto(");
    const iFin = s.indexOf("finish()");
    assert.ok(
      iEns >= 0 && iSfo > iEns && iForme > iSfo && iFin > iForme,
      "ordine del successo: ensureWorkspace, sfondo, forme, poi finish",
    );
  });
  it("su fallimento: un gestore condiviso e idempotente resetta pageTransition (mai finish), usato da suErrore e dal .catch esterno", () => {
    // Il fallimento del carico ha DUE origini: dentro caricaEProsegui (che invoca
    // suErrore e poi rilancia) e PRIMA del carico (import del confine fallito,
    // visto SOLO dal .catch). Un solo gestore idempotente le copre entrambe senza
    // doppio log ne' pageTransition appeso.
    const iF = src.indexOf("const fallita");
    assert.ok(iF >= 0, "manca il gestore di fallimento condiviso `fallita`");
    const corpo = src.slice(iF, src.indexOf("};", iF));
    assert.ok(corpo.includes("pageTransitionRef.current = false"), "il gestore rilascia pageTransition");
    assert.ok(!corpo.includes("finish()"), "il gestore NON chiama finish (mai una pagina vuota)");
    assert.ok(corpo.includes("if (gestita) return"), "il gestore e' idempotente (niente doppio log/reset)");
    assert.ok(/suErrore:\s*fallita/.test(src), "suErrore usa il gestore condiviso");
    assert.ok(/\.catch\(fallita\)/.test(src), "il .catch esterno usa lo stesso gestore (copre l'import del confine fallito)");
    assert.ok(!src.includes("sempre:"), "niente ramo `sempre:` che persisterebbe una pagina vuota");
  });
});
