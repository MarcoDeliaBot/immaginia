// BANCO DELLA VOCE 191 (ri-verifica del 29/8, PROMPT 9). Serve il banco locale
// + il dev server con DB_LOCALE_FINTO e ADMIN_SETUP_KEY: vedi docs/BANCO-191-RICEVUTA.md
// (o la cella della voce 191 in ROADMAP.md). Uso:
//   1. node scripts/db-locale-finto.mjs --porta=4499
//   2. DATABASE_URL=postgresql://finto:finto@127.0.0.1:5432/finto DB_LOCALE_FINTO=http://127.0.0.1:4499/sql ADMIN_SETUP_KEY=banco npx next dev -p 3220
//   3. node scripts/banco-191.mjs
import { readFileSync } from "fs";

const BASE = process.env.BANCO_BASE ?? "http://127.0.0.1:3220";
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
      return { status: r.status, j, corpo, contentType: r.headers.get("content-type") };
    }
    await new Promise((fine) => setTimeout(fine, 2000));
  }
};

// ── 1) migrazioni (chiave di setup: sul banco non esiste ancora un superuser) ──
const mig = await api("/api/admin/migrate");
check(mig.status === 200 && mig.j?.ok === true, `migrazioni applicate (${mig.status})`);

// ── 2) RIPRODUZIONE: le righe nascono come le aveva fatte il vecchio seed
// one-shot (4bcefa87): miniature SVG generate al volo, PRIMA della regola.
const seedAttuale = JSON.parse(readFileSync("src/data/templates-seed.json", "utf8"));
const vecchio = seedAttuale.map((t) => ({
  ...t,
  thumbnailUrl: `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${t.width}" height="${t.height}"/>`)}`,
}));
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

// La 228 protegge comunque la card convertendo il vecchio SVG al volo; qui si
// misura il debito alla fonte nel DB, perché la cache della rotta immagine può
// legittimamente conservare il risultato di un giro precedente del banco.
const idTest = "vecchio-seed-0";

// Le cinque righe nate direttamente nel DB: stessi UUID del vivo, miniature
// SVG, ma JSON attuale completo. La Storia contiene già la foto della 258.
const CINQUE = [
  ["d1c0317e-8d03-419b-9970-b2f11b8adae5", "Storia · Saldi -40%", 1080, 1920, "src/features/editor/data/templates/storia-saldi-40.json"],
  ["efc84cc3-3063-411c-b9eb-8e1151f8c5dd", "Volantino · Grande apertura", 1240, 1748, "src/features/editor/data/templates/volantino-grande-apertura.json"],
  ["18cf1245-12c5-45f1-ba60-898f6691530d", "Slide · Pitch 16:9", 1920, 1080, "src/features/editor/data/templates/slide-pitch-16-9.json"],
  ["9bb1bc82-cd7d-46c8-a5a2-6dae607fa5b1", "Copertina · Podcast", 1080, 1080, "src/features/editor/data/templates/copertina-podcast.json"],
  ["505b555e-7481-4618-ad53-1586371aca75", "Menù del giorno · A4", 1240, 1754, "src/features/editor/data/templates/menu-del-giorno-a4.json"],
];
const jsonPrima = new Map();
for (const [id, name, width, height, file] of CINQUE) {
  const json = readFileSync(file, "utf8").trim();
  jsonPrima.set(id, json);
  await sql(
    `INSERT INTO "project"
       ("id", "name", "userId", "json", "width", "height", "thumbnailUrl",
        "isTemplate", "isPro", "createdAt", "updatedAt")
     VALUES (${esc(id)}, ${esc(name)}, 'vecchio-seed', ${esc(json)}, ${width}, ${height},
       'data:image/svg+xml,%3Csvg%2F%3E', true, false, now(), now())`,
  );
}
check(
  jsonPrima.get(CINQUE[0][0]).includes("obj_foto258-storia-saldi-40"),
  "PRIMA: la Storia contiene la foto della voce 258",
);

// ── 3) LA CURA: prima nome+misure del seed, poi SOLO i cinque UUID espliciti
const rip = await api("/api/templates/ripara-miniature-seed", { method: "POST" });
check(
  rip.status === 200 && rip.j?.righeAggiornate === 22 && rip.j?.rimaste?.length === 5,
  `ripara-miniature-seed → ${rip.status} (aggiornate: ${rip.j?.righeAggiornate ?? "?"}, rimaste SVG: ${rip.j?.rimaste?.length ?? "?"})`,
);
check(
  rip.j?.rimaste?.every((r) => r.motivo === "richiede-ids-espliciti"),
  "le 5 residue dichiarano il motivo: richiede-ids-espliciti",
);

const ids = CINQUE.map(([id]) => id).join(",");
const ripIds = await api(`/api/templates/ripara-miniature-seed?ids=${ids}`, {
  method: "POST",
});
check(
  ripIds.status === 200 && ripIds.j?.righeAggiornate === 5 && ripIds.j?.rimaste?.length === 0,
  `riparazione ids= → ${ripIds.status} (aggiornate: ${ripIds.j?.righeAggiornate ?? "?"}, rimaste SVG: ${ripIds.j?.rimaste?.length ?? "?"})`,
);

let contenutoIntatto = true;
for (const [id] of CINQUE) {
  const righe = await sql(`SELECT "json" FROM "project" WHERE "id" = ${esc(id)}`);
  contenutoIntatto &&= righe[0]?.[0] === jsonPrima.get(id);
}
check(contenutoIntatto, "i JSON delle 5 righe sono identici prima/dopo");
const storiaDopo = await sql(
  `SELECT "json" FROM "project" WHERE "id" = ${esc(CINQUE[0][0])}`,
);
check(
  storiaDopo[0]?.[0]?.includes("obj_foto258-storia-saldi-40"),
  "DOPO: la foto della Storia è ancora presente",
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
const imgDopo = await api(`/api/img/template/${idRiparata}`, { redirect: "manual" });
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
