// ─────────────────────────────────────────────────────────────────────────────
// GOOGLE ANALYTICS NEL PANNELLO: LA SCHERMATA CHE DECIDE DOVE FINISCONO I DATI
// DI NAVIGAZIONE DI TUTTI — e che fino al 9/8 non guardava nessuno.
//
// ── PERCHE' NASCE ──
// Cercato il 9/8: `misura-ga-id` non compariva in **nessun** file di `e2e/`. Una
// schermata da cui si sceglie la proprieta' che riceve i dati di chi visita il
// sito, e nessuna prova in browser. Il difetto che si e' visto lo stesso giorno
// e' esattamente quello che una prova avrebbe preso: il pannello mostrava solo
// il valore SALVATO, quindi campo vuoto sia con la misurazione spenta sia con la
// misurazione accesa sull'identificativo predefinito — e in produzione era il
// secondo caso. Chi apriva quella schermata leggeva «vuoto» sopra la frase
// «Vuoto = misurazione spenta» e concludeva il contrario del vero.
//
// ── LA FORMA DELLE PROVE ──
// Il pannello non calcola niente: **legge** una risposta e la disegna. Quindi
// qui si cambia la risposta e si guarda che cosa scrive, nei tre casi che
// esistono davvero (predefinito / scelto nel pannello / spento). Il primo e' il
// controllo negativo del difetto: con il pannello di ieri quell'asserzione e'
// rossa, perche' la riga non c'era proprio.
//
// ── E IL GIRO COMPLETO ──
// L'ultima prova non guarda un testo: **salva** e pretende che il pannello
// rilegga dal server (`salvato` e `configurato` sono due cose diverse — lezione
// dell'SMTP, 26/7) e che la riga cambi di conseguenza.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

/** La risposta che il server dara' alla prossima lettura: la cambiano le prove. */
let misura = {
  ok: true,
  gaId: "",
  maiImpostato: true,
  inUso: "G-3MP3BQ7QTF",
  origine: "predefinito",
};
/** Quante volte il pannello ha letto, e che cosa ha spedito salvando. */
let letture = 0;
let salvato = null;

await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }));
await pg.route("**/api/subscriptions/**", json({ data: null }));

// Un solo gestore con un `if` dentro, come nelle altre suite del pannello: fra
// glob che si sovrappongono la precedenza non e' quella che sembra.
await pg.route("**/api/admin/**", (r) => {
  const url = r.request().url();
  const post = r.request().method() === "POST";

  if (url.includes("/api/admin/whoami"))
    return json({ ok: true, loggedIn: true, email: "marco.delia@gmail.com", role: "superuser", hasValidKey: false })(r);
  if (url.includes("/api/admin/me"))
    return json({ ok: true, role: "superuser", email: "marco.delia@gmail.com" })(r);
  if (url.includes("/api/admin/misura")) {
    if (post) {
      salvato = r.request().postDataJSON()?.gaId ?? null;
      return json({
        ok: true,
        gaId: salvato,
        nota: salvato
          ? "Salvato. Sul sito diventa effettivo entro cinque minuti."
          : "Misurazione spenta. Entro cinque minuti nessuna pagina caricherà più Google Analytics.",
      })(r);
    }
    letture += 1;
    return json(misura)(r);
  }
  return json({ ok: true, data: [], list: [], perDay: [] })(r);
});

/**
 * Apre `/admin`, apre il blocco di Analytics e torna il testo della riga.
 *
 * ⚠️ L'attesa e' avvolta apposta: collaudando questa suite contro il pannello
 * del giorno prima — quello senza la riga — usciva un `TimeoutError` grezzo e
 * il riepilogo finale non veniva nemmeno stampato. Rossa lo era, ma chi legge
 * un registro di CI merita di sapere CHE COSA manca, non solo quale selettore
 * non e' comparso.
 */
const apriPannello = async () => {
  await pg.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await apriBlocco(pg, "admin-misura", 30_000);
  try {
    await pg.waitForSelector('[data-testid="misura-in-uso"]', { timeout: 15_000 });
  } catch {
    check(
      false,
      "la schermata NON dice quale identificativo e' in uso: la riga «In uso adesso» non c'e' (e senza, un campo vuoto puo' voler dire due cose opposte)",
    );
    return "";
  }
  return (await pg.locator('[data-testid="misura-in-uso"]').innerText()).replace(/\s+/g, " ").trim();
};

try {
  // ═══ 1 · IL CASO CHE HA FATTO NASCERE QUESTA PROVA ════════════════════════
  // Nessuno ha mai salvato niente: il campo e' vuoto, ma il sito MISURA
  // sull'identificativo predefinito. Il pannello deve dirlo.
  const riga1 = await apriPannello();
  check(
    riga1.includes("G-3MP3BQ7QTF"),
    `col campo vuoto la schermata dice comunque quale identificativo e' in uso (${riga1.slice(0, 80)})`,
  );
  check(
    /predefinito/i.test(riga1),
    "e dice da dove viene: predefinito scritto nel codice",
  );
  const campo1 = await pg.inputValue('[data-testid="misura-ga-id"]');
  check(
    campo1 === "",
    `il campo resta vuoto — ed e' proprio per questo che la riga serve (campo: «${campo1}»)`,
  );

  // ═══ 2 · SCELTO NEL PANNELLO ══════════════════════════════════════════════
  misura = { ok: true, gaId: "G-TEST123456", maiImpostato: false, inUso: "G-TEST123456", origine: "pannello" };
  const riga2 = await apriPannello();
  check(
    riga2.includes("G-TEST123456") && /pannello/i.test(riga2),
    `quando l'ha scelto Marco, la riga lo dice (${riga2.slice(0, 80)})`,
  );
  check(
    (await pg.inputValue('[data-testid="misura-ga-id"]')) === "G-TEST123456",
    "e il campo mostra lo stesso identificativo",
  );

  // ═══ 3 · SPENTA DAVVERO ═══════════════════════════════════════════════════
  // `""` con `maiImpostato: false` e' l'unico caso in cui la misurazione e'
  // spenta. Senza questa prova, la riga potrebbe dire «in uso» sempre.
  misura = { ok: true, gaId: "", maiImpostato: false, inUso: "", origine: "pannello" };
  const riga3 = await apriPannello();
  check(
    /nessuna misurazione/i.test(riga3) && !riga3.includes("G-"),
    `quando e' spenta davvero, la riga lo dice e non nomina nessun identificativo (${riga3.slice(0, 80)})`,
  );

  // ═══ 4 · LA FORMA SI CONTROLLA PRIMA DI SALVARE ═══════════════════════════
  // Un identificativo sbagliato non da' nessun errore visibile: il tag si
  // carica, i dati partono e non arrivano da nessuna parte. Ci si accorge
  // settimane dopo, davanti a un cruscotto vuoto.
  await pg.fill('[data-testid="misura-ga-id"]', "pippo");
  await pg.waitForSelector('[data-testid="misura-forma"]', { timeout: 5_000 });
  check(true, "una forma sbagliata viene segnalata mentre si scrive");
  check(
    await pg.locator('[data-testid="misura-salva"]').isDisabled(),
    "e il pulsante Salva non si puo' premere",
  );

  // ═══ 5 · IL GIRO COMPLETO: SALVA, RILEGGE, E LA RIGA CAMBIA ═══════════════
  await pg.fill('[data-testid="misura-ga-id"]', "G-NUOVO12345");
  check(
    !(await pg.locator('[data-testid="misura-salva"]').isDisabled()),
    "con una forma valida il pulsante torna premibile",
  );
  const primaDelSalva = letture;
  // La risposta che il server dara' alla RILETTURA dopo il salvataggio.
  misura = { ok: true, gaId: "G-NUOVO12345", maiImpostato: false, inUso: "G-NUOVO12345", origine: "pannello" };
  await pg.click('[data-testid="misura-salva"]');
  await pg.waitForSelector('[data-testid="misura-esito"]', { timeout: 10_000 });
  check(salvato === "G-NUOVO12345", `il pannello spedisce l'identificativo scritto (${salvato})`);
  check(letture > primaDelSalva, "e rilegge dal server invece di fidarsi di se stesso");
  const riga5 = (await pg.locator('[data-testid="misura-in-uso"]').innerText()).replace(/\s+/g, " ");
  check(
    riga5.includes("G-NUOVO12345"),
    `dopo il salvataggio la riga mostra il nuovo identificativo (${riga5.slice(0, 70)})`,
  );
  const esito = await pg.locator('[data-testid="misura-esito"]').innerText();
  check(
    /cinque minuti/i.test(esito),
    `l'esito dice anche quanto ci mette il sito a cambiare (${esito.slice(0, 70)})`,
  );

  check(errori.length === 0, `nessun errore di pagina (${errori.join(" · ") || "nessuno"})`);
} finally {
  await browser.close();
}

console.log(`\n${fallite.length ? "✗" : "✓"} misura GA: ${fallite.length ? `${fallite.length} FALLITI` : "tutto ok"}`);
if (fallite.length) {
  console.error(fallite.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
