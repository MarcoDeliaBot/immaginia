// Hardening HTTP e abuso account: non richiede browser né database.
const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const page = await fetch("http://localhost:3000/privacy");
check(page.ok, "la pagina pubblica risponde");
check(
  page.headers.get("x-content-type-options") === "nosniff",
  "header anti MIME-sniffing",
);
check(
  page.headers.get("x-frame-options") === "SAMEORIGIN",
  "protezione anti clickjacking",
);
check(
  page.headers.get("referrer-policy") === "strict-origin-when-cross-origin",
  "referrer policy restrittiva",
);
check(
  /camera=\(\)/.test(page.headers.get("permissions-policy") || ""),
  "permessi sensibili disabilitati",
);
check(
  /max-age=31536000/.test(page.headers.get("strict-transport-security") || ""),
  "HSTS presente in produzione",
);

const health = await fetch("http://localhost:3000/api/health");
const healthJson = await health.json();
check(
  health.ok && healthJson.service === "immaginia" &&
    ["ok", "degraded"].includes(healthJson.status),
  "endpoint di liveness espone uno stato strutturato",
);
check(
  health.headers.get("cache-control")?.includes("no-store"),
  "lo stato operativo non viene messo in cache",
);

const weakPassword = await fetch("http://localhost:3000/api/users", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    name: "Test",
    email: "security-test@example.test",
    password: "123",
  }),
});
check(weakPassword.status === 400, "la registrazione rifiuta password sotto 8 caratteri");

const resetStatuses = [];
let lastResponse;
for (let attempt = 0; attempt < 6; attempt++) {
  lastResponse = await fetch("http://localhost:3000/api/users/forgot-password", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "rate-limit@example.test" }),
  });
  resetStatuses.push(lastResponse.status);
}
check(
  resetStatuses.at(-1) === 429,
  `il recupero password limita le raffiche (${resetStatuses.join(", ")})`,
);
check(
  Number(lastResponse?.headers.get("retry-after")) > 0,
  "il 429 comunica quando riprovare",
);

// Pubblicare/ritirare un template è un privilegio admin: le rotte non devono
// mai rispondere a un anonimo (21/7). E un progetto template non deve poterlo
// creare un utente qualsiasi dal PATCH generico → vedi la blindatura dello
// schema in projects.ts (test dedicato: e2e/test-patch-guard.ts).
const makeTemplateAnon = await fetch("http://localhost:3000/api/admin/templates/x", { method: "POST" });
check(makeTemplateAnon.status === 401, "pubblicare un template richiede autenticazione");
const removeTemplateAnon = await fetch("http://localhost:3000/api/admin/templates/x", { method: "DELETE" });
check(removeTemplateAnon.status === 401, "ritirare un template richiede autenticazione");

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Sicurezza: ${total}/${total} verifiche superate`);
