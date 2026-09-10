# LETTERA D'INCARICO 230 — il primo premio che si vede e si usa (voce 35, tranche 1; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la pagina pubblica promette «pacchetti di template sbloccati, elementi nuovi, un
  badge pubblico verificato» (`roadmap/page.tsx:670`). Gli XP e i 7 livelli ci sono; nessun livello
  sblocca niente: nel codice di Quest la parola «premio» non esiste (grep a zero su 8 file).
- **Cosa si fa**: un **pacchetto di 3 modelli Pro** che si apre a chiunque sia almeno **Creatore**
  (250 XP). Si vede nel pannello Modelli (etichetta «Premio») e sulla scheda Quest («prossimo premio»).
- **Chi**: Gemello 1, ramo `claude/230-premio-livello`, 2 commit.
- **Fatto quando**: un utente free a 300 XP apre i 3 modelli e li modifica; a 120 XP vede il
  lucchetto e il clic apre l'invito Pro. Provato in browser, sui pixel, 1440 e 390, due temi.
- **Non si tocca**: server, tabelle, `package.json`, registri. Le tabelle `premio_*` NON sono questa voce.

> Scritta dalla squadra di riserva del cervello di cantiere il 10/9/2026 su `origin/main` a
> `05fcc4ce3`. Voce 35 «Ricompense che si sentono», entrata in coda il 4/8 (ROADMAP riga 992):
> «XP, livelli e attestati verificabili ci sono dal 24/7; manca il **premio concreto** —
> pacchetti di modelli sbloccati, elementi nuovi, un contrassegno pubblico». DOVE-SIAMO:445 la
> dice 🟡 PARZIALE. Nessuna lettera e nessun ramo su origin la copre (ls-remote e `docs/` letti).
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin | grep -E "230|premio|ricompens"` → oggi zero rami. `docs/` non ha
  lettere sulla 35. Il changelog ✅ di ROADMAP parla di «premi» solo per gli inviti (30/7, 5/8).
- ⚠️ **Le tabelle `premio_codice/uso/evento/speso/sconto` sono i premi degli INVITI** (mesi
  regalati: `subscriptions.ts:284` importa `prenotaPremioAllaCassa` da `lib/server/premi`;
  `e2e/banco-tre-corse.ts:108-150` le crea). Non c'entrano con Quest. Non toccarle, non citarle.
- Se trovi un `sbloccatoDalLivello`, un `premi-livello.ts` o una chiave `templates.premio.*`:
  fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| XP e livelli sono puri, calcolati dalle metriche | `src/lib/quest.ts:70-77, 79-124` | `QUEST_LEVELS` 7 soglie: 0/100/250/500/900/1400/2000; `calculateQuest` non conosce premi |
| la rotta consegna `quest.xp`, `quest.level`, attestati | `src/app/api/[[...route]]/quest.ts:18-72` | `certificates` = attestati (V2, 24/7); nessun campo «premio» |
| la scheda Quest mostra livello, XP, barra, attestati | `src/app/(dashboard)/quest-panel.tsx:183-197, 389-413` | zero occorrenze di premio/sblocco (grep) |
| il livello già sblocca qualcosa lato server | `src/lib/server/portfolio-store.ts:208` | `getQuestLevelIndex(userId)` (`quest-metrics.ts:123`): il precedente c'è |
| il cancello Pro dei modelli è NEL BROWSER per i built-in | `src/features/editor/components/template-sidebar.tsx:164-167` | `if (template.isPro && shouldBlock) triggerPaywall()`; il JSON built-in è locale (`resolveJson`, r. 137) |
| i modelli Pro esistono | `src/features/editor/data/builtin-templates.ts` | `isPro: true` × **28** (grep -c) |
| gli oggetti di un modello Pro si bloccano per chi non è Pro | `src/features/editor/utils/elementi-pro.ts:1-40`, chiamato in `editor-file-io.ts:124` | `applicaVincoliPro(json, puoAprire, daTemplatePro)` |
| `shouldBlock` = non abbonato | `src/features/subscriptions/hooks/use-paywall.ts:36-49` | `isLoadingSubscription \|\| !dati?.active` |
| `schema.ts` non ha tabelle Quest | `src/db/schema.ts` | 55 `pgTable`, nessuna `quest_*` (anche `quest_notice` di `quest-notices.ts:22` è fuori schema) |
| la promessa pubblica | `src/app/(marketing)/roadmap/page.tsx:669-670` | «pacchetti di template sbloccati, elementi nuovi, un badge pubblico verificato» |

Il profilo pubblico mostra già gli attestati (`u/[handle]/profile-client.tsx:32`): il «badge
pubblico» è in parte lì. Il pezzo che manca del tutto è il **pacchetto sbloccato**: è la tranche 1.

## 2. La cura (cosa costruire, in ordine, con i nomi dei file)
1. `src/features/editor/utils/premi-livello.ts` (puro, zero import da `quest.ts` per non
   portare `en-quest` nel pacchetto dell'editor): `PACCHETTI_PREMIO = [{ id: "creatore",
   livello: "quest.level.creator", xpMinimo: 250, templateIds: [i primi 3 `isPro: true` di
   `builtin-templates.ts`, in ordine di file] }]` e `premioDelModello(templateId, xp)` →
   `null` | `{ pacchetto, sbloccato: xp >= xpMinimo }`. **D1 (da confermare da ZCode)**: 3 modelli,
   livello Creatore.
2. `src/features/editor/hooks/use-quest-xp.ts`: react-query su `GET /api/quest` (stesso idioma di
   `use-get-subscription`), restituisce `xp` (0 se 401 o errore: senza rete il premio non si finge).
3. `template-sidebar.tsx:164`: `const premio = premioDelModello(template.id, xp); if
   (template.isPro && shouldBlock && !premio?.sbloccato) { triggerPaywall(); return; }`.
   Sulla card (vicino alla corona, r. 276): pill `data-testid="template-premio"` con lucchetto e
   `t("templates.premio.bloccato", { livello })` oppure `t("templates.premio.sbloccato")`.
4. `editor-file-io.ts:124`: quando il modello entra per premio, `daTemplatePro = false`
   (altrimenti `applicaVincoliPro` blocca gli oggetti e il premio è finto). Leggi le righe 110-135
   e passa il flag dal chiamante, non da una variabile globale.
5. `quest-panel.tsx` sotto la barra (r. 197): una riga `data-testid="quest-premio"`:
   `t("quest.premio.prossimo", { livello, n })` se xp < 250, `t("quest.premio.tuo", { n })` se ≥.
6. Chiavi i18n (36 dizionari, tu informale): `templates.premio.bloccato` «Si sblocca al livello
   {livello}», `templates.premio.sbloccato` «Premio del tuo livello: è tuo», `quest.premio.prossimo`
   «Al livello {livello} sblocchi {n} modelli Pro», `quest.premio.tuo` «Hai sbloccato {n} modelli Pro».
   Il nome del livello è già tradotto (`quest.level.creator`): guarda dove vive in `it.ts`.

Fuori territorio: i modelli **remoti** (il server risponde 402 e non conosce il livello: è di
Gemello 2, tranche 2), «elementi nuovi», il badge sul profilo, qualunque tabella o migrazione
(tranche 1 = zero SQL), la pagina marketing (la frase alla r. 670 resta vera com'è).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/premi-livello-230.test.ts`: `premioDelModello` risponde `null` per un id
   fuori pacchetto, bloccato a 249, sbloccato a 250; i 3 id esistono in `BUILTIN_TEMPLATES` e sono
   `isPro: true`; `xpMinimo === QUEST_LEVELS.find(l => l.name === "quest.level.creator").xp`
   (la prova importa `quest.ts`, il modulo no: così la soglia non può divergere).
   **Controllo positivo**: cambia `xpMinimo` a 260 → la prova arrossisce.
2. **In browser** `e2e/test-premio-livello-230.mjs` (idioma: `apriEditorReale` di
   `e2e/editor-reale.mjs`; API finte come `test-quest-v2.mjs:12` e
   `smoke-animate.mjs:41` per `**/api/subscriptions/**` → `{ data: { active: false } }`):
   a) `/api/quest` → `xp: 300`: le 3 card portano «Premio del tuo livello», il clic carica il
   modello senza invito Pro, e un oggetto del foglio ha `lockMovementX !== true`;
   b) `/api/quest` → `xp: 120`: pill «Si sblocca al livello Creatore», il clic apre l'invito Pro
   (trova il `data-testid` del modale in `use-subscription-modal`), il foglio resta vuoto;
   c) `/api/quest` → 401: nessuna pill sbloccata. Schermate 1440 e 390, tema chiaro e scuro, del
   pannello Modelli e della scheda Quest. **Controllo positivo**: togli `!premio?.sbloccato` dalla
   riga 164 → il caso (a) arrossisce.
3. **Non regressione**: `npm run test:unit` (in particolare `elementi-pro-145-bis-badge`,
   `quest-v2`, `hero-templates`), `test-quest-v2.mjs`, `test-psd-pro-276.mjs` (la corona non cambia).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # 4 chiavi × 36
npm run test:budgets     # se il tetto gzip dell'editor si muove, estrai pigro: non si alza
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (1-2: cura + prove; 3-6: pill, scheda Quest, chiavi) con: le righe cambiate, l'esito
delle prove col numero e il controllo positivo, i cancelli con l'uscita, le 8 schermate, i 3 id
scelti. Condizioni di arresto: se `applicaVincoliPro` non può distinguere il premio dal Pro senza
toccare il server; se il tetto dell'editor sale e non scende con l'estrazione pigra; se scopri che
un modello remoto con lo stesso id sovrascrive `isPro` (r. 119) — fermati e scrivilo: l'arresto
con la misura è una consegna.
