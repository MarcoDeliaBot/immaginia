# LETTERA 483: il preavviso di 30 giorni prima di un aumento si vede (voce 102)
**Gemello 1 · ramo nuovo `gemello1/483-preavviso-si-vede` · base: `origin/main` nel momento in cui la prendi · scritta dal Cervello il 29/9/2026**

> Questa lettera è **autoportante**: contiene da sola tutte le regole. Numeri di riga e misure sono quelli di `main` a `7b33b9a4`. Se main nel frattempo è andato avanti, ritrova ogni punto con `git grep` prima di toccarlo: vale il codice che trovi, non il numero scritto qui.

---

## BLOCCO DI REGOLE. È ripetuto apposta: non saltarlo.

**La base**
1. `git fetch -q origin && git rev-parse --short origin/main`: lo sha che esce è la tua base. Scrivilo in ricevuta.
2. Crea il ramo `gemello1/483-preavviso-si-vede` partendo da `origin/main`.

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
- **Messaggio di commit**: `Preavviso visibile (lettera 483, passo K): <cosa cambia>`.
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
7. **Le schermate committate**: l'uscita di `git ls-tree --name-only -r HEAD docs/prove/483/`. Una schermata che non è nel ramo non conta.

---

## COME SI ARRIVA AL BOX LINUX

Le misure che valgono sono quelle del box, con **Node 22**. Dal Windows usa l'alias ssh `immaginia-linux` (client di Git, `C:\Program Files\Git\usr\bin\ssh.exe`). Ogni comando `git` o `npm` gira come utente `immaginia`, con `umask 002`.

1. `ssh immaginia-linux "hostname && sudo -n -u immaginia node -v"` deve dire `v22.x`. Se no, **fermati**: non installare niente.
2. **La tua copia**: `/home/immaginia/workspace/gemello1-462`. All'inizio: `git fetch -q origin && git checkout -q -B gemello1/483-preavviso-si-vede origin/main`. Dopo ogni push riallinea la copia al tuo ramo. Mai la copia principale `/home/immaginia/workspace/immaginia`.
3. **Comandi lunghi**: in sottofondo, con il log in `/home/immaginia/lavori/log-gemello1/` (`mkdir -p` se non c'è).
4. **Una build alla volta**, e con più memoria:
```bash
pgrep -f "next build" && echo "UN'ALTRA BUILD È IN CORSO: aspetta"
NODE_OPTIONS=--max-old-space-size=6144 nice -n 10 npm run -s build
npm run -s test:budgets
```

---

## PERCHÉ ESISTE QUESTA LETTERA

Marco l'ha chiesto e il Cervello l'ha ritrovato l'8/8 rileggendo 638 messaggi: **ogni aumento di prezzo si annuncia 30 giorni prima**, in tre superfici: il checkout, `/account` e l'email.

Il calcolo esiste ed è provato. **Nessuna superficie lo mostra**: il criterio 102 è rosso, e il modulo ha un solo importatore.

## COSA C'È OGGI (misura del Cervello su `7b33b9a4`)
- `src/features/prezzi/preavviso.ts` esporta `PreavvisoAumento` (:19), `dataDelRincaro` (:51), `aumentoInArrivo` (:69), `preavvisoAumento` (:81) e `preavvisoDellaRiga` (:121). La prova è `tests/preavviso.test.ts`.
- `src/app/api/[[...route]]/subscriptions.ts:150-158` calcola già `preavviso = preavvisoDellaRiga(process.env, subscription, new Date(), prima)`.
- Le superfici: `src/app/(dashboard)/account/page.tsx` e `src/app/(marketing)/prezzi/page.tsx`.
- **I prezzi veri stanno in `src/features/prezzi/listino.ts`**: non si scrive mai un prezzo a mano.

## COSA DEVI FARE
1. **Segui il dato**: dove finisce `preavviso` nella risposta di `subscriptions.ts`, e chi la legge nel client.
2. **Il componente**: uno nuovo in `src/features/prezzi/`, per esempio `avviso-rincaro.tsx`. Mostra la **data** e il **prezzo nuovo**, presi dal preavviso e dal listino. Se non c'è preavviso, **non mostra niente**.
3. **`/account`**: monta il componente con una riga in `account/page.tsx`, vicino all'abbonamento.
4. **Il checkout**: il pagamento lo fa Stripe, che noi non disegniamo. Mostra quindi l'avviso su `/prezzi`, accanto al piano che sta per aumentare. Usa `aumentoInArrivo`. La pagina resta chiara, per la regola di Marco.
5. **L'email: NON si manda in questa lettera.** Scrivi `docs/PROPOSTA-483-email.md` con:
   - quale mittente esiste già nel progetto (nodemailer è installato);
   - chi manda il messaggio e quando: serve un lavoro programmato che oggi non c'è;
   - il testo proposto.

   Decide Marco.
6. **Le prove**: il componente mostra l'avviso con un preavviso finto, e non mostra niente senza.
7. **Dal vivo**: oggi le vendite sono chiuse e nessun aumento è in programma, quindi in produzione l'avviso resta invisibile, ed è giusto così. Per le schermate usa la simulazione che il modulo già permette (la data e l'ambiente entrano come parametri). Due schermate in `docs/prove/483/`: `/account` e `/prezzi` con l'avviso.

## TERRITORIO: puoi toccare SOLO
- `src/features/prezzi/`: solo i file nuovi dell'avviso. `preavviso.ts` e `listino.ts` **non si toccano**.
- `src/app/(dashboard)/account/page.tsx` e `src/app/(marketing)/prezzi/page.tsx`: solo la riga di montaggio
- `src/app/api/[[...route]]/subscriptions.ts`: solo se il campo `preavviso` non arriva al client, e solo per aggiungerlo alla risposta
- i dizionari: solo le chiavi dell'avviso
- `tests/avviso-rincaro-483.test.ts` (nuovo) · `docs/PROPOSTA-483-email.md` (nuovo) · `docs/prove/483/`

## DIVIETI SPECIFICI
- Nessun prezzo scritto a mano. Nessuna modifica alle regole dei prezzi.
- Nessuna email mandata.

## CONDIZIONI DI ARRESTO
- Per mostrare l'avviso serve cambiare il calcolo del preavviso o il listino → **fermati**.
- Il componente dell'abbonamento in `/account` è di un'altra lettera del giro (per esempio la 421, `quota-ai-card.tsx`) → monta il tuo accanto, **senza toccare il suo**.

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
