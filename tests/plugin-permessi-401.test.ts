import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import {
  azioneConsentita,
  permessiValidi,
  type AzionePlugin,
  type PermessiPlugin,
} from "../src/features/editor/plugins/plugin-permessi";
import { EDITOR_PLUGIN_MANIFEST } from "../src/features/editor/plugins/editor-plugin-manifest";

// ─────────────────────────────────────────────────────────────────────────────
// VOCE 9-A1 (INCARICO 401): IL MODELLO DEI PERMESSI DEI PLUGIN.
//
// ⚠️ Questo è un MODELLO, non una DIFESA. Oggi un plugin gira con gli stessi
// poteri dell'editor: il manifesto dichiara cosa serve, il cancello verifica
// che la dichiarazione ci sia, ma NON c'è isolamento vero. La promessa è che
// quando l'isolamento arriverà (tranche successiva, decisione di Marco), il
// modello sarà già lì a dirgli cosa fermare.
// ─────────────────────────────────────────────────────────────────────────────

describe("401: il cancello del modello dei permessi", () => {
  test("un plugin che dichiara write:canvas può scrivere", () => {
    const p: PermessiPlugin = { scopes: ["read:canvas", "write:canvas"] };
    assert.ok(azioneConsentita(p, { tipo: "write", target: "canvas" }));
    assert.ok(azioneConsentita(p, { tipo: "read", target: "canvas" }));
  });

  test("un plugin SENZA write:canvas NON può scrivere sul canvas", () => {
    const p: PermessiPlugin = { scopes: ["read:canvas"] };
    assert.ok(!azioneConsentita(p, { tipo: "write", target: "canvas" }), "la scrittura è fermata");
    assert.ok(azioneConsentita(p, { tipo: "read", target: "canvas" }), "la lettura passa");
  });

  test("un plugin senza network NON può chiamare rotte esterne", () => {
    const p: PermessiPlugin = { scopes: ["read:canvas"] };
    assert.ok(!azioneConsentita(p, { tipo: "network", url: "https://api.esempio.com" }));
  });

  test("un plugin con network può chiamare solo le rotte dichiarate", () => {
    const p: PermessiPlugin = {
      scopes: ["network"],
      rotte: ["https://api.openai.com"],
    };
    assert.ok(azioneConsentita(p, { tipo: "network", url: "https://api.openai.com/v1/chat" }));
    assert.ok(!azioneConsentita(p, { tipo: "network", url: "https://altro.sito.com/api" }));
  });

  test("uno storage non dichiarato è fermato", () => {
    const p: PermessiPlugin = { scopes: ["read:canvas"] };
    assert.ok(!azioneConsentita(p, { tipo: "storage", operazione: "write" }));
    const p2: PermessiPlugin = { scopes: ["read:canvas", "storage:local"] };
    assert.ok(azioneConsentita(p2, { tipo: "storage", operazione: "write" }));
  });
});

describe("401: il manifesto ha i permessi su ogni plugin", () => {
  test("ogni plugin del manifesto dichiara i permessi", () => {
    for (const plugin of EDITOR_PLUGIN_MANIFEST) {
      assert.ok(plugin.permessi, `plugin senza permessi: ${plugin.id}`);
      assert.ok(plugin.permessi.scopes.length > 0, `plugin con scope vuote: ${plugin.id}`);
    }
  });

  test("i plugin con panel dichiarano ui:panel", () => {
    for (const plugin of EDITOR_PLUGIN_MANIFEST) {
      if (plugin.panel) {
        assert.ok(
          plugin.permessi.scopes.includes("ui:panel"),
          `plugin ${plugin.id} ha panel:true ma non dichiara ui:panel`,
        );
      }
    }
  });

  test("i plugin con rail dichiarano ui:rail", () => {
    for (const plugin of EDITOR_PLUGIN_MANIFEST) {
      if ("rail" in plugin && plugin.rail) {
        const scopes = plugin.permessi.scopes as readonly string[];
        assert.ok(
          scopes.includes("ui:rail"),
          `plugin ${plugin.id} ha rail ma non dichiara ui:rail`,
        );
      }
    }
  });

  test("i plugin con lento dichiarano read o write sul canvas", () => {
    for (const plugin of EDITOR_PLUGIN_MANIFEST) {
      if ("lento" in plugin && plugin.lento) {
        const scopes = plugin.permessi.scopes as readonly string[];
        const haCanvas = scopes.includes("read:canvas") || scopes.includes("write:canvas");
        assert.ok(haCanvas, `plugin lento senza accesso al canvas: ${plugin.id}`);
      }
    }
  });
});

describe("401: i permessi validi (scope chiuse)", () => {
  test("una scope inventata è rifiutata", () => {
    assert.ok(!permessiValidi(["read:canvas", "root:system"]));
    assert.ok(!permessiValidi(["execute:arbitrary"]));
  });

  test("le scope valide passano", () => {
    assert.ok(permessiValidi(["read:canvas", "write:canvas", "network", "ui:panel"]));
  });
});

describe("401: il manifesto non ha plugin senza dichiarazione (sorgente)", () => {
  const sorgente = readFileSync(
    path.join(fileURLToPath(new URL(".", import.meta.url)), "..", "src", "features", "editor", "plugins", "editor-plugin-manifest.ts"),
    "utf8",
  );

  test("il cancello del manifesto verifica i permessi", () => {
    assert.ok(sorgente.includes("plugin senza permessi dichiarati"), "il cancello esiste");
  });

  test("ogni plugin nel manifesto ha il campo permessi", () => {
    const blocchi = sorgente.match(/\{[^{}]+\}/g) || [];
    let pluginTrovati = 0;
    for (const b of blocchi) {
      if (b.includes('id: "') && !b.includes("permessi") && !b.includes("labelKey") && !b.includes("icona")) {
        pluginTrovati++;
      }
    }
    assert.equal(pluginTrovati, 0, "ogni plugin dichiara i permessi");
  });
});
