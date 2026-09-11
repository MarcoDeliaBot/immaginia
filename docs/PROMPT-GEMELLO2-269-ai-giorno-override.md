# LETTERA D'INCARICO 269 — `aiGiorno` entra nel pannello dei limiti come override (voce 161, tranche 2; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il tetto giornaliero (5 gratis, 25 pro, Ultra senza) è scolpito nel codice
  (`QUOTA_GIORNALIERA`): l'admin non può frenarlo dal pannello, dove invece governa il mensile.
- **Cosa si fa**: `aiGiorno` entra in `QuotePiano` con base = i numeri di oggi, il pannello lo
  mostra come sesto campo, il blocco del giorno e la barra lo leggono dal lettore unico.
- **Chi**: Gemello 2, ramo `gemello2/269-ai-giorno-override`, 2 commit.
- **Fatto quando**: `PUT /api/admin/limiti-piani {ultra:{aiGiorno:100}}` fa scattare il 429
  `quota-ai-giorno` alla 101ª operazione di un Ultra; senza override nulla cambia (5/25/∞).
- **Non si tocca**: `QUOTE` del listino (le prove `listino.test.ts:91-110` restano com'erano),
  `quota_persona`, i registri, `package.json`.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. La 217
> (fusa il 11/9, `26502bf18`) ha portato il tetto giornaliero e la 0008; la sua ricevuta ha
> lasciato fuori `aiGiorno` dal pannello («rompe `limiteDi()`»: la frase non è in main, la
> riporta il cervello). La 218 (fusa, changelog `ed842de99`) ha portato il lettore unico
> `tettoAiDi`. Marco 17/8: frenare lo fa l'admin, regalare solo il superuser. Ricevuta =
> commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git grep -n aiGiorno origin/main -- src tests`: oggi **0 righe**. Se ne trovi, qualcuno è
  passato prima: fermati e scrivilo.
- `git log origin/main --since="2026-09-11" --grep="161"` e `--grep="limiti"`: niente di nuovo
  su `limiti-piani.ts` dopo `ed842de99`. Rami su origin che toccano la zona: `gemello2/217-*`
  e `gemello2/218-*` (0 commit non fusi ciascuno). Nessuna lettera 2xx aperta sulla voce 161.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Il tetto del giorno oggi | `src/features/ai/quota.ts:131-135` | `QUOTA_GIORNALIERA = {gratis: 5, pro: 25, ultra: null}`; `null` = nessun tetto |
| Chi lo applica | `quota.ts:146-154` | `statoQuotaGiorno(usateOggi, piano)`: legge la costante, **nessun override** |
| Il blocco | `ai.ts:133-150` | `consumoDelGiorno` → `statoQuotaGiorno(usateOggi, piano)` → 429 `quota-ai-giorno` con `sbloccaAlle` |
| La barra | `quota-ai.ts:35-44` | `giorno: statoQuotaGiorno(giorno, piano)` accanto a `statoQuota(mese, piano, tetto)` |
| Il contratto del pannello | `src/lib/server/limiti-piani.ts:25-31` | `QuotePiano` = spazioMB, brandKit, canzoniMese, canzoniBonus, aiMese — tutti `number` |
| I campi ammessi | `limiti-piani.ts:51-57`, `60-61`, `69-88` | `CAMPI` (5), `interoPositivo`, `validaSovrascrittura`: `null` = «campo tolto» (riga 81) |
| La base | `limiti-piani.ts:113-117` | `baseDelListino()` = copia di `QUOTE` (`listino.ts:110-118`, che **non ha** `aiGiorno`) |
| Il lettore di un campo | `limiti-piani.ts:190-201` | `limiteDi(piano, campo): Promise<number>`, ripiego `QUOTE[piano][campo]` (199) |
| La rotta | `admin-limiti-piani.ts:18-29` | zod con i 5 campi `int().positive().optional()`; GET/PUT/DELETE dietro `allowAdminSuper` (37, 41, 52) |
| Il pannello | `src/app/admin/admin-limiti-section.tsx:19,22-28,30` | `type Campo` (5), `CAMPI` con etichetta/aiuto, `Righe = Record<Piano, Record<Campo, number>>`; input 159-177 |
| Il lettore unico | `src/lib/server/quota-persona.ts:115-130` | `tettoAiDi(userId, piano, dip)` legge `effettivi[piano].aiMese` (122); 11 punti (`quota-persona-218.test.ts:169`) |
| Il mensile con override | `quota.ts:85-91` | `statoQuota(usate, piano, quotaOverride?)`: l'idioma da specchiare |
| Le prove che guardano qui | `tests/limiti-piani.test.ts` (4 test, 22-60), `listino.test.ts:91,99,105` (deepEqual su `QUOTE`), `quota-ai.test.ts` (11 test; 114-131 sul giorno), `limiti-effettivi.test.ts` (4), `quota-persona-218.test.ts` | nessuna fa `deepEqual` su una riga intera di `QuotePiano`: un campo in più non le rompe se `QUOTE` non cambia |
| Il listino pubblico | `tests/prezzi-verita.test.ts` | resta verde da solo (i numeri del giorno non sono sulla pagina prezzi) |

## 2. La cura (in ordine, con i nomi dei file)
1. **Commit 1 — il contratto e i lettori.** `limiti-piani.ts`: `aiGiorno: number | null` in
   `QuotePiano` (D1: `null` = nessun tetto, come Ultra); `CAMPI` lo include;
   `baseDelListino()` = `{ ...QUOTE[p], aiGiorno: QUOTA_GIORNALIERA[p] ?? null }` (import da
   `@/features/ai/quota`, che importa solo `listino` (righe 28-29): nessun ciclo) — `QUOTE` non si tocca;
   `validaSovrascrittura` resta com'è (`aiGiorno` accetta solo un intero positivo; «nessun
   tetto» si ottiene togliendo l'override, riga 81: D2, stessa scelta della 217); `limiteDi`
   diventa generico `<K extends keyof QuotePiano>(piano, campo: K): Promise<QuotePiano[K]>` col
   ripiego `baseDelListino()[piano][campo]` (`QUOTE` non ha il campo; `limiteDi(` ha **0**
   chiamanti fuori da `limiti-piani.ts`, quindi il generico non tocca nessuno). `quota.ts:146`:
   `statoQuotaGiorno(usateOggi, piano, quotaOverride?: number | null)` — `undefined` = la
   costante (oggi), `null` = nessun tetto, numero = quello. `quota-persona.ts`: accanto a
   `tettoAiDi` nasce `tettoAiGiornoDi(userId, piano): Promise<number | null>` =
   `(await leggiLimiti()).effettivi[piano].aiGiorno`, `catch` → `QUOTA_GIORNALIERA[piano] ?? null`
   (mai un tetto inventato; `userId` c'è per la firma, il freno per persona è fuori).
   `ai.ts:136` e `quota-ai.ts:43` passano il terzo argomento `await tettoAiGiornoDi(...)`.
   Nessun altro chiamante (`git grep statoQuotaGiorno -- src`: 3 file).
2. **Commit 2 — la rotta e il pannello.** `admin-limiti-piani.ts:26` dopo `aiMese`:
   `aiGiorno: z.number().int().positive().optional()`. `admin-limiti-section.tsx`: `Campo`
   e `CAMPI` prendono `{ id: "aiGiorno", etichetta: "Immagini AI al giorno", aiuto: "5 gratis,
   25 pro; Ultra vuoto = nessun tetto" }`; `Righe` diventa `Record<Campo, number | null>`;
   l'input mostra `""` per `null` e il delta (72-78) salta i campi vuoti. Etichette in italiano
   fisso come le cinque di oggi: nessuna chiave i18n.

Fuori territorio: il freno/regalo giornaliero per persona (`quota_persona` è mensile: tranche
3 se Marco la vuole); i messaggi del 429 in 36 lingue (Gemello 1, voce 162 tranche 2); il
pulsante «regala» disabilitato con spiegazione per l'admin (tranche 2 della 218, altra lettera);
`sbloccaAlle` e la mezzanotte UTC (già in main).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/limiti-piani-269.test.ts`: `baseDelListino()` dà `aiGiorno` 5/25/null
   dalla stessa fonte di `QUOTA_GIORNALIERA`; `validaSovrascrittura({aiGiorno: 10}).ok`,
   `{aiGiorno: 0}` e `{aiGiorno: 2.5}` rifiutati, `{aiGiorno: null}` = campo tolto;
   `limitiEffettivi({ultra: {aiGiorno: 100}}).ultra.aiGiorno === 100` e `gratis` resta 5;
   `statoQuotaGiorno(4, "gratis", 10).restanti === 6`, `statoQuotaGiorno(4, "ultra", null)`
   mai esaurita, `statoQuotaGiorno(4, "gratis").restanti === 1` (com'era).
   **Controllo positivo**: togli `"aiGiorno"` da `CAMPI` → la validazione arrossisce.
2. **Strutturale** (idioma `quota-persona-218.test.ts:169-197`): `ai.ts` e `quota-ai.ts`
   chiamano `statoQuotaGiorno(` con `await tettoAiGiornoDi(`; `admin-limiti-piani.ts` porta
   `aiGiorno: z.number()`; `admin-limiti-section.tsx` ha `id: "aiGiorno"`. Controllo positivo:
   rimetti la chiamata a due argomenti in `quota-ai.ts` → rosso.
3. **In browser** `e2e/smoke-limiti-269.mjs` sull'idioma di `e2e/test-abuse-console.mjs`
   (entrata in `/admin` con la chiave, 135-139; `page.route` finge `/api/admin/limiti-piani`
   con `ultra.aiGiorno: null` e `pro.aiGiorno: 25`): il sesto campo compare, Ultra vuoto, Pro
   25; a 1440 e 390 px nei due temi, schermate allegate. Si scrive `100` su Ultra e si salva: la
   PUT finta riceve `{ultra: {aiGiorno: 100}}` e nient'altro. Controllo positivo: con la GET
   finta senza `aiGiorno` la prova arrossisce.
4. **Non regressione**: `listino.test.ts` (deepEqual su `QUOTE` intatti), `quota-ai.test.ts`
   11/11, `limiti-piani.test.ts` 4/4, `limiti-effettivi.test.ts`, `quota-persona-218.test.ts`,
   `prezzi-verita.test.ts`, `tetto-collegato-120.test.ts`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
```
Nessuna chiave i18n. Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit con: le righe cambiate per file; l'esito delle prove col numero e i tre controlli
positivi; le quattro schermate del pannello; l'uscita dei cancelli; la prova a mano
`curl -X PUT` con `{ultra:{aiGiorno:100}}` → `{ok:true, versione:N}` e GET che rilegge 100.
Se `limiteDi` generico rompe un chiamante che pretende `number` per `aiGiorno`, non forzare il
tipo: scrivi quale file e fermati. Condizioni di arresto: `aiGiorno` già in `QuotePiano`; una
seconda fonte dei tetti giornalieri oltre `QUOTA_GIORNALIERA`; `QUOTE` che deve cambiare.
