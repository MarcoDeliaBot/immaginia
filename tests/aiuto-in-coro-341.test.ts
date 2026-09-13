// ─────────────────────────────────────────────────────────────────────────────
// IL «?» IN CORO (voce 307 — incarico 341). Cancello di cablaggio: il bottone
// dell'aiuto deve essere UN SidebarItem, come le icone sorelle della colonna.
// La parte visiva è nelle schermate della ricevuta; qui si difende il guscio.
// ─────────────────────────────────────────────────────────────────────────────
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const leggi = (percorso: string) =>
  readFileSync(new URL(`../${percorso}`, import.meta.url), "utf8");
const senzaCommenti = (sorgente: string) =>
  sorgente
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((riga) => !/^\s*(\/\/|\*)/.test(riga))
    .join("\n");

describe("l'aiuto in coro con la colonna (voce 307 — 341)", () => {
  const s = senzaCommenti(leggi("src/features/editor/components/sidebar.tsx"));

  it("il «?» è un SidebarItem con l'icona lucide e il testid di casa", () => {
    assert.match(s, /<SidebarItem\s*\n\s*testId="sidebar-aiuto"/);
    assert.match(s, /icon=\{CircleHelp\}/);
    assert.match(s, /label=\{t\("help\.title"\)\}/);
  });

  it("il bottone fuori coro non esiste più (bordo e rounded-xl)", () => {
    assert.ok(!/rounded-xl border bg-card/.test(s), "il vecchio bottone è ancora lì");
  });

  it("il comportamento resta: il clic apre e chiude il menu Aiuto", () => {
    assert.match(s, /menuAiutoAperto/);
    assert.match(s, /setMenuAiutoAperto\(\(v\) => !v\)/);
    assert.match(s, /data-testid="menu-aiuto"/);
  });
});
