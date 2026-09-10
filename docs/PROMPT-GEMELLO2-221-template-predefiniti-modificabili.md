# LETTERA D'INCARICO 221 — La riga governa anche l'APERTURA del template (voce 192, tranche 2; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il 20/8 hai deciso «si portano nel database». La semina e il catalogo sono fatti dal
  26/8 (la riga vince nel catalogo, nella sitemap e nel pannello dell'editor). Ma le DUE rotte che
  APRONO un template leggono ancora il file prima della riga: un predefinito che riservi agli
  abbonati resta gratis per chi ne conosce l'id, uno che togli si apre ancora, uno che modifichi
  nell'editor si apre nella versione vecchia.
- **Cosa si fa**: un lettore unico «riga se c'è, file come ripiego» e le due rotte lo usano.
- **Chi**: Gemello 2, ramo `gemello2/221-template-predefiniti-modificabili`, 2 commit.
- **Fatto quando**: riga rinominata/Pro/tolta → la rotta risponde con la riga (402/404); DB giù →
  il file, senza crash; sitemap identica (il catalogo non si tocca).
- **Non si tocca**: `catalog.ts`, `templates-semina.ts`, `builtin-templates.ts`, `package.json`.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. La riga 192
> (ROADMAP.md:1125) dice in testa «NON INIZIATA» e in coda «AVANZATA il 26/8»: la seconda è quella
> vera sui file. I «17» del titolo oggi sono **28** (`builtin-templates.ts:96`, 28 `id:`). Resta a
> Marco il gesto sul vivo (`POST /api/templates/seed-builtins`): dal repo non si misura se l'ha fatto.
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami: `gemello2/275-template-avanzata` (fuso, 2ffd8b56c), `gemello2/261-griglia-mercato` (fuso,
  b624c3c22), `claude/311-template-studio` e `claude/186-modelli-ogni-giorno`: `git log origin/main
  --grep=<n>` per ciascuno; nessun ramo `*192*`. Lettere in `docs/`: `PROMPT-GEMELLO2-275-…`,
  `PROMPT-GEMELLA-261-TEMPLATE.md` — non toccano `projects.ts`.
- Se `projects.ts` non contiene più `BUILTIN_TEMPLATES.find`: fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Semina | `templates.ts:186-196`, `templates-semina.ts:15-20` | `POST /templates/seed-builtins` (chiave o superuser), `ON CONFLICT DO NOTHING`: non disfa il pannello |
| Catalogo governato | `catalog.ts:79-146` | la riga vince su nome, riserva, «tolto» (legge anche `deletedAt`); ordine del file; slug dal nome; DB giù → solo file |
| Pannello editor | `template-sidebar.tsx:108-125` | il limite dichiarato il 26/8 è **già curato**: la riga vince su nome e `isPro`; il json «resta locale finché non si apre» (112) |
| Prove esistenti | `tests/catalogo-semina.mock-test.ts`, `tests/template-192-ripenza.mock-test.ts`, `e2e/smoke-template-192.mjs` | indirizzi identici, DB giù, semina idempotente per contratto |
| **Residuo 1** | `projects.ts:281-306` `GET /projects/templates/:id` | 299-301: `BUILTIN_TEMPLATES.find(id)` → `return json del FILE` **prima** della riga; il 402 (313-316) e il filtro `deletedAt` (310) valgono solo per i dinamici. Commento 298: «I predefiniti restano gratis» — falso dopo la semina |
| **Residuo 2** | `projects.ts:332-410` `POST /projects/from-template` | 347-356: nome/json/dimensioni dal file se l'id è built-in; il 402 (410-412) solo sulla riga |
| Cosa succede | conseguenza | riga `isPro=true` dal pannello → il file la serve gratis; riga `deletedAt` → si apre; json autosalvato sulla riga → si apre quello vecchio |
| Chi altro legge il file | `localized-landing.tsx:17,41`; `admin.ts:164-173` | la home mostra i nomi del file (tranche 3, marketing); `seed-gallery` semina `public_design`: altro scopo, non si tocca |
| Gli id | `builtin-templates.ts:102-129,336-345` | `builtin-griglia-quadretti`, `builtin-mega-sale`, … e alcuni UUID: il lettore non deve presumere il prefisso |
| Il vivo, 10/9 | `https://www.immaginia.com/sitemap.xml` | 63 indirizzi `/modelli/…` (4 categorie + 59 modelli); non dice se la semina è avvenuta: gli indirizzi sono identici per costruzione |
| Il banco finto | `tests/template-192-ripenza.mock-test.ts:1-30` | `mock.module` su drizzle col **percorso assoluto** (con l'alias `@/db/drizzle` arriva il db vero) |

## 2. La cura (in ordine, con i nomi dei file)
1. **Il lettore unico** `src/lib/server/template-sorgente.ts`:
   `sorgenteTemplate(id): Promise<{esito:"riga"|"file", name, json, width, height, isPro} |
   {esito:"tolto"} | null>` — legge `project` per id **senza** filtrare `deletedAt`/`isTemplate`
   (come `catalog.ts:100-104`: deve vedere il tolto): riga tolta → `tolto`; riga viva → dati della
   RIGA, json compreso; riga assente → built-in dal file (`esito:"file"`, `isPro` del file); DB giù →
   file, mai lanciare; niente da nessuna parte → `null`. Un solo `BUILTIN_TEMPLATES.find` in tutto
   `src/app/api` + `src/lib/server`, ed è qui. **D1**: la riga governa anche il **json** (l'autosave
   dall'editor sulla riga è la modifica che Marco fa «come gli altri», criterio della riga 192).
2. `projects.ts` `GET /templates/:id` (281-306): `sorgenteTemplate(id)`; `null` → 404; `tolto` → 404;
   `isPro && !puoUsareIlPro(userId)` → 402 **anche per i predefiniti**; altrimenti `{data:{json}}`.
   Il commento 298 diventa: «gratis finché la riga non dice Pro: la riga governa (voce 192)».
3. `projects.ts` `POST /from-template` (347-356): stessa fonte per nome/json/dimensioni; il 402 (410)
   passa per lo stesso `isPro`. Le due copie inline spariscono: `projects.ts` cala di righe.
4. `template-sidebar.tsx:112` dice già «resolveJson passa per la rotta, che legge la riga»: dopo
   il punto 2 la frase è vera anche per i built-in (oggi `resolveJson` usa `tpl.json` locale se c'è,
   riga 139: **D2**, da confermare — lasciarlo così: il json locale del pannello è quello del file;
   se Marco modifica un predefinito nell'editor, il pannello lo apre vecchio finché non si toglie
   `tpl.json` dai built-in passati al pannello. È un cambio di Gemello 1: segnalalo nella ricevuta).

Fuori territorio: la home per lingua (`localized-landing.tsx:41`, nomi dal file — tranche 3); la
sostituzione dei «17» con «28» nella riga 192 (la fa il cervello); il gesto sul vivo della semina;
`seed-gallery`; il pannello dell'editor (D2).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/template-sorgente-221.mock-test.ts` col banco di
   `tests/template-192-ripenza.mock-test.ts` (drizzle finto, percorso assoluto): riga rinominata e
   `isPro=true` → `esito:"riga"`, nome della riga, `isPro:true`; riga con `deletedAt` → `tolto`; riga
   assente → `esito:"file"` col json del file; drizzle che lancia → `file`, nessuna eccezione; id
   inventato → `null`. **Controllo positivo**: inverti l'ordine (file prima della riga) → la prima
   prova arrossisce col nome.
2. **Rotte** con sessione firmata (`@auth/core/jwt`, idioma `tests/contatti-rotte.test.ts:34-72`,
   `DATABASE_URL` al ripiego): `GET /api/projects/templates/builtin-mega-sale` senza sessione → 401;
   con sessione e DB assente → **200 col json del file** (il ripiego è la misura); id inventato → 404.
   `POST /from-template` con `templateId` built-in e DB assente → 503 (deve scrivere il progetto).
3. **Strutturale**: `git grep -F "BUILTIN_TEMPLATES.find" -- src/app/api src/lib/server` = 1 sola
   riga, in `template-sorgente.ts`. Controllo positivo: rimetti la riga 300 → rossa.
4. **Non regressione**: `tests/catalogo-semina.mock-test.ts`, `tests/template-192-ripenza.mock-test.ts`,
   `tests/template-builtin-differito.test.ts`, `e2e/smoke-template-192.mjs`,
   `e2e/test-landing-templates.mjs`, `e2e/smoke-brand-template.mjs`. Dichiara nella ricevuta:
   «`catalog.ts` non è cambiato, la sitemap non può cambiare» — e provalo con un diff vuoto sul file.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets      # projects.ts cala; la lib nuova sta sotto ogni tetto
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit: (1) lettore + prove 1 e 3; (2) le due rotte + prove 2 e 4. In ogni ricevuta: le righe
cambiate, l'esito delle prove col numero e il controllo positivo, i cancelli con l'uscita, e la
nota su D2 (il json locale del pannello) per il cervello. Se scopri che una riga seminata porta un
json diverso da quello del file per costruzione (miniature data-URL, `riparaMiniatureSeed`), scrivi
cosa hai misurato: il lettore serve la riga, e la riga deve essere apribile.
Condizioni di arresto: `projects.ts` già senza `BUILTIN_TEMPLATES`; un lettore equivalente già in
`templates-semina.ts` o `catalog.ts`; la rotta `GET /templates/:id` spostata altrove. L'arresto con la
misura è una consegna.
