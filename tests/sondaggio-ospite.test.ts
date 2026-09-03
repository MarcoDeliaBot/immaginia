import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { attaccaSondaggio } from "../src/features/editor/utils/sondaggio-progetto";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 248 — IL SONDAGGIO DELL'OSPITE, INVOCATO DAVVERO (stile
// sondaggio-progetto-confine.test.ts): tela finta, fetch finto che registra
// gli indirizzi. Tre contratti:
//   1. con `via` il sondaggio parla con la rotta del gettone, e la lettura
//      porta il nome scelto (`&nome=`);
//   2. senza `via` niente cambia: la rotta dei membri, nessun `nome`;
//   3. un 404 sulla LETTURA (revoca a caldo) chiama `onSolaLettura("expired")`
//      UNA volta sola, e da li' in poi nessuna consegna parte.
// ─────────────────────────────────────────────────────────────────────────────

const tick = () => new Promise((r) => setTimeout(r, 5));
const telaFinta = () => {
  const oggetti: any[] = [];
  const base: any = {
    getObjects: () => oggetti,
    add: (o: any) => { oggetti.push(o); },
    remove: () => {},
    requestRenderAll: () => {},
    moveTo: () => {},
  };
  return new Proxy(base, { get: (t, k) => (k in t ? t[k] : () => undefined) });
};

type Chiamata = { url: string; metodo: string };

const conFetchFinto = async (
  risposte: (c: Chiamata, n: number) => { status: number; ok: boolean; body: unknown },
  corpo: (chiamate: Chiamata[]) => Promise<void>,
) => {
  const chiamate: Chiamata[] = [];
  const originale = (globalThis as any).fetch;
  (globalThis as any).fetch = async (url: string, init?: { method?: string }) => {
    const c = { url: String(url), metodo: init?.method ?? "GET" };
    chiamate.push(c);
    const r = risposte(c, chiamate.length);
    return { ok: r.ok, status: r.status, json: async () => r.body };
  };
  try {
    await corpo(chiamate);
  } finally {
    (globalThis as any).fetch = originale;
  }
};

const VIA = "/api/collaboration/review/gettone-di-prova-lungo-abbastanza/ops";
const vuota = () => ({ status: 200, ok: true, body: { data: { ops: [], cursore: 0, presenti: [], me: "ospite:lnk:abcdefghijkl" } } });

describe("sondaggio-progetto: l'ospite (voce 248)", () => {
  it("con `via` e `nome` la lettura va sulla rotta del gettone e porta il nome", async () => {
    await conFetchFinto(vuota, async (chiamate) => {
      const stacca = attaccaSondaggio(telaFinta() as any, "prog_1", { intervalloMs: 5, via: VIA, nome: "Giulia Rossi" });
      try {
        for (let i = 0; i < 40 && chiamate.length < 2; i++) await tick();
      } finally {
        stacca();
      }
      assert.ok(chiamate.length >= 1, "nessuna lettura partita");
      for (const c of chiamate) {
        assert.equal(c.metodo, "GET");
        assert.ok(c.url.startsWith(`${VIA}?after=`), `indirizzo sbagliato: ${c.url}`);
        assert.ok(c.url.includes("&nome=Giulia%20Rossi"), `il nome non viaggia: ${c.url}`);
      }
    });
  });

  it("senza `via` niente cambia: la rotta dei membri, senza nome", async () => {
    await conFetchFinto(vuota, async (chiamate) => {
      const stacca = attaccaSondaggio(telaFinta() as any, "prog_1", { intervalloMs: 5 });
      try {
        for (let i = 0; i < 40 && chiamate.length < 1; i++) await tick();
      } finally {
        stacca();
      }
      assert.ok(chiamate[0]?.url.startsWith("/api/collaboration/projects/prog_1/ops?after="), chiamate[0]?.url);
      assert.equal(chiamate[0]?.url.includes("nome="), false);
    });
  });

  it("⚠️ un 404 sulla lettura (revoca a caldo) avvisa UNA volta e spegne la scrittura", async () => {
    const motivi: string[] = [];
    await conFetchFinto(
      (c, n) => (n >= 2 ? { status: 404, ok: false, body: { error: "expired" } } : vuota()),
      async (chiamate) => {
        const stacca = attaccaSondaggio(telaFinta() as any, "prog_1", {
          intervalloMs: 5,
          via: VIA,
          nome: "Giulia",
          onSolaLettura: (m) => motivi.push(m),
        });
        try {
          for (let i = 0; i < 60 && chiamate.length < 6; i++) await tick();
        } finally {
          stacca();
        }
        assert.deepEqual(motivi, ["expired"], "l'avviso arriva una volta sola, col motivo del server");
        assert.equal(chiamate.filter((c) => c.metodo === "POST").length, 0, "dopo il rifiuto non parte nessuna consegna");
        assert.ok(chiamate.length >= 3, "il sondaggio continua a leggere (l'editor resta aperto in vista)");
      },
    );
  });

  it("un 403 sulla lettura (declassamento) avvisa con «forbidden»", async () => {
    const motivi: string[] = [];
    await conFetchFinto(
      (c, n) => (n >= 2 ? { status: 403, ok: false, body: { error: "forbidden" } } : vuota()),
      async (chiamate) => {
        const stacca = attaccaSondaggio(telaFinta() as any, "prog_1", { intervalloMs: 5, via: VIA, onSolaLettura: (m) => motivi.push(m) });
        try {
          for (let i = 0; i < 60 && chiamate.length < 4; i++) await tick();
        } finally {
          stacca();
        }
        assert.deepEqual(motivi, ["forbidden"]);
      },
    );
  });
});
