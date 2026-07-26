import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  LINKABLE_TOOLS,
  TOOL_PARAM,
  isLinkableTool,
  readToolFromParams,
  toolLink,
} from "../src/features/editor/plugins/editor-tool-link";
import {
  EDITOR_PLUGIN_MANIFEST,
  editorPluginRequiresSelection,
} from "../src/features/editor/plugins/editor-plugin-manifest";

describe("quali strumenti si possono aprire da un link", () => {
  it("gli strumenti che dipendono da una selezione restano fuori", () => {
    // È il cuore della faccenda: `onClearSelection` nell'editor richiude
    // immediatamente uno strumento che pretende una selezione, quindi un link
    // a `?strumento=clone-stamp` aprirebbe un pannello che sparisce nello
    // stesso fotogramma — un link rotto che non dà alcun errore.
    for (const tool of LINKABLE_TOOLS) {
      assert.equal(
        editorPluginRequiresSelection(tool),
        false,
        `${tool} dipende dalla selezione e non può stare in un link`,
      );
    }
    assert.equal(isLinkableTool("clone-stamp"), false);
    assert.equal(isLinkableTool("magic-wand"), false);
    assert.equal(isLinkableTool("fill"), false);
  });

  it("gli strumenti senza pannello restano fuori: non c'è niente da aprire", () => {
    assert.equal(isLinkableTool("select"), false);
    assert.ok(!LINKABLE_TOOLS.includes("select" as never));
  });

  it("gli strumenti delle pagine-strumento ci sono", () => {
    // Se una di queste tornasse falsa, la pagina pubblica corrispondente
    // porterebbe a un editor vuoto senza dire niente a nessuno.
    assert.ok(isLinkableTool("frames"), "/collage punta qui");
    assert.ok(isLinkableTool("diagram"), "/diagrammi punta qui");
  });

  it("l'elenco viene dal manifesto, non da una copia a mano", () => {
    const expected = EDITOR_PLUGIN_MANIFEST.filter(
      (plugin) => plugin.panel && !editorPluginRequiresSelection(plugin.id),
    ).length;
    assert.equal(LINKABLE_TOOLS.length, expected);
  });
});

describe("leggere lo strumento dalla URL", () => {
  it("legge il parametro da una query string", () => {
    assert.equal(readToolFromParams(new URLSearchParams("strumento=frames")), "frames");
    assert.equal(readToolFromParams(new URLSearchParams("strumento=diagram")), "diagram");
  });

  it("legge anche i parametri come li passa Next alle pagine server", () => {
    assert.equal(readToolFromParams({ strumento: "diagram" }), "diagram");
  });

  it("un valore inventato non è un errore: si ignora", () => {
    // Una URL storpiata in una chat non deve lasciare una pagina bianca.
    assert.equal(readToolFromParams(new URLSearchParams("strumento=pizza")), null);
    assert.equal(readToolFromParams(new URLSearchParams("strumento=")), null);
    assert.equal(readToolFromParams(new URLSearchParams("altro=frames")), null);
    assert.equal(readToolFromParams(new URLSearchParams()), null);
    assert.equal(readToolFromParams(null), null);
    assert.equal(readToolFromParams(undefined), null);
  });

  it("ripetuto due volte prende il primo, non indovina", () => {
    assert.equal(readToolFromParams({ strumento: ["frames", "diagram"] }), "frames");
    assert.equal(readToolFromParams({ strumento: [] }), null);
  });

  it("non si fa ingannare da un valore che non è testo", () => {
    assert.equal(isLinkableTool(undefined), false);
    assert.equal(isLinkableTool(42), false);
    assert.equal(isLinkableTool({ toString: () => "frames" }), false);
  });
});

describe("costruire il link", () => {
  it("mette il parametro con il nome che la pagina legge", () => {
    assert.equal(toolLink("/demo", "frames"), `/demo?${TOOL_PARAM}=frames`);
    assert.equal(toolLink("/demo", "diagram"), "/demo?strumento=diagram");
  });

  it("va e torna: quello che si scrive si rilegge", () => {
    for (const tool of LINKABLE_TOOLS) {
      const query = toolLink("/demo", tool).split("?")[1];
      assert.equal(readToolFromParams(new URLSearchParams(query)), tool);
    }
  });
});
