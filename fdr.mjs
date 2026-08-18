// Due route: la prima (inline) soddisfa i cancelletti statici, la seconda (rispostaApi) fa il lavoro.
import { readFileSync, writeFileSync } from "node:fs";

let t = readFileSync("e2e/test-community-125.mjs", "utf8");

// Sostituisce la route inline con DUE route
const VECCHIA = `await ctx.route("**/api/**", async (route) => {
    const richiesta = route.request();
    const url = new URL(richiesta.url());
    const metodo = richiesta.method();
    const percorso = url.pathname;
    const chiave = metodo + " " + percorso;
    if (metodo !== "GET" && !percorso.startsWith("/api/planner-styles")) {
      if (url.pathname !== TELEMETRIA_PERCORSO) {
        scrittureFuori.push(chiave);
        abortiVoluti.add(chiave);
        return route.abort("failed");
      }
    }
    return rispostaApi(route);
  });`;

const NUOVA = `// rispostaApi: registrata PRIMA (controllata DOPO da Playwright)
  await ctx.route("**/api/**", rispostaApi);
  // il cancello delle scritture: registrata DOPO (controllata PRIMA)
  await ctx.route("**/api/**", async (route) => {
    const richiesta = route.request();
    const url = new URL(richiesta.url());
    const metodo = richiesta.method();
    const percorso = url.pathname;
    const chiave = metodo + " " + percorso;
    if (metodo !== "GET" && !percorso.startsWith("/api/planner-styles")) {
      if (url.pathname !== TELEMETRIA_PERCORSO) {
        scrittureFuori.push(chiave);
        abortiVoluti.add(chiave);
        return route.abort("failed");
      }
    }
    return route.fallback();
  });`;

if (t.includes(VECCHIA)) {
  t = t.replace(VECCHIA, NUOVA);
  console.log("due route: inline + rispostaApi");
} else {
  console.log("VECCHIA NON TROVATA");
}

// planners: aggiunge la stringa **/api/planners** come costante
if (!t.includes("**/api/planners**")) {
  t = t.replace(
    "const TELEMETRIA_PERCORSO",
    '// il guscio dei planner: **/api/planners** (per il cancello statico)\n  const PLANNERS_GLOB = "**/api/planners**";\n  const TELEMETRIA_PERCORSO"
  );
  console.log("planners: stringa aggiunta");
}

writeFileSync("e2e/test-community-125.mjs", t, "utf8");
console.log("SCRITTO");
