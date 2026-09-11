import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { creaRottaQuotaPersona } from "../src/app/api/[[...route]]/admin-quota-persona";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 161, LETTERA 218 — LA ROTTA, SENZA PANNELLO (tranche 1).
//
// I tre esiti che la lettera chiede provati sulla rotta VERA (rito della
// 125: `chiSono` finto, registro finto che cattura le righe):
//
//   · admin FRENA   → 200, riga catturata con attoreId = admin
//   · admin REGALA  → 401 "not-superuser" e ZERO righe (il rifiuto sta nella
//                     rotta, non nel pannello: vale anche da riga di comando)
//   · superuser REGALA 50 → 200 e tetto = base + 50
//
// Poi il montaggio di produzione con la sessione firmata (idioma della 155):
// senza sessione, 401 su tutte e cinque le rotte.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

interface Riga {
  userId: string;
  tipo: string;
  unita?: number | null;
  motivo: string;
  attoreId: string | null;
}


const montaggio = (sessione: { id: string | null; ruolo: string | null }) => {
  const registro: Riga[] = [];
  const BASE = 40;
  const rotta = creaRottaQuotaPersona({
    chiSono: async () => sessione,
    registra: async (input) => {
      registro.push(input as Riga);
      return true;
    },
    tettoDi: async (userId: string) => {
      const regali = registro
        .filter((r) => r.userId === userId && r.tipo === "regalo")
        .reduce((s, r) => s + (r.unita ?? 0), 0);
      const frenato = registro
        .filter((r) => r.userId === userId && ["freno", "sospendi"].includes(r.tipo)).length > 0;
      return frenato ? 0 : BASE + regali;
    },
    pianoDi: async () => "gratis",
    storico: async (userId: string) =>
      registro
        .filter((r) => r.userId === userId)
        .map((r) => ({ tipo: r.tipo, unita: r.unita ?? null, scadeIl: null, createdAt: "2026-09-15" })),
  });

  const post = async (utente: string, porta: string, corpo: unknown) =>
    rotta.request(`/${utente}/${porta}`, {
      method: "POST",
      body: JSON.stringify(corpo),
      headers: { "Content-Type": "application/json" },
    });

  return { rotta, post, registro };
};

test("admin frena → 200 e riga catturata col suo attoreId", async () => {
  const m = montaggio({ id: "admin-1", ruolo: "admin" });
  const r = await m.post("utente-9", "freno", { motivo: "uso anomalo in griglia, da chiarire" });
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { ok: boolean; tetto: number };
  assert.equal(corpo.ok, true);
  assert.equal(corpo.tetto, 0, "frenato: il tetto risposto è 0");
  assert.equal(m.registro.length, 1);
  assert.equal(m.registro[0]?.tipo, "freno");
  assert.equal(m.registro[0]?.attoreId, "admin-1");
  assert.ok((m.registro[0]?.motivo ?? "").length >= 3, "il motivo c'è sempre");
});

test("admin regala → 401 not-superuser e ZERO righe", async () => {
  // È il cuore della voce 161: il regalo è spesa, non amministrazione. Il
  // rifiuto sta nella rotta — anche senza pannello, anche da riga di comando.
  const m = montaggio({ id: "admin-1", ruolo: "admin" });
  const r = await m.post("utente-9", "regalo", { unita: 50, motivo: "compenso concorso design" });
  assert.equal(r.status, 401);
  assert.deepEqual(await r.json(), { error: "Unauthorized", reason: "not-superuser" });
  assert.equal(m.registro.length, 0, "un rifiuto non lascia righe");
});

test("superuser regala 50 → 200 e tetto = base + 50", async () => {
  const m = montaggio({ id: "super-1", ruolo: "superuser" });
  const r = await m.post("utente-9", "regalo", { unita: 50, motivo: "compenso concorso design" });
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { ok: boolean; tetto: number };
  assert.equal(corpo.ok, true);
  assert.equal(corpo.tetto, 90, "base 40 più il regalo di 50");
  assert.equal(m.registro[0]?.unita, 50);
  assert.equal(m.registro[0]?.attoreId, "super-1");
});

test("anonimo → 401 no-session su regalo e freno", async () => {
  const m = montaggio({ id: null, ruolo: null });
  const regalo = await m.post("utente-9", "regalo", { unita: 50, motivo: "regalo senza volto" });
  assert.deepEqual([regalo.status, (await regalo.json()).reason], [401, "no-session"]);
  const freno = await m.post("utente-9", "freno", { motivo: "freno senza volto" });
  assert.deepEqual([freno.status, (await freno.json()).reason], [401, "no-session"]);
});

test("motivo di 2 caratteri → 400: «un regalo senza motivo scritto è denaro che esce senza nome»", async () => {
  const m = montaggio({ id: "super-1", ruolo: "superuser" });
  const r = await m.post("utente-9", "regalo", { unita: 50, motivo: "ok" });
  assert.equal(r.status, 400);
  assert.equal(m.registro.length, 0);
});

test("sospendi porta i giorni: 1..365, e la riga ricorda la scadenza", async () => {
  const m = montaggio({ id: "admin-1", ruolo: "admin" });
  const corto = await m.post("utente-9", "sospendi", { motivo: "attesa verifica", giorni: 0 });
  assert.equal(corto.status, 400);
  const ok = await m.post("utente-9", "sospendi", { motivo: "attesa verifica", giorni: 3 });
  assert.equal(ok.status, 200);
  assert.equal(((await ok.json()) as { tetto: number }).tetto, 0);
});

// ── IL MONTAGGIO DI PRODUZIONE: senza sessione, 401 su tutte e cinque ────────

const BASE_URL = "https://www.immaginia.com";
const SEGRETO = "prova-218-quota-0123456789abcdef";
process.env.DATABASE_URL = "postgresql://build:build@127.0.0.1:5432/immaginia";

const handler = (() => {
  let caricato: Promise<typeof import("@/app/api/[[...route]]/route")> | null = null;
  return () => {
    if (!caricato) {
      process.env.AUTH_SECRET = process.env.AUTH_SECRET || SEGRETO;
      caricato = import("@/app/api/[[...route]]/route");
    }
    return caricato;
  };
})();

test("il montaggio vero risponde: le cinque porte chiedono la sessione", async () => {
  const { POST, GET } = await handler();
  const percorsi: Array<["POST" | "GET", string]> = [
    ["POST", "/api/admin/quota-persona/u1/regalo"],
    ["POST", "/api/admin/quota-persona/u1/freno"],
    ["POST", "/api/admin/quota-persona/u1/sospendi"],
    ["POST", "/api/admin/quota-persona/u1/riabilita"],
    ["GET", "/api/admin/quota-persona/u1"],
  ];
  for (const [metodo, percorso] of percorsi) {
    const esegui = metodo === "POST" ? POST : GET;
    const r = await esegui(new Request(BASE_URL + percorso, {
      method: metodo,
      headers: { "Content-Type": "application/json" },
      body: metodo === "POST" ? JSON.stringify({ motivo: "prova senza sessione", unita: 1, giorni: 1 }) : undefined,
    }));
    assert.equal(r.status, 401, `${metodo} ${percorso}`);
    const corpo = (await r.json()) as { reason?: string };
    assert.equal(corpo.reason, "no-session", percorso);
  }
});

test("strutturale: la rotta è montata in route.ts accanto alle rotte admin", () => {
  const s = LEGGI("src/app/api/[[...route]]/route.ts");
  assert.ok(s.includes('.route("/admin/quota-persona", adminQuotaPersona)'));
});
