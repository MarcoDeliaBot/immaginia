import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 192, TRANCHE 2 (lettera 221): le DUE rotte che aprono un template ora
// passano dal lettore unico. Idioma `contatti-rotte.test.ts`: route handler
// VERO, sessione firmata, `DATABASE_URL` al ripiego locale — con il database
// assente, il 200 col json del FILE è la misura del ripiego (e il 503 della
// copia è la misura della scrittura che non può avvenire).
// ─────────────────────────────────────────────────────────────────────────────

const BASE = "https://www.immaginia.com";
const SEGRETO = "prova-221-rotte-0123456789abcdef";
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

const sessione = async (userId: string): Promise<string> => {
  process.env.AUTH_SECRET = process.env.AUTH_SECRET || SEGRETO;
  const { encode } = await import("@auth/core/jwt");
  const token = await encode({
    token: { id: userId, sub: userId },
    secret: process.env.AUTH_SECRET as string,
    salt: NOME_COOKIE,
    maxAge: 3_600,
  });
  return `${NOME_COOKIE}=${token}`;
};

test("GET /templates/builtin-mega-sale senza sessione → 401", async () => {
  const { GET } = await handler();
  const r = await GET(new Request(BASE + "/api/projects/templates/builtin-mega-sale"));
  assert.equal(r.status, 401);
});

test("GET con sessione e database assente → 200 col json del FILE: il ripiego è la misura", async () => {
  // Questo 200 dice due cose insieme: la rotta esiste, e il lettore ha fatto
  // il suo ripiego (riga irraggiungibile → file). Se il lettore si dimentica
  // il ripiego, qui arriva 503 e la prova arrossisce.
  const { GET } = await handler();
  const cookie = await sessione("utente-221");
  const r = await GET(new Request(BASE + "/api/projects/templates/builtin-mega-sale", {
    headers: { cookie },
  }));
  assert.equal(r.status, 200);
  const corpo = (await r.json()) as { data: { json: string } };
  assert.ok(corpo.data.json.length > 100, "il json del file, non una stringa vuota");
});

test("GET con id inventato → 404 (né riga né file)", async () => {
  const { GET } = await handler();
  const cookie = await sessione("utente-221");
  const r = await GET(new Request(BASE + "/api/projects/templates/id-inventato-221", {
    headers: { cookie },
  }));
  assert.equal(r.status, 404);
});

test("POST /from-template con templateId built-in e database assente → 503", async () => {
  // La lettura riesce (file), ma COPIARE il progetto richiede il database:
  // 503 pulito, non un 500 grezzo.
  const { POST } = await handler();
  const cookie = await sessione("utente-221");
  const r = await POST(new Request(BASE + "/api/projects/from-template", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie },
    body: JSON.stringify({ templateId: "builtin-mega-sale" }),
  }));
  assert.equal(r.status, 503);
});

test("strutturale: UN SOLO BUILTIN_TEMPLATES.find in src/app/api + src/lib/server", () => {
  const leggiTutto = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = `${dir}/${e.name}`;
      return e.isDirectory() ? leggiTutto(p) : e.name.endsWith(".ts") ? [`${p}\n${readFileSync(p, "utf8")}`] : [];
    });
  const file = [...leggiTutto("src/app/api"), ...leggiTutto("src/lib/server")];
  const conFind = file.filter((t) => t.includes("BUILTIN_TEMPLATES.find"));
  assert.equal(conFind.length, 1, `trovati ${conFind.length}: solo template-sorgente.ts può cercare`);
  assert.ok(conFind[0]?.startsWith("src/lib/server/template-sorgente.ts"));
});

test("CONTROLLO POSITIVO: la riga vecchia rimessa in projects.ts arrossisce lo strutturale", () => {
  // La mutazione della lettera: si rimette la ricerca diretta nella rotta. Il
  // rilevatore è lo stesso della prova qui sopra: se non vedesse la riga
  // rimessa, varrebbe zero.
  const vecchio = 'BUILTIN_TEMPLATES.find((t) => t.id === id);';
  const sorgente = readFileSync("src/app/api/[[...route]]/projects.ts", "utf8");
  const mutato = sorgente.replace(
    "const sorgente = await sorgenteTemplate(id);",
    `const builtin = ${vecchio}`,
  );
  assert.notEqual(mutato, sorgente, "la mutazione non ha toccato niente");
  assert.ok(mutato.includes(vecchio), "il rilevatore non vedrebbe la riga vecchia");
});
