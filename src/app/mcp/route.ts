import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";

import { createImmaginiaMcpServer } from "../../../scripts/immaginia-mcp.mjs";
import { sfidaAutenticazione } from "@/lib/oauth/scoperta";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Accetta le due forme: il PAT di chi era già collegato, e l'access token OAuth
// di chi arriva da ChatGPT. La verifica vera la fa `authenticateApiToken` a
// valle, su ogni rotta: questa è solo la forma, e serve a non aprire una
// connessione al database per una stringa che non può essere un token.
const TOKEN_PATTERN = /^img_(?:pat|oat)_[A-Za-z0-9_-]{43}$/;
const API_BASE_URL = "https://www.immaginia.com";

/**
 * ⚠️ IL 401 DEVE DIRE DOVE ANDARE, ALTRIMENTI IL GIRO NON COMINCIA NEMMENO.
 *
 * RFC 9728 §5.1, che la specifica MCP richiama: la risposta non autorizzata
 * porta `resource_metadata=` con l'URL del documento di scoperta. È il primo
 * anello della catena — il client chiama `/mcp` senza credenziali apposta, per
 * farsi dire da questo header dove trovare l'authorization server.
 *
 * Senza, un client conforme vede «401» e si ferma: non ha nessun modo di
 * indovinare che questo server parli OAuth. Il PAT continuava a funzionare, il
 * che rende l'assenza ancora più difficile da notare.
 */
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
        "WWW-Authenticate": sfidaAutenticazione(),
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
      "Serve un Bearer token: un PAT Immaginia (Account → accesso MCP) oppure un " +
        "access token OAuth 2.1. La scoperta parte dall'header WWW-Authenticate.",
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
      // ⚠️ `WWW-Authenticate` VA ESPOSTO, o da un browser la scoperta è cieca.
      // Un client in pagina riceve il 401 ma non può LEGGERE l'header che gli
      // dice dove sta il documento di scoperta: il fetch riesce, l'header c'è
      // sul filo, e `response.headers.get()` torna null. Il giro si ferma con
      // un errore che non somiglia per niente alla sua causa.
      "Access-Control-Expose-Headers":
        "MCP-Protocol-Version, MCP-Session-Id, WWW-Authenticate",
      "Cache-Control": "no-store",
    },
  });
