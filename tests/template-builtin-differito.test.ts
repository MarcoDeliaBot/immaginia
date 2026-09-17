import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL CATALOGO BUILT-IN ARRIVA DIFFERITO ALL'APERTURA DEL PANNELLO (peso editor).
//
// `builtin-templates.ts` porta con sé il payload serializzato di TUTTI i design
// versionati nel repo (14 fabric JSON: builtin-mega-sale, builtin-summer-fest,
// builtin-coffee-menu, builtin-menu-rilievo, ...). Prima `template-sidebar.tsx`
// lo importava come VALORE, e — pur essendo il pannello a sua volta caricato
// con `import()` — il bundler issava quel payload in un chunk condiviso
// attribuito all'insieme "editor-open", pesando sul budget d'apertura (chunk
// 8139). Ora la sidebar importa solo il TIPO e carica il catalogo con
// `loadBuiltinTemplates()` (import() annidato) al montaggio del pannello, che
// avviene SOLO quando activeTool === "templates": un gesto utente.
//
// Queste prove fissano, distinguendo esplicitamente ciò che è COMPORTAMENTO a
// runtime da ciò che è una GARANZIA DI STRUTTURA DEL SORGENTE (nessuna delle due
// è "comportamento del browser": la prima esercita il caricatore vero in-process,
// la seconda ispeziona il sorgente):
//  · [runtime] alla prima apertura il caricatore risolve il catalogo VERO,
//    completo (tutti i 14 id, nessun doppione), e mette in cache la promise;
//  · [struttura] la sidebar non importa più il payload come valore: solo
//    `import type` + il caricatore differito, così il payload resta fuori dal
//    grafo statico della sidebar (l'effetto in byte lo prova il budget-gate);
//  · [struttura] il fallimento del caricamento NON è inghiottito: il caricatore
//    non ha catch proprio (una rejection propaga al chiamante) e la sidebar
//    instrada l'errore su un flag visibile che accende l'avviso d'errore — non
//    un `catch {}` muto.
// ─────────────────────────────────────────────────────────────────────────────

const IDS_ATTESI = [
  "builtin-mega-sale",
  "builtin-summer-fest",
  "builtin-coffee-menu",
  "builtin-grow-business",
  "builtin-modern-living",
  "builtin-quote-post",
  "builtin-dv-flash-sale",
  "builtin-dv-car-sale",
  "builtin-dv-travel",
  "builtin-dv-coming-soon",
  "builtin-hero-lancio",
  "builtin-hero-conferenza",
  "builtin-hero-studio",
  "builtin-saldi-blocco",
  "builtin-festival-arco",
  "builtin-citazione-onda",
  "builtin-menu-rilievo",
  "builtin-margherita-spiegata",
  "builtin-offerta-martedi",
  "builtin-spaghetti-pomodoro",
  // i cinque nati nel database (voce 233): id UUID di produzione, non builtin-*
  "d1c0317e-8d03-419b-9970-b2f11b8adae5",
  "efc84cc3-3063-411c-b9eb-8e1151f8c5dd",
  "18cf1245-12c5-45f1-ba60-898f6691530d",
  "9bb1bc82-cd7d-46c8-a5a2-6dae607fa5b1",
  "505b555e-7481-4618-ad53-1586371aca75",
  // voce 15, tranche 1 (15/9): i SEI MODELLI HERO generati col cancello di resa
  "builtin-hero-modello-lancio-prodotto",
  "builtin-hero-modello-conferenza",
  "builtin-hero-modello-studio-creativo",
  "builtin-hero-modello-ristorante",
  "builtin-hero-modello-palestra",
  "builtin-hero-modello-agenzia",
  // voce 56 (incarico 137): le tre griglie stampabili — carta, gratis
  "builtin-griglia-quadretti",
  "builtin-griglia-puntinata",
  "builtin-griglia-isometrica",
  // ── voce 141-t2: il lotto generato (20) entra nel registro, per primi ──,
  "builtin-gen-post-instagram-centrato-scuro-e-bianco",
  "builtin-gen-post-instagram-hero-testo-carta-e-inchiostro",
  "builtin-gen-post-instagram-hero-testo-panna-e-rosso",
  "builtin-gen-post-instagram-split-alto-basso-verde-e-crema",
  "builtin-gen-post-instagram-tre-righe-notte-e-viola",
  "builtin-gen-poster-a4-centrato-carta-e-inchiostro",
  "builtin-gen-poster-a4-centrato-panna-e-rosso",
  "builtin-gen-poster-a4-hero-testo-notte-e-viola",
  "builtin-gen-poster-a4-split-alto-basso-scuro-e-bianco",
  "builtin-gen-poster-a4-tre-righe-verde-e-crema",
  "builtin-gen-slide-16-9-centrato-notte-e-viola",
  "builtin-gen-slide-16-9-hero-testo-verde-e-crema",
  "builtin-gen-slide-16-9-split-alto-basso-carta-e-inchiostro",
  "builtin-gen-slide-16-9-split-alto-basso-panna-e-rosso",
  "builtin-gen-slide-16-9-tre-righe-scuro-e-bianco",
  "builtin-gen-storia-9-16-centrato-verde-e-crema",
  "builtin-gen-storia-9-16-hero-testo-scuro-e-bianco",
  "builtin-gen-storia-9-16-split-alto-basso-notte-e-viola",
  "builtin-gen-storia-9-16-tre-righe-carta-e-inchiostro",
  "builtin-gen-storia-9-16-tre-righe-panna-e-rosso",
];

// ── 1) [runtime] La prima apertura risolve il catalogo vero, completo, in cache
test("loadBuiltinTemplates risolve il catalogo built-in completo e lo mette in cache", async () => {
  const lazy = await import(
    "../src/features/editor/utils/builtin-templates-lazy"
  );
  const dati = await import("../src/features/editor/data/builtin-templates");

  const catalogo = await lazy.loadBuiltinTemplates();

  // È esattamente lo stesso array del modulo dati: stessi oggetti, non una
  // copia parziale — nessun template duplicato o omesso dal differimento.
  assert.equal(catalogo, dati.BUILTIN_TEMPLATES, "il catalogo differito deve essere quello vero");
  // 141-B (16/9): il catalogo include anche i GENERATI per combinazione
  // (catalogo-141b.ts): il conteggio è almeno gli id storici, non esatto.
  assert.ok(catalogo.length >= IDS_ATTESI.length, "conteggio template inatteso");

  const ids = catalogo.map((t) => t.id);
  for (const atteso of IDS_ATTESI) {
    assert.ok(ids.includes(atteso), `manca il template built-in ${atteso}`);
  }
  assert.equal(new Set(ids).size, ids.length, "id duplicati nel catalogo built-in");

  // Ogni built-in porta già con sé il proprio json: aprire il pannello risolve
  // il catalogo pronto all'uso, senza una seconda fetch per il primo clic.
  for (const t of catalogo) {
    assert.equal(typeof t.json, "string", `${t.id} senza json`);
    assert.ok(t.json.length > 0, `${t.id} con json vuoto`);
  }

  // Cache di modulo: la seconda apertura riusa la stessa promise/array, non
  // riavvia l'import().
  const secondaChiamata = await lazy.loadBuiltinTemplates();
  assert.equal(secondaChiamata, catalogo, "il caricatore deve mettere in cache il catalogo");
});

// ── 2) [struttura] La sidebar non trascina il payload nel proprio grafo statico
test("[struttura] template-sidebar importa il catalogo solo come TIPO + caricatore differito", () => {
  const sidebar = readFileSync(
    "src/features/editor/components/template-sidebar.tsx",
    "utf8",
  );

  // Nessun import di VALORE del catalogo (né named né default): sopravvive solo
  // `import type`. Ciò tiene il payload fuori dal grafo statico della sidebar;
  // la riduzione in byte del chunk editor-open la misura il budget-gate.
  assert.doesNotMatch(
    sidebar,
    /^import\s+\{[^}]*\bBUILTIN_TEMPLATES\b[^}]*\}\s+from\s+"@\/features\/editor\/data\/builtin-templates"/m,
    "la sidebar non deve importare BUILTIN_TEMPLATES come valore",
  );
  assert.doesNotMatch(
    sidebar,
    /^import\s+BUILTIN_TEMPLATES\b/m,
    "nessun import default del catalogo",
  );
  // Deve restare il solo import di tipo + il caricatore differito.
  assert.match(
    sidebar,
    /import\s+type\s+\{[^}]*\bBuiltinTemplate\b[^}]*\}\s+from\s+"@\/features\/editor\/data\/builtin-templates"/,
    "deve restare l'import di solo tipo BuiltinTemplate",
  );
  assert.match(
    sidebar,
    /import\s+\{\s*loadBuiltinTemplates\s*\}\s+from\s+"@\/features\/editor\/utils\/builtin-templates-lazy"/,
    "la sidebar deve usare il caricatore differito",
  );

  // Il caricatore parte al montaggio del pannello (useEffect): il pannello è
  // montato solo su gesto utente (activeTool === "templates").
  assert.match(sidebar, /useEffect\([\s\S]*loadBuiltinTemplates\(\)/, "il caricamento deve partire nell'effetto di montaggio");
});

// ── 3) [struttura] Il fallimento del caricamento non è inghiottito ───────────
test("[struttura] l'errore di caricamento del catalogo non è silenziato", () => {
  const loader = readFileSync(
    "src/features/editor/utils/builtin-templates-lazy.ts",
    "utf8",
  );
  // Il caricatore restituisce la catena import().then grezza: nessun catch
  // proprio → una rejection propaga al chiamante invece di diventare un array
  // vuoto silenzioso.
  assert.match(loader, /import\(\s*"@\/features\/editor\/data\/builtin-templates"\s*\)/);
  assert.doesNotMatch(loader, /\.catch\(/, "il caricatore non deve inghiottire l'errore");
  assert.doesNotMatch(loader, /catch\s*\{/, "il caricatore non deve avere un catch muto");

  const sidebar = readFileSync(
    "src/features/editor/components/template-sidebar.tsx",
    "utf8",
  );
  // La sidebar instrada la rejection su un flag visibile (non un catch vuoto)...
  assert.match(
    sidebar,
    /\.catch\(\s*\(\)\s*=>\s*\{[\s\S]*setBuiltinsError\(true\)/,
    "il ramo d'errore deve accendere builtinsError, non essere vuoto",
  );
  // ...e quel flag accende davvero l'avviso d'errore nel render.
  assert.match(
    sidebar,
    /builtinsError\b[\s\S]*AlertTriangle/,
    "builtinsError deve pilotare l'avviso d'errore mostrato all'utente",
  );
});


// ── 1) [runtime] La prima apertura risolve il catalogo vero, completo, in cache
test("loadBuiltinTemplates risolve il catalogo built-in completo e lo mette in cache", async () => {
  const lazy = await import(
    "../src/features/editor/utils/builtin-templates-lazy"
  );
  const dati = await import("../src/features/editor/data/builtin-templates");

  const catalogo = await lazy.loadBuiltinTemplates();

  // È esattamente lo stesso array del modulo dati: stessi oggetti, non una
  // copia parziale — nessun template duplicato o omesso dal differimento.
  assert.equal(catalogo, dati.BUILTIN_TEMPLATES, "il catalogo differito deve essere quello vero");
  assert.ok(catalogo.length >= IDS_ATTESI.length, "conteggio template inatteso");

  const ids = catalogo.map((t) => t.id);
  for (const atteso of IDS_ATTESI) {
    assert.ok(ids.includes(atteso), `manca il template built-in ${atteso}`);
  }
  assert.equal(new Set(ids).size, ids.length, "id duplicati nel catalogo built-in");

  // Ogni built-in porta già con sé il proprio json: aprire il pannello risolve
  // il catalogo pronto all'uso, senza una seconda fetch per il primo clic.
  for (const t of catalogo) {
    assert.equal(typeof t.json, "string", `${t.id} senza json`);
    assert.ok(t.json.length > 0, `${t.id} con json vuoto`);
  }

  // Cache di modulo: la seconda apertura riusa la stessa promise/array, non
  // riavvia l'import().
  const secondaChiamata = await lazy.loadBuiltinTemplates();
  assert.equal(secondaChiamata, catalogo, "il caricatore deve mettere in cache il catalogo");
});

// ── 2) [struttura] La sidebar non trascina il payload nel proprio grafo statico
test("[struttura] template-sidebar importa il catalogo solo come TIPO + caricatore differito", () => {
  const sidebar = readFileSync(
    "src/features/editor/components/template-sidebar.tsx",
    "utf8",
  );

  // Nessun import di VALORE del catalogo (né named né default): sopravvive solo
  // `import type`. Ciò tiene il payload fuori dal grafo statico della sidebar;
  // la riduzione in byte del chunk editor-open la misura il budget-gate.
  assert.doesNotMatch(
    sidebar,
    /^import\s+\{[^}]*\bBUILTIN_TEMPLATES\b[^}]*\}\s+from\s+"@\/features\/editor\/data\/builtin-templates"/m,
    "la sidebar non deve importare BUILTIN_TEMPLATES come valore",
  );
  assert.doesNotMatch(
    sidebar,
    /^import\s+BUILTIN_TEMPLATES\b/m,
    "nessun import default del catalogo",
  );
  // Deve restare il solo import di tipo + il caricatore differito.
  assert.match(
    sidebar,
    /import\s+type\s+\{[^}]*\bBuiltinTemplate\b[^}]*\}\s+from\s+"@\/features\/editor\/data\/builtin-templates"/,
    "deve restare l'import di solo tipo BuiltinTemplate",
  );
  assert.match(
    sidebar,
    /import\s+\{\s*loadBuiltinTemplates\s*\}\s+from\s+"@\/features\/editor\/utils\/builtin-templates-lazy"/,
    "la sidebar deve usare il caricatore differito",
  );

  // Il caricatore parte al montaggio del pannello (useEffect): il pannello è
  // montato solo su gesto utente (activeTool === "templates").
  assert.match(sidebar, /useEffect\([\s\S]*loadBuiltinTemplates\(\)/, "il caricamento deve partire nell'effetto di montaggio");
});

// ── 3) [struttura] Il fallimento del caricamento non è inghiottito ───────────
test("[struttura] l'errore di caricamento del catalogo non è silenziato", () => {
  const loader = readFileSync(
    "src/features/editor/utils/builtin-templates-lazy.ts",
    "utf8",
  );
  // Il caricatore restituisce la catena import().then grezza: nessun catch
  // proprio → una rejection propaga al chiamante invece di diventare un array
  // vuoto silenzioso.
  assert.match(loader, /import\(\s*"@\/features\/editor\/data\/builtin-templates"\s*\)/);
  assert.doesNotMatch(loader, /\.catch\(/, "il caricatore non deve inghiottire l'errore");
  assert.doesNotMatch(loader, /catch\s*\{/, "il caricatore non deve avere un catch muto");

  const sidebar = readFileSync(
    "src/features/editor/components/template-sidebar.tsx",
    "utf8",
  );
  // La sidebar instrada la rejection su un flag visibile (non un catch vuoto)...
  assert.match(
    sidebar,
    /\.catch\(\s*\(\)\s*=>\s*\{[\s\S]*setBuiltinsError\(true\)/,
    "il ramo d'errore deve accendere builtinsError, non essere vuoto",
  );
  // ...e quel flag accende davvero l'avviso d'errore nel render.
  assert.match(
    sidebar,
    /builtinsError\b[\s\S]*AlertTriangle/,
    "builtinsError deve pilotare l'avviso d'errore mostrato all'utente",
  );
});
