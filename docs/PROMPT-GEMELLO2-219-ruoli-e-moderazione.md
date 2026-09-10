# LETTERA D'INCARICO 219 — La scala dei ruoli: il residuo dopo la 319 (voce 163, tranche 1; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la 319 (fusa il 5-6/9) ha creato `moderatore` e `revisore` e la rotta del ricorso, ma
  tre criteri della tua riga 163 restano scoperti: nessuno può NOMINARE i due ruoli dal pannello
  (`set-role` conosce solo user/admin), un moderatore può moderare sé stesso, e il registro non ha
  il campo «chi ha proposto» distinto da «chi ha deciso».
- **Cosa si fa**: i tre residui, misurati e nient'altro. Coda visibile ai moderatori senza email,
  testo del tempo di reazione e protezione del registro nel database restano alla tranche 2.
- **Chi**: Gemello 2, ramo `gemello2/219-ruoli-e-moderazione`, 2 commit.
- **Fatto quando**: il superuser nomina un revisore dalla rotta e dal pannello; un moderatore che si
  modera prende 403; ogni riga nuova del registro porta `propostoDa` e `attoreId`.
- **Non si tocca**: le rotte finanziarie, `ROADMAP.md`, `package.json`, i testi nelle 36 lingue.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. La riga 163
> (ROADMAP.md:1114) porta le parole di Marco del 17/8: «per ora Admin sarò solo io, Gloria ed Eva, poi
> aggiungeremo dei ruoli, come revisore, moderatore». La 319 (`gemello2/319-moderazione-ruoli`,
> 508140933 + 319-BIS e69727ae9) è DENTRO origin/main: questa lettera cura solo ciò che ha lasciato.
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git log origin/main --grep=319`: i due commit sopra devono esserci. `claude/130-appello` (7936147f0,
  l'appello come ticket) è fusa. Nessuna lettera in `docs/` sui residui qui sotto.
- Se `set-role` accetta già `moderatore`/`revisore` o `moderation_action` ha già `propostoDa`:
  fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| I ruoli nuovi | `admin-auth.ts:221-229` | `RUOLI_MODERAZIONE = ["moderatore","revisore"]`, `ruoloModeraContenuti`, `ruoloDecideIRicorsi`; fuori da `ruoloApreIlPannello` (65-66): non entrano nel pannello né nelle rotte dei soldi |
| La rotta del ricorso | `moderazione-ricorso.ts:68-168`, `route.ts:157` | 4 porte: ricorso ≥30, misura con motivo ≥20 (solo moderatore/revisore), esito solo revisore e mai chi ha firmato (139-142: 403), storico |
| Il registro | `admin-migrations.ts:1193-1201` (v35) | colonne `id,userId,azione,motivo,fino,attoreId,createdAt`: **manca `propostoDa`** |
| Chi scrive | `moderazione.ts:153-185` | `applicaModerazione({userId, azione, motivo, giorni, attoreId})`: INSERT con `attoreId` solo; `storicoModerazione` (199-223) legge le stesse 5 colonne |
| Residuo A: nominare | `admin.ts:719-724` e `763` | `role: z.enum(["user","admin"])` in `/set-role` e in `/users`: il superuser **non può** dare `moderatore`/`revisore`; pannello `admin-sections.tsx:53,123-128` e `page.tsx:91,221,575-580` conoscono solo `"user" \| "admin"` |
| Residuo B: sé stessi | `moderazione-ricorso.ts:99-116` | `POST /:userId/moderazione`: controlla ruolo (102) e basta — **nessun** `userId === io.id`; la riga 163 dice «non può moderare un contenuto proprio» |
| Residuo C: due campi | riga 163 | «il registro tiene chi ha proposto e chi ha deciso in due campi distinti fin da subito, anche quando il proponente è una persona» — oggi c'è un campo solo |
| Restano (tranche 2) | `admin.ts:507-510,541`; `it.ts:1208`; `tests/moderazione-ruoli-319.test.ts:154` | coda commenti e ticket dietro `allowAdminRead` (moderatori fuori, e la coda porta l'email: `schema.ts:189`, `abuse-queue.ts:28`); `social.safety.reportDesc` non dice il tempo di reazione (fase 1 di Marco); l'append-only è provato solo sul sorgente, non nel database |
| Prove esistenti | `tests/moderazione-ruoli-319.test.ts:28,48,154` | separazione dai soldi, ciclo completo, niente UPDATE/DELETE nel sorgente |
| Dove nascono le migrazioni | `drizzle/0007_registro_generazioni.sql:1-5`, `drizzle/meta/_journal.json` (idx 7), `docs/SCHEDA-CANTIERE.md:22` | «il bootstrap admin resta congelato»: toccare `admin-migrations.ts` ha fermato il rito il 9/9. DDL in `drizzle/NNNN_*.sql` + journal + snapshot; il primo libero oggi è **0008**, ma lo prendono anche 217, 218 e 227 |

## 2. La cura (in ordine, con i nomi dei file)
1. **Nominare** (residuo A). In `admin-auth.ts` esporta `RUOLI_ASSEGNABILI = ["user","admin",
   ...RUOLI_MODERAZIONE] as const` e il tipo `RuoloAssegnabile` — una fonte sola, come dice il
   commento alle righe 53-56. In `admin.ts:724` e `:763` `z.enum(RUOLI_ASSEGNABILI)`; il commento
   alle righe 6-10 e 525 («user ↔ admin») diventa vero: dice i quattro ruoli, e che il superuser
   resta intoccabile (729-733, non si tocca). Nel pannello: `admin-sections.tsx:53,123-128,647` e
   `page.tsx:91,221,575-580` usano `RuoloAssegnabile` e le due `<option>` in più
   (`moderatore`, `revisore`; etichette in italiano come le due che ci sono: quel select non è i18n).
2. **Sé stessi** (residuo B). In `moderazione-ricorso.ts` dentro `/:userId/moderazione`, subito dopo
   il controllo di ruolo (102-104): `if (userId === io.id) return 403 {error:"non si modera sé stessi"}`.
   Stessa riga in `/:userId/esito` prima del controllo sul firmatario (138): chi è moderato non
   chiude il proprio ricorso nemmeno da revisore. Aggiorna il commento in testa (10-18).
3. **Due campi** (residuo C). `drizzle/000N_moderazione_propostoda.sql` (N = primo libero al
   ribase; intestazione come la 0007): prima il `CREATE TABLE IF NOT EXISTS "moderation_action"`
   verbatim dalla v35 (`admin-migrations.ts:1193-1201`, così sul banco vuoto la colonna nasce —
   lezione della 227), poi `ALTER TABLE IF EXISTS "moderation_action" ADD COLUMN IF NOT EXISTS
   "propostoDa" text`; voce nel `_journal.json`, `meta/000N_snapshot.json`, mappa
   `docs/migratore-194/mappa.json` rigenerata (`scripts/schema-mappa.mjs`). `admin-migrations.ts`
   NON si tocca. In `moderazione.ts`:
   `applicaModerazione` accetta `propostoDa?: string | null` e scrive
   `propostoDa ?? attoreId` (**D1**: quando propone e decide la stessa persona i due campi portano lo
   stesso id — è il caso «anche quando il proponente è una persona» della riga 163; la fase 2
   passerà un id diverso); `RigaAzione`, `VoceStorico`, `statoModerazione` e `storicoModerazione`
   leggono e restituiscono `propostoDa`. In `moderazione-ricorso.ts` il ricorso scrive
   `propostoDa: io.id`; misura ed esito non passano niente (vale il default).
   ⚠️ Il commento in testa a `moderazione.ts` (9-17) dice il patto del registro: aggiungi la riga
   «`propostoDa` e `attoreId` sono due campi anche quando coincidono».

Fuori territorio: la coda per moderatore/revisore senza email né fatturazione (tranche 2: serve un
disegno della vista); il tempo di reazione notturno in `social.safety.reportDesc` e nel modulo di
segnalazione (36 lingue → Gemello 1, stessa voce); un trigger che rifiuti UPDATE/DELETE su
`moderation_action` nel database (tranche 2); `claim-superuser` (già chiuso dalla #157).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/moderazione-ruoli-219.test.ts` col rito della 319 (`chiSono` e registro finti):
   moderatore che si modera → 403 e **zero righe** nel registro finto; revisore che chiude il proprio
   ricorso → 403; moderatore su un altro → 200 e la riga catturata porta `propostoDa === attoreId`;
   ricorso dell'utente → `propostoDa === userId`. **Controllo positivo**: togli l'`if` del punto 2 →
   la prima prova arrossisce.
2. **Rotta `set-role`** con la sessione firmata (`@auth/core/jwt`, idioma
   `tests/admin-limiti-piani-155.test.ts:44-52`): senza sessione 401; corpo `role:"revisore"` con
   sessione ma senza banco → 401 (il ruolo vive nel database: `test.todo` per il caso felice, come
   dichiara la 155 alle righe 8-13); corpo `role:"capo"` → 400 dal validatore. E una prova PURA:
   `RUOLI_ASSEGNABILI` contiene i quattro e non `superuser`.
3. **PGlite**: `new PGlite()`, applica la `000N` spezzata su `--> statement-breakpoint` (idioma
   `scripts/db-locale-finto.mjs:45-52`): la tabella nasce con la colonna; INSERT con `propostoDa` e
   `attoreId` diversi, SELECT li rilegge distinti. La prova strutturale della 319 (riga 154) resta
   verde: la DDL sta in `drizzle/`, non in `moderazione.ts`.
4. **Non regressione**: `tests/moderazione-ruoli-319.test.ts`, `tests/moderazione.test.ts`,
   `tests/admin-superuser.test.ts`, `tests/appello-130.test.ts`, `e2e/test-roles.mjs`
   (mocka `/set-role`: il payload resta `{userId, role}`).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets      # admin.ts è al tetto (assegna-piano.ts:32-34): +2 righe, misurale
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit: (1) residui A e B con le prove; (2) residuo C con migrazione e PGlite. In ogni ricevuta:
le righe cambiate, l'esito delle prove col numero e il controllo positivo, i cancelli con l'uscita.
Scrivi in chiaro che **la `000N` va applicata sul vivo col migratore 194 prima del deploy del
commit 2** (gesto di Marco): la INSERT con `propostoDa` su una tabella senza colonna fa rispondere
503 a ogni moderazione. Se `admin.ts` sfonda il tetto, si paga il posto (le tre rotte dei ruoli in un
modulo `admin-ruoli.ts`), non si alza. Condizioni di arresto: il numero `000N` già preso da
217/218/227 (rinumera al ribase, scrivilo); `set-role` cambiato da altri; un campo «proponente» già
esistente con un altro nome. L'arresto con la misura è una consegna.
