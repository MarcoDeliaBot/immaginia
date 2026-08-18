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
  check(errs.length===0, `nessun errore JS (${errs.length})`);
  if (errs.length) console.log("ERR:", errs.slice(0,3).join("\n"));
} catch(e){ check(false, "eccezione: "+String(e).slice(0,150)); }
finally { await b.close(); }
console.log(ok?"\n✅ ELEM MENU OK":"\n❌ ELEM MENU FALLITO"); process.exit(ok?0:1);

// ── VOCE 144-B (18/8): la sezione Blocchi vive SOLO nella sua vista ──────────
// Prima della cura stava fuori da ogni condizione e compariva in coda a
// Forme, Frecce e compagnia. Adesso: assente sulle altre viste, presente
// sulla sua, raggiungibile dalla card in home (144-A).
{
  const esiti = [];
  await p.locator('[data-testid="sidebar-shapes"]').click();
  // home: la vista e' la home quando nessuna sezione e' aperta; la card Blocchi
  // e' un pulsante col solo nome della categoria
  const cardBlocchi = p
    .locator("button")
    .filter({ hasText: /^(Blocchi|Blocks|كتل|Блокі|Блокове|Blocs|Bloky|Blokke|Blöcke|Μπλοκ|Bloques|Plokid|Blokeak|Lohkot|Blocanna|Blokovi|Blokkok|Blokkir|ブロック|블록|Blokai|Bloki|Blokok|Blokken|Blokker|Blocos|Blocuri|Блоки|Blloqe|Block|内容块)$/ })
    .first();
  const cardVisibile = await cardBlocchi.isVisible().catch(() => false);
  esiti.push([cardVisibile, "144-A: la card Blocchi esiste nella home del pannello Elementi"]);
  if (cardVisibile) {
    await cardBlocchi.click();
    const sezione = p.locator('[data-testid="blocks-section"]');
    await sezione.waitFor({ state: "visible", timeout: 10_000 });
    esiti.push([true, "144-B: la sezione Blocchi c'e' nella sua vista"]);
    // si torna alla home del pannello e si apre un'ALTRA vista: la sezione non c'e'
    await p.locator('[data-testid="elements-back"], [data-testid="sidebar-shapes"]').first().click().catch(() => {});
    await p.waitForTimeout(500);
    const altraVista = p.locator("button").filter({ hasText: /^(Tabelle|Tables|الجداول|Табліцы|Таблици|Taules|Tabulky|Tabeller|Tabellen|Πίνακες|Tablas|Tabelid|Taulak|Taulukot|Táblaí|Tablice|Táblázatok|Töflur|テーブル|테이블|Lentelės|Tabulas|Tabelli|Tabellen|Tabeller|Tabele|Tábuas|Tabele|Таблицы|Tabuľky|Tabele|Tabela|Tabeller|Таблиці|表格)$/ }).first();
    const altraVisibile = await altraVista.isVisible().catch(() => false);
    if (altraVisibile) {
      await altraVista.click();
      await p.waitForTimeout(500);
      esiti.push([
        (await p.locator('[data-testid="blocks-section"]').count()) === 0,
        "144-B: nelle altre viste la sezione Blocchi non compare piu' in coda",
      ]);
    } else {
      esiti.push([false, "144-B: non trovo la card di un'altra vista per la controprova"]);
    }
  }
  for (const [ok, nome] of esiti) check(ok, nome);
}
