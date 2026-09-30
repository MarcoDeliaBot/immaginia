# POSTILLA DEL CERVELLO ALLA LETTERA 343: «Le migliori» portata al main di oggi
**Si esegue INSIEME alla LETTERA 343 (`docs/LETTERA-343-le-migliori-del-creatore.md`): dove si toccano vale questa postilla.**
**Gemello 2 · ramo nuovo `gemello2/343-le-migliori` · base: `origin/main` nel momento in cui la prendi · scritta dal Cervello il 29/9/2026**

> Questa lettera è **autoportante**: contiene da sola tutte le regole. Numeri di riga e misure sono quelli di `main` a `7b33b9a4`. Se main nel frattempo è andato avanti, ritrova ogni punto con `git grep` prima di toccarlo: vale il codice che trovi, non il numero scritto qui.

---

## BLOCCO DI REGOLE. È ripetuto apposta: non saltarlo.

**La base**
1. `git fetch -q origin && git rev-parse --short origin/main`: lo sha che esce è la tua base. Scrivilo in ricevuta.
2. Controlla che la **450** e la **453** siano fuse in main: `for n in 450 453; do echo "$n: $(git log --format=%s origin/main | grep -c -E "^Fusione.*LETTERA $n\b")"; done` deve dare **1 o più per tutte e due**. Se una è a 0: **non creare il ramo**, scrivi a Marco «343 in attesa di 450/453» e passa alla lettera successiva.
3. Crea il ramo `gemello2/343-le-migliori` partendo da `origin/main`.

**Passo 0, sempre, prima di scrivere una riga.** Sul box Linux (sezione più sotto): build fresca della base, poi `npm run -s test:budgets` e `npm run -s test:unit`. Salva i due log. Le righe `FAIL` della base sono il tuo punto di partenza: alla fine non ne deve comparire **nessuna nuova**. Poi rifai tu le misure di «COSA C'È OGGI»: se una non torna, **fermati** e riporta.

**Push e main**
- Il push del TUO ramo è **OBBLIGATORIO**: è così che consegni.
- È **VIETATO** fare `push`, `merge` o `commit` diretto su `main`.

**Divieti permanenti.** Non aprire, non modificare e non creare file dentro:
`criteri/` · `scripts/tabellone-criteri.mjs` · `docs/TABELLONE.md` · `ROADMAP.md` · `docs/STATO.html` · `docs/DOVE-SIAMO.md` · `scripts/check-roadmap-consistency.mjs` · `scripts/genera-lista.mjs` · `package.json`.
Il registro lo scrivono i cervelli dopo la fusione. Tu **segnali**, non scrivi.

**Altre regole**
- **Schema del database**: questa lettera ha **una** migrazione, quella descritta sotto. Nessun'altra.
- **Regola di Marco del 3/9**: le pagine di marketing restano **sempre chiare**.
- **Commit**: solo i file del tuo territorio, nominati uno per uno. **Mai `git add -A`**, mai `git add .`.
- **Messaggio di commit**: `Le migliori (lettera 343, passo K): <cosa cambia>`.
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
7. **Le schermate committate**: l'uscita di `git ls-tree --name-only -r HEAD docs/prove/343/`. Una schermata che non è nel ramo non conta.

---

## COME SI ARRIVA AL BOX LINUX

Le misure che valgono sono quelle del box, con **Node 22**. Dal Windows usa l'alias ssh `immaginia-linux` (client di Git, `C:\Program Files\Git\usr\bin\ssh.exe`). Ogni comando `git` o `npm` gira come utente `immaginia`, con `umask 002`.

1. `ssh immaginia-linux "hostname && sudo -n -u immaginia node -v"` deve dire `v22.x`. Se no, **fermati**: non installare niente.
2. **La tua copia**: `/home/immaginia/workspace/gemello2-461`. All'inizio: `git fetch -q origin && git checkout -q -B gemello2/343-le-migliori origin/main`. Dopo ogni push riallinea la copia al tuo ramo. Mai la copia principale `/home/immaginia/workspace/immaginia`.
3. **Comandi lunghi**: in sottofondo, con il log in `/home/immaginia/lavori/log-gemello2/` (`mkdir -p` se non c'è).
4. **Una build alla volta**, e con più memoria:
```bash
pgrep -f "next build" && echo "UN'ALTRA BUILD È IN CORSO: aspetta"
NODE_OPTIONS=--max-old-space-size=6144 nice -n 10 npm run -s build
npm run -s test:budgets
```

---

## CHE COSA È QUESTA POSTILLA

La **LETTERA 343** è su main dal 12/9 (`docs/LETTERA-343-le-migliori-del-creatore.md`) e non è mai partita. Il modello l'ha deciso Marco:
- **Marco segna** le immagini migliori dalla console Admin delle generazioni;
- la gallery «Le migliori», in `/genera-immagini`, le mostra **col loro prompt accanto**;
- gli utenti guardano: non votano.

Prima leggi la 343 per intero. Questa postilla la aggiorna al main di oggi: **dove le due si toccano, vale la postilla**.

## LE CORREZIONI ALLA 343

**1. La migrazione non è la 0013.**
- Oggi main arriva alla `0021`. La 424 prende la 0022; la 450, la 452 e la 454 prendono le successive.
- Usa **il primo numero libero in `drizzle/` su origin/main nel momento in cui prendi la lettera**. Alla fusione ZCode lo rinumera, se serve.
- Segui il modello di `drizzle/0011_rimozione_raccolta.sql`, che aggiunge colonne alla stessa tabella: `ALTER TABLE "immagine_generata" ADD COLUMN IF NOT EXISTS …`.
- Lo snapshot è una copia del precedente con id nuovi, e il journal va aggiornato.
- **Zero `admin-migrations.ts`**, come dice la 343.

**2. La privacy: qui la postilla stringe.**

Oggi i termini dicono agli utenti (`src/features/legal/legal-testi.ts:279`): «Ci dai soltanto la licenza limitata, non esclusiva e revocabile che serve a conservarli, elaborarli e **mostrarteli** per farti funzionare il servizio».

Mostrare a tutti l'immagine e il prompt di un altro utente **è fuori da quella licenza**. Quindi, in questa consegna:
- il segno si mette **solo** sulle generazioni fatte da un account superuser, cioè quelle di Marco;
- sulla generazione di un altro utente la rotta risponde **403** con `reason: "non-tua"`, e nella console il bottone **non compare**;
- la gallery mostra **solo** immagine, prompt e data. Mai l'id, il nome o l'email di chi l'ha generata;
- un'immagine tolta dalla raccolta (`rimossaIl` pieno) non compare mai.

Aprire il segno alle immagini degli utenti vuol dire cambiare i termini o chiedere il consenso. È **una decisione di Marco**, non di questa lettera.

**3. La rotta pubblica non va in `ai.ts`**, perché è territorio della 450.
- Crea un file nuovo, `src/app/api/[[...route]]/le-migliori.ts`, con una `GET` pubblica.
- In `route.ts` aggiungi **una riga sola**, quella che la monta accanto alle altre.
- Al massimo 48 immagini, le ultime segnate per prime.

**4. Il segno.**
- `POST /api/admin/generazioni/:id/migliore` per segnare, e il suo contrario per togliere, dentro `admin-generazioni.ts`.
- Il cancello del superuser usa lo stesso schema di `admin.ts:778`: 401 con `reason: "not-superuser"`.
- Non duplicare la logica dei piani.

**5. La gallery.**
- È un file nuovo accanto a `genera-client.tsx`, caricato con `next/dynamic`: così il peso della pagina cresce al massimo di 300 B.
- In `genera-client.tsx` scrivi solo le righe che la montano.

**6. Le schermate.**
- `/genera-immagini` è una pagina di marketing: per la regola di Marco del 3/9 **resta chiara**.
- Quindi schermate a 1440 e a 390, **solo col tema chiaro**. La 343 chiedeva giorno e notte, ma vale questa postilla.
- In più la console Admin col bottone, a 1440.

**7. La consegna** è il push del ramo più la ricevuta. La Pull Request si apre solo se la chiede ZCode.

## TERRITORIO (sostituisce quello della 343)
- `src/db/schema.ts`: le due colonne su `immagineGenerata`, e nient'altro.
- La migrazione nuova in `drizzle/`, con snapshot e journal.
- `admin-generazioni.ts` e `src/app/admin/generazioni/vista.tsx`.
- `le-migliori.ts`, nuovo, e in `route.ts` la riga che lo monta.
- Il file nuovo della gallery, e in `genera-client.tsx` le righe che la montano.
- I pezzi di dizionario delle chiavi nuove.
- Le prove.

## PROVE ATTESE
**La rotta del segno:**
- senza sessione → 401;
- admin non superuser → 401 `not-superuser`;
- superuser sull'immagine di un altro utente → **403 `non-tua`**;
- superuser sulla propria → 200, con `miglioreIl` e `miglioreDa` scritti;
- il contrario toglie tutti e due i campi.

**La rotta pubblica:**
- restituisce solo le immagini segnate e non rimosse;
- nella risposta **non esiste** nessun campo con l'id, il nome o l'email dell'autore. La prova lo controlla chiave per chiave.

**La gallery:**
- vuota, mostra la frase onesta;
- con tre immagini segnate, ne mostra tre, ognuna col suo prompt.

**Il resto:**
- la migrazione gira due volte di fila senza errori (`IF NOT EXISTS`);
- le chiavi nuove sono in tutte le lingue della loro famiglia, e i controlli del dizionario sono verdi.

## CONDIZIONI DI ARRESTO
- La 450 o la 453 non è in main → non partire (vedi «La base», in alto).
- Il server non riesce a riconoscere il superuser senza toccare `admin-auth.ts` o i piani → **fermati** e riporta.
- Anche con `next/dynamic` la gallery supera i +300 B → **fermati** e riporta il numero.
- Serve toccare `ai.ts` o `immagini-generate.ts` → **fermati**: sono della 450.

---

## IL GIRO UFFICIALE, alla fine, sullo sha finale

Sul box: build, `npm run test:budgets`, `npm run test:unit`, `npm run typecheck`, `npm run lint`.
**Atteso**: nessuna riga `FAIL` nuova rispetto alla base; nelle prove unitarie, **0 falliti**, oppure esattamente gli stessi della base, elencati per nome.

## TERRENO DI ALTRI: file del giro assegnati ad altre lettere

| Lettera | File |
| --- | --- |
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
| 497 | i 10 file della voce 42 (`footer.tsx`, `watermark-panel.tsx`, `layers-sidebar.tsx`, `styles-sidebar.tsx`, `table-render.ts`, `watermark.ts`, `rulers.tsx`, `settings-sidebar.tsx`, `object-id.ts`, `fx-filters.ts`), `src/types/fabric-proprieta.d.ts`, la riga `as any` in `check-quality-budgets.mjs` |

Se il tuo territorio nomina un file che compare anche qui, tocca **solo** le righe che il tuo territorio ti assegna.
