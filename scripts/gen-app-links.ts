// ─────────────────────────────────────────────────────────────────────────────
// FILE DEI LINK UNIVERSALI (25/7) — Uso: npx tsx scripts/gen-app-links.ts
//
// Genera `apple-app-site-association` (iOS) e `assetlinks.json` (Android)
// partendo dalla STESSA lista di percorsi che l'app usa davvero
// (`UNIVERSAL_LINK_PATHS` in src/lib/deep-links.ts). Se i due file e il
// comportamento dell'app divergono, il link si apre nel browser e nessuno
// capisce perché: qui non possono divergere, sono la stessa fonte.
//
// Senza le identità reali (Team ID Apple, impronta SHA-256 della firma
// Android) i file NON vengono pubblicati in `public/.well-known/`: restano
// modelli in `mobile/well-known/`. Un `apple-app-site-association` con un Team
// ID finto servito in produzione è peggio che assente — iOS lo scarica, lo
// mette in cache e il collegamento resta rotto per giorni.
//
// Variabili d'ambiente attese (quando gli account esisteranno):
//   APPLE_TEAM_ID=ABCDE12345
//   APPLE_BUNDLE_ID=com.immaginia.app
//   ANDROID_PACKAGE=com.immaginia.app
//   ANDROID_SHA256=AA:BB:CC:…  (impronta del certificato di firma)
// ─────────────────────────────────────────────────────────────────────────────
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { UNIVERSAL_LINK_PATHS } from "../src/lib/deep-links";

const teamId = process.env.APPLE_TEAM_ID ?? "";
const bundleId = process.env.APPLE_BUNDLE_ID ?? "com.immaginia.app";
const androidPackage = process.env.ANDROID_PACKAGE ?? "com.immaginia.app";
const sha256 = process.env.ANDROID_SHA256 ?? "";

const paths = [...UNIVERSAL_LINK_PATHS];

const aasa = {
  applinks: {
    details: [
      {
        appIDs: [`${teamId || "<TEAM_ID>"}.${bundleId}`],
        components: paths.map((path) => ({ "/": path, comment: `apre ${path} nell'app` })),
      },
    ],
  },
  // Presente per completezza: senza queste due sezioni iOS non attiva né la
  // condivisione della password né gli handoff.
  webcredentials: { apps: [`${teamId || "<TEAM_ID>"}.${bundleId}`] },
};

const assetlinks = [
  {
    relation: ["delegate_permission/common.handle_all_urls"],
    target: {
      namespace: "android_app",
      package_name: androidPackage,
      sha256_cert_fingerprints: [sha256 || "<SHA256_FINGERPRINT>"],
    },
  },
];

const ready = Boolean(teamId && sha256);
const outDir = ready ? join("public", ".well-known") : join("mobile", "well-known");
mkdirSync(outDir, { recursive: true });

// L'AASA si serve SENZA estensione e come application/json.
writeFileSync(join(outDir, "apple-app-site-association"), JSON.stringify(aasa, null, 2));
writeFileSync(join(outDir, "assetlinks.json"), JSON.stringify(assetlinks, null, 2));

console.log(`Scritti in ${outDir}: apple-app-site-association, assetlinks.json`);
console.log(`Percorsi coperti: ${paths.length}`);
if (!ready) {
  const missing = [!teamId && "APPLE_TEAM_ID", !sha256 && "ANDROID_SHA256"].filter(Boolean);
  console.log(
    `\n⚠ Modelli, non file da pubblicare: manca ${missing.join(" e ")}.\n` +
      "  Quando avrai gli account, rilancia con le variabili impostate: i file\n" +
      "  finiranno in public/.well-known/ e saranno serviti dal sito.",
  );
}
