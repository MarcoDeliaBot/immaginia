import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fotografia } from './schema-catalogo.mjs';

export async function fotografaNeon(url) {
  if (!url || !/^postgres(?:ql)?:$/.test(new URL(url).protocol)) throw new Error('Serve DATABASE_URL PostgreSQL');
  const { neon } = await import('@neondatabase/serverless');
  const client = neon(url);
  // Server-enforced read-only transaction; not merely a SELECT convention.
  return fotografia(async (sql) => {
    const [rows] = await client.transaction([client.query(sql, [])], { readOnly: true, isolationLevel: 'RepeatableRead' });
    return rows;
  });
}
export function salvaFotografia(file, snapshot) {
  fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(snapshot, null, 2)}\n`, { flag: 'wx' });
}
async function principale() {
  const args = process.argv.slice(2);
  if (args.length !== 2 || args[0] !== '--out') {
    console.error('Uso: DATABASE_URL=… node scripts/schema-fotografia.mjs --out fotografia.json (non sovrascrive)');
    process.exitCode = 2;
  } else {
    try {
      salvaFotografia(args[1], await fotografaNeon(process.env.DATABASE_URL));
      console.log(`Fotografia salvata: ${args[1]}`);
    } catch {
      // Driver errors can contain connection strings: never log the exception.
      console.error('Fotografia non riuscita: verificare connessione, permessi di lettura e file di destinazione.');
      process.exitCode = 1;
    }
  }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) principale();
