# PROPOSTA VOCE 9 — SDK plugin e workflow n8n (tranche 0: misura, non costruisce)

*Gemello 1, 6/9/2026 — documento di sola lettura per la revisione. Nessuna funzione è stata costruita: questo file è l'unico contenuto del ramo `claude/307-sdk-plugin-n8n`.*

## CHE COSA HO TROVATO (le ricerche della lettera)

### 1. `n8n/template-factory.json` e `scripts/build-n8n-workflow.mjs` — ESISTONO, e non sono abbozzi

La sonda della lettera («non li ho letti») underestimava la metà n8n. Misura di oggi:

| File | Righe | Che cosa è |
|---|---|---|
| `src/features/templates/n8n-payload.ts` | 137 | Il modulo **puro** che valida un «seme» e costruisce il JSON Fabric (`controllaSeme`, `fabricDelSeme`, `corpoIngest`); con unitari in `tests/n8n-payload.test.ts` |
| `scripts/build-n8n-workflow.mjs` | 178 | Il **generatore**: estrae le funzioni del modulo (spogliandole dei tipi) e le infila nel nodo «Code» del workflow; con `--check` non scrive ed esce 1 se il JSON committato diverge |
| `n8n/template-factory.json` | 115 | Il workflow **generato** (trigger manuale → semi → nodo Code → HTTP POST) |
| `tests/n8n-codice-eseguibile.test.ts` | — | Prova che il codice dentro il nodo è JavaScript eseguibile |

Il cancello esiste già in `package.json`: `"test:n8n-workflow": "node scripts/build-n8n-workflow.mjs --check"` (voce 261 e precedenti, 4/8). La filosofia del giro è scritta nell'intestazione del payload: la stessa cosa in due posti si separa, sempre — quindi il codice che n8n esegue non si scrive a mano, si genera dal modulo provato.

### 2. La rotta `/ingest` — ESISTE dal 22/7

`POST /api/templates/ingest` in `src/app/api/[[...route]]/templates.ts:67`: autenticazione `x-admin-key` (setup) o superuser, schema Zod, miniatura validata via `@/lib/miniatura` (voce 193), `JSON.parse` di controllo, `upsertByName` (il ritento di n8n non lascia doppioni). L'intestazione del file la chiama per nome: «trend → prompt → JSON → ingest».

C'è un **secondo precedente** di connettore esterno che la lettera non chiedeva ma conta: la rotta **MCP** (`mcp.ts`) con token personali (`mcp.token.create`) — il progetto ha già una superficie macchina autenticata che non è né sessione né admin-key.

### 3. «Sandbox» e «plugin» in senso tecnico — l'SDK è territorio vuoto, ma il manifesto no

- **Zero** `vm2`, **zero** `isolated-vm` in tutto il repo.
- I `Worker` che ci sono (`ocr-engine`, `transformers-runtime`, `magic-layers`, `pdf-import`, `product-analytics`) sono web worker **di casa** per lavori pesanti — isolano il lavoro, non codice di terze parti.
- `src/features/editor/plugins/` esiste: **4 file, 1.018 righe**, ma è il **manifesto dichiarativo interno** dell'editor (`EDITOR_PLUGIN_MANIFEST`, ~40 strumenti: rail, pannelli, ordine DOM, `requiresSelection`, `?strumento=` deep link, pannello «App» come ingresso unico per le funzioni nuove) con il suo contratto e2e (`test-editor-plugin-contract.ts`). Nessuna parola «sandbox»/«permessi», nessun codice eseguibile esterno: come dice la prova rossa del criterio, «il manifesto dei plugin è interno, senza confini di sicurezza».

**Verdetto della misura**: il criterio voce-9 oggi è ROSSO con metà n8n **CHIUSA** (fabbrica + generatore + ingest) e metà SDK **APERTA**. La voce non è «due cose da costruire»: è *una cosa da far girare* e *una cosa da disegnare*.

---

## PROPOSTA A — il giro n8n: dalla giuntura alla fabbrica vera

**Cosa c'è**: la porta (`/ingest`), il corriere (il workflow generato), il pacco (il modulo provato). **Cosa manca**: il giro non ha mai girato da capo a fondo su un n8n vero — il workflow ha solo due semi a mano, e la gamba «trend → prompt» non esiste (oggi i semi sono scritti nel nodo).

**Tranche A1 — il giro vivo (0,5–1 giorno)**
Far girare `template-factory.json` su un'istanza n8n reale che punta a uno staging: `IMMAGINIA_URL` + `IMMAGINIA_ADMIN_KEY` negli env di n8n, due semi, verifica di `upsertByName` (si rigira due volte, in galleria restano 2 template, non 4) e della miniatura. Eventuale trigger da manuale a cron. Consegna: prove + la frizione trovata (se c'è).

**Tranche A2 — la gamba AI (1–2 giorni)**
Un nodo che produce i semi: trend/giada del giorno → prompt → un LLM (OpenRouter, già chiave di casa) → `SemeTemplate` JSON → **lo stesso** `controllaSeme` del modulo puro scarta ciò che non torna. Il nodo Code continua a essere **generato** dal modulo — la gamba AI vive in un nodo HTTP separato del workflow, non nel codice generato, così il cancello `--check` resta vero.

**Costo totale metà n8n: 1,5–3 giorni.** Rischio basso: tutto l'impalcato è provato; i rischi sono operativi (env, rete, chiave), non di codice.

---

## PROPOSTA B — l'SDK plugin: prima i permessi, poi il vetro

La domanda da chiudere *prima* di scrivere codice: **che cosa è un «plugin» per Immaginia?** Il progetto oggi ha una sola specie di estensione, le **App** (il pannello `apps-sidebar`, dichiarato nell'head del manifesto come l'ultimo ingresso che la barra si prende). Propongo due livelli, distinti e separabili:

### B1 — Permessi dichiarate per le App interne *(tranche 1 immediata — 1–2 giorni)*

Le App di oggi sono prime-party, girano nel nostro bundle e non serve isolamento: serve **conto**. Ogni voce del manifesto (o del catalogo App) dichiara le proprie capacità, nello stile che il repo già usa per `lento: "oggetto" | "pannello"`:

```ts
permessi?: ("progetto:lettura" | "progetto:scrittura" | "rete:ai" | "rete:esterna")[]
```

Una guardia unica (`richiediPermesso(app, "rete:ai")`) diventa l'unico posto dove le azioni costose passano: quota per App, feature-flag, e la possibilità di spegnere un'App senza cercarne i chiamanti. È in linea col manifesto esistente (dichiarativo, provato dal contratto e2e) e **chiude la metà SDK del criterio con contenuto vero, non con una parola**: le permessi dichiarate nel manifesto sono il primo pezzo dell'SDK che la voce chiede.

### B2 — Sandbox per codice di terze parti *(tranche 2 — 4–6 giorni, solo se c'è un cliente)*

Se un giorno un codice che non scriviamo noi deve girare nel browser, il meccanismo che propongo è **Web Worker + RPC a messaggi tipizzati**, non vm2/iframe:

- **Perché Worker**: è l'unico isolamento reale nel browser supportato dalla piattaforma — niente DOM, niente fabric, niente `localStorage`; il plugin vede solo ciò che l'host gli passa per messaggio (`structuredClone`, quindi per copia: nessun riferimento condiviso). vm2 è morto (non mantenuto dal 2023, CVE gravissime) e lato server non servirebbe comunque: i plugin dell'editor vivono nel client. Un iframe con `postMessage` servirebbe solo per plugin **con UI propria** — un secondo livello che non mi sento di promettere.
- **Il confine è il manifesto**: `permessi: { "progetto:lettura", "progetto:scrittura", "rete:example.com" }`. Le chiamate di rete del plugin **non partono mai dal Worker**: passano da un proxy server-side che applica la permesso e la quota — il Worker non vede `fetch`.
- **Ciclo di vita**: caricamento da URL verificato, timeout per messaggio, `terminate()` a freno, un solo undo per transazione (la lezione di `editor-decompose`).
- **Cosa vede il plugin**: comandi tipizzati del progetto (leggi/scrivi oggetti), mai la tela fabric — la stessa lezione dell'SDK dei comandi che l'editor ha già (`executeCommand` con journal).

### B3 — Manifesto del plugin (comune a B1/B2)

`id`, `versione`, `permessi[]`, `entrypoint` (URL per B2, voce di catalogo per B1), `richiedeSelezione?` — le stesse parole del manifesto esistente, così un'app interna di oggi e un plugin esterno di domani si leggono allo stesso modo.

---

## STIME E ORDINE

| Pezzo | Costo | Rischio |
|---|---|---|
| A1 — giro n8n vivo | 0,5–1 g | basso (operativo) |
| A2 — gamba AI di n8n | 1–2 g | basso |
| B1 — permessi delle App | 1–2 g | basso |
| B2 — sandbox Worker | 4–6 g | medio (è SDK vero) |

**Ordine consigliato: A1 → B1 → A2, e B2 solo con un uso reale davanti.** A1 costa meno di una giornata e trasforma la metà «chiusa sul carta» in un giro dimostrabile; B1 è il pezzo d'SDK che serve **comunque** (le App crescono, la voce 261 li ha già fatti entrare in giro) e chiude la metà aperta del criterio con sostanza; A2 è valore ma dipende da chi spinge i trend; B2 è l'unica voce grossa e senza un terzo sviluppo che chieda ingresso sarebbe ingegneria per il gusto — il manifesto B1 lascia la porta aperta senza pagare il vetro prima del tempo.

*Zero righe di codice di funzione sono state scritte in questo giro, come da lettera.*
