import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  DEFAULT_THEME,
  EDITABLE_PAGES,
  MAX_BLOCKS,
  isEditablePage,
  parsePageContent,
  safeHref,
  safeImage,
  sanitizePageContent,
  sanitizeTheme,
  themeToCssVariables,
} from "../src/lib/page-content";

describe("contenuti di pagina · sicurezza", () => {
  it("scarta i link che non sono percorsi interni", () => {
    // Sono i casi che rendono pericoloso l'HTML libero: qui non passano.
    for (const bad of [
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      "data:text/html,<script>alert(1)</script>",
      "//evil.example.com",
      "https://evil.example.com/phishing",
      "vbscript:msgbox(1)",
    ]) {
      assert.equal(safeHref(bad), undefined, `${bad} non deve passare`);
    }
  });

  it("accetta i percorsi interni legittimi", () => {
    assert.equal(safeHref("/modelli"), "/modelli");
    assert.equal(safeHref("/sign-up?ref=home"), "/sign-up?ref=home");
  });

  it("per le immagini ammette interne e https, mai data:", () => {
    assert.equal(safeImage("/og.png"), "/og.png");
    assert.equal(safeImage("https://cdn.example.com/a.jpg"), "https://cdn.example.com/a.jpg");
    // una data URL può contenere un SVG con script
    assert.equal(safeImage("data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pg=="), undefined);
    assert.equal(safeImage("http://insecure.example.com/a.jpg"), undefined);
    assert.equal(safeImage("//evil.example.com/a.jpg"), undefined);
  });

  it("il testo resta testo: niente markup interpretato, solo caratteri", () => {
    const clean = sanitizePageContent({
      blocks: [{ heading: "<script>alert(1)</script>", body: "ciao" }],
    });
    // Non "ripuliamo" l'HTML: lo conserviamo come TESTO. Sarà React a
    // renderizzarlo come stringa, non come markup — è la garanzia vera.
    assert.equal(typeof clean.blocks[0].heading, "string");
    assert.ok(clean.blocks[0].heading.includes("script"));
  });

  it("taglia i testi troppo lunghi invece di rifiutare tutto", () => {
    const clean = sanitizePageContent({
      blocks: [{ heading: "x".repeat(500), body: "y".repeat(2000) }],
    });
    assert.equal(clean.blocks[0].heading.length, 120);
    assert.equal(clean.blocks[0].body.length, 600);
  });

  it("limita il numero di sezioni", () => {
    const clean = sanitizePageContent({
      blocks: Array.from({ length: 50 }, (_, index) => ({ heading: `s${index}` })),
    });
    assert.equal(clean.blocks.length, MAX_BLOCKS);
  });

  it("un blocco nuovo è visibile: non deve sparire per omissione", () => {
    const clean = sanitizePageContent({ blocks: [{ heading: "a" }] });
    assert.equal(clean.blocks[0].visible, true);
    const hidden = sanitizePageContent({
      blocks: [{ heading: "a", visible: false }],
    });
    assert.equal(hidden.blocks[0].visible, false);
  });
});

describe("contenuti di pagina · tema", () => {
  it("accetta solo colori esadecimali validi", () => {
    assert.equal(sanitizeTheme({ accent: "#123abc" }).accent, "#123abc");
    for (const bad of ["red", "#12", "rgb(1,2,3)", "url(evil)", "", null]) {
      assert.equal(sanitizeTheme({ accent: bad }).accent, DEFAULT_THEME.accent);
    }
  });

  it("limita il raggio e la densità a valori previsti", () => {
    assert.equal(sanitizeTheme({ radius: 999 }).radius, 32);
    assert.equal(sanitizeTheme({ radius: -5 }).radius, 0);
    assert.equal(sanitizeTheme({ radius: Number.NaN }).radius, DEFAULT_THEME.radius);
    assert.equal(sanitizeTheme({ density: "enorme" }).density, DEFAULT_THEME.density);
    assert.equal(sanitizeTheme({ density: "ariosa" }).density, "ariosa");
  });

  it("produce variabili CSS, non regole: niente CSS injection", () => {
    const vars = themeToCssVariables(sanitizeTheme({ accent: "#000000" }));
    assert.equal(vars["--page-accent"], "#000000");
    assert.ok(vars["--page-radius"].endsWith("px"));
    // qualunque tentativo di iniettare finisce comunque nel default
    const evil = themeToCssVariables(
      sanitizeTheme({ accent: "#000; } body { display:none } .x{" }),
    );
    assert.equal(evil["--page-accent"], DEFAULT_THEME.accent);
  });
});

describe("contenuti di pagina · lettura tollerante", () => {
  it("un JSON illeggibile o vuoto vale come «usa i testi predefiniti»", () => {
    for (const bad of ["", "   ", "{", "null", "[]", "{}", 42, null, undefined]) {
      assert.equal(parsePageContent(bad), null);
    }
  });

  it("un contenuto senza blocchi NON sostituisce i predefiniti", () => {
    // altrimenti un salvataggio a vuoto svuoterebbe la homepage
    assert.equal(parsePageContent(JSON.stringify({ blocks: [], theme: {} })), null);
  });

  it("un contenuto valido viene riletto per intero", () => {
    const stored = JSON.stringify({
      blocks: [{ id: "hero", heading: "Titolo", body: "Testo", visible: true }],
      theme: { accent: "#111111", background: "#ffffff", radius: 8, density: "ariosa" },
    });
    const parsed = parsePageContent(stored);
    assert.equal(parsed?.blocks[0].heading, "Titolo");
    assert.equal(parsed?.theme?.accent, "#111111");
    assert.equal(parsed?.theme?.density, "ariosa");
  });
});

describe("contenuti di pagina · pagine ammesse", () => {
  it("l'elenco è chiuso: non si scrive su pagine arbitrarie", () => {
    assert.equal(isEditablePage("home"), true);
    for (const bad of ["admin", "../admin", "editor", "", "dashboard"]) {
      assert.equal(isEditablePage(bad), false);
    }
  });

  it("ogni pagina modificabile ha etichetta e percorso", () => {
    for (const [key, value] of Object.entries(EDITABLE_PAGES)) {
      assert.ok(value.label.length > 0, key);
      assert.ok(value.path.startsWith("/"), key);
    }
  });
});
