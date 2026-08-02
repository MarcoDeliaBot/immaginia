import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { compilaProgetto, creaProgettoDaBrief, progettoDaBriefSchema } from "@/features/mcp/progetto-completo";

describe("il brief minimo MCP", () => {
  it("accetta una frase come unico dato", () => {
    assert.deepEqual(progettoDaBriefSchema.parse({ brief: "corsi di scrap booking online" }), {
      brief: "corsi di scrap booking online",
    });
  });

  it("deriva valori validi e un nome dal brief", () => {
    const spec = creaProgettoDaBrief("corsi di scrap booking online");
    assert.equal(spec.nome, "Corsi di scrap booking online");
    assert.equal(spec.larghezza, 1080);
    assert.equal(spec.altezza, 1350);
    assert.ok((spec.livelli?.length ?? 0) >= 5);
  });

  it("produce oggetti separati e modificabili, non un'immagine appiattita", () => {
    const compilato = compilaProgetto(creaProgettoDaBrief("corsi di scrap booking online"), [], ["pagina-brief"]);
    const documento = JSON.parse(compilato.json);
    const canvas = JSON.parse(documento.pages[0].json);
    const oggetti = canvas.objects.filter((o: { name?: string }) => o.name !== "page");
    assert.equal(compilato.saltati.length, 0);
    assert.equal(oggetti.length, 7, "sei livelli editabili piu' il foglio");
    assert.ok(oggetti.some((o: { type?: string; editable?: boolean }) => o.type === "textbox" && o.editable));
    assert.ok(oggetti.some((o: { type?: string }) => o.type === "rect"));
    assert.equal(oggetti.some((o: { type?: string }) => o.type === "image"), false);
  });
});
