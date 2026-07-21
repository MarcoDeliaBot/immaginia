import { createServer } from "node:http";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const token = `img_pat_${"A".repeat(43)}`;
const requests = [];
const mockApi = createServer(async (request, response) => {
  let body = "";
  for await (const chunk of request) body += chunk;
  requests.push({
    method: request.method,
    url: request.url,
    authorization: request.headers.authorization,
    body: body ? JSON.parse(body) : null,
  });

  response.setHeader("Content-Type", "application/json");
  if (request.headers.authorization !== `Bearer ${token}`) {
    response.statusCode = 401;
    response.end(JSON.stringify({ error: "Unauthorized" }));
    return;
  }
  if (request.url === "/api/mcp/projects") {
    response.end(JSON.stringify({ data: [{ id: "project-1", name: "Poster" }] }));
    return;
  }
  if (request.url === "/api/mcp/projects/project-1") {
    response.end(
      JSON.stringify({ data: { id: "project-1", document: { pages: [], objectCount: 0 } } }),
    );
    return;
  }
  if (request.url === "/api/mcp/projects/project-1/commands") {
    response.statusCode = 200;
    response.end(JSON.stringify({ data: { id: "queue-1", status: "pending" } }));
    return;
  }
  if (request.url === "/api/mcp/commands/queue-1") {
    response.end(JSON.stringify({ data: { id: "queue-1", status: "applied" } }));
    return;
  }
  response.statusCode = 404;
  response.end(JSON.stringify({ error: "Not found" }));
});

await new Promise((resolve) => mockApi.listen(0, "127.0.0.1", resolve));
const address = mockApi.address();
if (!address || typeof address === "string") throw new Error("Mock API did not start");

const cwd = fileURLToPath(new URL("..", import.meta.url));
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [fileURLToPath(new URL("../scripts/immaginia-mcp.mjs", import.meta.url))],
  cwd,
  env: {
    ...process.env,
    IMMAGINIA_API_TOKEN: token,
    IMMAGINIA_URL: `http://127.0.0.1:${address.port}`,
  },
  stderr: "pipe",
});
let stderr = "";
transport.stderr?.on("data", (chunk) => {
  stderr += String(chunk);
});

const client = new Client({ name: "immaginia-e2e", version: "1.0.0" });
try {
  await client.connect(transport);

  const listed = await client.listTools();
  const names = listed.tools.map((tool) => tool.name);
  check(names.length === 5, "il server espone soltanto i cinque strumenti previsti");
  check(names.includes("immaginia_apply_commands"), "lo strumento per i comandi è disponibile");
  check(
    listed.tools.every((tool) => tool.inputSchema?.additionalProperties === false),
    "gli input MCP rifiutano proprietà non dichiarate",
  );

  const projects = await client.callTool({
    name: "immaginia_list_projects",
    arguments: {},
  });
  check(projects.structuredContent?.data?.[0]?.id === "project-1", "elenca i progetti via API autenticata");

  const inspected = await client.callTool({
    name: "immaginia_inspect_project",
    arguments: { projectId: "project-1" },
  });
  check(inspected.structuredContent?.data?.document?.objectCount === 0, "ispeziona il documento sicuro");

  const missing = await client.callTool({
    name: "immaginia_inspect_project",
    arguments: { projectId: "missing" },
  });
  check(missing.isError === true, "converte gli errori API in errori tool leggibili");
  check(missing.content?.[0]?.text?.includes("Not found"), "mantiene un errore utile senza interrompere la sessione MCP");

  const queued = await client.callTool({
    name: "immaginia_apply_commands",
    arguments: {
      projectId: "project-1",
      batchId: "batch-e2e",
      commands: [
        {
          version: 1,
          type: "object.addShape",
          payload: { objectId: "shape-e2e", shape: "rectangle", fill: "#f97316" },
        },
      ],
    },
  });
  check(queued.structuredContent?.data?.status === "pending", "accoda un lotto editor atomico");
  const queuedRequest = requests.find((request) => request.url?.endsWith("/commands"));
  check(queuedRequest?.body?.batch?.source === "mcp", "marca in modo non falsificabile la provenienza MCP");
  check(queuedRequest?.body?.batch?.version === 1, "invia la versione del protocollo comandi");

  const status = await client.callTool({
    name: "immaginia_command_status",
    arguments: { commandId: "queue-1" },
  });
  check(status.structuredContent?.data?.status === "applied", "conferma l’avvenuto salvataggio del lotto");

  const reference = await client.callTool({
    name: "immaginia_command_reference",
    arguments: {},
  });
  check(reference.structuredContent?.atomic === true, "documenta esplicitamente l’atomicità");
  check(reference.structuredContent?.commandTypes?.length === 9, "documenta tutti i nove comandi supportati");

  check(requests.every((request) => request.authorization === `Bearer ${token}`), "autentica ogni richiesta HTTP col PAT");
  check(!stderr.includes(token), "non scrive mai il token nei log del protocollo");
} finally {
  await client.close().catch(() => undefined);
  await new Promise((resolve) => mockApi.close(resolve));
}

const cliPath = fileURLToPath(new URL("../scripts/immaginia-mcp.mjs", import.meta.url));
const invalidToken = spawnSync(process.execPath, [cliPath], {
  cwd,
  env: { ...process.env, IMMAGINIA_API_TOKEN: "not-a-token" },
  encoding: "utf8",
});
check(invalidToken.status !== 0, "rifiuta un PAT fuori formato prima di aprire il trasporto");
check(invalidToken.stderr.includes("missing or invalid"), "spiega la configurazione PAT non valida senza stack tecnico");

const insecureUrl = spawnSync(process.execPath, [cliPath], {
  cwd,
  env: {
    ...process.env,
    IMMAGINIA_API_TOKEN: token,
    IMMAGINIA_URL: "http://example.com",
  },
  encoding: "utf8",
});
check(insecureUrl.status !== 0, "rifiuta HTTP verso host non locale");
check(
  insecureUrl.stderr.includes("must use HTTPS") && !insecureUrl.stderr.includes(token),
  "l’errore di trasporto è utile e non rivela il PAT",
);

console.log(`\nMCP server: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
