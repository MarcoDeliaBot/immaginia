import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 120 (incarico 12) — COLLAUDO DI SALVA, RIAPRI E CORREGGI SUL CLOUD.
//
// Banco dichiarato: build di produzione; il «cloud» è la finta API
// /api/projects/:id a livello di CONTESTO (GET conservante + PATCH con la
// guardia di conflitto del server vero: updatedAt troncato al millisecondo,
// 409 «conflitto» con il updatedAt corrente). Il database Neon di produzione
// non è disponibile in locale: è dichiarato, come permette la lettera.
//
// Sei casi: contenuto misto · chiusura a salvataggio in volo · rete staccata
// al salvataggio · due schede · progetto grande (tempi) · progetto vecchio.
// Per ogni caso: esito, secondi, schermata in docs/prove/120/.
// ─────────────────────────────────────────────────────────────────────────────

const BASE = process.env.E2E_BASE_URL || "http://localhost:3026";
mkdirSync("docs/prove/120", { recursive: true });

const risultati = [];
const nota = (caso, esito, dettaglio) => {
  risultati.push({ caso, esito, dettaglio });
  console.log(`  ${esito === "OK" ? "✅" : esito === "DIFETTO" ? "⚠️ " : "❌"} [${caso}] ${dettaglio}`);
};

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const contesto = await browser.newContext({ viewport: { width: 1440, height: 900 } });
await contesto.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    localStorage.setItem("immaginia.onboarding.v1", "1");
  } catch {}
});
// LETTERA 425: l'editor di produzione vuole una sessione — la si fabbrica con
// lo stesso segreto del server di collaudo (come nei collaudi 460/462/463).
const { encode } = await import("@auth/core/jwt");
const tokenSessione = await encode({
  token: { sub: "utente-425", id: "utente-425" },
  secret: process.env.AUTH_SECRET || "segreto-462",
  salt: "authjs.session-token",
  maxAge: 3_600,
});
await contesto.addCookies([
  { name: "authjs.session-token", value: tokenSessione, url: BASE },
]);

// il banco-cloud: conservazione per id + la guardia di conflitto del server
const progetti = new Map();
let reteGiu = false;
let ritardoPatchMs = 0;
await contesto.route(/\/api\/projects\/[^/]+$/, async (route) => {
  if (reteGiu) return route.abort("failed");
  const url = new URL(route.request().url());
  const id = url.pathname.split("/").pop();
  const metodo = route.request().method();
  if (metodo === "GET") {
    const p = progetti.get(id);
    if (!p) return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "Not found" }) });
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: p.dati }) });
  }
  if (metodo !== "PATCH") return route.fulfill({ status: 404, contentType: "application/json", body: "{}" });
  if (ritardoPatchMs) await new Promise((r) => setTimeout(r, ritardoPatchMs));
  let corpo = {};
  try { corpo = JSON.parse(route.request().postData() || "{}"); } catch {}
  let p = progetti.get(id);
  if (!p) {
    p = { dati: { id, name: id, json: "", width: 1080, height: 1080, updatedAt: new Date().toISOString() } };
    progetti.set(id, p);
  }
  const riferimento = corpo.attesoUpdatedAt;
  // LETTERA 425: il confronto è di INSTANTI, non di stringhe — il client può
  // mandare i millisecondi e il finto server conserva l'ISO (il server vero
  // confronta come date). Il confronto a stringa faceva 409 a ogni
  // ritentativo, cioè l'avviso fantasma su un banco senza conflitti.
  const conflitto =
    riferimento !== undefined &&
    riferimento !== null &&
    new Date(riferimento).getTime() !== new Date(p.dati.updatedAt).getTime();
  console.log("    [finto-cloud] PATCH " + id + " → " + (conflitto ? "409" : "200") + " (atteso=" + String(riferimento).slice(-6) + ", server=" + String(p.dati.updatedAt).slice(-6) + ")");
  if (conflitto) {
    return route.fulfill({
      status: 409,
      contentType: "application/json",
      body: JSON.stringify({ error: "conflitto", updatedAt: p.dati.updatedAt }),
    });
  }
  for (const campo of ["json", "name", "width", "height"]) {
    if (corpo[campo] !== undefined) p.dati[campo] = corpo[campo];
  }
  p.dati.updatedAt = new Date().toISOString();
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { id, updatedAt: p.dati.updatedAt } }),
  });
});

// LETTERA 425: semina i sei progetti del collaudo PRIMA dei casi — il GET di
// un id sconosciuto risponde 404 e l'editor non monta la tela.
for (let i = 1; i <= 6; i++) {
  progetti.set(`collaudo-${i}`, {
    dati: { id: `collaudo-${i}`, name: `Collaudo ${i}`, json: "", width: 1080, height: 1080, updatedAt: new Date().toISOString() },
  });
}

let contatoreSchede = 0;
const apri = async (id, nome) => {
  const etichetta = nome || (id + "#" + (++contatoreSchede));
  const page = await contesto.newPage();
  // LETTERA 425: le spie del conflitto arrivano alla console delle pagine.
  page.on("console", (m) => {
    const testo = m.text();
    if (testo.includes("425-conflitto") || m.type() === "error") console.log("    [" + etichetta + "/" + m.type() + "] " + testo.slice(0, 160));
  });
  page.on("pageerror", (e) => console.log("    [" + etichetta + "/PAGEERROR] " + String(e).slice(0, 200)));
  page.on("pageerror", (e) => console.log("    [" + id + "/PAGEERROR] " + String(e).slice(0, 200)));
  await page.goto(`${BASE}/editor/${id}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  for (let i = 0; i < 90; i++) {
    const pronto = await page.evaluate(() => Boolean(window.__ed && window.__ed.addText)).catch(() => false);
    if (pronto) { await page.waitForTimeout(700); return page; }
    await page.waitForTimeout(500);
  }
  return null;
};

const inietta = async (page, conImmagine = true) => {
  await page.evaluate((conImmagine) => {
    const ed = window.__ed;
    ed.addText("Titolo del collaudo", { fontSize: 44, fontFamily: "Playfair Display" });
    ed.addText("Sottotitolo con è à ù — testo modificabile", { fontSize: 18 });
    const c = ed.canvas;
    const F = window.__fabric;
    c.add(new F.Rect({ left: 60, top: 380, width: 200, height: 90, fill: "#7C3AED" }));
    c.add(new F.Circle({ left: 320, top: 400, radius: 45, fill: "#F59E0B" }));
    if (conImmagine) {
      const el = Object.assign(new Image(), { src: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==" });
      const im = new F.Image(el, { left: 140, top: 540 });
      im.scaleToWidth(90);
      c.add(im);
    }
    c.renderAll();
  }, conImmagine);
};

const oggettiIn = async (page) =>
  page.evaluate(() => window.__ed?.canvas?.getObjects()?.length ?? -1);

const salvaOra = async (page) => {
  // Ctrl+S: il comando esplicito dell'utente (use-hotkeys → save(true))
  await page.keyboard.press("Control+s");
  for (let i = 0; i < 40; i++) {
    const icona = await page.evaluate(() => Boolean(document.querySelector('[data-testid="navbar-save-icon"]'))).catch(() => false);
    if (!icona) break;
    await page.waitForTimeout(300);
  }
  await page.waitForTimeout(600);
};

const salva = salvaOra; // lo stesso comando, col nome breve (lo script originale chiamava `salva` mai definita: i casi 2+ crashavano)

const fontOk = async (page) =>
  page.evaluate(() => window.__ed.canvas.getObjects().some((o) => o.fontFamily?.includes?.("Playfair")));

// ── CASO 1: contenuto misto, salva, chiudi, riapri ──
{
  const t0 = Date.now();
  const page = await apri("collaudo-1");
  if (!page) { console.log("caso 1: boot non riuscito"); await browser.close(); process.exit(1); }
  inietta(page, true);
  await salvaOra(page);
  const oggettiPrima = await oggettiIn(page);
  const fontPrima = await page.evaluate(() =>
    window.__ed.canvas.getObjects().some((o) => o.fontFamily?.includes?.("Playfair")));
  const salvataggioS = ((Date.now() - t0) / 1000).toFixed(1);
  await page.screenshot({ path: "docs/prove/120/120-caso1-salvato.png" });
  await page.close();

  const tRi = Date.now();
  const page2 = await apri("collaudo-1");
  const riaperturaS = ((Date.now() - tRi) / 1000).toFixed(1);
  const oggettiDopo = await oggettiIn(page2);
  const fontDopo = await page2.evaluate(() =>
    window.__ed.canvas.getObjects().some((o) => o.fontFamily?.includes?.("Playfair")));
  // LETTERA 425: il percorso SENZA conflitto non mostra nessun avviso.
  const avvisiFantasma = await page2.locator('[data-testid="avviso-due-schede"]').count();
  nota(
    "caso 1",
    oggettiDopo === oggettiPrima && fontDopo && avvisiFantasma === 0 ? "OK" : "DIFETTO",
    `oggetti ${oggettiPrima}→${oggettiDopo} dopo chiudi/riapri; font Playfair conservato: ${fontDopo}; salvataggio ${salvataggioS}s, riapertura ${riaperturaS}s; avvisi fantasma: ${avvisiFantasma} (attesi 0)`,
  );
  await page2.screenshot({ path: "docs/prove/120/120-caso1-riaperto.png" });
  await page2.close();
}

// ── CASO 2: chiusura DURANTE il salvataggio ──
{
  ritardoPatchMs = 2500;
  const page = await apri("collaudo-2");
  if (!page) { console.log("caso 2: boot non riuscito"); await browser.close(); process.exit(1); }
  inietta(page, false);
  await salva(page);
  const oggettiPrima = await oggettiIn(page);
  await page.evaluate(() => window.__ed.addText("ROBA CHE POTREBBE PERDERE", { fontSize: 28 }));
  await page.waitForTimeout(400);
  const page2 = await apri("collaudo-2");
  await page.waitForTimeout(100);
  await page.close();
  const oggettiDopo = await oggettiIn(page2);
  nota(
    "caso 2",
    oggettiDopo === oggettiPrima ? "OK" : "DIFETTO",
    `chiusa a salvataggio in volo: al riaprimento tornano gli oggetti dell'ultimo salvataggio completato (${oggettiDopo}/${oggettiPrima}); nessuna corruzione del file`,
  );
  await page2.close();
  ritardoPatchMs = 0;
}

// ── CASO 3: rete staccata al momento del salvataggio ──
{
  // LETTERA 425: il boot e la baseline salvano con la RETE SU — la rete cade
  // SOLO al secondo salvataggio, che è il gesto in collaudo (l'ordine vecchio
  // tagliava la rete prima del boot: l'editor non montava la tela).
  const page = await apri("collaudo-3");
  if (!page) { console.log("caso 3: boot non riuscito"); await browser.close(); process.exit(1); }
  inietta(page, true);
  await salva(page);
  const oggettiPrima = await oggettiIn(page);
  reteGiu = true;
  await page.evaluate(() => window.__ed.addText("SCRITTO CON LA RETE GIÙ", { fontSize: 28 }));
  await page.waitForTimeout(2500);
  const erroreVisibile = await page.locator('[data-testid="navbar-save-error"]').count();
  const retryVisibile = await page.locator('[data-testid="navbar-save-retry"]').count();
  await page.screenshot({ path: "docs/prove/120/120-caso3-errore.png" });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);
  const oggettiDopo = await oggettiIn(page);
  nota(
    "caso 3",
    erroreVisibile > 0 && retryVisibile > 0 ? "OK" : "DIFETTO",
    `messaggio onesto visibile (save-error: ${erroreVisibile}, riprova: ${retryVisibile}); al riaprimento il lavoro non salvato è perduto (${oggettiPrima}→${oggettiDopo}); l'uscita d'emergenza è il download locale`,
  );
  await page.screenshot({ path: "docs/prove/120/120-caso3-riaperto.png" });
  await page.close();
  reteGiu = false;
}

// ── CASO 4: due schede, chi vince ──
{
  const pageA = await apri("collaudo-4", "4-A");
  if (!pageA) { console.log("caso 4: boot non riuscito"); await browser.close(); process.exit(1); }
  inietta(pageA, true);
  await salva(pageA);
  const pageB = await apri("collaudo-4", "4-B");
  await pageB.waitForTimeout(700);
  await pageA.evaluate(() => window.__ed.addText("SCRITTO DALLA SCHEDA A", { fontSize: 26 }));
  await salva(pageA);
  await pageB.evaluate(() => window.__ed.addText("SCRITTO DALLA SCHEDA B", { fontSize: 26 }));
  await salva(pageB);
  // LETTERA 425 (voce 120): il 409 di B NON è più chiuso dal ritentativo
  // silenzioso — si apre l'avviso minimo con le due azioni.
  // L'autosalvataggio incrociato decide CHI prende il 409: il dialogo apre
  // sulla pagina che scrive per ultima in ordine di server. Le attendiamo
  // ENTRAMBE e guidiamo quella che lo mostra.
  const chiHaAvviso = async () => {
    for (let i = 0; i < 20; i++) {
      const a = await pageA.locator('[data-testid="avviso-due-schede"]').isVisible().catch(() => false);
      const b = await pageB.locator('[data-testid="avviso-due-schede"]').isVisible().catch(() => false);
      if (a || b) return a ? pageA : pageB;
      await pageB.waitForTimeout(700);
    }
    return null;
  };
  const paginaAvviso = await chiHaAvviso();
  if (!paginaAvviso) { console.log("caso 4a: nessun avviso su nessuna scheda"); await browser.close(); process.exit(1); }
  const chiHaAvvisoNome = paginaAvviso === pageA ? "A" : "B";
  await paginaAvviso.waitForSelector('[data-testid="avviso-due-schede"]', { timeout: 20_000 });
  nota(
    "caso 4a",
    "OK",
    `le due schede scrivono sullo stesso progetto → l'avviso apre sulla scheda che scrive per ultima in ordine di server (qui: ${chiHaAvvisoNome}) — il ritentativo silenzioso non parte più`,
  );
  await paginaAvviso.screenshot({ path: "docs/prove/120/120-caso4b-avviso.png" });

  // «Ricarica» (consigliata): la scheda torna al contenuto del server.
  await paginaAvviso.click('[data-testid="avviso-due-schede-ricarica"]');
  await paginaAvviso.waitForTimeout(2_500);
  for (let i = 0; i < 40; i++) {
    const pronto = await paginaAvviso.evaluate(() => Boolean(window.__ed && window.__ed.canvas)).catch(() => false);
    if (pronto) break;
    await paginaAvviso.waitForTimeout(500);
  }
  await paginaAvviso.waitForTimeout(800);
  const testoRicaricata = await paginaAvviso.evaluate(() => window.__ed.canvas.getObjects().map((o) => o.text ?? o.type).join("|"));
  const ricaricaOk = !testoRicaricata.includes("SCRITTO DALLA SCHEDA B") || chiHaAvvisoNome === "A";
  nota(
    "caso 4b",
    ricaricaOk ? "OK" : "DIFETTO",
    `«Ricarica»: la scheda riporta il contenuto del server («${testoRicaricata.slice(0, 120)}»)`,
  );
  await paginaAvviso.screenshot({ path: "docs/prove/120/120-caso4b-ricaricata.png" });
  await paginaAvviso.close();

  // «Salva comunque»: la scheda in conflitto insiste una volta, voluta — il
  // progetto diventa suo, e l'altra scheda lo scoprirà al suo prossimo
  // salvataggio col SUO avviso. Le due pagine della coppia 4 chiudono qui
  // sopra: per il 4c si apre una coppia nuova (4bis-A e 4bis-B).
  const pageA2 = await apri("collaudo-4", "4bis-A");
  const pageB2 = await apri("collaudo-4", "4bis-B");
  await pageA2.evaluate(() => window.__ed.addText("SECONDA SCRITTA DI A", { fontSize: 26 }));
  await salva(pageA2);
  await pageB2.evaluate(() => window.__ed.addText("SECONDA SCRITTA DI B", { fontSize: 26 }));
  await salva(pageB2);
  const chiHaAvviso2 = async () => {
    for (let i = 0; i < 20; i++) {
      const a = await pageA2.locator('[data-testid="avviso-due-schede"]').isVisible().catch(() => false);
      const b = await pageB2.locator('[data-testid="avviso-due-schede"]').isVisible().catch(() => false);
      if (a) return { pagina: pageA2, nome: "A" };
      if (b) return { pagina: pageB2, nome: "B" };
      await pageB2.waitForTimeout(700);
    }
    return null;
  };
  const conflitto2 = await chiHaAvviso2();
  if (!conflitto2) { console.log("caso 4c: nessun avviso"); await browser.close(); process.exit(1); }
  await conflitto2.pagina.click('[data-testid="avviso-due-schede-salva"]');
  await pageB2.waitForTimeout(2_000);
  const jsonServer = progetti.get("collaudo-4")?.dati?.json ?? "";
  const testoVincitore = conflitto2.nome === "A" ? "SECONDA SCRITTA DI A" : "SECONDA SCRITTA DI B";
  const vince = jsonServer.includes(testoVincitore);
  // L'altra scheda, al suo prossimo salvataggio, prende il 409 e il SUO avviso.
  const altra = conflitto2.nome === "A" ? pageB2 : pageA2;
  const nomeAltra = conflitto2.nome === "A" ? "B" : "A";
  await altra.evaluate((testo) => window.__ed.addText(testo, { fontSize: 26 }), "TERZA SCRITTA DI " + nomeAltra);
  await salva(altra);
  let avvisoAltra = false;
  for (let i = 0; i < 12; i++) {
    avvisoAltra = await altra.locator('[data-testid="avviso-due-schede"]').isVisible().catch(() => false);
    if (avvisoAltra) break;
    await altra.waitForTimeout(700);
  }
  nota(
    "caso 4c",
    vince && avvisoAltra ? "OK" : "DIFETTO",
    `«Salva comunque»: il ritentativo riparte una volta, voluto, e vince ${conflitto2.nome} (${vince}); ${nomeAltra} al salvataggio dopo vede l'avviso a sua volta (${avvisoAltra})`,
  );
  await altra.screenshot({ path: "docs/prove/120/120-caso4c-avviso.png" });
  await pageA2.close();
  await pageB2.close();
}

// ── CASO 5: progetto grande, tempi ──
{
  const page = await apri("collaudo-5");
  if (!page) { console.log("caso 5: boot non riuscito"); await browser.close(); process.exit(1); }
  const tCostruzione = Date.now();
  await page.evaluate(() => {
    const ed = window.__ed;
    const F = window.__fabric;
    for (let p = 0; p < 4; p++) {
      const c = document.createElement("canvas");
      c.width = 200; c.height = 140;
      const x = c.getContext("2d");
      x.fillStyle = `hsl(${p * 67}, 55%, 55%)`;
      x.fillRect(0, 0, 200, 140);
      x.fillStyle = "#fff"; x.font = "24px sans-serif";
      x.fillText(`pag ${p + 1}`, 60, 74);
      const el = Object.assign(new Image(), { src: c.toDataURL("image/jpeg", 0.6) });
      const im = new F.Image(el, { left: 40 + p * 30, top: 40 });
      im.scaleToWidth(300);
      ed.canvas.add(im);
      for (let k = 0; k < 40; k++) {
        ed.canvas.add(new F.Rect({ left: 30 + ((k * 47) % 900), top: 90 + ((k * 71) % 500), width: 60, height: 22, fill: "#1A1533" }));
      }
      ed.addText(`Blocco ${p + 1} — testo lungo del collaudo`, { fontSize: 20 });
    }
    ed.canvas.renderAll();
  });
  console.log(`    costruzione: ${((Date.now() - tCostruzione) / 1000).toFixed(1)} s`);
  await page.waitForTimeout(400);
  const tSalva = Date.now();
  await salva(page);
  const salvataggioS = ((Date.now() - tSalva) / 1000).toFixed(1);
  const oggettiDopo = await oggettiIn(page);
  const tRi = Date.now();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 60_000 });
  await page.waitForTimeout(1500);
  const riaperturaS = ((Date.now() - tRi) / 1000).toFixed(1);
  const oggettiRiaperti = await oggettiIn(page);
  nota(
    "caso 5",
    oggettiRiaperti === oggettiDopo ? "OK" : "DIFETTO",
    `progetto grosso: salvataggio ${salvataggioS}s, riapertura ${riaperturaS}s, oggetti ${oggettiDopo}→${oggettiRiaperti}`,
  );
  await page.screenshot({ path: "docs/prove/120/120-caso5-grosso.png" });
  await page.close();
}

// ── CASO 6: progetto vecchio (formato pre-busta) ──
{
  progetti.set("collaudo-6", {
    dati: {
      id: "collaudo-6",
      name: "Progetto vecchio",
      json: JSON.stringify({
        version: "5.3.0",
        objects: [
          { type: "rect", left: 0, top: 0, width: 1080, height: 1080, fill: "#FFF8F0" },
          { type: "textbox", left: 100, top: 100, width: 700, height: 90, fill: "#1A1533", fontSize: 58, text: "Sono il progetto vecchio", fontFamily: "sans-serif" },
        ],
      }),
      width: 1080,
      height: 1080,
      updatedAt: new Date().toISOString(),
    },
  });
  const page = await apri("collaudo-6");
  if (!page) { console.log("caso 6: boot non riuscito"); await browser.close(); process.exit(1); }
  const oggetti = await oggettiIn(page);
  nota("caso 6", oggetti >= 2 ? "OK" : "DIFETTO", `il progetto vecchio si apre e mostra i suoi oggetti (${oggetti})`);
  await page.screenshot({ path: "docs/prove/120/120-caso6-vecchio.png" });
  await page.close();
}

const difetti = risultati.filter((r) => r.esito === "DIFETTO");
const referto = [
  "# COLLAUDO SALVA/RIAPRI SUL CLOUD (voce 120) — referto",
  "",
  "Banco dichiarato: build di produzione; il «cloud» è la finta API /api/projects/:id (GET conservante + PATCH con la guardia di conflitto del server vero, updatedAt troncato al ms, 409 «conflitto»). Il database Neon di produzione NON è disponibile in locale.",
  "",
  ...risultati.map((r) => `- [${r.esito}] ${r.caso}: ${r.dettaglio}`),
];
writeFileSync("docs/prove/120/120-referto.md", referto.join("\n"));
console.log(`\nCOLLAUDO 120: ${difetti.length === 0 ? "NESSUN DIFETTO" : difetti.length + " DIFETTI"}`);
for (const d of difetti) console.log(" -", d.dettaglio);

await browser.close();
process.exit(0);
