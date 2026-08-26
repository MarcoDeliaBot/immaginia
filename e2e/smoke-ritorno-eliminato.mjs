// ─────────────────────────────────────────────────────────────────────────────
// VOCE 229 — LA FOTO CANCELLATA CHE TORNA DA SOLA (riproduzione del 26/8).
//
// Il racconto di Marco, in tre sessioni sullo stesso progetto:
//  A. si aggiunge un'immagine: il `crea` entra nella storia delle operazioni
//     (POST /ops riuscita) e il salvataggio normale scrive il project.json;
//  B. si CANCELLA l'immagine: il project.json viene salvato SENZA l'immagine
//     (PATCH riuscita), ma la POST della coda delle operazioni si perde per
//     strada (qui: 500 senza scrittura) e la scheda si chiude — l'`elimina`
//     non arriva MAI alla storia;
//  C. si riapre il progetto: all'inizio è giusto (il json non ha l'immagine),
//     ma la storia dice ancora «quell'oggetto è vivo» e il sondaggio, finito
//     il riscaldamento, lo rimaterializza. E lo rifarebbe A OGNI apertura.
//
// La riparazione (riconciliazione all'apertura): il json salvato porta con sé
// il cursore della storia già riflesso nel disegno (`collabCursore`); le
// operazioni fino a quel cursore NON possono più contraddire la fotografia,
// che è più recente. In più la sessione che riapre SANA la storia: emette lei
// l'`elimina` mancante, così anche le altre sessioni convergono.
//
// ── COSA È VERO E COSA È FINTO ──
// Veri: l'editor, il salvataggio debounced, il motore del sondaggio, la
// fusione del nucleo. Finti: il servitore dei progetti (GET/PATCH che tengono
// il json in memoria) e il registro delle operazioni, replicati col contratto
// delle rotte vere come in `smoke-collab-due-sessioni.mjs`.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { BASE_URL, launchOptions, scattoDiagnostico } from "./smoke-env.mjs";

const PASSO_MS = 600;
const OGGETTO = "obj_foto_229";
// Dalla seconda metà della 229 le operazioni portano la pagina nella chiave
// (`p::<pagina>::<oggetto>`): nel registro si cerca l'oggetto, non la chiave
// intera — questa prova non parla di pagine, e non deve dipendere dal prefisso.
const parlaDi = (r) => r.oggetto === OGGETTO || r.oggetto.endsWith(`::${OGGETTO}`);
// Un PNG 1×1 vero: l'immagine passa dalla strada vera (fabric.Image.fromURL).
const PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

// ── Il servitore finto dei progetti: il json vive qui, come in produzione ────
const progetto = {
  id: "repro-229",
  name: "Ritorno",
  json: "",
  width: 1080,
  height: 1080,
  userId: "marco",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-26T00:00:00.000Z",
  updatedAt: "2026-08-26T00:00:00.000Z",
};

// ── Il registro finto delle operazioni, col contratto delle rotte vere ───────
const registro = []; // {seq, id, autore, clock, oggetto, campo, valore}
let seq = 0;
let perdiPost = false; // la POST della coda «rimane per strada»: 500, nessuna scrittura
let postPersi = 0;

const rotteFinte = async (p) => {
  await p.addInitScript((passo) => {
    window.__SONDAGGIO_MS__ = passo;
  }, PASSO_MS);
  await p.route("**/api/projects/**", (route) => {
    const req = route.request();
    if (req.method() === "PATCH") {
      try {
        const corpo = JSON.parse(req.postData() || "{}");
        if (typeof corpo.json === "string") progetto.json = corpo.json;
      } catch {}
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { id: progetto.id, updatedAt: new Date().toISOString() } }),
      });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: progetto }),
    });
  });
  await p.route("**/api/quality/**", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );
  await p.route("**/api/collaboration/projects/**", (route) => {
    const req = route.request();
    if (req.method() === "POST") {
      if (perdiPost) {
        postPersi += 1;
        return route.fulfill({
          status: 500,
          contentType: "application/json",
          body: JSON.stringify({ error: "unavailable" }),
        });
      }
      let corpo = {};
      try { corpo = JSON.parse(req.postData() || "{}"); } catch {}
      for (const op of corpo.ops ?? []) {
        if (registro.some((r) => r.id === op.id)) continue; // ON CONFLICT DO NOTHING
        registro.push({ seq: ++seq, id: op.id, autore: "marco", clock: op.clock, oggetto: op.oggetto, campo: op.campo, valore: op.valore });
      }
      return route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ data: { ricevute: (corpo.ops ?? []).length } }),
      });
    }
    const after = Number(new URL(req.url()).searchParams.get("after") ?? 0);
    const ops = registro.filter((r) => r.seq > after);
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        data: { ops, cursore: ops.length ? ops[ops.length - 1].seq : after, presenti: [], me: "marco", ruolo: "owner" },
      }),
    });
  });
};

const b = await chromium.launch(launchOptions);
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };

const finoA = async (cond, timeout, cosa) => {
  const da = Date.now();
  while (!cond()) {
    if (Date.now() - da > timeout) throw new Error(`tempo scaduto: ${cosa}`);
    await new Promise((r) => setTimeout(r, 100));
  }
};

const apriSessione = async () => {
  const ctx = await b.newContext();
  const p = await ctx.newPage();
  await rotteFinte(p);
  await p.goto(`${BASE_URL}/editor/${progetto.id}`, { waitUntil: "domcontentloaded", timeout: 60000 });
  await p.waitForFunction(() => !!window.__ed, { timeout: 60000 });
  return p;
};

const ceLaFoto = (p) =>
  p.evaluate((id) => !!window.__ed?.canvas.getObjects().find((x) => x.objectId === id), OGGETTO);

try {
  // ── A. L'immagine nasce: storia e json la conoscono tutti e due ────────────
  const a = await apriSessione();
  await a.waitForTimeout(PASSO_MS * 5); // il riscaldamento (progetto vuoto: 4 giri)
  await a.evaluate(
    ([id, url]) =>
      new Promise((fine) => {
        window.__fabric.Image.fromURL(url, (img) => {
          img.objectId = id;
          img.set({ left: 200, top: 200 });
          window.__ed.canvas.add(img);
          window.__ed.canvas.requestRenderAll();
          fine();
        });
      }),
    [OGGETTO, PNG],
  );
  await finoA(() => registro.some((r) => parlaDi(r) && r.campo === "crea"), 20000, "il crea nella storia");
  await finoA(() => progetto.json.includes(OGGETTO), 20000, "il json salvato con l'immagine");
  check(true, "A) l'immagine è nella storia (crea) e nel json salvato");
  await a.context().close();

  // ── B. La cancellazione: il json la registra, la storia NO ─────────────────
  perdiPost = true; // da qui la POST delle operazioni «rimane per strada»
  const bs = await apriSessione();
  await bs.waitForTimeout(PASSO_MS * 4); // riscaldamento (c'è il foglio caricato: 2 giri)
  check(await ceLaFoto(bs), "B) riaperto, l'immagine c'è");
  await bs.evaluate((id) => {
    const o = window.__ed.canvas.getObjects().find((x) => x.objectId === id);
    window.__ed.canvas.remove(o);
    window.__ed.canvas.requestRenderAll();
  }, OGGETTO);
  await finoA(() => !progetto.json.includes(OGGETTO), 20000, "il json salvato senza l'immagine");
  await finoA(() => postPersi > 0, 20000, "almeno una POST della coda persa per strada");
  check(registro.every((r) => r.campo !== "elimina"), "B) l'elimina NON è mai arrivato alla storia (la POST si è persa)");
  await bs.context().close(); // la scheda si chiude: la coda locale muore con lei
  perdiPost = false;

  // ── C. La riapertura: all'inizio è giusto, e deve RESTARE giusto ───────────
  const c = await apriSessione();
  const subito = await ceLaFoto(c);
  check(!subito, "C) appena riaperto il progetto è giusto: l'immagine cancellata non c'è");
  // ben oltre il riscaldamento e il primo giro utile (l'incarico dice ≥ 3 s)
  await c.waitForTimeout(PASSO_MS * 9);
  const tornata = await ceLaFoto(c);
  await scattoDiagnostico(c, { path: "e2e/out-repro-229-rientro.png" });
  check(!tornata, "C) dopo i giri del sondaggio l'immagine cancellata NON è ricomparsa");
  // La sanatura: chi riapre e vede la storia contraddetta dal json più recente
  // emette lui l'`elimina` mancante, così convergono anche le altre sessioni.
  await finoA(
    () => registro.some((r) => parlaDi(r) && r.campo === "elimina"),
    15000,
    "l'elimina di sanatura nella storia",
  ).then(
    () => check(true, "C) la storia è stata sanata: l'elimina mancante ora c'è"),
    () => check(false, "C) la storia è stata sanata: l'elimina mancante ora c'è"),
  );
  await c.context().close();
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ voce 229: l'immagine cancellata resta cancellata, e la storia si sana"
  : "\n✗ voce 229: la foto cancellata torna da sola (o la storia resta malata)");
process.exit(ok ? 0 : 1);
