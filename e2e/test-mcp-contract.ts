import {
  API_TOKEN_PREFIX,
  createApiTokenSecret,
  hashApiToken,
  parseApiTokenScopes,
} from "../src/lib/api-token";
import { summarizeProjectDocument } from "../src/lib/project-command-summary";

const failures: string[] = [];
let total = 0;
const check = (condition: boolean, message: string) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const first = createApiTokenSecret();
const second = createApiTokenSecret();
check(first.token.startsWith(API_TOKEN_PREFIX), "il PAT usa un prefisso riconoscibile");
check(/^img_pat_[A-Za-z0-9_-]{43}$/.test(first.token), "il PAT contiene 256 bit casuali in base64url");
check(first.token !== second.token, "due PAT generati sono distinti");
check(first.tokenHash === hashApiToken(first.token), "il digest memorizzabile corrisponde al segreto");
check(!first.tokenHash.includes(first.token), "il digest non contiene il token grezzo");
check(first.prefix.endsWith("…") && !first.prefix.includes(first.token), "il prefisso mostrato non rivela il PAT");

check(
  parseApiTokenScopes('["projects:read","commands:write","admin"]')?.join(",") ===
    "projects:read,commands:write",
  "gli scope sconosciuti vengono scartati",
);
check(parseApiTokenScopes("invalid").length === 0, "scope corrotti falliscono in modo sicuro");

const dataUrl = `data:image/png;base64,${"A".repeat(3000)}`;
const raw = JSON.stringify({
  v: 2,
  activePageId: "page-main",
  pages: [
    {
      id: "page-main",
      name: "Pagina principale",
      json: JSON.stringify({
        objects: [
          {
            objectId: "hero-shape",
            type: "rect",
            label: "Hero",
            fill: "#f97316",
            left: 10,
            top: 20,
          },
          {
            objectId: "x".repeat(10_000),
            type: "image",
            src: dataUrl,
            fill: `url(${dataUrl})`,
          },
        ],
        backgroundImage: { src: dataUrl },
      }),
    },
  ],
});
const summary = summarizeProjectDocument(raw);
const serialized = JSON.stringify(summary);
const firstPage = summary.pages[0];
check(summary.pageCount === 1 && summary.pagesTruncated === false, "riporta dimensione e troncamento delle pagine");
check(firstPage?.objectCount === 2, "riporta il numero di oggetti senza copiare il canvas");
check(firstPage?.objects[0]?.objectId === "hero-shape", "mantiene gli objectId validi per i comandi");
check(firstPage?.objects[1]?.objectId === undefined, "scarta objectId fuori schema o sovradimensionati");
check(!serialized.includes("data:image"), "redige immagini e data URL dal contesto MCP");
check(!serialized.includes("backgroundImage"), "non espone il JSON Fabric grezzo");
check(serialized.length < 5_000, "il riepilogo resta limitato anche con asset incorporati grandi");

console.log(`\nMCP security contract: ${total - failures.length}/${total} verifiche superate`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

