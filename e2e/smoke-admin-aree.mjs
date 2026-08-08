// ─────────────────────────────────────────────────────────────────────────────
// LA BARRA LATERALE DEL PANNELLO, E IL BLOG SCRITTO DA LI' (30/7).
//
// ── PERCHE' QUESTA PROVA CONTA PIU' DI QUANTO SEMBRI ──
// La release 50 ha insegnato la lezione nel modo caro: le cinque viste della
// Dashboard si accendevano, cambiavano colore e **non filtravano niente** — e
// nessuna prova se n'era accorta, perche' tutte guardavano la linguetta attiva
// invece dell'elenco. Un pulsante che risponde senza fare niente e' peggio di un
// pulsante che manca.
//
// Quindi qui NON si guarda quale voce e' evidenziata: si **contano le sezioni
// visibili** prima e dopo. E si verifica il motivo per cui una barra laterale e'
// meglio di dodici riquadri: che un'area si possa **mandare per link**.
// ─────────────────────────────────────────────────────────────────────────────
import { chromium } from "playwright";

import { BASE_URL } from "./e2e-base.mjs";
import { apriBlocco } from "./admin-blocchi.mjs";

const fallite = [];
const check = (c, m) => {
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const pg = await browser.newPage({ viewport: { width: 1500, height: 950 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 160)));

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

await pg.route("**/api/auth/session**", json({ user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }));
await pg.route("**/api/subscriptions/**", json({ data: null }));

// ── UN SOLO GESTORE, NON SEI GLOB SOVRAPPOSTI ──
// Il primo tentativo usava una rotta per endpoint piu' un `**/api/admin/**` di
// riserva, e il pannello rispondeva con la schermata della chiave: fra glob che
// si sovrappongono la precedenza non e' quella che sembra, e `/api/admin/me`
// finiva nella risposta vuota. Chi legge una prova non deve tenere a mente le
// regole di precedenza di Playwright: qui c'e' un `if`, e si vede.
/** Quale delle due risposte del cestino serve al blocco che sta girando. */
let cestinoScaduti = false;
/** Quante volte e' arrivata la richiesta che cancella, e come ha risposto. */
let potaChiamate = 0;
let potaTroncato = false;
let articoloInviato = null;
let slugArchiviato = null;
await pg.route("**/api/admin/**", (r) => {
  const url = r.request().url();
  const post = r.request().method() === "POST";

  if (url.includes("/api/admin/whoami"))
    return json({ ok: true, loggedIn: true, email: "marco.delia@gmail.com", role: "superuser", hasValidKey: false })(r);
  if (url.includes("/api/admin/me"))
    return json({ ok: true, role: "superuser", email: "marco.delia@gmail.com" })(r);
  if (url.includes("/api/admin/stats"))
    return json({ users: 3, projects: 5, feedback: 0, activity: 0 })(r);
  if (url.includes("/api/admin/blog")) {
    if (r.request().method() === "DELETE") {
      slugArchiviato = url.split("/api/admin/blog/")[1] ?? null;
      return json({ ok: true, slug: slugArchiviato })(r);
    }
    if (!post) {
      // Due articoli: uno del SEME (non si archivia, sta nel codice) e uno
      // scritto dal pannello. La prova guarda proprio la differenza.
      return json({
        data: [
          { slug: "misure-social", titolo: "Misure social", descrizione: "d", corpo: [], data: "2026-07-29", lang: "it", domanda: "d", seme: true },
          { slug: "scritto-dal-pannello", titolo: "Scritto dal pannello", descrizione: "d", corpo: [], data: "2026-07-30", lang: "it", domanda: "d", seme: false },
        ],
      })(r);
    }
    articoloInviato = r.request().postDataJSON()?.articolo ?? null;
    return json({ ok: true, data: { ...(articoloInviato ?? {}), corpo: articoloInviato?.corpo ?? [] } })(r);
  }
  // ── LA PROVA A VUOTO DEL CESTINO (voce 79, 7/8) ──
  // Due risposte diverse, scelte da `cestinoScaduti`: il caso normale dei
  // primi due mesi (zero scaduti) e quello con dei progetti da cancellare.
  // Servono entrambe: un riquadro che sa dire soltanto «niente» non e' stato
  // provato, e uno che sa dire soltanto «tanto» nasconde il caso di tutti i
  // giorni.
  // ── LA CANCELLAZIONE VERA (voce 79, 8/8) ──
  // Si CONTANO le chiamate, non si guarda solo la risposta: il controllo che
  // conta e' che rifiutando la conferma non ne parta nessuna.
  if (url.includes("/api/admin/cestino-pota")) {
    potaChiamate += 1;
    return json({
      ok: true, cancellati: 2, file: { quanti: 4, byte: 12_582_912 },
      troncato: potaTroncato, falliti: [],
    })(r);
  }
  if (url.includes("/api/admin/cestino-anteprima")) {
    return json(
      cestinoScaduti
        ? {
            ok: true, avvisoDal: "2026-08-07", giorni: 60,
            nelCestino: 4, scaduti: 2, prossimaScadenza: null,
            righe: [
              { tabella: "project_version", quante: 7 },
              { tabella: "public_design", quante: 1 },
              { tabella: "design_like", quante: 11 },
            ],
            file: { quanti: 4, byte: 12_582_912 },
          }
        : {
            ok: true, avvisoDal: "2026-08-07", giorni: 60,
            nelCestino: 4, scaduti: 0,
            prossimaScadenza: "2026-10-06T00:00:00.000Z",
            righe: [], file: { quanti: 0, byte: 0 },
          },
    )(r);
  }
  // Tutto il resto del pannello: vuoto ma valido, cosi' le sezioni si disegnano.
  return json({ ok: true, data: [], list: [], perDay: [] })(r);
});


/** Quante sezioni del pannello si vedono davvero (non solo esistono). */
const visibili = () =>
  pg.evaluate(() =>
    [
      "admin-stats",
      "admin-templates",
      "admin-blog",
      "admin-create-user",
    ].filter((id) => {
      const el = document.querySelector(`[data-testid="${id}"]`);
      if (!el) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }),
  );

try {
  await pg.goto(`${BASE_URL}/admin`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  const barra = await pg
    .waitForSelector('[data-testid="admin-sidebar"]', { timeout: 30_000 })
    .then(() => true)
    .catch(() => false);
  check(barra, "il pannello ha una barra delle aree");

  if (barra) {
    // ⚠️ ASPETTARE LA BARRA NON BASTA PIU', DALL'8/8. La rotaia delle aree e'
    // passata dentro `page.tsx` al LAYOUT: adesso compare col guscio, cioe'
    // prima che il pannello sia montato e prima che le sue sezioni esistano.
    // Misurare qui dava zero sezioni in «Tutto» e due dopo un clic — cioe' un
    // rosso che descriveva l'attesa, non il codice. E' la trappola gia' scritta
    // in CLAUDE.md: un selettore che c'e' gia' torna subito e le asserzioni
    // guardano la pagina di prima. Si aspetta una sezione VERA, come fa
    // `smoke-admin-mobile`.
    await pg.waitForSelector('[data-testid="admin-templates"]', { timeout: 30_000 });
    const tutte = await visibili();
    check(tutte.length >= 3, `in «Tutto» si vedono le sezioni (${tutte.join(", ")})`);

    // ── IL CONTRASTO DI TUTTA LA CONSOLE, NEI DUE TEMI (8/8) ──
    // In «Tutto» il pannello mostra tutte le sezioni insieme: e' l'unico momento
    // in cui si puo' misurare l'intera console in un colpo solo. Serve perche'
    // la conversione ai token ha toccato 594 punti in 22 file, e un grigio
    // tradotto male non si vede finche' qualcuno non apre quel pannello in
    // quel tema. Qui si misura ogni testo contro il suo fondo VERO (composito).
    // ⚠️ Le transizioni si spengono prima: una transizione a meta' restituisce
    // un colore che non e' ne' quello di partenza ne' quello di arrivo.
    // ⚠️ E c'e' un CONTROLLO POSITIVO: se la sonda si scalibra, i suoi numeri
    // sono inventati e questo blocco direbbe «tutto a posto» per sempre.
    const contrasti = await pg.evaluate(() => {
      const doc = document.documentElement;
      const s = document.createElement("style");
      s.textContent = "*,*::before,*::after{transition:none!important;animation:none!important}";
      document.head.appendChild(s);
      const cv = document.createElement("canvas");
      cv.width = cv.height = 8;
      const ctx = cv.getContext("2d", { willReadFrequently: true });
      const px = (c, b) => {
        ctx.clearRect(0, 0, 8, 8);
        if (b) { ctx.fillStyle = b; ctx.fillRect(0, 0, 8, 8); }
        ctx.fillStyle = c; ctx.fillRect(0, 0, 8, 8);
        const d = ctx.getImageData(4, 4, 1, 1).data;
        return [d[0], d[1], d[2]];
      };
      const hex = (p) => "#" + p.map((x) => x.toString(16).padStart(2, "0")).join("");
      const lum = ([r, g, b]) => {
        const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); };
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
      };
      const rat = (a, b) => {
        const l1 = lum(a), l2 = lum(b);
        const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
        return +((hi + 0.05) / (lo + 0.05)).toFixed(2);
      };
      // il fondo vero: si impilano gli sfondi semitrasparenti fino al primo opaco
      const sfondo = (e) => {
        const pila = [];
        let p = e;
        while (p) {
          const b = getComputedStyle(p).backgroundColor;
          if (b && b !== "rgba(0, 0, 0, 0)") pila.unshift(b);
          if (b && b !== "rgba(0, 0, 0, 0)" && !/0?\.\d+\)$/.test(b)) break;
          p = p.parentElement;
        }
        let base = "#ffffff";
        for (const c of pila) base = hex(px(c, base));
        return base;
      };
      const misura = (tema) => {
        if (tema === "chiaro") doc.dataset.admTema = "chiaro";
        else delete doc.dataset.admTema;
        void document.body.offsetHeight;
        const bassi = [];
        for (const e of document.querySelectorAll(".adm *")) {
          const t = e.textContent?.trim();
          if (!t || e.children.length) continue;
          const r = e.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) continue;
          const cs = getComputedStyle(e);
          const dim = parseFloat(cs.fontSize);
          const soglia = dim >= 24 || (dim >= 18.66 && +cs.fontWeight >= 700) ? 3 : 4.5;
          const bg = sfondo(e);
          const c = rat(px(cs.color, bg), px(bg));
          if (c < soglia) bassi.push(`${t.slice(0, 18)} ${c}<${soglia}`);
        }
        return bassi;
      };
      const scuro = misura("scuro");
      const chiaro = misura("chiaro");
      delete doc.dataset.admTema;
      return {
        controllo: { bianco: rat(px("#fff"), px("#000")), grigio: rat(px("#767676"), px("#fff")) },
        scuro, chiaro,
      };
    });
    check(
      contrasti.controllo.bianco === 21 && contrasti.controllo.grigio === 4.54,
      `la sonda del contrasto e' tarata (${contrasti.controllo.bianco} / ${contrasti.controllo.grigio})`,
    );
    for (const tema of ["scuro", "chiaro"]) {
      const b = contrasti[tema];
      check(
        b.length === 0,
        `tema ${tema}: ogni testo della console sta sopra la soglia${b.length ? " -> " + b.slice(0, 5).join(", ") : ""}`,
      );
    }

    // ── IL CONTROLLO CHE LA RELEASE 50 AVEVA MANCATO ──
    // Non «la voce si accende»: «le altre sezioni SPARISCONO».
    await pg.click('[data-testid="admin-area-contenuti"]');
    await pg.waitForTimeout(300);
    const contenuti = await visibili();
    check(
      contenuti.includes("admin-blog") && contenuti.includes("admin-templates"),
      `«Contenuti» mostra blog e template (${contenuti.join(", ")})`,
    );
    check(
      !contenuti.includes("admin-stats") && !contenuti.includes("admin-create-user"),
      "e NASCONDE le altre: non si limita ad accendere la voce",
    );
    check(
      contenuti.length < tutte.length,
      `si vede meno di prima (${tutte.length} → ${contenuti.length})`,
    );

    // ── LA RAGIONE PRINCIPALE DI UNA BARRA: il link ──
    const indirizzo = pg.url();
    check(indirizzo.includes("area=contenuti"), `l'indirizzo ricorda l'area (${indirizzo.split("/admin")[1]})`);

    await pg.goto(`${BASE_URL}/admin?area=persone`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await pg.waitForSelector('[data-testid="admin-sidebar"]', { timeout: 30_000 });
    await pg.waitForTimeout(400);
    const persone = await visibili();
    check(
      !persone.includes("admin-blog") && !persone.includes("admin-templates"),
      `aprendo il link si arriva gia' nell'area giusta (${persone.join(", ") || "nessuna sezione di contenuti"})`,
    );
    const attiva = await pg.getAttribute('[data-testid="admin-area-persone"]', "data-attiva");
    check(attiva === "1", "e la voce corrispondente risulta scelta");

    // ── IL BLOG SI SCRIVE DA QUI ──
    await pg.goto(`${BASE_URL}/admin?area=contenuti`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    // Il blog è un blocco richiudibile dal 2/8: prima si apre, poi si scrive.
    await apriBlocco(pg, "admin-blog", 30_000);
    await pg.waitForSelector('[data-testid="admin-blog-new"]', { timeout: 30_000 });
    await pg.click('[data-testid="admin-blog-new"]');
    await pg.waitForSelector('[data-testid="admin-blog-form"]', { timeout: 10_000 });
    await pg.fill('[data-testid="admin-blog-slug"]', "prova-dal-pannello");
    await pg.fill('[data-testid="admin-blog-titolo"]', "Una prova dal pannello");
    await pg.fill('[data-testid="admin-blog-descrizione"]', "Descrizione di prova, abbastanza lunga da somigliare a una vera.");
    await pg.fill('[data-testid="admin-blog-blocco-0"]', "Il primo paragrafo.");

    // Il collegamento alla pagina pubblica compare col solo slug: e' la PORTA,
    // ed e' il difetto che questa voce doveva evitare — scrivere dal pannello
    // senza che il sito legga niente.
    const link = await pg.getAttribute('a[href="/blog/prova-dal-pannello"]', "href").catch(() => null);
    check(link === "/blog/prova-dal-pannello", `dal modulo si arriva alla pagina pubblica (${link})`);

    await pg.click('[data-testid="admin-blog-publish"]');
    await pg.waitForTimeout(1_200);
    const inviato = articoloInviato;
    check(Boolean(inviato), "premendo «Pubblica» parte davvero una richiesta");
    check(
      inviato?.slug === "prova-dal-pannello" && inviato?.titolo === "Una prova dal pannello",
      `e porta quello che si e' scritto (${inviato?.slug})`,
    );
    check(
      Array.isArray(inviato?.corpo) && inviato.corpo[0]?.testo === "Il primo paragrafo.",
      "compreso il corpo, come STRUTTURA e non come HTML",
    );

    // ── TOGLIERE UN ARTICOLO DAL SITO (30/7) ──
    // Il buco piu' stretto della release 57: si poteva pubblicare e riscrivere,
    // non togliere. Qui si guarda la differenza fra i due articoli: quello del
    // SEME non ha il pulsante (il server lo rifiuterebbe, e un'azione che verra'
    // rifiutata non si mostra), quello scritto dal pannello si'.
    await pg.click('[data-testid="admin-blog-close"]').catch(() => {});
    const suSeme = await pg.$('[data-testid="admin-blog-archivia-misure-social"]');
    check(!suSeme, "un articolo che sta nel codice non offre di toglierlo dal sito");
    const suScritto = await pg.$('[data-testid="admin-blog-archivia-scritto-dal-pannello"]');
    check(Boolean(suScritto), "un articolo scritto dal pannello si puo' togliere");

    if (suScritto) {
      // La conferma esiste apposta: togliere una pagina pubblica non e' un
      // clic da sbaglio. Qui la si accetta, altrimenti Playwright la rifiuta
      // da sola e la richiesta non partirebbe mai.
      pg.once("dialog", (d) => d.accept());
      await suScritto.click();
      await pg.waitForTimeout(1_000);
      check(
        slugArchiviato === "scritto-dal-pannello",
        `e premendolo parte l'archiviazione di quello giusto (${slugArchiviato})`,
      );
    }
  }

  // ── LA PROVA A VUOTO DEL CESTINO (voce 79, 7/8) ──────────────────────────
  // ⚠️ SI PROVANO ENTRAMBI I CASI, e quello che conta di piu' e' il PRIMO.
  // Per i primi due mesi la risposta vera sara' sempre «zero scaduti», e uno
  // zero senza motivo si legge come un guasto: il riquadro deve dire ANCHE
  // perche' e da quando. Se provassimo solo il caso pieno, la schermata che
  // Marco vedra' davvero — quella con zero — non sarebbe provata da nessuno.
  await pg.click('[data-testid="admin-area-sistema"]');
  await apriBlocco(pg, "cestino-anteprima");

  cestinoScaduti = false;
  await pg.click('[data-testid="cestino-anteprima"]');
  await pg.waitForSelector('[data-testid="cestino-risultato"]', { timeout: 15_000 });
  const vuoto = await pg.textContent('[data-testid="cestino-risultato"]');
  check(
    /non sparirebbe niente/i.test(vuoto),
    "con zero scaduti dice che non sparirebbe niente, invece di mostrare un riquadro vuoto",
  );
  check(
    /6 ottobre 2026/.test(vuoto),
    `e dice DA QUANDO potra' sparire qualcosa (${(vuoto || "").slice(0, 90)})`,
  );

  cestinoScaduti = true;
  await pg.click('[data-testid="cestino-anteprima"]');
  await pg.waitForSelector('[data-testid="cestino-risultato"]', { timeout: 15_000 });
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="cestino-scaduti"]')?.textContent === "2",
    { timeout: 10_000 },
  );
  const pieno = await pg.textContent('[data-testid="cestino-risultato"]');
  check(true, "col cestino pieno il riquadro dice quanti progetti sparirebbero (2)");
  // ⚠️ Le righe collegate sono la ragione per cui questa prova a vuoto esiste:
  // il pericolo non e' cancellare un progetto, e' lasciare indietro cio' che
  // gli sta attaccato. Se sparissero da questo elenco, nessuno se ne
  // accorgerebbe finche' i dati non fossero gia' andati.
  check(
    /project_version/.test(pieno) && /design_like/.test(pieno),
    "e ELENCA le righe collegate che sparirebbero con lui",
  );
  check(
    /12\.0 MB|12 MB/.test(pieno),
    `e quanto spazio tornerebbe libero (${(pieno.match(/[\d.]+ MB/) || ["assente"])[0]})`,
  );

  // ── LA CANCELLAZIONE VERA (voce 79, 8/8) ────────────────────────────────
  // ⚠️ L'ORDINE DI QUESTI CONTROLLI E' IL RAGIONAMENTO. Prima che il pulsante
  // faccia qualcosa si verifica che NON lo faccia: spento a zero, e muto se la
  // conferma viene rifiutata. Una conferma che non ferma niente e' peggio di
  // non averla, perche' la si legge e ci si fida.

  // (a) a zero scaduti dev'essere SPENTO.
  cestinoScaduti = false;
  await pg.click('[data-testid="cestino-anteprima"]');
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="cestino-scaduti"]')?.textContent === "0",
    { timeout: 10_000 },
  );
  check(
    await pg.isDisabled('[data-testid="cestino-pota"]'),
    "con zero scaduti il pulsante che cancella e' spento",
  );

  // (b) col cestino pieno si accende e dice QUANTI.
  cestinoScaduti = true;
  await pg.click('[data-testid="cestino-anteprima"]');
  await pg.waitForFunction(
    () => document.querySelector('[data-testid="cestino-scaduti"]')?.textContent === "2",
    { timeout: 10_000 },
  );
  const etichetta = await pg.textContent('[data-testid="cestino-pota"]');
  check(
    /\(2\)/.test(etichetta || ""),
    `col cestino pieno si accende e dice quanti (${(etichetta || "").trim()})`,
  );

  // (c) ⚠️ IL CONTROLLO PIU' IMPORTANTE DI TUTTA LA SUITE: si RIFIUTA la
  // conferma e la richiesta non deve partire. Se questo passa per sbaglio, un
  // clic distratto cancella dati di altre persone.
  let domanda = "";
  pg.once("dialog", (d) => {
    domanda = d.message();
    return d.dismiss();
  });
  await pg.click('[data-testid="cestino-pota"]');
  await pg.waitForTimeout(1_000);
  check(potaChiamate === 0, `rifiutando la conferma NON parte niente (chiamate: ${potaChiamate})`);
  check(
    /(^|\D)2(\D|$)/.test(domanda),
    `e la domanda dice il NUMERO, non un «confermi?» generico (${domanda.slice(0, 70)})`,
  );

  // (d) accettando, parte e il riquadro dice che cosa e' successo.
  pg.once("dialog", (d) => d.accept());
  await pg.click('[data-testid="cestino-pota"]');
  await pg.waitForSelector('[data-testid="cestino-potato"]', { timeout: 15_000 });
  check(potaChiamate === 1, `accettando parte una volta sola (chiamate: ${potaChiamate})`);
  const esito = await pg.textContent('[data-testid="cestino-potato"]');
  check(
    /Cancellati/.test(esito) && /(^|\D)2(\D|$)/.test(esito),
    `e il riquadro dice quanti ne ha cancellati (${(esito || "").trim().slice(0, 70)})`,
  );

  // (e) ⚠️ IL TETTO SI DICE. Una corsa fermata dal limite che tace si legge
  // come «finito», e i progetti rimasti non li cancella piu' nessuno.
  potaTroncato = true;
  pg.once("dialog", (d) => d.accept());
  await pg.click('[data-testid="cestino-pota"]');
  // ⚠️ L'attesa sta in un `try` e il verdetto lo da' `check`. Con
  // `waitForFunction` nudo un difetto qui **fa schiantare la suite** con un
  // `TimeoutError` invece di scrivere una riga rossa: chi legge il registro
  // vede un errore di Playwright e va a cercare un guasto delle prove, non del
  // pannello. Collaudato il 7/8 zittendo il messaggio: la suite moriva a riga
  // 347 senza dire che cosa cercava.
  let avvisoTetto = "";
  try {
    await pg.waitForFunction(
      () => /restano altri/i.test(document.querySelector('[data-testid="cestino-potato"]')?.textContent || ""),
      { timeout: 15_000 },
    );
    avvisoTetto = (await pg.textContent('[data-testid="cestino-potato"]')) || "";
  } catch {
    avvisoTetto = (await pg.textContent('[data-testid="cestino-potato"]').catch(() => "")) || "(nessun riquadro)";
  }
  check(
    /restano altri/i.test(avvisoTetto),
    `quando il limite ferma la corsa il riquadro lo DICE (${avvisoTetto.trim().slice(0, 80)})`,
  );
  potaTroncato = false;

  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nAree admin: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nAree admin: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
