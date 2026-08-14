// ────────────────────────────────────────────────────────────────────────────────
// LA QUERY DEL FEED, ESEGUITA DAVVERO (voce 38).
//
//   podman run -d --name pg38 -p 127.0.0.1:55432:5432 \
//     -e POSTGRES_PASSWORD=prova -e POSTGRES_DB=prova \
//     docker.io/library/postgres:16-alpine
//   npx tsx scripts/feed-sonda-postgres.mts
//   podman rm -f pg38
//
// ⚠️ **Perche' esiste, visto che c'e' gia' una prova sull'SQL.**
// `tests/feed-candidati-sql.test.ts` guarda il TESTO della query e gira dentro
// `npm run check`. Il testo pero' non dice se Postgres la accetta, ne' se i
// numeri che torna sono quelli giusti: un `interval` sbagliato, una finestra
// che comprende un giorno di troppo o un `DISTINCT` dimenticato passano
// qualunque controllo sulle stringhe. Questa sonda risponde all'unica domanda
// che resta — **quei numeri sono quelli che credo?** — e per farlo si costruisce
// il caso: un mi piace a se stessi, uno da un account appena nato, un remix del
// proprio lavoro, un commento fuori finestra, un lavoro pubblicato DOPO
// l'istante del cursore. Ognuno ha una risposta attesa scritta qui sotto.
//
// Non sta in `npm run check` perche' pretende un database. Chi tocca la query
// la rilancia: sono tre righe di comando.
// ────────────────────────────────────────────────────────────────────────────────
import { PgDialect } from "drizzle-orm/pg-core";
import pg from "pg";

import { componiFeed } from "@/lib/feed/ordina-feed";
import { REGOLE_FEED, VERSIONE_FEED_PREDEFINITA } from "@/lib/feed/regole-feed";
import { queryCandidatiFeed } from "@/lib/server/feed-candidati";

const regole = REGOLE_FEED[VERSIONE_FEED_PREDEFINITA];
const cliente = new pg.Client({
  host: "127.0.0.1",
  port: 55432,
  user: "postgres",
  password: "prova",
  database: "prova",
});
await cliente.connect();

const ok: string[] = [];
const ko: string[] = [];
const check = (c: boolean, m: string) => {
  (c ? ok : ko).push(m);
  console.log(c ? "  OK " : "  KO ", m);
};

// ── lo schema che la query tocca, e nient'altro ──
await cliente.query(`
  DROP TABLE IF EXISTS "product_event", "design_comment", "design_like", "public_design", "user";
  CREATE TABLE "user" ("id" text PRIMARY KEY, "name" text, "image" text, "handle" text, "createdAt" timestamp NOT NULL DEFAULT now());
  CREATE TABLE "public_design" (
    "id" text PRIMARY KEY, "projectId" text NOT NULL UNIQUE, "userId" text NOT NULL,
    "title" text NOT NULL, "thumbnailUrl" text, "json" text NOT NULL DEFAULT '{}',
    "width" integer NOT NULL, "height" integer NOT NULL,
    "likeCount" integer NOT NULL DEFAULT 0, "useCount" integer NOT NULL DEFAULT 0,
    "tags" text, "publishedAt" timestamp NOT NULL DEFAULT now(), "canvasSignals" text);
  CREATE TABLE "design_like" ("id" text PRIMARY KEY, "userId" text NOT NULL, "projectId" text NOT NULL, "createdAt" timestamp NOT NULL DEFAULT now());
  CREATE TABLE "design_comment" ("id" text PRIMARY KEY, "designId" text NOT NULL, "userId" text, "createdAt" timestamp NOT NULL DEFAULT now());
  CREATE TABLE "product_event" (
    "id" text PRIMARY KEY, "userId" text, "anonymousId" text, "sessionId" text NOT NULL DEFAULT 's',
    "name" text NOT NULL, "entityType" text, "entityId" text, "source" text,
    "rankingVersion" text, "position" integer, "properties" text,
    "occurredAt" timestamp NOT NULL DEFAULT now());
`);

const ORA = Date.now();
const giorniFa = (g: number) => new Date(ORA - g * 86_400_000).toISOString();

await cliente.query(`
  INSERT INTO "user" ("id","name","handle","createdAt") VALUES
    ('u-star','Star','star','${giorniFa(400)}'),
    ('u-medio','Medio','medio','${giorniFa(200)}'),
    ('u-nuovo','Nuovo','nuovo','${giorniFa(2)}'),
    ('u-lettore','Lettore','lettore','${giorniFa(300)}'),
    ('u-fresco','Fresco','fresco','${giorniFa(0)}');
`);

const disegni = [
  ["d-star-1", "p-star-1", "u-star", "Star uno", 1080, 1080, 40, giorniFa(10), '["estate"]', '{"craft":0.62}'],
  ["d-star-2", "p-star-2", "u-star", "Star due", 1080, 1920, 35, giorniFa(20), '["estate"]', '{"craft":0.55}'],
  ["d-medio-1", "p-medio-1", "u-medio", "Medio uno", 1050, 1400, 12, giorniFa(5), '["musica"]', '{"craft":0.80}'],
  ["d-nuovo-1", "p-nuovo-1", "u-nuovo", "Nuovo uno", 794, 1123, 1, giorniFa(1), null, '{"craft":0.90}'],
  ["d-senza", "p-senza", "u-nuovo", "Senza cura", 1920, 1080, 0, giorniFa(0), null, null],
  ["d-futuro", "p-futuro", "u-medio", "Pubblicato dopo", 1080, 1080, 99, new Date(ORA + 60_000).toISOString(), null, '{"craft":1}'],
];
for (const [id, pid, uid, titolo, w, h, like, quando, tag, segnali] of disegni) {
  await cliente.query(
    `INSERT INTO "public_design" ("id","projectId","userId","title","width","height","likeCount","publishedAt","tags","canvasSignals")
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [id, pid, uid, titolo, w, h, like, quando, tag, segnali],
  );
}

// mi piace: uno a se stessi (deve valere 0), uno da un account nato da poco
// (deve valere meno), uno normale.
await cliente.query(`
  INSERT INTO "design_like" ("id","userId","projectId","createdAt") VALUES
    ('l1','u-star','p-star-1','${giorniFa(1)}'),
    ('l2','u-lettore','p-star-1','${giorniFa(1)}'),
    ('l3','u-fresco','p-star-1','${giorniFa(0)}'),
    ('l4','u-lettore','p-medio-1','${giorniFa(2)}');
  INSERT INTO "design_comment" ("id","designId","userId","createdAt") VALUES
    ('c1','d-medio-1','u-lettore','${giorniFa(3)}'),
    ('c2','d-medio-1','u-medio','${giorniFa(3)}'),
    ('c3','d-star-1','u-lettore','${giorniFa(200)}');
`);

// impression con POSIZIONE: la star compare in cima, il medio in fondo.
const eventi: string[] = [];
let n = 0;
const evento = (nome: string, entita: string, chi: string, pos: number | null, g: number) => {
  n += 1;
  eventi.push(
    `('e${n}','${chi}',NULL,'s','${nome}','design','${entita}',NULL,NULL,${pos ?? "NULL"},NULL,'${giorniFa(g)}')`,
  );
};
for (let i = 0; i < 100; i += 1) evento("gallery_impression", "d-star-1", `v${i}`, 2, 3);
for (let i = 0; i < 14; i += 1) evento("design_open", "d-star-1", `v${i}`, null, 3);
for (let i = 0; i < 40; i += 1) evento("gallery_impression", "d-medio-1", `v${i}`, 30, 3);
for (let i = 0; i < 10; i += 1) evento("design_open", "d-medio-1", `v${i}`, null, 3);
for (let i = 0; i < 60; i += 1) evento("gallery_impression", "d-star-2", `v${i}`, 5, 3);
evento("design_remix", "d-medio-1", "u-lettore", null, 5);
evento("design_remix", "d-medio-1", "u-medio", null, 5); // remix di se stesso: non conta
evento("gallery_impression", "d-star-1", "vecchio", 1, 400); // fuori finestra
await cliente.query(
  `INSERT INTO "product_event" ("id","userId","anonymousId","sessionId","name","entityType","entityId","source","rankingVersion","position","properties","occurredAt") VALUES ${eventi.join(",")}`,
);

// ── ed ecco la query vera ──
const { sql: testo, params } = new PgDialect().sqlToQuery(
  queryCandidatiFeed({ regole, istante: ORA, filtro: null, conCura: true }),
);
const esito = await cliente.query(testo, params as unknown[]);
console.log(`\n▶ La query gira: ${esito.rows.length} righe\n`);

const per = (id: string) => esito.rows.find((r) => r.id === id);

check(esito.rows.length === 5, `il catalogo è congelato: 5 righe su 6 (il futuro resta fuori) — ne ho ${esito.rows.length}`);
check(!per("d-futuro"), "un lavoro pubblicato dopo l'istante non entra");
check(Number(per("d-star-1")!.impression) === 100, `impression della star: 100 (fuori finestra esclusa) — ${per("d-star-1")!.impression}`);
check(Number(per("d-star-1")!.aperture) === 14, `aperture della star: 14 — ${per("d-star-1")!.aperture}`);
check(Math.round(Number(per("d-star-1")!.posizioneMedia)) === 2, `posizione media della star: 2 — ${per("d-star-1")!.posizioneMedia}`);
check(Math.round(Number(per("d-medio-1")!.posizioneMedia)) === 30, `posizione media del medio: 30 — ${per("d-medio-1")!.posizioneMedia}`);
check(Number(per("d-medio-1")!.remix) === 1, `il remix di sé stesso non conta: 1 — ${per("d-medio-1")!.remix}`);
check(Number(per("d-medio-1")!.commenti) === 1, `il commento dell'autore non conta: 1 — ${per("d-medio-1")!.commenti}`);
check(Number(per("d-star-1")!.commenti) === 0, `un commento di 200 giorni fa è fuori finestra: 0 — ${per("d-star-1")!.commenti}`);
// anti-abuso: l1 self=0, l2 normale=1, l3 da account nato lo stesso giorno=0.25
check(Math.abs(Number(per("d-star-1")!.gradimenti) - 1.25) < 0.001, `mi piace pesati: 1.25 (0 + 1 + 0.25) — ${per("d-star-1")!.gradimenti}`);
check(Number(per("d-star-1")!.impressionAutore) === 160, `impression dell'autore star: 160 (100 + 60) — ${per("d-star-1")!.impressionAutore}`);
check(per("d-senza")!.cura === null, "la cura assente resta assente, non diventa zero");
check(per("d-nuovo-1")!.cura === '{"craft":0.90}', "la cura presente arriva intera");
check(Number(per("d-nuovo-1")!.giorni) >= 0.9 && Number(per("d-nuovo-1")!.giorni) <= 1.1, `età in giorni: ~1 — ${per("d-nuovo-1")!.giorni}`);

// ── e la catena completa fino alla pagina ──
const { leggiCandidatiFeed, primoTema } = await import("@/lib/server/feed-candidati");
void leggiCandidatiFeed;
const candidati = esito.rows.map((r) => ({
  id: String(r.id),
  autoreId: String(r.autoreId),
  larghezza: Number(r.width),
  altezza: Number(r.height),
  tema: primoTema(r.tags),
  impression: Number(r.impression),
  aperture: Number(r.aperture),
  posizioneMedia: r.posizioneMedia === null ? null : Number(r.posizioneMedia),
  remix: Number(r.remix),
  commenti: Number(r.commenti),
  gradimenti: Number(r.gradimenti),
  giorni: Number(r.giorni),
  impressionAutore: Number(r.impressionAutore),
  cura: r.cura ? Number(JSON.parse(String(r.cura)).craft) : 0,
  curaDisponibile: typeof r.cura === "string" && r.cura.length > 0,
  pubblicatoMs: Number(r.pubblicatoMs),
}));
const pagina = componiFeed({
  segnali: candidati,
  regole,
  parametri: { istante: ORA, seme: "", versione: regole.versione },
  pagina: 1,
  perPagina: 5,
});
console.log("\n▶ La fila che ne esce:");
for (const [i, riga] of pagina.pagina.entries()) {
  console.log(`  ${i + 1} ${riga.id.padEnd(12)} ${riga.punteggio.toFixed(2)}  autore ${riga.autoreId}  ${riga.categoria ?? "su-misura"}`);
}
check(pagina.pagina.length === 5, "la pagina esce piena");
check(
  new Set(pagina.pagina.map((r) => r.id)).size === 5,
  "nessun doppione nella pagina",
);
check(pagina.diagnostica.conPosizione === 3, `tre lavori hanno la posizione registrata — ${pagina.diagnostica.conPosizione}`);
check(pagina.diagnostica.conCura === 4, `quattro hanno la cura calcolata — ${pagina.diagnostica.conCura}`);

await cliente.end();
console.log(`\n${ok.length} verifiche passate, ${ko.length} fallite`);
if (ko.length) {
  for (const m of ko) console.log("  FALLITA:", m);
  process.exit(1);
}
