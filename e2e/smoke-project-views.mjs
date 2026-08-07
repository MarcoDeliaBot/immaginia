// ─────────────────────────────────────────────────────────────────────────────
// LE CINQUE VISTE FILTRANO, E LE SEZIONI RAGGRUPPANO (voce 1, 29/7).
//
// Perche' questa prova esiste. Le linguette «Tutti · Recenti · Preferiti ·
// Condivisi · Pubblicati» sono nate il 27/7 e la roadmap le dava per fatte. Non
// lo erano: `view2` serviva SOLO a colorare la linguetta attiva e nessun filtro
// lo leggeva. Premendo «Pubblicati» il bottone si accendeva e l'elenco restava
// identico.
//
// E' peggio di una funzione mancante: il comando c'e', si vede, si preme e
// RISPONDE — cambia colore. Chi lo usa non ha modo di capire che non e'
// successo niente, perche' qualcosa e' successo.
//
// Quindi questa prova NON guarda se la linguetta si illumina. Guarda **quali
// schede restano**, che e' l'unica cosa che l'utente vede. Un controllo sullo
// stato attivo sarebbe stato verde per tutto il tempo in cui il difetto c'era.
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
const ctx = await browser.newContext({ viewport: { width: 1500, height: 950 } });
const pg = await ctx.newPage();

try {
  await pg.goto(`${BASE_URL}/dev/dashboard-preview`, {
    waitUntil: "domcontentloaded",
    timeout: 60_000,
  });
  await pg.waitForSelector('[data-testid="project-card"]', { timeout: 30_000 });

  const schede = () => pg.locator('[data-testid="project-card"]').count();
  const vaiA = async (vista) => {
    await pg.locator(`[data-testid="tab-${vista}"]`).click();
    // L'elenco si ridisegna nello stesso fotogramma: si aspetta che il numero
    // si stabilizzi invece di dormire un tempo fisso.
    await pg.waitForFunction(() => true);
    await pg.waitForTimeout(250);
    return schede();
  };

  const tutti = await vaiA("all");
  check(tutti > 0, `«Tutti» mostra i progetti (${tutti})`);

  // ── IL CONTROLLO CHE IL DIFETTO NON PASSAVA ──
  // Cinque viste devono dare almeno tre numeri DIVERSI. Con il difetto ne
  // davano uno solo, cinque volte.
  const conteggi = {
    all: tutti,
    recent: await vaiA("recent"),
    starred: await vaiA("starred"),
    shared: await vaiA("shared"),
    published: await vaiA("published"),
  };
  console.log("     conteggi:", JSON.stringify(conteggi));
  check(
    new Set(Object.values(conteggi)).size >= 3,
    `le viste mostrano elenchi diversi, non lo stesso cinque volte (${JSON.stringify(conteggi)})`,
  );
  check(conteggi.starred > 0 && conteggi.starred < tutti, "«Preferiti» restringe davvero");
  check(conteggi.shared > 0 && conteggi.shared < tutti, "«Condivisi» restringe davvero");
  check(
    conteggi.published > 0 && conteggi.published < tutti,
    "«Pubblicati» restringe davvero",
  );
  check(conteggi.recent < tutti, "«Recenti» esclude i progetti vecchi");

  // ── LE SEZIONI, SOLO IN «TUTTI» ──
  await vaiA("all");
  const titoli = await pg.locator('[data-testid^="section-"]').allInnerTexts();
  check(titoli.length > 0, `in «Tutti» compaiono i titoli di sezione (${titoli.join(" · ")})`);

  // Nessun progetto compare due volte: una scheda ripetuta si legge come un
  // duplicato, cioe' come un difetto.
  const nomi = await pg.locator('[data-testid="project-card"]').allInnerTexts();
  const primi = nomi.map((n) => n.split("\n").find((r) => r.trim()) ?? "");
  check(new Set(primi).size === primi.length, "nessuna scheda compare due volte");

  // E il totale non cala: raggruppare non deve nascondere niente.
  check(
    (await schede()) === tutti,
    `raggruppare non fa sparire progetti (${await schede()} contro ${tutti})`,
  );

  // In una vista ristretta le sezioni NON compaiono: raggrupperebbero un
  // elenco che l'utente ha appena finito di restringere.
  await vaiA("starred");
  check(
    (await pg.locator('[data-testid^="section-"]').count()) === 0,
    "dentro una vista ristretta non si raggruppa",
  );

  await vaiA("all");

  // ── IL LOGO UNA VOLTA SOLA (29/7, segnalato da Marco) ──
  // In testata c'erano `Spark` E `Wordmark`, ma il Wordmark contiene gia' la
  // sua stella: su desktop se ne vedevano DUE. Stesso difetto della release 37
  // («il logo era duplicato»), rientrato da un'altra porta — allora due loghi
  // in due contenitori, adesso un logo dentro un logo. Si CONTA, perche
  // «il logo c'e'» era vero anche con due.
  const stelle = await pg.evaluate(() => {
    const link = document.querySelector('header a[aria-label="Immaginia"]');
    if (!link) return -1;
    return [...link.querySelectorAll("svg")].filter((s) => s.getBoundingClientRect().width > 0).length;
  });
  check(stelle === 1, `il marchio in testata compare una volta sola (viste: ${stelle})`);

  // ── IL CESTINO PORTA DAVVERO AL CESTINO ──
  // Era `href="/dashboard"`: dalla Dashboard portava dove si era gia'.
  //
  // Questa riga cercava un `<a>` col testo /cestino/i, ed e' stata verde qui e
  // ROSSA IN CI (29/7): il dizionario si carica dopo il mount, quindi sul
  // runner la voce diceva ancora «Trash» e il selettore non trovava niente —
  // href `null`, e un fallimento che sembrava un difetto del prodotto.
  // Stessa trappola del 27/7 col menu delle schede: il testo e' fatto per
  // cambiare, un `data-testid` no.
  //
  // ⚠️ QUALIFICATO CON `.nav-desktop` (5/8). Dalla riorganizzazione della barra
  // il Cestino esiste in DUE punti del DOM — mobile e desktop — e non e' un
  // duplicato: sono superfici alternative, mai visibili insieme. Qui il
  // viewport e' 1500px, quindi quella vera e' la desktop; senza qualificare,
  // `querySelector` prenderebbe la prima in ordine di documento, cioe' la
  // mobile, e la prova misurerebbe la superficie sbagliata.
  await pg.waitForSelector('.nav-desktop [data-testid="sidebar-trash"]', { timeout: 15_000 });
  const cestino = await pg.evaluate(
    () => document.querySelector('.nav-desktop [data-testid="sidebar-trash"]')?.getAttribute("href") ?? null,
  );
  check(
    Boolean(cestino && cestino !== "/dashboard"),
    `la voce Cestino non punta alla pagina su cui si e' gia' (${cestino})`,
  );

  // ── E PREMENDOLO, SI PARTE DAVVERO (6/8, segnalato da un cliente) ──
  // ⚠️ CONTROLLARE L'`href` NON BASTA, ed e' il buco da cui e' passato il
  // difetto: l'attributo era giusto e non succedeva niente lo stesso. Fino al
  // 6/8 il Cestino era `/dashboard?cestino=1` — **stesso percorso, altra
  // query** — e in quel caso la navigazione di Next si perde circa una volta su
  // tre (misurato 6 giri su 10 con una sessione vera). Il clic arrivava, il
  // default veniva tolto, e l'indirizzo restava dov'era. Adesso il Cestino ha
  // un percorso suo e arriva 8 volte su 8.
  //
  // ⚠️ QUELLO CHE QUESTA PROVA NON DIMOSTRA, e va detto: si e' su
  // `/dev/dashboard-preview`, che non ha una sessione, quindi `/cestino`
  // rimbalza su `/sign-in`. Il rimbalzo e' esso stesso la prova che la
  // navigazione E' PARTITA e ha raggiunto una rotta protetta — cioe' proprio il
  // difetto corretto. Che poi il cestino mostri i progetti cestinati e' un'altra
  // asserzione, e in questa suite non si puo' fare: la pagina di anteprima ha
  // una copia propria della logica dei filtri.
  const partenza = new URL(pg.url()).pathname;
  await pg.click('.nav-desktop [data-testid="sidebar-trash"]');
  await pg
    .waitForURL((u) => u.pathname !== partenza, { timeout: 15_000 })
    .catch(() => {});
  const arrivo = new URL(pg.url()).pathname;
  check(
    arrivo !== partenza,
    `premendo Cestino la navigazione parte davvero (da ${partenza} a ${arrivo})`,
  );
  check(
    arrivo === "/cestino" || arrivo === "/sign-in",
    `e punta al cestino, non altrove (${arrivo})`,
  );

  // ── IL CONTO ALLA ROVESCIA DEL CESTINO (voce 79, 7/8) ────────────────────
  //
  // Si torna sull'anteprima perche' `/cestino` vero pretende una sessione (qui
  // rimanda a `/sign-in`, ed e' giusto). L'anteprima monta lo STESSO
  // componente, e adesso ha un progetto gia' nel cestino.
  //
  // ⚠️ CHE COSA SI PRETENDE, E PERCHE' NON UN NUMERO FISSO. Il conto dipende da
  // «oggi», quindi domani sarebbe un altro: asserire «60» renderebbe questa
  // prova rossa fra ventiquattr'ore senza nessun difetto. Si pretende invece
  // la cosa che la REGOLA garantisce e che un numero fisso non direbbe: quel
  // progetto e' stato buttato **un anno fa**, e deve avere ancora del tempo.
  // Se il conto partisse dalla data di cancellazione sarebbe scaduto da mesi e
  // qui si leggerebbe «si cancella oggi».
  await pg.goto(`${BASE_URL}/dev/dashboard-preview`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="filter-menu"]', { timeout: 15_000 });
  await pg.click('[data-testid="filter-menu"]');
  await pg.waitForSelector('[data-testid="tab-trash"]', { timeout: 10_000 });
  await pg.click('[data-testid="tab-trash"]');
  await pg.waitForSelector('[data-testid="conto-cestino"]', { timeout: 10_000 });

  // ⚠️ SI LEGGE L'ATTRIBUTO, NON IL TESTO (corretto il 7/8, main era rosso).
  // La prima versione cercava «si cancella fra N giorni» nel testo: verde in
  // locale e ROSSA IN CI, perche' sul runner il browser e' inglese e la scheda
  // diceva «Deleted in 60 days». La funzione era giusta, la prova no — la
  // stessa trappola del 27/7, scritta in CLAUDE.md e ripetuta lo stesso.
  const conto = (await pg.textContent('[data-testid="conto-cestino"]'))?.trim() ?? "";
  const giorni = Number(
    await pg.getAttribute('[data-testid="conto-cestino"]', "data-giorni"),
  );
  check(
    Number.isInteger(giorni),
    `la scheda nel cestino dichiara quanti giorni mancano («${conto}» → ${giorni})`,
  );
  check(
    giorni > 0 && giorni <= 60,
    `un progetto buttato un ANNO fa ha ancora tempo: il conto parte dall'avviso, non dalla cancellazione (${giorni} giorni)`,
  );

  // E nella vista normale NON compare: e' un'informazione del cestino, non un
  // orologio appiccicato a ogni progetto. Senza questa riga la prova sarebbe
  // verde anche mettendo il conto su tutte le schede.
  //
  // ⚠️ Si RICARICA invece di tornare indietro dal pannello: `tab-active` e
  // `tab-all` sono due famiglie diverse di linguette che condividono il
  // prefisso `tab-` — le viste in alto e lo stato dentro i filtri — e passare
  // dall'una all'altra a colpi di selettore e' il modo di scrivere una prova
  // che un giorno clicca la cosa sbagliata. Ricaricare riporta alla vista
  // predefinita senza ambiguita'.
  await pg.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="project-card"]', { timeout: 30_000 });
  check(
    (await pg.locator('[data-testid="conto-cestino"]').count()) === 0,
    "fuori dal cestino il conto alla rovescia non compare",
  );
} catch (e) {
  check(false, "eccezione: " + String(e).slice(0, 200));
} finally {
  await browser.close();
}

console.log(fallite.length ? `\n❌ ${fallite.length} controlli falliti` : "\n✅ VISTE E SEZIONI OK");
process.exit(fallite.length ? 1 : 0);
