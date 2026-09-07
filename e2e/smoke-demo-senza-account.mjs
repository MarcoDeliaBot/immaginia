import { chromium } from "playwright";
import { BASE_URL } from "./e2e-base.mjs";

// ─────────────────────────────────────────────────────────────────────────────
// LE PAGINE PUBBLICHE, VISTE DA CHI NON HA UN ACCOUNT (9/8, Marco)
//
// ── PERCHE' ESISTE ──
// Il 9/8 e' venuto fuori che `/api/images` rispondeva **401** a chiunque non
// avesse un account: sulla demo — l'unica superficie dell'editor senza account,
// dove mandano le pagine-strumento e la pagina degli annunci `/prova` — il
// pannello «Immagini» era vuoto. Quel lucchetto arrivava dal commit di
// fondazione, dal fork iniziale, e c'e' rimasto **fino a ieri**.
//
// ⚠️ NESSUN CANCELLO POTEVA VEDERLO, e la ragione e' strutturale: tutte le
// prove del browser **mockano** le API con `page.route`, quindi non guardano
// mai che cosa risponde il server vero a chi arriva senza sessione. Una prova
// che finge la risposta non puo' accorgersi che quella vera e' un rifiuto.
//
// Questa prova fa l'opposto: **non mocka niente**, apre le superfici pubbliche
// come le apre un visitatore, e guarda i codici che tornano davvero.
//
// ── COME SI LEGGE UN ROSSO ──
// Se diventa rossa, una rotta ha cominciato a rifiutare chi non ha l'account su
// una pagina pubblica. O e' un difetto — e allora si toglie il lucchetto — o e'
// una decisione, e allora **si scrive qui sotto col suo perche'**. L'elenco dei
// rifiuti previsti e' il posto dove quelle decisioni stanno scritte: e' fatto
// per crescere, non per essere aggirato.
// ─────────────────────────────────────────────────────────────────────────────

const fallite = [];
let totale = 0;
const check = (c, m) => {
  totale += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) fallite.push(m);
};

// Le chiamate che rifiutano DI PROPOSITO, con il perche' accanto.
// ⚠️ Ogni voce e' anche pretesa: se una di queste smette di essere chiamata, la
// prova diventa rossa e la riga va tolta. Un elenco di eccezioni che nessuno
// esercita piu' e' una lista di permessi, non una decisione.
const RIFIUTI_PREVISTI = [
  {
    rotta: "/api/text-styles",
    perche:
      "La voce 245 riserva gli stili salvati dall'Admin agli utenti con " +
      "account. Il pannello anonimo mantiene il catalogo statico: questa " +
      "prova ne verifica anche la presenza visibile dopo il rifiuto.",
  },
  {
    rotta: "/api/projects/templates",
    perche:
      "«modelli per abbonati», decisione di Marco del 2/8. La demo funziona lo " +
      "stesso: i modelli predefiniti portano il disegno con se' nel pacchetto " +
      "del browser, e infatti sul pannello si vedono tutti.",
  },
  {
    rotta: "/api/subscriptions/current",
    perche:
      "chi non ha un account non ha un abbonamento. Il paywall degrada a «non " +
      "abbonato», che e' la risposta prudente: se leggesse un permesso da una " +
      "chiamata fallita, aprirebbe cose a chi non ha pagato.",
  },
  {
    rotta: "/api/brand",
    perche: "il Brand Kit e' il TUO marchio: senza account non ne esiste uno.",
  },
  {
    rotta: "/api/preferenze/",
    perche:
      "la barra dell'editor segue l'account: senza account non c'e' niente da " +
      "leggere, e la barra funziona lo stesso da `localStorage` — dove la " +
      "scelta e' gia' salvata. ⚠️ Questo copre la LETTURA. La **scrittura** " +
      "invece non parte affatto senza account, e la differenza e' di " +
      "sostanza: una lettura a vuoto costa una risposta per apertura, una " +
      "scrittura verso un account inesistente partirebbe a ogni clic su una " +
      "voce della barra. La guardia sta in `use-rail-prefs.ts`, e questa " +
      "sonda l'ha trovata mancante il 9/8 facendo diventare rosso `main`.",
  },
];

// ⚠️ I nomi qui sotto NON ricalcano il titolo delle pagine, e non e' pignoleria:
// «la galleria della community» e' `social.gallery.title`, cioe' una stringa
// TRADOTTA, e `check-prove-tradotte` l'ha giustamente bocciata. Serviva anche
// solo come etichetta nel resoconto: una prova che nomina un testo tradotto
// diventa rossa il giorno che qualcuno cambia la traduzione, e il rosso non
// c'entra niente col difetto. Qui i nomi descrivono la ROTTA, che non si
// traduce. ⚠️ E l'ho scoperto da un rosso su `main`: avevo eseguito i cancelli
// a uno a uno invece di `npm run check` intero, e quello e' dentro `check`.
const SUPERFICI = [
  { url: "/demo", nome: "l'editor aperto senza sessione", pannelli: true },
  { url: "/gallery", nome: "l'elenco pubblico dei progetti", pannelli: false },
  { url: "/roadmap", nome: "l'elenco pubblico dei lavori", pannelli: false },
];

const b = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
// ⚠️ NESSUN `addInitScript` sulla lingua e NESSUN `page.route`: qui si guarda
// esattamente quello che vede chi arriva, e ogni finta toglierebbe senso alla
// prova.
const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } });

const chiamate = [];
pg.on("response", (r) => {
  const u = r.url();
  if (u.includes("/api/")) chiamate.push({ url: new URL(u).pathname, stato: r.status() });
});

try {
  for (const s of SUPERFICI) {
    await pg.goto(`${BASE_URL}${s.url}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
    if (s.pannelli) {
      // Aprire i pannelli uno per uno: le loro chiamate partono al primo
      // montaggio, e senza questo giro la prova guarderebbe solo il
      // caricamento iniziale — cioe' meno di meta' delle chiamate.
      await pg.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });
      const voci = await pg.$$eval('[data-testid^="sidebar-"]', (e) =>
        e.map((x) => x.getAttribute("data-testid")),
      );
      for (const v of voci) {
        await pg.click(`[data-testid="${v}"]`).catch(() => {});
        await pg.waitForTimeout(500);
        if (v === "sidebar-text") {
          const stili = pg.locator('button[data-testid^="text-preset-"]');
          check(await stili.count() > 0 && await stili.first().isVisible(),
            "senza account gli stili statici restano visibili nel pannello Testo");
        }
      }
    }
    await pg.waitForTimeout(2_500);
    check(true, `${s.nome} (${s.url}) si apre`);
  }

  // ── CONTROLLO POSITIVO: senza, «nessun rifiuto» non direbbe niente ───────
  // Se la pagina non avesse chiamato NESSUNA api — un cambio di rotta, un
  // errore di caricamento — l'elenco dei rifiuti sarebbe vuoto e la prova
  // verde. E' il difetto che questa prova esiste per prendere, ricreato
  // dentro la prova stessa.
  //
  // ⚠️ LE RIUSCITE SI CONTANO SOLO FRA LE ROTTE CHE NON HANNO BISOGNO DEL
  // DATABASE, e l'elenco e' **misurato**, non dedotto. In CI `DATABASE_URL` non
  // esiste; riprodotta qui quella condizione (9/8, togliendo il file di
  // ambiente) le risposte sono state:
  //     /api/health 200 · /api/images 200 · /api/roadmap 200 ·
  //     /api/social/explore 200 · /api/analytics/events 503
  // Le prime due rispondono senza database **per costruzione**: `health` lo
  // dichiara (torna `impronta: null`) e `images` ripiega sulla galleria libera.
  // Le altre due oggi degradano a 200, ma sono letture DAL database: contarle
  // vorrebbe dire appoggiare questo controllo a una cosa che in CI non c'e' —
  // e il giorno che smettessero di degradare, il controllo diventerebbe rosso
  // per un motivo che non c'entra niente con quello che sorveglia.
  //
  // La prima stesura chiedeva «almeno due riuscite» senza guardare quali: era
  // verde per caso, non per costruzione. Marco l'ha chiesto prima di chiudere.
  const SENZA_DATABASE = ["/api/health", "/api/images"];
  const riuscite = chiamate.filter((c) => c.stato >= 200 && c.stato < 300);
  const riusciteSicure = riuscite.filter((c) =>
    SENZA_DATABASE.some((p) => c.url.startsWith(p)),
  );
  check(
    chiamate.length >= 5 && riusciteSicure.length >= 1,
    `le pagine hanno davvero chiamato le nostre API (${chiamate.length} chiamate, ${riuscite.length} riuscite, di cui ${riusciteSicure.length} da rotte che non usano il database: ${[...new Set(riusciteSicure.map((c) => c.url))].join(", ") || "nessuna"})`,
  );

  // ── IL CANCELLO ─────────────────────────────────────────────────────────
  const rifiuti = chiamate.filter((c) => c.stato === 401 || c.stato === 403);
  const previste = RIFIUTI_PREVISTI.map((r) => r.rotta);
  const inattesi = [
    ...new Set(rifiuti.filter((r) => !previste.some((p) => r.url.startsWith(p))).map((r) => `${r.url} → ${r.stato}`)),
  ];
  check(
    inattesi.length === 0,
    inattesi.length
      ? `una rotta rifiuta chi non ha l'account su una pagina pubblica: ${inattesi.join(", ")} — o e' un difetto, o va scritta in RIFIUTI_PREVISTI col suo perche'`
      : `nessuna rotta inattesa rifiuta chi non ha l'account (${rifiuti.length} rifiuti, tutti previsti)`,
  );

  // ── E L'ELENCO DELLE ECCEZIONI NON PUO' MARCIRE ─────────────────────────
  for (const r of RIFIUTI_PREVISTI) {
    check(
      rifiuti.some((c) => c.url.startsWith(r.rotta)),
      `«${r.rotta}» rifiuta ancora, quindi la sua eccezione serve ancora`,
    );
  }

  // ── E LE FOTO, che sono il motivo per cui questa prova esiste ────────────
  const foto = chiamate.filter((c) => c.url.startsWith("/api/images"));
  check(
    foto.length > 0 && foto.every((c) => c.stato < 400),
    `le foto rispondono a chi non ha un account (${foto.map((c) => c.stato).join(", ") || "nessuna chiamata"})`,
  );
} catch (e) {
  check(false, "eccezione: " + (e?.message || e));
}

await b.close();
console.log(`\n${fallite.length ? "✗" : "✓"} demo senza account: ${totale - fallite.length}/${totale}`);
process.exit(fallite.length ? 1 : 0);
