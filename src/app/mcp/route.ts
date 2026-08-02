import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { createImmaginiaMcpServer } from "../../../scripts/immaginia-mcp.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TOKEN_PATTERN = /^img_pat_[A-Za-z0-9_-]{43}$/;
const API_BASE_URL = "https://www.immaginia.com";

const jsonError = (status: number, error: string, dettaglio: string) =>
  Response.json(
    {
      jsonrpc: "2.0",
      error: { code: status === 401 ? -32001 : -32600, message: error, data: { dettaglio } },
      id: null,
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "WWW-Authenticate": 'Bearer realm="Immaginia MCP"',
      },
    },
  );

const bearerToken = (request: Request) => {
  const authorization = request.headers.get("authorization")?.trim() ?? "";
  if (!authorization.toLowerCase().startsWith("bearer ")) return null;
  const token = authorization.slice(7).trim();
  return TOKEN_PATTERN.test(token) ? token : null;
};

const handleMcpRequest = async (request: Request) => {
  const token = bearerToken(request);
  if (!token) {
    return jsonError(
      401,
      "autenticazione-richiesta",
      "Usa un token Immaginia valido come Bearer token.",
    );
  }

  const server = createImmaginiaMcpServer({ token, baseUrl: API_BASE_URL });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request, {
      authInfo: { token, clientId: "chatgpt", scopes: [] },
    });
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");
    headers.set("X-Content-Type-Options", "nosniff");
    return new Response(response.body, { status: response.status, headers });
  } finally {
    await transport.close().catch(() => undefined);
    await server.close().catch(() => undefined);
  }
};

export const POST = handleMcpRequest;
export const GET = handleMcpRequest;
export const DELETE = handleMcpRequest;

export const OPTIONS = () =>
  new Response(null, {
    status: 204,
    headers: {
      Allow: "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers":
        "Authorization, Content-Type, MCP-Protocol-Version, MCP-Session-Id, Last-Event-ID",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Origin": "https://chatgpt.com",
      "Access-Control-Expose-Headers": "MCP-Protocol-Version, MCP-Session-Id",
      "Cache-Control": "no-store",
    },
  });
