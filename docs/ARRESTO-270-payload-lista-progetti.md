# LETTERA 270 — ARRESTO: il «quarto cancello» della voce 300 non è il payload della lista progetti — quel cancello è pagato e VERDE dal 7/9; il quarto è il peso dell'editor, già in coda (357 e 364)

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. La premessa
> della lettera («il quarto cancello: il payload della lista progetti, select esplicita senza i
> campi pesanti, tetto che scende con la riga `tetto:`») è falsa sui file. Non si spedisce.

## La misura che lo dimostra

| cosa | dove | misura |
|---|---|---|
| I quattro cancelli della voce 300 | `ROADMAP.md:1159` | «(1) `use-editor.ts` undicesimo split … (2) **Lista dei progetti**: la lettura della versione torna a selezione esplicita colonna per colonna … (3) chiavi navbar/planner … (4) **il peso dell'editor**: l'alzata documentata del tetto a 1.720.000/527.500 … Resta promesso: la dieta del pacchetto» |
| Qual è il quarto | stessa riga | «tre cancelli su quattro pagati e VERDI la stessa sera (7/9), il quarto segue la pratica di casa» = il (4), il peso dell'editor. La lista progetti è il (2), pagato |
| Il commit che ha pagato il (2) | `b3931f5ef` (7/9) | «select esplicita per la lettura versione»: `projects.ts` 14 righe, `check-quality-budgets.mjs` 16, `tests/versioni-rotte-148.test.ts` 13 |
| La rotta della lista | `src/app/api/[[...route]]/projects.ts:637-728` | `GET /` con `.select({...})` **esplicita di 12 colonne** (674-686: id, name, width, height, isTemplate, isPro, archived, folderId, starred, deletedAt, createdAt, updatedAt) + il conteggio pagine in SQL (694-701, `pg_input_is_valid`); **nessun** `json` né `thumbnailUrl` nel payload: la miniatura è un URL (726) |
| Il cancello che lo misura | `scripts/check-quality-budgets.mjs:1021-1057` | ritaglia il blocco `.get("/", verifyAuth()` → `.patch("/:id"` e arrossisce solo su `.select()` vuota (1039-1041) o senza `pg_input_is_valid`/`ELSE 1` (1045-1056). Oggi: `PASS · payload lista progetti: selezione esplicita e leggera` |
| Non c'è un numero da abbassare | stesso script | il cancello è **strutturale**, non ha una riga `tetto:` (le righe `tetto:` sono 476-488, 579-585, 1127-1180: `use-editor`, il pacchetto dell'editor); nessuna prova in `tests/` misura il payload (`git grep "lista progetti" -- tests` = 0) |
| I registri lo dicono già | `ROADMAP.md:13357` | «Payload lista Dashboard \| ✅ Non legge più JSON/miniature base64» |
| Il quarto è già assegnato | `docs/CODA-344-371.md:26,38` | 357 (Gemello 1, voce 292: «react-color e jspdf pigri, i tetti tornano») e 364 (Gemello 2, voce 292: «le eccezioni scritte nel formato `tetto:` e la dieta») |

## Cosa resterebbe, se qualcosa

- Per la lista progetti: **niente**. La select è esplicita, il payload non porta `json` né
  miniature, il cancello è verde.
- Facoltativo, e non chiesto da nessuna riga: un tetto **numerico** sul payload della lista
  (byte per riga, misurato su PGlite con 20 progetti finti) accanto al cancello strutturale.
  Vale una riga di roadmap se Marco lo vuole, non una lettera oggi.
- Il vero quarto cancello (la dieta del pacchetto editor) è la 357 + 364 della CODA: non si
  apre una terza lettera sullo stesso lavoro.

Il cervello decide se sostituire la voce. Nessun ramo, nessun commit.
