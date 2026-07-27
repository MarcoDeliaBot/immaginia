// ─────────────────────────────────────────────────────────────────────────────
// BONIFICA UNA VOLTA SOLA: le immagini dei progetti GIA' ESISTENTI (27/7)
//
// ── PERCHE' SERVE, ANCHE DOPO LA CORREZIONE DI OGGI ──
// Dal 27/7 le immagini incollate nei disegni finiscono su R2 e nel JSON resta
// il link. Ma quella conversione avviene **al salvataggio**: i progetti gia'
// dentro Postgres hanno ancora il base64 nel loro JSON, e ogni volta che si
// apre uno di quelli Neon lo rispedisce per intero.
//
// Un progetto con tre foto da 300 kB sono quasi un megabyte a ogni apertura, e
// resta cosi' finche' qualcuno non lo salva di nuovo. Su progetti vecchi che
// nessuno tocca piu', per sempre.
//
// ── QUESTO SCRIPT COSTA TRAFFICO, E VA DETTO ──
// Per riscriverli bisogna prima LEGGERLI: e' esattamente la risorsa che stiamo
// cercando di risparmiare. Ma si paga UNA volta invece che a ogni apertura per
// sempre. Il conto e' facile: un progetto aperto piu' di una volta ha gia'
// ripagato la bonifica.
//
// ── SI PARTE SEMPRE A VUOTO ──
// Senza `--scrivi` non tocca niente: legge, calcola quanto si risparmia e lo
// dice. Riscrivere il JSON dei progetti di qualcuno e' un'operazione che va
// guardata prima di farla, e un valore predefinito che scrive sarebbe un
// invito a sbagliare.
//
//   node scripts/offload-existing-images.mjs             ← a vuoto, non scrive
//   node scripts/offload-existing-images.mjs --scrivi    ← esegue davvero
//   node scripts/offload-existing-images.mjs --limite=20 ← solo i primi 20
//
// Legge `DATABASE_URL` e le `STORAGE_*` da `.env.local`:
//   npx vercel env pull .env.local --environment=production
// e cancellalo quando hai finito.
// ─────────────────────────────────────────────────────────────────────────────
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const caricaEnv = () => {
  const file = resolve(process.cwd(), ".env.local");
  if (!existsSync(file)) return;
  for (const riga of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = riga.match(/^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/);
    if (!m) continue;
    const grezzo = m[2].trim();
    const virgolettato = /^(["'])([\s\S]*)\1$/.exec(grezzo);
    const valore = (virgolettato ? virgolettato[2] : grezzo).trim();
    if (!process.env[m[1]]) process.env[m[1]] = valore;
  }
};
caricaEnv();

const scrivi = process.argv.includes("--scrivi");
const limite = Number(
  process.argv.find((a) => a.startsWith("--limite="))?.split("=")[1] ?? 0,
);

const url = process.env.DATABASE_URL;
if (!url) {
  console.error(
    "Manca DATABASE_URL.\n  npx vercel env pull .env.local --environment=production",
  );
  process.exit(2);
}
let host = null;
try {
  host = new URL(url).host || null;
} catch {
  host = null;
}
if (!host) {
  console.error(
    `DATABASE_URL non e' un indirizzo valido (${url.length} caratteri, comincia con ${JSON.stringify(url.slice(0, 14))}).`,
  );
  process.exit(2);
}

const { getStorage } = await import("../src/lib/storage/index.ts").catch(() => ({}));
if (!getStorage) {
  console.error(
    "Questo script va lanciato con tsx perche' importa il codice del progetto:\n" +
      "  npx tsx scripts/offload-existing-images.mjs",
  );
  process.exit(2);
}
const storage = getStorage();
if (!storage.isConfigured()) {
  console.error(
    "Lo storage non e' configurato: mancano le STORAGE_*. Senza, non c'e' dove\n" +
      "mettere le immagini e la bonifica non ha senso.",
  );
  process.exit(2);
}

const { findInlineImages, inlineMime, replaceInlineImages } = await import(
  "../src/lib/inline-assets.ts"
);

const { default: pg } = await import("pg");
const client = new pg.Client({
  connectionString: url,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 20_000,
});
await client.connect();
console.log(`${scrivi ? "SCRITTURA" : "PROVA A VUOTO"} — connesso a ${host}\n`);

const kb = (n) => `${(n / 1024).toFixed(0)} kB`;

// Solo i progetti che HANNO del base64 dentro: chiedere gli altri sarebbe
// traffico speso per niente, ed e' proprio quello che stiamo riducendo.
const { rows } = await client.query(
  `select id, name, length(json) as peso, json
     from project
    where json like '%data:image/%'
    order by length(json) desc
    ${limite > 0 ? `limit ${limite}` : ""}`,
);

console.log(`${rows.length} progetti contengono immagini in linea.\n`);

let risparmio = 0;
let riscritti = 0;
let falliti = 0;

for (const riga of rows) {
  let albero;
  try {
    albero = JSON.parse(riga.json);
  } catch {
    console.log(`  · ${riga.name}: JSON illeggibile, lo salto`);
    falliti += 1;
    continue;
  }

  const trovate = findInlineImages(albero);
  if (!trovate.length) continue;

  const mappa = {};
  for (const dataUrl of trovate) {
    const mime = inlineMime(dataUrl);
    const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
    if (!mime || !base64) continue;
    const ext = mime === "image/jpeg" ? "jpg" : mime.replace("image/", "");
    const bytes = Buffer.from(base64, "base64");
    // Stessa regola del salvataggio: il nome deriva dal CONTENUTO, quindi la
    // stessa foto in venti pagine diventa un file solo e rilanciare la bonifica
    // non duplica niente.
    const impronta = createHash("sha256").update(bytes).digest("hex").slice(0, 32);
    const key = `assets/${riga.id}/${impronta}.${ext}`;
    if (!scrivi) {
      mappa[dataUrl] = `https://esempio/${key}`;
      continue;
    }
    try {
      const stored = await storage.put(key, bytes, {
        contentType: mime,
        cacheControl: "public, max-age=31536000, immutable",
      });
      mappa[dataUrl] = stored.url;
    } catch (e) {
      // Una che fallisce non ferma le altre e resta in linea: meglio pesante
      // che mancante.
      console.error(`  ! ${riga.name}: una immagine non e' salita (${e?.message ?? e})`);
    }
  }

  if (!Object.keys(mappa).length) continue;
  replaceInlineImages(albero, mappa);
  const nuovo = JSON.stringify(albero);
  const guadagno = riga.peso - nuovo.length;
  risparmio += Math.max(0, guadagno);

  console.log(
    `  · ${riga.name}: ${trovate.length} immagini, ${kb(riga.peso)} → ${kb(nuovo.length)} (−${kb(guadagno)})`,
  );

  if (scrivi) {
    // `updatedAt` NON si tocca: e' una bonifica tecnica, non una modifica
    // dell'utente. Alzarlo farebbe risalire in cima alla Dashboard progetti che
    // nessuno ha aperto, e sembrerebbe che qualcuno ci abbia messo mano.
    await client.query(`update project set json = $1 where id = $2`, [nuovo, riga.id]);
    riscritti += 1;
  }
}

await client.end();

console.log(
  `\n═══ ${scrivi ? "FATTO" : "PROVA A VUOTO"} ═══\n` +
    `progetti con immagini in linea: ${rows.length}\n` +
    `${scrivi ? `riscritti: ${riscritti}\n` : ""}` +
    `${falliti ? `illeggibili e saltati: ${falliti}\n` : ""}` +
    `peso tolto dal database: ${kb(risparmio)}\n` +
    (scrivi
      ? "Quel peso non viaggia piu' a ogni apertura."
      : "Niente e' stato modificato. Per eseguire davvero: --scrivi"),
);
