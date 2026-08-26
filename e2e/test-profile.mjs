// Profilo account (Marco): nome+cognome, "per cosa usi Immaginia", avatar.
import { chromium } from "playwright";
import { BASE_URL, scattoDiagnostico } from "./e2e-base.mjs";
import { writeFileSync } from "node:fs";

const ok = [];
const ko = [];
const pass = (m) => { ok.push(m); console.log("  ✅", m); };
const fail = (m) => { ko.push(m); console.log("  ❌", m); };
const check = (cond, m) => (cond ? pass(m) : fail(m));

// PNG di prova 64x64 rossa (per l'upload avatar)
const png64 = Buffer.from(
  await (async () => {
    // genero una PNG valida con canvas via data-url? Più semplice: PNG 1x1 nota, ma
    // il resize vuole un'immagine leggibile — una PNG 1x1 va benissimo (diventa 256x256).
    return "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  })(),
  "base64",
);
writeFileSync("/tmp/test-avatar.png", png64);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 } });
await page.addInitScript(() => { try { localStorage.setItem("immaginia.lang", "it"); } catch {} });

const patchCalls = [];
let updateSessionCalled = 0;

await page.route("**/api/auth/session**", (r) => {
  if (r.request().method() === "POST") updateSessionCalled++;
  return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "u1", name: "Marco Delia", email: "marco.delia@gmail.com" }, expires: "2027-01-01T00:00:00Z" }) });
});
await page.route("**/api/subscriptions/**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: null }) }));
await page.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "superuser" }) }));
await page.route("**/api/users/me**", (r) => {
  if (r.request().method() === "PATCH") {
    patchCalls.push(r.request().postDataJSON());
    return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) });
  }
  return r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: {
    name: "Marco Delia", email: "marco.delia@gmail.com", image: null, usage: null,
  } }) });
});

console.log("— profilo /account —");
await page.goto(`${BASE_URL}/account`, { waitUntil: "domcontentloaded", timeout: 60000 });
await page.waitForSelector('[data-testid="profile-first"]', { timeout: 30000 });
await page.waitForFunction(() => (document.querySelector('[data-testid="profile-first"]')).value.length > 0, null, { timeout: 15000 }).catch(() => {});

// 1) prefill: "Marco Delia" → nome=Marco cognome=Delia
check(await page.inputValue('[data-testid="profile-first"]') === "Marco", "prefill nome (Marco)");
check(await page.inputValue('[data-testid="profile-last"]') === "Delia", "prefill cognome (Delia)");

// 2) select con le 6 opzioni Canva-style + "preferisco non dirlo"
const opts = await page.$$eval('[data-testid="profile-usage"] option', (os) => os.map((o) => o.textContent?.trim()));
check(opts.length === 7, `7 opzioni nel menu uso (${opts.length})`);
check(opts.includes("Piccola azienda") && opts.includes("Studente/Studentessa") && opts.includes("Insegnante")
  && opts.includes("Grande azienda") && opts.includes("Organizzazione no-profit o benefica") && opts.includes("Uso privato"),
  "le 6 opzioni stile Canva ci sono tutte");

// 3) compila: cambio nome, scelgo uso, carico avatar
await page.fill('[data-testid="profile-first"]', "Marco");
await page.fill('[data-testid="profile-last"]', "D'Elia");
await page.selectOption('[data-testid="profile-usage"]', "small-business");
// ── L'AVATAR SI CARICA, NON SI INCOLLA (aggiornata il 30/7, voce D4) ────────
// Questa prova pretendeva un'anteprima `data:image/jpeg`, ed era giusta: fino a
// ieri il ritaglio finiva nel database come data URL. Adesso passa da
// `/api/upload` e nel database va solo l'indirizzo — 15-25 kB letti a ogni
// accesso in meno, e la causa dell'incidente 494 del 22/7 togliera di mezzo.
// Il caricamento si intercetta: la prova non ha uno storage vero.
let caricamenti = 0;
let tipoCaricato = null;
await page.route("**/api/upload", async (r) => {
  caricamenti += 1;
  // Si guarda COSA e' stato spedito: un `multipart` che non contiene un JPEG
  // vorrebbe dire che il ritaglio non e' avvenuto.
  tipoCaricato = /image\/jpeg/.test(r.request().postData() ?? "") ? "image/jpeg" : "?";
  return r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ url: "/api/files/uploads/u1/1234-abcd.jpg", key: "uploads/u1/1234-abcd.jpg" }),
  });
});
await page.setInputFiles('[data-testid="avatar-input"]', "/tmp/test-avatar.png");
await page.waitForFunction(
  () => {
    const img = document.querySelector('[data-testid="avatar-button"] img');
    return (img?.getAttribute("src") ?? "").startsWith("/api/files/");
  },
  null,
  { timeout: 15000 },
).catch(() => {});

const avatarSrc = await page.evaluate(
  () => document.querySelector('[data-testid="avatar-button"] img')?.getAttribute("src") ?? "",
);
check(caricamenti === 1, `il ritaglio viene CARICATO, una volta sola (${caricamenti})`);
check(tipoCaricato === "image/jpeg", `e quello che si carica e' il ritaglio JPEG (${tipoCaricato})`);
check(
  avatarSrc.startsWith("/api/files/"),
  `l'anteprima e' un indirizzo, non un'immagine incollata (${avatarSrc.slice(0, 40)})`,
);
check(
  !avatarSrc.startsWith("data:"),
  "e NON e' un data URL: e' la voce D4, ed e' la causa dell'incidente 494",
);

// 4) salva → PATCH con payload giusto
await page.click('[data-testid="profile-save"]');
await page.waitForFunction(() => true, null, { timeout: 1000 }).catch(() => {});
await page.waitForTimeout(1200);
check(patchCalls.length === 1, "una PATCH /api/users/me");
const body = patchCalls[0] ?? {};
check(body.name === "Marco D'Elia", `nome completo nel payload ("${body.name}")`);
check(body.usage === "small-business", `uso nel payload ("${body.usage}")`);
// IL CONTROLLO CHE VALE LA VOCE D4: nel payload va un INDIRIZZO, e non un'
// immagine. Prima qui si pretendeva un data URL da decine di kilobyte, e quel
// campo viene letto a ogni accesso — piu' l'incidente 494 del 22/7, quando
// finiva anche nel token e quindi nei cookie.
check(
  typeof body.image === "string" && body.image.startsWith("/api/files/"),
  `nel payload va l'indirizzo dell'avatar ("${String(body.image).slice(0, 40)}")`,
);
check(
  !String(body.image).startsWith("data:"),
  "e NON un data URL: e' esattamente cio' che la voce D4 doveva togliere",
);
check(
  (body.image?.length ?? 0) < 512,
  `l'avatar nel database sta in poche decine di byte (${body.image?.length} caratteri)`,
);

// 5) toast di conferma + (best effort) refresh sessione richiesto
const toastTxt = await page.textContent("body");
check(/Profilo salvato/.test(toastTxt), "toast 'Profilo salvato!'");

await scattoDiagnostico(page, { path: "e2e/out-profile-final.png" });

console.log(`\n═══ RISULTATO: ${ok.length} ok, ${ko.length} falliti ═══`);
if (ko.length) { console.log("FALLITI:", ko.join(" | ")); process.exitCode = 1; }
await browser.close();
