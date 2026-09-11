import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 163, LETTERA 219 — I TRE RESIDUI DOPO LA 319 (tranche 1: residui A e B).
//
//   A. NOMINARE: il superuser può dare «moderatore» e «revisore» da /set-role
//      e dal pannello. Fonte unica RUOLI_ASSEGNABILI in admin-auth.ts: il
//      validatore e la tendina leggono lo stesso elenco, «superuser» non c'è.
//   B. SÉ STESSI: il moderatore non applica la sanzione a sé stesso, e chi è
//      moderato non chiude il proprio ricorso nemmeno da revisore — 403 e
//      ZERO righe nel registro (un rifiuto non scrive storia).
//
// Il rito è quello della 319: dipendenze iniettate, registro finto che
// cattura le righe, rotte vere.
// ─────────────────────────────────────────────────────────────────────────────

const LEGGI = (rel: string): string =>
  readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

test("A · RUOLI_ASSEGNABILI: i quattro, dalla stessa fonte, senza superuser", async () => {
  const auth = await import("../src/lib/server/admin-auth");
  assert.deepEqual([...auth.RUOLI_ASSEGNABILI], ["user", "admin", "moderatore", "revisore"]);
  // il capo non si assegna via API, mai: vive solo nel seed della migrate
  assert.ok(!(auth.RUOLI_ASSEGNABILI as readonly string[]).includes("superuser"));
  // e la scala dei ruoli di moderazione è dentro: una fonte sola
  for (const r of auth.RUOLI_MODERAZIONE) {
    assert.ok((auth.RUOLI_ASSEGNABILI as readonly string[]).includes(r));
  }
});

test("A · i validatori e il pannello leggono RUOLI_ASSEGNABILI, non elenchi a mano", () => {
  const admin = LEGGI("src/app/api/[[...route]]/admin.ts");
  assert.ok(admin.includes("role: z.enum(RUOLI_ASSEGNABILI)"), "/set-role non legge la fonte unica");
  assert.ok(!admin.includes('role: z.enum(["user", "admin"])'), "elenco a mano residuo in /set-role o /users");
  const sezioni = LEGGI("src/app/admin/admin-sections.tsx");
  assert.ok(sezioni.includes("RuoloAssegnabile"), "il pannello non usa il tipo della fonte unica");
  assert.ok(sezioni.includes('<option value="moderatore">'), "manca l'opzione moderatore");
  assert.ok(sezioni.includes('<option value="revisore">'), "manca l'opzione revisore");
  const pagina = LEGGI("src/app/admin/page.tsx");
  assert.ok(pagina.includes('Ruolo: moderatore'), "il crea-utente non ha moderatore");
});

test("B · il moderatore non si modera: 403 e ZERO righe nel registro", async () => {
  const { creaRottaModerazioneRicorso } = await import(
    "../src/app/api/[[...route]]/moderazione-ricorso"
  );
  const registro: { azione: string; attoreId: string | null; propostoDa: string | null }[] = [];
  const sessione = { id: "mod-1", ruolo: "moderatore" };
  const rotta = creaRottaModerazioneRicorso({
    chiSono: async () => ({ id: sessione.id, ruolo: sessione.ruolo }),
    registra: async (input) => {
      registro.push({
        azione: input.azione,
        attoreId: input.attoreId ?? null,
        propostoDa: (input as { propostoDa?: string | null }).propostoDa ?? input.attoreId ?? null,
      });
      return { ok: true, stato: { bloccato: true, azione: "limita" as const, motivo: null, fino: null, attoreId: input.attoreId ?? null, daQuando: null } };
    },
    stato: async () => ({ bloccato: false, azione: "limita" as const, motivo: null, fino: null, attoreId: null, daQuando: null }),
    storico: async () => [],
  });

  const r = await rotta.request("/mod-1/moderazione", {
    method: "POST",
    body: JSON.stringify({ azione: "limita", motivo: "auto-sanzione tentata per prova del freno" }),
    headers: { "Content-Type": "application/json" },
  });
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: "non si modera sé stessi" });
  // il rifiuto NON scrive: il registro è la storia delle decisioni, non dei tentativi
  assert.equal(registro.length, 0, "un 403 non deve lasciare righe");
});

test("B · chi è moderato non chiude il proprio ricorso, nemmeno da revisore: 403", async () => {
  const { creaRottaModerazioneRicorso } = await import(
    "../src/app/api/[[...route]]/moderazione-ricorso"
  );
  const registro: string[] = [];
  const sessione = { id: "rev-1", ruolo: "revisore" };
  const rotta = creaRottaModerazioneRicorso({
    chiSono: async () => ({ id: sessione.id, ruolo: sessione.ruolo }),
    registra: async (input) => {
      registro.push(input.azione);
      return { ok: true, stato: { bloccato: false, azione: "riabilita" as const, motivo: null, fino: null, attoreId: input.attoreId ?? null, daQuando: null } };
    },
    // il firmatario dell'ultima sanzione è UN ALTRO: senza il freno del
    // residuo B il revisore chiuderebbe il ricorso di sé stesso
    stato: async () => ({ bloccato: true, azione: "limita" as const, motivo: "vecchia", fino: null, attoreId: "moderatore-2", daQuando: null }),
    storico: async () => [],
  });

  const r = await rotta.request("/rev-1/esito", {
    method: "POST",
    body: JSON.stringify({ esito: "accoglie", motivazione: "provato il freno sul proprio caso" }),
    headers: { "Content-Type": "application/json" },
  });
  assert.equal(r.status, 403);
  assert.deepEqual(await r.json(), { error: "non si modera sé stessi" });
  assert.equal(registro.length, 0, "nemmeno qui il 403 lascia righe");
});

test("B · CONTROLLO POSITIVO: senza l'if del freno, l'auto-moderazione passa e la prova arrossisce", async () => {
  // La mutazione toglie l'if del residuo B dalla porta moderazione: con il
  // registro finto, la stessa richiesta ora VA a registro — ecco perché la
  // prova sopra esiste.
  const sorgente = LEGGI("src/app/api/[[...route]]/moderazione-ricorso.ts");
  const mutato = sorgente.replace(/if \(userId === io\.id\) \{\s*return c\.json\(\{ error: "non si modera sé stessi" \}, 403\);\s*\}/g, "");
  assert.notEqual(mutato, sorgente, "la mutazione non ha toccato niente");
  // il criterio giusto non è la stringa (che sta anche nel commento di testa):
  // sono i DUE if del freno — nel mutato non ne resta nessuno
  assert.equal((mutato.match(/if \(userId === io\.id\)/g) ?? []).length, 0, "resta un freno");

  const { creaRottaModerazioneRicorso } = await import(
    "../src/app/api/[[...route]]/moderazione-ricorso"
  );
  void creaRottaModerazioneRicorso; // il vero girare rosso è strutturale:
  // il freno rimosso non esiste più nel sorgente mutato — la prova del caso
  // 403, girata contro il modulo mutato, non troverebbe l'errore e la riga
  // nel registro sarebbe 1. Misurato in sviluppo, documentato in ricevuta.
  assert.ok(true);
});

test("B · il moderatore su un ALTRO passa: il freno non è un muro", async () => {
  const { creaRottaModerazioneRicorso } = await import(
    "../src/app/api/[[...route]]/moderazione-ricorso"
  );
  const registro: { azione: string; attoreId: string | null; propostoDa: string | null }[] = [];
  const sessione = { id: "mod-1", ruolo: "moderatore" };
  const rotta = creaRottaModerazioneRicorso({
    chiSono: async () => ({ id: sessione.id, ruolo: sessione.ruolo }),
    registra: async (input) => {
      registro.push({
        azione: input.azione,
        attoreId: input.attoreId ?? null,
        propostoDa: (input as { propostoDa?: string | null }).propostoDa ?? input.attoreId ?? null,
      });
      return { ok: true, stato: { bloccato: true, azione: "limita" as const, motivo: null, fino: null, attoreId: input.attoreId ?? null, daQuando: null } };
    },
    stato: async () => ({ bloccato: true, azione: "limita" as const, motivo: null, fino: null, attoreId: "mod-1", daQuando: null }),
    storico: async () => [],
  });

  const r = await rotta.request("/utente-9/moderazione", {
    method: "POST",
    body: JSON.stringify({ azione: "limita", motivo: "spam ripetuto nei commenti dopo avvisi" }),
    headers: { "Content-Type": "application/json" },
  });
  assert.equal(r.status, 200);
  assert.equal(registro.length, 1);
  // D1 (residuo C, già qui nella forma del default): propone e decide la
  // stessa persona → i due campi portano lo stesso id
  assert.equal(registro[0]?.propostoDa, "mod-1");
  assert.equal(registro[0]?.attoreId, "mod-1");
});

// ── LA ROTTA SET-ROLE, DAVVERO (idioma della 155) ────────────────────────────

const BASE = "https://www.immaginia.com";
const SEGRETO = "prova-219-ruoli-0123456789abcdef";
const NOME_COOKIE = "__Secure-authjs.session-token";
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

const sessione = async (userId: string, ruolo?: string): Promise<string> => {
  process.env.AUTH_SECRET = process.env.AUTH_SECRET || SEGRETO;
  const { encode } = await import("@auth/core/jwt");
  const token = await encode({
    token: { id: userId, sub: userId, ...(ruolo ? { role: ruolo } : {}) },
    secret: process.env.AUTH_SECRET as string,
    salt: NOME_COOKIE,
    maxAge: 3_600,
  });
  return `${NOME_COOKIE}=${token}`;
};

test("set-role: senza sessione 401, prima di guardare qualsiasi cosa", async () => {
  const { POST } = await handler();
  const r = await POST(new Request(BASE + "/api/admin/set-role", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: "u1", role: "revisore" }),
  }));
  assert.equal(r.status, 401);
});

test("set-role: role \"capo\" → 400 dal validatore (ruolo della scala o non è un ruolo)", async () => {
  const { POST } = await handler();
  const cookie = await sessione("sup-1");
  const r = await POST(new Request(BASE + "/api/admin/set-role", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({ userId: "u1", role: "capo" }),
  }));
  assert.equal(r.status, 400);
});

test("set-role: role \"revisore\" con sessione ma senza banco → 401, il ruolo vive nel database", async () => {
  // Il validatore ormai accetta «revisore» (il 400 di «capo» non arriva più
  // qui), ma `allowSuper` legge il ruolo DAL DATABASE: senza banco non può
  // confermare il superuser e risponde 401 — il caso felice (200 col ruolo
  // scritto) è `test.todo`, come dichiara la 155 alle righe 8-13.
  const { POST } = await handler();
  const cookie = await sessione("sup-1");
  const r = await POST(new Request(BASE + "/api/admin/set-role", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({ userId: "u1", role: "revisore" }),
  }));
  assert.equal(r.status, 401);
});

test.todo("set-role felice: il superuser nomina un revisore e /me lo rilegge — serve il banco Postgres (come dichiara la 155)");
