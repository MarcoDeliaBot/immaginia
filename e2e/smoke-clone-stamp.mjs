import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// TIMBRO CLONE — la prova che nessun test faceva, e che sarebbe servita.
//
// Il timbro è stato consegnato tre volte e tre volte Marco ha trovato qualcosa
// che non andava: la prima non aveva un pulsante che lo aprisse, la seconda
// spostava l'immagine invece di dipingerci sopra, la terza riscriveva la foto
// originale e non mostrava niente sotto il puntatore.
//
// Tutte e tre le volte `tsc` era pulito, i test unitari verdi e il contratto dei
// plugin al completo. Perché nessuno di quei controlli guarda la sola cosa che
// conta davvero: **che lo strumento faccia qualcosa di visibile, e che non
// rompa quello che c'era**.
//
// ── E POI E' STATO RISCRITTO, PERCHE' NON BASTAVA ──
// La prima versione di questa prova passava 8/8 mentre da Marco il timbro non
// funzionava. Guardando cosa verificava, il buco era evidente: controllava che
// il livello NASCESSE, non che ci fosse dentro qualcosa. E faceva UNA SOLA
// pennellata — quindi non poteva vedere il difetto vero, che colpiva dalla
// seconda in poi.
//
// Un test che dice "verde" mentre l'utente dice "non funziona" e' peggio di
// nessun test: sposta la fiducia sul posto sbagliato. Adesso questa prova
// guarda i PIXEL: che il livello di ritocco contenga davvero qualcosa, che il
// colore copiato sia quello della sorgente, e che la SECONDA pennellata
// dipinga come la prima.
// ─────────────────────────────────────────────────────────────────────────────

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 1400, height: 900 } });
const pg = await ctx.newPage();

await pg.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({
      user: { id: "e2e", name: "T", email: "e@t.local" },
      expires: "2027-01-01T00:00:00Z",
    }),
  }),
);
await pg.route("**/api/subscriptions/**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { active: true, beta: true } }),
  }),
);
await pg.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
);

try {
  await pg.goto(`${BASE_URL}/demo`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

  // Una foto finta ma vera: due metà di colore diverso, così una pennellata
  // dall'una all'altra si vede sul serio.
  const src = await pg.evaluate(async () => {
    const el = document.createElement("canvas");
    el.width = 400;
    el.height = 300;
    const c = el.getContext("2d");
    c.fillStyle = "#1d4ed8";
    c.fillRect(0, 0, 200, 300);
    c.fillStyle = "#f59e0b";
    c.fillRect(200, 0, 200, 300);
    const url = el.toDataURL("image/png");
    window.__ed.addImage(url);
    return url;
  });

  await pg.waitForFunction(
    () => window.__ed.canvas.getObjects().some((o) => o.type === "image"),
    undefined,
    { timeout: 20_000 },
  );

  const prima = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image");
    window.__ed.canvas.setActiveObject(img);
    window.__ed.canvas.requestRenderAll();
    return { src: img.getSrc(), oggetti: window.__ed.canvas.getObjects().length };
  });
  check(Boolean(prima.src), "la foto di prova è sul foglio ed è selezionata");

  // ── Si apre il timbro dalla barra. Se il pulsante non c'è, lo strumento è
  //    irraggiungibile: è esattamente il difetto della prima consegna. ──
  const pulsante = pg.locator('[data-testid="toolbar-clone-stamp"]');
  await pulsante.waitFor({ state: "visible", timeout: 15_000 });
  await pulsante.click();
  await pg.locator('[data-testid="clone-stamp-sidebar"]').waitFor({
    state: "visible",
    timeout: 10_000,
  });
  check(true, "il pulsante nella barra apre il pannello del timbro");

  // Il centro del foglio, in coordinate di pagina.
  const centro = await pg.evaluate(() => {
    const el = document.querySelector("canvas.upper-canvas");
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  });

  // ── 1 · IL TONDO SI VEDE, ANCHE SENZA SORGENTE ──
  await pg.mouse.move(centro.x, centro.y);
  await pg.mouse.move(centro.x + 4, centro.y + 4);
  await pg.waitForTimeout(200);
  const veloDisegnato = await pg.evaluate(() => {
    const ctxTop = window.__ed.canvas.contextTop;
    const d = ctxTop.getImageData(0, 0, ctxTop.canvas.width, ctxTop.canvas.height).data;
    let opachi = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) opachi++;
    return opachi;
  });
  check(veloDisegnato > 50, `il tondo del pennello si vede (${veloDisegnato} pixel disegnati)`);

  // ── 2 · SI SCEGLIE LA SORGENTE E SI TIMBRA ──
  // La foto e' meta' blu (sinistra) e meta' arancione (destra). Si prende dal
  // blu e si dipinge sull'arancione: se il timbro funziona, sull'arancione
  // compare del blu. E' una verifica che non si puo' superare per caso.
  await pg.locator('[data-testid="stamp-pick"]').click();
  await pg.mouse.click(centro.x - 120, centro.y);
  await pg.waitForTimeout(150);

  const pennellata = async (offsetY) => {
    await pg.mouse.move(centro.x + 100, centro.y + offsetY);
    await pg.mouse.down();
    for (let i = 1; i <= 12; i++) {
      await pg.mouse.move(centro.x + 100 + i * 5, centro.y + offsetY);
      await pg.waitForTimeout(12);
    }
    await pg.mouse.up();
    await pg.waitForTimeout(400);
  };

  /** Quanto e' stato dipinto sul livello di ritocco, e di che colore. */
  const misuraRitocco = () =>
    pg.evaluate(() => {
      const retouch = window.__ed.canvas.getObjects().find((o) => o.retouchOf);
      if (!retouch) return { esiste: false };
      const el = retouch._element;
      if (!el) return { esiste: true, elemento: false };
      const c = document.createElement("canvas");
      c.width = el.width;
      c.height = el.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(el, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;
      // Due misure diverse, e la differenza conta: `dipinti` conta OGNI pixel
      // toccato, anche quelli del bordo sfumato con opacita' bassissima. Sono
      // proprio quelli che la seconda pennellata aggiunge quando si sovrappone
      // alla prima — contarli solo sopra una soglia faceva sembrare che la
      // seconda non avesse fatto nulla. `pieni` serve invece a giudicare il
      // COLORE, che su un pixel quasi trasparente non vorrebbe dire niente.
      let dipinti = 0;
      let pieni = 0;
      let blu = 0;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] > 0) dipinti++;
        if (d[i + 3] > 40) {
          pieni++;
          // Il blu della foto e' #1d4ed8: canale blu nettamente sopra il rosso.
          if (d[i + 2] > d[i] + 40) blu++;
        }
      }
      return { esiste: true, elemento: true, dipinti, opachi: pieni, blu };
    });

  // ── LA DISTANZA FRA I DUE TRATTI E' UNA TARATURA, E VA SPIEGATA ──
  // Troppo vicini e il pennello ridipinge sopra se stesso: il conto non cresce
  // e sembra che il secondo tratto non abbia fatto niente. Troppo lontani e —
  // con lo scarto mantenuto — la SORGENTE esce dalla foto: allora il secondo
  // tratto davvero non dipinge, ed e' giusto cosi'. Questa prova ha sbagliato
  // taratura in entrambe le direzioni prima di trovare la misura buona.
  await pennellata(-30);
  const primo = await misuraRitocco();

  check(primo.esiste, "timbrando nasce un livello di ritocco nuovo");
  check(
    primo.elemento && primo.opachi > 200,
    `la PRIMA pennellata dipinge davvero (${primo.opachi ?? 0} pixel sul livello)`,
  );
  check(
    (primo.blu ?? 0) > (primo.opachi ?? 1) * 0.5,
    `quello che compare e' il colore della sorgente (${primo.blu ?? 0}/${primo.opachi ?? 0} blu)`,
  );

  // ── IL DIFETTO CHE LA PRIMA VERSIONE DI QUESTA PROVA NON POTEVA VEDERE ──
  // Alla fine del tratto si sostituiva l'elemento dell'immagine con un PNG, e
  // il canvas su cui si dipinge restava scollegato: dalla seconda pennellata in
  // poi non compariva piu' niente. Con una pennellata sola, tutto verde.
  await pennellata(60);

  const secondo = await misuraRitocco();
  check(
    (secondo.dipinti ?? 0) > (primo.dipinti ?? 0) + 150,
    `la SECONDA pennellata dipinge come la prima (${primo.dipinti ?? 0} -> ${secondo.dipinti ?? 0} pixel)`,
  );
  check(
    (secondo.blu ?? 0) > (secondo.opachi ?? 1) * 0.5,
    `anche la seconda copia il colore della sorgente (${secondo.blu ?? 0}/${secondo.opachi ?? 0} blu)`,
  );

  // E un terzo, perche' il difetto era "dalla seconda in poi": due tratti
  // potrebbero funzionare per caso, tre no.
  await pennellata(150);
  const terzo = await misuraRitocco();
  check(
    (terzo.dipinti ?? 0) > (secondo.dipinti ?? 0) + 150,
    `anche la TERZA pennellata dipinge (${secondo.dipinti ?? 0} -> ${terzo.dipinti ?? 0} pixel)`,
  );

  const dopo = await pg.evaluate(() => {
    const objs = window.__ed.canvas.getObjects();
    const img = objs.find((o) => o.type === "image" && !o.retouchOf);
    const retouch = objs.find((o) => o.retouchOf);
    return {
      src: img?.getSrc(),
      legato: retouch?.retouchOf === img?.objectId,
      oggetti: objs.length,
    };
  });

  check(dopo.legato, "il livello di ritocco e' legato alla sua foto");
  check(
    dopo.oggetti === prima.oggetti + 1,
    `e' nato UN livello, non uno per pennellata (${prima.oggetti} -> ${dopo.oggetti})`,
  );

  // ── 3 · LA PROMESSA CHE VALE DI PIU' ──
  check(
    dopo.src === prima.src,
    "la foto di partenza NON e' stata toccata: il ritocco e' tutto sul livello nuovo",
  );

  // ── LA GOMMA TOGLIE IL RITOCCO, NON LA FOTO (27/7) ──
  // E' la promessa del ritocco non distruttivo: una gomma che intaccasse
  // l'originale sarebbe la contraddizione peggiore possibile.
  await pg.locator('[data-testid="stamp-mode-cancella"]').click();
  await pg.waitForTimeout(150);
  const primaGomma = await misuraRitocco();
  await pennellata(-30);
  const dopoGomma = await misuraRitocco();
  check(
    (dopoGomma.dipinti ?? 0) < (primaGomma.dipinti ?? 0),
    `la gomma toglie davvero (${primaGomma.dipinti ?? 0} -> ${dopoGomma.dipinti ?? 0} pixel)`,
  );
  const fotoIntatta = await pg.evaluate(() => {
    const img = window.__ed.canvas.getObjects().find((o) => o.type === "image" && !o.retouchOf);
    return img?.getSrc();
  });
  check(fotoIntatta === prima.src, "e la foto sotto resta quella di partenza");
  await pg.locator('[data-testid="stamp-mode-timbra"]').click();

  // ── 4 · IL RITOCCO SOPRAVVIVE AL SALVATAGGIO ──
  // Il livello dipinge su un canvas in memoria; il progetto salvato no. Se la
  // serializzazione non porta via i pixel, il ritocco sparisce alla riapertura
  // e nessun errore lo dice.
  const salvato = await pg.evaluate(async () => {
    const json = JSON.stringify(window.__ed.canvas.toJSON(["objectId", "retouchOf", "label"]));
    const ritocco = JSON.parse(json).objects.find((o) => o.retouchOf);
    return { presente: Boolean(ritocco), pixel: (ritocco?.src ?? "").length };
  });
  check(salvato.presente, "il livello di ritocco finisce nel progetto salvato");
  check(
    salvato.pixel > 2000,
    `il salvataggio porta con se' i pixel dipinti (${salvato.pixel} caratteri)`,
  );

  // ── 5 · E segue la foto, anche col pannello chiuso ──
  await pg.evaluate(() => {
    const objs = window.__ed.canvas.getObjects();
    const img = objs.find((o) => o.type === "image" && !o.retouchOf);
    img.set({ left: (img.left ?? 0) + 120, top: (img.top ?? 0) + 40 });
    window.__ed.canvas.fire("object:modified", { target: img });
  });
  const incollato = await pg.evaluate(() => {
    const objs = window.__ed.canvas.getObjects();
    const img = objs.find((o) => o.type === "image" && !o.retouchOf);
    const retouch = objs.find((o) => o.retouchOf);
    return retouch && img && retouch.left === img.left && retouch.top === img.top;
  });
  check(incollato, "spostando la foto il ritocco la segue, invece di restare indietro");
} catch (error) {
  check(false, `prova interrotta: ${error?.message ?? error}`);
} finally {
  await browser.close();
}

console.log(
  `\n${failures.length ? "✗" : "✓"} timbro clone: ${total - failures.length}/${total}`,
);
if (failures.length) {
  console.error(failures.map((f) => `- ${f}`).join("\n"));
  process.exit(1);
}
