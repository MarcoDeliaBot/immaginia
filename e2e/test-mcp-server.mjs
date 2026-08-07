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
  if (request.url === "/api/mcp/tickets") {
    response.end(JSON.stringify({ data: [{ id: "t1", subject: "Non riesco a esportare", status: "aperto" }] }));
    return;
  }
  if (request.url === "/api/mcp/tickets/t1") {
    response.end(JSON.stringify({ data: { ticket: { id: "t1" }, messaggi: [{ id: "m1", fromAdmin: false, text: "aiuto", bozza: false }] } }));
    return;
  }
  if (request.url === "/api/mcp/tickets/t1/bozza") {
    response.end(JSON.stringify({ data: { id: "b1", ticketId: "t1", stato: "bozza", nota: "non e' stata inviata: comparira' nel pannello, e la manda una persona" } }));
    return;
  }
  if (request.url === "/api/mcp/projects/completo") {
    response.end(
      JSON.stringify({
        data: {
          id: "project-3",
          name: "Post",
          url: "/editor/project-3",
          oggetti: 3,
          asset: 1,
          saltati: [],
          miniatura: "assente: si genera alla prima apertura del progetto",
        },
      }),
    );
    return;
  }
  if (request.url === "/api/mcp/projects") {
    // Dallo stesso indirizzo passano due cose diverse: GET elenca, POST crea
    // (31/7). Si distingue sul METODO, come fa la rotta vera.
    if (request.method === "POST") {
      response.end(
        JSON.stringify({
          data: { id: "project-2", name: "Volantino", width: 1080, height: 1350, url: "/editor/project-2" },
        }),
      );
      return;
    }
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
  // L'elenco e' scritto per intero, non contato: un numero dice che sono sei,
  // un elenco dice QUALI. Il giorno in cui qualcuno ne aggiunge uno che legge
  // gli utenti o cancella progetti, questa riga diventa rossa e lo nomina —
  // che e' l'unica cosa che conta su una superficie esposta a un assistente.
  const ATTESI = [
    "immaginia_apply_commands",
    "immaginia_command_reference",
    "immaginia_command_status",
    "immaginia_create_complete_project",
    "immaginia_create_project",
    "immaginia_draft_ticket_reply",
    "immaginia_duplicate_project",
    "immaginia_inspect_project",
    "immaginia_list_projects",
    "immaginia_list_tickets",
    "immaginia_list_users",
    "immaginia_propose_moderation",
    "immaginia_propose_user_change",
    "immaginia_read_ticket",
  ];
  check(
    JSON.stringify([...names].sort()) === JSON.stringify(ATTESI),
    `il server espone esattamente i quattordici strumenti previsti (${[...names].sort().join(", ")})`,
  );
  check(names.includes("immaginia_apply_commands"), "lo strumento per i comandi è disponibile");
  check(
    listed.tools.every((tool) => tool.inputSchema?.additionalProperties === false),
    "gli input MCP rifiutano proprietà non dichiarate",
  );

  // ── OGNI STRUMENTO CHE CREA OFFRE DI RITENTARE SENZA DOPPIONI (voce 81) ──
  // ⚠️ L'elenco si DERIVA dai nomi, non si scrive a mano: uno strumento nuovo
  // che crea qualcosa entra da solo in questo controllo, e se si dimentica la
  // chiave lo dice. Scritto a mano, il prossimo `immaginia_create_qualcosa`
  // nascerebbe senza protezione e nessuno se ne accorgerebbe.
  const creano = listed.tools.filter((t) => /_create_|_duplicate_/.test(t.name));
  const senzaChiave = creano
    .filter((t) => !("idempotencyKey" in (t.inputSchema?.properties ?? {})))
    .map((t) => t.name);
  check(
    creano.length >= 3 && senzaChiave.length === 0,
    `ogni strumento che crea accetta idempotencyKey (${creano.length} controllati${senzaChiave.length ? ", senza: " + senzaChiave.join(", ") : ""})`,
  );
  // E la descrizione deve dire A COSA SERVE: un assistente non sa cosa sia
  // un'«idempotency key», sa cosa sia «ritentare senza creare due progetti».
  check(
    creano.every((t) =>
      /retry|retries/i.test(t.inputSchema?.properties?.idempotencyKey?.description ?? ""),
    ),
    "e la spiega in termini di ritentativo, non col nome tecnico",
  );

  const toolCompleto = listed.tools.find((tool) => tool.name === "immaginia_create_complete_project");
  check(
    JSON.stringify(toolCompleto?.inputSchema?.required) === JSON.stringify(["brief"]),
    "create_complete_project richiede soltanto brief",
  );
  check(
    toolCompleto?.description?.includes("corsi di scrap booking online") &&
      toolCompleto.description.includes("short noun phrase") &&
      toolCompleto.description.startsWith("DEFAULT TOOL"),
    "tools/list espone il routing esplicito per una frase nominale breve",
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

  // ── CREARE UN PROGETTO (31/7) ──
  // Si guarda il CORPO che parte, non solo che lo strumento risponda: uno
  // strumento che accetta le misure e poi manda altro passerebbe qualunque
  // controllo sulla risposta.
  const creato = await client.callTool({
    name: "immaginia_create_project",
    arguments: { name: "Volantino", width: 1080, height: 1350 },
  });
  check(creato.structuredContent?.data?.id === "project-2", "crea un progetto e ne torna l’id");
  const creazione = requests.find((r) => r.method === "POST" && r.url === "/api/mcp/projects");
  check(Boolean(creazione), "usa POST /projects, non la rotta dei comandi");
  check(
    creazione?.body?.width === 1080 && creazione?.body?.height === 1350,
    `manda le misure chieste (${creazione?.body?.width}×${creazione?.body?.height})`,
  );
  check(
    creazione?.body?.json === undefined,
    "non inventa il JSON del documento: il foglio nasce vuoto e si compone coi comandi",
  );

  // ── UN PROGETTO COMPLETO IN UNA CHIAMATA (31/7) ──
  // Marco: «l'agente deve poter creare un post completo in autonomia in una
  // sola chiamata». Si verifica proprio quello: UNA richiesta, con dentro
  // l'asset e i livelli.
  const completo = await client.callTool({
    name: "immaginia_create_complete_project",
    arguments: { brief: "corsi di scrap booking online" },
  });
  check(completo.structuredContent?.data?.id === "project-3", "crea un progetto gia' pieno");
  const chiamateCompleto = requests.filter((r) => r.url === "/api/mcp/projects/completo");
  check(chiamateCompleto.length === 1, `UNA sola chiamata, non una sequenza (${chiamateCompleto.length})`);
  const corpo = chiamateCompleto[0]?.body;
  check(
    corpo?.brief === "corsi di scrap booking online" && Object.keys(corpo).length === 1,
    "il brief e' l'unico dato necessario nella richiesta",
  );
  check(
    !requests.some((r) => r.url?.includes("/uploadthing")),
    "l'assistente non deve caricare i file per conto suo: li manda e basta",
  );
  check(
    completo.structuredContent?.data?.saltati?.length === 0,
    "riporta i livelli saltati, cosi' l'assistente sa se e' rimasto un buco",
  );

  await client.callTool({
    name: "immaginia_create_complete_project",
    arguments: {
      brief: "gelateria a Milano",
      nome: "Milano si scioglie",
      larghezza: 1080,
      altezza: 1350,
      sfondo: "#fff7e8",
      livelli: [{ tipo: "testo", testo: "Milano si scioglie", x: 100, y: 100, larghezza: 800, dimensione: 80 }],
    },
  });
  const corpoComposto = requests.filter((r) => r.url === "/api/mcp/projects/completo").at(-1)?.body;
  check(
    corpoComposto?.nome === "Milano si scioglie" && corpoComposto?.livelli?.length === 1 && corpoComposto?.brief === undefined,
    "quando l'assistente compone il layout, il ponte inoltra davvero livelli e misure",
  );


  // ── I TICKET: si preparano, non si mandano (31/7, voce 19) ──
  // La cosa che conta non e' che lo strumento risponda: e' che NON esista un
  // modo di mandare. Un assistente che crede di aver risposto lo dice a chi lo
  // usa, e quella persona smette di guardare il pannello.
  console.log("\n— i ticket: preparare, non mandare —");
  const elencoTicket = await client.callTool({ name: "immaginia_list_tickets", arguments: {} });
  check(
    elencoTicket.structuredContent?.data?.[0]?.id === "t1",
    "elenca i ticket aperti",
  );
  check(
    !JSON.stringify(elencoTicket.structuredContent ?? {}).includes("@"),
    "l'elenco dei ticket non porta fuori nessun indirizzo email",
  );
  const bozza = await client.callTool({
    name: "immaginia_draft_ticket_reply",
    arguments: { ticketId: "t1", testo: "Ciao, prova a esportare in PNG." },
  });
  check(bozza.structuredContent?.data?.stato === "bozza", "la risposta resta una BOZZA");
  check(
    /non e' stata inviata/.test(String(bozza.structuredContent?.data?.nota ?? "")),
    "e la risposta lo dice a chiare lettere, cosi' l'assistente non conclude di aver risposto",
  );
  check(
    !names.some((n) => /send|invia|reply_ticket|answer/.test(n)),
    "NON esiste nessuno strumento che manda una risposta a una persona",
  );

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
