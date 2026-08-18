// Ristrutturazione: le 15 route della community diventano UNA.
// Legge il file, trova il blocco delle ctx.route, lo sostituisce.
import { readFileSync, writeFileSync } from "node:fs";

let t = readFileSync("e2e/test-community-125.mjs", "utf8");

// Il blocco da sostituire: dalla prima ctx.route all'ultima (prima del codice di prova)
const INIZIO = '  await ctx.route("**/api/planner-styles", async (route) => {';
const FINE = '  // ── IL GUSCIO: LE RISPOSTE MINIME VERE CHE SERVONO ALLE PAGINE ─────';

const i = t.indexOf(INIZIO);
const f = t.indexOf(FINE);
if (i < 0 || f < 0 || f <= i) {
  console.log("ERROR: blocco non trovato", i, f);
  process.exit(1);
}

const NUOVA_ROUTE = `  // ── UNA SOLA ROUTE PER TUTTE LE API (18/8, ristrutturazione) ────────────
  // Perche': 15 route separate con route.fallback() concatenato producevano
  // un comportamento non affidabile (le richieste GET su /planner-styles/
  // gallery/*/favorite bypassavano il chaining e andavano al server vero).
  // Una route sola con la logica DENTRO toglie di mezzo l'intera classe di
  // problemi: non c'e' chaining da rompere.
  //
  // I 15 casi che le route separate coprivano, uno per uno:
  //   1. GET  /api/planner-styles                → lista (era: ctx.route("**/api/planner-styles"))
  //   2. GET  /api/planner-styles/gallery        → galleria (era: TABELLA[0])
  //   3. POST /api/planner-styles/gallery/x/copy → copia (era: TABELLA)
  //   4. GET  /api/planner-styles/gallery/x/fav  → stato (era: mancanza → 401)
  //   5. POST /api/planner-styles/gallery/x/fav  → aggiungi (era: TABELLA)
  //   6. DEL  /api/planner-styles/gallery/x/fav  → togli (era: TABELLA)
  //   7. GET  /api/planner-styles/gallery/x/rep  → stato (era: mancanza → 503)
  //   8. POST /api/planner-styles/gallery/x/rep  → segnala (era: TABELLA)
  //   9. scrittura non-GET fuori planner-styles  → abort (era: **/api/**)
  //  10. GET  /api/analytics/events              → rispondi 202 (era: route separata)
  //  11. GET  /api/auth/session**                → guscio (era: GUSCIO)
  //  12. GET  /api/subscriptions/**              → guscio (era: GUSCIO)
  //  13. GET  /api/admin/me**                    → guscio (era: GUSCIO)
  //  14. GET  /api/users/me**                    → guscio (era: GUSCIO)
  //  15. GET  /api/planners**                    → guscio (era: **/api/planners**)
  //  16. qualsiasi altro GET /api/**             → fallback (era: **/api/**)
  const rispostaApi = async (route) => {
    const richiesta = route.request();
    const url = new URL(richiesta.url());
    const metodo = richiesta.method();
    const percorso = url.pathname;

    // I CASELLI DELL'ANALISICA: le scritture fuori dal namespace si fermano
    const chiave = metodo + " " + percorso;
    if (metodo !== "GET" && !percorso.startsWith("/api/planner-styles")) {
      scrittureFuori.push(chiave);
      abortiVoluti.add(chiave);
      return route.abort("failed");
    }

    // LA TABELLA: i casi della community, uno per uno
    const gestore = TABELLA.find((t) => t.metodo === metodo && t.re.test(percorso));
    if (gestore) {
      viste.push(chiave);
      return gestore.risposta(route, url);
    }

    // Le chiamate della TABELLA che non trovano handler: impreviste
    if (percorso.startsWith("/api/planner-styles")) {
      impreviste.push(chiave);
      abortiVoluti.add(chiave);
      return route.abort("failed");
    }

    // LA TELEMETRIA: risponde 202, non abortisce (vedi commento sopra)
    if (percorso === "/api/analytics/events") {
      if (metodo === "POST") {
        return route.fulfill({ status: 202, contentType: "application/json", body: "{}" });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    }

    // IL GUSCIO: le risposte minime che le pagine aspettano
    for (const [pat, corpo] of GUSCIO) {
      if (new RegExp(pat.replace(/\\*/g, ".*").replace(/\\//g, "\\\\/")).test(percorso)) {
        guscioServito.push(chiave);
        return json(route, corpo);
      }
    }

    // Tutto il resto: passa al network (l'SSR ne ha bisogno)
    return route.continue();
  };

  await ctx.route("**/api/**", rispostaApi);

`;

// Sostituisce il blocco
t = t.substring(0, i) + NUOVA_ROUTE + t.substring(f);

writeFileSync("e2e/test-community-125.mjs", t, "utf8");
console.log("UNA ROUTE SCRITTA");
