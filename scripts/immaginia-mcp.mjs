#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const DEFAULT_API_URL = "https://www.immaginia.com";
const REQUEST_TIMEOUT_MS = 20_000;
const MAX_RESPONSE_BYTES = 2_000_000;
const TOKEN_PATTERN = /^img_pat_[A-Za-z0-9_-]{43}$/;

const readConfiguration = () => {
  const token = process.env.IMMAGINIA_API_TOKEN?.trim();
  if (!token || !TOKEN_PATTERN.test(token)) {
    throw new Error(
      "IMMAGINIA_API_TOKEN is missing or invalid. Create one in Immaginia > Account > MCP access.",
    );
  }

  const rawUrl = process.env.IMMAGINIA_URL?.trim() || DEFAULT_API_URL;
  const url = new URL(rawUrl);
  const localHost = ["localhost", "127.0.0.1", "::1"].includes(url.hostname);
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("IMMAGINIA_URL must not contain credentials, query parameters, or fragments.");
  }
  if (url.protocol !== "https:" && !(url.protocol === "http:" && localHost)) {
    throw new Error("IMMAGINIA_URL must use HTTPS (HTTP is allowed only for localhost).");
  }
  url.pathname = url.pathname.replace(/\/$/, "");
  return { token, baseUrl: url.toString().replace(/\/$/, "") };
};

let configuration;
try {
  configuration = readConfiguration();
} catch (error) {
  const message = error instanceof Error ? error.message : "Invalid Immaginia MCP configuration.";
  console.error(`Immaginia MCP: ${message}`);
  process.exit(1);
}
const { token, baseUrl } = configuration;

const apiRequest = async (path, options = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl}/api/mcp${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
      redirect: "error",
      signal: controller.signal,
    });
    const declaredLength = Number(response.headers.get("content-length") || 0);
    if (declaredLength > MAX_RESPONSE_BYTES) {
      throw new Error("Immaginia returned an unexpectedly large response.");
    }
    const text = await response.text();
    if (Buffer.byteLength(text) > MAX_RESPONSE_BYTES) {
      throw new Error("Immaginia returned an unexpectedly large response.");
    }
    let payload = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      throw new Error(`Immaginia returned an invalid response (HTTP ${response.status}).`);
    }
    if (!response.ok) {
      const detail = typeof payload.error === "string" ? payload.error : `HTTP ${response.status}`;
      throw new Error(`Immaginia API error: ${detail}`);
    }
    return payload;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Immaginia API request timed out.");
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
};

const toolResult = (payload) => ({
  content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
  structuredContent: payload,
});

const safeTool = (handler) => async (...args) => {
  try {
    return await handler(...args);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Immaginia MCP error";
    return {
      isError: true,
      content: [{ type: "text", text: message }],
    };
  }
};

const server = new McpServer({ name: "immaginia", version: "1.0.0" });

server.registerTool(
  "immaginia_list_projects",
  {
    title: "List Immaginia projects",
    description: "List up to 100 projects owned by the authenticated Immaginia user.",
    inputSchema: z.object({}).strict(),
  },
  safeTool(async () => toolResult(await apiRequest("/projects"))),
);

// ── CREARE UN PROGETTO (31/7, richiesta di Marco) ───────────────────────────
// Fino a oggi questo server sapeva leggere e mettere in coda modifiche, ma non
// creare: «costruisci un progetto nuovo» non era rimandato, era impossibile.
//
// Serve un token con l'ambito `projects:write`, che i token emessi PRIMA del
// 31/7 non hanno: e' voluto, e la descrizione lo dice — altrimenti l'assistente
// legge un 403 e non capisce che deve solo rifare il token.
server.registerTool(
  "immaginia_create_project",
  {
    title: "Create an Immaginia project",
    description:
      "Create a new empty project (or template) owned by the authenticated user, then edit it with immaginia_apply_commands. " +
      "Requires a token with the projects:write scope: tokens issued before 31 July 2026 do not have it — create a new one in Account → MCP access. " +
      "Rate limited to 50 creations per hour per token.",
    inputSchema: z.object({
      name: z.string().trim().min(1).max(200).describe("Project name shown in the dashboard"),
      width: z.number().int().min(50).max(8000).describe("Canvas width in pixels"),
      height: z.number().int().min(50).max(8000).describe("Canvas height in pixels"),
      template: z
        .boolean()
        .optional()
        .describe("Create it as a reusable template instead of a normal project"),
    }).strict(),
    // Il `json` del documento NON e' un parametro: un assistente che scrive a
    // mano il JSON di Fabric produce fogli storti senza nessun errore. Si crea
    // vuoto e si compone con i comandi, che sono validati uno per uno.
  },
  safeTool(async (input) =>
    toolResult(
      await apiRequest("/projects", { method: "POST", body: JSON.stringify(input) }),
    )),
);

server.registerTool(
  "immaginia_inspect_project",
  {
    title: "Inspect an Immaginia project",
    description:
      "Inspect safe project metadata, pages, and editable object summaries. Embedded image data is redacted.",
    inputSchema: z.object({
      projectId: z.string().min(1).max(128).describe("Immaginia project ID"),
    }).strict(),
  },
  safeTool(async ({ projectId }) =>
    toolResult(await apiRequest(`/projects/${encodeURIComponent(projectId)}`))),
);

server.registerTool(
  "immaginia_apply_commands",
  {
    title: "Apply atomic editor commands",
    description:
      "Queue one atomic, validated command batch. The owner must open the project in Immaginia within 30 minutes; use command_status to confirm persistence.",
    inputSchema: z.object({
      projectId: z.string().min(1).max(128).describe("Immaginia project ID"),
      batchId: z.string().min(1).max(128).optional(),
      commands: z
        .array(z.record(z.unknown()))
        .min(1)
        .max(50)
        .describe("Versioned Immaginia editor commands; each command must use version 1"),
    }).strict(),
  },
  safeTool(async ({ projectId, batchId, commands }) =>
    toolResult(
      await apiRequest(`/projects/${encodeURIComponent(projectId)}/commands`, {
        method: "POST",
        body: JSON.stringify({
          batch: { version: 1, ...(batchId ? { batchId } : {}), source: "mcp", commands },
        }),
      }),
    )),
);

server.registerTool(
  "immaginia_command_status",
  {
    title: "Check command persistence",
    description:
      "Check whether a queued command batch is pending, claimed, applied, failed, or expired.",
    inputSchema: z.object({
      commandId: z.string().min(1).max(128).describe("Queue ID returned by apply_commands"),
    }).strict(),
  },
  safeTool(async ({ commandId }) =>
    toolResult(await apiRequest(`/commands/${encodeURIComponent(commandId)}`))),
);

server.registerTool(
  "immaginia_command_reference",
  {
    title: "Immaginia editor command reference",
    description: "Return the supported command version, types, limits, and compact examples.",
    inputSchema: z.object({}).strict(),
  },
  safeTool(async () =>
    toolResult({
      version: 1,
      limits: { commandsPerBatch: 50, objectIdsPerCommand: 100 },
      atomic: true,
      commandTypes: [
        "object.select",
        "object.addText",
        "object.addShape",
        "object.set",
        "object.move",
        "object.delete",
        "object.layer",
        "document.setBackground",
        "document.resize",
      ],
      examples: [
        {
          version: 1,
          type: "object.addShape",
          payload: {
            objectId: "hero_rectangle",
            shape: "rectangle",
            left: 120,
            top: 120,
            width: 640,
            height: 320,
            fill: "#F97316",
          },
        },
        {
          version: 1,
          type: "object.set",
          payload: { objectIds: ["hero_rectangle"], patch: { fill: "#111827" } },
        },
      ],
      note: "Inspect a project first to obtain stable objectId values. A batch is rolled back entirely if any command fails.",
    })),
);

const transport = new StdioServerTransport();
await server.connect(transport);
