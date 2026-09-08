import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// P10/194: la CLI storica non conosce le basi adottate. Il rifiuto precede
// anche la lettura delle credenziali; generate rimane una misura locale.
if (process.argv.slice(2).some((arg) => arg === "migrate" || arg === "push")) {
  throw new Error("194: usa npm run db:migra; migrate/push diretti non riconoscono la base adottata.");
}

config({ path: ".env.local" });

export default defineConfig({
  schema: "./src/db/schema.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
  verbose: true,
  strict: true,
});
