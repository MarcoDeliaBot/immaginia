import { chromium } from "playwright";

import { BASE_URL, launchOptions } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 238 — LA PROVA IN BROWSER CHE MANCAVA (incarico 212).
//
// La catena dei quattro criteri di Marco, in un browser vero, SENZA RETE:
//   ricerca → Usa → traccia con crediti → salvataggio → ricaricamento.
// Openverse e il download sono FINTI (pg.route): zero byte escono dal box;
// le forme delle risposte sono quelle vere delle rotte (BranoLibero, {data}).
//
// DUE CORSE (controllo positivo compreso):
//   1. DEGRADATA: la fixture arriva senza attribuzione → l'asserzione
//      «i crediti portano la frase» ARROSSISCE (il controllo morde);
//   2. COMPLETA: attribuzione presente → tutto verde, e i crediti sopravvivono
//      al ricaricamento (nel documento: audioTracks[].crediti).
// ─────────────────────────────────────────────────────────────────────────────

const PNG_1x1 = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const makeWav = (seconds = 4, rate = 8000) => {
  const n = Math.floor(seconds * rate);
  const dataSize = n * 2;
  const b = Buffer.alloc(44 + dataSize);
  b.write("RIFF", 0);
  b.writeUInt32LE(36 + dataSize, 4);
  b.write("WAVE", 8);
  b.write("fmt ", 12);
  b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20);
  b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24);
  b.writeUInt32LE(rate * 2, 28);
  b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34);
  b.write("data", 36);
  b.writeUInt32LE(dataSize, 40);
  return b;
};
const WAV = makeWav(4);

const FRASE_ATTESA = "«Piano calma alba» di Autore Prova — CC BY 4.0";

async function corsa(nome, attribuzioneFixture) {
  const fallite = [];
  let fatte = 0;
  const check = (c, m) => {
    fatte += 1;
    console.log(c ? "  OK  " : "  FAIL", m);
    if (!c) fallite.push(m);
  };

  const browser = await chromium.launch(launchOptions);
  const pg = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  await pg.route("**/api/auth/session**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ user: { id: "t", email: "t@t.io", name: "T" }, expires: "2999-01-01T00:00:00.000Z" }),
    }),
  );
  await pg.route("**/api/musica-libera/ricerca**", (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: {
          brani: [
            {
              id: "brano-cc-by",
              titolo: "Piano calma alba",
              autore: "Autore Prova",
              url: "https://cdn.example.test/piano.mp3",
              paginaFonte: "https://openverse.test/piano",
              licenza: "by",
              licenzaMostrata: "CC BY 4.0",
              attribuzione: attribuzioneFixture,
              durataMs: 0,
              fonte: "openverse",
              tipo: "mp3",
              sig: "firma-di-prova",
            },
            {
              id: "brano-cc0",
              titolo: "Campane lontane",
              autore: "Autore CC0",
              url: "https://cdn.example.test/campane.mp3",
              paginaFonte: "https://openverse.test/campane",
              licenza: "cc0",
              licenzaMostrata: "CC0 1.0",
              attribuzione: "",
              durataMs: 0,
              fonte: "openverse",
              tipo: "mp3",
              sig: "firma-di-prova",
            },
          ],
        },
      }),
    }),
  );
  await pg.route("**/api/musica-libera/scarica**", (r) =>
    r.fulfill({ status: 200, contentType: "audio/wav", body: WAV.toString("binary") }),
  );

  await pg.goto(`${BASE_URL}/video`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="video-root"][data-hydrated="true"]', { timeout: 30_000 });
  await pg.waitForSelector('[data-testid="music-add"]', { timeout: 30_000 });
  await pg.evaluate(() => {
    localStorage.removeItem("immaginia.video.project");
    return new Promise((res) => {
      const r = indexedDB.deleteDatabase("immaginia-video");
      r.onsuccess = r.onerror = r.onblocked = () => res(null);
    });
  });
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="music-add"]', { timeout: 30_000 });

  // una clip immagine dà durata al montaggio
  await pg.setInputFiles('[data-testid="video-add"] input[type=file]', {
    name: "sfondo.png",
    mimeType: "image/png",
    buffer: PNG_1x1,
  });
  await pg.waitForSelector('[data-testid="video-clip"]', { timeout: 20_000 });

  // LA RICERCA (finta): il debounce di 300 ms decide quando parte
  await pg.locator('[data-testid="musica-libera-cerca"]').fill("piano calma");
  await pg.waitForSelector('[data-testid="musica-libera-risultati"]', { timeout: 10_000 });
  const licenze = await pg.locator('[data-testid="musica-libera-licenza"]').allTextContents();
  check(
    licenze.includes("CC BY 4.0") && licenze.includes("CC0 1.0"),
    `le due licenze sono visibili: ${licenze.join(" / ")}`,
  );

  // USA sul CC-BY (il primo risultato): traccia + crediti + barra in timeline
  await pg.locator('[data-testid="musica-libera-usa"]').first().click();
  await pg.waitForSelector('[data-testid="music-name"]', { timeout: 20_000 });
  check(true, "la traccia entra (music-name visibile)");
  check((await pg.locator('[data-testid^="tl-audio-"]').count()) >= 1, "la barra audio è in timeline");

  // il cuore della prova: i crediti portano la frase attesa
  const crediti = (await pg.locator('[data-testid="music-crediti"]').textContent()) ?? "";
  check(
    crediti.includes(FRASE_ATTESA),
    `i crediti portano la frase attesa («${crediti.trim().slice(0, 60)}»)`,
  );

  // SALVA E RICARICA: i crediti sopravvivono nel documento (audioTracks)
  await pg.locator('[data-testid="video-save"]').click();
  await pg.waitForSelector('[data-testid="video-save-state"]', { timeout: 10_000 });
  await pg.reload({ waitUntil: "domcontentloaded" });
  await pg.waitForSelector('[data-testid="music-crediti"]', { timeout: 30_000 });
  const creditiDopo = (await pg.locator('[data-testid="music-crediti"]').textContent()) ?? "";
  check(
    creditiDopo.includes(FRASE_ATTESA),
    `DOPO il ricaricamento i crediti sono ancora lì («${creditiDopo.trim().slice(0, 60)}»)`,
  );

  // il CC0: music-replace CHIEDE, il «no» tiene
  await pg.locator('[data-testid="musica-libera-cerca"]').fill("campane");
  await pg.waitForTimeout(600);
  await pg.locator('[data-testid="musica-libera-usa"]').last().click();
  await pg.waitForSelector('[data-testid="music-replace"]', { timeout: 10_000 });
  check(true, "il CC0 fa partire la conferma di sostituzione");
  await pg.locator('[data-testid="music-replace-no"]').click();
  const nomeTengo = (await pg.locator('[data-testid="music-name"]').textContent()) ?? "";
  check(nomeTengo.includes("piano-calma-alba"), `il «no» tiene la traccia precedente («${nomeTengo.trim()}»)`);

  // schermate: pannello risultati + badge licenza, 1440 e 390, due temi
  await pg.locator('[data-testid="musica-libera-cerca"]').fill("campane");
  await pg.locator('[data-testid="musica-libera-vai"]').click();
  await pg.waitForTimeout(800);
  for (const [larghezza, nome] of [[1440, "1440"], [390, "390"]]) {
    await pg.setViewportSize({ width: larghezza, height: 900 });
    for (const tema of ["chiaro", "scuro"]) {
      await pg.evaluate((t) => document.documentElement.classList.toggle("dark", t === "scuro"), tema);
      await pg.waitForTimeout(200);
      await pg.screenshot({ path: `/home/immaginia/prove/212/pannello-${nome}-${tema}.png` });
    }
  }

  await browser.close();
  const esito = `${nome}: ${fallite.length === 0 ? "VERDE" : "ROSSA"} — ${fatte - fallite.length}/${fatte}`;
  console.log(esito);
  return { ok: fallite.length === 0, esito };
}

// ── CORSA 1 (DEGRADATA): la fixture arriva SENZA attribuzione → l'asserzione
//    «i crediti portano la frase attesa» ARROSSISCE: il controllo morde.
const degradata = await corsa("degradata (senza attribuzione)", "");

// ── CORSA 2 (COMPLETA): attribuzione presente → tutto verde
const completa = await corsa("completa (con attribuzione)", FRASE_ATTESA);

console.log("");
console.log(`RISULTATO: degradata ${degradata.ok ? "VERDE (NON atteso: il controllo non morde)" : "ROSSA (atteso)"} · completa ${completa.ok ? "VERDE" : "ROSSA"}`);
process.exit(completa.ok ? 0 : 1);
