// ─────────────────────────────────────────────────────────────────────────────
// LA PROVA DELLA SEMINA CON LE FOTO (voce 258, banco db-locale-finto).
//
// Simula lo stato di PRODUZIONE: le cinque righe esistono già con i json COME
// LA 233 LI HA CONSEGNATI (li rilegge da git, compatti come li scrive la
// semina), e l'upgrade foto della 258 deve:
//   1. aggiornare SOLO le righe intatte (impronta combaciante);
//   2. NON toccare una riga divergente (simulata qui: al volantino viene
//      aggiunto un spazio — «qualcuno l'ha toccata a mano»);
//   3. dirlo nell'esito: fotoAggiornate e fotoSaltate.
//
// Uso (in tre terminali, o come da README del banco):
//   1. node scripts/db-locale-finto.mjs
//   2. node scripts/prova-258-semina.mjs prepara     (inserisce le 5 righe vecchie)
//   3. DB_LOCALE_FINTO=… DATABASE_URL=… ADMIN_SETUP_KEY=prova258 npx next dev -p 3220
//      e poi:  curl -X POST localhost:3220/api/templates/seed-builtins -H "x-admin-key: prova258"
//   4. node scripts/prova-258-semina.mjs verifica     (rilegge le righe dal banco)
// ─────────────────────────────────────────────────────────────────────────────
import { execSync } from "node:child_process";

const FINTO = process.env.DB_LOCALE_FINTO ?? "http://127.0.0.1:4499/sql";

const CINQUE = {
  "storia-saldi-40": "d1c0317e-8d03-419b-9970-b2f11b8adae5",
  "volantino-grande-apertura": "efc84cc3-3063-411c-b9eb-8e1151f8c5dd",
  "slide-pitch-16-9": "18cf1245-12c5-45f1-ba60-898f6691530d",
  "copertina-podcast": "9bb1bc82-cd7d-46c8-a5a2-6dae607fa5b1",
  "menu-del-giorno-a4": "505b555e-7481-4618-ad53-1586371aca75",
};

const sql = async (query, params = []) => {
  const r = await fetch(FINTO, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, params }),
  });
  if (!r.ok) throw new Error(`${r.status}: ${(await r.text()).slice(0, 200)}`);
  return r.json();
};

/** il json di produzione pre-foto: dal file di git, compatto come la semina. */
const vecchioJson = (slug, conMano = false) => {
  const percorso = `src/features/editor/data/templates/${slug}.json`;
  const attuale = JSON.parse(execSync(`git show HEAD:${percorso}`, { maxBuffer: 10e6 }).toString());
  const compatto = JSON.stringify(attuale);
  return conMano ? compatto + " " : compatto; // lo spazio simula la mano di qualcuno
};

const prepara = async () => {
  // sul banco alcune migrazioni vecchie si saltano (lo dice db-locale-finto):
  // la colonna che la semina vera usa va dichiarata qui, a mano
  await sql(`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "handle" text`);
  await sql(`UPDATE "user" SET "handle" = 'immaginia' WHERE "id" = 'immaginia-official'`);
  await sql(`INSERT INTO "user" ("id","name","email","handle")
    VALUES ('immaginia-official','Immaginia','gallery@immaginia.com','immaginia')
    ON CONFLICT ("id") DO NOTHING`);
  for (const [slug, id] of Object.entries(CINQUE)) {
    // il volantino parte DIVERGENTE: la mano di Marco (un file salvato dal
    // pannello cambia bytes) non deve essere disfatta dall'upgrade
    const json = vecchioJson(slug, slug === "volantino-grande-apertura");
    await sql(
      `INSERT INTO "project" ("id","name","userId","json","width","height","thumbnailUrl","isTemplate","isPro","createdAt","updatedAt")
       VALUES ($1,$2,'immaginia-official',$3,1080,1080,$4,true,false,now(),now())
       ON CONFLICT ("id") DO NOTHING`,
      [id, slug, json, `/templates/${slug}.jpg`],
    );
  }
  const { rowCount } = await sql(`SELECT count(*) FROM "project" WHERE "isTemplate" = true`);
  console.log(`preparato: ${rowCount} righe template nel banco (le cinque, volantino divergente)`);
};

const verifica = async () => {
  for (const [slug, id] of Object.entries(CINQUE)) {
    const r = await sql(`SELECT "json" FROM "project" WHERE "id" = $1`, [id]);
    const json = r.rows[0][0] ?? "";
    const conFoto = json.includes("obj_foto258-");
    const attesoConFoto = slug !== "volantino-grande-apertura";
    const esito = conFoto === attesoConFoto ? "OK " : "ROSSO";
    console.log(`${esito} ${slug}: ${conFoto ? "con foto" : "senza foto"} (atteso: ${attesoConFoto ? "con" : "senza"})`);
  }
};

const azione = process.argv[2] ?? "verifica";
if (azione === "prepara") await prepara();
else await verifica();
