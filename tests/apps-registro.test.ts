import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  EDITOR_PLUGIN_MANIFEST,
  EDITOR_RAIL_PLUGINS,
  getEditorPlugin,
} from "../src/features/editor/plugins/editor-plugin-manifest";
import { REGISTRO_APPS } from "../src/features/editor/utils/apps-registro";

// ─────────────────────────────────────────────────────────────────────────────
// IL REGISTRO DELLE APP (Fase 2). La promessa di Marco era doppia: un punto
// d'ingresso UNICO, e una barra che NON si allarga. La prima si prova qui —
// ogni app elencata porta a qualcosa che ESISTE davvero: uno strumento
// registrato nel manifesto dell'editor o una rotta dell'applicazione. La
// seconda non spetta a questo file: e` il contratto della rail
// (e2e/test-editor-plugin-contract.ts) che conserva i conteggi, e il suo
// numero qui sotto e` la contromisura — le app NON diventano voci di barra.
// ─────────────────────────────────────────────────────────────────────────────

const ID_ATTESI = ["icone", "musica", "video", "upscale", "gif", "analisi"];

describe("apps-registro — il punto d'ingresso unico", () => {
  it("elencate esattamente le funzioni promesse, senza doppioni", () => {
    assert.deepEqual(REGISTRO_APPS.map((v) => v.id), ID_ATTESI);
  });

  it("ogni azione-strumento esiste nel manifesto ed e' un pannello apribile", () => {
    for (const voce of REGISTRO_APPS) {
      if (voce.azione.tipo !== "strumento") continue;
      const plugin = getEditorPlugin(voce.azione.strumento as never);
      assert.ok(plugin, `${voce.id}: lo strumento «${voce.azione.strumento}» non è nel manifesto`);
      assert.equal(plugin.panel, true);
    }
  });

  it("ogni rotta e' interna e ben formata", () => {
    for (const voce of REGISTRO_APPS) {
      if (voce.azione.tipo !== "rotta") continue;
      assert.match(voce.azione.rotta, /^\//, `${voce.id}: rotta ${voce.azione.rotta}`);
    }
  });

  it("le chiavi i18n di ogni card esistono nel dizionario dell'editor", () => {
    const dizionario = readFileSync(
      join(process.cwd(), "src", "lib", "i18n", "en-editor.ts"),
      "utf8",
    );
    for (const voce of REGISTRO_APPS) {
      assert.ok(dizionario.includes(`"${voce.titoloKey}"`), `manca ${voce.titoloKey}`);
      assert.ok(dizionario.includes(`"${voce.descrizioneKey}"`), `manca ${voce.descrizioneKey}`);
    }
  });

  it("le app NON diventano voci della barra (la barra non si allarga)", () => {
    const vociRail = EDITOR_RAIL_PLUGINS.map(({ id }) => id);
    for (const voce of REGISTRO_APPS) {
      assert.ok(!vociRail.includes(voce.id as never), `${voce.id} non dev'essere una voce rail`);
    }
  });
});
