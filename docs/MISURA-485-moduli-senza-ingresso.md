# MISURA 485 — sei moduli scritti, provati e mai montati: montare, tenere o togliere (tranche 0)

**1/10/2026** · voce del giro «moduli senza ingresso» · lettera 485 · ramo
`gemello1/485-moduli-senza-ingresso` su `origin/main` = **`706b8af0`**.

**Questa misura non scrive codice.** Verifica prima la premessa, poi guarda
ogni modulo per come sta oggi e dice UNA raccomandazione per ognuno. Le
decisioni per Marco stanno in coda, in un elenco solo.

## 0 · La premessa, verificata (1/10/2026, su `706b8af0`)

«0 importatori in `src/`, 1 prova ciascuno»: **confermato** per i cinque
moduli nominati — `grep -rl <nome> src` fuori dal file stesso restituisce
vuoto per `plugin-runtime`, `n8n-payload`, `planner-product-offer`,
`unita-stampa`, `musa-simulazione`. I «due banchi di render 3D» sono in
realtà **quattro file** che formano una famiglia chiusa
(`banco-render-3d.ts` + `-archivio` + `-esito` + `-strada`: i tre primi
importano solo il primo e fra loro), con una prova
(`tests/render-3d-qualita.test.ts`) e un **consumatore esterno**:
`scripts/banco-render-3d.ts`, che li cita 15 volte — vedi §6.
Le prove, una a uno: `plugin-isolamento-a2.test.ts`
(`plugin-permessi-401.test.ts` prova la porta A1, non il runtime: non lo
importa), `n8n-payload.test.ts` (più `n8n-codice-eseguibile.test.ts`),
`planner-product-offer.test.ts`, `unita-stampa.test.ts`,
`musa-simulazione.test.ts`, `render-3d-qualita.test.ts`.

**Nessuno di questi moduli pesa sull'apertura dell'editor**: senza
importatori non stanno nel grafo di nessun bundle. Il loro costo oggi è solo
manutenzione (typecheck, lettura, il rischio che marciscano).

---

## 1 · `src/features/editor/plugins/plugin-runtime.ts` — 153 righe

**Cosa fa.** L'isolamento d'esecuzione dei plugin (voce 9, tranche A2):
`creaContestoPlugin` (:95) costruisce il contesto congelato che espone solo i
gesti dichiarati dal manifesto, e `eseguiPlugin` (:150) esegue il plugin
passandogli SOLO quel contesto. Tre confini: scrittura senza scope ferma al
cancello A1, rete senza scope `network`/`rotte` non passa (:77
`GestoreRete`), e il contesto non espone editor, tela, fabric né `window`.
La testa del file (:1-30) dichiara anche l'ONESTÀ: il confinamento è
capability-based nel medesimo regno JS — i globali restano raggiungibili a un
codice ostile; quello si chiude con un regno separato o un worker (decizione
di tranche A3).

**Chi dovrebbe usarlo.** L'ESERCITORE dei plugin: qualunque superficie monti
un plugin dal manifesto (`src/features/editor/plugins/editor-plugin-manifest.ts`)
e lo esegua via `eseguiPlugin`. Oggi quella superficie non esiste: il
manifesto c'è, l'esecutore no.

**Doppione?** No: l'unica via di applicazione effetti è `text-effects` e le
fabbriche di forme; niente altro costruisce contesti congelati.

**Costo di montaggio.** Il montaggio NON è una riga: è la superficie host
(pannello o registro plugin che esegua i manifesti), che è il lavoro della
voce 9 stessa — stima 200-400 righe nuove in file nuovi. Peso: il runtime è
piccolo e senza dipendenze pesanti; caricato con `import()` al gesto
(cfr. `unita-misura`/`misura-fisica`), zero impatto sull'apertura.

**Raccomandazione: TENERE.** È il pezzo A2 di una famiglia a tranche che
main sta costruendo (A1 è fusa e provata da `plugin-permessi-401.test.ts`);
cancellarlo butterebbe il pezzo centrale provato e rimanderebbe il lavoro
indietro. Montarlo OGGI senza superficie host significherebbe inventare la
superficie, che non è questa tranche.

---

## 2 · `src/features/templates/n8n-payload.ts` — 137 righe

**Cosa fa.** Il corpo della richiesta alla fabbrica di template:
`controllaSeme` (:57), `fabricDelSeme` (:80) e `corpoIngest` (:127) costruiscono
il JSON Fabric valido (con `MISURA_MIN`/`MISURA_MAX` a :30-31) che
`POST /api/templates/ingest` si aspetta — il ricevitore esiste ed è vivo:
`src/app/api/[[...route]]/templates.ts:2` («FABBRICA TEMPLATE (22/7) — POST
/api/templates/ingest»).

**Chi lo usa (la notizia che cambia il verdetto).** NON è un orfano in senso
streto: `scripts/build-n8n-workflow.mjs:22` legge QUESTO file (`SORGENTE =
resolve(root, "src/features/templates/n8n-payload.ts")`) e lo **incolla**
dentro il workflow n8n generato (lo script genera il nodo Code dal modulo, e
il file generato porta l'impronta «GENERATO da scripts/build-n8n-workflow.mjs
a partire da src/features/templates/n8n-payload.ts — non modificare a mano»,
:111). Il consumatore è fuori da `src/` — per questo il censimento del 23/9
lo vide orfano. La metà esterna della condotta (l'istanza n8n su macchina di
Marco) oggi non chiama: il giro è montato e muto.

**Doppione?** No: il file è la fonte; il workflow generato è la copia
dichiarata, rigenerabile.

**Costo di montaggio.** Zero lato app: il modulo vive nel workflow n8n, mai
nei bundle del browser né nel server (il ricevitore fa parsing suo). Toglierlo
romperebbe il generatore.

**Raccomandazione: TENERE.** È il contratto provato di una condotta montata
il cui lato esterno è spento. La sua sorte segue quella della condotta, non
questa tranche.

---

## 3 · `src/features/planner/planner-product-offer.ts` — 48 righe

**Cosa fa.** Il contratto dell'offerta del planner come prodotto autonomo:
`plannerStandaloneOffer(plan)` (:22) risponde sempre `status: "planned"`,
`canClaimNow: false` (:3-20) — **rifiuta apposta** di inventare prezzo,
percentuale o accesso prima che SKU e termini esistano. Il tipo
`PlannerStandaloneOffer` è la promessa che quando l'SKU c'è, la superficie lo
dice senza riscrivere le regole.

**Chi dovrebbe usarlo.** La superficie commerciale del planner:
`planner-commerce-panel.tsx` (il pannello di commercio del planner) o il
punto di `planner-entitlements.ts` che decide cosa l'utente può rivendicare —
lì l'offerta «planned» diventerebbe una scheda «arriverà», e da qualche giorno
fisso la scritta vera.

**Doppione?** No: `planner-entitlements.ts` decide i limiti del piano ATTUALE;
questo modulo parla del prodotto FUTURO. Due domande diverse.

**Costo di montaggio.** Una scheda nel pannello di commercio: ~50-100 righe
in un file nuovo (il pannello è già lì). Peso: il planner viaggia nei suoi
chunk — caricato a richiesta, zero sull'apertura dell'editor.

**Raccomandazione: TENERE.** Il modulo è l'anti-invenzione: esiste per non
far nascere l'offerta prima dei termini. Montarlo oggi significherebbe
promettere un prodotto che non ha SKU. La sua ora arriva quando Marco decide
l'SKU — allora il montaggio è una riga e un contenuto.

---

## 4 · `src/lib/unita-stampa.ts` — 55 righe — **È IL DOPPIONE**

**Cosa fa.** La parte pura della modalità stampa (voce 267): le costanti
(`PX_PER_POLlice`:15, `MM_PER_POLlice`:17, `PX_PER_MM`:20), i tipi
(`UnitaStampa`:22), le conversioni (`daPixel`:30, `aPixel`:37, `converti`:44)
e il bleed (`bleedInPx`:51).

**Il doppione, mostrato.** La stessa costante vive DUE volte, con due nomi:

| | orfana | viva |
| --- | --- | --- |
| file | `src/lib/unita-stampa.ts:20` | `src/lib/unita-misura.ts:25` |
| costante | `PX_PER_MM = PX_PER_POLlice / MM_PER_POLlice` | `PX_PER_MM = PX_PER_IN / 25.4` |
| valore | 96/25,4 | 96/25,4 — **identico** |
| chi la importa | **nessuno** | `editor.tsx:105` (il bordo di taglio :353-355), `resize-formati.tsx:21`, `resize-sidebar.tsx:27` |

E le conversioni: le conversioni STAMPA vive sono
`src/lib/server/misura-fisica.ts` (`pixelDaFisico`:33, `fisicoDaPixel`:51,
unità px/mm/cm/in AL DPI DEL PROGETTO), usate da
`pannello-scarica.tsx:33` e :439-460 («scarica-fisico»). La divisione dei
compiti è scritta nel vivo: `misura-fisica.ts:4` — «`src/lib/unita-misura.ts`
risponde alla domanda dello SCHERMO (le sue …)». Nella divisione non c'è posto
per una terza via a 96 px fisse con lo stesso nome di costante: il bordo di
taglio vivo fa `mm * PX_PER_MM` in linea (editor.tsx:353), che è il corpo di
`bleedInPx` riscritto.

**Chi dovrebbe usarlo.** Nessuno, ormai: la voce 288/184 (fusa) ha portato le
conversioni fisiche nei pannelli passando da `misura-fisica`, e lo schermo
passa da `unita-misura`.

**Costo di montaggio.** Non si monta: si TOGLIE (modulo + la sua prova
`tests/unita-stampa.test.ts`, che prova il doppione). L'unica parte non
duplicata è `bleedInPx` — e il vivo lo riscrive in linea; se un domani
servisse come funzione, il posto è `unita-misura.ts` (una riga), non
l'orfana.

**Prova che nessuno lo carica per nome:** `grep -rl "unita-stampa" src e2e
scripts` → **vuoto**; `grep "PX_PER_MM"` in src trova solo
`unita-misura.ts:25` e i suoi importatori; nessun `import()` di stringa lo
cita.

**Raccomandazione: TOGLIERE.** In una lettera sua (questa tranche è solo
documento): cancellare `src/lib/unita-stampa.ts` e
`tests/unita-stampa.test.ts`, e portare nella ricevuta la coppia
`unita-misura`/`misura-fisica` come la via viva.

---

## 5 · `src/lib/musa-simulazione.ts` — 530 righe

**Cosa fa.** La calibrazione dei guardrail di Musa v2 (il punteggio del feed)
SU DATI SIMULATI riproducibili: il valore vero di un progetto lo decide la
simulazione, i segnali osservabili ne derivano con rumore e confondente
(autori popolari raccolgono impression a prescindere), e così si misura
l'unica cosa che i like veri non dicono — quanto un braccio fa emergere ciò
che merita. La testa del file (:1-22) porta la regola scritta: «una soglia
scelta a mano e chiamata "calibrata" è peggio del non averla».

**Chi dovrebbe usarlo.** È lo strumento che LEGGE le soglie vive e dice se si
possono toccare: le soglie vivono in `src/lib/social-ranking.ts:21`
(`MUSA_V2_GUARDRAILS`, usato a :116 e :210 dal punteggio vero del feed). Il
giro di lavoro è: toccare un guardrail → girare la simulazione → leggere il
verdetto. Nessuna superficie lo monta: è un strumento di misura, come un banco.

**Doppione?** No: `musa-v2.test.ts` prova il punteggio vivo; la simulazione
misura le SOGLIE di quel punteggio. Strumento e soggetto.

**Costo di montaggio.** Non si monta mai nell'app: 530 righe che NON stanno
in nessun bundle (zero importatori). Il costo oggi è solo lettura.

**Raccomandazione: TENERE.** È l'unico modo scritto nel deposito di non
sbagliare una soglia del feed. La lettera stessa lo prevede: è il caso
«strumento di ricerca».

---

## 6 · I banchi del render 3D (voce 110) — quattro file, una famiglia

`src/lib/banco-render-3d.ts` (le scene, i semi, i criteri, gli assi) +
`-archivio.ts` + `-esito.ts` + `-strada.ts`: la parte fissa e riproducibile
del banco di prova del preset «Render 3D» — **le stesse scene, gli stessi
semi, gli stessi criteri** a ogni corsa, perché «mi sembra peggiorato» non è
una misura (testa del file, :1-12). Chi genera è uno script fuori da src:
`scripts/banco-render-3d.ts` (li cita 15 volte); chi giudica è
`tests/render-3d-qualita.test.ts`. Nessuna superficie li monta, e nessuna lo
deve: sono il metro, non il prodotto (il preset render-3d nella barra è un
altro file, vivo e non toccato da questa misura).

**Doppione?** No: la produzione non ha copia di scene/semi/criteri — senza il
banco non esisterebbero affatto.

**Costo di montaggio.** Zero nell'app (fuori da ogni grafo); la corsa gira
via script con le chiavi digeneratione vere, che la lettera vieta (soldi
veri) — un'altra ragione per cui non è una superficie.

**Raccomandazione: TENERE.** È l'unico modo scritto nel deposito di
accorgersi di un peggioramento del preset quando cambiano modello, fornitore,
passi o suggerimento di stile. Strumento di misura, la categoria «strumento
di ricerca o di prova» della lettera.

---

## 7 · Le decisioni che servono da Marco

1. **`unita-stampa.ts` — autorizzare la CANCELLAZIONE** (modulo + prova) in
   una lettera esecutiva. È il doppione misurato di `unita-misura.ts` +
   `misura-fisica.ts` (§4): stessa costante, stesso valore, zero importatori.
2. **`plugin-runtime.ts` — decidere QUANDO** la voce 9 monta la superficie
   host che lo esegua (tranche A3 o successiva). Finché non c'è, il runtime
   resta in piedi e provato (TENERE).
3. **`planner-product-offer.ts` — decidere SE** il planner autonomo è un
   prodotto vero (SKU e termini). Sì → una lettera monta la scheda nel
   pannello di commercio (~50-100 righe). No → resta il contratto onesto che
   dice «planned» (TENERE).
4. **`n8n-payload.ts` e i banchi (render 3D, Musa)** — nessuna decisione
   richiesta: TENERE tutti e tre. Cambierebbe verdict solo se Marco
   decretesse lo smontaggio della condotta n8n (il modulo segue la condotta).
