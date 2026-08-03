// ─────────────────────────────────────────────────────────────────────────────
// BARCODE ARTISTICO — LA PROVA DELL'EFFETTO (2/8, richiesta di Marco).
//
// Il motore ha 51 prove unitarie: dicono che la geometria non si muove e che la
// fascia protetta resta. Non dicono NIENTE su cio' che conta per chi usa
// Immaginia — che premendo un pulsante compaia un codice col profilo giusto,
// che finisca sul foglio, che si possa riaprire e modificare.
//
// ⚠️ QUESTA PROVA E' ANCHE L'UNICA CHE FA GIRARE `logo-raster.ts` E `genera.ts`:
// hanno bisogno di un canvas, quindi in unitaria non si eseguono. Finche' non
// c'era questa prova, quelle 480 righe non erano mai state eseguite nemmeno una
// volta — e lo avevo scritto invece di far finta di niente.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
await context.addInitScript(() => {
  try {
    localStorage.setItem("immaginia.lang", "it");
    // Lo strumento QR è nascosto per difetto nella barra: si accende dalle
    // preferenze, che è la stessa strada di una persona vera.
    localStorage.setItem("imm-rail-prefs", JSON.stringify({ qr: true }));
  } catch {}
});
const pg = await context.newPage();
for (const rotta of ["**/api/auth/session**", "**/api/subscriptions/**", "**/api/admin/me**"]) {
  await pg.route(rotta, (r) =>
    r.fulfill({
      status: 200,
      contentType: "application/json",
      body: rotta.includes("subscriptions")
        ? JSON.stringify({ data: { active: true } })
        : rotta.includes("admin")
          ? JSON.stringify({ role: "user" })
          : "{}",
    }),
  );
}

/** Quello che c'è davvero sul foglio, letto da Fabric. */
const statoFoglio = () =>
  pg.evaluate(() => {
    const canvas = window.__ed?.canvas;
    if (!canvas) return null;
    const oggetti = canvas.getObjects();
    const barcode = oggetti.filter((o) => o.barcodeConfig);
    const ultimo = barcode[barcode.length - 1];
    return {
      totale: oggetti.length,
      barcode: barcode.length,
      config: ultimo?.barcodeConfig ?? null,
      nome: ultimo?.name ?? null,
      // La serializzazione col set di chiavi dell'editor: e' quella che finisce
      // nel progetto salvato.
      serializzato: ultimo
        ? Boolean(ultimo.toObject(["name", "barcodeConfig"]).barcodeConfig)
        : false,
    };
  });

const svgAnteprima = () =>
  pg.evaluate(
    () => document.querySelector('[data-testid="barcode-preview-art"]')?.innerHTML ?? "",
  );

/**
 * Apre una sezione richiudibile, se non e' gia' aperta (3/8).
 *
 * ⚠️ Le sezioni chiuse SMONTANO il contenuto, quindi senza questo passaggio i
 * comandi dentro non esistono nel DOM. E non e' un fastidio della prova: e'
 * proprio il gesto che deve fare una persona vera, quindi la prova che lo
 * salta non sta piu' provando l'interfaccia che spediamo.
 */
const apriSezione = async (id) => {
  const testa = pg.locator(`[data-testid="sec-${id}"]`);
  await testa.waitFor({ timeout: 10_000 });
  if ((await testa.getAttribute("aria-expanded")) === "false") {
    await testa.click();
    await pg.waitForFunction(
      (s) => document.querySelector(s)?.getAttribute("aria-expanded") === "true",
      `[data-testid="sec-${id}"]`,
      { timeout: 8_000 },
    );
  }
};

try {
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  // ── 1. Si arriva al codice a barre ────────────────────────────────────────
  await pg.click('[data-testid="sidebar-qr"]');
  await pg.click('[data-testid="code-mode-barcode"]');
  await pg.waitForSelector('[data-testid="barcode-mode"]', { timeout: 15_000 });
  check(true, "il selettore Standard/Artistico c'e', dentro «Codice a barre»");

  // ── 1b. ⚠️ L'ANTEPRIMA STA SUBITO SOTTO IL FORMATO (3/8, chiesto da Marco) ──
  // Non «esiste»: sta PRIMA di tutto il resto. Si misura con l'ordine reale nel
  // documento, non con le coordinate: le coordinate cambiano col fatto che una
  // sezione sia aperta o chiusa, l'ordine no.
  const ordine = await pg.evaluate(() => {
    const posizione = (sel) => {
      const nodi = [...document.querySelectorAll("[data-testid]")];
      return nodi.findIndex((n) => n.matches(sel));
    };
    return {
      formato: posizione('[data-testid="barcode-format-CODE128"]'),
      anteprima: posizione('[data-testid="barcode-preview"]'),
      modo: posizione('[data-testid="barcode-mode"]'),
      aggiungi: posizione('[data-testid="barcode-add"]'),
    };
  });
  check(
    ordine.formato < ordine.anteprima && ordine.anteprima < ordine.modo,
    `l'anteprima sta fra il formato e il resto dei comandi (${ordine.formato} < ${ordine.anteprima} < ${ordine.modo})`,
  );
  check(
    ordine.anteprima < ordine.aggiungi,
    "e comunque prima del pulsante che aggiunge al foglio",
  );

  // ── 1c. Le voci opzionali si richiudono, e da chiuse dicono cosa contengono ──
  const aspetto = pg.locator('[data-testid="sec-bc-aspetto"]');
  check(
    (await aspetto.count()) === 1 && (await aspetto.getAttribute("aria-expanded")) === "false",
    "«Colore e valore» è una voce richiudibile, e parte chiusa",
  );
  check(
    (await pg.locator('[data-testid="barcode-color"]').count()) === 0,
    "da chiusa i suoi comandi non sono nel documento: non è solo nascosta",
  );
  check(
    (await pg.locator('[data-testid="sec-bc-aspetto-sommario"]').count()) === 1,
    "⚠️ ma dall'intestazione si legge lo stato: chiudere non nasconde quello che hai scelto",
  );
  await apriSezione("bc-aspetto");
  check(
    (await pg.locator('[data-testid="barcode-color"]').count()) === 1,
    "e riaprendola i comandi tornano",
  );

  // ── 2. ⚠️ LA MODALITA' STANDARD NON HA REGRESSIONI ────────────────────────
  await pg.fill('[data-testid="barcode-content"]', "IMMAGINIA-2026");
  await pg.click('[data-testid="barcode-add"]');
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().length > 0,
    undefined,
    { timeout: 15_000 },
  );
  const dopoStandard = await statoFoglio();
  check(dopoStandard.totale > 0, "il barcode standard entra nel foglio come prima");
  check(
    dopoStandard.barcode === 0,
    "e NON porta metadata artistici: la modalità di sempre è rimasta quella di sempre",
  );

  // ── 3. La galleria ────────────────────────────────────────────────────────
  await pg.click('[data-testid="barcode-mode-artistic"]');
  await pg.waitForSelector('[data-testid="bc-galleria"]', { timeout: 10_000 });
  const sagome = await pg.locator('[data-testid="bc-galleria"] button').count();
  check(sagome >= 24, `la galleria propone almeno ventiquattro sagome (${sagome})`);
  await pg.click('[data-testid="bc-cat-animal"]');
  const animali = await pg.locator('[data-testid="bc-galleria"] button').count();
  check(animali > 0 && animali < sagome, `le categorie filtrano davvero (${animali} animali)`);
  await pg.click('[data-testid="bc-cat-all"]');

  // ── 4. ⚠️ UNA SILHOUETTE VERA: e' la prova che il rasterizzatore funziona ──
  // Il cuore e' un tracciato, quindi passa da `logo-raster.ts` — le righe che
  // in unitaria non si potevano eseguire.
  await pg.click('[data-testid="bc-sagoma-cuore"]');
  await pg.waitForFunction(
    () => (document.querySelector('[data-testid="barcode-preview-art"]')?.innerHTML ?? "").includes("<rect"),
    undefined,
    { timeout: 20_000 },
  );
  const conCuore = await svgAnteprima();
  check(conCuore.includes("<rect"), "l'anteprima artistica si disegna");
  check(
    !conCuore.includes("<clipPath") && !conCuore.includes("<mask") && !conCuore.includes("<image"),
    "e non contiene maschere né immagini: solo geometria",
  );

  // ── 5. L'intensità cambia il disegno, non la larghezza ────────────────────
  const primaIntensita = conCuore;
  await apriSezione("bc-intensita");
  await pg.locator('[data-testid="bc-intensita"]').fill("30");
  await pg.waitForFunction(
    (prec) => (document.querySelector('[data-testid="barcode-preview-art"]')?.innerHTML ?? "") !== prec,
    primaIntensita,
    { timeout: 20_000 },
  );
  const conIntensita = await svgAnteprima();
  // ⚠️ SI CONFRONTA L'INSIEME DISTINTO delle colonne, non l'elenco.
  // Fino al 3/8 questa riga confrontava tutti i rettangoli in fila: funzionava
  // perché il verso vecchio dell'intensità fondeva sempre ogni colonna in un
  // tratto solo, quindi il conto non cambiava mai. Col verso nuovo un tratto
  // artistico può saldarsi alla striscia o sparire, e il NUMERO di rettangoli
  // cambia legittimamente. Quello che non deve cambiare — ed è ciò che questa
  // prova esiste per difendere — sono le `x` e le larghezze: l'insieme.
  const colonneDi = (markup) =>
    [
      ...new Set(
        [...markup.matchAll(/<rect[^>]*x="([\d.]+)"[^>]*width="([\d.]+)"/g)].map(
          (m) => `${m[1]}|${m[2]}`,
        ),
      ),
    ]
      .sort()
      .join(",");
  check(
    colonneDi(primaIntensita) === colonneDi(conIntensita),
    "⚠️ cambiando intensità le colonne restano le stesse: x e larghezza non si muovono",
  );

  // ── 5b. ⚠️ LA DISTANZA DAL CODICE, e a zero si toccano (3/8) ──────────────
  // Chiesto da Marco guardando l'anteprima. Si misura sul DISEGNO: il vuoto più
  // piccolo fra un tratto artistico e la cima della striscia. Leggere il valore
  // del cursore direbbe solo che il cursore si muove.
  await apriSezione("bc-altezza");
  const vuotoSopraIlCodice = () =>
    pg.evaluate(() => {
      const svg = document.querySelector('[data-testid="barcode-preview-art"]')?.innerHTML ?? "";
      const r = [...svg.matchAll(/<rect x="([\d.]+)"[^>]*y="([\d.]+)"[^>]*width="([\d.]+)"[^>]*height="([\d.]+)"/g)]
        .map((m) => ({ x: +m[1], y: +m[2], w: +m[3], h: +m[4] }));
      const larg = Number(/viewBox="0 0 ([\d.]+)/.exec(svg)?.[1] ?? 0);
      const barre = r.filter((b) => b.w < larg * 0.9);
      if (!barre.length) return -1;
      const fondo = Math.max(...barre.map((b) => b.y + b.h));
      // La striscia è il gruppo di tratti che arriva al fondo: la sua cima è il
      // punto più alto fra quelli che ci arrivano.
      const cimaStriscia = Math.min(
        ...barre.filter((b) => Math.abs(b.y + b.h - fondo) < 1).map((b) => b.y),
      );
      const sopra = barre.filter((b) => b.y + b.h < cimaStriscia - 0.5);
      return sopra.length ? Math.min(...sopra.map((b) => cimaStriscia - (b.y + b.h))) : 0;
    });

  await pg.locator('[data-testid="bc-distanza-arte"]').fill("100");
  await pg.waitForTimeout(900);
  const lontano = await vuotoSopraIlCodice();
  await pg.locator('[data-testid="bc-distanza-arte"]').fill("0");
  await pg.waitForTimeout(900);
  const attaccato = await vuotoSopraIlCodice();
  check(
    attaccato >= 0 && attaccato < 1,
    `⚠️ a zero il disegno TOCCA il codice (vuoto ${attaccato})`,
  );
  check(
    lontano > attaccato + 20,
    `e alzando il cursore lo spazio cresce davvero (${attaccato} → ${lontano})`,
  );

  // ── 6. Zona protetta e palette ────────────────────────────────────────────
  await apriSezione("bc-zona");
  await pg.click('[data-testid="bc-zona-sicura"]');
  await apriSezione("bc-colori");
  await pg.click('[data-testid="bc-pal-oceano"]');
  await pg.waitForFunction(
    () => (document.querySelector('[data-testid="barcode-preview-art"]')?.innerHTML ?? "").includes("#0c4a6e"),
    undefined,
    { timeout: 20_000 },
  );
  check(true, "la palette scelta arriva nell'anteprima, con colori deterministici");

  // ── 7. Il barcode artistico entra nel foglio, coi suoi metadata ───────────
  await pg.click('[data-testid="barcode-add"]');
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.barcodeConfig),
    undefined,
    { timeout: 25_000 },
  );
  const inserito = await statoFoglio();
  check(inserito.barcode === 1, "il barcode artistico è sul foglio");
  check(inserito.nome === "barcode", "porta il nome che lo rende ritrovabile");
  check(
    inserito.config?.styleId === "cuore" && inserito.config?.mode === "artistic",
    `la configurazione è salvata sull'elemento (${inserito.config?.styleId})`,
  );
  check(
    inserito.serializzato,
    "⚠️ e sopravvive alla serializzazione: senza, alla riapertura sarebbe un disegno morto",
  );

  // ── 8. È vettoriale, e si ridimensiona ────────────────────────────────────
  const vettoriale = await pg.evaluate(() => {
    const o = window.__ed.canvas.getObjects().find((x) => x.barcodeConfig);
    return { tipo: o?.type, figli: o?._objects?.length ?? 0 };
  });
  check(
    vettoriale.tipo === "group" && vettoriale.figli > 20,
    `è un gruppo di oggetti vettoriali (${vettoriale.tipo}, ${vettoriale.figli} pezzi)`,
  );

  // ── 9. Undo lo toglie ─────────────────────────────────────────────────────
  await pg.evaluate(() => window.__ed.onUndo?.());
  await pg.waitForFunction(
    () => !window.__ed.canvas.getObjects().some((o) => o.barcodeConfig),
    undefined,
    { timeout: 15_000 },
  );
  check(true, "undo toglie il barcode: entra nella cronologia come tutto il resto");
  await pg.evaluate(() => window.__ed.onRedo?.());
  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.barcodeConfig),
    undefined,
    { timeout: 15_000 },
  );
  check(true, "e redo lo rimette");

  // ── 10. ⚠️ MODIFICARE UN BARCODE GIA' INSERITO ────────────────────────────
  await pg.evaluate(() => {
    const canvas = window.__ed.canvas;
    const o = canvas.getObjects().find((x) => x.barcodeConfig);
    canvas.setActiveObject(o);
    canvas.requestRenderAll();
  });
  // Il pannello e' gia' aperto: la selezione da sola deve bastare, ed e'
  // esattamente il caso che la prima versione non copriva.
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="barcode-add"]')?.textContent?.includes("Aggiorna"),
    undefined,
    { timeout: 15_000 },
  );
  check(true, "selezionando un barcode il pulsante diventa «Aggiorna il codice a barre»");

  // ── 11. Un logo SVG: sanificazione, sagoma e controlli ────────────────────
  await pg.click('[data-testid="bc-tipo-logo"]');
  await pg.waitForSelector('[data-testid="bc-logo-carica"]', { timeout: 10_000 });
  await pg.locator('[data-testid="bc-logo-input"]').setInputFiles({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" onload="window.__cattivo=1">` +
        `<script>window.__cattivo=1</script>` +
        `<circle cx="50" cy="50" r="42"/></svg>`,
    ),
  });
  await pg.waitForSelector('[data-testid="bc-logo-nome"]', { timeout: 20_000 });
  check(
    (await pg.textContent('[data-testid="bc-logo-nome"]')) === "logo.svg",
    "il logo caricato mostra il suo nome",
  );
  check(
    (await pg.evaluate(() => window.__cattivo)) === undefined,
    "⚠️ lo script dentro l'SVG NON è stato eseguito",
  );
  check(
    (await pg.locator('[data-testid="bc-logo-rimossi"]').count()) === 1,
    "e la sanificazione dichiara che cosa ha tolto",
  );
  // ⚠️ LA SEZIONE VA APERTA PRIMA DI CONTARE, e qui più che altrove.
  // Da chiusa il contenuto è smontato, quindi la soglia varrebbe zero SEMPRE —
  // sia su un SVG sia su un PNG. La riga sarebbe rimasta verde raccontando una
  // cosa che non aveva più verificato: è la «verifica che passa per il motivo
  // sbagliato» che questo progetto ha già pagato una volta.
  await apriSezione("bc-logo-regolazioni");
  check(
    (await pg.locator('[data-testid="bc-soglia"]').count()) === 0,
    "su un SVG la soglia non compare: non c'è nessuna luminosità da tagliare",
  );

  await pg.waitForFunction(
    () => (document.querySelector('[data-testid="barcode-preview-art"]')?.innerHTML ?? "").includes("<rect"),
    undefined,
    { timeout: 25_000 },
  );
  const conLogo = await svgAnteprima();
  check(conLogo.includes("<rect"), "il logo diventa la sagoma delle barre");
  check(
    !conLogo.includes("<image") && !conLogo.includes("data:"),
    "⚠️ il logo NON è sovrapposto: nell'SVG non c'è nessuna immagine",
  );

  // ── 12. La scala cambia la sagoma ─────────────────────────────────────────
  await apriSezione("bc-logo-regolazioni");
  await pg.locator('[data-testid="bc-scala"]').fill("140");
  await pg.waitForFunction(
    (prec) => (document.querySelector('[data-testid="barcode-preview-art"]')?.innerHTML ?? "") !== prec,
    conLogo,
    { timeout: 20_000 },
  );
  check(true, "la scala del logo cambia il risultato");

  // ── 13. Il trascinamento del file ─────────────────────────────────────────
  // Il gesto che la gente prova per primo. Si simula come lo fa il browser:
  // un `DataTransfer` vero con dentro un `File` vero, non una scorciatoia sul
  // gestore React — quella direbbe solo che la funzione esiste.
  await pg.evaluate(() => {
    const area = document.querySelector('[data-testid="bc-logo-area"]');
    const dt = new DataTransfer();
    dt.items.add(
      new File(
        [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80"/></svg>`],
        "trascinato.svg",
        { type: "image/svg+xml" },
      ),
    );
    area.dispatchEvent(new DragEvent("dragover", { bubbles: true, dataTransfer: dt }));
    area.dispatchEvent(new DragEvent("drop", { bubbles: true, dataTransfer: dt }));
  });
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="bc-logo-nome"]')?.textContent === "trascinato.svg",
    undefined,
    { timeout: 20_000 },
  );
  check(true, "un file trascinato sull'area diventa la sagoma");

  // ── 14. Un logo PNG: la strada raster, che l'SVG non tocca ────────────────
  // ⚠️ Il PNG lo produce il browser stesso: un finto file con l'estensione
  // giusta avrebbe provato il controllo del tipo e non il decodificatore, che
  // e' proprio il pezzo che qui non era mai stato eseguito.
  const bytesPng = await pg.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 160, 160);
    ctx.fillStyle = "#000000";
    ctx.beginPath();
    ctx.arc(80, 80, 62, 0, Math.PI * 2);
    ctx.fill();
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
  await pg.locator('[data-testid="bc-logo-input"]').setInputFiles({
    name: "logo.png",
    mimeType: "image/png",
    buffer: Buffer.from(bytesPng),
  });
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="bc-logo-nome"]')?.textContent === "logo.png",
    undefined,
    { timeout: 25_000 },
  );
  check(true, "un PNG vero viene letto e diventa una maschera");
  await apriSezione("bc-logo-regolazioni");
  check(
    (await pg.locator('[data-testid="bc-soglia"]').count()) === 1,
    "su un raster compare la soglia, che sugli SVG non serviva",
  );
  await pg.waitForFunction(
    () => (document.querySelector('[data-testid="barcode-preview-art"]')?.innerHTML ?? "").includes("<rect"),
    undefined,
    { timeout: 25_000 },
  );
  const conPng = await svgAnteprima();
  check(
    !conPng.includes("<image") && !conPng.includes("data:image"),
    "e nell'anteprima non entra nessun raster",
  );

  // ── 15. L'ESPORTAZIONE VERA, col logo PNG sul foglio ──────────────────────
  // ⚠️ Questo e' il buco che avevo dichiarato: l'assenza di raster nel file
  // esportato era provata sull'ANTEPRIMA e dedotta per il resto. Qui si mette
  // il barcode col logo PNG sul foglio e si chiama la stessa `toSVG` che usa
  // `saveSvg`. Se un giorno tornasse un `<image>`, un utente si troverebbe un
  // SVG da megabyte che perde qualita' ingrandendo — cioe' il contrario del
  // motivo per cui si esporta in SVG.
  // ⚠️ IL CONFRONTO È PRIMA/DOPO, e la prima versione non lo faceva.
  // Cercavo `clipPath` nell'SVG intero e la prova è diventata rossa. Misurando
  // invece di dedurre: un foglio VUOTO esporta già un `clipPath` — è il
  // ritaglio del foglio stesso (l'oggetto `clip`), che c'è da sempre e non
  // c'entra niente col barcode. Era sbagliata l'asserzione, non il codice.
  // Contando quanti ce n'erano prima e quanti dopo, l'affermazione torna a
  // riguardare NOI: il barcode non ne aggiunge nessuno.
  const primaDell = await pg.evaluate(() => {
    const svg = window.__ed.canvas.toSVG({ width: "1200", height: "1200" });
    return { clip: (svg.match(/<clipPath/g) ?? []).length, mask: (svg.match(/<mask/g) ?? []).length };
  });
  // ── ⚠️ PRIMA SI DESELEZIONA, E NON È PRUDENZA: È IL DIFETTO CHE HA FATTO
  // ── ROSSO `main` IL 4/8 ───────────────────────────────────────────────────
  // Al passo 10 questa prova SELEZIONA apposta un barcode, per verificare che
  // il pulsante diventi «Aggiorna». Poi non deselezionava mai. Qui sotto
  // premeva lo stesso pulsante aspettandosi un SECONDO barcode — ma con una
  // selezione viva quel pulsante **aggiorna quello che c'è** invece di
  // aggiungerne uno: `onClick` è lo stesso, ed è `inModifica` (cioè l'oggetto
  // attivo) a decidere cosa fa. I barcode restavano uno, e la `waitForFunction`
  // scadeva dopo 25 secondi senza dire perché.
  //
  // In locale passava — tre volte su tre, misurate — perché qualcosa fra il
  // passo 10 e qui perdeva la selezione; in CI no. Non era una prova lenta: era
  // una prova che **dava per scontato uno stato che si era creata da sola**, e
  // che passava per fortuna. Il prodotto non c'entra: «se ne hai uno
  // selezionato, il pulsante lo aggiorna» è il comportamento voluto.
  await pg.evaluate(() => {
    window.__ed.canvas.discardActiveObject();
    window.__ed.canvas.requestRenderAll();
  });
  // Si aspetta che la selezione sia DAVVERO caduta prima di premere, invece di
  // sperarlo. ⚠️ E si guarda l'oggetto attivo del canvas, non il testo del
  // pulsante: l'etichetta è tradotta in 32 lingue, e agganciare un'attesa a una
  // parola tradotta è la trappola già pagata il 27/7. L'oggetto attivo è il
  // fatto da cui `inModifica` si deriva — il testo ne è solo il riflesso.
  await pg.waitForFunction(() => !window.__ed?.canvas?.getActiveObject(), undefined, {
    timeout: 15_000,
  });
  const barcodePrima = await pg.evaluate(
    () => (window.__ed?.canvas?.getObjects() ?? []).filter((o) => o.barcodeConfig).length,
  );
  await pg.click('[data-testid="barcode-add"]');
  // ⚠️ Il messaggio dice QUANTI ce ne sono, non solo che il tempo è scaduto: un
  // timeout muto manda a cercare la lentezza, che qui non c'entrava niente.
  try {
    await pg.waitForFunction(
      () => (window.__ed?.canvas?.getObjects() ?? []).filter((o) => o.barcodeConfig).length >= 2,
      undefined,
      { timeout: 25_000 },
    );
  } catch {
    // ⚠️ Le due letture stanno in un try loro: se la pagina è in uno stato in
    // cui `evaluate` non risponde, un errore QUI seppellirebbe quello vero e si
    // finirebbe a indagare il messaggio invece del difetto. Nel dubbio si
    // rinuncia al dettaglio, non alla causa.
    let dettaglio = "";
    try {
      const adesso = await pg.evaluate(
        () => (window.__ed?.canvas?.getObjects() ?? []).filter((o) => o.barcodeConfig).length,
      );
      const attivo = await pg.evaluate(() => Boolean(window.__ed?.canvas?.getActiveObject()));
      dettaglio = `: erano ${barcodePrima}, sono ${adesso}, selezione attiva: ${attivo ? "sì" : "no"}`;
    } catch {
      dettaglio = " (e la pagina non ha risposto a una lettura successiva)";
    }
    // ⚠️ «selezione attiva: sì» è la firma del difetto del 4/8: vuol dire che il
    // pulsante ha AGGIORNATO il barcode invece di aggiungerne uno.
    throw new Error(`il secondo barcode non è stato aggiunto${dettaglio}`);
  }
  const esportato = await pg.evaluate(() =>
    window.__ed.canvas.toSVG({ width: "1200", height: "1200" }),
  );
  check(
    esportato.includes("<rect") || esportato.includes("<path"),
    "l'SVG esportato contiene geometria",
  );
  check(
    !esportato.includes("<image") && !esportato.includes("data:image"),
    "⚠️ l'SVG esportato NON contiene raster, nemmeno col logo PNG",
  );
  check(
    (esportato.match(/<clipPath/g) ?? []).length === primaDell.clip &&
      (esportato.match(/<mask/g) ?? []).length === primaDell.mask,
    "e il barcode non aggiunge nessuna maschera, che Fabric non riporterebbe",
  );

  // ── 16. Rimuovere il logo torna alle sagome ───────────────────────────────
  await pg.click('[data-testid="bc-logo-rimuovi"]');
  await pg.waitForSelector('[data-testid="bc-galleria"]', { timeout: 10_000 });
  check(true, "rimuovendo il logo si torna alla galleria");
} catch (error) {
  check(false, `eccezione: ${error?.message || error}`);
} finally {
  await browser.close();
}

console.log(
  `\n${failures.length ? "✗" : "✓"} barcode artistico: ${total - failures.length}/${total}`,
);
if (failures.length) {
  for (const f of failures) console.log(`  · ${f}`);
  process.exit(1);
}
