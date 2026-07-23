import { chromium } from "playwright";

const failures = [];
let total = 0;
const check = (condition, message) => {
  total += 1;
  console.log(condition ? "  OK" : "  FAIL", message);
  if (!condition) failures.push(message);
};

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: ["--no-sandbox"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const url = "http://localhost:3000/dev/dashboard-preview";
const reset = async () => {
  if (page.url() === url) {
    await page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  } else {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  }
  await page.locator('[data-testid="projects-view"]').waitFor({
    state: "visible",
    timeout: 30_000,
  });
  await page.locator('[data-testid="dashboard-preview-root"][data-hydrated="true"]').waitFor({
    state: "attached",
    timeout: 30_000,
  });
};
const card = (name) =>
  page.locator('[data-testid="project-card"]', { hasText: name });

console.log("— cartelle: crea, rinomina, sposta e filtra —");
await reset();
await page.locator('[data-testid="folder-new"]').click();
await page.locator('[data-testid="folder-name-input"]').fill("Progetti 2026");
await page.locator('[data-testid="folder-create"]').click();
check(
  (await page.locator('[data-testid="folder-chip-Progetti 2026"]').count()) === 1,
  "una cartella nuova compare subito",
);
await page.locator('[data-testid="folder-chip-Progetti 2026"]').click();
await page.locator('[data-testid="folder-rename"]').click();
await page.locator('[data-testid="folder-rename-input"]').fill("Clienti VIP");
await page.locator('[data-testid="folder-rename-save"]').click();
check(
  (await page.locator('[data-testid="folder-chip-Clienti VIP"]').count()) === 1,
  "la cartella viene rinominata",
);
await page.locator('[data-testid="folder-all"]').click();
await page.locator('[data-testid="select-toggle"]').click();
await card("Post saldi estate").click();
await page.locator('[data-testid="bulk-move"]').click();
await page.getByRole("menuitem", { name: "Clienti VIP" }).click();
await page.locator('[data-testid="folder-chip-Clienti VIP"]').click();
check(
  (await page.locator('[data-testid="project-card"]').count()) === 1 &&
    (await card("Post saldi estate").count()) === 1,
  "lo spostamento multiplo alimenta il filtro cartella",
);
check(
  /Clienti VIP/.test((await card("Post saldi estate").textContent()) || ""),
  "la card mostra la cartella corrente",
);

console.log("— preferiti e filtro formato —");
await reset();
const saleCard = card("Post saldi estate");
await saleCard.hover();
await saleCard.locator('[data-testid="star-toggle"]').click();
await page.locator('[data-testid="star-filter"]').click();
check(
  (await page.locator('[data-testid="project-card"]').count()) === 1 &&
    (await card("Post saldi estate").count()) === 1,
  "la stella aggiorna la vista Preferiti",
);
await page.locator('[data-testid="star-filter"]').click();
await page.locator('[data-testid="dash-kind"]').selectOption("dash.preset.story");
check(
  (await page.locator('[data-testid="project-card"]').count()) === 1 &&
    (await card("Storia prodotto").count()) === 1,
  "il formato viene dedotto e filtrato senza tag manuali",
);

console.log("— cestino recuperabile —");
await reset();
const trashCard = card("Post saldi estate");
await trashCard.hover();
await trashCard.locator('button[aria-label="menu"]').click();
await page.locator('[data-testid="move-to-trash"]').click();
await page.locator('[data-testid="tab-trash"]').click();
check((await card("Post saldi estate").count()) === 1, "elimina sposta nel cestino");
await card("Post saldi estate").hover();
await card("Post saldi estate").locator('button[aria-label="menu"]').click();
await page.locator('[data-testid="trash-restore"]').click();
check(
  (await page.locator('[data-testid="project-card"]').count()) === 0,
  "ripristina rimuove il progetto dal cestino",
);
await page.locator('[data-testid="tab-active"]').click();
check((await card("Post saldi estate").count()) === 1, "il progetto ripristinato torna tra gli attivi");

console.log("— selezione multipla in griglia e lista —");
await reset();
await page.locator('[data-testid="select-toggle"]').click();
await card("Post saldi estate").click();
await card("Storia prodotto").click();
check(
  (await page.locator('[data-testid="card-checked"]').count()) === 2,
  "due card possono essere selezionate in griglia",
);
await page.locator('[data-testid="bulk-archive"]').click();
check(
  (await card("Post saldi estate").count()) === 0 &&
    (await card("Storia prodotto").count()) === 0,
  "l'archiviazione in blocco agisce su entrambe",
);
await page.locator('[data-testid="tab-archived"]').click();
check(
  (await card("Post saldi estate").count()) === 1 &&
    (await card("Storia prodotto").count()) === 1,
  "i progetti archiviati restano recuperabili",
);

await reset();
await page.locator('[data-testid="view-list"]').click();
await page.locator('[data-testid="select-toggle"]').click();
const saleRow = page.locator('[data-testid="project-row"]', {
  hasText: "Post saldi estate",
});
await saleRow.click();
check(
  (await saleRow.locator('[data-testid="row-checked"]').count()) === 1,
  "in vista elenco il clic seleziona invece di aprire il progetto",
);
check(
  (await page.locator('[data-testid="bulk-bar"]').count()) === 1,
  "la barra azioni è disponibile anche in vista elenco",
);
await page.locator('[data-testid="dash-kind"]').selectOption("dash.preset.story");
check(
  (await page.locator('[data-testid="bulk-bar"]').count()) === 0 &&
    (await page.locator('[data-testid="project-row"]').count()) === 1,
  "cambiare filtro azzera selezioni invisibili",
);

await browser.close();
if (failures.length) {
  console.error(`Errori: ${failures.join("; ")}`);
  process.exit(1);
}
console.log(
  `Dashboard organizzazione: ${total - failures.length}/${total} verifiche superate`,
);
