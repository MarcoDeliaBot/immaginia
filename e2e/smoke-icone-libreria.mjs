// ─────────────────────────────────────────────────────────────────────────────
// LA LIBRERIA DA 12.000 ICONE ESISTE, ED È CARICATA A RICHIESTA (10/8)
//
// ── PERCHÉ QUESTA PROVA NASCE OGGI, MESI DOPO LA FUNZIONE ──
// Il codice c'è dal **18 luglio**. Non aveva una prova sua, e il 10 agosto
// quell'assenza è costata una voce di roadmap sbagliata: avevo letto il solo
// array `ICONS` in `shape-sidebar.tsx`, contato **48**, e concluso che il
// pannello avesse 48 icone — proponendo di aggiungerne 375 da Tabler. Ma
// Tabler è **già dentro**, insieme a Bootstrap e Material, caricato con
// `import()` dinamico appena si scrivono due lettere: **12.294 icone**
// (5.237 + 2.716 + 4.341, contate dai pacchetti).
//
// Una funzione senza prova non è solo «non verificata»: è **invisibile a chi
// legge il codice dopo**, e chi la cerca conclude che non esista. Questa prova
// esiste perché la prossima analisi trovi la libreria invece di riproporla.
//
// ── ⚠️ L'ASSERZIONE CHE CONTA ──
// Non «la sezione compare»: che un'icona presa dalla libreria **diventi un
// oggetto vettoriale sul foglio e cambi colore davvero**. Il colore si legge
// **nei pixel della tela**, non nella proprietà dell'oggetto: un `set({fill})`
// che non ridisegna passerebbe il controllo sull'oggetto e fallirebbe agli
// occhi di una persona.
//
// ── E LA LIBRERIA NON DEVE ENTRARE NEL CARICAMENTO INIZIALE ──
// Il 21/7 un import statico di `react-icons/bs` portò l'editor da 465 a 752 kB.
// Qui si verifica che **senza cercare** la sezione non esista proprio: è la
// prova che il caricamento resta differito.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});

/** Apre lo Studio senza account e porta il pannello Elementi in vista. */
const apriElementi = async (viewport) => {
  const ctx = await browser.newContext({ viewport });
  const pg = await ctx.newPage();
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));
  await pg.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 90_000 });
  await pg.waitForFunction(() => !!window.__ed, { timeout: 60_000 });
  const bottone = pg.locator('[data-testid="sidebar-shapes"]');
  if (await bottone.count()) await bottone.click();
  await pg.waitForSelector('[data-testid="shapes-search"]', { timeout: 60_000 });
  return { ctx, pg, errori };
};

/**
 * Cerca una parola e aspetta che la libreria differita sia **arrivata**.
 *
 * ⚠️ SI ASPETTANO LE ICONE, NON UNA PAROLA TRADOTTA. La prima stesura
 * aspettava che sparisse un testo che somigliasse a «caricando» — ma la
 * stringa vera è «Carico la libreria…», che quella espressione non prendeva.
 * Risultato: l'attesa tornava subito, si contava prima che il pacchetto fosse
 * scaricato, e due controlli erano rossi con il prodotto sano. È la trappola
 * già scritta in `CLAUDE.md`: una prova non si aggancia a una parola tradotta,
 * perché il testo è fatto per cambiare e un `data-testid` no.
 *
 * `attese: false` serve ai casi in cui zero è la risposta giusta (una parola
 * che non esiste): lì si aspetta un attimo e si conta quel che c'è.
 */
const cerca = async (pg, parola, attese = true) => {
  await pg.fill('[data-testid="shapes-search"]', "");
  await pg.fill('[data-testid="shapes-search"]', parola);
  await pg.waitForSelector('[data-testid="library-section"]', { timeout: 25_000 });
  if (attese) {
    await pg
      .waitForFunction(
        () => document.querySelectorAll('[data-testid="lib-icon"]').length > 0,
        { timeout: 30_000 },
      )
      .catch(() => {});
  } else {
    await pg.waitForTimeout(1_500);
  }
  return pg.locator('[data-testid="lib-icon"]').count();
};

const { ctx, pg, errori } = await apriElementi({ width: 1500, height: 1000 });

console.log("\n── 1. ⚠️ le parole che /diagrammi dichiarava mancanti TROVANO icone ──");
// Fino al 10/8 quella pagina scriveva ai visitatori «non c'è una libreria di
// icone tecniche (server, database, nuvole) per gli schemi di rete». Era falso.
const conteggi = {};
for (const parola of ["server", "database", "cloud", "router", "network"]) {
  conteggi[parola] = await cerca(pg, parola);
  check(conteggi[parola] > 0, `«${parola}» → ${conteggi[parola]} icone nella libreria`);
}

console.log("\n── 2. ⚠️ un'icona presa dalla libreria DIVENTA un oggetto vettoriale ──");
await cerca(pg, "server");
const prima = await pg.evaluate(() => window.__ed.canvas.getObjects().length);
await pg.click('[data-testid="lib-icon"]');
await pg.waitForFunction(
  (n) => window.__ed.canvas.getObjects().length > n,
  prima,
  { timeout: 15_000 },
);
const nato = await pg.evaluate(() => {
  const o = window.__ed.canvas.getObjects().at(-1);
  return { tipo: o.type, figli: o.type === "group" ? o.getObjects().length : 0 };
});
check(nato.tipo === "group", `è un gruppo vettoriale, non un'immagine (${nato.tipo})`);
check(nato.figli > 0, `e ha ${nato.figli} tracciati dentro`);

console.log("\n── 3. ⚠️ e SI RICOLORA — misurato nei pixel, non nella proprietà ──");
// Il colore si legge dipingendo e guardando la tela: un `set({fill})` che non
// ridisegna passerebbe un controllo sull'oggetto e fallirebbe a una persona.
const rossoPrima = await pg.evaluate(() => {
  const c = window.__ed.canvas;
  const d = c.getContext().getImageData(0, 0, c.getWidth(), c.getHeight()).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) n++;
  return n;
});
await pg.evaluate(() => {
  const c = window.__ed.canvas;
  c.setActiveObject(c.getObjects().at(-1));
  window.__ed.changeFillColor("#FF0000");
  c.renderAll();
});
await pg.waitForTimeout(500);
const rossoDopo = await pg.evaluate(() => {
  const c = window.__ed.canvas;
  const d = c.getContext().getImageData(0, 0, c.getWidth(), c.getHeight()).data;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60) n++;
  return n;
});
check(
  rossoDopo > rossoPrima,
  `dopo il cambio colore i pixel rossi passano da ${rossoPrima} a ${rossoDopo}`,
);
// IL CONTROLLO POSITIVO: prima del cambio non ci doveva essere rosso, sennò
// questa misura direbbe «riuscito» anche su una tela già rossa.
check(rossoPrima === 0, `e prima non ce n'era nessuno (${rossoPrima}), quindi la misura sa dire di no`);

console.log("\n── 4. ⚠️ senza cercare, la libreria NON viene scaricata ──");
// Il 21/7 un import statico di `react-icons/bs` portò l'editor da 465 a 752 kB.
// La sezione assente a campo vuoto è la prova che il caricamento resta differito.
await pg.fill('[data-testid="shapes-search"]', "");
await pg.waitForTimeout(400);
check(
  (await pg.locator('[data-testid="library-section"]').count()) === 0,
  "a campo vuoto la sezione libreria non esiste: niente migliaia di tracciati all'apertura",
);
check(
  (await pg.locator('[data-testid^="cat-card-"]').count()) > 0,
  "ma le categorie si vedono lo stesso, quindi il pannello non è vuoto",
);

console.log("\n── 5. ⚠️ le parole tecniche si vedono SENZA sapere cosa scrivere ──");
// Il difetto misurato il 10/8: la libreria esisteva ma era invisibile finché
// non scrivevi due lettere **in inglese**. Queste sono parole, non icone: non
// aggiungono un tracciato al caricamento iniziale.
check(
  (await pg.locator('[data-testid="elements-tecniche"]').count()) === 1,
  "a campo vuoto la fila «Icone tecniche» c'è",
);
const quante = await pg.locator('[data-testid^="tecnica-"]').count();
check(quante >= 5, `e porta ${quante} parole`);
check(
  (await pg.locator('[data-testid="tecnica-firewall"]').count()) === 0,
  "e NON c'è «firewall», che sulle 12.294 etichette trova zero: un pulsante vuoto è peggio di uno che manca",
);

console.log("\n── 6. ⚠️ una parola ITALIANA apre la libreria giusta ──");
// «rete» da sola trova 2 icone su 12.294, perché le etichette sono inglesi.
// Il pulsante deve tradurre l'intenzione, non il testo.
await pg.click('[data-testid="tecnica-rete"]');
await pg.waitForFunction(
  () => document.querySelectorAll('[data-testid="lib-icon"]').length > 0,
  { timeout: 30_000 },
);
const dopoRete = await pg.locator('[data-testid="lib-icon"]').count();
check(dopoRete > 2, `premendo «Rete» compaiono ${dopoRete} icone (cercando «rete» a mano sarebbero 2)`);
check(
  (await pg.inputValue('[data-testid="shapes-search"]')) === "network",
  "e il campo mostra il termine inglese, così si capisce cosa è stato cercato",
);

console.log("\n── 7. ⚠️ il conteggio non mente più quando taglia ──");
// Prima diceva «48 risultati» anche su «cloud», che di icone ne ha 130.
await cerca(pg, "cloud");
const frase = await pg.locator('[data-testid="library-section"]').innerText();
check(/130/.test(frase), `dice il totale vero, non solo i 48 mostrati («${frase.replace(/\s+/g, " ").slice(0, 80)}»)`);

const veri = errori.filter((e) => !/favicon|404|Failed to load resource/i.test(e));
check(veri.length === 0, `zero errori di pagina (${veri.slice(0, 2).join(" | ") || "nessuno"})`);
await ctx.close();

console.log("\n── 8. e funziona anche da telefono ──");
{
  const m = await apriElementi({ width: 375, height: 812 });
  const n = await cerca(m.pg, "database");
  check(n > 0, `da 375px «database» trova ${n} icone`);
  await m.ctx.close();
}

await browser.close();
console.log(`\n${fallite.length ? `${fallite.length} controlli falliti` : "tutti i controlli passati"}`);
if (fallite.length) process.exit(1);
