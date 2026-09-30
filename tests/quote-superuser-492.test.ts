import assert from "node:assert/strict";
import test from "node:test";

import {
  campoCheAlza,
  concedeDiPiu,
  creaRottaLimitiPiani,
  VERSI,
} from "../src/app/api/[[...route]]/admin-limiti-piani";
import {
  baseDelListino,
  limitiEffettivi,
  type LimitiEffettivi,
  type QuotePiano,
} from "../src/lib/server/limiti-piani";
import type { Piano } from "../src/features/prezzi/listino";

// ─────────────────────────────────────────────────────────────────────────────
// LETTERA 492 (voce 161) — ALZARE UNA QUOTA È SPESA, NON AMMINISTRAZIONE.
//
// Il banco è quello della rotta gemella `admin-quota-persona-218` (rito della
// 125): la rotta VERA con le dipendenze finte — chi-sono finto, stato dei
// limiti finto, salvataggio che cattura. La prova dei quattro esiti che la
// lettera chiede, più le pieghe del verso (il campo assente che risale al
// listino È un aumento; `aiGiorno: null` = nessun tetto è il massimo aumento).
//
// Nessun servizio a pagamento: il salvataggio è una funzione del banco.
// ─────────────────────────────────────────────────────────────────────────────

/** Lo stato finto costruito colle LEGGI vere della lib: base del listino più
 *  le sovrascritture — gli effettivi che il pannello mostra adesso. */
const statoDi = (
  sovrascritture: Partial<Record<Piano, Partial<QuotePiano>>>,
): LimitiEffettivi => {
  const vere = sovrascritture as LimitiEffettivi["sovrascritture"];
  return {
    base: baseDelListino(),
    sovrascritture: vere,
    effettivi: limitiEffettivi(vere),
    versione: 7,
    aggiornatoIl: "2026-09-30T00:00:00.000Z",
    aggiornatoDa: "chi-era-prima",
  };
};

type Scritto = { sovr: unknown; aggiornatoDa: string | null } | null;

const montaggio = (sessione: { id: string | null; ruolo: string | null }, stato: LimitiEffettivi) => {
  let scritto: Scritto = null;
  const rotta = creaRottaLimitiPiani({
    chiSono: async () => sessione,
    // la porta larga di oggi (superuser o chiave d'avvio a trono vuoto): nel
    // banco si assume aperta — ciò che si prova è la leva DENTRO la porta
    portaLarga: async () => true,
    leggi: async () => stato,
    salva: async (sovr, aggiornatoDa) => {
      scritto = { sovr, aggiornatoDa };
      return { ok: true, versione: stato.versione + 1 };
    },
    azzera: async () => true,
  });
  const put = async (sovrascritture: unknown) =>
    rotta.request("/", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sovrascritture }),
    });
  return { put, deposito: () => scritto };
};

test("l'admin abbassa → 200, e la riga porta il suo nome", async () => {
  // lo stato ha la quota AI del gratis sopra al listino: rientrarla è frenare
  const m = montaggio({ id: "admin-1", ruolo: "admin" }, statoDi({ gratis: { aiMese: 200 } }));
  const r = await m.put({ gratis: { aiMese: 100 } });
  const testo = await r.text();
  assert.equal(r.status, 200, testo);
  const corpo = JSON.parse(testo) as { ok: boolean; versione: number };
  assert.equal(corpo.ok, true);
  assert.equal(corpo.versione, 8, "la versione avanza di uno");
  const scritto = m.deposito() as NonNullable<Scritto>;
  assert.equal(scritto.aggiornatoDa, "admin-1");
});

test("l'admin alza → 401 «not-superuser», e il deposito non cambia", async () => {
  const m = montaggio({ id: "admin-1", ruolo: "admin" }, statoDi({ gratis: { aiMese: 100 } }));
  const r = await m.put({ gratis: { aiMese: 5000 } });
  assert.equal(r.status, 401);
  assert.deepEqual(await r.json(), { error: "Unauthorized", reason: "not-superuser" });
  assert.equal(m.deposito(), null, "un rifiuto non scrive niente");
});

test("il superuser alza → 200", async () => {
  const m = montaggio({ id: "super-1", ruolo: "superuser" }, statoDi({ gratis: { aiMese: 100 } }));
  const r = await m.put({ gratis: { aiMese: 5000 } });
  const testo = await r.text();
  assert.equal(r.status, 200, testo);
  const scritto = m.deposito() as NonNullable<Scritto>;
  assert.equal(scritto.aggiornatoDa, "super-1");
});

test("l'admin col cambio misto (uno su, uno giù) → 401 per intero", async () => {
  const m = montaggio(
    { id: "admin-1", ruolo: "admin" },
    statoDi({ gratis: { aiMese: 100, spazioMB: 5000 } }),
  );
  const r = await m.put({ gratis: { aiMese: 9999, spazioMB: 1 } });
  assert.equal(r.status, 401);
  assert.deepEqual(await r.json(), { error: "Unauthorized", reason: "not-superuser" });
  assert.equal(m.deposito(), null, "la richiesta è tutta o niente: il campo che abbassa non passa da solo");
});

test("il campo ASSENTE dal corpo che risale al listino è un aumento", async () => {
  // la sovrascrittura aveva ABBASSATO la quota AI del gratis a 20 (il listino
  // dice 40): mandare la richiesta senza quel campo la riporta a 40 — anche
  // questo è alzare
  const m = montaggio({ id: "admin-1", ruolo: "admin" }, statoDi({ gratis: { aiMese: 20 } }));
  const r = await m.put({ gratis: { spazioMB: 10 } });
  assert.equal(r.status, 401);
  assert.deepEqual(await r.json(), { error: "Unauthorized", reason: "not-superuser" });
  assert.equal(m.deposito(), null);
});

test("il verso di aiGiorno: numero → null (nessun tetto) è alzare; null → numero è stringere", async () => {
  // il superuser di oggi non ha tetto giornaliero: toglirlo all'admin è alzare
  const m = montaggio({ id: "admin-1", ruolo: "admin" }, statoDi({ ultra: { aiGiorno: 5 } }));
  const alza = await m.put({ ultra: {} });
  assert.equal(alza.status, 401);
  assert.equal(m.deposito(), null);
  // mentre mettere un tetto dove non c'era è stringere: l'admin può
  const m2 = montaggio({ id: "admin-2", ruolo: "admin" }, statoDi({}));
  const stringe = await m2.put({ ultra: { aiGiorno: 5 } });
  const testo = await stringe.text();
  assert.equal(stringe.status, 200, testo);
});

test("l'anonimo resta fuori anche per abbassare: 401 no-session", async () => {
  const m = montaggio({ id: null, ruolo: null }, statoDi({ gratis: { aiMese: 200 } }));
  const r = await m.put({ gratis: { aiMese: 100 } });
  assert.equal(r.status, 401);
  assert.deepEqual(await r.json(), { error: "Unauthorized", reason: "no-session" });
  assert.equal(m.deposito(), null);
});

test("i predetti del verso: null è il massimo, mai più permissivo il contrario", () => {
  assert.equal(concedeDiPiu(null, 5), true, "null = nessun tetto: più di qualunque numero");
  assert.equal(concedeDiPiu(5, null), false, "un numero non concede mai più di nessun tetto");
  assert.equal(concedeDiPiu(null, null), false, "null su null: nessun cambio");
  assert.equal(concedeDiPiu(10, 10), false, "uguale non alza");
  assert.equal(concedeDiPiu(11, 10), true);
  assert.equal(concedeDiPiu(9, 10), false);
});

test("campoCheAlza dice CHI alza: il primo piano-campo che concede di più", () => {
  const base = baseDelListino();
  const attuali = limitiEffettivi({ gratis: { aiMese: 100 } });
  const nuovi = limitiEffettivi({ gratis: { aiMese: 200, spazioMB: 1 } });
  const colpevole = campoCheAlza(attuali, nuovi);
  assert.deepEqual(colpevole, { piano: "gratis", campo: "aiMese" });
  // e su stati identici non accusa nessuno
  assert.equal(campoCheAlza(base, base), null);
});

test("l'elenco dei versi copre esattamente i sei campi del documento", () => {
  assert.deepEqual(Object.keys(VERSI).sort(), [
    "aiGiorno",
    "aiMese",
    "brandKit",
    "canzoniBonus",
    "canzoniMese",
    "spazioMB",
  ]);
  for (const verso of Object.values(VERSI)) {
    assert.match(verso, /più-grande = più-permissivo/, `${verso}: il verso è dichiarato`);
  }
});
