// ⚠️ GLI ENDPOINT VERI, CHIAMATI DAVVERO (2/8).
//
// Stesso schema di `e2e/test-mcp-remote.ts`: si importa il route handler e gli
// si passa una `Request`. Non è una simulazione — è la stessa funzione che gira
// in produzione, montaggio Hono compreso. Se un giorno qualcuno smontasse
// `.route("/oauth", oauth)` da `route.ts`, queste prove diventerebbero rosse,
// mentre una prova sul modulo isolato resterebbe verde.
//
// Sta in `tests/` e non in `e2e/` perché non apre né un browser né un server:
// `test:unit` la raccoglie da sola con `tests/*.test.ts`, senza una riga in
// `package.json` — che in questo momento è il file più conteso del clone.
//
// ⚠️ QUI NON C'È UN DATABASE, E LE PROVE SONO SCELTE DI CONSEGUENZA.
// Ogni rifiuto verificato qui avviene PRIMA di `ensureOauthTables()`: è una
// proprietà del codice, non una fortuna, ed è anche il motivo per cui una
// richiesta malformata non apre mai una connessione. I percorsi che finiscono
// in una scrittura (registrazione riuscita, emissione, revoca) non si possono
// provare senza database: le loro REGOLE sono provate come funzioni pure in
// `tests/oauth-decisioni.test.ts`. Sta scritto qui perché nessuno legga questo
// file e concluda che il flusso intero è coperto.
import assert from "node:assert/strict";
import test from "node:test";

import { POST } from "@/app/api/[[...route]]/route";
import { POST as mcpPost } from "@/app/mcp/route";

const BASE = "https://www.immaginia.com";

const json = (percorso: string, corpo: unknown) =>
  new Request(`${BASE}/api/oauth/${percorso}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });

const form = (percorso: string, campi: Record<string, string>) =>
  new Request(`${BASE}/api/oauth/${percorso}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(campi).toString(),
  });

const PREFISSI_SEGRETI = ["img_oat_", "img_ort_", "img_cod_", "img_cs_", "img_pat_"];

/** Nessuna risposta di errore deve contenere qualcosa che somigli a un segreto. */
const senzaSegreti = async (r: Response, dove: string) => {
  // ⚠️ Si clona SUBITO: `Response` ha un corpo che si legge una volta sola, e
  // se la prova ha già fatto `.json()` questa funzione fallirebbe con un errore
  // che non c'entra niente con quello che sta verificando. (Successo qui, alla
  // prima esecuzione.)
  const testo = await (r.bodyUsed ? Promise.resolve("") : r.clone().text());
  const intestazioni = [...r.headers.entries()].map(([k, v]) => `${k}: ${v}`).join("\n");
  for (const p of PREFISSI_SEGRETI) {
    assert.ok(!testo.includes(p), `${dove}: "${p}" nel corpo della risposta`);
    assert.ok(!intestazioni.includes(p), `${dove}: "${p}" in un'intestazione`);
  }
};

// ── 2 · REGISTRAZIONE DINAMICA: I RIFIUTI ───────────────────────────────────

test("registrazione: senza redirect_uris è invalid_request", async () => {
  const r = await POST(json("register", { client_name: "Prova" }));
  assert.equal(r.status, 400);
  assert.equal((await r.json()).error, "invalid_request");
});

test("⚠️ registrazione: una redirect http su dominio vero è rifiutata", async () => {
  // È il controllo che impedisce di far viaggiare un codice di autorizzazione
  // in chiaro. Se cadesse, la registrazione riuscirebbe e nessuno vedrebbe
  // niente fino al giorno in cui qualcuno intercetta la rete.
  const r = await POST(
    json("register", { redirect_uris: ["http://chatgpt.com/connector/oauth/x"] }),
  );
  assert.equal(r.status, 400);
  await senzaSegreti(r, "register/http");
  assert.equal((await r.json()).error, "invalid_redirect_uri");
});

test("registrazione: un grant che non sappiamo fare è rifiutato subito", async () => {
  const r = await POST(
    json("register", {
      redirect_uris: ["https://chatgpt.com/connector/oauth/x"],
      grant_types: ["implicit"],
    }),
  );
  assert.equal(r.status, 400);
  assert.equal((await r.json()).error, "invalid_request");
});

test("⚠️ registrazione: non si può chiedere un ambito amministrativo", async () => {
  // Un client si registra DA SOLO. Se potesse dichiarare `tickets:read` e
  // ottenerlo, basterebbe una registrazione per mettersi in condizione di
  // chiedere le conversazioni del supporto alla prima persona che dice sì.
  const r = await POST(
    json("register", {
      redirect_uris: ["https://chatgpt.com/connector/oauth/x"],
      scope: "projects:read tickets:read",
    }),
  );
  assert.equal(r.status, 400);
  assert.equal((await r.json()).error, "invalid_scope");
});

// ── IL TOKEN ENDPOINT: I RIFIUTI PRIMA DEL DATABASE ─────────────────────────

test("token: un grant_type che non esiste è unsupported_grant_type", async () => {
  const r = await POST(form("token", { grant_type: "client_credentials" }));
  assert.equal(r.status, 400);
  await senzaSegreti(r, "token/grant");
  assert.equal((await r.json()).error, "unsupported_grant_type");
});

test("token: senza grant_type non si prosegue", async () => {
  const r = await POST(form("token", { code: "qualcosa" }));
  assert.equal(r.status, 400);
  assert.equal((await r.json()).error, "unsupported_grant_type");
});

test("⚠️ token: le risposte non si mettono mai in cache", async () => {
  // RFC 6749 §5.1. Senza `no-store` un proxy intermedio può conservare una
  // risposta con dentro un access token e servirla a qualcun altro.
  const r = await POST(form("token", { grant_type: "client_credentials" }));
  assert.match(r.headers.get("cache-control") ?? "", /no-store/);
});

test("⚠️ le risposte OAuth sono leggibili da un'altra origine", async () => {
  // NON si prova il preflight, perche' non c'e': `route.ts` non esporta
  // `OPTIONS`, quindi una richiesta OPTIONS non arriva mai a Hono. Provarlo
  // sarebbe la prova che passa per il motivo sbagliato — verde su un gestore
  // irraggiungibile. Sta scritto in `oauth.ts`, con la conseguenza.
  const r = await POST(form("token", { grant_type: "client_credentials" }));
  assert.equal(r.headers.get("access-control-allow-origin"), "*");
});

// ── LA REVOCA (RFC 7009) ────────────────────────────────────────────────────

test("⚠️ revoca: un token che non esiste dà comunque 200", async () => {
  // Prescritto da RFC 7009 §2.2, e non è cortesia: un 404 direbbe a chi prova
  // che il valore appena mandato era buono.
  const r = await POST(form("revoke", { token: "" }));
  assert.equal(r.status, 200);
});

// ── 7 · /mcp CON OAUTH, E 8 · LA COMPATIBILITÀ CON IL PAT ───────────────────

const mcp = (autorizzazione?: string) =>
  new Request(`${BASE}/mcp`, {
    method: "POST",
    headers: {
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
      ...(autorizzazione ? { Authorization: autorizzazione } : {}),
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2025-11-25",
        capabilities: {},
        clientInfo: { name: "prova", version: "1.0.0" },
      },
    }),
  });

test("⚠️ /mcp senza credenziali dice DOVE trovare l'authorization server", async () => {
  // È il primo anello: un client conforme chiama senza token apposta. Senza
  // `resource_metadata` legge «401» e si ferma, e da fuori sembra un server
  // che non parla OAuth.
  const r = await mcpPost(mcp());
  assert.equal(r.status, 401);
  const sfida = r.headers.get("www-authenticate") ?? "";
  assert.match(sfida, /resource_metadata="https:\/\/www\.immaginia\.com\/\.well-known\/oauth-protected-resource\/mcp"/);
  assert.match(sfida, /scope="projects:read projects:write assets:write"/);
  await senzaSegreti(r, "mcp/401");
});

test("⚠️ /mcp espone WWW-Authenticate al browser, o la scoperta è cieca", async () => {
  // Un client in pagina riceve il 401 ma non può LEGGERE l'header: il fetch
  // riesce, l'header c'è sul filo, e `headers.get()` torna null.
  const { OPTIONS: mcpOptions } = await import("@/app/mcp/route");
  const pre = await mcpOptions();
  assert.match(
    pre.headers.get("access-control-expose-headers") ?? "",
    /WWW-Authenticate/i,
  );
});

test("/mcp rifiuta una stringa che non ha la forma di un token", async () => {
  const r = await mcpPost(mcp("Bearer non-un-token"));
  assert.equal(r.status, 401);
});

test("⚠️ /mcp accetta la forma dell'access token OAuth (img_oat_)", async () => {
  // È la compatibilità nuova. Prima del 2/8 questa richiesta prendeva 401 per
  // la FORMA, prima ancora di arrivare al database: nessun token OAuth sarebbe
  // mai potuto entrare.
  const r = await mcpPost(mcp(`Bearer img_oat_${"a".repeat(43)}`));
  assert.equal(r.status, 200);
  const corpo = await r.json();
  assert.equal(corpo.result.serverInfo.name, "immaginia");
});

test("⚠️ /mcp continua ad accettare il PAT: nessuna regressione", () =>
  mcpPost(mcp(`Bearer img_pat_${"a".repeat(43)}`)).then(async (r) => {
    // La promessa fatta a chi era già collegato: il server MCP locale e i
    // client configurati non devono accorgersi di niente.
    assert.equal(r.status, 200);
    const corpo = await r.json();
    assert.equal(corpo.result.serverInfo.name, "immaginia");
  }));

test("⚠️ nessuna risposta di /mcp contiene un segreto", async () => {
  await senzaSegreti(await mcpPost(mcp()), "mcp/anonimo");
  await senzaSegreti(await mcpPost(mcp("Bearer non-un-token")), "mcp/malformato");
});
