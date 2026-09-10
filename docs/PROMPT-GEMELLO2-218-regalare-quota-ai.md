# LETTERA D'INCARICO 218 — Chi può regalare quota AI, e chi no (voce 161, tranche 1; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: hai deciso il 17/8 che regalare quota è un potere di SPESA (solo superuser) e frenare
  un potere amministrativo (anche admin). Oggi nessuno dei due esiste per la singola persona: si può
  solo alzare il numero di un intero piano o spegnere l'AI a tutti.
- **Cosa si fa**: un registro per persona che si aggiunge e non si riscrive (chi, quanto, a chi,
  quando, perché); il regalo lo scrive solo il superuser, il freno anche l'admin; la rotta rifiuta
  l'admin che regala anche senza pannello; gli 11 punti che leggono il tetto AI leggono anche questo.
- **Chi**: Gemello 2, ramo `gemello2/218-regalare-quota-ai`, 3 commit.
- **Fatto quando**: tre esiti provati sulla rotta senza pannello (admin frena → 200; admin regala →
  rifiuto; superuser regala → il tetto di quella persona cambia) e la tabella provata su PGlite.
- **Non si tocca**: il pannello Admin (tranche 2), `package.json`, i registri, i tetti di budget.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Riga 161 di
> ROADMAP.md (1112): «regalare quota costa soldi veri all'azienda, quindi non è un potere
> amministrativo ma un potere di spesa» (Marco, 17/8). Case vicine: #133 (limiti per piano) e voce
> 66 (`piano_assegnato`). Ricevuta = commit spinto. Mai su main. Registri e `package.json` intatti.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami fusi sulla zona: `claude/119-quota-fal`, `claude/120-tetto-collegato`,
  `claude/166-ai-limiter-tetto`; nessun ramo `*161*`. Nessuna lettera in `docs/` sulla voce 161.
- **La 217 (voce 162, `gemello2/217-numeri-limiti-ai`) tocca `quota.ts`, `ai.ts:94-140`,
  `quota-ai.ts:31`, `limiti-piani.ts` e apre una migrazione**: se il suo ramo è su origin e non
  è fuso, parti dal suo ultimo commit (D5), non da main; le tue sostituzioni restano di una riga.
- Se trovi una tabella o una rotta che regala quota a UNA persona: fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Regalo per persona | ovunque | **non esiste**: `git grep -i "regal\|bonus"` in `src/app/api src/lib/server` trova solo commenti e `canzoniBonus` (per piano) |
| Freno per persona sull'AI | ovunque | **non esiste**: `moderazione.ts:38-46` (`limita`/`sospendi`) blocca pubblicare e commentare, non l'AI; l'interruttore `admin-consumi.ts:12-14,58` è globale e solo superuser |
| Limiti per piano (#133) | `admin-limiti-piani.ts:37,41,52` | GET/PUT/DELETE tutti dietro `allowAdminSuper`: la frase della riga 161 «chi apre la pagina può alzare un numero» è **superata** — è già solo superuser |
| Il registro della #133 | `limiti-piani.ts:23,35-40` | chiave `limiti.piani.v1` in `app-settings`: `{versione, aggiornatoIl, aggiornatoDa, sovrascritture}` — per piano, un blob: non è un registro per persona |
| Il registro più vicino | `schema.ts:1184-1196`, `assegna-piano.ts:17-30,56-72` | `piano_assegnato`: append-only, `motivo` obbligatorio (≥3), `assegnatoDa`, `scadeIl`; rotta `admin-piani.ts:36,41,60` dietro `allowAdminSuper` |
| Le guardie e il rifiuto | `admin-auth.ts:65-66,76-77,195-209`; `admin.ts:768-775` | `ruoloApreIlPannello` (admin+superuser) → `allowAdminRead`; `ruoloCambiaIRuoli` (superuser) → `allowAdminSuper`; rifiuto con motivo: `{error:"Unauthorized", reason: id ? "not-superuser" : "no-session"}` 401 |
| Chi legge il tetto AI | 9 rotte | `ai.ts:126`, `genera-da-schizzo.ts:88`, `ingrandisci.ts:76`, `livelli.ts:121`, `outpaint.ts:92`, `ricostruisci.ts:87`, `segmenta.ts:80`, `vettoriale.ts:78`, `voce.ts:101`: tutte `conto(usate, piano, limiti?.effettivi[piano]?.aiMese)` |
| … e altri due | `tetto-ai.ts:50`, `quota-ai.ts:31` | `tettoDi(piano)` legge solo il piano; la barra dell'utente (`quota-ai.ts:31`) non passa **nessun** override: ignora già la #133 |
| La regola pura | `features/ai/quota.ts:85-106` | `statoQuota(usate, piano, quotaOverride?)`: l'override vale solo se intero **> 0** (riga 93): uno 0 oggi ricade sul listino — un freno a 0 sarebbe ignorato |
| Dove nascono le migrazioni | `drizzle/0007_registro_generazioni.sql:1-5`, `drizzle/meta/_journal.json` (idx 7), `docs/SCHEDA-CANTIERE.md:22` | «il bootstrap admin resta congelato»: toccare `admin-migrations.ts` ha fermato il rito il 9/9. DDL in `drizzle/NNNN_*.sql` + journal + snapshot; oggi il primo libero è **0008**, ma lo prendono anche 217, 219 e 227. PGlite: `package.json:531`, idioma `scripts/db-locale-finto.mjs:45-52` |
| Rotte con dipendenze iniettate | `moderazione-ricorso.ts:57-65,171-181` | il rito della 125: `chiSono`, registro finto nelle prove, montaggio vero in coda |

## 2. La cura (in ordine, con i nomi dei file)
1. **Tabella** `quota_persona` — `drizzle/000N_quota_persona.sql` (N = primo libero al ribase;
   intestazione come la 0007, istruzioni separate da `--> statement-breakpoint`), voce nel
   `_journal.json`, `meta/000N_snapshot.json` (copia della precedente con `id` nuovo e `prevId`),
   mappa `docs/migratore-194/mappa.json` rigenerata con `scripts/schema-mappa.mjs` (la 331 l'ha
   fatto in 80a64d1f9). `admin-migrations.ts` NON si tocca. E `quotePersona` in `schema.ts` (dopo
   `pianiAssegnati`, riga 1196):
   `id text PK, userId text NOT NULL, tipo text NOT NULL, unita integer, motivo text NOT NULL,
   attoreId text, scadeIl timestamp, createdAt timestamp NOT NULL DEFAULT now()`, indice
   `("userId","createdAt" DESC)`. `tipo` ∈ `regalo | freno | sospendi | riabilita`. Solo INSERT: mai
   UPDATE né DELETE (stesso patto di `moderation_action`, provato dal sorgente).
   **D1 (da confermare da ZCode)**: tabella propria e non `piano_assegnato`, perché lì `piano` è la
   colonna che comanda e un regalo di unità non è un piano; l'aggancio alla #133 è nel LETTORE (punto 3).
2. **Regola pura** `src/lib/server/quota-persona.ts`: `tettoPersona(base, righe, adesso)` →
   stato freno = ultima riga fra `freno|sospendi|riabilita` (idioma `interpretaAzione`,
   `moderazione.ts:95-112`: `sospendi` scaduta = libero); regali = Σ `unita` delle righe `regalo` con
   `meseDi(createdAt) === meseDi(adesso)` (`quota.ts:119`) e `scadeIl` nulla o futura;
   `tetto = frenato ? 0 : base + regali`. **D2**: un regalo vale per il mese UTC in cui è scritto —
   una riga = una spesa datata; per il mese dopo se ne scrive un'altra.
   Le letture/scritture SQL passano da una dipendenza `query(sql, params)` iniettata (le reali:
   `db.execute`), così la stessa SQL gira su PGlite nella prova.
3. **Il lettore unico** `tettoAiDi(userId, piano)` nello stesso file: `base` =
   `(await leggiLimiti()).effettivi[piano].aiMese` (la #133 resta la base: l'aggancio è qui), poi
   `tettoPersona`; registro muto → `base` (`limiti-piani.ts:16-17`: mai un tetto inventato). Gli
   **11 lettori** leggono da qui: le 9 rotte sostituiscono `limiti?.effettivi[piano]?.aiMese` con
   `await tettoAiDi(userId, piano)` (la firma di `conto` resta: è iniettata); `tetto-ai.ts:50` →
   `tettoDi(piano, userId)` (`DipendenzeTetto`, `tests/tetto-ai.test.ts:70-72,154`); `quota-ai.ts:31`
   passa il tetto vero. In `quota.ts:93` `> 0` diventa `>= 0`: **0 è un tetto** (frenato).
4. **La rotta** `src/app/api/[[...route]]/admin-quota-persona.ts`, montata in `route.ts` accanto alla
   188 (`.route("/admin/quota-persona", …)`), col rito della 125 (`creaRottaQuotaPersona(dip)`):
   - `POST /:userId/regalo` `{unita: int 1..10000, motivo ≥3 ≤500}` → passa solo
     `ruoloCambiaIRuoli(ruolo)`; admin → **401 `{error:"Unauthorized", reason:"not-superuser"}`**
     (idioma `admin.ts:768-775`); anonimo → 401 `no-session`.
   - `POST /:userId/freno` `{motivo}`, `POST /:userId/sospendi` `{motivo, giorni 1..365}`,
     `POST /:userId/riabilita` `{motivo}` → passa `ruoloApreIlPannello(ruolo)`.
   - `GET /:userId` → stato + storico (chi, quanto, quando, perché), `ruoloApreIlPannello`.
   Ogni scrittura risponde `{ok:true, tetto}` col tetto del mese DOPO la riga. `motivo` obbligatorio
   sempre: «un regalo senza motivo scritto è denaro che esce senza nome» (Marco, 17/8).

Fuori territorio: il pulsante disabilitato con la spiegazione in `admin-limiti-section.tsx` (211
righe) — tranche 2; il toast «AI frenata» e ogni chiave i18n; i numeri (#162 → 217); i ruoli (#163 → 219).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/quota-persona-218.test.ts`: `tettoPersona` sui casi — nessuna riga = base;
   due regali del mese = base+somma; regalo del mese scorso non conta; `freno` = 0; `sospendi` 3 giorni
   = 0 oggi e base fra 4 giorni; `riabilita` dopo freno = base; e `statoQuota(5,"gratis",0)` →
   `esaurita:true, quota:0`, `statoQuota(5,"gratis",undefined)` identico a oggi.
   **Controllo positivo**: togli il filtro sul mese → la prova «mese scorso» arrossisce.
2. **PGlite** nello stesso file: `new PGlite()`, applica la `000N` spezzata su
   `--> statement-breakpoint` (idioma `scripts/db-locale-finto.mjs:45-52`), inserisci due regali e
   un freno con la SQL vera della lib via `query` iniettata, rileggi: tetto 0; poi `riabilita` →
   base+regali. Prova strutturale: nessun UPDATE/DELETE su `quota_persona` nel sorgente (319:154).
3. **Rotta, tre esiti** `tests/admin-quota-persona-218.test.ts` con `chiSono` finto e registro finto
   (idioma 319): admin frena → 200 e riga catturata con `attoreId`=admin; admin regala → 401
   `not-superuser` e **zero righe**; superuser regala 50 → 200 e `tetto` = base+50; anonimo → 401
   `no-session`; `motivo` di 2 caratteri → 400. Poi il montaggio vero con la sessione firmata
   (`@auth/core/jwt`, idioma `tests/admin-limiti-piani-155.test.ts:44-52`): senza sessione 401 su
   tutte e cinque le rotte.
4. **Strutturale**: in `src/app/api` nessun `effettivi[piano]?.aiMese` (grep `-F`, un termine per
   volta) e `tettoAiDi` in 11 file. Controllo positivo: rimetti la riga vecchia in `segmenta.ts` → rossa.
5. **Non regressione**: `tests/tetto-ai.test.ts`, `tests/quota-ai.test.ts`, `tests/limiti-*.test.ts`, `tests/admin-limiti-piani-155.test.ts`, `e2e/smoke-quota-ai.mjs`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets      # projects/ai.ts non crescono: la logica sta nella lib
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit: (1) tabella + migrazione + regola pura + PGlite; (2) rotta + prove dei tre esiti;
(3) gli 11 lettori + `statoQuota` a 0 + prova strutturale. In ogni ricevuta: righe cambiate, esito
delle prove col numero e controllo positivo, cancelli con l'uscita, ciò che non hai fatto. Scrivi in
chiaro: **la `000N` va applicata sul vivo col migratore 194 prima del deploy del commit 3** (gesto di
Marco), altrimenti `tettoAiDi` ricade sulla base. Condizioni di arresto: un registro per persona già
esistente; una delle 9 rotte che conta in modo diverso da `conto(usate, piano, override)`; il numero
`000N` già preso da 217/219/227 (rinumera al ribase e scrivilo). L'arresto con la misura è una consegna.
