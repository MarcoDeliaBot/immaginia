# LETTERA 484: il vettoriale generato dall'AI arriva modificabile (voce 60, incarico 150)
**Gemello 1 · ramo nuovo `gemello1/484-vettoriale-modificabile` · base: `origin/main` nel momento in cui la prendi · scritta dal Cervello il 29/9/2026**

> Questa lettera è **autoportante**: contiene da sola tutte le regole. Numeri di riga e misure sono quelli di `main` a `7b33b9a4`. Se main nel frattempo è andato avanti, ritrova ogni punto con `git grep` prima di toccarlo: vale il codice che trovi, non il numero scritto qui.

---

## BLOCCO DI REGOLE. È ripetuto apposta: non saltarlo.

**La base**
1. `git fetch -q origin && git rev-parse --short origin/main`: lo sha che esce è la tua base. Scrivilo in ricevuta.
2. Crea il ramo `gemello1/484-vettoriale-modificabile` partendo da `origin/main`.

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
- **Messaggio di commit**: `Vettoriale modificabile (lettera 484, passo K): <cosa cambia>`.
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
7. **Le schermate committate**: l'uscita di `git ls-tree --name-only -r HEAD docs/prove/484/`. Una schermata che non è nel ramo non conta.

---

## COME SI ARRIVA AL BOX LINUX

Le misure che valgono sono quelle del box, con **Node 22**. Dal Windows usa l'alias ssh `immaginia-linux` (client di Git, `C:\Program Files\Git\usr\bin\ssh.exe`). Ogni comando `git` o `npm` gira come utente `immaginia`, con `umask 002`.

1. `ssh immaginia-linux "hostname && sudo -n -u immaginia node -v"` deve dire `v22.x`. Se no, **fermati**: non installare niente.
2. **La tua copia**: `/home/immaginia/workspace/gemello1-462`. All'inizio: `git fetch -q origin && git checkout -q -B gemello1/484-vettoriale-modificabile origin/main`. Dopo ogni push riallinea la copia al tuo ramo. Mai la copia principale `/home/immaginia/workspace/immaginia`.
3. **Comandi lunghi**: in sottofondo, con il log in `/home/immaginia/lavori/log-gemello1/` (`mkdir -p` se non c'è).
4. **Una build alla volta**, e con più memoria:
```bash
pgrep -f "next build" && echo "UN'ALTRA BUILD È IN CORSO: aspetta"
NODE_OPTIONS=--max-old-space-size=6144 nice -n 10 npm run -s build
npm run -s test:budgets
```

---

## PERCHÉ ESISTE QUESTA LETTERA

Il gruppo «aiuto AI» del pannello proprietà genera già un'illustrazione **vettoriale** (Recraft v3). È scritto anche l'inseritore fatto apposta per questa risposta, `editor-vettoriale.ts`, che la mette sul foglio in due modi:
- se la risposta è un **SVG**, lo carica con `loadSVGFromString` e le forme arrivano **modificabili**. È «l'unica differenza che si vede» rispetto a Kittl;
- se è un'**immagine**, inserisce la bitmap, e la parte «da immagine a vettoriale» (`use-vectorizza`) completa il lavoro.

**Ma nessuno importa l'inseritore**: zero importatori. Il vettoriale quindi non arriva modificabile.

## COSA C'È OGGI (misura del Cervello su `7b33b9a4`)
- `src/features/editor/components/properties/gruppo-aiuto-ai.tsx`, righe 107-205: lo stato `vettorialePending` (:110), la chiamata `postaAi<{ url?: string; message?: string }>("/api/vettoriale", …)` (:126) e il pulsante `data-testid="vettoriale-ai-action"` (:202).
- `src/features/editor/utils/editor-vettoriale.ts` (83 righe): `inserisciVettoriale` a `:63`, con gli aiuti di Fabric iniettabili. La prova è `tests/editor-vettoriale-150.test.ts`.

## COSA DEVI FARE
1. **Misura prima**: cosa restituisce davvero la rotta (`src/app/api/[[...route]]/vettoriale.ts`), e come `gruppo-aiuto-ai.tsx` inserisce oggi il risultato (righe 126-148).
2. **Il collegamento**: il risultato passa da `inserisciVettoriale`. L'inseritore si carica con `import()` al clic, così il pacchetto principale non cresce.
3. **Le prove** (`tests/vettoriale-modificabile-484.test.ts`):
   - con una risposta SVG l'oggetto inserito è un **gruppo di tracciati modificabili**;
   - con una risposta immagine si passa dalla bitmap.
4. **Prova di mutazione**, temporanea e non committata: salta l'inseritore → la prova diventa **rossa**.
5. **Dal vivo, senza spendere**: non chiamare la rotta vera, perché fal costa. Usa un SVG di prova servito in locale, oppure intercetta la risposta nel browser. Una schermata in `docs/prove/484/` con le forme selezionabili una per una.

## TERRITORIO: puoi toccare SOLO
- `src/features/editor/components/properties/gruppo-aiuto-ai.tsx`: solo il flusso del vettoriale (righe 107-205)
- `src/features/editor/utils/editor-vettoriale.ts`: solo se la forma della risposta vera lo richiede
- `tests/vettoriale-modificabile-484.test.ts` (nuovo) · `docs/prove/484/`

## DIVIETI SPECIFICI
- Non toccare `src/features/ai/api/*`, che è della lettera 453, né `route.ts`: che `/vettoriale` sia montata due volte lo sistema la 487.
- Nessuna chiamata a fal.

## CONDIZIONI DI ARRESTO
- La rotta restituisce solo immagini raster, mai un SVG → **fermati** e riporta: la metà «modificabile» non avrebbe senso.
- Il collegamento richiede `src/features/ai/api/*` → **fermati**.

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
