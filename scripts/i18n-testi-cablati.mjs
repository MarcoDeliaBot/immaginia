// ─────────────────────────────────────────────────────────────────────────────
// i18n-testi-cablati — CHI GUARDA IL SORGENTE? (23/8)
//
// ── PERCHE' ESISTE ──
// Il 23/8 Marco ha trovato «Disposizione» scritto in italiano dentro il
// pannello dell'editor — `gruppo-disposizione.tsx:82`, `titolo="Disposizione"`,
// senza passare da `t(...)`. Un francese, un giapponese, un arabo leggevano
// quella parola in italiano.
//
// I due cancelli dell'i18n erano VERDI, e avevano ragione: entrambi leggono
// **solo `src/lib/i18n/*.ts`**.
//   · `i18n-controlla.mjs` confronta i dizionari FRA LORO (alfabeti, copie
//     dell'inglese, segnaposto persi).
//   · `i18n-registro.mjs` cerca il «lei» DENTRO i dizionari.
// Nessuno dei due apre un solo `.tsx`. Una stringa che non entra mai in un
// dizionario e' per costruzione invisibile a tutti e due: non e' un difetto dei
// cancelli, e' un lato del prodotto che nessuno misurava.
//
// ── PERCHE' NON E' (ANCORA) UN CANCELLO ──
// Sta FUORI da `npm run check` di proposito, come `i18n-controlla` per il suo
// punto 2. Alla prima misura trova centinaia di righe, e la maggioranza sta in
// due posti dove l'italiano e' una DECISIONE, non una dimenticanza:
//   · `/admin` — la console la usa Marco, ed e' in italiano per scelta;
//   · `/app/dev/*` — anteprime che in produzione fanno `notFound()`.
// Un cancello che nasce rosso su roba giusta si impara a ignorare (e' scritto
// in i18n-registro con altre parole). Questo e' un CENSIMENTO: dice dove
// guardare, e la decisione su cosa tradurre resta di Marco.
//
//     node scripts/i18n-testi-cablati.mjs            # riassunto per area
//     node scripts/i18n-testi-cablati.mjs --tutto    # riga per riga
//     node scripts/i18n-testi-cablati.mjs --area EDITOR
//
// ── IL CONTROLLO POSITIVO ──
// «Zero» vale solo se la sonda sa vedere: in fondo si dà in pasto alla rete un
// finto file con dentro il difetto vero del 23/8, e se non lo trova esce rosso
// dicendo che la rotta e' la sonda.
// ─────────────────────────────────────────────────────────────────────────────
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = process.cwd();

/** Attributi che finiscono SOTTO GLI OCCHI di chi usa il prodotto. */
const ATTR =
  /\b(title|titolo|label|etichetta|placeholder|aria-label|alt|descrizione|sottotitolo|tooltip|suffix)\s*=\s*"([^"]{3,})"/g;
/** Testo scritto direttamente fra due tag: `<h3>Disposizione</h3>`. */
const TESTO = />\s*([A-ZÀ-Ý][^<>{}"'`\n]{2,})\s*</g;

// ⚠️ I GENERICI DI TYPESCRIPT SOMIGLIANO AL JSX, e la prima versione di questa
// sonda contava `Promise<void>` come testo sullo schermo. Si tolgono prima:
// in JSX prima di `<` c'e' uno spazio o una parentesi, in un generico c'e' la
// coda di un identificatore (`Promise<`, `useState<`).
const senzaGenerici = (r) => r.replace(/\w<[^<>]*>/g, " ");

const parola = /[A-Za-zÀ-ÿ]{2,}/;
const scarta = (v) =>
  /^[a-z0-9_-]+$/.test(v) || // slug, id, classe
  /^[#./]/.test(v) || // colore, percorso
  /^https?:/.test(v) ||
  /^[A-Z_]{2,}$/.test(v) || // COSTANTE
  /^\d/.test(v) ||
  /[(){}[\]=;]|\.\w/.test(v) || // resti di codice
  !parola.test(v) ||
  /^(button|dialog|region|none|auto|top|bottom|left|right|center|true|false|text|image|submit|off|on|Promise|Record|Partial)$/i.test(
    v,
  );

/** Dove vive il file: decide se l'italiano e' una scelta o una dimenticanza. */
export const areaDi = (f) =>
  f.includes("/app/dev/") ? "dev-mai-in-produzione"
  : /\/app\/admin\/|\/admin-|\/app\/api\//.test(f) ? "admin-console-di-marco"
  : f.includes("/features/editor/") ? "EDITOR"
  : /\(marketing\)|\/features\/marketing\// .test(f) ? "MARKETING-pubblico"
  : "PRODOTTO-altro";

/** Le righe di un file che mostrano testo cablato. */
export const cablatiIn = (testo, nomeFile = "") => {
  const fuori = [];
  testo.split("\n").forEach((riga, i) => {
    const pulita = senzaGenerici(riga);
    for (const RE of [ATTR, TESTO]) {
      RE.lastIndex = 0;
      let m;
      while ((m = RE.exec(pulita))) {
        const attr = m[2] ? m[1] : "testo";
        const valore = (m[2] ?? m[1]).trim();
        if (scarta(valore)) continue;
        fuori.push({ file: nomeFile, riga: i + 1, attr, valore });
      }
    }
  });
  return fuori;
};

if (process.argv[1]?.endsWith("i18n-testi-cablati.mjs")) {
  const files = [];
  const cammina = (d) => {
    for (const e of readdirSync(d)) {
      const p = join(d, e);
      if (statSync(p).isDirectory()) cammina(p);
      else if (/\.tsx$/.test(p)) files.push(p);
    }
  };
  cammina(join(ROOT, "src"));

  const trovati = [];
  for (const f of files) {
    const rel = relative(ROOT, f);
    for (const c of cablatiIn(readFileSync(f, "utf8"), rel))
      trovati.push({ ...c, area: areaDi(rel) });
  }

  const soloArea = process.argv.includes("--area")
    ? process.argv[process.argv.indexOf("--area") + 1]
    : null;
  const tutto = process.argv.includes("--tutto");

  const perArea = new Map();
  for (const t of trovati) perArea.set(t.area, (perArea.get(t.area) ?? 0) + 1);
  console.log(`testi cablati: ${trovati.length} in ${files.length} file .tsx letti`);
  for (const [a, n] of [...perArea].sort((x, y) => y[1] - x[1]))
    console.log(`   ${String(n).padStart(4)}  ${a}`);

  const elenco = trovati.filter((t) => (soloArea ? t.area === soloArea : tutto));
  if (elenco.length) {
    console.log("");
    for (const t of elenco) console.log(`   ${t.file}:${t.riga}  ${t.attr}="${t.valore}"`);
  }

  // ── Controllo positivo: il difetto vero del 23/8 ──────────────────────────
  const FINTO = '    <Gruppo id="disposizione" titolo="Disposizione">\n';
  const visto = cablatiIn(FINTO).some((c) => c.valore === "Disposizione");
  console.log(`\n   controllo positivo: ${visto ? "SI" : "NO — LA SONDA E' ROTTA"} (titolo="Disposizione")`);
  // E il verso opposto: una riga che passa da `t(...)` NON deve essere contata.
  const SANO = '    <Gruppo id="disposizione" titolo={t("props.group.arrange")}>\n';
  const falso = cablatiIn(SANO).length > 0;
  console.log(`   controllo negativo: ${falso ? "NO — segnala anche il codice sano" : "SI"} (titolo={t(...)})`);
  if (!visto || falso) process.exit(1);
}
