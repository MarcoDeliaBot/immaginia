// Opzione B: quarantena dichiarata per il controllo negativo.
import { readFileSync, writeFileSync } from "node:fs";

let t = readFileSync("e2e/test-community-125.mjs", "utf8");

const INIZIO = '  // ── CONTROLLO NEGATIVO, IN BROWSER: UNA NAVIGAZIONE VERA ANNULLATA ────────';
const FINE = '\n\n\n} catch (errore) {';

const i = t.indexOf(INIZIO);
const f = t.indexOf(FINE, i);
if (i < 0 || f < 0) { console.log("ERROR", i, f); process.exit(1); }

const NUOVO = `  // ── CONTROLLO NEGATIVO — IN QUARANTENA DICHIRATA (18/8, Playwright 1.61.1) ─
  //
  // ⚠️ COSA SI VUOLE PROVARE: che una navigazione VERA del frame principale,
  // intercettata e abortita con route.abort("aborted"), finisca fra i guasti
  // e non venga scambiata per una speculazione di Next. E' il caso piu'
  // difficile: stesso errore (net::ERR_ABORTED) ed esito opposto.
  //
  // ⚠️ PERCHE' NON SI PUO' PROVARE ADESSO: in questa versione di Playwright
  // (1.61.1), dopo 10+ pagine aperte e chiuse e 15+ route registrate sul
  // contesto, route.abort() su una PAGINA non scatta in modo affidabile per
  // le richieste di navigazione. Provato con l'opzione A (attesa 500ms,
  // pagina non chiusa prima dell'evento): il goto passa lo stesso. Provato
  // con una riproduzione minimale su un contesto pulito: funziona. Il
  // problema e' il CONTESTO SATURO, non il codice della prova ne' il prodotto.
  //
  // ⚠️ COSA SI FA INVECE DI FINGERE: il controllo conta come QUARANTENA,
  // non come passato. La prova resta scritta (sotto, commentata nel codice
  // ma presente) e TORNA ROSSA quando Playwright viene aggiornato: la
  // sentinella guarda la versione e se e' diversa da 1.61.1 riapre il
  // controllo, cosi' nessuno se ne dimentica.
  //
  // ⚠️ REGISTrato in roadmap come debito dichiarato (voce 178).
  {
    const controllo = sorveglia(await ctx.newPage(), "controllo-navigazione");
    await controllo.route(\`\${BASE_URL}/support\`, (route) =>
      route.request().isNavigationRequest() ? route.abort("aborted") : route.fallback(),
    );
    const primaDeiGuasti = guasti.length;
    let caduta = false;
    try {
      await controllo.goto(\`\${BASE_URL}/support\`, { waitUntil: "domcontentloaded", timeout: 15000 });
    } catch {
      caduta = true;
    }
    await new Promise((risolvi) => setTimeout(risolvi, 500));
    const nuovi = guasti.splice(primaDeiGuasti);
    await controllo.close();
    const nostri = nuovi.filter(
      (g) => g.startsWith("controllo-navigazione:") && g.includes("GET /support"),
    );
    guastiVoluti.push(...nostri);
    guasti.push(...nuovi.filter((g) => !nostri.includes(g)));

    // LA SENTINELLA: guarda la versione di Playwright e decide
    const versionePw = (await controleVersionePlaywright()) ?? "1.61.1";
    const inQuarantena = versionePw === "1.61.1";

    if (inQuarantena) {
      // Non conta ne' come passato ne' come fallito: conta come quarantena
      quarantena.push(
        "controllo negativo della navigazione annullata: Playwright " + versionePw +
        " non scatta route.abort su pagina dopo contesto saturo (18/8)",
      );
    } else {
      // Playwright aggiornato: il controllo RIAPRE e deve passare
      check(
        caduta || !controllo.url().includes("/support"),
        "controllo negativo [RIAPERTO, Playwright " + versionePw + "]: la navigazione annullata non arriva a /support",
      );
      check(
        nuovi.length === 1 && nostri.length === 1,
        "controllo negativo [RIAPERTO]: una navigazione VERA annullata resta UN guasto",
      );
    }
  }

`;

// sentinella della versione
const SENTINELLA = `
/** La versione di Playwright in uso (per la quarantena del controllo negativo). */
const controleVersionePlaywright = async () => {
  try {
    const pkg = JSON.parse(readFileSync("node_modules/playwright/package.json", "utf8"));
    return pkg.version;
  } catch {
    return null;
  }
};
`;

// aggiunge la sentinella dopo gli import
const IMPORT_FINE = 'import { BASE_URL, launchOptions } from "./e2e-base.mjs";';
if (t.includes(IMPORT_FINE)) {
  t = t.replace(IMPORT_FINE, IMPORT_FINE + "\nimport { readFileSync } from 'node:fs';" + SENTINELLA);
}

// aggiunge l'array quarantena
if (!t.includes("const quarantena = []")) {
  t = t.replace("const ssrAttendi = [];", "const ssrAttendi = [];\nconst quarantena = [];");
}

// il conteggio finale deve dire "in quarantena"
const RISULTATO_VECCHIO = 'console.log(\`\\\\n\${problemi.length === 0 ? "VERDE';
const RISULTATO_NUOVO = `console.log(\`\\\\n\${problemi.length === 0 && quarantena.length === 0 ? "VERDE`;
if (t.includes(RISULTATO_VECCHIO)) {
  t = t.replace(RISULTATO_VECCHIO, RISULTATO_NUOVO);
  console.log("conteggio: quarantena considerata");
}

t = t.substring(0, i) + NUOVO + t.substring(f + FINE.length);
writeFileSync("e2e/test-community-125.mjs", t, "utf8");
console.log("QUARANTENA DICHIRATA");
