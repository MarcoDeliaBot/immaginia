// ─────────────────────────────────────────────────────────────────────────────
// VOCE 134 — LA PROVA A DUE SESSIONI (il confine vero della voce).
//
// Due browser sullo stesso progetto, e le cinque domande dell'incarico:
//  1. una modifica di A compare da B entro il tempo del sondaggio;
//  2. A sposta e B colora LO STESSO oggetto: sopravvivono tutte e due;
//  3. A e B toccano lo stesso campo insieme: le due sessioni convergono allo
//     STESSO vincitore, non a due vincitori diversi;
//  4. chi non ha il permesso di scrivere non entra nella storia nemmeno
//     riconnettendosi;
//  5. chi arriva in ritardo riceve lo stato corrente, non una storia a metà.
// Più la riconnessione del disegno: si stacca la rete a uno, si riattacca,
// converge senza perdere niente e senza duplicare.
//
// ── COSA È VERO E COSA È FINTO ──
// Veri: i CLIENT — l'editor, il motore del sondaggio, la fusione del nucleo.
// Finto: il servitore, che questa prova impersona con `page.route` replicando
// il contratto delle rotte vere (registro ordinato per `seq`, autore dalla
// sessione, 403 senza scrittura per chi non può, ON CONFLICT DO NOTHING).
// Le rotte VERE sono provate altrove, chiamate davvero:
// `tests/collaborazione-simultanea-rotte.test.ts` (banco pg-proxy, 10 prove).
//
// Il passo del sondaggio qui è 700 ms (gancio `__SONDAGGIO_MS__`, stesso
// cancello E2E di `__ed`); in produzione è 2.500 ms. Le richieste si contano
// per giro e si riportano al passo di produzione: la misura sta nel riepilogo.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const PROGETTO = {
  id: "collab-134-e2e",
  name: "Collaborazione",
  json: "",
  width: 1080,
  height: 1080,
  userId: "anna",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-25T00:00:00.000Z",
  updatedAt: "2026-08-25T00:00:00.000Z",
};

const PASSO_MS = 700;
const PASSO_PRODUZIONE_MS = 2500;
const OGGETTO = "obj_prova_134";

// ── Il servitore finto, condiviso fra tutte le pagine ────────────────────────
const registro = []; // {seq, id, autore, clock, oggetto, campo, valore}
let seq = 0;
const presenze = new Map(); // utente → ultimo sondaggio (ms)
const NOMI = { anna: "Anna", bruno: "Bruno", carla: "Carla", dino: "Dino" };
const PUO_SCRIVERE = { anna: true, bruno: true, dino: true, carla: false };
const tagliati = new Set(); // chi è «senza rete» adesso
const perdiRisposta = new Set(); // il prossimo POST riuscito risponde 500
const contatori = new Map(); // utente → {get, post, prima, ultima}

const gestore = (me) => async (route) => {
  if (tagliati.has(me)) return route.abort();
  const req = route.request();
  const conta = contatori.get(me) ?? { get: 0, post: 0, prima: Date.now(), ultima: 0 };
  conta.ultima = Date.now();
  contatori.set(me, conta);
  if (req.method() === "POST") {
    conta.post += 1;
    // Il contratto della rotta vera: chi non può scrivere è respinto PRIMA
    // di qualunque scrittura — la sua operazione non entra nella storia.
    if (!PUO_SCRIVERE[me]) {
      return route.fulfill({ status: 403, contentType: "application/json", body: JSON.stringify({ error: "forbidden" }) });
    }
    let corpo = {};
    try { corpo = JSON.parse(req.postData() || "{}"); } catch {}
    for (const op of corpo.ops ?? []) {
      if (registro.some((r) => r.id === op.id)) continue; // ON CONFLICT DO NOTHING
      registro.push({ seq: ++seq, id: op.id, autore: me, clock: op.clock, oggetto: op.oggetto, campo: op.campo, valore: op.valore });
    }
    if (perdiRisposta.has(me)) {
      // Il caso peggiore della riconnessione: il server HA scritto ma la
      // risposta si perde. Il client deve rimandare, e il rinvio non duplicare.
      perdiRisposta.delete(me);
      return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "unavailable" }) });
    }
    return route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ data: { ricevute: (corpo.ops ?? []).length } }) });
  }
  conta.get += 1;
  const after = Number(new URL(req.url()).searchParams.get("after") ?? 0);
  presenze.set(me, Date.now());
  const vivi = [...presenze]
    .filter(([, at]) => Date.now() - at < 10_000)
    .map(([u]) => ({ userId: u, nome: NOMI[u] }));
  const ops = registro.filter((r) => r.seq > after);
  return route.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ data: { ops, cursore: ops.length ? ops[ops.length - 1].seq : after, presenti: vivi, me, ruolo: PUO_SCRIVERE[me] ? "editor" : "commenter" } }),
  });
};

const b = await chromium.launch(launchOptions);
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const apriSessione = async (me) => {
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  await p.addInitScript((passo) => { window.__SONDAGGIO_MS__ = passo; }, PASSO_MS);
  await p.route("**/api/projects/**", (route) =>
    route.request().method() === "PATCH"
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: "2030-01-01T00:00:00.000Z" } }) })
      : route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: PROGETTO }) }),
  );
  await p.route("**/api/quality/**", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{}" }));
  await p.route("**/api/collaboration/projects/**", gestore(me));
  await p.goto(`${BASE_URL}/editor/${PROGETTO.id}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 60000 });
  return p;
};

// L'oggetto per id, letto dentro la pagina.
const leggi = (p, campo) =>
  p.evaluate(([id, c]) => {
    const o = window.__ed?.canvas.getObjects().find((x) => x.objectId === id);
    return o ? o[c] : null;
  }, [OGGETTO, campo]);

const aspettaValore = async (p, campo, valore, timeout = 20000) => {
  await p.waitForFunction(
    ([id, c, v]) => {
      const o = window.__ed?.canvas.getObjects().find((x) => x.objectId === id);
      return !!o && o[c] === v;
    },
    [OGGETTO, campo, valore],
    { timeout },
  );
};

try {
  // ── Le due sessioni ────────────────────────────────────────────────────────
  const a = await apriSessione("anna");
  const bruno = await apriSessione("bruno");
  // Il riscaldamento del motore (progetto vuoto: 4 giri) più un margine.
  await a.waitForTimeout(PASSO_MS * 6);

  // ── La presenza: A vede Bruno, con nome ────────────────────────────────────
  await a.waitForSelector('[data-testid="presenza-avatar"]', { timeout: 20000 });
  const titoli = await a.$$eval('[data-testid="presenza-avatar"]', (nodi) => nodi.map((n) => n.title));
  check(titoli.includes("Bruno") && !titoli.includes("Anna"), `presenza: A vede Bruno e non se stessa (${JSON.stringify(titoli)})`);

  // ── 1. Una modifica di A compare da B entro il tempo del sondaggio ─────────
  await a.evaluate((id) => {
    const r = new window.__fabric.Rect({ left: 100, top: 100, width: 120, height: 80, fill: "#336699" });
    r.objectId = id;
    window.__ed.canvas.add(r);
    window.__ed.canvas.requestRenderAll();
  }, OGGETTO);
  const daQuando = Date.now();
  await bruno.waitForFunction(
    (id) => !!window.__ed?.canvas.getObjects().find((x) => x.objectId === id),
    OGGETTO,
    { timeout: 20000 },
  );
  const attesa = Date.now() - daQuando;
  check(true, `1) l'oggetto creato da A è comparso da B in ${attesa} ms (passo ${PASSO_MS} ms)`);
  check(attesa < PASSO_MS * 6, `1) …ed è arrivato entro pochi giri di sondaggio`);

  // ── 2. A sposta e B colora LO STESSO oggetto: sopravvivono tutte e due ─────
  await a.evaluate((id) => {
    const o = window.__ed.canvas.getObjects().find((x) => x.objectId === id);
    o.set({ left: 500 }); o.setCoords();
  }, OGGETTO);
  await bruno.evaluate((id) => {
    const o = window.__ed.canvas.getObjects().find((x) => x.objectId === id);
    o.set({ fill: "#00cc44" });
  }, OGGETTO);
  await aspettaValore(bruno, "left", 500);
  await aspettaValore(a, "fill", "#00cc44");
  check((await leggi(a, "left")) === 500 && (await leggi(a, "fill")) === "#00cc44", "2) da A: spostamento SUO e colore di B, insieme");
  check((await leggi(bruno, "left")) === 500 && (await leggi(bruno, "fill")) === "#00cc44", "2) da B: colore SUO e spostamento di A, insieme");

  // ── 3. Lo stesso campo, insieme: lo STESSO vincitore su tutte e due ────────
  await Promise.all([
    a.evaluate((id) => { window.__ed.canvas.getObjects().find((x) => x.objectId === id).set({ fill: "#aa0000" }); }, OGGETTO),
    bruno.evaluate((id) => { window.__ed.canvas.getObjects().find((x) => x.objectId === id).set({ fill: "#0000bb" }); }, OGGETTO),
  ]);
  await a.waitForTimeout(PASSO_MS * 6);
  const fillA = await leggi(a, "fill");
  const fillB = await leggi(bruno, "fill");
  check(
    fillA === fillB && (fillA === "#aa0000" || fillA === "#0000bb"),
    `3) conflitto sullo stesso campo: un vincitore solo (${fillA}), identico su A e su B`,
  );

  // ── 4. Chi non può scrivere non entra nella storia, nemmeno riconnettendosi ─
  const carla = await apriSessione("carla");
  await carla.waitForTimeout(PASSO_MS * 6);
  await carla.evaluate((id) => {
    const o = window.__ed.canvas.getObjects().find((x) => x.objectId === id);
    if (o) o.set({ fill: "#123456" });
  }, OGGETTO);
  await carla.waitForTimeout(PASSO_MS * 4);
  check(registro.every((r) => r.autore !== "carla"), "4) nessuna operazione di Carla nella storia");
  // «riconnettersi» = una sessione nuova che riprova da capo
  await carla.reload({ waitUntil: "domcontentloaded" });
  await carla.waitForFunction(() => !!window.__ed, { timeout: 60000 });
  await carla.waitForTimeout(PASSO_MS * 6);
  check(registro.every((r) => r.autore !== "carla"), "4) …e nemmeno dopo la riconnessione");
  check((await leggi(a, "fill")) !== "#123456", "4) il colore di Carla non è arrivato da A");
  await carla.context().close();

  // ── La riconnessione che non perde e non duplica (disegno, §5) ─────────────
  tagliati.add("anna");
  await a.evaluate((id) => {
    const o = window.__ed.canvas.getObjects().find((x) => x.objectId === id);
    o.set({ left: 777 }); o.setCoords();
  }, OGGETTO);
  await a.waitForTimeout(PASSO_MS * 4);
  check((await leggi(bruno, "left")) !== 777, "ricon.) senza rete la modifica di A NON arriva (il taglio è vero)");
  // …e il rientro passa dal caso peggiore: il server scrive, la risposta si perde.
  perdiRisposta.add("anna");
  tagliati.delete("anna");
  await aspettaValore(bruno, "left", 777, 30000);
  const copie = registro.filter((r) => r.autore === "anna" && r.campo === "left" && r.valore === 777);
  check(copie.length === 1, `ricon.) riattaccata la rete converge, e il rinvio non duplica (${copie.length} copia in storia)`);

  // ── 5. Chi arriva in ritardo riceve lo stato corrente ──────────────────────
  const dino = await apriSessione("dino");
  await dino.waitForFunction(
    (id) => !!window.__ed?.canvas.getObjects().find((x) => x.objectId === id),
    OGGETTO,
    { timeout: 30000 },
  );
  await aspettaValore(dino, "left", 777, 30000);
  const fillDino = await dino.evaluate((id) => window.__ed.canvas.getObjects().find((x) => x.objectId === id).fill, OGGETTO);
  check(fillDino === fillA, `5) il ritardatario vede lo stato corrente (left 777, fill ${fillDino}), non una storia a metà`);

  // ── La misura: quante richieste per giro, e al minuto in produzione ────────
  let richieste = 0; let giri = 0;
  for (const [utente, c] of contatori) {
    const durata = (c.ultima - c.prima) || 1;
    const giriUtente = durata / PASSO_MS;
    richieste += c.get + c.post;
    giri += giriUtente;
    console.log(`   · ${utente}: ${c.get} GET + ${c.post} POST in ${(durata / 1000).toFixed(1)} s (~${giriUtente.toFixed(0)} giri)`);
  }
  const perGiro = richieste / Math.max(giri, 1);
  const alMinutoProdotto = perGiro * (60_000 / PASSO_PRODUZIONE_MS);
  console.log(`   · media ${perGiro.toFixed(2)} richieste/giro per client → al passo di produzione (2,5 s): ~${alMinutoProdotto.toFixed(1)} richieste/minuto per client`);
  check(perGiro >= 0.5 && perGiro < 3, "misura) il sondaggio costa ~1 richiesta a giro (più le consegne), non di più");
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ collaborazione a due sessioni: tutte le verifiche superate"
  : "\n✗ collaborazione a due sessioni: fallito");
process.exit(ok ? 0 : 1);
