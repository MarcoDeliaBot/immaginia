import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

// ─────────────────────────────────────────────────────────────────────────────
// IL 409 «PIANO-ASSEGNATO» (incarico 151 — 121-bis)
//
// Chi ha un piano assegnato a mano (voce 66) non ha riga di abbonamento: il
// pulsante di fatturazione gli dava 404 generico. La cura: prima del 404, la
// rotta chiede alle ASSEGNAZIONI (assegna-piano, voce 66) e se c'è un piano
// risponde 409 `piano-assegnato` SENZA toccare Stripe.
//
// ⚠️ Perché STRUTTURALE: le prove a comportamento della rotta chiedono il
// database vero (neon-http) o i mock di modulo (chiave npm fuori territorio).
// Le ancore qui sotto sono rompibili a mano — e la controprova della ricevuta
// le ha romperte davvero (tolta la lettura dell'assegnazione → rossa col nome).
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const leggi = (rel: string) =>
  readFileSync(join(QUI, "..", rel), "utf8").replace(/\r\n/g, "\n");

test("la rotta /billing distingue l'assegnato prima del 404, senza Stripe", () => {
  const rotta = leggi("src/app/api/[[...route]]/subscriptions.ts");
  const punto = rotta.indexOf("No subscription found");
  assert.ok(punto >= 0, "il 404 di prima è sparito: il contratto (a) è cambiato");
  const prima = rotta.slice(0, punto);
  assert.match(
    prima,
    /assegnazioniCorrenti\(\[auth\.token\.id\]\)/,
    "manca la lettura delle assegnazioni sul percorso del 404",
  );
  assert.match(rotta, /piano-assegnato/, "manca il codice del 409");
  // l'utente non scrive niente: il piano lo dice l'ufficio
  assert.ok(!/userId\s*:/.test(rotta.slice(punto - 400, punto)), "un userId arriva dal corpo?");
});

test("il client: il 409 diventa un testo, non un toast d'errore", () => {
  const hook = leggi("src/features/subscriptions/api/use-billing.ts");
  assert.match(hook, /piano-assegnato/, "l'hook non riconosce il 409");
  assert.match(hook, /pianoAssegnato/, "l'hook non espone lo stato al componente");
  const pagina = leggi("src/app/(dashboard)/account/page.tsx");
  assert.match(pagina, /piano-assegnato-nota/, "manca la nota visibile in Account");
  assert.match(pagina, /account\.pianoAssegnato/, "manca la chiave del testo");
});

test("la chiave esiste in tutte le 36 lingue", () => {
  // ⚠️ `en.ts` NON è una lingua: è la fonte inglese. Dal 12/9 (lettera 263)
  // `account.pianoAssegnato` vive nel pezzo `en-dashboard.ts` e le 36
  // traduzioni continuano a portarla tutte: il filtro esclude la fonte.
  const dizionari = readdirSync(join(QUI, "../src/lib/i18n")).filter((f) => /^[a-z]{2}\.ts$/.test(f) && f !== "en.ts");
  assert.ok(dizionari.length >= 35, `dizionari attesi ≥35 (36 meno la fonte en.ts), trovati ${dizionari.length}`);
  const senza = dizionari.filter((f) => !leggi(`src/lib/i18n/${f}`).includes("account.pianoAssegnato"));
  assert.deepEqual(senza, [], `chiave mancante in: ${senza.join(", ")}`);
  // La copia inglese esiste ancora, nel suo pezzo.
  assert.ok(leggi("src/lib/i18n/en-dashboard.ts").includes("account.pianoAssegnato"), "manca la chiave inglese nel pezzo");
});
