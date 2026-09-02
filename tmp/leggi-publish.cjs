const fs = require("fs");
const { Client } = require("pg");
const env = fs.readFileSync("/home/immaginia/workspace/immaginia/.env.local", "utf8");
const url = (env.match(/^DATABASE_URL="?([^"]+)"?/m) || [])[1];
(async () => {
  const c = new Client({ connectionString: url });
  await c.connect();
  const r = await c.query("select key, value from app_settings where key like \x27publish.%\x27 order by key");
  for (const row of r.rows) console.log(row.key, "=", String(row.value).slice(0, 250));
  await c.end();
})().catch(e => { console.error("ERR:", e.message); process.exit(1); });
