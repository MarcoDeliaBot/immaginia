# LETTERA 486: le cornici passano da 8 a 41 forme, senza pesare sull'apertura (voce 188)
**Gemello 1 · ramo nuovo `gemello1/486-cornici-quaranta` · base: `origin/main` nel momento in cui la prendi · scritta dal Cervello il 29/9/2026**

> Questa lettera è **autoportante**: contiene da sola tutte le regole. Numeri di riga e misure sono quelli di `main` a `7b33b9a4`. Se main nel frattempo è andato avanti, ritrova ogni punto con `git grep` prima di toccarlo: vale il codice che trovi, non il numero scritto qui.

---

## BLOCCO DI REGOLE. È ripetuto apposta: non saltarlo.

**La base**
1. `git fetch -q origin && git rev-parse --short origin/main`: lo sha che esce è la tua base. Scrivilo in ricevuta.
2. La 464 deve essere fusa: `git grep -n "export { mettiSegnapostoFoto }" origin/main -- src/features/editor/utils/editor-frames.ts` deve trovare la riga. Se non la trova, **fermati**: il modo di caricare le cornici cambia con la 464.
3. Crea il ramo `gemello1/486-cornici-quaranta` partendo da `origin/main`.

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
- **Messaggio di commit**: `Cornici quaranta (lettera 486, passo K): <cosa cambia>`.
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
7. **Le schermate committate**: l'uscita di `git ls-tree --name-only -r HEAD docs/prove/486/`. Una schermata che non è nel ramo non conta.

---

## COME SI ARRIVA AL BOX LINUX

Le misure che valgono sono quelle del box, con **Node 22**. Dal Windows usa l'alias ssh `immaginia-linux` (client di Git, `C:\Program Files\Git\usr\bin\ssh.exe`). Ogni comando `git` o `npm` gira come utente `immaginia`, con `umask 002`.

1. `ssh immaginia-linux "hostname && sudo -n -u immaginia node -v"` deve dire `v22.x`. Se no, **fermati**: non installare niente.
2. **La tua copia**: `/home/immaginia/workspace/gemello1-462`. All'inizio: `git fetch -q origin && git checkout -q -B gemello1/486-cornici-quaranta origin/main`. Dopo ogni push riallinea la copia al tuo ramo. Mai la copia principale `/home/immaginia/workspace/immaginia`.
3. **Comandi lunghi**: in sottofondo, con il log in `/home/immaginia/lavori/log-gemello1/` (`mkdir -p` se non c'è).
4. **Una build alla volta**, e con più memoria:
```bash
pgrep -f "next build" && echo "UN'ALTRA BUILD È IN CORSO: aspetta"
NODE_OPTIONS=--max-old-space-size=6144 nice -n 10 npm run -s build
npm run -s test:budgets
```

---

## PERCHÉ ESISTE QUESTA LETTERA

Il criterio 188 è rosso: `frame-shapes.ts:66`, `BASE_FRAMES` conta **8** forme (circle, rounded, blob, brush, arch, star, heart, hexagon). L'obiettivo della voce è **oltre 40**. Le lettere A-Z e le cifre **non contano**: sono le 36 di `frame-letters.json`.

La strada LidoJS è chiusa perché manca la licenza (regola 7): **le forme si generano da noi**.

## LE 33 FORME NUOVE (le decide il Cervello: primitive geometriche, generate con una formula)

| Famiglia | Forme | Quante |
| --- | --- | --- |
| Poligoni regolari | triangolo, pentagono, ettagono, ottagono, decagono, dodecagono | 6 |
| Stelle | a 4, 6, 7, 8, 10, 12 e 16 punte | 7 |
| Poligoni arrotondati | triangolo, quadrato, pentagono, esagono, ottagono | 5 |
| Forme base | ellisse orizzontale, ellisse verticale, rombo, parallelogramma, trapezio, croce, semicerchio, quarto di cerchio, goccia, foglia | 10 |
| Forme da cornice | arco a sesto acuto, scudo, nuvola, fumetto, coccarda | 5 |

8 + 33 = **41**.

## COSA C'È OGGI (misura del Cervello su `7b33b9a4`)
- `src/features/editor/utils/frame-shapes.ts`: `BASE_FRAMES` a `:66`. Lo importano `use-editor.ts:68`, `editor-shape-factories.ts:32`, `frame-sidebar.tsx`, `shape-sidebar.tsx`, `mask-shapes.ts` e `src/features/mcp/progetto-completo.ts`.
- `frame-shapes.ts` sta nel **pacchetto principale** dell'editor, quindi ogni byte in più lo paga chi apre l'editor.

## COSA DEVI FARE
1. **Le forme con una formula, non disegnate a mano**: poche funzioni (poligono di N lati, stella di N punte con un rapporto fra i raggi, poligono arrotondato, e così via) producono il tracciato nello stesso formato di oggi (lo stesso `FrameDef`: tracciato, larghezza, altezza).
2. **Il peso**: le forme nuove e le loro funzioni stanno in un modulo che si carica **solo** quando serve, cioè all'apertura del pannello Cornici e all'inserimento di una cornice (che dopo la 464 aspetta già il modulo delle cornici). Il peso contato cresce al massimo di 300 B raw.
3. **I nomi**: niente 33 chiavi nuove. Usa etichette con parametro (per esempio «Poligono a {n} lati», «Stella a {n} punte»), cioè poche chiavi, in tutte le lingue.
4. **Le prove** (`tests/cornici-quaranta-486.test.ts`):
   - le forme sono **più di 40**, lettere e cifre escluse;
   - ogni tracciato è valido e chiuso;
   - ogni forma sta nel suo riquadro;
   - le 8 forme di oggi restano identiche.
5. **Dal vivo**: il pannello Cornici con le forme nuove; tre cornici nuove inserite; una foto lasciata cadere dentro una di esse. Schermate in `docs/prove/486/`.

## TERRITORIO: puoi toccare SOLO
- `src/features/editor/utils/frame-shapes.ts`
- un modulo nuovo per le formule, per esempio `src/features/editor/utils/frame-shapes-genera.ts`
- `src/features/editor/components/frame-sidebar.tsx`: solo se il pannello deve leggere l'elenco nuovo
- i dizionari: solo le etichette delle forme
- `tests/cornici-quaranta-486.test.ts` (nuovo) · `docs/prove/486/`

## CONDIZIONI DI ARRESTO
- La base non contiene la 464 → **fermati**.
- Il peso contato cresce più di 300 B → **fermati** e riporta.
- Una forma non si ottiene con una formula → **sostituiscila** con un'altra forma geometrica e dichiaralo. Non è un arresto.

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
