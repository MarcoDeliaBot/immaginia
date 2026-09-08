// ─────────────────────────────────────────────────────────────────────────────
// SALVATAGGIO AFFIDABILE — le controprove della voce 146
//
// ── CHE COSA SI PROVA (e perché non bastano le unitarie) ──
// L'unitaria sa che una mutazione con stato 500 fallisce; non sa che la barra
// mostra davvero «Riprova» e non un muro, che cliccarla spedisce UNA PATCH e
// non tre, che il lavoro resta nel browser mentre la rete è giù, e che
// ricaricando torna il JSON che il server ha CONFERMATO — non l'ultimo che il
// client credeva di aver spedito. Quello si misura qui, con la rete in mano.
//
// ── I SETTE SCENARI ──
// 1. percorso felice: un clic su «Salva ora» = UNA PATCH col lavoro dentro;
// 2. ricarica: torna il JSON confermato;
// 3. menu File: «Salva ora» e la copia completa ci sono, e il JSON si scarica;
// 4-8. cinque guasti (rete caduta, 401, 409, 413, 500): l'errore si Vede con
//      «Riprova» e la copia offline, il lavoro non si perde (undo e titolo
//      restano), e dopo il ritento l'errore SPARISCE con UNA sola richiesta.
//      Il 409 non è nemmeno un guasto: l'editor si ripara da solo e la prova
//      lo pretende.
//
// ── NIENTE PAROLE TRADOTTE ──
// Solo `data-testid`: il testo dei pulsanti cambia con la lingua.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const b = await chromium.launch(launchOptions);
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };
const dormi = (ms) => new Promise((r) => setTimeout(r, ms));

const PROGETTO = {
  id: "salva-146",
  name: "Salva 146",
  json: "",
  width: 1080,
  height: 1080,
  userId: "e2e",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-27T00:00:00.000Z",
  updatedAt: "2026-08-27T00:00:00.000Z",
};

const senzaOnboarding = (contesto) =>
  contesto.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  });

/**
 * Apre l'editor su un progetto finto. `modalita` comanda SOLE le PATCH di
 * salvataggio (quelle con `json` nel corpo — le altre, tipo il cursore del
 * sondaggio, non c'entrano con questa voce):
 *  - "ok"     → 200 con updatedAt (la conferma del server);
 *  - "rete"   → la connessione si spezza (abort): fetch rifiuta;
 *  - un numero → quello status HTTP (401, 409, 413, 500).
 */
const apriEditor = async (modalitaIniziale = "ok") => {
  const contesto = await b.newContext({ acceptDownloads: true });
  await senzaOnboarding(contesto);
  const p = await contesto.newPage();
  const stato = {
    modalita: modalitaIniziale,
    patch: [],        // { corpo } di ogni PATCH DI SALVATAGGIO ricevuta
    salvate: 0,       // quante PATCH di salvataggio sono andate a buon fine
    ultimoJson: "",   // l'ultimo json che il server ha ACCETTATO
  };

  await p.route("**/api/projects/salva-146**", async (route) => {
    const richiesta = route.request();
    if (richiesta.method() === "PATCH") {
      let corpo = {};
      try { corpo = JSON.parse(richiesta.postData() || "{}"); } catch {}
      if (typeof corpo.json !== "string") {
        // Cursore/presenze del sondaggio: non è un salvataggio, non si conta.
        return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
      }
      stato.patch.push(corpo);
      const m = stato.modalita;
      if (m === "rete") return route.abort("connectionreset");
      // Il 409 si RISOLVE: se il ritentativo arriva con il riferimento che il
      // server ha consegnato (`attesoUpdatedAt`, qui viaggia in millisecondi),
      // un server vero conferma — e' esattamente il secondo giro dell'editor.
      // Il mock lo emula, altrimenti starebbe finto anche nel passo provato.
      if (m !== "ok" && !(m === 409 && corpo.attesoUpdatedAt != null)) {
        return route.fulfill({
          status: m,
          contentType: "application/json",
          body: JSON.stringify(m === 409 ? { updatedAt: "2030-01-01T00:00:00.900Z" } : { error: "ko" }),
        });
      }
      stato.salvate += 1;
      stato.ultimoJson = corpo.json;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: "2030-01-01T00:00:00.500Z" } }),
      });
    }
    // GET (apertura e ricarica): torna l'ULTIMO json confermato, che è
    // esattamente la promessa della voce — ricaricando non torna ciò che il
    // client credeva, torna ciò che il server ha davvero.
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { ...PROGETTO, json: stato.ultimoJson } }),
    });
  });

  await p.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await p.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await p.route("**/api/activity**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

  await p.goto(`${BASE_URL}/editor/salva-146`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await p.waitForSelector('[data-testid="editor-back-dashboard-wordmark"]', { timeout: 20_000 });
  return { p, contesto, stato };
};

const sporca = async (p, testo) => {
  await p.evaluate((t) => window.__ed.addText(t), testo);
  await dormi(150);
};

const erroreVisibile = (p) => p.locator('[data-testid="navbar-save-error"]').isVisible();
const aspettaErrore = async (p) => {
  try {
    await p.waitForSelector('[data-testid="navbar-save-error"]', { timeout: 8_000 });
    return true;
  } catch { return false; }
};
const aspettaNienteErrore = async (p) => {
  const scadenza = Date.now() + 10_000;
  while (Date.now() < scadenza) {
    if (!(await erroreVisibile(p))) return true;
    await dormi(150);
  }
  return false;
};

// ── 1. PERCORSO FELICE ─────────────────────────────────────────────────────
{
  const { p, contesto, stato } = await apriEditor("ok");
  await sporca(p, "prova 146");
  await dormi(700); // l'autosalvataggio dei 500 ms scatta QUI: la misura dopo e' pulita
  const prima = stato.patch.length;
  const confermePrima = stato.salvate;
  await p.locator('[data-testid="navbar-save-now"]').click();
  const scadenza = Date.now() + 10_000;
  while (stato.patch.length === prima && Date.now() < scadenza) await dormi(120);
  await dormi(1_000); // una richiesta in piu' qui sarebbe un difetto: si guarda
  check(stato.patch.length === prima + 1, `un clic = UNA PATCH (${stato.patch.length - prima})`);
  check(stato.patch[stato.patch.length - 1]?.json?.includes("prova 146"), "la PATCH porta il lavoro");
  // L'autosalvataggio dei 500 ms ha gia' confermato prima del clic: quel che
  // conta e' che IL CLIC porti a una conferma, in piu' rispetto a prima.
  check(stato.salvate === confermePrima + 1, `il clic viene confermato (+${stato.salvate - confermePrima})`);
  check(!(await erroreVisibile(p)), "nessun falso errore a percorso felice");
  const titolo = await p.locator('[data-testid="navbar-save-icon"]').getAttribute("title");
  // ⚠️ NON si fissa «01:00»: il fuso e la lingua del browser cambiano da
  // macchina a macchina (nello staging USA la stessa ora si legge «12:00 AM»).
  // Ci che conta e' che il titolo contenga l'ora formattata NELLO STESSO
  // ambiente per l'istante che IL SERVER ha confermato (00:00:00.5 UTC).
  const oraAttesa = await p.evaluate(() =>
    new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" })
      .format(new Date("2030-01-01T00:00:00.500Z")),
  );
  check(Boolean(titolo) && (titolo ?? "").includes(oraAttesa), `l'ora mostrata e' quella CONFERMATA dal server (title="${titolo ?? ""}", atteso="${oraAttesa}")`);

  // ── 2. RICARICA: torna il JSON CONFERMATO ──
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  const testoATerra = await p.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => String(o.text ?? "").includes("prova 146")),
    undefined,
    { timeout: 20_000 },
  ).then(() => true).catch(() => false);
  check(testoATerra, "ricaricando torna il JSON confermato (il testo c'e')");

  // ── 3. MENU FILE: le stesse porte raggiungibili su telefono ──
  await p.locator('[data-testid="navbar-file"]').click();
  check(await p.locator('[data-testid="navbar-menu-save-now"]').isVisible(), "«Salva ora» e' nel menu File");
  check(await p.locator('[data-testid="navbar-menu-save-offline"]').isVisible(), "la copia completa e' nel menu File");
  const promessaFile = p.waitForEvent("download", { timeout: 15_000 });
  await p.locator('[data-testid="navbar-menu-save-offline"]').click();
  const file = await promessaFile.catch(() => null);
  check(Boolean(file) && (file.suggestedFilename() ?? "").endsWith(".json"), `il menu scarica un file JSON (${file ? file.suggestedFilename() : "niente"})`);
  await p.keyboard.press("Escape");
  await contesto.close();
}

// ── 4-8. I CINQUE GUASTI ───────────────────────────────────────────────────
// Il guasto lo incontra l'AUTOSALVATAGGIO (500 ms dopo la modifica): e' la
// strada vera, non un esercizio da laboratorio. La barra deve mostrare
// l'errore, il lavoro deve restare, e «Riprova» con la rete tornata deve
// chiudere la partita con UNA richiesta.
const GUASTI = [
  { nome: "rete caduta", modalita: "rete", autoRipara: false },
  { nome: "401", modalita: 401, autoRipara: false },
  { nome: "409 (conflitto: si auto-ripara)", modalita: 409, autoRipara: true },
  { nome: "413 (payload)", modalita: 413, autoRipara: false },
  { nome: "500", modalita: 500, autoRipara: false },
];

for (const guasto of GUASTI) {
  const { p, contesto, stato } = await apriEditor(guasto.modalita);
  await sporca(p, "lavoro " + guasto.nome);

  if (guasto.autoRipara) {
    // Il 409 non è un muro: l'editor riparte con il riferimento aggiornato
    // e spedisce di nuovo DA SOLO. L'errore può lampeggiare, ma la parola
    // finale deve essere la conferma.
    const scadenza = Date.now() + 15_000;
    while (stato.salvate === 0 && Date.now() < scadenza) await dormi(120);
    check(stato.salvate >= 1, `409: l'editor si auto-ripara (${stato.patch.length} PATCH, ${stato.salvate} conferme)`);
    check(await aspettaNienteErrore(p), "409: nessun errore lasciato a schermo");
    check(stato.patch[stato.patch.length - 1]?.json?.includes("lavoro 409"), "409: il lavoro e' arrivato al server");
  } else {
    check(await aspettaErrore(p), `${guasto.nome}: l'errore si VEDE, non viene nascosto`);
    check(await p.locator('[data-testid="navbar-save-retry"]').isVisible(), `${guasto.nome}: c'e' «Riprova»`);
    check(await p.locator('[data-testid="navbar-save-offline"]').isVisible(), `${guasto.nome}: c'e' la copia offline`);
    check(stato.patch.length === 1, `${guasto.nome}: una modifica = UNA PATCH anche se fallisce (${stato.patch.length})`);
    check(stato.patch[0]?.json?.includes("lavoro " + guasto.nome), `${guasto.nome}: il lavoro resta nella PATCH`);
    // Il fallimento non perde niente: undo ancora vivo e titolo al suo posto.
    const undoVivo = await p.evaluate(() => window.__ed.canUndo() === true);
    check(undoVivo, `${guasto.nome}: l'undo non si perde`);
    const titolo = await p.locator('[data-testid="editor-navbar"] input:not([type="file"])').inputValue();
    check(titolo === PROGETTO.name, `${guasto.nome}: il titolo resta («${titolo}»)`);

    // La rete torna, si clicca Riprova: UNA nuova PATCH, e l'errore SPARISCE.
    stato.modalita = "ok";
    const primaDiRiprova = stato.patch.length;
    await p.locator('[data-testid="navbar-save-retry"]').click();
    const scadenza = Date.now() + 15_000;
    while (stato.patch.length === primaDiRiprova && Date.now() < scadenza) await dormi(120);
    await dormi(1_000); // una raffica qui sarebbe un difetto: si guarda
    const riparate = stato.patch.length - primaDiRiprova;
    check(riparate === 1, `${guasto.nome}: Riprova spedisce UNA richiesta (${riparate})`);
    check(stato.salvate >= 1, `${guasto.nome}: dopo Riprova il server conferma`);
    check(await aspettaNienteErrore(p), `${guasto.nome}: il successo rimuove l'errore`);
  }
  await contesto.close();
}

await b.close();
console.log(ok ? "\nTUTTE VERDI · smoke-salvataggio-146" : "\nROSSE PRESENTI · smoke-salvataggio-146");
process.exit(ok ? 0 : 1);
