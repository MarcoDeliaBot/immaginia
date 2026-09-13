// ─────────────────────────────────────────────────────────────────────────────
// PUSH MAIN SICURO (13/9, dopo l'incidente del force-push fantasma).
//
// COSA È SUCCESSO: ZCode ha spinto main con `git push origin HEAD:main` da un
// worktree il cui base era VECCHIO (il riferimento locale `origin/main` non
// era aggiornato), e il push ha cancellato dal server i commit che non
// conosceva. Poi, leggendo `origin/main` aggiornato ma non riconoscendolo,
// ha creduto a un attacco e ha «ripristinato» main INDIETRO, cancellandone
// altri. Nessun attaccante: solo igiene del push.
//
// LA PATCH: questo script è L'UNICO modo approvato per spingere main.
//  1. `git fetch origin` — il riferimento di main sul server diventa vero;
//  2. verifica che il push sia un AVANZAMENTO: `origin/main` deve essere
//     antenato di ciò che si spinge. Se no → RIFIUTO (niente force, mai);
//  3. spinge;
//  4. ri-fetch: il riferimento locale torna vero per chi viene dopo.
//
// Uso: node scripts/push-main-sicuro.mjs
// (spinge HEAD corrente su main; gira da qualunque worktree del repo)
// ─────────────────────────────────────────────────────────────────────────────
import { execFileSync } from "node:child_process";

const passi = (cmd) => execFileSync(cmd[0], cmd.slice(1), { encoding: "utf8" });

const testa = passi(["git", "rev-parse", "HEAD"]).trim();
passi(["git", "fetch", "origin"]);
const sulServer = passi(["git", "rev-parse", "origin/main"]).trim();

if (testa === sulServer) {
  console.log(`main sul server è già ${sulServer.slice(0, 8)} — niente da spingere.`);
  process.exit(0);
}

// Il server main deve essere un ANCESTRO di ciò che spingiamo: altrimenti
// qualcuno ha spinto qualcosa che noi non abbiamo, e forzare cancellerebbe
// il suo lavoro. È esattamente il difetto del 13/9.
passi(["git", "merge-base", "--is-ancestor", sulServer, testa]);

passi(["git", "push", "origin", `${testa}:refs/heads/main`]);
passi(["git", "fetch", "origin"]);
const nuovo = passi(["git", "rev-parse", "origin/main"]).trim();
console.log(`main sul server: ${sulServer.slice(0, 8)} → ${nuovo.slice(0, 8)} ✓`);
