import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { describe, it } from "node:test";

// ---------------------------------------------------------------------------
// IL PANNELLO "?" DELLE SCORCIATOIE E' DIFFERITO (voce 95, residuo apertura).
//
// Il pannello serve solo premendo "?": il suo corpo pesante (isMac/MOD/ALT, le
// righe con tutte le `sc.*`, `createPortal`, il dialogo) non deve scendere
// all'apertura dell'editor. Resta EAGER solo l'host leggero: il bottone "?", lo
// stato e il listener del tasto. Il resto vive in un SHELL differito via
// next/dynamic, montato solo quando il pannello e' aperto.
// ---------------------------------------------------------------------------

const QUI = path.dirname(fileURLToPath(import.meta.url));
const HELP = path.join(QUI, "..", "src", "features", "editor", "help");
const leggi = (rel: string): string =>
  readFileSync(path.join(HELP, rel), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/([^:])\/\/.*$/gm, "$1");

// Le parti PESANTI che devono vivere solo nel shell differito, non nell'host.
const partiPesantiNellHost = (src: string): string[] =>
  (
    [
      ["createPortal", /createPortal/],
      ["shortcuts-panel", /shortcuts-panel/],
      ['role="dialog"', /role="dialog"/],
      ["aria-modal", /aria-modal/],
      ["righe (sc.undo)", /sc\.undo/],
      ["chiusura X (shortcuts-close)", /shortcuts-close/],
    ] as [string, RegExp][]
  )
    .filter(([, re]) => re.test(src))
    .map(([n]) => n);

describe("shortcuts-help: pannello ? differito (voce 95, residuo apertura editor)", () => {
  it("1. l'HOST e' leggero: nessuna parte pesante del pannello resta nell'host", () => {
    const host = leggi("shortcuts-help.tsx");
    assert.deepEqual(
      partiPesantiNellHost(host),
      [],
      "Queste parti pesanti devono stare nel shell differito, non nell'host:\n  " +
        partiPesantiNellHost(host).join("\n  "),
    );
  });

  it("2. l'HOST conserva bottone e listener ?, e carica il shell con import() dinamico", () => {
    const host = leggi("shortcuts-help.tsx");
    assert.ok(!/data-testid="shortcuts-open"/.test(host), "VOCE 274: il bottone fluttuante e' stato tolto dalla barra");
    assert.ok(/immaginia.sc-apri/.test(host), "l'host ascolta l'evento del menu ? (voce 274)");
    assert.ok(/e\.key === "\?"/.test(host), "l'host conserva il listener del tasto ?");
    assert.ok(/Escape/.test(host), "l'host conserva la chiusura con Escape");
    assert.ok(
      /import\(\s*["'][^"']*shortcuts-help-shell["']\s*\)/.test(host),
      "l'host carica il shell con import() dinamico",
    );
    assert.ok(/export const ShortcutsHelp\b/.test(host), "l'export ShortcutsHelp resta (editor.tsx invariato)");
  });

  it("3. il SHELL differito porta il pannello pesante e le sue garanzie a11y", () => {
    const shellPath = path.join(HELP, "shortcuts-help-shell.tsx");
    assert.ok(existsSync(shellPath), "manca src/features/editor/help/shortcuts-help-shell.tsx");
    const shell = leggi("shortcuts-help-shell.tsx");
    for (const parte of ["createPortal", "shortcuts-panel", 'role="dialog"', "aria-modal", "shortcuts-close"]) {
      assert.ok(shell.includes(parte), "il shell deve contenere " + parte);
    }
    assert.ok(/sc\.undo/.test(shell), "le righe delle scorciatoie vivono nel shell");
    assert.ok(/onClose/.test(shell), "il shell riceve onClose (clic sullo sfondo e X chiudono)");
  });

  it("MUTAZIONE: un host che si riprende pannello/portal viene rilevato", () => {
    const hostRegredito =
      'export const ShortcutsHelp = () => createPortal(<div data-testid="shortcuts-panel" role="dialog">{t("sc.undo")}</div>, document.body);';
    assert.notDeepEqual(
      partiPesantiNellHost(hostRegredito),
      [],
      "la sonda DEVE accorgersi di un host che riporta il pannello pesante",
    );
  });
});
