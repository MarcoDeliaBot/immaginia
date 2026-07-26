import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  BLOCKS_MARKER,
  applySectionOverrides,
  escapeHtml,
  injectPageBlocks,
  renderPageBlocks,
  renderThemeStyle,
} from "../src/lib/page-content-html";
import type { PageContent } from "../src/lib/page-content";

const content = (over: Partial<PageContent> = {}): PageContent =>
  ({
    blocks: [
      {
        id: "b1",
        heading: "Crea gratis",
        body: "Tutte le funzioni, senza carta di credito.",
        ctaLabel: "Inizia",
        ctaHref: "/sign-up",
        visible: true,
      },
    ],
    theme: {
      accent: "#7C3AED",
      background: "#ffffff",
      radius: 12,
      density: "normale",
    },
    ...over,
  }) as PageContent;

describe("blocchi in HTML", () => {
  it("rende titolo, testo e pulsante", () => {
    const html = renderPageBlocks(content());
    assert.ok(html.includes("Crea gratis"));
    assert.ok(html.includes("senza carta di credito"));
    assert.ok(html.includes('href="/sign-up"'));
  });

  it("una sezione nascosta non finisce nella pagina", () => {
    const html = renderPageBlocks(
      content({
        blocks: [
          { id: "b1", heading: "Visibile", body: "x", visible: true },
          { id: "b2", heading: "Nascosta", body: "y", visible: false },
        ],
      } as Partial<PageContent>),
    );
    assert.ok(html.includes("Visibile"));
    assert.ok(!html.includes("Nascosta"));
  });

  it("senza blocchi visibili non produce una sezione vuota", () => {
    assert.equal(renderPageBlocks(content({ blocks: [] } as Partial<PageContent>)), "");
    assert.equal(renderPageBlocks(null), "");
  });

  it("un blocco senza titolo né testo viene saltato", () => {
    const html = renderPageBlocks(
      content({
        blocks: [{ id: "b1", heading: "", body: "", visible: true }],
      } as Partial<PageContent>),
    );
    assert.equal(html, "");
  });

  it("il pulsante compare solo se ha ETICHETTA e destinazione", () => {
    const soloLabel = renderPageBlocks(
      content({
        blocks: [{ id: "b1", heading: "T", body: "B", ctaLabel: "Vai", visible: true }],
      } as Partial<PageContent>),
    );
    // attenzione: `<article` contiene «<a». Si cerca il tag àncora vero.
    assert.ok(!soloLabel.includes("<a "));
    assert.ok(!soloLabel.includes("page-block__cta"));
  });
});

describe("il markup non passa mai dai contenuti", () => {
  it("i caratteri pericolosi diventano testo", () => {
    assert.equal(escapeHtml('<script>"x"</script>'), "&lt;script&gt;&quot;x&quot;&lt;/script&gt;");
  });

  it("uno script in un titolo resta lettere sullo schermo", () => {
    const html = renderPageBlocks(
      content({
        blocks: [
          {
            id: "b1",
            heading: '<script>alert(1)</script>',
            body: "<img src=x onerror=alert(1)>",
            visible: true,
          },
        ],
      } as Partial<PageContent>),
    );
    // Il punto non è che la parola sparisca, ma che non sia più markup: il
    // testo "onerror=" resta scritto, e va bene — non è un attributo.
    assert.ok(!html.includes("<script>"));
    assert.ok(!html.includes("<img src=x"));
    assert.ok(html.includes("&lt;script&gt;"));
    assert.ok(html.includes("&lt;img"));
  });

  it("una destinazione con virgolette non può uscire dall'attributo", () => {
    const html = renderPageBlocks(
      content({
        blocks: [
          {
            id: "b1",
            heading: "T",
            body: "B",
            ctaLabel: "Vai",
            ctaHref: '/x" onmouseover="alert(1)',
            visible: true,
          },
        ],
      } as Partial<PageContent>),
    );
    assert.ok(!html.includes('onmouseover="alert'));
    assert.ok(html.includes("&quot;"));
  });
});

describe("tema", () => {
  it("traduce il tema in variabili CSS", () => {
    const style = renderThemeStyle(content());
    assert.ok(style.includes("--page-accent: #7C3AED"));
    assert.ok(style.includes("--page-radius: 12px"));
  });

  it("senza tema non impone niente alla landing", () => {
    assert.equal(renderThemeStyle(null), "");
  });
});

describe("inserimento nella landing", () => {
  const landing = `<main><section>ciao</section>\n${BLOCKS_MARKER}\n</main>`;

  it("mette i blocchi al posto del segnaposto", () => {
    const html = injectPageBlocks(landing, content());
    assert.ok(html.includes("Crea gratis"));
    assert.ok(!html.includes(BLOCKS_MARKER));
  });

  it("senza blocchi il segnaposto sparisce senza lasciare buchi", () => {
    const html = injectPageBlocks(landing, null);
    assert.ok(!html.includes(BLOCKS_MARKER));
    assert.ok(html.includes("<main>"));
  });

  it("se il segnaposto non c'è l'HTML resta identico", () => {
    const senza = "<main><section>ciao</section></main>";
    assert.equal(injectPageBlocks(senza, content()), senza);
  });
});

describe("riscrittura delle sezioni storiche", () => {
  const landing = `
<main>
  <section class="sec" data-od-id="gratis">
    <h2>Titolo originale</h2>
    <p class="lead">Testo originale.</p>
    <p>Secondo paragrafo che NON va toccato.</p>
  </section>
  <section class="sec" data-od-id="prezzi">
    <h2>Prezzi</h2>
    <p>Descrizione prezzi.</p>
  </section>
</main>`;

  const withSections = (sections: Record<string, { heading?: string; body?: string }>) =>
    ({ blocks: [], theme: content().theme, sections }) as PageContent;

  it("cambia titolo e primo paragrafo della sezione indicata", () => {
    const html = applySectionOverrides(
      landing,
      withSections({ gratis: { heading: "Nuovo titolo", body: "Nuovo testo." } }),
    );
    assert.ok(html.includes("Nuovo titolo"));
    assert.ok(html.includes("Nuovo testo."));
    assert.ok(!html.includes("Titolo originale"));
  });

  it("non tocca il secondo paragrafo né le altre sezioni", () => {
    const html = applySectionOverrides(
      landing,
      withSections({ gratis: { heading: "X", body: "Y" } }),
    );
    assert.ok(html.includes("Secondo paragrafo che NON va toccato"));
    assert.ok(html.includes("Descrizione prezzi."));
  });

  it("riscrive più sezioni insieme", () => {
    const html = applySectionOverrides(
      landing,
      withSections({
        gratis: { heading: "Uno" },
        prezzi: { heading: "Due" },
      }),
    );
    assert.ok(html.includes("Uno") && html.includes("Due"));
  });

  it("una sezione che non esiste non rompe niente", () => {
    const html = applySectionOverrides(landing, withSections({ inesistente: { heading: "X" } }));
    assert.equal(html, landing);
  });

  it("una riscrittura vuota lascia il testo originale", () => {
    const html = applySectionOverrides(landing, withSections({ gratis: { heading: "", body: "" } }));
    assert.ok(html.includes("Titolo originale"));
  });

  it("senza riscritture l'HTML resta identico", () => {
    assert.equal(applySectionOverrides(landing, content()), landing);
    assert.equal(applySectionOverrides(landing, null), landing);
  });

  it("il markup nel testo riscritto resta testo", () => {
    const html = applySectionOverrides(
      landing,
      withSections({ gratis: { heading: "<script>alert(1)</script>" } }),
    );
    assert.ok(!html.includes("<script>alert"));
    assert.ok(html.includes("&lt;script&gt;"));
  });
});
