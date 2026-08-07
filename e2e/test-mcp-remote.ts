import assert from "node:assert/strict";
import test from "node:test";

import { POST } from "../src/app/mcp/route";

const endpoint = "https://www.immaginia.com/mcp";
const token = `img_pat_${"a".repeat(43)}`;

const mcpRequest = (body: unknown, authorization?: string) =>
  new Request(endpoint, {
    method: "POST",
    headers: {
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
      ...(authorization ? { Authorization: authorization } : {}),
    },
    body: JSON.stringify(body),
  });

test("remote MCP refuses missing and malformed bearer tokens", async () => {
  const missing = await POST(
    mcpRequest({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }),
  );
  assert.equal(missing.status, 401);
  assert.match(missing.headers.get("www-authenticate") ?? "", /Bearer/);

  const malformed = await POST(
    mcpRequest(
      { jsonrpc: "2.0", id: 1, method: "initialize", params: {} },
      "Bearer not-a-token",
    ),
  );
  assert.equal(malformed.status, 401);
});

test("remote MCP completes the initialization handshake", async () => {
  const response = await POST(
    mcpRequest(
      {
        jsonrpc: "2.0",
        id: 1,
        method: "initialize",
        params: {
          protocolVersion: "2025-11-25",
          capabilities: {},
          clientInfo: { name: "test-client", version: "1.0.0" },
        },
      },
      `Bearer ${token}`,
    ),
  );
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /application\/json/);
  const payload = await response.json();
  assert.equal(payload.jsonrpc, "2.0");
  assert.equal(payload.result.serverInfo.name, "immaginia");
  assert.equal(payload.result.serverInfo.version, "1.1.0");
});

test("remote MCP exposes the complete Immaginia tool catalogue", async () => {
  const response = await POST(
    mcpRequest(
      { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} },
      `Bearer ${token}`,
    ),
  );
  assert.equal(response.status, 200);
  const payload = await response.json();
  const names = payload.result.tools.map((tool: { name: string }) => tool.name);
  // 14 dal 7/8: e' entrato `immaginia_duplicate_project` (issue #3). Il numero
  // e' scritto a mano apposta — se un giorno ne comparisse uno che nessuno ha
  // aggiunto di proposito, questa riga lo direbbe.
  assert.equal(names.length, 14);
  assert.ok(names.includes("immaginia_create_complete_project"));
  assert.ok(names.includes("immaginia_duplicate_project"));
  assert.ok(names.includes("immaginia_inspect_project"));
});
