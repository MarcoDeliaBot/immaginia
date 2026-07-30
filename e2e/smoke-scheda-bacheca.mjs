// ─────────────────────────────────────────────────────────────────────────────
// LA SCHEDA DELLA BACHECA SI APRE (30/7).
//
// ── PERCHÉ ESISTE ──
// Marco: «nella bacheca manca praticamente tutto» — descrizione, etichette,
// scadenza, cose da spuntare, commenti, colori, sfondo. Aveva ragione: una
// scheda era un titolo con un'anteprima, e una bacheca fatta di titoli è un
// elenco che si sposta, non un posto dove si lavora.
//
// ── COSA GUARDA QUESTA PROVA ──
// Non che i campi esistano: che **cambino qualcosa**. Un'etichetta scelta nel
// pannello deve comparire sulla scheda piccola; una voce spuntata deve muovere
// la barra; un commento scritto deve apparire. È la lezione della release 50 —
// cinque viste che si accendevano senza filtrare niente, e nessuna prova se
// n'era accorta.
//
// Il server è finto e tiene lo stato: così una scrittura si vede davvero al
// giro dopo, invece di essere solo una richiesta partita.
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
const pg = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
const errori = [];
pg.on("pageerror", (e) => errori.push(String(e).slice(0, 140)));

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

// ── LO STATO DEL SERVER FINTO ──
const stato = {
  sfondo: null,
  carta: {
    id: "c1",
    columnId: "col-a",
    projectId: null,
    titolo: "Locandina concerto",
    posizione: 1024,
    copertina: null,
    descrizione: "",
    completata: false,
    scadenza: null,
    etichette: "",
    colore: null,
    check: 0,
    fatte: 0,
    commenti: 0,
    assegnati: "",
    avvisatoIl: null,
    copertinaFile: null,
    allegati: 0,
  },
  voci: [],
  commenti: [],
  avvisi: 0,
  allegati: [],
  nome: "Campagna estate",
};

const MEMBRI = [
  { userId: "u1", nome: "Marco", email: "marco.delia@gmail.com", ruolo: "proprietario" },
  { userId: "u2", nome: "Anna Rossi", email: "anna@esempio.it", ruolo: "editor" },
];

const bacheca = () => ({
  data: {
    id: "b1",
    nome: stato.nome,
    sfondo: stato.sfondo,
    ruolo: "proprietario",
    membri: MEMBRI,
    colonne: [{ id: "col-a", nome: "Da fare", posizione: 1024 }],
    carte: [
      {
        ...stato.carta,
        check: stato.voci.length,
        fatte: stato.voci.filter((v) => v.fatta).length,
        commenti: stato.commenti.length,
        allegati: stato.allegati.length,
      },
    ],
  },
});

await pg.route("**/api/auth/session**", json({
  user: { id: "u1", name: "Marco", email: "marco.delia@gmail.com" },
  expires: "2027-01-01T00:00:00Z",
}));

// UN SOLO gestore con degli `if`: due `route` che si sovrappongono si battono
// per precedenza, e vince quello sbagliato — costato un giro il 30/7.
await pg.route("**/api/boards**", (r) => {
  const url = r.request().url();
  const m = r.request().method();
  const corpo = r.request().postDataJSON() ?? {};

  if (m === "PATCH" && /\/api\/boards\/b1$/.test(url.split("?")[0])) {
    stato.nome = corpo.nome;
    return json({ ok: true })(r);
  }
  if (m === "POST" && url.includes("/allegati")) {
    stato.allegati.push({
      id: `a${stato.allegati.length + 1}`,
      nome: corpo.nome,
      url: corpo.url,
      peso: corpo.peso ?? 0,
      quando: "2026-07-31T10:00:00.000Z",
    });
    return json({ ok: true })(r);
  }
  if (m === "PATCH" && url.includes("/sfondo")) {
    stato.sfondo = corpo.sfondo;
    return json({ ok: true })(r);
  }
  if (m === "PATCH" && url.includes("/corpo")) {
    if (corpo.descrizione !== undefined) stato.carta.descrizione = corpo.descrizione;
    if (corpo.completata !== undefined) stato.carta.completata = corpo.completata;
    if (corpo.scadenza !== undefined) stato.carta.scadenza = corpo.scadenza;
    if (corpo.etichette !== undefined) stato.carta.etichette = corpo.etichette.join(",");
    if (corpo.colore !== undefined) stato.carta.colore = corpo.colore;
    if (corpo.assegnati !== undefined) {
      // Come il server vero: solo chi e' membro davvero.
      const validi = MEMBRI.map((m) => m.userId);
      stato.carta.assegnati = corpo.assegnati.filter((x) => validi.includes(x)).join(",");
    }
    if (corpo.titolo !== undefined) stato.carta.titolo = corpo.titolo;
    if (corpo.projectId !== undefined) stato.carta.projectId = corpo.projectId;
    if (corpo.copertinaFile !== undefined) stato.carta.copertinaFile = corpo.copertinaFile;
    return json({ ok: true })(r);
  }
  if (m === "POST" && url.includes("/avvisa")) {
    if (!stato.carta.assegnati) return r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: "nessun-assegnato" }) });
    if (stato.carta.avvisatoIl) return r.fulfill({ status: 429, contentType: "application/json", body: JSON.stringify({ error: "gia-avvisato" }) });
    stato.avvisi++;
    stato.carta.avvisatoIl = "2026-07-30T12:00:00.000Z";
    return json({ ok: true, mandate: stato.carta.assegnati.split(",").length })(r);
  }
  if (m === "GET" && url.includes("/dettaglio")) {
    return json({
      data: { voci: stato.voci, commenti: stato.commenti, allegati: stato.allegati },
    })(r);
  }
  if (m === "POST" && url.includes("/voci")) {
    stato.voci.push({
      id: `v${stato.voci.length + 1}`,
      testo: corpo.testo,
      fatta: false,
      posizione: (stato.voci.length + 1) * 1024,
    });
    return json({ ok: true })(r);
  }
  if (m === "PATCH" && url.includes("/voci/")) {
    const id = url.split("/voci/")[1];
    const v = stato.voci.find((x) => x.id === id);
    if (v) v.fatta = corpo.fatta;
    return json({ ok: true })(r);
  }
  if (m === "POST" && url.includes("/commenti")) {
    stato.commenti.unshift({
      id: `m${stato.commenti.length + 1}`,
      autore: "Marco",
      autoreId: "u1",
      testo: corpo.testo,
      quando: "2026-07-30T12:00:00.000Z",
    });
    return json({ ok: true })(r);
  }
  return json(bacheca())(r);
});

const apriScheda = async () => {
  await pg.locator('[data-testid="carta-c1"]').click();
  await pg.waitForSelector('[data-testid="scheda-pannello"]', { timeout: 10_000 });
};

try {
  // La pagina vera pretende una sessione SERVER: la rotta-arnese monta lo
  // stesso componente senza login, ed e'' quella che usa gia'' smoke-bacheche.
  await pg.goto(`${BASE_URL}/dev/bacheca-preview?board=b1`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="board-view"]', { timeout: 30_000 });

  // ── LA SCHEDA SI APRE ────────────────────────────────────────────────────
  check(
    (await pg.locator('[data-testid="scheda-pannello"]').count()) === 0,
    "il pannello non c'e' finche' non si apre una scheda",
  );
  await apriScheda();
  check(true, "cliccando una scheda si apre il pannello");

  // ── DESCRIZIONE ──────────────────────────────────────────────────────────
  await pg.locator('[data-testid="scheda-descrizione"]').fill("Serve il logo del cliente");
  await pg.locator('[data-testid="scheda-titolo"]').click(); // esce dal campo
  await pg.waitForTimeout(500);
  check(
    stato.carta.descrizione === "Serve il logo del cliente",
    `la descrizione arriva al server uscendo dal campo (${JSON.stringify(stato.carta.descrizione)})`,
  );

  // ── ETICHETTE: si scelgono, e si vedono SULLA SCHEDA PICCOLA ─────────────
  await pg.locator('[data-testid="scheda-etichette"]').click();
  await pg.locator('[data-testid="scheda-etichetta-scegli-rosso"]').click();
  await pg.waitForTimeout(600);
  check(stato.carta.etichette === "rosso", `l'etichetta arriva al server (${stato.carta.etichette})`);
  check(
    (await pg.locator('[data-testid="scheda-etichetta-rosso"]').count()) === 1,
    "e compare nel pannello",
  );

  // ── COMPLETATA ───────────────────────────────────────────────────────────
  await pg.locator('[data-testid="scheda-completata"]').click();
  await pg.waitForTimeout(500);
  check(stato.carta.completata === true, "la spunta «completata» arriva al server");

  // ── SCADENZA ─────────────────────────────────────────────────────────────
  await pg.locator('[data-testid="scheda-scadenza"]').fill("2026-08-15");
  await pg.waitForTimeout(500);
  check(
    stato.carta.scadenza === "2026-08-15",
    `la scadenza arriva al server (${stato.carta.scadenza})`,
  );

  // ── COSE DA SPUNTARE: la barra si muove davvero ──────────────────────────
  for (const t of ["Chiedere il logo", "Scegliere i colori"]) {
    await pg.locator('[data-testid="scheda-voce-nuova"]').fill(t);
    await pg.locator('[data-testid="scheda-voce-nuova"]').press("Enter");
    await pg.waitForTimeout(400);
  }
  check(stato.voci.length === 2, `due voci create (${stato.voci.length})`);
  await pg.waitForSelector('[data-testid="scheda-avanzamento"]', { timeout: 8_000 });
  check(
    (await pg.locator('[data-testid="scheda-avanzamento"]').textContent())?.includes("0/2"),
    "la barra parte da 0/2, non da 100%",
  );
  await pg.locator('[data-testid="scheda-voce-v1"]').click();
  await pg.waitForTimeout(500);
  check(stato.voci[0].fatta === true, "spuntare una voce arriva al server");
  check(
    (await pg.locator('[data-testid="scheda-avanzamento"]').textContent())?.includes("1/2"),
    `e la barra si muove (${await pg.locator('[data-testid="scheda-avanzamento"]').textContent()})`,
  );

  // ── COMMENTI ─────────────────────────────────────────────────────────────
  await pg.locator('[data-testid="scheda-commento-nuovo"]').fill("Ho scritto al cliente");
  await pg.locator('[data-testid="scheda-commento-invia"]').click();
  await pg.waitForTimeout(700);
  check(stato.commenti.length === 1, "il commento arriva al server");
  const testoCommenti = await pg.locator('[data-testid="scheda-commenti"]').textContent();
  check(
    (testoCommenti ?? "").includes("Ho scritto al cliente"),
    "e compare nell'elenco senza ricaricare la pagina",
  );

  // ── CHI SE NE OCCUPA (v30) ───────────────────────────────────────────────
  await pg.locator('[data-testid="scheda-membri"]').click();
  await pg.locator('[data-testid="scheda-membro-scegli-u2"]').click();
  await pg.waitForTimeout(600);
  check(stato.carta.assegnati === "u2", `l'assegnazione arriva al server (${stato.carta.assegnati})`);
  check(
    (await pg.locator('[data-testid="scheda-assegnato-u2"]').textContent()) === "AR",
    "e compare il cerchietto con le iniziali giuste",
  );

  // ── L'AVVISO PER EMAIL ───────────────────────────────────────────────────
  await pg.locator('[data-testid="scheda-avvisa"]').click();
  await pg.waitForTimeout(700);
  check(stato.avvisi === 1, `il pulsante fa partire l'avviso (${stato.avvisi})`);
  check(
    (await pg.locator('[data-testid="scheda-avviso-esito"]').textContent())?.includes("mandato"),
    "e lo dice",
  );
  check(
    await pg.locator('[data-testid="scheda-avvisa"]').isDisabled(),
    "DIECI CLIC NON SONO DIECI MAIL: il pulsante si spegne subito dopo",
  );

  // ── COLORE DELLA SCHEDA ──────────────────────────────────────────────────
  await pg.locator('[data-testid="scheda-colore-blu"]').click();
  await pg.waitForTimeout(500);
  check(stato.carta.colore === "blu", "il colore della scheda arriva al server");

  // ── SI CHIUDE, E LA SCHEDA PICCOLA MOSTRA TUTTO ──────────────────────────
  await pg.locator('[data-testid="scheda-chiudi"]').click();
  await pg.waitForSelector('[data-testid="scheda-pannello"]', { state: "detached", timeout: 8_000 });
  await pg.waitForTimeout(600);

  check(
    (await pg.locator('[data-testid="carta-c1-etichetta-rosso"]').count()) === 1,
    "l'etichetta scelta si vede SULLA scheda, senza aprirla",
  );
  check(
    (await pg.locator('[data-testid="carta-colore-c1"]').count()) === 1,
    "e cosi' la striscia di colore",
  );
  const segnaleCheck = await pg.locator('[data-testid="carta-c1-check"]').textContent();
  check((segnaleCheck ?? "").includes("1/2"), `la scheda dice a che punto e' la lista (${segnaleCheck})`);
  check(
    (await pg.locator('[data-testid="carta-c1-commenti"]').count()) === 1,
    "e che c'e' un commento dentro",
  );
  check(
    (await pg.locator('[data-testid="carta-c1"]').getAttribute("data-completata")) === "1",
    "la scheda risulta completata",
  );

  check(
    (await pg.locator(`[data-testid="carta-c1-chi"]`).textContent())?.includes("AR"),
    "e chi se ne occupa si vede SULLA scheda, senza aprirla",
  );

  // ── LO SFONDO DELLA BACHECA ──────────────────────────────────────────────
  const primaSfondo = await pg.locator('[data-testid="board-view"]').getAttribute("data-sfondo");
  await pg.locator('[data-testid="board-sfondo-viola"]').click();
  await pg.waitForTimeout(500);
  check(stato.sfondo === "viola", "lo sfondo scelto arriva al server");
  check(
    (await pg.locator('[data-testid="board-view"]').getAttribute("data-sfondo")) === "viola" &&
      primaSfondo !== "viola",
    `e la bacheca cambia davvero (${primaSfondo} → viola)`,
  );

  // ═══ IL NOME DELLA BACHECA SI CAMBIA (31/7) ══════════════════════════════
  // La rotta c'era dal 30/7 e non c'era nessun modo di chiamarla: una funzione
  // senza porta, per l'ennesima volta.
  await pg.locator('[data-testid="board-nome"]').click();
  await pg.locator('[data-testid="board-rinomina"]').fill("Campagna autunno");
  await pg.locator('[data-testid="board-rinomina"]').press("Enter");
  await pg.waitForTimeout(600);
  check(stato.nome === "Campagna autunno", `il nome nuovo arriva al server (${stato.nome})`);
  check(
    (await pg.locator('[data-testid="board-nome"]').textContent()) === "Campagna autunno",
    "e si vede subito",
  );

  // ═══ IL CONTRASTO SUL FONDO SCURO ════════════════════════════════════════
  // Marco: «le scritte condividi e tutte le bacheche non si vedono». Su viola
  // `text-primary` e `text-slate-700` sono invisibili.
  const colore = await pg.evaluate(() => {
    const l = document.querySelector('[data-testid="board-tutte"]');
    return l ? getComputedStyle(l).color : "";
  });
  check(
    /255,\s*255,\s*255/.test(colore),
    `su sfondo scuro «Tutte le bacheche» e' bianco, non viola su viola (${colore})`,
  );

  check(errori.length === 0, `nessun errore JS (${errori.length}${errori.length ? ": " + errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nLa scheda della bacheca: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nLa scheda della bacheca: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
