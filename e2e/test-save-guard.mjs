// ⚠️ QUESTA SUITE NON PARLA DELLA DEMO (voce 105). Apriva `/demo` solo
// perche' era l'unico editor raggiungibile senza accesso. Dalla voce 105 li'
// gli export non producono niente — e' il comportamento voluto — quindi il
// suo soggetto si prova dove vive: su un progetto vero, con il server finto.
// Il divieto della demo ha la sua prova a parte, in `smoke-demo-limitata.mjs`.
import { chromium } from "playwright";
import { apriEditorReale } from "./editor-reale.mjs";

// AVVISO DI USCITA INTELLIGENTE (21/7, segnalazione Marco): il browser
// mostrava "le modifiche potrebbero non essere salvate" a OGNI ricarica,
// anche a lavoro salvato (handler beforeunload incondizionato). Ora avvisa
// SOLO quando esistono modifiche non ancora confermate dal server.
// Sonda: un Event("beforeunload") cancelable → defaultPrevented dice se
// il browser mostrerebbe la finestra.

const failures = [];
let total = 0;
const check = (c, m) => {
  total += 1;
  console.log(c ? "  OK" : "  FAIL", m);
  if (!c) failures.push(m);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });

await page.route("**/api/auth/session**", (r) =>
  r.fulfill({
    status: 200,
    contentType: "application/json",
    body: JSON.stringify({ user: { id: "e2e", name: "T", email: "e@t.local" }, expires: "2027-01-01T00:00:00Z" }),
  }),
);
await page.route("**/api/subscriptions/**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ data: { active: true, beta: true } }) }),
);
await page.route("**/api/admin/me**", (r) =>
  r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ role: "user" }) }),
);
// il PATCH di salvataggio RIESCE (mock): così il flag "sporco" si pulisce
// ── ⚠️ IL PATCH LO CONTA L'HELPER, NON UNA SECONDA `route` ────────────────
// C'era qui una `page.route("**/api/projects/**")` che contava i PATCH. Con
// l'helper è diventata una trappola silenziosa: Playwright dà la precedenza
// alla route registrata **più tardi**, quindi quella dell'helper prendeva il
// PATCH e questo contatore restava a zero — cioè il controllo «il salvataggio
// è partito davvero» sarebbe stato rosso, o peggio verde per un altro motivo.
// Un contatore solo, dove la finta vive.
let patches = 0;
const registroEditor = await apriEditorReale(page, { onPatch: () => { patches += 1; } });
await page.waitForFunction(() => Boolean(window.__ed), undefined, { timeout: 45_000 });

const probe = () =>
  page.evaluate(() => {
    const e = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  });

// 1) dopo il caricamento (e l'eventuale autosave iniziale confermato):
//    nessuna modifica pendente → NESSUN avviso
await page.waitForTimeout(2000);
await page
  .waitForFunction(
    () => {
      const e = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(e);
      return !e.defaultPrevented;
    },
    undefined,
    { timeout: 10_000 },
  )
  .catch(() => {});
check((await probe()) === false, "lavoro salvato: la ricarica NON chiede conferma");

// 2) modifica appena fatta (salvataggio in coda nel debounce) → AVVISA
await page.evaluate(async () => {
  const v = document.createElement("canvas");
  v.width = 40;
  v.height = 30;
  const x = v.getContext("2d");
  x.fillStyle = "#EF4444";
  x.fillRect(0, 0, 40, 30);
  window.__ed.addImage(v.toDataURL("image/png"));
  await new Promise((r) => setTimeout(r, 120)); // dentro la finestra del debounce
});
check((await probe()) === true, "modifica in coda: la ricarica CHIEDE conferma");

// 3) …e la sonda stessa ha fatto partire il flush: dopo la conferma del
//    server il flag si pulisce → di nuovo NESSUN avviso
await page.waitForFunction(
  () => {
    const e = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(e);
    return !e.defaultPrevented;
  },
  undefined,
  { timeout: 15_000 },
);
check((await probe()) === false, "dopo il salvataggio confermato: di nuovo nessun avviso");
check(patches >= 1, `il salvataggio è partito davvero (${patches} PATCH)`);
check(
  registroEditor.inattese.length === 0,
  `nessuna chiamata inattesa al progetto finto (${registroEditor.inattese.join(", ") || "zero"})`,
);

await browser.close();

if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(`Avviso di uscita: ${total - failures.length}/${total} verifiche superate`);
