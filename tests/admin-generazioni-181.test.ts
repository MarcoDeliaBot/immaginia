import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import assert from "node:assert/strict";

import { VistaGenerazioni, righeDaEsito } from "../src/app/admin/generazioni/vista";

// ─────────────────────────────────────────────────────────────────────────────
// LA CONSOLE DELLE GENERAZIONI CONSERVATE (incarico 181, voce 117)
//
// Due metà:
//  · COMPORTAMENTALE sulla vista pura (`vista.tsx`): righe finte → la tabella
//    mostra chi, quando, cosa, a che misura; vuoto e degradato hanno messaggi
//    loro. Nessun database: la vista non sa che esiste.
//  · STRUTTURALE sulla pagina (`page.tsx`, letta come la 148 legge le rotte):
//    la guardia (sessione + ruolo admin/superuser), la query DI SOLA LETTURA
//    con ordine e limite, e il divieto di scrittura — una console che
//    elenca non deve mai poter modificare.
// ─────────────────────────────────────────────────────────────────────────────

const QUI = dirname(fileURLToPath(import.meta.url));
const pagina = readFileSync(
  join(QUI, "../src/app/admin/generazioni/page.tsx"),
  "utf8",
).replace(/\r\n/g, "\n");

const rigaFinta = (suffisso: string): Record<string, unknown> => ({
  chiave: `generata/utente/${suffisso}.png`,
  prompt: `un manifesto per la festa del ${suffisso}`,
  width: 1024,
  height: 1024,
  createdAt: `2026-09-05 10:00:0${suffisso}`,
  email: `persona-${suffisso}@esempio.invalid`,
  nome: `Persona ${suffisso}`,
});

test("la vista mostra chi, quando, cosa e a che misura", () => {
  const html = renderToStaticMarkup(
    createElement(VistaGenerazioni, {
      righe: righeDaEsito([rigaFinta("1"), rigaFinta("2")]),
    }),
  );
  assert.ok(html.includes("persona-1@esempio.invalid"), "manca l'email");
  assert.ok(html.includes("persona-2@esempio.invalid"), "manca la seconda persona");
  assert.ok(html.includes("un manifesto per la festa del 2"), "manca il prompt");
  assert.ok(html.includes("1024×1024"), "manca la misura");
  assert.ok(html.includes("2026"), "manca la data");
});

test("il registro vuoto lo dice, e non sembra un guasto", () => {
  const html = renderToStaticMarkup(
    createElement(VistaGenerazioni, { righe: [] }),
  );
  assert.ok(html.includes("Nessuna generazione conservata"));
});

test("il degradato lo dice: tabella assente non è elenco vuoto", () => {
  const html = renderToStaticMarkup(
    createElement(VistaGenerazioni, { righe: [], degradato: "tabella assente" }),
  );
  assert.ok(html.includes("tabella assente"), "manca il motivo del degradato");
  assert.ok(
    !html.includes("Nessuna generazione conservata"),
    "il vuoto non deve fingere normalità quando la lettura è degradata",
  );
});

test("righeDaEsito sopravvive a campi nulli e numeri testuali", () => {
  const [r] = righeDaEsito([
    {
      chiave: "k",
      prompt: null,
      width: "800",
      height: "600",
      createdAt: null,
      email: null,
      nome: null,
    },
  ]);
  assert.equal(r.prompt, "");
  assert.equal(r.width, 800);
  assert.equal(r.height, 600);
  assert.equal(r.email, "");
  const html = renderToStaticMarkup(createElement(VistaGenerazioni, { righe: [r] }));
  assert.ok(html.includes("(utente non risolto)"), "l'utente non risolto resta tale");
});

test("la pagina è di SOLA LETTURA: nessuna scrittura nel file", () => {
  assert.ok(!/\bINSERT\s+INTO\b/i.test(pagina), "la pagina scrive: INSERT");
  assert.ok(!/\bUPDATE\s+/i.test(pagina), "la pagina scrive: UPDATE");
  assert.ok(!/\bDELETE\s+FROM\b/i.test(pagina), "la pagina scrive: DELETE");
});

test("la pagina è guardata: sessione e ruolo admin/superuser prima della query", () => {
  assert.match(pagina, /protectServer\(\)/, "manca la guardia di sessione");
  assert.match(pagina, /"admin"/, "manca il ruolo admin fra gli ammessi");
  assert.match(pagina, /"superuser"/, "manca il ruolo superuser fra gli ammessi");
  assert.ok(
    pagina.indexOf("RUOLI_AMMESSI") < pagina.indexOf('FROM "immagine_generata"'),
    "il controllo del ruolo deve precedere la lettura della tabella",
  );
});

test("la lettura è ordinata e limitata", () => {
  assert.match(pagina, /ORDER BY g\."createdAt" DESC/);
  assert.match(pagina, /LIMIT \$\{RIGHE_MASSIME\}/);
  // ⚠️ Il tetto vive in generazioni-limiti.ts: i file page di Next non
  // ammettono esportazioni arbitrarie (la cura della fusione, 5/9).
  const limiti = readFileSync(
    join(QUI, "../src/app/admin/generazioni/generazioni-limiti.ts"),
    "utf8",
  ).replace(/\r\n/g, "\n");
  assert.match(limiti, /RIGHE_MASSIME = 100/);
});
