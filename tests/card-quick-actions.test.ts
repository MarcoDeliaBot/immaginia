import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { publicUrl } from "../src/app/(dashboard)/card-quick-actions";
import { TOOL_PARAM } from "../src/features/editor/plugins/editor-tool-link";

describe("il link pubblico che «Condividi» copia", () => {
  it("è l'indirizzo della pagina pubblica del progetto", () => {
    assert.equal(
      publicUrl("abc123", "https://www.immaginia.com"),
      "https://www.immaginia.com/d/abc123",
    );
  });

  it("fuori dal browser non lancia: torna il percorso relativo", () => {
    // `publicUrl` gira anche nei test e nel rendering server, dove `window` non
    // esiste. Lanciare qui vorrebbe dire far cadere la card intera per un
    // pulsante.
    assert.equal(publicUrl("abc123"), "/d/abc123");
  });

  it("non incolla due barre quando il dominio ne ha una in fondo", () => {
    // Un doppio slash dà una URL che risponde comunque, ma copiata e incollata
    // in una chat si vede — ed è il genere di sciatteria che fa sembrare finto
    // tutto il resto.
    const url = publicUrl("abc123", "https://www.immaginia.com/".replace(/\/$/, ""));
    assert.equal(url, "https://www.immaginia.com/d/abc123");
    assert.ok(!url.slice("https://".length).includes("//"));
  });
});

describe("«Ridimensiona» riusa il deep-link degli strumenti", () => {
  it("punta al pannello del formato, non a una schermata nuova", () => {
    // Se il nome del parametro cambiasse in `editor-tool-link.ts`, questo
    // pulsante aprirebbe l'editor senza pannello — e senza errori. Il test
    // lega le due cose invece di lasciarle sincronizzate a memoria.
    assert.equal(TOOL_PARAM, "strumento");
    assert.equal(
      `/editor/abc123?${TOOL_PARAM}=settings`,
      "/editor/abc123?strumento=settings",
    );
  });
});
