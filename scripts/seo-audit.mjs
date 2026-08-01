// ─────────────────────────────────────────────────────────────────────────────
// AUDIT SEO (25/7) — controlla il sito VERO, pagina per pagina.
//
// Legge la sitemap, scarica ogni URL e verifica ciò che i motori leggono
// davvero: titolo, descrizione, canonical, OpenGraph, dati strutturati e
// gerarchia dei titoli. Nessuna libreria: la sitemap e l'HTML si leggono con
// espressioni regolari, che qui bastano perché controlliamo la nostra pagina,
// non HTML arbitrario.
//
// Uso:
//   node scripts/seo-audit.mjs                      → sito live
//   node scripts/seo-audit.mjs http://localhost:3000 → build locale
//   node scripts/seo-audit.mjs --gate               → esce ≠0 se ci sono errori
//
// Le soglie non sono opinioni: sono i limiti oltre i quali Google tronca il
// testo nei risultati di ricerca.
// ─────────────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const GATE = args.includes("--gate");
// ── L'INDIRIZZO ARRIVA DALL'AMBIENTE, NON DALLA RIGA DI COMANDO (30/7) ───────
// La voce 2h (29/7) ha reso configurabile la porta di `npm run staging`, e ha
// fatto leggere `BASE_URL` a 106 prove. Questa e' rimasta fuori, perche' l'URL
// non lo prendeva dall'ambiente: stava scritto **dentro lo script npm**
// (`seo-audit.mjs http://localhost:3000 --gate`). Su `PORT=3100 npm run
// staging` l'audit interrogava quindi la porta 3000.
//
// E il modo in cui e' venuto fuori merita di essere scritto: per due giorni ha
// risposto «34 pagine, zero problemi» perche' sulla 3000 c'era un `next start`
// AVANZATO da una corsa precedente. Undici suite provavano la build nuova sulla
// 3100 e l'audit ne provava una vecchia sulla 3100+? no: su un'altra porta. E'
// esattamente il «verde falso» che la voce 2h temeva — la stessa causa, l'ultima
// suite che ne era rimasta scoperta. Oggi la 3000 era libera, quindi ha smesso
// di mentire ed e' diventato rosso: un rosso onesto vale piu' di due giorni di
// verde.
//
// Ordine: argomento esplicito (per chi lo lancia a mano) → ambiente (staging e
// CI) → e come ultimo ripiego DUE indirizzi diversi, che e' il punto delicato:
//
// · **con `--gate`** si ripiega su `http://localhost:3000`, non sul sito live.
//   Un cancello puntato sulla produzione non misura il commit che si sta
//   provando: diventerebbe rosso per un guasto del sito e verde per un difetto
//   appena introdotto. E' il rischio che ho creato togliendo l'URL dallo script
//   npm, prima di accorgermi che la CI non passa `BASE_URL`;
// · **senza `--gate`** resta il sito live, che e' l'uso previsto a mano.
const BASE =
  args.find((value) => value.startsWith("http")) ??
  process.env.BASE_URL ??
  process.env.E2E_BASE_URL ??
  (GATE ? "http://localhost:3000" : "https://www.immaginia.com");

const LIMITS = {
  titleMin: 15,
  titleMax: 60, // oltre, Google tronca
  descriptionMin: 70,
  descriptionMax: 160, // oltre, Google tronca
};

const errors = [];
const warnings = [];
const rows = [];

const fail = (url, message) => errors.push(`${url} — ${message}`);
const warn = (url, message) => warnings.push(`${url} — ${message}`);

const get = async (url) => {
  const response = await fetch(url, {
    headers: { "user-agent": "immaginia-seo-audit/1.0" },
    signal: AbortSignal.timeout(30_000),
  });
  return { status: response.status, html: await response.text() };
};

const between = (html, pattern) => html.match(pattern)?.[1]?.trim() ?? null;

/** Decodifica le entità che ci interessano per contare i caratteri veri. */
const decode = (text) =>
  text
    ?.replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&nbsp;/g, " ") ?? null;

const audit = async (url) => {
  const { status, html } = await get(url);
  if (status !== 200) {
    fail(url, `risponde ${status}: una URL in sitemap deve rispondere 200`);
    return;
  }

  const title = decode(between(html, /<title>([^<]*)<\/title>/i));
  const description = decode(
    between(html, /<meta name="description" content="([^"]*)"/i),
  );
  const canonical = between(html, /rel="canonical" href="([^"]*)"/i);
  const ogTitle = between(html, /property="og:title" content="([^"]*)"/i);
  const ogImage = between(html, /property="og:image[^"]*" content="([^"]*)"/i);
  const lang = between(html, /<html lang="([^"]*)"/i);
  const jsonLd = /application\/ld\+json/i.test(html);
  // ── BRICIOLE (1/8, voce 17) ──
  // Search Console contava 3-4 elementi validi perche' `BreadcrumbList` stava
  // su 2 URL su 37. Qui si guardano tutte e due le meta': la struttura CHE
  // LEGGE GOOGLE e la briciola CHE SI VEDE. Una senza l'altra e' il difetto
  // che fa marcare la struttura come non valida.
  const breadcrumbJsonLd = /"@type"\s*:\s*"BreadcrumbList"/.test(html);
  const breadcrumbVisibile = /aria-label="Percorso"/.test(html);
  const h1s = [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map((match) =>
    match[1].replace(/<[^>]*>/g, "").trim(),
  );

  // ── Titolo ──
  if (!title) fail(url, "titolo assente");
  else if (title.length > LIMITS.titleMax) {
    warn(url, `titolo ${title.length} caratteri (Google tronca oltre ${LIMITS.titleMax})`);
  } else if (title.length < LIMITS.titleMin) {
    warn(url, `titolo troppo corto (${title.length} caratteri)`);
  }

  // ── Descrizione ──
  if (!description) fail(url, "meta description assente");
  else if (description.length > LIMITS.descriptionMax) {
    warn(
      url,
      `descrizione ${description.length} caratteri (Google tronca oltre ${LIMITS.descriptionMax})`,
    );
  } else if (description.length < LIMITS.descriptionMin) {
    warn(url, `descrizione troppo corta (${description.length} caratteri)`);
  }

  // ── Canonical ──
  if (!canonical) fail(url, "canonical assente");

  // ── Social ──
  if (!ogTitle) warn(url, "og:title assente: le condivisioni social restano spoglie");
  if (!ogImage) warn(url, "og:image assente: la condivisione non ha anteprima");

  // ── Lingua ──
  if (!lang) fail(url, "attributo lang assente sul documento");

  // ── Gerarchia ──
  if (h1s.length === 0) warn(url, "nessun H1: la pagina non dichiara il proprio argomento");
  else if (h1s.length > 1) warn(url, `${h1s.length} H1 nella stessa pagina`);

  rows.push({
    url, title, description, canonical, lang, jsonLd,
    breadcrumbJsonLd, breadcrumbVisibile,
    h1: h1s[0] ?? null,
  });
};

// ── 1. Sitemap ───────────────────────────────────────────────────────────────
console.log(`\n▶ Audit SEO di ${BASE}\n`);
const sitemap = await get(`${BASE}/sitemap.xml`);
if (sitemap.status !== 200) {
  console.error(`✗ sitemap non raggiungibile (${sitemap.status})`);
  process.exit(1);
}
const urls = [...sitemap.html.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
console.log(`· ${urls.length} URL nella sitemap`);

// ── 2. Ogni pagina ───────────────────────────────────────────────────────────
for (const url of urls) {
  const target = url.startsWith("http")
    ? url.replace(/^https?:\/\/[^/]+/, BASE)
    : `${BASE}${url}`;
  try {
    await audit(target);
  } catch (error) {
    fail(target, `non raggiungibile: ${error?.message ?? error}`);
  }
}

// ── 3. Unicità: due pagine con lo stesso titolo competono fra loro ───────────
const groupBy = (key) => {
  const map = new Map();
  for (const row of rows) {
    const value = row[key];
    if (!value) continue;
    map.set(value, [...(map.get(value) ?? []), row.url]);
  }
  return [...map.entries()].filter(([, list]) => list.length > 1);
};

for (const [title, list] of groupBy("title")) {
  fail(
    list.join(" + "),
    `stesso titolo su ${list.length} pagine: «${title.slice(0, 60)}…» — competono fra loro nei risultati`,
  );
}
for (const [description, list] of groupBy("description")) {
  warn(
    list.join(" + "),
    `stessa descrizione su ${list.length} pagine (${description.slice(0, 50)}…)`,
  );
}

// ── 4. Canonical coerente ────────────────────────────────────────────────────
// Si confronta il PERCORSO, non l'URL intero: il canonical deve puntare al
// dominio di produzione anche quando l'audit gira su localhost — è il suo
// mestiere. Confrontare gli URL completi generava 12 falsi positivi.
const pathOf = (value) => {
  try {
    return new URL(value, BASE).pathname.replace(/\/$/, "") || "/";
  } catch {
    return value;
  }
};
for (const row of rows) {
  if (!row.canonical) continue;
  if (pathOf(row.canonical) !== pathOf(row.url)) {
    warn(row.url, `canonical punta a un'altra pagina: ${row.canonical}`);
  }
}

// ── 5b. Briciole di pane (1/8, voce 17) ─────────────────────────────────────
// Search Console contava 3-4 elementi validi: `BreadcrumbList` stava su 2 URL
// su 37. Qui si pretende che ci sia OVUNQUE, tranne dove non averla e' una
// decisione scritta — e si pretendono TUTTE E DUE le meta': la struttura che
// legge Google e la briciola che si vede. Una struttura che non corrisponde a
// cio' che c'e' in pagina e' proprio cio' che Google marca come non valido.
// Le home localizzate si riconoscono dalla forma (`/xx_yy`) invece di essere
// ricopiate a mano: scrivendole a mano ne avevo dimenticate due, e il gate le
// ha trovate subito. Le altre due eccezioni hanno il motivo in `lib/briciole.ts`.
const eHomeLocalizzata = (percorso) => /^\/[a-z]{2}_[a-z]{2}$/.test(percorso);
const SENZA_BRICIOLE = ["/", "/demo", "/sign-up"];
for (const row of rows) {
  const percorso = pathOf(row.url);
  if (SENZA_BRICIOLE.includes(percorso) || eHomeLocalizzata(percorso)) {
    if (row.breadcrumbJsonLd) {
      warn(row.url, "ha un BreadcrumbList ma e' nell'elenco di chi non deve averlo");
    }
    continue;
  }
  if (!row.breadcrumbJsonLd) {
    fail(row.url, "nessun BreadcrumbList: Search Console non vede il percorso");
  }
  if (!row.breadcrumbVisibile) {
    fail(
      row.url,
      "briciola dichiarata ma non visibile in pagina: la struttura non corrisponde al contenuto",
    );
  }
}

// ── 5. Dati strutturati ──────────────────────────────────────────────────────
const withJsonLd = rows.filter((row) => row.jsonLd).length;
if (withJsonLd === 0) {
  warn(
    BASE,
    "nessuna pagina espone JSON-LD: niente rich result possibili",
  );
}

// ── Rapporto ─────────────────────────────────────────────────────────────────
console.log(`\n· pagine analizzate: ${rows.length}`);
console.log(`· titoli distinti:   ${new Set(rows.map((r) => r.title)).size}`);
console.log(`· con JSON-LD:       ${withJsonLd}`);
console.log(`· con og:image:      ${rows.length - warnings.filter((w) => w.includes("og:image")).length}`);

if (warnings.length) {
  console.log(`\n⚠ ${warnings.length} avvisi:`);
  for (const warning of warnings) console.log(`  · ${warning}`);
}
if (errors.length) {
  console.log(`\n✗ ${errors.length} errori:`);
  for (const error of errors) console.log(`  · ${error}`);
}
if (!errors.length && !warnings.length) console.log("\n✓ nessun problema SEO rilevato");

if (GATE && errors.length) process.exit(1);
