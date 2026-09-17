# MISURA 415 — LA PROVA SOCIALE CHE ESISTE GIAÌ (E QUELLA CHE NON C'È)
*Tranche 0 (lettera 415, 16/9). Zero codice. Ramo `gemello2/415-misura-prova-sociale`, main `2deb813c`.*

---

## 0. La premessa della lettera, confermata

Cercato «prova sociale», «social-proof», «testimonial» e «vetrina» in
`src/app/(marketing)` e `src/features/marketing`: **zero risultati**. Le uniche
occurrence di «vetrina» sono commenti CSS sulle pagine di confronto. Non è fatta
male: non c'è.

**E l'arresto non scatta**: parecchi numeri veri sono **calcolati dai dati** —
la tabella è al §1.

---

## 1. I NUMERI VERI E VERIFICABILI — la tavola

| Numero | Valore oggi | Dove sta | Calcolato o scritto a mano |
|---|---|---|---|
| Template modificabili incorporati | **54** | `builtin-templates.ts` (lunghezza di `BUILTIN_TEMPLATES`) | **Calcolato** — prova `tests/catalogo-141b.test.ts` lo fissa; con la fusione di `gemello2/413` sale a 214 senza toccare niente |
| Lingue del prodotto | **37 dizionari principali** su disco | `ls src/lib/i18n/*.ts` (fuori en-*, chiavi, index, extra) | **Calcolato** — il gate dei muro (blocco-quota-259) già li conta per le sue chiavi |
| Operazioni AI a consumo | **13** | `OPERAZIONI_CARE` (`quota.ts:47+`, lunghezza dell'array) | **Calcolato** |
| Coppie tipografiche pronte | **108** | `FONT_PAIRINGS` (`font-pairings.ts`, lunghezza; catalogo Admin-governato voce 264) | **Calcolato** |
| Formati di esportazione | **9** (PNG, PNG trasparente, JPG, WebP, GIF, SVG, PDF, PSD, PPTX) | il pannello Esporta (`pannello-scarica.tsx`) + `File JSON` | **Calcolato** contando le voci del pannello |
| Formati di lavoro del foglio | **4** | `FORMATI` (`generatore-layout.ts:21`) | **Calcolato** |
| Icone nella libreria | «12k+» | `shape-sidebar.tsx:986,1022` — la stringa è **letterale** | **Scritto a mano** (le librerie sono Tabler/Bootstrap/Material via react-icons, MIT/Apache: il numero *potrebbe* essere derivato al build, oggi non lo è) |
| Utenti registrati | **2** (uno Ultra) | database di produzione (ricevuta `2deb813c`) | Calcolato lì, ma **non pubblicabile**: v. §4 |
| La vetrina dei modelli | esiste | `(marketing)/modelli/page.tsx:24` — ISR 300 s, «la vetrina si aggiorna coi nuovi template» | Calcolato: rende il catalogo, non testo a mano |

## 2. LA REGOLA DELL'ERRORE GIÀ FATTO — come la applico

«Centinaia di modelli» scritto quando erano decine è stato corretto: su un
prodotto il cui argomento è l'onestà, il numero gonfiato costa anche i numeri
veri. Quindi: **ogni numero della tavola sopra è letto dalla fonte** (lunghezza
di un array, conteggio di file, contenuto del pannello) e nessuno è una frase
scritta a mano — tranne le icone, dove la stringa «12k+» è letterale e va
dichiarata per quello che è (o derivata al build prima di mostrarla).

## 3. LE TRE FORME POSSIBILI DI PROVA SOCIALE (senza clienti paganti)

**A — «I numeri che si possono contare».** Una sezione di numeri CALCOLATI dai
dati sorgente, resi al build o a richiesta: 54 template oggi (214 con la
141-B), 37 lingue, 13 operazioni AI, 9 formati d'uscita, 108 coppie
tipografiche. Richiede: un modulo dati che calcoli i contatori dalle fonti +
un gate che li tenga legati (se il catalogo scende, la pagina scende). Rischio:
da sola è prova debole — dice cosa c'è, non se è buono.

**B — «L'onestà come vetrina».** Il prodotto ha già cose che i concorrenti non
mostrano: la roadmap pubblica con i difetti aperti, la scheda dei costi reali
della beta, la pagina di confronto con le date di verifica. Richiede: cura
editoriale. Rischio: pattern raro nel mercato — chi non lo capisce legge
«problemi»; e i concorrenti leggono tutto.

**C — «Le radici aperte».** Le licenze dichiarate delle librerie (Tabler,
Bootstrap Icons MIT; Material Apache), gli export in formati aperti (JSON,
SVG), il progetto che documenta i propri pesi e tetti. Richiede: igiene delle
licenze già fatta. Rischio: nessuno tecnico; è prova di sostanza, non di
popolarità.

## 4. COSA NON POSSIAMO DIRE OGGI SENZA MENTIRE

- Quanti utenti, quanti clienti, quante «aziende si fidano di noi».
- Nessuna testimonianza, recensione, citazione, valutazione a stelle.
- «Centinaia di modelli» (oggi 54; 214 solo dopo la fusione della 141-B).
- «Il migliore / più veloce / più completo» senza la misura che lo dimostri.
- Uptime, prestazioni, statistiche d'uso: non misurate in pagina.
- «Provato da professionisti», «amato dai creativi»: senza nome e without
  consenso, è la testimonianza inventata che la lettera vieta.

## 5. PROPOSTA DI LAVORO CHIUSO — una sessione, i file che toccherebbe

1. **`src/features/marketing/numeri-veri.ts`** (nuovo): calcola i contatori
   dalle fonti (importa il catalogo, conta i dizionari è lavoro di build —
   per le lingue si cita il conteggio dei file gestito dal gate esistente),
   e li espone come lista `{numero, etichetta, fonte}` — ognuno con la sua
   provenienza scritta accanto.
2. **La sezione «I numeri sono veri» sulla landing** (il file della sezione
   che già esiste) o su `/prezzi`: quattro-cinque contatori, ognuno cliccabile
   verso la fonte (la pagina modelli per i template, la lista lingue, il
   pannello AI).
3. **`tests/numeri-veri.test.ts`** (nuovo): il gate che lega ogni numero alla
   sua fonte — cambia il catalogo senza aggiornare la pagina → rossa; sparisce
   una lingua → rossa.

**Cosa serve prima da Marco**: l'OK a mostrare pubblicamente i numeri di
prodotto in questo modo (la forma A) e quale delle tre forme (o quale
combinazione) vuole come primo passo.

---

*Tranche 0 — zero righe di prodotto toccate. Il ramo porta solo questo
documento.*
