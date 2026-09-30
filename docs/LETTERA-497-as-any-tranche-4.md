# LETTERA 497: ventotto `as any` se ne vanno con tipi veri, e il tetto scende (voce 42, tranche 4)
**Gemello 2 · ramo nuovo `gemello2/497-as-any-tranche-4` · base: `origin/main` nel momento in cui la prendi · scritta dal Cervello il 29/9/2026**

> Questa lettera è **autoportante**: contiene da sola tutte le regole. Numeri di riga e misure sono quelli di `main` a `7b33b9a4`. Se main nel frattempo è andato avanti, ritrova ogni punto con `git grep` prima di toccarlo: vale il codice che trovi, non il numero scritto qui.

---

## BLOCCO DI REGOLE. È ripetuto apposta: non saltarlo.

**La base**
1. `git fetch -q origin && git rev-parse --short origin/main`: lo sha che esce è la tua base. Scrivilo in ricevuta.
2. Crea il ramo `gemello2/497-as-any-tranche-4` partendo da `origin/main`.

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
- **Messaggio di commit**: `Voce 42, as any (lettera 497, passo K): <cosa cambia>`.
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
7. **Nessuna prova dal vivo è richiesta**: scrivi «nessuna schermata» e perché.

---

## COME SI ARRIVA AL BOX LINUX

Le misure che valgono sono quelle del box, con **Node 22**. Dal Windows usa l'alias ssh `immaginia-linux` (client di Git, `C:\Program Files\Git\usr\bin\ssh.exe`). Ogni comando `git` o `npm` gira come utente `immaginia`, con `umask 002`.

1. `ssh immaginia-linux "hostname && sudo -n -u immaginia node -v"` deve dire `v22.x`. Se no, **fermati**: non installare niente.
2. **La tua copia**: `/home/immaginia/workspace/gemello2-461`. All'inizio: `git fetch -q origin && git checkout -q -B gemello2/497-as-any-tranche-4 origin/main`. Dopo ogni push riallinea la copia al tuo ramo. Mai la copia principale `/home/immaginia/workspace/immaginia`.
3. **Comandi lunghi**: in sottofondo, con il log in `/home/immaginia/lavori/log-gemello2/` (`mkdir -p` se non c'è).
4. **Una build alla volta**, e con più memoria:
```bash
pgrep -f "next build" && echo "UN'ALTRA BUILD È IN CORSO: aspetta"
NODE_OPTIONS=--max-old-space-size=6144 nice -n 10 npm run -s build
npm run -s test:budgets
```

---

## PERCHÉ ESISTE QUESTA LETTERA

È la voce 42, il «sesto split». È igiene: ogni `as any` è un punto dove il tipo non protegge, e l'errore si scopre in produzione.

Tre tranche hanno portato i cast da circa 260 a 109. L'ultima è la tranche 3 (incarico 213), che ha tolto 29 cast nei sei file più carichi. Oggi il cancello dice **109 su un tetto di 110**: basta un cast in più e diventa rosso.

Questa tranche toglie i **28 cast di 10 file** che nessun'altra lettera del giro tocca, **con tipi veri**. Poi porta giù il tetto insieme alla misura (regola 1 dei tetti).

## COSA C'È OGGI (main a `7b33b9a4`)

Tutti i file stanno sotto `src/features/editor/`.

| File | Cast | Dove |
| --- | --- | --- |
| `components/footer.tsx` | 4 | :56, :58, :84, :86. `(canvas as any).on/off` sugli eventi nostri `gridguides:changed` e `after:render` |
| `components/watermark-panel.tsx` | 4 | :50 (due), :56, :60. `isWatermark` e l'evento `watermark:changed` |
| `components/layers-sidebar.tsx` | 3 | :357, :358, :360. `colorStops` del gradiente |
| `components/styles-sidebar.tsx` | 3 | :96 e :110 (`getWorkspace() as any`), :154 |
| `utils/table-render.ts` | 3 | :147-149. `label`, `altText` e `tabella` sul gruppo |
| `utils/watermark.ts` | 3 | :49, :179 (`source: tile as any`), :213 |
| `components/rulers.tsx` | 2 | :199, :206. `gridguides:changed` |
| `components/settings-sidebar.tsx` | 2 | :150, :152. `gridguides:changed` |
| `utils/object-id.ts` | 2 | :18, :35. `objectId` |
| `utils/fx-filters.ts` | 2 | :32, :68. `fabric.Image.filters as any` |

In tutto sono **28 cast**.

Negli stessi 10 file ci sono già **11** scorciatoie equivalenti: `as unknown as`, `: any`, `<any>`, `any[]`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `eslint-disable`.

**Le misure del Passo 0.** Rifalle tu:
```bash
D=src/features/editor
F="$D/components/footer.tsx $D/components/watermark-panel.tsx $D/components/layers-sidebar.tsx $D/components/styles-sidebar.tsx $D/utils/table-render.ts $D/utils/watermark.ts $D/components/rulers.tsx $D/components/settings-sidebar.tsx $D/utils/object-id.ts $D/utils/fx-filters.ts"
git grep -o "\bas any\b" origin/main -- $F | wc -l     # atteso: 28
git grep -n -E "as unknown as|:\s*any\b|<any>|\bany\[\]|@ts-(ignore|expect-error|nocheck)|eslint-disable" origin/main -- $F | wc -l     # atteso: 11
```
Nel log del cancello leggi anche la riga `asserzioni TypeScript \`as any\``. Oggi è 109 / 110, ma se nel frattempo è stata fusa altra roba può essere diversa: scrivi quella che trovi.

## COSA FAI

**Passo 1. Le dichiarazioni, in un posto solo.** Qui vanno dichiarate le proprietà nostre sugli oggetti Fabric (`objectId`, `isWatermark`, `label`, `altText`, `tabella`) e gli eventi nostri del canvas (`gridguides:changed`, `watermark:changed`, e `after:render` se il tipo non lo conosce già). Il posto è `src/types/fabric-proprieta.d.ts`, che esiste già per questo.
- Prima leggilo tutto. Se una proprietà è già dichiarata, usa quella e non dichiararla una seconda volta.
- In quel file fai **solo aggiunte**: non cambiare e non togliere niente di quello che c'è.

**Passo 2. I cast, file per file.** Ogni `as any` se ne va con un tipo vero:
- la dichiarazione del passo 1;
- oppure un tipo di Fabric che esiste già. Per esempio, `instanceof fabric.Gradient` al posto di `(fill as any).colorStops`;
- oppure una piccola interfaccia locale col nome giusto.

Fai un commit per ogni gruppo di file.

**Passo 3. Il tetto segue la misura.** La regola 1 dice: «il margine guadagnato si incassa, non si lascia lì». In `scripts/check-quality-budgets.mjs` tocca **solo** due cose: la riga ``check("asserzioni TypeScript `as any`", …, 110)`` e il commento subito sopra.
- Il numero nuovo è **esattamente** quello che il cancello misura sul tuo sha finale. Chiamalo N.
- Sopra la riga scrivi un commento: `// perché: N dalla tranche 4 della voce 42 (lettera 497): K cast tolti con tipi veri in 10 file. Misurato N: il tetto segue il numero raggiunto.`
- Nel messaggio di commit metti una riga che **comincia** con `tetto:` e ha la freccia. Per esempio: `git commit -m "<titolo>" -m "tetto: asserzioni TypeScript as any 110 → N — tranche 4 della voce 42, K cast tolti con tipi veri (voce 42)"`.
- Deve essere la **prima** riga `tetto:` del messaggio: la prova `tests/tetti-regola.test.ts` legge solo quella.
- Questo commit è **l'ultimo**: dopo non cambi più niente in `src/`.

## I DIVIETI DI QUESTA LETTERA
- **Zero cambi di comportamento.** Si cambiano solo i tipi: nessuna condizione nuova, nessun valore diverso, nessuna riga di logica spostata.
- **È vietato sostituire un cast con un'altra scorciatoia**: `as unknown as`, `: any`, `<any>`, `any[]`, `Record<string, any>`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `eslint-disable`. Nei 10 file il loro conto deve restare **≤ 11**.
- **Se un tipo vero rivela un difetto vero**, per esempio una proprietà che non esiste o un evento che nessuno emette: **non curarlo**. Lascia quel cast e scrivi in ricevuta file:riga e il perché. Vale come «cosa scoperta».
- Nessun file fuori dal territorio. In `check-quality-budgets.mjs` tocchi solo la riga e il commento del passo 3: le altre sezioni di quel file sono di altre lettere.

## TERRITORIO
- I 10 file della tabella.
- `src/types/fabric-proprieta.d.ts`, solo aggiunte.
- In `scripts/check-quality-budgets.mjs`, la sola riga `as any` e il suo commento.

## PROVE ATTESE
- `git grep -o "\bas any\b" -- $F | wc -l` dà **0**. Se resta qualche cast, elencali uno per uno con file:riga e perché. Se ne restano **più di 5, fermati** e riporta.
- Il conto delle scorciatoie nei 10 file resta **≤ 11**. Scrivi il numero di prima e quello di dopo.
- Nel cancello la riga `as any` è **N / N** e non c'è nessun FAIL nuovo. `tests/tetti-regola.test.ts` è **verde**.
- `npm run typecheck`: 0 errori. `npm run lint`: 0 errori. Prove unitarie: 0 falliti.
- Cerca in `e2e/` una smoke che apra uno dei pannelli toccati (`git grep -l` sui nomi dei file). Se esiste, falla girare prima e dopo e riporta i due risultati.

## CONDIZIONI DI ARRESTO
- Le misure del Passo 0 sui 10 file non tornano (28 cast, 11 scorciatoie) → **fermati** e riporta i numeri veri.
- Per togliere un cast devi cambiare la logica → lascialo. Se i cast lasciati sono più di 5, **fermati**.
- Una dichiarazione in `fabric-proprieta.d.ts` rompe il typecheck di file fuori dal territorio → **fermati**, e non toccare quei file.
- `tests/tetti-regola.test.ts` resta rosso dopo il commit del tetto → **fermati** e riporta l'uscita intera.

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

Se il tuo territorio nomina un file che compare anche qui, tocca **solo** le righe che il tuo territorio ti assegna.
