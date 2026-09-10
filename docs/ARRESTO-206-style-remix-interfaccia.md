# LETTERA 206 — ARRESTO: la voce 149 «interfaccia» è già coperta dalla lettera 315 (`gemello2/315-style-remix`, fusa in main il 5/9)

## IN BREVE (per Marco)
- **Problema**: la riga 149 di ROADMAP dice «restano l'interfaccia, le famiglie e la prova in
  browser». L'interfaccia è in main da cinque giorni: il registro è rimasto indietro.
- **Cosa si fa**: niente codice. Il cervello aggiorna ROADMAP:1109 e DOVE-SIAMO §68·149.
  Se vuole, una lettera nuova per la sola prova in browser (20 righe di e2e).
- **Chi**: nessuno. Lettera di arresto con la misura.
- **Fatto quando**: i due registri dicono quello che c'è in main.
- **Non si tocca**: niente.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`.
> La premessa del mandato («tranche 2: l'interfaccia minima») è falsa per la misura qui sotto.

## La misura (tutta su `origin/main` a `05fcc4ce3`)

| cosa | dove | misura |
|---|---|---|
| la riga della voce | `ROADMAP.md:1109` | «restano l'interfaccia, le famiglie e la prova in browser» |
| il nucleo | `src/features/editor/utils/stile-remix.ts` | 305 righe; `estraStile` :177, `autorizza` :198, `applicaStile` :221, `remixa` :261, `descriviLicenza` :296 |
| **l'interfaccia** | `src/features/editor/components/dialogo-stile-pubblico.tsx` | 368 righe, `DialogoStileRemix` :92; estrai :230, carica file :241, due permessi separati :292/:301, crea remix :336, scarica :351, messaggio :360 |
| il montaggio | `src/features/editor/components/navbar.tsx` | dialogo montato :1116-1120; voce del menu File `navbar-menu-stile-remix` :1185 («remix.menu») |
| i testi | `src/lib/i18n/*.ts` | 20 chiavi `remix.*` in `it.ts` e `de.ts`; `remix.menu` presente in **36** dizionari |
| le prove | `tests/stile-remix.test.ts`, `tests/stile-remix-superficie-315.test.ts` | 7 prove sul nucleo + 3 sulla superficie (importa il nucleo per percorso reale; permessi spenti; catena che cresce) |
| chi l'ha fatta | `git log` | `9d064ddfa` 5/9 «315 — voce 149: il ponte di Style/Remix» (ramo `gemello2/315-style-remix`, in `ls-remote`) |
| tracce nei registri | `ROADMAP.md`, `docs/DOVE-SIAMO.md` | grep «315 —», «lettera 315»: **0** righe; DOVE-SIAMO:103 e :843 ripetono «cosa manca: estrarre… e applicarla» |

## Cosa resterebbe (per il cervello, non per un esecutore oggi)

1. **La prova in browser**: nessuna e2e apre il dialogo (grep in `e2e/` per «remix» e
   «stile-pubblico»: solo la stringa di licenza `remix-attribuzione` della Community, :70 di
   `test-community-125.mjs`). Una lettera corta: `/demo` → menu File → `navbar-menu-stile-remix`
   → `remix-estrai` → i due permessi → `remix-crea` → `remix-scarica`, a 1440/390 nei due temi.
2. **Le famiglie**: nel nucleo `famiglia` è solo la famiglia del font (`stile-remix.ts:39`,
   :118-138). Le «famiglie di stile» sono il collegamento a #142 (template) e non hanno un
   disegno: decisione di Marco/cervello prima di qualunque lettera.
3. **I registri**: ROADMAP:1109 (stato 🟡 con «restano l'interfaccia») e DOVE-SIAMO:103/843 vanno
   riscritti sul fatto: interfaccia consegnata il 5/9 (`9d064ddfa`); restano 1 e 2.

Nessun ramo `*206*` o `*remix*` oltre `gemello2/315-style-remix` in `ls-remote --heads origin`.
