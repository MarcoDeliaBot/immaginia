// PROVE DELLA LETTERA 426 — il biglietto di trasloco e le cinque superfici.
// Lancio: node e2e/prove-426.mjs  (il server di produzione deve già girare su
// E2E_BASE_URL, default http://localhost:3026)
const BASE = process.env.E2E_BASE_URL || "http://localhost:3026";
const SITE = process.env.NEXT_PUBLIC_APP_URL || "https://www.immaginia.com";

const verifica = async (percorso) => {
  const r = await fetch(BASE + percorso, { redirect: "manual" });
  return { status: r.status, loc: (r.headers.get("location") || "").replace(BASE, ""), corpo: r.status === 200 ? await r.text() : "" };
};

const esiti = [];
const nota = (caso, ok, dettaglio) => {
  esiti.push({ caso, ok });
  console.log(`${ok ? "✅" : "❌"} [${caso}] ${dettaglio}`);
};

const CODICI = ["it", "en", "es", "fr", "de"];

// ── 1. il biglietto di trasloco: 301 su tutti e tre gli strati ──
for (const vecchia of ["/modelli", "/modelli/post-instagram", "/modelli/post-instagram/post-instagram-centrato-scuro-e-bianco"]) {
  const v = await verifica(vecchia);
  const verso = v.loc.startsWith("/it/modelli") || v.loc.startsWith("/en/modelli");
  nota(`301 ${vecchia}`, v.status === 301 && verso, `→ ${v.status} ${v.loc}`);
}

// ── 2. le cinque forme nuove: 200 e lingua giusta ──
const CONFRONTO = {
  en: ["Free templates", "All templates"],
  es: ["Plantillas gratis", "Todas las plantillas"],
  fr: ["Modèles gratuits", "Tous les modèles"],
  de: ["Kostenlose Vorlagen", "Alle Vorlagen"],
  it: ["Modelli gratis", "Tutti i modelli"],
};
for (const locale of CODICI) {
  const v = await verifica(`/${locale}/modelli`);
  const [segnale, elenco] = CONFRONTO[locale];
  const linguaOk = v.corpo.includes(segnale) && v.corpo.includes(elenco);
  nota(`200 /${locale}/modelli`, v.status === 200 && linguaOk, `→ ${v.status}, «${segnale}» e «${elenco}» in pagina: ${linguaOk}`);
}

// ── 3. una categoria e un template: 200 nelle cinque superfici ──
const sitemapRaw = await (await fetch(`${BASE}/sitemap.xml`)).text();
const locs = [...sitemapRaw.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, ""));
const catFr = locs.find((u) => u === "/fr/modelli/post-instagram");
const tplDe = locs.find((u) => u.startsWith("/de/modelli/") && u.split("/").length === 5);
if (catFr) {
  const v = await verifica(catFr);
  nota(`200 ${catFr}`, v.status === 200 && v.corpo.includes("Questions fréquentes"), `→ ${v.status}, FAQ francese in pagina`);
}
if (tplDe) {
  const v = await verifica(tplDe);
  nota(`200 ${tplDe}`, v.status === 200 && v.corpo.includes("Kostenlos bearbeiten"), `→ ${v.status}, CTA tedesca in pagina`);
}

// ── 4. l'inglese non è l'italiano riciclato (chiave per chiave) ──
const paginaIt = await verifica("/it/modelli/post-instagram");
const paginaEn = await verifica("/en/modelli/post-instagram");
const enDiverso = paginaEn.corpo.includes("Frequently asked questions") && !paginaEn.corpo.includes(">Domande frequenti<") && paginaIt.corpo.includes(">Domande frequenti<");
nota("en ≠ it", enDiverso, "la pagina en porta le sue stringhe (Frequently asked questions) e non l'italiano");

// ── 5. la sitemap: ×5 solo per l'albero, le vecchie fuori ──
const modelliNuove = locs.filter((u) => /^\/(it|en|es|fr|de)\/modelli/.test(u));
const modelliVecchie = locs.filter((u) => /^\/modelli/.test(u));
const altreInvariate = locs.filter((u) => u === "/gallery" || u === "/demo").length;
nota("sitemap", modelliVecchie.length === 0 && modelliNuove.length >= 165 && altreInvariate >= 2,
  "modelli canoniche " + modelliNuove.length + " (attese >=165 = 33x5), vecchie in sitemap: " + modelliVecchie.length + " (attese 0), altre pagine intatte: " + (altreInvariate >= 2));

// ── 6. hreflang fra le cinque, dove il pattern di casa lo prevede ──
const indiceEn = await (await fetch(`${BASE}/en/modelli`)).text();
const minuscolo = indiceEn.toLowerCase();
const hreflang = CODICI.filter((l) => minuscolo.includes(`hreflang="${l}"`));
nota("hreflang", hreflang.length === 5, `nell'indice /en/modelli: ${hreflang.join(", ")}`);

const falliti = esiti.filter((e) => !e.ok).length;
console.log(`\nPROVE 426: ${esiti.length - falliti}/${esiti.length} verdi`);
process.exit(falliti ? 1 : 0);
