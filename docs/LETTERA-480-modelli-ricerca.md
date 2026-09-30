# LETTERA 480: il pannello Modelli trova, filtra e dice i nomi (recupero del ramo 246, voce 141)
**Gemello 1 · ramo nuovo `gemello1/480-modelli-ricerca` · base: `origin/main` nel momento in cui la prendi · scritta dal Cervello il 29/9/2026**

> Questa lettera è **autoportante**: contiene da sola tutte le regole. Numeri di riga e misure sono quelli di `main` a `7b33b9a4`. Se main nel frattempo è andato avanti, ritrova ogni punto con `git grep` prima di toccarlo: vale il codice che trovi, non il numero scritto qui.

---

## BLOCCO DI REGOLE. È ripetuto apposta: non saltarlo.

**La base**
1. `git fetch -q origin && git rev-parse --short origin/main`: lo sha che esce è la tua base. Scrivilo in ricevuta.
2. Crea il ramo `gemello1/480-modelli-ricerca` partendo da `origin/main`.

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
- **Messaggio di commit**: `Modelli, ricerca (lettera 480, passo K): <cosa cambia>`.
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
7. **Le schermate committate**: l'uscita di `git ls-tree --name-only -r HEAD docs/prove/480/`. Una schermata che non è nel ramo non conta.

---

## COME SI ARRIVA AL BOX LINUX

Le misure che valgono sono quelle del box, con **Node 22**. Dal Windows usa l'alias ssh `immaginia-linux` (client di Git, `C:\Program Files\Git\usr\bin\ssh.exe`). Ogni comando `git` o `npm` gira come utente `immaginia`, con `umask 002`.

1. `ssh immaginia-linux "hostname && sudo -n -u immaginia node -v"` deve dire `v22.x`. Se no, **fermati**: non installare niente.
2. **La tua copia**: `/home/immaginia/workspace/gemello1-462`. All'inizio: `git fetch -q origin && git checkout -q -B gemello1/480-modelli-ricerca origin/main`. Dopo ogni push riallinea la copia al tuo ramo. Mai la copia principale `/home/immaginia/workspace/immaginia`.
3. **Comandi lunghi**: in sottofondo, con il log in `/home/immaginia/lavori/log-gemello1/` (`mkdir -p` se non c'è).
4. **Una build alla volta**, e con più memoria:
```bash
pgrep -f "next build" && echo "UN'ALTRA BUILD È IN CORSO: aspetta"
NODE_OPTIONS=--max-old-space-size=6144 nice -n 10 npm run -s build
npm run -s test:budgets
```

---

## PERCHÉ ESISTE QUESTA LETTERA

Il lavoro è già stato fatto e pagato, ma non è mai entrato in main. È nel ramo `claude/246-template-studio-ricerca`: 2 commit del 12/9 (`5cc2356d` la matematica pura, `242057df` il pannello), **+683/−22 su 41 file**.

Da allora main è andato avanti di **498 commit** e i dizionari sono stati riorganizzati. Il ramo così com'è va in conflitto con main su **tutti i 37 dizionari**. Il codice vero, però, sta in pochi file:

| File del ramo | Cosa fa |
| --- | --- |
| `src/features/editor/utils/template-filtro.ts` (nuovo, +75) | la ricerca e le categorie, funzioni pure |
| `src/features/editor/components/template-sidebar.tsx` (+134/−) | il pannello Modelli usa la ricerca e i filtri |
| `tests/template-filtro-246.test.ts` (nuovo, +110) | la prova della parte pura |
| `e2e/smoke-template-192.mjs` (nuovo, +133) | la prova dal vivo |
| `tests/chiavi-morte-i18n.test.ts` (−1 riga) | una chiave tolta dall'elenco delle morte |
| 37 dizionari | le chiavi nuove del pannello |

## COSA C'È OGGI (misura del Cervello su `7b33b9a4`)
- Il ramo esiste su origin: `git log --oneline origin/main..origin/claude/246-template-studio-ricerca` dà i 2 commit.
- `git merge-tree --write-tree --name-only origin/main origin/claude/246-template-studio-ricerca` elenca in conflitto i dizionari.
- Il pannello Modelli di oggi è `src/features/editor/components/template-sidebar.tsx`. Da quel 12/9 è cambiato: `git log --oneline 5cc2356d..origin/main -- src/features/editor/components/template-sidebar.tsx` ti dice come.

## COSA DEVI FARE

1. **Leggi i due commit**: `git show 5cc2356d` e `git show 242057df`.
2. **La parte pura, così com'è**: porta `template-filtro.ts` e `tests/template-filtro-246.test.ts` sul tuo ramo. La prova deve girare verde subito.
3. **Il pannello, sul file di oggi**: riapplica le modifiche del ramo a `template-sidebar.tsx` **com'è oggi**. Non sovrascriverlo con la versione del 12/9. Ogni punto in cui il ramo e il main di oggi divergono va capito e deciso, e ognuno va scritto in ricevuta.
4. **Le chiavi**: dal ramo ricava l'elenco delle chiavi nuove (`git diff 5cc2356d~1 242057df -- src/lib/i18n/it.ts`). Rimettile dove oggi vive la famiglia del pannello Modelli, in tutte le lingue, con le traduzioni già scritte nel ramo.
5. **`chiavi-morte-i18n.test.ts`**: il ramo toglieva una riga. Capisci perché, e rifallo solo se serve ancora.
6. **Le prove dal vivo** sulla build del box, con `e2e/smoke-template-192.mjs` (lancialo col comando diretto `node e2e/run.mjs e2e/smoke-template-192.mjs`). Tre schermate in `docs/prove/480/`:
   - una ricerca con risultati;
   - un filtro per categoria;
   - una ricerca senza risultati, col suo messaggio.
7. **Il peso**: il pannello Modelli è un pannello differito, quindi il peso contato non deve salire. Verificalo col cancello.

## TERRITORIO: puoi toccare SOLO
- `src/features/editor/components/template-sidebar.tsx`
- `src/features/editor/utils/template-filtro.ts` (nuovo)
- `tests/template-filtro-246.test.ts` (nuovo) · `e2e/smoke-template-192.mjs` (nuovo)
- `tests/chiavi-morte-i18n.test.ts`: solo la riga del ramo, se serve ancora
- i dizionari: solo le chiavi del pannello Modelli
- `docs/prove/480/`

## DIVIETI SPECIFICI
- Non toccare il catalogo dei modelli (`builtin-templates.ts`, `catalog.ts`) né l'albero `/modelli`.
- Non cancellare il vecchio ramo `claude/246-template-studio-ricerca`: lo chiude ZCode dopo la fusione.

## CONDIZIONI DI ARRESTO
- Il pannello Modelli di oggi ha **già** una ricerca con filtri, perché qualcuno l'ha fatta nel frattempo → **fermati** e riporta cosa c'è.
- Il recupero richiede di cambiare file fuori dal territorio → **fermati** e dì quali.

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
| 481 | `pannello-componenti-tela.tsx` |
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
