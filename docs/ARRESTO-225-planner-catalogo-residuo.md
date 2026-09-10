# LETTERA 225 — ARRESTO: la premessa è falsa (la 190 NON è fusa) e il residuo della voce 127 aspetta una decisione di Marco

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Voce 127,
> «Far crescere il catalogo Planner senza perdere provenienza», chiesta da Marco il 12/8.

## IN BREVE (per Marco)
- La lettera 190 ha prodotto SOLO una misura (`docs/MISURA-190-planner-provenienza.md`, 108 righe,
  «Zero file toccati») sul ramo `claude/190-planner-provenienza` a `6d6003202` del 5/9. Quel commit
  **non è in main** (`merge-base --is-ancestor` → no; nessun commit di main nomina
  `planner-provenienza`; i commit con «190» in main sono un'altra numerazione, es. `3ef723abc` 24/8).
- Il verdetto della 190 vale ancora su main: la provenienza c'è (23 voci con licenza nel tipo +
  cancello di prova), la CRESCITA no: il catalogo cresce a commit, nessun catalogo admin, revisioni
  ferme a 1, licenze verificate mai.
- Nessuna tranche da 1-3 commit senza una scelta di Marco. Prima si fonde la misura (solo `docs/`).

## La misura che lo dimostra
| cosa | dove | misura |
|---|---|---|
| La voce | ROADMAP:1099 | «Catalogo built-in consegnato: 4 planner, 4 tracker, 5 carte, 3 pattern e 4 temi premium… Restano catalogo dinamico/Admin, revisioni pubblicate, ricerca più ricca, traduzioni editoriali e nuove collezioni con licenza verificata» |
| Il lavoro vero in main | `08b574b22` 17/8 | «feat(127): il catalogo cresce - tre planner nuovi…, ricerca col tipo, cancello provenienza permanente» |
| Il catalogo | `src/features/planner/planner-catalog.ts` (440 righe) | `PLANNER_CATALOG` 23 voci (7 planner, 4 tracker, 5 carte, 3 pattern, 4 temi — ROADMAP dice «4 planner»: sono 7 dal 17/8); `license: { code: Immaginia-*, sourceName: "Immaginia", original: true }` nel TIPO (:31-35) |
| Il cancello | `tests/planner-catalogo-cresce.test.ts` (44 righe) | 3 prove: provenienza permanente (:11), crescita (:22), ricerca per tipo (:40) |
| Revisioni | `planner-catalog.ts:22,99,263,433` | `version` per voce, `revision: 1` scritto a mano in tre punti; `plannerCatalogSnapshot` (:315-321) porta `id, version, kind, licenseCode, sourceName` nel documento |
| Admin | `src/app/api/[[...route]]` | rotte planner: `planner-ai, -calendar, -calendar-sources, -community, -export, -live, -styles, planners`. **Nessuna** rotta di catalogo |
| Community | `planner-community-terms.ts:33-45` | licenze `non-dichiarata \| uso-personale \| remix-attribuzione`, default `non-dichiarata`; lo schema rimanda alle voci 129/130 per il patto legale |
| Il ramo 190 | `origin/claude/190-planner-provenienza` | tip `6d6003202` 5/9, 1 file (`docs/MISURA-190-planner-provenienza.md` +108), `rc=1` a `merge-base --is-ancestor … origin/main` |

## Cosa resterebbe, e a chi
1. **Cervello**: fondere `6d6003202` (solo `docs/`) o copiarne la misura in main, e correggere la
   riga 1099 («4 planner» → 7; la 190 non ha toccato codice). Da Marco: quale delle tre code apre.
2. **Se Marco sceglie «catalogo dinamico/Admin»** (Gemello 2, grande): tabella `planner_catalog_item`
   con provenienza obbligatoria (codice licenza, fonte, URL, verificata da chi e quando), rotta admin,
   anteprime PDF: prima un disegno, poi lettere a tranche. Non parte da sola.
3. **Se sceglie «revisioni pubblicate»** (la più piccola, pura): `catalogoAggiornato(snapshot,
   catalogo)` che confronta `version` dello snapshot con quella del catalogo e dice al documento
   «la voce che hai usato ha una revisione nuova»; senza database, con prove. **D1**: proposta del
   cervello, da confermare da ZCode.
4. **Licenze verificate**: dipende dalle voci 129/130 (legale). Non è codice.
5. «Ricerca più ricca» e «traduzioni editoriali» (titoli e descrizioni del catalogo sono stringhe
   italiane in codice, es. `planner-catalog.ts:126`): interfaccia e i18n → Gemello 1, lettera a parte.

L'arresto con la misura è una consegna. Sul box git si lancia come utente immaginia —
`sudo -n -u immaginia git …`.
