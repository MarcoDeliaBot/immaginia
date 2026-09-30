> ⚠️ **OBSOLETA AL 30/9, NON INCOLLARE**: il ramo che doveva recuperare (claude/283-griglie-preset)
> è stato fuso da ZCode il 30/9 (con le chiavi i18n scritte a mano e i conflitti risolti).
> Le tre griglie preimpostate sono già in main. Questa lettera resta solo come archivio.

# LETTERA 481: le tre griglie preimpostate (recupero del ramo 283, incarico 355, voce 155)
**Gemello 1 · ramo nuovo `gemello1/481-griglie-preimpostate` · base: `origin/main` nel momento in cui la prendi · scritta dal Cervello il 29/9/2026**

> Questa lettera è **autoportante**: contiene da sola tutte le regole. Numeri di riga e misure sono quelli di `main` a `7b33b9a4`. Se main nel frattempo è andato avanti, ritrova ogni punto con `git grep` prima di toccarlo: vale il codice che trovi, non il numero scritto qui.

---

## BLOCCO DI REGOLE. È ripetuto apposta: non saltarlo.

**La base**
1. `git fetch -q origin && git rev-parse --short origin/main`: lo sha che esce è la tua base. Scrivilo in ricevuta.
2. Crea il ramo `gemello1/481-griglie-preimpostate` partendo da `origin/main`.

**Passo 0, sempre, prima di scrivere una riga.** Sul box Linux (sezione più sotto): build fresca della base, poi `npm run -s test:budgets` e `npm run -s test:unit`. Salva i due log. Le righe `FAIL` della base sono il tuo punto di partenza: alla fine non ne deve comparire **nessuna nuova**. Poi rifai tu le misure di «COSA C'È OGGI»: se una non torna, **fermati** e riporta.

**Push e main**
- Il push del TUO ramo è **OBBLIGATORIO**: è così che consegni.
- È **VIETATO** fare `push`, `merge` o `commit` diretto su `main`.

**Divieti permanenti.** Non aprire, non modificare e non creare file dentro:
`criteri/` · `scripts/tabellone-criteri.mjs` · `docs/TABELLONE.md` · `ROADMAP.md` · `docs/STATO.html` · `docs/DOVE-SIAMO.md` · `scripts/check-roadmap-consistency.mjs` · `scripts/genera-lista.mjs` · `package.json`.
Il registro lo scrivono i cervelli dopo la fusione. Tu **segnali**, non scrivi.

**Altre regole**
- **Schema del database**: nessuna migrazione. Se il lavoro la richiede, **fermati** e dichiaralo.
- **Regola di Marco del 3/9**: le pagine di marketing restano **sempre chiare**.
- **Commit**: solo i file del tuo territorio, nominati uno per uno. **Mai `git add -A`**, mai `git add .`.
- **Messaggio di commit**: `Griglie preimpostate (lettera 481, passo K): <cosa cambia>`.
- **Testi nuovi dell'interfaccia**: ogni chiave nuova va nel pezzo di dizionario dove vive oggi la sua famiglia (una `git grep` su una chiave vicina te lo dice), e in **tutte** le lingue che hanno quella famiglia. Le prove delle chiavi e i controlli «pezzi di dizionario» del cancello restano verdi.
- **Pesi**: nessun tetto si alza. Ogni peso contato dal cancello può crescere al massimo di **300 B raw** rispetto alla base: oltre, **fermati** e riporta. Il codice nuovo che serve a un gesto si carica con `import()` quando il gesto arriva.
- **`as any`**: nessuno nuovo. Il suo tetto nel cancello è a un passo dalla misura (109 su 110 il 29/9), e la lettera 497 lo porta giù.
- **Soldi veri**: nessuna prova e nessuna schermata chiama un servizio a pagamento (fal, Replicate, OpenRouter, Stripe vero).
- **Il terreno degli altri**: in fondo c'è l'elenco dei file che il giro assegna ad altre lettere. Non toccarli.

**FORMA DELLA RICEVUTA.** Senza questi sette punti la consegna viene respinta:
1. Ramo **esatto** e **sha** del commit finale, più lo sha della base.
2. `git diff --stat <base>..HEAD` completo.
3. Le prove: comandi e numeri esatti, **girati sullo sha finale dopo l'ultimo commit**. Scrivi su quale sha sono girati.
4. **Cosa NON hai fatto e perché.**
5. **Una cosa che hai scoperto e che nessuno ti aveva detto.**
6. **Il cancello per intero**, della base e della fine: `grep -c '^PASS'`, `grep -c '^FAIL'` e **tutte** le righe `FAIL`, parola per parola.
7. **Le schermate committate**: l'uscita di `git ls-tree --name-only -r HEAD docs/prove/481/`. Una schermata che non è nel ramo non conta.

---

## COME SI ARRIVA AL BOX LINUX

Le misure che valgono sono quelle del box, con **Node 22**. Dal Windows usa l'alias ssh `immaginia-linux` (client di Git, `C:\Program Files\Git\usr\bin\ssh.exe`). Ogni comando `git` o `npm` gira come utente `immaginia`, con `umask 002`.

1. `ssh immaginia-linux "hostname && sudo -n -u immaginia node -v"` deve dire `v22.x`. Se no, **fermati**: non installare niente.
2. **La tua copia**: `/home/immaginia/workspace/gemello1-462`. All'inizio: `git fetch -q origin && git checkout -q -B gemello1/481-griglie-preimpostate origin/main`. Dopo ogni push riallinea la copia al tuo ramo. Mai la copia principale `/home/immaginia/workspace/immaginia`.
3. **Comandi lunghi**: in sottofondo, con il log in `/home/immaginia/lavori/log-gemello1/` (`mkdir -p` se non c'è).
4. **Una build alla volta**, e con più memoria:
```bash
pgrep -f "next build" && echo "UN'ALTRA BUILD È IN CORSO: aspetta"
NODE_OPTIONS=--max-old-space-size=6144 nice -n 10 npm run -s build
npm run -s test:budgets
```

---

## PERCHÉ ESISTE QUESTA LETTERA

Anche questo lavoro è fatto e mai entrato: ramo `claude/283-griglie-preset`, 1 commit del 13/9 (`ff2d89ce`), **+617/−1 su 42 file**. Aggiunge tre griglie preimpostate (**margini, 12 colonne, righe**) al pannello dei componenti della tela, «affiancamento, non sostituzione».

Main è andato avanti di **314 commit**. Il ramo oggi va in conflitto su tre cose:
- i dizionari;
- `package.json`, per una riga di script;
- `docs/STATO.html`, che è un file vietato.

| File del ramo | Cosa fa | Cosa ne fai |
| --- | --- | --- |
| `src/features/editor/components/pannello-componenti-tela.tsx` (+66) | le tre griglie nel pannello | lo riapplichi |
| `tests/preset-strutturali-283.test.ts` (+93) | la prova | la porti |
| `e2e/test-preset-strutturali-283.mjs` (+232) | la prova dal vivo | la porti |
| `scripts/chiavi-preset-283.json` (+116) | l'elenco delle chiavi da tradurre | lo usi come fonte; lo committi solo se una prova lo legge |
| `package.json` (+1: `test:preset-strutturali-283`) | lo script | **NON lo porti**: la prova dal vivo si lancia col comando diretto |
| `docs/STATO.html` | il registro | **NON lo porti**: è vietato |
| 37 dizionari | le chiavi | le rimetti dove vive oggi la famiglia |

## COSA C'È OGGI (misura del Cervello su `7b33b9a4`)
- `git merge-tree --write-tree --name-only origin/main origin/claude/283-griglie-preset` → conflitti: `docs/STATO.html`, `package.json`, i dizionari.
- Il pannello di oggi è `src/features/editor/components/pannello-componenti-tela.tsx`.

## COSA DEVI FARE
1. `git show ff2d89ce`: leggi il commit per intero.
2. Riapplica il cambio del pannello sul file **di oggi**. Scrivi in ricevuta ogni punto in cui main è cambiato dal 13/9.
3. Porta la prova `tests/preset-strutturali-283.test.ts` e lo script `e2e/test-preset-strutturali-283.mjs`.
4. Le chiavi: dal `chiavi-preset-283.json` e dai dizionari del ramo, rimettile al loro posto di oggi, in tutte le lingue.
5. **Dal vivo**: `node e2e/run.mjs e2e/test-preset-strutturali-283.mjs` sulla build del box. Tre schermate in `docs/prove/481/`, una per ogni griglia applicata, e una quarta con due griglie affiancate.
6. Il peso: il pannello è differito, quindi il peso contato non sale.

## TERRITORIO: puoi toccare SOLO
- `src/features/editor/components/pannello-componenti-tela.tsx`
- `tests/preset-strutturali-283.test.ts` (nuovo) · `e2e/test-preset-strutturali-283.mjs` (nuovo)
- `scripts/chiavi-preset-283.json`, solo se una prova lo legge
- i dizionari: solo le chiavi delle griglie
- `docs/prove/481/`

## DIVIETI SPECIFICI
- Non toccare `grid-guides.ts` né `use-editor.ts`. Se servono, **fermati**.
- Niente `package.json` e niente `docs/STATO.html`.

## CONDIZIONI DI ARRESTO
- Le tre griglie esistono **già** in main → **fermati** e riporta.
- Il recupero chiede file fuori dal territorio → **fermati** e dì quali.

---

## IL GIRO UFFICIALE, alla fine, sullo sha finale

Sul box: build, `npm run test:budgets`, `npm run test:unit`, `npm run typecheck`, `npm run lint`.
**Atteso**: nessuna riga `FAIL` nuova rispetto alla base; nelle prove unitarie, **0 falliti**, oppure esattamente gli stessi della base, elencati per nome.

## TERRENO DI ALTRI: file del giro assegnati ad altre lettere

| Lettera | File |
| --- | --- |
| 343 | `le-migliori.ts`, `admin-generazioni.ts`, `src/app/admin/generazioni/vista.tsx`, la gallery di `/genera-immagini`, le colonne `miglioreIl` e `miglioreDa` |
| 421 | tetto.ts, consumo-ai.ts, quota.ts, quota-persona.ts, tetto-ai.ts, blocco-quota.ts, quota-ai-card.tsx |
| 422 | tetto-ai.ts, limiti-piani.ts |
| 423 | il cancello raster (e2e/test-raster.mjs, le sue basi) e la chiamata in `npm run check` |
| 424 | lo schema del database e `drizzle/` |
| 425 | il salvataggio del client (dove sta il retry) e il suo avviso |
| 426 | l'albero `src/app/(marketing)/modelli/` e `sitemap.ts` |
| 427 | il montaggio del photobook (`photobook-vista.tsx` e la superficie raccolte) |
| 450 | `ai.ts`, `immagini-generate.ts`, `admin-consumi.ts`, `admin-migrations.ts` |
| 451 | il catalogo font e lo script prepara-font |
| 452 | `libro-collaborativo.ts` e il pannello del libro |
| 453 | `genera-client.tsx`, `admin-blog-ai.tsx`, `src/features/ai/api/*`, `diagram-sidebar.tsx` |
| 454 | `users.ts`, `auth.ts`, il middleware |
| 464 | `cornici-leggero.ts`, `frame-placeholder.ts`, `editor-frames.ts`, `editor-shape-factories.ts`, `segnaposto-svg.tsx`, `use-canvas-events.ts`, i due totali di peso in `check-quality-budgets.mjs` |
| 480 | `template-sidebar.tsx`, `template-filtro.ts` |
| 482 | `text-effects.ts`, `e2e/smoke-forme-testo.mjs` |
| 483 | `src/features/prezzi/`, `src/app/(dashboard)/account/page.tsx`, `src/app/(marketing)/prezzi/page.tsx` |
| 484 | `gruppo-aiuto-ai.tsx`, `editor-vettoriale.ts` |
| 485 | nessun file di codice (solo un documento) |
| 486 | `frame-shapes.ts`, `frame-sidebar.tsx` |
| 487 | `src/lib/ambiente.ts`, `src/app/api/[[...route]]/route.ts`, il commento in testa a `boards.ts` |
| 488 | `shape-sidebar.tsx`, `foglio-vuoto-guidato.tsx`, `editor.tsx` |
| 489 | `shape-sidebar.tsx`, `ordine-elementi.ts` |
| 490 | le assegnazioni `categoriaMercato` dei modelli incorporati |
| 492 | `admin-limiti-piani.ts` |
| 493 | la sezione CSS e la guardia della build in `check-quality-budgets.mjs` |
| 494 | nessun file di codice (solo un documento) |
| 495 | `src/features/carta/` e `editor-plugin-manifest.ts` |
| 497 | i 10 file della voce 42 (`footer.tsx`, `watermark-panel.tsx`, `layers-sidebar.tsx`, `styles-sidebar.tsx`, `table-render.ts`, `watermark.ts`, `rulers.tsx`, `settings-sidebar.tsx`, `object-id.ts`, `fx-filters.ts`), `src/types/fabric-proprieta.d.ts`, la riga `as any` in `check-quality-budgets.mjs` |

Se il tuo territorio nomina un file che compare anche qui, tocca **solo** le righe che il tuo territorio ti assegna.
