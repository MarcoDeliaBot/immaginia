# LETTERA 254 — ARRESTO: la voce 248 (vista o editabile) è già fusa (514045310 e 11d7bb61d del 3/9) / la colonna nuova non serve

## IN BREVE (per Marco)
- **Il registro dice** `NON INIZIATA` (ROADMAP.md:1136). **I file dicono**: i rami `claude/248-disegno`
  e `claude/248-implementazione` sono antenati di `origin/main`; tre tranche fuse il 3/9.
- **Il permesso sul link esiste già**: è la colonna `project_share_link.role` (`commenter` = vista,
  `editor` = modifica). Nessuna migrazione 0012: il numero resta libero (la 343 ha prenotato 0013).
- **Quel che manca non è codice della 248**: l'interruttore è **spento** per decisione di Marco del 2/9,
  e si accende «quando la voce 293 è verde» (route.ts:144-145).
- **Nessuna lettera di costruzione**: rifarebbe il fatto.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Voce chiesta da Marco
> il 28/8; lettera `docs/PROMPT-CLAUDE-CODE-248-IMPLEMENTAZIONE.md` (363 righe, tranche 0-3).

## 1. La misura che lo dimostra

| cosa | dove | misura |
|---|---|---|
| i rami | `ls-remote` + `merge-base --is-ancestor` | `claude/248-implementazione` `54ddb1747` **FUSO**; `claude/248-disegno` `508b4a088` **FUSO** |
| le fusioni | `git log --merges` | `514045310` 3/9 «Fusa la voce 248 … tre tranche — l'ospite entra nell'editor col sondaggio parlante, la sorveglianza che si vede…»; `11d7bb61d` 3/9 «tranche 0: il link editor nasce dietro un interruttore spento e dietro il piano, e la revoca ha la sua prova» |
| il permesso | `src/db/schema.ts:237-251` | `project_share_link`: `role text default "commenter"` (:242), `expiresAt` :243, `revokedAt` :244, `lastUsedAt` :248 (v68, nel registro delle ricevute `50e8d41b7` 10/9) |
| i ruoli C1 (voce 134) | `src/lib/project-workflow.ts:63-91` | `PROJECT_ROLES = owner, approver, editor, commenter`; `can()` :91: `editor` → edit, `commenter` → view+comment. **Nessuna tabella `project_member`** in schema.ts |
| le rotte | `src/app/api/[[...route]]/collaboration.ts` (1.262 righe) | crea con ruolo `POST /projects/:projectId/links` :346 · revoca `DELETE …/links/:id` :489 · **declassa senza cambiare link** `PATCH …/links/:id` :900 · ospite scrive `POST/GET /review/:token/ops` :972/:1044 · `activeLink` :170-192 (revoca, scadenza, demo) |
| l'interruttore | `src/lib/server/finestra-condivisione.ts` (3/9), `admin-condivisione.ts` (44 righe), `route.ts:144-146` | nasce spento; legge un admin, gira solo un superuser; «lo gira Marco quando la voce 293 è verde» |
| attribuzione | `schema.ts:329` `project_ops`; e2e ospite | autore `ospite:<link>:<sessione>` scritto dal server (tranche 2) |
| le prove | `tests/` | `collaborazione-link-editor-finestra.test.ts` **11** (sessione firmata `@auth/core/jwt`, pg-proxy; ruolo non-editor → 403, interruttore spento → 403, Gratis → 403) · `collaborazione-ospite-rotte.test.ts` **10** · `admin-condivisione-155.test.ts` · e2e `smoke-collab-ospite.mjs`, `smoke-collab-due-sessioni.mjs` (server **finto** con `page.route`, dichiarato in testa) |
| la scelta nell'interfaccia | `src/app/(dashboard)/collaboration/[projectId]/collaboration-client.tsx:283` | `<select value={role}>` sul link; `board-client.tsx:411-413` opzioni `editor`/`commenter` |
| i criteri della riga | ROADMAP.md:1136 | «scelta e revoca del proprietario; l'ospite editabile scrive davvero; revocato → sola lettura a caldo; due sessioni + revoca a caldo» — tutti coperti dalle prove sopra, a interruttore acceso |

Non misurato: se `navbar.tsx` (chiama `/links` dall'editor) offre la scelta del ruolo o crea solo
`commenter`; lo stato reale della 293 (riga 1152 «NON INIZIATA — DOPO le tranche 0-2 della 248»; commit
del 5/9 `f80652323` «159 — rifiuto del server per gli oggetti Pro (128-bis senza migrazione)» e
`e2a33a633` badge Pro: la migrazione dei progetti esistenti non risulta).

## 2. Cosa resterebbe (per GLM cervello, non questa lettera)
1. **La 293**, che tiene spento l'interruttore: misurare i due commit del 5/9 contro la riga 1152 e,
   se manca la migrazione idempotente, scrivere **quella** lettera (Gemello 2). Poi Marco gira
   `POST /api/admin/condivisione` `{ accesa: true }`.
2. **Il collaudo a due sessioni con server vero** (le due e2e impersonano il server): una prova su PGlite
   con `creaApp` di `collaboration.ts` — proposta, non dovuta dalla riga.
3. **La riga 248 del registro**: da «NON INIZIATA» a «fusa il 3/9, spenta fino alla 293».
4. **`navbar.tsx`**: se l'editor crea link senza scelta del ruolo, è una riga per Gemello 1, da misurare.
