import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

// Neon valida la stringa già all'import. Durante `next build` le route vengono
// caricate anche senza eseguire query: una URL locale non raggiungibile evita
// il crash di compilazione, mentre ogni uso reale continua a richiedere la
// DATABASE_URL dell'ambiente. Non contiene credenziali o servizi reali.
const connectionString =
  process.env.DATABASE_URL?.trim() ??
  "postgresql://build:build@127.0.0.1:5432/immaginia";

const sql = neon(connectionString);
export const db = drizzle(sql);
