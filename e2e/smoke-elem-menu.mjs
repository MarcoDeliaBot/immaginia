import { chromium } from "playwright";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";
const b = await chromium.launch(launchOptions);
const p = await b.newPage({ viewport: { width: 1200, height: 900 } });
let ok = true; const errs = [];
const noise = (s) => /Failed to load resource|ERR_TUNNEL|401|403|net::/.test(s);
p.on("console", (m) => { if (m.type()==="error" && !noise(m.text())) errs.push(m.text()); });
p.on("pageerror", (e) => errs.push(String(e)));
const check = (c,l)=>{console.log(`${c?"PASS":"FAIL"} · ${l}`); if(!c) ok=false;};
try {
  await p.goto(`${BASE_URL}/demo`, { waitUntil:"domcontentloaded", timeout:45000 });
  await p.waitForFunction(()=>!!window.__ed, { timeout:45000 });
  // apri Elementi
  await p.locator('[data-testid="sidebar-shapes"]').click();
  await p.waitForTimeout(500);
  // cerca i button
  const search = p.locator('[data-testid="shapes-search"]');
  await search.fill("button");
  await p.waitForSelector('[data-button-id]', { timeout: 10000 });
  check(true, "sezione Bottoni visibile dopo ricerca button");
  // ── QUESTA PROVA E' FALLITA IN CI, E NON SO ANCORA PERCHE' (31/7, rel. 77) ──
  //
  // Due tentativi su due, su un ramo che tocca UN SOLO markdown: nessuno aveva
  // toccato il codice, quindi l'instabilita' e' sua e su `main` era solo stata
  // fortunata. In locale NON si riproduce: 12 giri per versione, CPU rallentata
  // 8x, quattro in parallelo — zero fallimenti.
  //
  // Ho anche misurato l'ipotesi che sembrava ovvia — «la lista cresce ancora e
  // il nodo si stacca» — ed e' FALSA: dopo il primo risultato il conteggio
  // resta 16 per due secondi buoni, senza muoversi. Scritto qui perche' la
  // prossima persona non la ricontrolli.
  //
  // Quello che resta vero e verificato: il grilletto e' `opacity: 0` senza
  // hover e `1` con hover (misurato), e la riga di prima usava
  // `click({ force: true })` — che SALTA i controlli di azionabilita', compreso
  // «l'elemento riceve davvero l'evento», e non riprova se qualcosa e' fuori
  // posto. Toglierlo non e' una cura dimostrata: e' togliere l'unica cosa che
  // impediva a Playwright di accorgersi del problema.
  const card = p.locator('[data-button-id]').first().locator("xpath=..");
  await card.hover();
  const trigger = card.locator('[data-testid="element-menu-trigger"]');
  await trigger.click();
  // ── SE FALLISCE, DEVE DIRE COSA HA VISTO ──
  // Prima usciva un `TimeoutError` nudo: in CI non si poteva capire NIENTE, e
  // infatti dopo due fallimenti l'unica informazione era «non e' comparso».
  // Finche' non si riproduce, la cosa piu' utile e' che il prossimo rosso
  // arrivi con i dati addosso.
  try {
    await p.waitForSelector('[data-testid="element-menu-popover"]', { timeout: 8000 });
    check(true, "menu '...' aperto");
  } catch (e) {
    const diag = await p.evaluate(() => {
      const t = document.querySelector('[data-testid="element-menu-trigger"]');
      return {
        risultati: document.querySelectorAll("[data-button-id]").length,
        grilletti: document.querySelectorAll('[data-testid="element-menu-trigger"]').length,
        opacita: t ? getComputedStyle(t).opacity : "assente",
        popoverNelDom: document.querySelectorAll('[data-testid="element-menu-popover"]').length,
        // Chi sta davvero sotto al puntatore, al centro del grilletto: se non e'
        // il grilletto, il clic e' finito su qualcos'altro — ed e' la risposta
        // che oggi non abbiamo.
        sottoAlPunto: (() => {
          if (!t) return "nessun grilletto";
          const r = t.getBoundingClientRect();
          const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return el ? `${el.tagName}${el.getAttribute("data-testid") ? `[${el.getAttribute("data-testid")}]` : ""}` : "niente";
        })(),
      };
    }).catch((x) => ({ errore: String(x).slice(0, 80) }));
    check(false, `menu '...' NON aperto — ${JSON.stringify(diag)} · ${String(e).slice(0, 80)}`);
    throw e;
  }
  // tag mostrati
  const tagCount = await p.locator('[data-testid="element-menu-popover"] span').count();
  check(tagCount > 0, `tag mostrati nel menu (${tagCount})`);
  const hasSimilar = await p.locator('[data-testid="element-menu-similar"]').count();
  const hasReport = await p.locator('[data-testid="element-menu-report"]').count();
  check(hasSimilar > 0 && hasReport > 0, "voci 'Trova simili' e 'Segnala' presenti");
  // click Trova simili → cambia la ricerca
  await p.locator('[data-testid="element-menu-similar"]').click();
  await p.waitForTimeout(400);
  const q = await search.inputValue();
  check(q && q && q !== "button", `'Trova simili' ha cambiato la ricerca (ora: ${q})`);

  // ── VOCE 176 (26/8): I BLOCCHI STANNO SOTTO I TESTI, E SOLO LI' ───────────
  // Marco ha ribaltato la 144-A, che una card «Blocchi» in Elementi gliel'aveva
  // data: un blocco di contenuto e' un'intestazione, una citazione, un piede —
  // testo gia' impaginato, non una forma. Qui si guardano TUTTE E DUE le
  // stanze, perche' una funzione che trasloca muore quando si controlla solo
  // quella nuova e in quella vecchia resta una porta che non apre piu' niente.
  //
  // ⚠️ QUESTI CONTROLLI PRIMA STAVANO IN CODA AL FILE, DOPO `process.exit()`:
  // codice irraggiungibile dopo che il browser era gia' chiuso, quindi la
  // verifica della 144-B non ha mai girato una sola volta da quando e' stata
  // scritta (18/8). Un blocco di prove sotto l'uscita non fallisce: tace.
  await search.fill("");            // in ricerca globale ogni sezione si vede
  await p.waitForTimeout(400);
  check(
    (await p.locator('[data-testid="cat-card-blocks"]').count()) === 0,
    "176: in Elementi non c'e' piu' la card «Blocchi»",
  );
  check(
    (await p.locator('[data-testid="blocks-section"]').count()) === 0,
    "176: e in Elementi non c'e' piu' nemmeno la sezione Blocchi",
  );

  await p.locator('[data-testid="sidebar-text"]').click();
  const sezioneBlocchi = p.locator('[data-testid="blocks-section"]');
  await sezioneBlocchi.waitFor({ state: "visible", timeout: 10_000 });
  check(true, "176: la sezione Blocchi e' nel pannello Testi");
  // Esserci non basta: deve ancora lasciar cadere un blocco nel foglio. E'
  // questa la prova che nessuna funzione resta orfana — la card vecchia era
  // l'unica via d'accesso, e toglierla senza aprirne un'altra avrebbe
  // seppellito `addContentBlock` vivo.
  await sezioneBlocchi.scrollIntoViewIfNeeded();
  const primaDelBlocco = await p.evaluate(() => window.__ed.canvas.getObjects().length);
  await sezioneBlocchi.locator('[data-testid="block-header"]').click();
  await p.waitForTimeout(600);
  check(
    (await p.evaluate(() => window.__ed.canvas.getObjects().length)) > primaDelBlocco,
    "176: e da li' un blocco cade davvero nel foglio",
  );

  check(errs.length===0, `nessun errore JS (${errs.length})`);
  if (errs.length) console.log("ERR:", errs.slice(0,3).join("\n"));
} catch(e){ check(false, "eccezione: "+String(e).slice(0,150)); }
finally { await b.close(); }
console.log(ok?"\n✅ ELEM MENU OK":"\n❌ ELEM MENU FALLITO"); process.exit(ok?0:1);
