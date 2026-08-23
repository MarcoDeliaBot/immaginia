// ─────────────────────────────────────────────────────────────────────────────
// GLI ATTESTATI SUL PROFILO PUBBLICO (30/7).
//
// ── PERCHE' ──
// Dal 24/7 un attestato si verifica, dal 30/7 si manda con la sua immagine. Ma
// chi riceveva il link di un traguardo non aveva modo di vedere gli altri:
// `/u/nome` non li mostrava. Un attestato solo racconta un momento; tutti
// insieme raccontano una persona.
//
// ── COSA GUARDA QUESTA PROVA ──
// Che gli attestati si vedano, che ognuno porti al SUO indirizzo di verifica —
// un elenco di traguardi che non si possono controllare vale meno di niente,
// perche' invita a fidarsi senza dare il modo — e che la sezione **non si
// disegni** per chi non ne ha: un titolo con niente sotto sembra che il
// contenuto sia sparito.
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

const json = (body) => (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });

const profilo = (attestati) => ({
  profile: {
    name: "Ada",
    handle: "ada",
    image: null,
    bio: "",
    country: null,
    website: null,
    publicEmail: null,
    links: [],
    followerCount: 3,
    followingCount: 1,
    following: false,
  },
  designs: [],
  attestati,
});

/** Apre il profilo con certi attestati e dice cosa si vede. */
const conAttestati = async (attestati) => {
  const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errori = [];
  pg.on("pageerror", (e) => errori.push(String(e).slice(0, 120)));
  await pg.route("**/api/social/profile/**", json(profilo(attestati)));
  await pg.route("**/api/social/safety/**", json({ ok: true }));
  await pg.goto(`${BASE_URL}/u/ada`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  await pg.waitForSelector('[data-testid="profile-empty"], [data-testid="profile-attestati"]', {
    timeout: 30_000,
  });
  await pg.waitForTimeout(400);

  const sezione = await pg.$('[data-testid="profile-attestati"]');
  const quanti = await pg.evaluate(
    () => document.querySelectorAll('[data-testid^="profile-attestato-"]').length,
  );
  const link = await pg.evaluate(() =>
    [...document.querySelectorAll('[data-testid^="profile-attestato-"]')].map((a) =>
      a.getAttribute("href"),
    ),
  );
  const testo = sezione ? ((await sezione.textContent()) ?? "") : "";
  await pg.close();
  return { visibile: Boolean(sezione), quanti, link, testo, errori };
};

try {
  // ── CHI NON NE HA: la sezione non si disegna ──
  const senza = await conAttestati([]);
  check(!senza.visibile, "chi non ha traguardi non vede una sezione vuota");
  check(senza.errori.length === 0, `e nessun errore JS (${senza.errori.length})`);

  // ── CHI NE HA: si vedono, e ognuno porta alla SUA verifica ──
  const con = await conAttestati([
    { kind: "level", subject: "quest.level.artisan", token: "tok-livello", xp: 120 },
    { kind: "path", subject: "create", token: "tok-percorso", xp: 40 },
  ]);
  check(con.visibile, "chi ha traguardi li vede sul suo profilo");
  check(con.quanti === 2, `tutti quelli che ha, non solo il primo (${con.quanti})`);
  check(
    con.link.includes("/attestato/tok-livello") && con.link.includes("/attestato/tok-percorso"),
    `e ognuno porta al SUO indirizzo di verifica (${con.link.join(" · ")})`,
  );
  check(
    /120/.test(con.testo) && /40/.test(con.testo),
    "con gli XP di ciascuno, non un totale generico",
  );
  // ⚠️ AGGIUNTO IL 23/8, E QUESTA PROVA E' IL MOTIVO PER CUI SERVIVA.
  // Dal 30 luglio questo file passava `subject: "quest.level.artisan"` nel suo
  // finto e poi contava i riquadri e controllava i link — mai che cosa ci
  // fosse SCRITTO dentro. Il profilo pubblico disegnava `{a.subject}` grezzo, e
  // per tre settimane e mezza chiunque aprisse quel profilo leggeva
  // «quest.level.artisan». Verde, per il motivo sbagliato, finche' non l'ha
  // visto Marco con gli occhi. Contare gli elementi non e' leggere la pagina.
  check(
    /Livello Artigiano/.test(con.testo),
    `il livello porta il suo NOME, non la chiave i18n (${con.testo.slice(0, 60)})`,
  );
  check(
    /Percorso Crea/.test(con.testo),
    "e il percorso porta il suo nome, non l'identificativo interno",
  );
  check(
    !/quest\.level\./.test(con.testo),
    "nessuna chiave grezza a schermo su una pagina che legge chiunque",
  );
  check(con.errori.length === 0, `nessun errore JS (${con.errori.length}${con.errori.length ? ": " + con.errori[0] : ""})`);
} finally {
  await browser.close();
}

console.log(
  fallite.length
    ? `\nAttestati sul profilo: ${fallite.length} FALLITE → ${fallite.join(" | ")}`
    : "\nAttestati sul profilo: tutte le verifiche superate",
);
process.exit(fallite.length ? 1 : 0);
