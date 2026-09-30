// Prove della NAVIGAZIONE DELLA DASHBOARD (13/8, voce 75).
//
// ── PERCHÉ ESISTE ──
// «Home» e «Progetti» erano due voci diverse verso lo STESSO `/dashboard`, e
// «Progetti» aveva il criterio di attivazione vuoto (`m: ""`): non si accendeva
// mai. Marco, il 4/8: «Home e Progetti puntano entrambi a /dashboard, mentre
// Progetti non risulta mai attivo… non limitarti a cambiare l'etichetta
// mantenendo due link identici». Rileggendo il file non si vedeva: le due righe
// stavano a quattro di distanza e ognuna, presa da sola, era scritta bene.
// Il difetto non è in una riga, è nella RELAZIONE fra due righe — ed è
// esattamente il genere di cosa che una rilettura non trova e una misura sì.
//
// ── COSA MISURA, E PERCHÉ QUI ──
// `DEST` in `sidebar-routes.tsx` è la sorgente UNICA di tutte e tre le
// superfici: la barra da cinque posti del telefono, il pannello «Altro» e la
// barra del desktop. Un doppione lì dentro è un doppione su tutte e tre, e una
// voce che esce di lì esce da tutte e tre — per questo si misura l'elenco e non
// il DOM tre volte. Le invarianti:
//   1. nessun indirizzo compare due volte;
//   2. nessuna voce ha un criterio di attivazione vuoto (= voce sempre spenta);
//   3. ogni indirizzo ha davvero un `page.tsx` dietro.
// La terza è la regola che `test-sidebar.mjs` scrive a parole dal 27/7 — «una
// voce di menu porta a una pagina che esiste» — e che finora nessuno misurava
// sull'elenco intero: è quella che impedisce di richiudere la voce 75
// inventando un `/progetti` che non c'è.
//
// ⚠️ IL LOGO NON È UN DOPPIONE. Anche `dashboard-header.tsx` punta a
// `/dashboard`, ed è giusto così: è il logo (`aria-label="Immaginia"`), non una
// voce di menu, e infatti non sta in `DEST`. Qui si misura la navigazione, non
// ogni ancora della pagina.
//
// ── OGNI SONDA PORTA IL SUO CONTROLLO POSITIVO ──
// Questa prova legge del TESTO, quindi «zero doppioni» è una buona notizia solo
// se il lettore ha davvero letto: se qualcuno riordinasse i campi di una voce,
// un lettore muto tornerebbe verde su un file che non ha capito. Perciò il
// numero di voci LETTE deve combaciare con quello delle voci SCRITTE, e il
// risolutore dei percorsi viene provato nelle due direzioni — deve vedere una
// rotta che c'è e non vedere una che non c'è.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";

const RADICE = join(dirname(fileURLToPath(import.meta.url)), "..");
const SORGENTE = readFileSync(
  join(RADICE, "src", "app", "(dashboard)", "sidebar-routes.tsx"),
  "utf8",
);

// ── L'elenco `DEST`, letto dal sorgente ──
// Non si importa il modulo: è un componente client che tira dentro React,
// lucide e `next/navigation`, e registra due dizionari al momento dell'import.
// Per leggere nove righe di dati sarebbe un prezzo assurdo, e il primo di quei
// moduli che cambia farebbe fallire una prova che non parla di lui.
const apre = SORGENTE.indexOf("const DEST = [");
assert.notEqual(apre, -1, "l'elenco DEST non si trova più: è stato rinominato?");
const chiude = SORGENTE.indexOf("\n];", apre);
assert.ok(chiude > apre, "l'elenco DEST non si chiude: il lettore ha perso il filo");
const BLOCCO = SORGENTE.slice(apre, chiude);

type Voce = { id: string; href: string; m: string };
const VOCI: Voce[] = [
  ...BLOCCO.matchAll(/\{\s*id:\s*"([^"]+)"[^}]*?href:\s*"([^"]+)"[^}]*?m:\s*"([^"]*)"\s*\}/g),
].map(([, id, href, m]) => ({ id, href, m }));

// Quante voci sono SCRITTE, contate in un modo che non dipende dai campi.
const SCRITTE = (BLOCCO.match(/^\s*\{\s*id:/gm) ?? []).length;

// ── Le rotte che esistono davvero ──
// Un percorso dell'app router è la cartella del suo `page.tsx` senza i gruppi
// `(...)` e senza le rotte parallele `@...`, che non compaiono nell'indirizzo.
const APP = join(RADICE, "src", "app");
const pagine = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? pagine(join(dir, e.name))
      : e.name === "page.tsx"
        ? [join(dir, e.name)]
        : [],
  );
const ROTTE = new Set(
  pagine(APP).map(
    (f) =>
      `/${relative(APP, dirname(f))
        .split(sep)
        .filter((s) => s !== "" && !s.startsWith("(") && !s.startsWith("@"))
        .join("/")}`,
  ),
);

describe("la barra della dashboard non ha due strade per lo stesso posto", () => {
  it("controllo positivo: il lettore ha letto tutte le voci scritte", () => {
    assert.equal(
      VOCI.length,
      SCRITTE,
      `lette ${VOCI.length} voci su ${SCRITTE} scritte: i campi di una voce sono stati riordinati e il lettore non la riconosce più`,
    );
    assert.ok(VOCI.length >= 8, `solo ${VOCI.length} voci: l'elenco è stato svuotato?`);
    for (const id of ["home", "support", "cestino"])
      assert.ok(
        VOCI.some((v) => v.id === id),
        `la voce «${id}» non c'è: il lettore sta guardando l'elenco sbagliato`,
      );
  });

  it("⚠️ nessun indirizzo compare due volte", () => {
    const per = new Map<string, string[]>();
    for (const v of VOCI) per.set(v.href, [...(per.get(v.href) ?? []), v.id]);
    const doppi = [...per]
      .filter(([, ids]) => ids.length > 1)
      .map(([href, ids]) => `${href} ← ${ids.join(" + ")}`);
    assert.deepEqual(doppi, [], `due voci di menu per lo stesso indirizzo: ${doppi.join("; ")}`);
  });

  it("un solo link porta a /dashboard, ed è «Home»", () => {
    assert.deepEqual(
      VOCI.filter((v) => v.href === "/dashboard").map((v) => v.id),
      ["home"],
    );
  });

  it("⚠️ nessuna voce resta spenta comunque vada", () => {
    // `attiva()` riconosce tre forme sole: `?cestino`, `=percorso` e
    // `^prefisso`. Qualunque altra cosa cade nell'ultimo `: false` e la voce non
    // si accende MAI — si vede, si clicca, e non risulta mai quella corrente.
    // «Progetti» aveva `m: ""` ed era esattamente questo: metà del difetto della
    // voce 75, l'altra metà era l'indirizzo ripetuto.
    // ⚠️ Non basta pretendere che `m` non sia vuoto: `m: "dashboard"` — senza il
    // segno davanti — è non vuoto e altrettanto spento. Qui si pretende una
    // forma che `attiva()` sappia davvero leggere.
    const spente = VOCI.filter((v) => v.m !== "?cestino" && !/^[=^]./.test(v.m)).map(
      (v) => `${v.id} → ${v.href} (m: ${JSON.stringify(v.m)})`,
    );
    assert.deepEqual(spente, [], `voci che non si accendono mai: ${spente.join("; ")}`);
  });
});

describe("una voce di menu porta a una pagina che esiste", () => {
  it("controllo positivo: il risolutore vede quel che c'è e non vede quel che manca", () => {
    assert.ok(ROTTE.size > 40, `solo ${ROTTE.size} rotte trovate: il risolutore non legge`);
    assert.ok(ROTTE.has("/dashboard"), "il risolutore non vede /dashboard: è cieco");
    assert.ok(
      !ROTTE.has("/questa-rotta-non-e-mai-esistita"),
      "il risolutore accetta qualunque indirizzo: dice verde su tutto",
    );
  });

  it("⚠️ ogni indirizzo di DEST ha un page.tsx dietro", () => {
    // LETTERA 426: /modelli non ha più page.tsx proprio — risponde 301
    // PERMANENTE dal middleware verso la casa linguisticata (/it/modelli o la
    // lingua negoziata): la voce del menu porta dove deve, con il biglietto
    // di trasloco dietro.
    const serviteDalTrasloco = new Set(["/modelli"]);
    const orfane = VOCI.filter((v) => !ROTTE.has(v.href) && !serviteDalTrasloco.has(v.href)).map(
      (v) => `${v.id} → ${v.href}`,
    );
    assert.deepEqual(orfane, [], `voci verso pagine che non esistono: ${orfane.join("; ")}`);
  });
});
