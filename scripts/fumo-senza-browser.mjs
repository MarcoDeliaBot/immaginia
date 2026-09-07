#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// IL FUMO SENZA BROWSER (voce 68 — incarico 170).
//
// Un esecutore deve sapere IN POCI SECONDI: le variabili obbligatorie ci sono?
// il database risponde? il server (se dichiarato) è vivo? — senza Playwright,
// senza axe, senza browser nemmeno headless. Solo fetch e node:test/assert.
//
// Non sostituisce le suite e2e: è il livello PRIMA di quelle.
//
// ── COSA GUARDA ──
// 1. Le variabili OBBLIGATORIE (classe «obbligatoria» in src/lib/ambiente.ts —
//    la stessa fonte del pannello): mancanti riportate PER NOME.
// 2. Se `DATABASE_URL` c'è, una query minima di LETTURA (SELECT 1) col driver
//    di produzione via HTTP — niente scritture, niente tabelle nuove.
// 3. Se un URL base è dichiarato (BASE_URL/E2E_BASE_URL, la convenzione di
//    e2e-base.mjs), UNA fetch a `/api/health` (la rotta esiste: health.ts —
//    «sei vivo?», non costa query) e si verifica lo status.
// ── L'USCITA ── 0 se tutto ciò che è stato tentato ha passato; 1 con un
// messaggio leggibile per ogni difetto. Ciò che non è configurato (base URL
// assente) si SALTA dichiarandolo: non è un difetto.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";

/** Le obbligatorie, copiate dalla classe «obbligatoria» di ambiente.ts (5/9).
 *  Se ambiente.ts cambia la lista, questo script NON la vede: la fonte viva
 *  è lì — qui c'è la copia che il fumo usa per non importare l'app intera. */
const OBBLIGATORIE = ["DATABASE_URL", "AUTH_SECRET", "NEXT_PUBLIC_APP_URL"];

const BASE_URL =
  process.env.FUMO_BASE_URL ??
  process.env.BASE_URL ??
  process.env.E2E_BASE_URL ??
  null;

const mancanti = OBBLIGATORIE.filter((nome) => !(process.env[nome] ?? "").trim());
const difetti = [];

console.log("── fumo senza browser ─────────────────────────────");

// 1. le obbligatorie
if (mancanti.length) {
  difetti.push(`variabili obbligatorie mancanti: ${mancanti.join(", ")}`);
  for (const nome of mancanti) console.log(`  ✗ ${nome}: MANCA`);
} else {
  for (const nome of OBBLIGATORIE) console.log(`  ✓ ${nome}: presente`);
}

// 2. il database, solo se configurato: una query minima di lettura
if (mancanti.includes("DATABASE_URL")) {
  console.log("  – database: salto (DATABASE_URL non configurato in questo ambiente)");
} else {
  const incominciato = Date.now();
  try {
    // Il driver di produzione (neon-http) parla HTTPS: l'endpoint si costruisce
    // dall'HOST del DATABASE_URL (le credenziali viaggiano SOLO
    // nell'intestazione Neon-Connection-String, mai nell'URL). SELECT 1:
    // lettura pura, niente scritture. Un Postgres binario locale non parla
    // questo protocollo: il fumo lo segnala onesto («non risponde»).
    const indirizzo = new URL(process.env.DATABASE_URL);
    const endpoint = `https://${indirizzo.host}${indirizzo.pathname.replace(/\/$/, "")}`;
    const risposta = await fetch(endpoint, {
      method: "POST",
      headers: {
        "neon-connection-string": process.env.DATABASE_URL,
        "content-type": "application/json",
      },
      body: JSON.stringify({ query: "SELECT 1" }),
      signal: AbortSignal.timeout(2_000),
    });
    if (!risposta.ok) throw new Error(`HTTP ${risposta.status}`);
    const durata = Date.now() - incominciato;
    console.log(`  ✓ database: risponde (SELECT 1 in ${durata} ms)`);
  } catch (errore) {
    const motivo = errore?.name === "TimeoutError" ? "timeout 3 s" : (errore?.message ?? "sconosciuto");
    difetti.push(`il database non risponde: ${motivo}`);
    console.log(`  ✗ database: ${motivo}`);
  }
}

// 3. il server, solo se un URL base è dichiarato
if (BASE_URL) {
  const incominciato = Date.now();
  try {
    const risposta = await fetch(`${BASE_URL.replace(/\/$/, "")}/api/health`, {
      signal: AbortSignal.timeout(2_000),
    });
    const durata = Date.now() - incominciato;
    if (risposta.status >= 500) {
      difetti.push(`il server su ${BASE_URL} risponde ${risposta.status} a /api/health`);
      console.log(`  ✗ ${BASE_URL}/api/health → ${risposta.status}`);
    } else {
      console.log(`  ✓ ${BASE_URL}/api/health → ${risposta.status} (${durata} ms)`);
    }
  } catch (errore) {
    const motivo = errore?.cause?.code ?? errore?.message ?? "sconosciuto";
    difetti.push(`il server su ${BASE_URL} non risponde: ${motivo}`);
    console.log(`  ✗ ${BASE_URL}/api/health → non raggiungibile (${motivo})`);
  }
}

// ── il verdetto ──
console.log("");
if (difetti.length) {
  console.error(`✗ FUMO ROSSO — ${difetti.length} difetti:`);
  for (const d of difetti) console.error(`  ✗ ${d}`);
  process.exit(1);
}
console.log("✓ FUMO VERDE — variabili, database e server (dove dichiarati) rispondono.");
