// ─────────────────────────────────────────────────────────────────────────────
// USCIRE DALL'EDITOR SENZA PERDERE NIENTE — la prova in browser (voce 108)
//
// ── PERCHE' NON BASTANO LE UNITARIE ──
// `tests/uscita-sicura.test.ts` prova le DECISIONI: dato un fallimento, il
// passo giusto e' «scelta». Non dice niente su cio' che conta davvero — che
// premendo Home con del lavoro in coda parta un salvataggio vero, e che
// l'indirizzo della pagina NON cambi finche' quel salvataggio non e' andato a
// buon fine. Quello si misura solo qui, guardando le PATCH e la barra degli
// indirizzi.
//
// ── COME SI FALSIFICA QUESTA PROVA ──
// Togliendo il blocco su errore (`passoDopoSalvataggio` che torna «esci»
// invece di «scelta») cadono i controlli del blocco «salvataggio fallito»: la
// pagina se ne va mentre il server sta rispondendo 500. Provato, non dedotto.
//
// ── NIENTE PAROLE TRADOTTE ──
// Solo `data-testid`: il testo dei pulsanti cambia con la lingua del browser,
// e una prova agganciata a una parola si sveglia rossa il giorno in cui
// qualcuno traduce (27/7, quattro suite cadute in un'ora).
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { BASE_URL, launchOptions } from "./smoke-env.mjs";

const b = await chromium.launch(launchOptions);
let ok = true;
const check = (c, l) => { console.log(`${c ? "PASS" : "FAIL"} · ${l}`); if (!c) ok = false; };
const dormi = (ms) => new Promise((r) => setTimeout(r, ms));

const PROGETTO = {
  id: "uscita-108",
  name: "Uscita 108",
  json: "",
  width: 1080,
  height: 1080,
  userId: "e2e",
  isTemplate: null,
  thumbnailUrl: null,
  createdAt: "2026-08-13T00:00:00.000Z",
  updatedAt: "2026-08-13T00:00:00.000Z",
};

// L'onboarding dell'editor stende un velo scuro sopra tutto dopo 900 ms: e'
// giusto che lo faccia, ma qui coprirebbe il comando che stiamo provando e
// ogni clic diventerebbe un timeout che non parla di nessun difetto. Si spegne
// come fanno le altre suite, dichiarando di averlo gia' visto.
const senzaOnboarding = (contesto) =>
  contesto.addInitScript(() => {
    try {
      localStorage.setItem("immaginia.onboarding.v1", "1");
    } catch {}
  });

/** Apre l'editor su un progetto finto e torna pagina + registro delle chiamate. */
const apriEditor = async (config = {}) => {
  const contesto = await b.newContext({ acceptDownloads: true });
  await senzaOnboarding(contesto);
  const p = await contesto.newPage();
  const stato = {
    patch: [],          // { corpo } di ogni PATCH ricevuta
    patchOk: [],        // l'istante in cui una PATCH viene CONFERMATA (200)
    post: [],           // l'istante di ogni creazione di progetto
    esito: config.esito ?? 200,
    esitoPost: config.esitoPost ?? 200,
    ritardoMs: config.ritardoMs ?? 0,
    ritardoPostMs: config.ritardoPostMs ?? 0,
    ritardoUnaVolta: config.ritardoUnaVolta ?? 0,
  };

  await p.route("**/api/projects/uscita-108**", async (route) => {
    const richiesta = route.request();
    if (richiesta.method() === "PATCH") {
      let corpo = {};
      try { corpo = JSON.parse(richiesta.postData() || "{}"); } catch {}
      stato.patch.push(corpo);
      let attesa = stato.ritardoMs;
      if (stato.ritardoUnaVolta) { attesa = stato.ritardoUnaVolta; stato.ritardoUnaVolta = 0; }
      if (attesa) await dormi(attesa);
      if (stato.esito !== 200) {
        return route.fulfill({ status: stato.esito, contentType: "application/json", body: JSON.stringify({ error: "ko" }) });
      }
      // L'istante della CONFERMA: serve a dimostrare che il progetto nuovo
      // nasce dopo, e non «insieme» o «prima».
      stato.patchOk.push(Date.now());
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: "2030-01-01T00:00:00.500Z" } }),
      });
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: PROGETTO }) });
  });

  // La creazione di un progetto nuovo: e' un'uscita anche lei.
  await p.route("**/api/projects", async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    stato.post.push(Date.now());
    if (stato.ritardoPostMs) await dormi(stato.ritardoPostMs);
    if (stato.esitoPost !== 200) {
      return route.fulfill({ status: stato.esitoPost, contentType: "application/json", body: JSON.stringify({ error: "ko" }) });
    }
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: { ...PROGETTO, id: "nato-e2e" } }),
    });
  });

  // Le altre chiamate dell'editor non c'entrano con l'uscita: si tacciono, cosi'
  // un 404 del kit colori non finisce per somigliare a un difetto nostro.
  await p.route("**/api/brand/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "[]" }));
  await p.route("**/api/quality/**", (r) => r.fulfill({ status: 200, contentType: "application/json", body: "{}" }));

  await p.goto(`${BASE_URL}/editor/uscita-108`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
  await p.waitForSelector('[data-testid="editor-back-dashboard-wordmark"]', { timeout: 20_000 });
  return { p, contesto, stato };
};

const sporca = async (p, testo = "lavoro da difendere") => {
  await p.evaluate((t) => window.__ed.addText(t), testo);
  await p.waitForTimeout(150); // la coda si riempie subito; la PATCH aspetta 500 ms
};

const fuori = (p) => !p.url().includes("/editor/uscita-108");

/**
 * Dove si e' finiti, e se ci si e' fermati.
 *
 * ⚠️ NON SI FISSA `/dashboard`. In un ambiente non autenticato quella rotta
 * rimanda all'accesso, quindi pretendere `/dashboard` significa pretendere una
 * sessione che qui non c'e' — la prova cadrebbe per l'ambiente, non per un
 * difetto. E non si contano gli eventi `framenavigated`: il redirect di
 * autenticazione e il `pushState` della sentinella ne producono parecchi
 * «stesso documento» anche quando l'intenzione e' UNA sola.
 * Quello che conta e' che si sia usciti dall'editor e che l'indirizzo non si
 * muova piu': un anello fra sentinella e pagina si vedrebbe qui.
 */
/**
 * Aspetta che sia il CLIENT a dichiararsi pulito, con scadenza.
 *
 * ⚠️ Il server puo' avere gia' tutto e il client non averlo ancora saputo: fra
 * la risposta e l'aggiornamento delle sequenze passa un istante, e asserire in
 * quell'istante produce un rosso che non descrive nessun difetto. La scadenza
 * e' corta apposta: un «resta sporco per sempre» resterebbe rosso.
 */
const attendiPulito = async (pagina, msMax = 8000) => {
  const scadenza = Date.now() + msMax;
  for (;;) {
    if (!(await sporcoSecondoLEditor(pagina))) return true;
    if (Date.now() >= scadenza) return false;
    await pagina.waitForTimeout(150);
  }
};

const catenaDopoIndietro = async (pagina, msMax = 8000) => {
  const catena = [];
  const scadenza = Date.now() + msMax;
  let fermi = 0;
  while (Date.now() < scadenza) {
    const ora = new URL(pagina.url()).pathname;
    if (catena[catena.length - 1] !== ora) {
      catena.push(ora);
      fermi = 0;
    } else {
      fermi += 1;
    }
    if (fermi >= 6) break; // ~1,5 s senza muoversi: si e' stabilizzato
    await pagina.waitForTimeout(250);
  }
  const finale = catena[catena.length - 1] ?? "";
  return {
    catena,
    finale,
    // ⚠️ NON si pretendono due campioni identici: in un ambiente non
    // autenticato `/dashboard` rimanda all'accesso, e quel passaggio e'
    // legittimo. Si pretende che la CATENA non rientri mai nell'editor —
    // un anello fra sentinella e pagina si vedrebbe esattamente li'.
    maiTornatoNellEditor: !catena.some((x) => x.includes("/editor/uscita-108")),
    fuoriAllaFine: !finale.includes("/editor/uscita-108"),
  };
};

/**
 * Chi c'e' davvero sopra il CENTRO di ognuno di questi comandi.
 *
 * ⚠️ Un `boundingBox` dice dove sta un pulsante, non se lo si puo' premere.
 * La differenza l'ha pagata questa suite il 14/8: le misure erano giuste e il
 * primo clic vero andava in timeout, perche' il cartello dell'ambiente
 * spingeva giu' la barra e il contenuto dell'editor le finiva sopra.
 */
const chiSopraIlCentro = (p, bersagli) =>
  p.evaluate((elenco) => {
    const descrivi = (el) => {
      if (!el) return "(niente)";
      const t = el.getAttribute?.("data-testid");
      const c = typeof el.className === "string" ? el.className.split(" ").slice(0, 2).join(".") : "";
      return `${el.tagName.toLowerCase()}${t ? `[${t}]` : ""}${c ? "." + c : ""}`;
    };
    return elenco.map(({ nome, sel }) => {
      const el = document.querySelector(sel);
      if (!el) return { nome, ok: false, sopra: "ASSENTE" };
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return { nome, ok: false, sopra: "NON RESO (0x0)" };
      const sopra = document.elementFromPoint(
        Math.round(r.left + r.width / 2),
        Math.round(r.top + r.height / 2),
      );
      return { nome, ok: Boolean(sopra && (sopra === el || el.contains(sopra))), sopra: descrivi(sopra) };
    });
  }, bersagli);

/**
 * Aspetta che una condizione diventi vera, con scadenza. Torna `true` se e'
 * successo. Serve a non scrivere attese a tempo cieco: «dormi due secondi e
 * spera» e' il modo in cui una prova diventa verde per fortuna.
 */
const attendiChe = async (p, condizione, msMax = 15_000) => {
  const scadenza = Date.now() + msMax;
  while (!condizione() && Date.now() < scadenza) await p.waitForTimeout(50);
  return condizione();
};

/** Riempie la finestra dei formati e preme «crea». Usata da tre blocchi. */
const chiediProgettoNuovo = async (p, primaDelClic) => {
  await p.click('[data-testid="navbar-new"]');
  await p.waitForSelector('[data-testid="np-custom-create"]', { timeout: 15_000 });
  await p.fill('[data-testid="np-custom-w"]', "800");
  await p.fill('[data-testid="np-custom-h"]', "600");
  // ⚠️ Il gancio serve a guardare il pulsante mentre e' ancora ABILITATO.
  // Guardarlo dopo il primo clic non misura niente: la creazione e' in volo,
  // quindi `disabled:pointer-events-none` lo rende trasparente al puntatore e
  // `elementFromPoint` restituisce — correttamente — il suo contenitore.
  if (primaDelClic) await primaDelClic();
  await p.click('[data-testid="np-custom-create"]');
};

/**
 * Aspetta che arrivi una PATCH nuova.
 * ⚠️ Non si misura subito dopo un clic: la finestra e' GIA' in «scelta», quindi
 * un `waitForSelector` su quello stato torna nell'istante stesso e si leggerebbe
 * il mondo di prima. È la trappola del `waitForSelector` come attesa, scritta in
 * CLAUDE.md — pagata una volta qui il 13/8.
 */
const attendiPatch = async (p, stato, quante, msMax = 12_000) => {
  const scadenza = Date.now() + msMax;
  while (stato.patch.length < quante && Date.now() < scadenza) {
    await p.waitForTimeout(100);
  }
  return stato.patch.length;
};
const sporcoSecondoLEditor = (p) =>
  p.evaluate(() => {
    const e = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  });

try {

  // ── ⚠️ I COMANDI DELLA BARRA SONO DAVVERO CLICCABILI? ──────────────────
  // Non «esistono» e non «prendono il fuoco»: sono raggiungibili dal
  // puntatore. La differenza l'ha pagata questa suite il 14/8 — passava il
  // controllo con Invio da tastiera e poi andava in timeout al primo clic
  // vero, perche' sul sito di prova il cartello dell'ambiente spinge giu' il
  // guscio dell'editor (`h-[100dvh]` + riga `absolute top-[104px]`, calcolati
  // come se l'editor partisse da y=0) e la barra finisce sotto al contenuto.
  //
  // Qui si misura con `document.elementFromPoint` al CENTRO di ogni comando:
  // se sopra quel punto non c'e' il pulsante — o un suo discendente — il
  // comando non e' cliccabile, e si dice CHI lo copre.
  {
    const { p, contesto } = await apriEditor();
    const raggiungibili = await chiSopraIlCentro(p, [
      { nome: "editor-back-dashboard-wordmark", sel: '[data-testid="editor-back-dashboard-wordmark"]' },
      { nome: "logo", sel: '[data-testid="editor-back-dashboard-wordmark"]' },
      { nome: "navbar-new", sel: '[data-testid="navbar-new"]' },
    ]);
    for (const c of raggiungibili) {
      check(c.ok, `⚠️ ${c.nome} e' raggiungibile dal puntatore (sopra il suo centro: ${c.sopra})`);
    }

    // E il clic normale di Playwright, con la conseguenza attesa: niente
    // `force`, niente coordinate inventate, niente scorciatoie da tastiera.
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForURL(() => fuori(p), { timeout: 15_000 });
    check(fuori(p), "e un clic normale sul comando Home porta davvero fuori");
    await contesto.close();
  }

  // ── IL COMANDO C'E', SI VEDE, NON COPRE IL FOGLIO, VA A TASTIERA ─────────
  {
    const { p, contesto } = await apriEditor();
    const scatola = await p.locator('[data-testid="editor-back-dashboard-wordmark"]').boundingBox();
    const foglio = await p.locator('[data-testid="editor-canvas-area"]').boundingBox();
    check(Boolean(scatola) && scatola.height >= 32, `il comando Home e' sullo schermo (h=${Math.round(scatola?.height)})`);
    const sovrapposto =
      scatola && foglio &&
      scatola.x < foglio.x + foglio.width && scatola.x + scatola.width > foglio.x &&
      scatola.y < foglio.y + foglio.height && scatola.y + scatola.height > foglio.y;
    check(!sovrapposto, `il comando non copre l'area del foglio (home y=${Math.round(scatola?.y)} h=${Math.round(scatola?.height)} · foglio y=${Math.round(foglio?.y)})`);

    await p.focus('[data-testid="editor-back-dashboard-wordmark"]');
    const haIlFuoco = await p.evaluate(() => document.activeElement?.getAttribute("data-testid") === "editor-back-dashboard-wordmark");
    check(haIlFuoco, "il comando prende il fuoco da tastiera");
    await p.keyboard.press("Enter");
    await p.waitForURL(() => fuori(p), { timeout: 15_000 });
    check(fuori(p), `progetto pulito: Invio porta fuori subito (${new URL(p.url()).pathname})`);
    await contesto.close();
  }

  // ── SU TELEFONO IL COMANDO E' ANCORA LI' ────────────────────────────────
  {
    const contesto = await b.newContext({ viewport: { width: 375, height: 812 } });
    await senzaOnboarding(contesto);
    const p = await contesto.newPage();
    await p.route("**/api/projects/uscita-108**", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: PROGETTO }) }));
    await p.goto(`${BASE_URL}/editor/uscita-108`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.waitForSelector('[data-testid="editor-back-dashboard"]', { timeout: 45_000 });
    const s = await p.locator('[data-testid="editor-back-dashboard"]').boundingBox();
    check(Boolean(s) && s.x >= 0 && s.x + s.width <= 375, `su 375px il comando sta dentro lo schermo (x=${Math.round(s?.x)} w=${Math.round(s?.width)})`);
    check(Boolean(s) && s.height >= 44, `e rispetta il tocco comodo di 44px (h=${Math.round(s?.height)})`);

    // ⚠️ IL TELEFONO E' IL CASO CRITICO: li' il cartello dell'ambiente e' alto
    // 119px invece di 43, quindi e' lo schermo dove il contenuto finiva piu'
    // facilmente sopra la barra. I riquadri qui sopra dicono solo DOVE stanno
    // i comandi; questi dicono se si possono premere.
    // Sul telefono il marchio esteso e' nascosto (`hidden sm:inline-flex`):
    // la porta del logo e' la scintilla, quindi si prova quella.
    const raggiungibiliTelefono = await chiSopraIlCentro(p, [
      { nome: "editor-back-dashboard (scintilla)", sel: '[data-testid="editor-back-dashboard"]' },
      { nome: "logo (scintilla)", sel: '[data-testid="editor-back-dashboard"]' },
      { nome: "navbar-new", sel: '[data-testid="navbar-new"]' },
    ]);
    for (const c of raggiungibiliTelefono) {
      check(c.ok, `⚠️ su 375px ${c.nome} e' raggiungibile dal puntatore (sopra: ${c.sopra})`);
    }

    // E un clic normale, con la conseguenza attesa. Niente `force`.
    await p.click('[data-testid="editor-back-dashboard"]');
    await p.waitForURL(() => fuori(p), { timeout: 15_000 });
    check(fuori(p), "⚠️ e su telefono un clic normale su Home porta davvero fuori");
    await contesto.close();
  }

  // ── PROGETTO SPORCO: PRIMA SI SALVA, POI SI ESCE ────────────────────────
  {
    const { p, contesto, stato } = await apriEditor({ ritardoMs: 1500 });
    console.log(`INFO · salvataggi prodotti dall'apertura: ${stato.patch.length}`);
    const prima = stato.patch.length;
    await sporca(p);
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForTimeout(700);
    check(!fuori(p), "durante il salvataggio la pagina resta nell'editor");
    check(stato.patch.length > prima, `il salvataggio parte subito, senza aspettare il debounce (PATCH: ${stato.patch.length})`);
    await p.waitForURL(() => fuori(p), { timeout: 20_000 });
    check(fuori(p), "a salvataggio riuscito la navigazione parte da sola");
    await contesto.close();
  }

  // ── TENTATIVI RIPETUTI: UN SALVATAGGIO SOLO, NESSUN RIENTRO NELL'EDITOR ─
  {
    const { p, contesto, stato } = await apriEditor({ ritardoMs: 1200 });
    const partenza = stato.patch.length;
    await sporca(p);
    // ⚠️ TRE CLIC DENTRO LO STESSO ISTANTE, non tre `page.click` in fila.
    // Con tre clic separati il secondo e il terzo arrivano quando la finestra
    // di attesa e' gia' sullo schermo, e finiscono sul suo velo: il velo li
    // legge come «chiudi», l'uscita viene annullata e la prova diventa rossa
    // per un motivo che non c'entra niente con la guardia. Misurato il 13/8,
    // e la prima stesura passava solo per fortuna.
    await p.evaluate(() => {
      const comando = document.querySelector('[data-testid="editor-back-dashboard-wordmark"]');
      comando.click();
      comando.click();
      comando.click();
    });
    await p.waitForURL(() => fuori(p), { timeout: 20_000 });
    check(stato.patch.length - partenza === 1, `tre clic producono UN salvataggio (${stato.patch.length - partenza})`);
    // ⚠️ L'INVARIANTE E' «UNA SOLA PATCH E NESSUN RITORNO NELL'EDITOR», NON
    // «destinazione ferma». Pretendere due campioni identici era falso: in un
    // ambiente non autenticato `/dashboard` rimanda all'accesso, e quel
    // passaggio `/dashboard` → `/sign-in` e' legittimo — lo smoke lo ammette
    // gia' nei tre blocchi dell'Indietro. Chiedere che l'indirizzo non si
    // muova significa chiedere una sessione che qui non c'e', e il rosso che
    // ne esce non descrive nessun difetto.
    // Dopo aver gia' provato che i tre clic producono una sola PATCH, qui si
    // verifica il secondo comportamento osservabile senza una sessione: la
    // catena legittima /dashboard -> /sign-in finisce fuori dall'editor e non
    // vi rientra.
    // (Stessa correzione gia' applicata ai blocchi dell'Indietro; questa
    // quarta occorrenza era rimasta indietro.)
    const catena = await catenaDopoIndietro(p);
    check(
      catena.fuoriAllaFine && catena.maiTornatoNellEditor,
      `e l'uscita non rientra mai nell'editor (${catena.catena.join(" -> ")})`,
    );
    await contesto.close();
  }

  // ── ⚠️ UNA MODIFICA ARRIVATA MENTRE LA PRIMA STA PARTENDO ───────────────
  // Il difetto: la sequenza veniva letta DENTRO il salvataggio, **dopo** gli
  // `await` che preparano il carico (il modulo di guardia e la miniatura). Se
  // B arrivava in quella finestra, il salvataggio che portava A si prendeva il
  // numero di B: quando il server confermava, l'editor dichiarava salvata
  // anche B — e uscire portava via del lavoro in silenzio.
  //
  // ⚠️ LA FINESTRA E' DI DECINE DI MILLISECONDI, quindi non si aspetta che si
  // apra da sola: si entra dentro. La miniatura viene sostituita con una che
  // scrive B e poi chiama quella vera — cioe' esattamente l'istante in cui il
  // difetto viveva. `__finestraColpita` e' il controllo positivo: se la sonda
  // non aggancia, questo blocco lo dice invece di passare per finta.
  //
  // Il primo salvataggio riesce subito, i successivi restano appesi: cosi'
  // l'unico modo in cui B puo' risultare salvata e' il difetto.
  {
    const { p, contesto, stato } = await apriEditor({ ritardoUnaVolta: 1, ritardoMs: 20_000 });
    await p.evaluate(() => window.__ed.addText("AAA prima"));
    await p.waitForTimeout(150); // il ridisegno e' finito: __ed non cambia piu'
    await p.evaluate(() => {
      const ed = window.__ed;
      const vera = ed.getThumbnail.bind(ed);
      window.__finestraColpita = false;
      ed.getThumbnail = async () => {
        window.__finestraColpita = true;
        ed.addText("BBB dopo");
        await new Promise((r) => setTimeout(r, 200));
        return vera();
      };
    });
    await p.waitForTimeout(3000);

    check(
      await p.evaluate(() => window.__finestraColpita === true),
      "controllo positivo: la sonda e' entrata nella finestra del salvataggio",
    );
    check(stato.patch.length >= 2, `sono partiti due salvataggi: A riuscito, B appeso (${stato.patch.length})`);
    check(
      String(stato.patch[0]?.json || "").includes("AAA prima") &&
        !String(stato.patch[0]?.json || "").includes("BBB dopo"),
      "il primo salvataggio portava A e soltanto A",
    );
    check(await sporcoSecondoLEditor(p), "⚠️ il successo di A NON dichiara salvata B");
    await contesto.close();
  }

  // ── SALVATAGGIO FALLITO: NESSUNA USCITA, E TRE STRADE ───────────────────
  {
    const { p, contesto, stato } = await apriEditor({ esito: 500 });
    await sporca(p, "questo non deve sparire");
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });

    check(!fuori(p), "⚠️ salvataggio fallito: la pagina NON se ne va");
    const motivo = await p.getAttribute('[data-testid="uscita-dialog"]', "data-motivo");
    check(motivo === "errore", `la finestra dice che la causa e' un errore (${motivo})`);
    for (const t of ["uscita-riprova", "uscita-scarica", "uscita-esci"]) {
      check(await p.locator(`[data-testid="${t}"]`).isVisible(), `c'e' la scelta ${t}`);
    }

    const primaDellaRiprova = stato.patch.length;
    await p.click('[data-testid="uscita-riprova"]');
    const dopo = await attendiPatch(p, stato, primaDellaRiprova + 1);
    check(dopo > primaDellaRiprova, `Riprova manda davvero un altro salvataggio (${dopo - primaDellaRiprova})`);
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });
    check(!fuori(p), "e con il server ancora rotto non porta fuori");

    await p.click('[data-testid="uscita-esci"]');
    await p.waitForSelector('[data-testid="uscita-esci-conferma"]', { timeout: 10_000 });
    check(!fuori(p), "⚠️ il primo clic su «esci senza salvare» chiede conferma, non esce");
    await p.click('[data-testid="uscita-esci-conferma"]');
    await p.waitForURL(() => fuori(p), { timeout: 15_000 });
    check(fuori(p), "dopo la conferma esplicita la navigazione parte");
    await contesto.close();
  }

  // ── ⚠️ LA COPIA DI SOCCORSO E' IL PROGETTO INTERO, E SI RIAPRE ──────────
  // Due pagine con contenuti diversi: se il file ne portasse una sola, la
  // riapertura lo direbbe. E' la prova che «scarica una copia» non e' una
  // parola sulla fiducia.
  {
    const { p, contesto } = await apriEditor({ esito: 500 });
    await sporca(p, "PAGINA UNO");
    await p.evaluate(() => window.__ed.addPage());
    await p.waitForTimeout(1200);
    await p.evaluate(() => window.__ed.addText("PAGINA DUE"));
    await p.waitForTimeout(300);
    const pagine = await p.evaluate(() => window.__ed.getPages().length);
    check(pagine === 2, `il progetto di prova ha due pagine (${pagine})`);

    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });
    const attesa = p.waitForEvent("download", { timeout: 20_000 });
    await p.click('[data-testid="uscita-scarica"]');
    const contenuto = readFileSync(await (await attesa).path(), "utf8");
    check(!fuori(p), "scaricare non porta fuori: la scelta resta da fare");

    let busta = null;
    try { busta = JSON.parse(contenuto); } catch {}
    check(busta?.v === 2 && Array.isArray(busta?.pages), "il file e' la busta di progetto, non un foglio solo");
    check(busta?.pages?.length === 2, `e contiene TUTTE le pagine (${busta?.pages?.length})`);

    // Round-trip: si svuota tutto e si riapre col meccanismo di «File → Apri».
    const ritrovate = await p.evaluate(async (json) => {
      window.__ed.loadJson(json);
      await new Promise((r) => setTimeout(r, 1200));
      const testi = [];
      for (const pagina of window.__ed.getPages()) {
        testi.push(...(pagina.json.match(/PAGINA [A-Z]+/g) || []));
      }
      const suFoglio = window.__ed.canvas.getObjects().map((o) => o.text).filter(Boolean);
      return { pagine: window.__ed.getPages().length, testi, suFoglio };
    }, contenuto);
    check(ritrovate.pagine === 2, `riaprendo il file tornano due pagine (${ritrovate.pagine})`);
    check(
      ritrovate.testi.includes("PAGINA UNO") && ritrovate.testi.includes("PAGINA DUE"),
      `e tornano i contenuti di entrambe (${ritrovate.testi.join(", ")})`,
    );
    await contesto.close();
  }

  // ── RIPROVA CHE RIESCE: SI ESCE SOLO ADESSO ─────────────────────────────
  {
    const { p, contesto, stato } = await apriEditor({ esito: 500 });
    await sporca(p);
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });
    check(!fuori(p), "col server rotto si resta nell'editor");
    stato.esito = 200; // il server torna in salute
    const prima = stato.patch.length;
    await p.click('[data-testid="uscita-riprova"]');
    await p.waitForURL(() => fuori(p), { timeout: 20_000 });
    check(stato.patch.length > prima && fuori(p), `Riprova riuscita: salva e poi esce (PATCH in piu': ${stato.patch.length - prima})`);
    await contesto.close();
  }

  // ── L'AVVISO DEL BROWSER E' ANCORA AL SUO POSTO ─────────────────────────
  {
    const { p, contesto } = await apriEditor();
    check((await sporcoSecondoLEditor(p)) === false, "controllo positivo: a progetto pulito il browser non avvisa");
    await sporca(p);
    check((await sporcoSecondoLEditor(p)) === true, "con modifiche in coda chiudere la scheda fa scattare l'avviso");
    await contesto.close();
  }

  // ── ⚠️ CHI CAMBIA IDEA MENTRE SI SALVA RESTA DOV'E' ─────────────────────
  // Esc durante l'attesa annulla l'uscita. Il pezzo che conta e' il secondo:
  // quando il salvataggio finisce BENE, la navigazione annullata non deve
  // risvegliarsi — sarebbe una pagina che se ne va da sola qualche secondo
  // dopo che qualcuno ha chiesto di restare.
  {
    const { p, contesto } = await apriEditor({ ritardoMs: 4000 });
    await sporca(p);
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="salvataggio"]', { timeout: 20_000 });
    await p.keyboard.press("Escape");
    await p.waitForSelector('[data-testid="uscita-dialog"]', { state: "detached", timeout: 10_000 });
    check(!fuori(p), "Esc chiude la finestra e non porta fuori");
    await p.waitForTimeout(6000); // il salvataggio nel frattempo riesce
    check(!fuori(p), "⚠️ l'uscita annullata non si risveglia a salvataggio riuscito");
    await contesto.close();
  }

  // ── ANCHE IL LOGO PASSA DALLA PORTA PROTETTA — MA NON COL CTRL ──────────
  {
    const { p, contesto } = await apriEditor({ esito: 500 });
    await sporca(p);
    await p.click('[data-testid="editor-back-dashboard-wordmark"]', { modifiers: ["Control"] });
    await p.waitForTimeout(600);
    check(
      await p.locator('[data-testid="uscita-dialog"]').count() === 0 && !fuori(p),
      "Ctrl+clic sul logo apre altrove e non disturba questa pagina",
    );
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });
    check(!fuori(p), "⚠️ il logo non e' piu' una porta di servizio: con un errore aperto resta");
    await contesto.close();
  }

  // ── LE ALTRE USCITE: COLLABORAZIONE ─────────────────────────────────────
  {
    const { p, contesto } = await apriEditor({ esito: 500 });
    await sporca(p);
    await p.click('[data-testid="navbar-share"]');
    // I menu Radix non si attivano coi clic sintetici (nota in CLAUDE.md):
    // si arriva con il fuoco e si preme Invio, che e' anche la strada di chi
    // naviga da tastiera.
    await p.locator('[data-testid="navbar-collaboration"]').focus();
    await p.keyboard.press("Enter");
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });
    check(!fuori(p), "⚠️ anche «gestisci collaborazione» passa dal cancello");
    await contesto.close();
  }

  // ── LE ALTRE USCITE: CREA NUOVO, CHE FALLISCE ───────────────────────────
  // ⚠️ Il progetto nuovo si crea DOPO. E se la creazione fallisce, il cancello
  // deve riaprirsi: un editor da cui non si esce piu' sarebbe peggio del
  // difetto di partenza.
  {
    const { p, contesto, stato } = await apriEditor({ esitoPost: 500 });
    await chiediProgettoNuovo(p);
    await p.waitForTimeout(1500);
    check(stato.post.length === 1, `la creazione e' stata tentata (${stato.post.length})`);
    check(!fuori(p), "creazione fallita: si resta nell'editor");

    // La prova che la guardia si e' riaperta: Home funziona ancora.
    // (La finestra dei formati resta aperta dopo un errore — si chiude col suo
    // pulsante, che non e' una parola tradotta ma un'etichetta fissa.)
    await p.click('[data-testid="newdesign-dialog"] button[aria-label="close"]');
    await p.waitForSelector('[data-testid="newdesign-dialog"]', { state: "detached", timeout: 10_000 });
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForURL(() => fuori(p), { timeout: 15_000 });
    check(fuori(p), "⚠️ dopo una creazione fallita si puo' ancora uscire");
    await contesto.close();
  }

  // ── LE ALTRE USCITE: CREA NUOVO, DUE CLIC E UN SOLO PROGETTO ────────────
  {
    const { p, contesto, stato } = await apriEditor({ ritardoPostMs: 1200 });
    await chiediProgettoNuovo(p, async () => {
      // Col pulsante ancora abilitato: e' scoperto davvero?
      const scoperto = await chiSopraIlCentro(p, [
        { nome: "np-custom-create", sel: '[data-testid="np-custom-create"]' },
      ]);
      check(scoperto[0].ok, `il pulsante «crea» e' raggiungibile dal puntatore (sopra: ${scoperto[0].sopra})`);
    });
    // Il secondo clic usa `force` di proposito: qui si prova la GUARDIA logica
    // (due clic ravvicinati = una sola creazione) mentre il pulsante e' gia'
    // disabilitato dalla creazione in corso. La cliccabilita' l'ha gia' provata
    // l'hit-test qui sopra, quindi il `force` non puo' nascondere un layout.
    await p.click('[data-testid="np-custom-create"]', { force: true }).catch(() => {});
    await p.waitForURL(() => p.url().includes("/editor/nato-e2e"), { timeout: 20_000 });
    check(stato.post.length === 1, `due clic creano UN progetto solo (${stato.post.length})`);
    const arrivoNuovo = new URL(p.url()).pathname;
    await p.waitForTimeout(1200);
    check(
      new URL(p.url()).pathname === arrivoNuovo && arrivoNuovo.includes("nato-e2e"),
      `e portano a una destinazione sola e ferma (${arrivoNuovo})`,
    );
    await contesto.close();
  }

  // ── ⚠️ CREA NUOVO DA UN PROGETTO SPORCO: IL SALVATAGGIO FALLISCE ────────
  // La domanda che questo blocco risponde non e' «si esce?» ma «si CREA?».
  // Un progetto nuovo nato mentre il vecchio non e' riuscito a salvarsi
  // sarebbe due danni in uno: il lavoro resta indietro e sul server compare
  // un progetto vuoto che nessuno ha voluto. Qui i due contatori sono
  // separati apposta — le PATCH partono (e falliscono), le POST devono
  // restare a ZERO.
  {
    const { p, contesto, stato } = await apriEditor({ esito: 500 });
    const indirizzoDiPartenza = p.url();
    await sporca(p, "lavoro che non deve restare indietro");
    await chiediProgettoNuovo(p);
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });

    check(stato.patch.length >= 1, `il salvataggio del progetto aperto e' stato tentato (${stato.patch.length})`);
    check(stato.post.length === 0, `⚠️ salvataggio fallito: NON nasce nessun progetto nuovo (${stato.post.length})`);
    check(p.url() === indirizzoDiPartenza, `e l'indirizzo non si e' mosso (${new URL(p.url()).pathname})`);

    // ⚠️ Non basta guardare subito: una creazione partita «in ritardo» sarebbe
    // lo stesso difetto, solo piu' difficile da vedere. Si lascia passare del
    // tempo e si guarda di nuovo.
    await p.waitForTimeout(2500);
    check(stato.post.length === 0, `nemmeno due secondi e mezzo dopo (${stato.post.length})`);
    // La semantica vera: l'indirizzo dell'editor non si e' mosso di un
    // carattere, e nessun progetto e' nato. Gli eventi del router non
    // c'entrano.
    check(
      p.url() === indirizzoDiPartenza,
      `e l'indirizzo dell'editor e' rimasto identico (${new URL(p.url()).pathname})`,
    );
    await contesto.close();
  }

  // ── ⚠️ CREA NUOVO DA UN PROGETTO SPORCO: IL SALVATAGGIO E' LENTO MA RIESCE ─
  // Qui non si misura SE il progetto nasce, ma QUANDO. Deve nascere dopo la
  // conferma del salvataggio, mai insieme: se partisse in parallelo, un
  // salvataggio che fallisse all'ultimo istante lascerebbe comunque il
  // progetto nuovo creato — cioe' il difetto del blocco qui sopra, mascherato
  // da una corsa vinta per fortuna.
  //
  // I due istanti si confrontano davvero: `patchOk[0]` e' il momento in cui il
  // server finto conferma, `post[0]` quello in cui arriva la creazione.
  {
    const { p, contesto, stato } = await apriEditor({ ritardoMs: 2500 });
    await sporca(p, "prima il salvataggio, poi il progetto nuovo");
    await chiediProgettoNuovo(p);

    // Mentre il salvataggio e' ancora in volo, di progetti nuovi non ce n'e'.
    await p.waitForTimeout(1300);
    check(stato.patchOk.length === 0, `a meta' attesa il salvataggio non e' ancora confermato (${stato.patchOk.length})`);
    check(stato.post.length === 0, `⚠️ e il progetto nuovo NON e' ancora nato (${stato.post.length})`);

    await p.waitForURL(() => p.url().includes("/editor/nato-e2e"), { timeout: 30_000 });
    check(stato.post.length === 1, `poi nasce, una volta sola (${stato.post.length})`);
    check(stato.patchOk.length >= 1, `e il salvataggio era stato confermato (${stato.patchOk.length})`);
    const scarto = stato.post[0] - stato.patchOk[0];
    check(scarto > 0, `⚠️ la creazione arriva DOPO la conferma del salvataggio (+${scarto} ms)`);
    await contesto.close();
  }


  // ── ⚠️ IL TITOLO E' SPORCO MENTRE LO SI SCRIVE, NON AL PRIMO INVIO ──────
  // Il campo resta col fuoco dentro: nessun blur, nessun Invio. Prima di
  // questa correzione il nome non contava come lavoro da difendere, e chi
  // scriveva un titolo e premeva Home usciva col nome vecchio.
  {
    const { p, contesto, stato } = await apriEditor({ ritardoMs: 2000 });
    await p.click('[data-testid="editor-navbar"] input:not([type="file"])');
    // ⚠️ SELEZIONA TUTTO PRIMA DI SCRIVERE. `type` accoda al valore che c'e'
    // gia' («Uscita 108»), quindi senza questa riga la prova pretendeva un
    // titolo che nessuno avrebbe mai prodotto: rossa per costruzione, e per un
    // difetto del test, non del prodotto.
    await p.keyboard.press("ControlOrMeta+a");
    await p.keyboard.type("Titolo scritto a meta'", { delay: 20 });
    await p.waitForTimeout(120); // il campo ha ancora il fuoco: nessun blur

    const hailFuocoIlCampo = await p.evaluate(
      () => document.activeElement?.tagName === "INPUT",
    );
    check(hailFuocoIlCampo, "il campo del titolo ha ancora il fuoco (nessun blur)");
    check(await sporcoSecondoLEditor(p), "⚠️ digitare il titolo rende il progetto sporco subito");

    const prima = stato.patch.length;
    // ⚠️ L'OSSERVATORE SI ARMA PRIMA DEL CLIC (14/8).
    // «salvataggio» e' uno stato TRANSITORIO: aspettarlo DOPO aver cliccato e'
    // una corsa fra la sonda e il prodotto, e la sonda puo' arrivare seconda —
    // in sviluppo la finestra dell'uscita arriva a caricamento differito e va
    // compilata a richiesta, quindi la fase passa mentre la sonda si sta
    // ancora mettendo in ascolto. Era un difetto della prova, non del codice:
    // il prodotto la fase la produce, semplicemente non aspetta noi.
    // `noWaitAfter`: il clic puo' avviare una navigazione e senza questo
    // Playwright la aspetterebbe lui, rimandando l'ascolto a quando e' tardi.
    const attesaSalvataggio = p.waitForSelector(
      '[data-testid="uscita-dialog"][data-fase="salvataggio"]',
      { timeout: 20_000 },
    );
    await Promise.all([
      attesaSalvataggio,
      p.click('[data-testid="editor-back-dashboard-wordmark"]', { noWaitAfter: true }),
    ]);
    check(!fuori(p), "⚠️ e Home non porta fuori con il titolo ancora per strada");
    await p.waitForURL(() => fuori(p), { timeout: 25_000 });
    const nomi = stato.patch.slice(prima).map((c) => c.name).filter(Boolean);
    check(nomi.length >= 1, `uscendo il titolo viene spedito (${nomi.length})`);
    check(
      nomi[nomi.length - 1] === "Titolo scritto a meta'",
      `e il server riceve proprio quello digitato (${nomi[nomi.length - 1]})`,
    );
    await contesto.close();
  }

  // ── ⚠️ IL TITOLO VUOTO NON DIVERGE ─────────────────────────────────────
  // Svuotare il campo non spedisce niente: il progetto avrebbe due nomi
  // diversi, quello sullo schermo e quello sul server. Il campo torna
  // all'ultimo titolo valido.
  {
    const { p, contesto, stato } = await apriEditor();
    const campo = '[data-testid="editor-navbar"] input:not([type="file"])';
    // ⚠️ Il conteggio si fotografa PRIMA di Invio: leggerlo dopo puo' gia'
    // includere la PATCH appena partita, e allora l'attesa cercherebbe una
    // seconda richiesta che non arrivera' mai — rossa a caso, un giorno su tre.
    const primaDelNome = stato.patch.length;
    await p.fill(campo, "Nome buono");
    await p.keyboard.press("Enter");
    await attendiPatch(p, stato, primaDelNome + 1);
    await p.fill(campo, "");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(1200);
    const mostrato = await p.inputValue(campo);
    check(mostrato === "Nome buono", `⚠️ il campo svuotato torna all'ultimo titolo valido (${mostrato})`);
    const vuoti = stato.patch.filter((c) => c.name === "").length;
    check(vuoti === 0, `e nessun nome vuoto viene spedito al server (${vuoti})`);
    await contesto.close();
  }

  // ── ⚠️ RINOMINA A LENTA, B PIU' RECENTE: SUL SERVER DEVE RESTARE B ──────
  // Due rinomine in volo insieme arrivano nell'ordine deciso dalla rete: la
  // lenta puo' atterrare per ultima e rimettere il nome vecchio. La coda
  // serializzata lo impedisce per costruzione.
  {
    const { p, contesto, stato } = await apriEditor({ ritardoUnaVolta: 2500 });
    const campo = '[data-testid="editor-navbar"] input:not([type="file"])';
    await p.fill(campo, "AAA lenta");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(300); // la prima e' partita ed e' trattenuta
    await p.fill(campo, "BBB recente");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(4000);

    const nomi = stato.patch.map((c) => c.name).filter(Boolean);
    check(nomi.length === 2, `sono partite due rinomine, una per volta (${nomi.length})`);
    check(
      nomi[nomi.length - 1] === "BBB recente",
      `⚠️ l'ULTIMA scrittura che tocca il server e' la piu' recente (${nomi[nomi.length - 1]})`,
    );
    check(!(await sporcoSecondoLEditor(p)), "e a code vuote il progetto risulta pulito");
    await contesto.close();
  }

  // ── ⚠️ RINOMINA FALLITA: HOME RESTA NELL'EDITOR ────────────────────────
  {
    const { p, contesto } = await apriEditor({ esito: 500 });
    const campo = '[data-testid="editor-navbar"] input:not([type="file"])';
    await p.fill(campo, "Nome che non passa");
    await p.keyboard.press("Enter");
    await p.waitForTimeout(1500);
    check(await sporcoSecondoLEditor(p), "una rinomina fallita lascia il progetto sporco");
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });
    const motivo = await p.getAttribute('[data-testid="uscita-dialog"]', "data-motivo");
    check(motivo === "errore", `la finestra dichiara un errore esplicito (${motivo})`);
    check(!fuori(p), "⚠️ con la rinomina fallita Home NON porta fuori");
    await contesto.close();
  }

  // ── ⚠️ OLTRE I 15 SECONDI: UNA SOLA RICHIESTA, E NESSUN «RIPROVA» ──────
  // Una PATCH che non ha ancora risposto NON e' una PATCH fallita. Offrire
  // «Riprova» qui vorrebbe dire spedire un secondo documento sopra il primo,
  // con l'ordine deciso dalla rete.
  {
    const { p, contesto, stato } = await apriEditor({ ritardoMs: 30_000 });
    await sporca(p, "richiesta che non torna");
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', {
      timeout: 30_000,
    });
    const motivo = await p.getAttribute('[data-testid="uscita-dialog"]', "data-motivo");
    check(motivo === "ambiguo", `⚠️ dopo i 15 secondi l'esito e' AMBIGUO, non «fallito» (${motivo})`);
    check(
      (await p.locator('[data-testid="uscita-riprova"]').count()) === 0,
      "⚠️ e «Riprova» non c'e': non si spedisce sopra una richiesta ancora viva",
    );
    check(stato.patch.length === 1, `una sola PATCH, non due (${stato.patch.length})`);
    check(!fuori(p), "e la pagina resta dov'e'");

    // Le altre due strade ci sono comunque: la copia locale e l'uscita esplicita.
    check(await p.locator('[data-testid="uscita-scarica"]').isVisible(), "la copia locale resta offerta");
    check(await p.locator('[data-testid="uscita-esci"]').isVisible(), "e l'uscita esplicita anche");

    await p.waitForTimeout(3000);
    check(stato.patch.length === 1, `⚠️ e restando li' non ne parte una seconda (${stato.patch.length})`);
    await contesto.close();
  }

  // ── ⚠️ «RESTA QUI», POI IL SALVATAGGIO RIESCE IN RITARDO: NON SI NAVIGA ─
  {
    const { p, contesto } = await apriEditor({ ritardoMs: 4000 });
    await sporca(p);
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="salvataggio"]', { timeout: 20_000 });
    await p.click('[data-testid="uscita-resta"]');
    await p.waitForSelector('[data-testid="uscita-dialog"]', { state: "detached", timeout: 10_000 });
    check(!fuori(p), "«Resta qui» chiude la finestra e lascia dov'era");
    await p.waitForTimeout(6000); // il salvataggio nel frattempo riesce
    check(!fuori(p), "⚠️ una risposta tardiva non porta via chi ha chiesto di restare");
    await contesto.close();
  }

  // ── ⚠️ IL TASTO INDIETRO VERO, SU PROGETTO PULITO: UN SOLO PASSO ───────
  // `page.goBack()`, non una chiamata alla nostra funzione: e' l'unico modo
  // di sapere che la cronologia si comporta davvero cosi'.
  {
    const contesto = await b.newContext();
    await senzaOnboarding(contesto);
    const p = await contesto.newPage();
    await p.route("**/api/projects/uscita-108**", (r) =>
      r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: PROGETTO }) }));
    // Si arriva DA una pagina vera, così «indietro» ha un posto dove tornare.
    // Si arriva DA una pagina vera, cosi' «indietro» ha un posto dove tornare.
    await p.goto(`${BASE_URL}/dashboard`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.goto(`${BASE_URL}/editor/uscita-108`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.waitForSelector('[data-testid="editor-back-dashboard-wordmark"]', { timeout: 45_000 });

    await p.goBack();
    await p.waitForTimeout(1500);
    check(
      (await p.locator('[data-testid="uscita-dialog"]').count()) === 0,
      "⚠️ progetto mai modificato: Indietro non incontra nessuna finestra",
    );
    const dovePulito = await catenaDopoIndietro(p);
    check(
      dovePulito.fuoriAllaFine && dovePulito.maiTornatoNellEditor,
      `e l'Indietro porta fuori e non rientra mai (${dovePulito.catena.join(" → ")})`,
    );
    await contesto.close();
  }

  // ── ⚠️ IL TASTO INDIETRO VERO, SU PROGETTO SPORCO ──────────────────────
  // Si resta, si salva, e poi si torna indietro una volta sola: non due, e
  // senza rimbalzare avanti e indietro.
  {
    const contesto = await b.newContext();
    await senzaOnboarding(contesto);
    const p = await contesto.newPage();
    const patch = [];
    await p.route("**/api/projects/uscita-108**", async (route) => {
      if (route.request().method() === "PATCH") {
        patch.push(1);
        await dormi(800);
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: "2030-01-01T00:00:00.500Z" } }),
        });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: PROGETTO }) });
    });
    // Si arriva DA una pagina vera, cosi' «indietro» ha un posto dove tornare.
    await p.goto(`${BASE_URL}/dashboard`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.goto(`${BASE_URL}/editor/uscita-108`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
    await p.waitForSelector('[data-testid="editor-back-dashboard-wordmark"]', { timeout: 20_000 });
    await p.evaluate(() => window.__ed.addText("lavoro da difendere"));
    await p.waitForTimeout(200);

    await p.goBack();
    await p.waitForTimeout(600);
    check(!fuori(p), "⚠️ con lavoro in sospeso l'Indietro NON porta via");
    check(patch.length >= 1, `e fa partire il salvataggio (${patch.length})`);

    await p.waitForURL(() => !p.url().includes("/editor/uscita-108"), { timeout: 25_000 });
    const doveSporco = await catenaDopoIndietro(p);
    check(
      doveSporco.fuoriAllaFine,
      `⚠️ poi l'Indietro porta davvero fuori dall'editor (${doveSporco.finale})`,
    );
    check(
      doveSporco.maiTornatoNellEditor,
      `e non rimbalza: nessun anello fra sentinella e pagina (${doveSporco.catena.join(" → ")})`,
    );
    await contesto.close();
  }


  // ── ⚠️ INDIETRO CON SOLO IL TITOLO SPORCO, E IL CAMPO ANCORA ATTIVO ─────
  // È la regressione che né il Back su progetto pulito né quello su disegno
  // sporco riescono a vedere: qui il canvas non è mai stato toccato, quindi
  // `queueSave` non è mai passato e la sentinella la deve armare la RINOMINA.
  // Se non lo fa, l'Indietro non incontra niente e il titolo se ne va con la
  // pagina — senza un errore, senza una finestra, senza niente.
  {
    const contesto = await b.newContext();
    await senzaOnboarding(contesto);
    const p = await contesto.newPage();
    const patch = [];
    await p.route("**/api/projects/uscita-108**", async (route) => {
      if (route.request().method() === "PATCH") {
        let corpo = {};
        try { corpo = JSON.parse(route.request().postData() || "{}"); } catch {}
        patch.push(corpo);
        await dormi(1200); // lenta apposta: la finestra deve restare visibile
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: "2030-01-01T00:00:00.500Z" } }),
        });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: PROGETTO }) });
    });
    // Si arriva DA una pagina vera, cosi' «indietro» ha un posto dove tornare.
    await p.goto(`${BASE_URL}/dashboard`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.goto(`${BASE_URL}/editor/uscita-108`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.waitForSelector('[data-testid="editor-back-dashboard-wordmark"]', { timeout: 45_000 });

    // Solo il titolo, e il fuoco resta nel campo: nessun blur, nessun Invio.
    await p.click('[data-testid="editor-navbar"] input:not([type="file"])');
    await p.keyboard.press("ControlOrMeta+a");
    await p.keyboard.type("Solo il titolo", { delay: 20 });
    const fuocoDentro = await p.evaluate(() => document.activeElement?.tagName === "INPUT");
    check(fuocoDentro, "il campo del titolo ha ancora il fuoco");
    const canvasIntatto = await p.evaluate(
      () => window.__ed.canvas.getObjects().filter((o) => o.name !== "clip").length,
    );
    check(canvasIntatto === 0, `il disegno non e' stato toccato (${canvasIntatto} oggetti)`);

    await p.goBack();
    await p.waitForTimeout(500);
    check(
      p.url().includes("/editor/uscita-108"),
      "⚠️ con il solo titolo sporco l'Indietro NON porta via: la sentinella l'ha armata la rinomina",
    );

    await p.waitForURL(() => !p.url().includes("/editor/uscita-108"), { timeout: 25_000 });
    const doveNome = await catenaDopoIndietro(p);
    check(
      doveNome.fuoriAllaFine && doveNome.maiTornatoNellEditor,
      `poi l'Indietro porta fuori e non rientra mai (${doveNome.catena.join(" → ")})`,
    );
    const nomi = patch.map((c) => c.name).filter(Boolean);
    check(
      nomi[nomi.length - 1] === "Solo il titolo",
      `⚠️ e il titolo e' stato confermato prima di andarsene (${nomi[nomi.length - 1]})`,
    );
    await contesto.close();
  }

  // ── ⚠️ SOVRAPPOSIZIONE VERA: DUE BARRIERE, NON UN SONNO ────────────────
  // La stesura precedente sarebbe passata anche SENZA il mutex: il corpo del
  // 409 leggeva `server.updatedAt` **dopo** il sonno, quindi restituiva gia'
  // il timestamp mosso da B e il ritentativo ripartiva allineato per caso. Un
  // verde che non distingue le due implementazioni non e' una verifica.
  //
  // Due barriere, e la seconda si OSSERVA invece di cronometrarla:
  //  1. il PRIMO salvataggio del disegno prende un 409 immediato, con il
  //     timestamp catturato in quell'istante;
  //  2. il RITENTATIVO viene trattenuto dal route; il test aspetta di vederlo
  //     e SOLO ALLORA manda B.
  //
  // ⚠️ DUE BANDIERE DISTINTE, e la differenza non e' cosmetica:
  //  · `retryOsservato` resta accesa per sempre — serve solo ad aspettare;
  //  · `ritentativoInVolo` e' accesa SOLO durante la trattenuta, e si spegne
  //    in `finally`. Con una bandiera sola, B — inviata correttamente DOPO il
  //    ritentativo — sarebbe stata contata «durante», e la prova avrebbe
  //    dichiarato rotto un comportamento giusto.
  {
    const contesto = await b.newContext();
    await senzaOnboarding(contesto);
    const p = await contesto.newPage();

    const APERTURA = "2030-01-01T00:00:00.000Z";
    const DOPO_IL_CONFLITTO = "2031-01-01T00:00:00.000Z";
    const server = { name: PROGETTO.name, json: "", updatedAt: APERTURA };
    const registro = [];
    let disegniVisti = 0;
    let retryOsservato = false;      // si accende e resta: serve ad aspettare
    let ritentativoInVolo = false;   // accesa SOLO durante la trattenuta
    let nomiDuranteLaTrattenuta = 0;

    await p.route("**/api/projects/uscita-108**", async (route) => {
      const richiesta = route.request();
      if (richiesta.method() !== "PATCH") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: { ...PROGETTO, ...server } }),
        });
      }
      let corpo = {};
      try { corpo = JSON.parse(richiesta.postData() || "{}"); } catch {}
      const tipo = typeof corpo.json === "string" ? "disegno" : "nome";
      const atteso = corpo.attesoUpdatedAt ?? null;

      if (tipo === "nome") {
        // Le rinomine non mandano il riferimento: passano sempre, ed e'
        // proprio questo che sposta l'orologio sotto i piedi del disegno.
        if (ritentativoInVolo) nomiDuranteLaTrattenuta += 1;
        server.name = corpo.name;
        server.updatedAt = new Date(Date.parse(server.updatedAt) + 1000).toISOString();
        registro.push({ tipo, atteso, esito: 200, nome: corpo.name });
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: server.updatedAt } }),
        });
      }

      disegniVisti += 1;

      // BARRIERA 1 — conflitto immediato, con il timestamp di ADESSO.
      if (disegniVisti === 1) {
        server.updatedAt = DOPO_IL_CONFLITTO; // qualcun altro ha scritto
        const istantanea = server.updatedAt;
        registro.push({ tipo, atteso, esito: 409 });
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({ error: "conflitto", updatedAt: istantanea }),
        });
      }

      // BARRIERA 2 — il ritentativo si trattiene, e lo si dichiara.
      if (disegniVisti === 2) {
        retryOsservato = true;
        ritentativoInVolo = true;
        try {
          await dormi(900);
        } finally {
          ritentativoInVolo = false;
        }
      }

      // ⚠️ RIFERIMENTO OBBLIGATORIO E IDENTICO. Accettare `null` vorrebbe dire
      // lasciar passare un client che ha smesso di dichiarare su quale
      // versione sta scrivendo — cioe' proprio la cosa che la guardia esiste
      // per impedire. Qui un riferimento assente e' un conflitto come un
      // riferimento sbagliato. La validazione avviene DOPO la trattenuta,
      // contro lo stato di adesso.
      if (atteso === null || atteso !== Date.parse(server.updatedAt)) {
        registro.push({ tipo, atteso, esito: 409, adesso: Date.parse(server.updatedAt) });
        return route.fulfill({
          status: 409,
          contentType: "application/json",
          body: JSON.stringify({ error: "conflitto", updatedAt: server.updatedAt }),
        });
      }
      server.json = corpo.json;
      server.updatedAt = new Date(Date.parse(server.updatedAt) + 1000).toISOString();
      registro.push({ tipo, atteso, esito: 200 });
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: server.updatedAt } }),
      });
    });

    await p.goto(`${BASE_URL}/editor/uscita-108`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
    await p.waitForSelector('[data-testid="editor-back-dashboard-wordmark"]', { timeout: 20_000 });
    const campo = '[data-testid="editor-navbar"] input:not([type="file"])';

    await p.evaluate(() => window.__ed.addText("DISEGNO NUOVO"));

    // Si aspetta la barriera, non un tempo.
    const barriera = await attendiChe(p, () => retryOsservato, 15_000);
    check(barriera, "controllo positivo: il ritentativo del disegno e' arrivato ed e' trattenuto");

    // SOLO ADESSO si prova a infilare B.
    await p.fill(campo, "BBB definitivo");
    await p.keyboard.press("Enter");

    const finito = await attendiChe(
      p,
      () => server.name === "BBB definitivo" && String(server.json).includes("DISEGNO NUOVO"),
      20_000,
    );
    check(finito, "il server ha ricevuto sia il disegno nuovo sia il titolo B");
    check(
      nomiDuranteLaTrattenuta === 0,
      `⚠️ B non ha scavalcato il ritentativo: la fila l'ha trattenuta (${nomiDuranteLaTrattenuta})`,
    );
    const conflitti = registro.filter((r) => r.esito === 409);
    check(
      conflitti.length === 1,
      `⚠️ un solo conflitto, quello vero: nessun 409 autoprodotto (${conflitti.length})`,
    );
    const ritentativo = registro.filter((r) => r.tipo === "disegno")[1];
    check(
      ritentativo?.atteso === Date.parse(DOPO_IL_CONFLITTO),
      `⚠️ il ritentativo porta il riferimento ESATTO del 409 (${ritentativo?.atteso}, atteso ${Date.parse(DOPO_IL_CONFLITTO)})`,
    );
    check(server.name === "BBB definitivo", `sul server resta il titolo B (${server.name})`);
    check(String(server.json).includes("DISEGNO NUOVO"), "e il JSON del server e' quello nuovo");
    check(await attendiPulito(p), "⚠️ l'editor e' pulito, non fallito");
    check(
      (await p.locator('[data-testid="uscita-dialog"]').count()) === 0,
      "nessuna finestra d'errore e' comparsa",
    );
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForURL(() => fuori(p), { timeout: 20_000 });
    check(fuori(p), "e Home porta fuori subito, senza scelte da fare");
    await contesto.close();
  }

  // ── ⚠️ USCITA CON UN SALVATAGGIO ANCORA IN CODA (non in volo) ──────────
  // Un disegno accodato DIETRO una rinomina lenta non ha ancora un
  // `AbortController`: nessun `abort()` lo raggiunge. Senza l'epoca di
  // abbandono partirebbe comunque, dopo che la persona se n'e' andata —
  // salvando esattamente cio' che aveva rifiutato di salvare.
  //
  // ⚠️ IL PREDECESSORE SI TRATTIENE CON UNA BARRIERA, NON CON UN RITARDO.
  // Con un ritardo di pochi secondi il disegno partirebbe **prima** che
  // compaia la scelta, e la prova non misurerebbe niente. Qui la rinomina
  // resta appesa a una promessa che rilascia il test: cosi' l'attesa scade
  // davvero, si arriva alla scelta ambigua, e solo allora si esce.
  {
    let sblocca = () => {};
    const barrieraRinomina = new Promise((risolvi) => { sblocca = risolvi; });
    const contesto = await b.newContext();
    await senzaOnboarding(contesto);
    const p = await contesto.newPage();
    const patch = [];
    let rinominaAlRoute = false;

    await p.route("**/api/projects/uscita-108**", async (route) => {
      const richiesta = route.request();
      if (richiesta.method() !== "PATCH") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: PROGETTO }),
        });
      }
      let corpo = {};
      try { corpo = JSON.parse(richiesta.postData() || "{}"); } catch {}
      patch.push(corpo);
      if (typeof corpo.name === "string") {
        rinominaAlRoute = true;
        await barrieraRinomina; // appesa finche' non la rilascia il test
      }
      // La richiesta puo' essere stata abortita nel frattempo: `fulfill`
      // solleva, e non e' un difetto — e' l'abbandono che ha funzionato.
      try {
        return await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ data: { id: PROGETTO.id, updatedAt: "2030-01-01T00:00:00.500Z" } }),
        });
      } catch {
        return undefined;
      }
    });

    await p.goto(`${BASE_URL}/editor/uscita-108`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
    await p.waitForSelector('[data-testid="editor-back-dashboard-wordmark"]', { timeout: 20_000 });

    await p.fill('[data-testid="editor-navbar"] input:not([type="file"])', "Rinomina appesa");
    await p.keyboard.press("Enter");
    check(
      await attendiChe(p, () => rinominaAlRoute, 10_000),
      "controllo positivo: la rinomina e' arrivata al route ed e' trattenuta",
    );

    await p.evaluate(() => window.__ed.addText("NON DEVE PARTIRE"));
    await p.waitForTimeout(700); // il debounce e' scaduto: il lavoro e' in coda
    const disegniPrima = patch.filter((c) => typeof c.json === "string").length;
    check(disegniPrima === 0, `il disegno e' in coda dietro la rinomina, non partito (${disegniPrima})`);

    // L'attesa scade davvero: la scelta che compare e' quella ambigua.
    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 40_000 });
    const motivo = await p.getAttribute('[data-testid="uscita-dialog"]', "data-motivo");
    check(motivo === "ambiguo", `con la richiesta appesa l'esito e' ambiguo (${motivo})`);

    await p.click('[data-testid="uscita-esci"]');
    await p.waitForSelector('[data-testid="uscita-esci-conferma"]', { timeout: 10_000 });
    await p.click('[data-testid="uscita-esci-conferma"]');
    await p.waitForURL(() => fuori(p), { timeout: 15_000 });

    // Si rilascia la barriera: se l'epoca non funzionasse, la fila
    // riprenderebbe e il disegno partirebbe adesso.
    sblocca();
    const partito = await attendiChe(
      p,
      () => patch.some((c) => typeof c.json === "string"),
      3000,
    );
    check(
      !partito,
      `⚠️ dopo l'uscita il salvataggio accodato NON parte, nemmeno sbloccando la fila (${patch.filter((c) => typeof c.json === "string").length})`,
    );
    await contesto.close();
  }

  // ── ⚠️ CHIUDERE LA SCHEDA CON IL TITOLO ANCORA NEL DEBOUNCE ────────────
  // `beforeunload` avvisa, ma deve anche far PARTIRE quello che è in coda —
  // il nome compreso. Qui si misura che il flush spedisca davvero il titolo.
  {
    const { p, contesto, stato } = await apriEditor();
    const campo = '[data-testid="editor-navbar"] input:not([type="file"])';
    const prima = stato.patch.length;
    await p.click(campo);
    await p.keyboard.press("ControlOrMeta+a");
    await p.keyboard.type("Titolo in coda", { delay: 10 });
    await p.waitForTimeout(100); // meno del debounce da 500 ms: e' ancora in coda

    const bloccato = await sporcoSecondoLEditor(p);
    check(bloccato, "chiudere la scheda con il titolo in coda fa scattare l'avviso");
    const arrivate = await attendiPatch(p, stato, prima + 1, 6000);
    check(arrivate > prima, `⚠️ e il flush spedisce davvero il titolo (${arrivate - prima})`);
    const nomi = stato.patch.slice(prima).map((c) => c.name).filter(Boolean);
    check(
      nomi.includes("Titolo in coda"),
      `il nome spedito e' quello digitato (${nomi.join(", ") || "nessuno"})`,
    );
    await contesto.close();
  }

  // ── LA DEMO NON FINGE DI SALVARE, E NON SALVA MAI ───────────────────────
  {
    const contesto = await b.newContext({ acceptDownloads: true });
    await senzaOnboarding(contesto);
    const p = await contesto.newPage();
    const patchDemo = [];
    await p.route("**/api/projects/**", (route) => {
      if (route.request().method() === "PATCH") patchDemo.push(route.request().url());
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { id: "demo" } }) });
    });
    await p.goto(`${BASE_URL}/demo`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await p.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
    await p.waitForSelector('[data-testid="editor-back-dashboard-wordmark"]', { timeout: 20_000 });
    await p.evaluate(() => window.__ed.addText("prova in demo"));
    await p.waitForTimeout(1800); // si lascia scadere il debounce da 500 ms
    await p.evaluate(() => window.__ed.addText("e un altro"));
    await p.waitForTimeout(1800);

    await p.click('[data-testid="editor-back-dashboard-wordmark"]');
    await p.waitForSelector('[data-testid="uscita-dialog"][data-fase="scelta"]', { timeout: 20_000 });
    const motivo = await p.getAttribute('[data-testid="uscita-dialog"]', "data-motivo");
    check(motivo === "demo", `in demo la finestra dichiara la demo, non un errore (${motivo})`);
    check(patchDemo.length === 0, `⚠️ in demo non parte NESSUN salvataggio, per tutta la sessione (${patchDemo.length})`);
    check(await p.locator('[data-testid="uscita-riprova"]').count() === 0, "e non offre di riprovare qualcosa che non puo' riuscire");

    // ── ⚠️ LA COPIA DI SOCCORSO NON SI OFFRE IN DEMO (voce 105) ────────────
    // Fino al 14/8 questa prova pretendeva l'opposto: cliccava `uscita-scarica`
    // e leggeva il file per controllare che ci fosse dentro il lavoro. Era
    // coerente con la voce 108 — quella riga e' la rete di sicurezza per chi non
    // riesce a salvare un progetto VERO — ed era, senza che nessuno lo avesse
    // deciso, la via per portare fuori il risultato dalla demo senza
    // registrarsi: cioe' esattamente cio' che la voce 105 chiude, riaperto
    // dalla porta di servizio e per giunta nel momento in cui una persona e'
    // piu' disposta a cliccare qualunque cosa pur di non perdere il lavoro.
    // Adesso al suo posto c'e' l'unica strada che risolve il problema che la
    // finestra ha appena descritto.
    let scaricati = 0;
    p.on("download", () => { scaricati += 1; });
    check(
      await p.locator('[data-testid="uscita-scarica"]').count() === 0,
      "in demo la copia di soccorso NON si offre",
    );
    check(
      await p.locator('[data-testid="uscita-registrati"]').count() === 1,
      "al suo posto c'e' la registrazione",
    );

    await p.click('[data-testid="uscita-esci"]');
    await p.waitForSelector('[data-testid="uscita-esci-conferma"]', { timeout: 10_000 });
    await p.click('[data-testid="uscita-esci-conferma"]');
    await p.waitForURL((u) => !String(u).includes("/demo"), { timeout: 15_000 });
    check(!p.url().includes("/demo"), "dalla demo si esce dopo una conferma esplicita");
    check(patchDemo.length === 0, `e nemmeno uscendo la demo scrive niente (${patchDemo.length})`);
    check(scaricati === 0, `e non e' uscito nessun file (${scaricati})`);
    await contesto.close();
  }
} catch (e) {
  console.log("FAIL · eccezione:", String(e));
  ok = false;
} finally {
  await b.close();
}

console.log(ok
  ? "\n✓ uscita dall'editor: tutte le verifiche superate"
  : "\n✗ uscita dall'editor: fallito");
process.exit(ok ? 0 : 1);
