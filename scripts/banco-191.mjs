// BANCO DELLA VOCE 191 (ri-verifica del 29/8, PROMPT 9). Serve il banco locale
// + il dev server con DB_LOCALE_FINTO e ADMIN_SETUP_KEY: vedi docs/BANCO-191-RICEVUTA.md
// (o la cella della voce 191 in ROADMAP.md). Uso:
//   1. node scripts/db-locale-finto.mjs --porta=4499
//   2. DATABASE_URL=postgresql://finto:finto@127.0.0.1:5432/finto DB_LOCALE_FINTO=http://127.0.0.1:4499/sql ADMIN_SETUP_KEY=banco npx next dev -p 3220
//   3. node scripts/banco-191.mjs
import { readFileSync } from "fs";

const BASE = "http://127.0.0.1:3220";
const FINTO = "http://127.0.0.1:4499/sql";
const CHIAVE = "banco";
const H = { "x-admin-key": CHIAVE, "Content-Type": "application/json" };

let ok = true;
const check = (c, l) => {
  console.log(`${c ? "PASS" : "FAIL"} · ${l}`);
  if (!c) ok = false;
};

const sql = async (query, params = []) => {
  const r = await fetch(FINTO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, params }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error("sql: " + JSON.stringify(j).slice(0, 160));
  const righe = (j[0] ?? j)?.rows ?? [];
  return righe; // rowMode array: riga[0] = prima colonna
};

const api = async (percorso, init) => {
  // Il dev server compila le rotte al primo colpo: un 404 nei primi secondi
  // può essere la compilazione, non la rotta. Si riprova, con tenti corti.
  for (const tentativo of [1, 2, 3]) {
    const r = await fetch(BASE + percorso, { headers: H, ...init });
    const corpo = await r.text();
    if (r.status !== 404 || tentativo === 3) {
      let j = null;
      try { j = JSON.parse(corpo); } catch {}
      return { status: r.status, j, corpo };
    }
    await new Promise((fine) => setTimeout(fine, 2000));
  }
};

// ── 1) migrazioni (chiave di setup: sul banco non esiste ancora un superuser) ──
const mig = await api("/api/admin/migrate");
check(mig.status === 200 && mig.j?.ok === true, `migrazioni applicate (${mig.status})`);

// ── 2) RIPRODUZIONE: le righe nascono come le aveva fatte il vecchio seed
// one-shot (4bcefa87): miniature SVG generate al volo, PRIMA della regola.
const vecchio = JSON.parse(readFileSync("C:/tmp/seed-vecchio.json", "utf8"));
await sql(
  `INSERT INTO "user" ("id", "name", "email", "handle") VALUES ('vecchio-seed', 'Seed vecchio', 'vecchio@banco.local', 'vecchio')
   ON CONFLICT ("id") DO NOTHING`,
);
const esc = (v) => "'" + String(v).replace(/'/g, "''") + "'";
for (const [i, t] of vecchio.entries()) {
  await sql(
    `INSERT INTO "project"
       ("id", "name", "userId", "json", "width", "height", "thumbnailUrl",
        "isTemplate", "isPro", "createdAt", "updatedAt")
     VALUES (${esc('vecchio-seed-' + i)}, ${esc(t.name)}, 'vecchio-seed', ${esc(JSON.stringify(t.json ?? {}))}, ${t.width}, ${t.height}, ${esc(t.thumbnailUrl)}, true, false, now(), now())
     ON CONFLICT ("id") DO NOTHING`,
  );
}
const contPrima = await sql(
  `SELECT count(*) FROM "project"
    WHERE "isTemplate" = true AND "deletedAt" IS NULL
      AND "thumbnailUrl" LIKE 'data:image/svg%'`,
);
const svgPrima = Number(contPrima[0][0]);
check(svgPrima === vecchio.length, `PRIMA (guasto riprodotto): ${svgPrima} miniature SVG su ${vecchio.length} righe seminate`);

// la LETTURA rifiuta l'SVG: la card è rotta, come in produzione
const idTest = vecchio[0].id;
const imgPrima = await api(`/api/img/template/${idTest}`);
check(imgPrima.status !== 200, `PRIMA: /api/img/template rifiuta l'SVG (${imgPrima.status})`);

// ── 3) LA CURA: la riparazione del seed (nome+misure) e la semina dei built-in
const rip = await api("/api/templates/ripara-miniature-seed", { method: "POST" });
check(
  rip.status === 200,
  `ripara-miniature-seed → ${rip.status} (aggiornate: ${rip.j?.righeAggiornate ?? "?"}, rimaste SVG: ${rip.j?.rimaste?.length ?? "?"})`,
);

const sem = await api("/api/templates/seed-builtins", { method: "POST" });
check(
  sem.status === 200,
  `seed-builtins → ${sem.status} (inseriti: ${sem.j?.inseriti ?? "?" ?? "?"})`,
);

// ── 4) DOPO: nessun SVG resta nelle righe raggiungibili dalla riparazione
const contDopo = await sql(
  `SELECT count(*) FROM "project"
    WHERE "isTemplate" = true AND "deletedAt" IS NULL
      AND "thumbnailUrl" LIKE 'data:image/svg%'`,
);
const svgDopo = Number(contDopo[0][0]);
check(svgDopo === 0, `DOPO: zero miniature SVG residue (${svgDopo})`);

const idRiparata = rip.j?.aggiornate?.[0]?.id ?? idTest;
const imgDopo = await api(`/api/img/template/${idRiparata}`);
check(
  imgDopo.status === 200 || imgDopo.status === 307 || imgDopo.status === 302,
  `DOPO: /api/img/template serve la miniatura riparata (${imgDopo.status})`,
);

// le miniature di TUTTE le righe template: nessun SVG, nessun formato vietato.
// (La lista admin richiederebbe una sessione: il banco verifica i DATI via SQL,
//  con la stessa regola di lettura di lib/miniatura.)
const cattive = await sql(
  `SELECT count(*) FROM "project"
    WHERE "isTemplate" = true AND "deletedAt" IS NULL
      AND (
        "thumbnailUrl" LIKE 'data:image/svg%'
        OR "thumbnailUrl" LIKE '%data:image/svg+xml%'
        OR ("thumbnailUrl" LIKE 'data:%' AND "thumbnailUrl" NOT LIKE 'data:image/png;base64,%'
            AND "thumbnailUrl" NOT LIKE 'data:image/jpeg;base64,%'
            AND "thumbnailUrl" NOT LIKE 'data:image/webp;base64,%'
            AND "thumbnailUrl" NOT LIKE 'data:image/gif;base64,%')
        OR "thumbnailUrl" LIKE '//%'
        OR "thumbnailUrl" LIKE 'http://%'
      )`,
);
const cattiveCount = Number(cattive[0][0]);
const totaleTemplate = await sql(
  `SELECT count(*) FROM "project" WHERE "isTemplate" = true AND "deletedAt" IS NULL`,
);
const totale = Number(totaleTemplate[0][0]);
check(
  totale === 47 && cattiveCount === 0,
  `le ${totale} righe template (22 riparate + 25 built-in) hanno miniature tutte servibili (cattive: ${cattiveCount})`,
);

console.log(ok ? "\n✅ BANCO 191 VERDE (prima rotto, dopo verde)" : "\n❌ BANCO 191 FALLITO");
process.exit(ok ? 0 : 1);
