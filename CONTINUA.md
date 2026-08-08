# CONTINUA.md — Stato del progetto Immaginia (per riprendere il lavoro)

> Aggiornato: 3 agosto 2026 (roadmap 2026.08.03-103). Questo file È la memoria
> del progetto. (La riga era ferma alla `-83` per quattro release: adesso c'è
> un controllo automatico che la lega alla versione di ROADMAP.md.)
> Chi riprende (umano o AI) legga questo prima di toccare qualsiasi cosa.
> NOVITÀ 17/7: l'app è in INGLESE nativo con switch lingua in
> Impostazioni (motore src/lib/i18n) — le stringhe UI nuove vanno
> aggiunte in en.ts e in tutti gli altri 31 dizionari, MAI hardcoded.
> ⚠️ **AGGIORNATA IL 7/8 (voce 32).** `en.ts` non contiene più tutte le chiavi:
> sei gruppi sono usciti in `en-<gruppo>.ts` (accesso, account, social,
> dashboard, collaborazione, bacheche). Gli altri 31 dizionari le devono avere
> **tutte** lo stesso — quello non cambia, ed è quel che regge le traduzioni —
> ma se la chiave nuova appartiene a una superficie già estratta va nel SUO
> file, non in `en.ts`, e la superficie deve chiamare
> `registraDizionarioExtra`. Il controllo in `check-quality-budgets.mjs` lo
> pretende, e `e2e/smoke-i18n-estratti.mjs` apre in browser ogni superficie
> estratta per verificare che non compaia una chiave grezza al posto del testo.

---

## 8 agosto 2026 (decimo blocco) - il lancio commerciale, blocco 3: un risolutore solo

«Chi ha diritto a cosa» aveva **quattro** risposte, non tre come diceva la
voce L3: `puoUsareIlPro`, `pianoDi`, `haPro` in `spazio.ts` e `usePaywall`.
`usePaywall` è a posto — legge i permessi dal server e non li ricalcola, con
tanto di commento che spiega perché. Le altre due divergevano, e **nello stesso
modo**: leggevano da sole la riga `subscription`, quindi ignoravano

- un piano **assegnato dal pannello**, cioè una decisione che una persona ha
  preso e scritto nel registro;
- l'**allowlist del proprietario** — Marco con 500 MB sul suo prodotto.

Conseguenza concreta: chi avesse ricevuto il Pro a mano si vedeva rifiutare i
modelli riservati, **senza un errore da nessuna parte**.

Adesso la fonte è una sola, `pianoDi`. E la differenza fra «cosa può aprire» e
«quanti gigabyte gli spettano» non è più una funzione separata: è una **regola
dichiarata**, `pianoPagante()` in `piani.ts`, che toglie **solo** la beta. Il
verso non è cambiato — un modello regalato è marketing, cento gigabyte regalati
sono una bolletta — è cambiato che sia scritta in un posto solo, pura, con i
suoi unitari e senza database. `haPro` non esiste più, e un cancello impedisce
che torni.

### ⚠️ Due sessioni hanno chiuso la voce 84 nella stessa ora

È il fatto più importante di questo blocco, e non è tecnico. Mentre lavoravo,
l'altra sessione ha spinto «voce 84 chiusa: 500 MB gratis, 25 GB Pro, 100 GB
Ultra — cablati». Stessa voce, stesso file, decisioni diverse. Cosa ho tenuto e
cosa ho corretto, e perché:

**Tenuto: i 25 GB del Pro.** La loro motivazione ha i numeri sotto — R2 a
0,015 $/GB, il 5% del ricavo netto, e il vincolo vero che è l'AI (dieci volte lo
spazio). È una decisione commerciale con un conto, non un'opinione: ribaltarla
sarebbe stato arroganza. Ho fatto l'opposto — l'ho **propagata** in
`listino.ts`, che era rimasto a 5.000 MB.

**Tenuta: la loro firma `spazioDelPiano(piano: string)`.** La mia era tipizzata
`Piano`, che il compilatore controlla meglio; la loro è larga apposta, con un
commento che lo argomenta, e tutti i chiamanti passano un piano già risolto. Il
guadagno della mia era piccolo e il costo di scavalcare una scelta motivata è
alto.

**Corretto, perché era un difetto: lo spazio passava da `pianoDi`.** Quel
risolutore, a beta aperta, risponde «ultra» a **chiunque**: significa 100 GB di
quota per ogni iscritto, cioè esattamente la bolletta che il commento di quel
file vieta di regalare. Era vivo su `main` e quindi online, perché Vercel
pubblica anche quando i controlli sono in corso. Corretto con
`pianoPerLeQuote`.

**Corretto: il listino canonico e la pagina si contraddicevano.** `prezzi.ts`
diceva 25 GB, `listino.ts` — la sorgente unica creata col blocco 1 — diceva
5.000 MB. Due verità sullo stesso numero: è la **forma esatta** del difetto che
la voce 84 era, ricreata mentre la si chiudeva.

**Corretto: l'indice e il dettaglio della roadmap si contraddicevano.** Il
dettaglio dava la 84 per chiusa, l'indice la teneva rossa in posizione 2. È la
divergenza fra le due tabelle già vista il 7/8. Chiusa in tutte e due, con la
numerazione rimessa consecutiva (75 posizioni su 76 si sono spostate di uno).

### ⚠️ E un cancello che passava per il motivo sbagliato — mio

Il controllo nuovo «`haPro` non è tornata» diceva verde, e **non poteva dire
altro**: la regex conteneva due caratteri **backspace** (0x08) al posto di
`\b`. `/⌫haPro⌫/` non combacia con niente, quindi il controllo era morto e
verde insieme. La causa è l'heredoc di Python nella shell, che mangia gli
escape — è una trappola già scritta in memoria, e ci sono ricascato dentro lo
stesso commit in cui stavo scrivendo un cancello contro le regressioni.

Trovato guardando i caratteri col `cat -A`, non rileggendo il codice: sullo
schermo `\b` e un backspace si somigliano abbastanza. Poi ho passato **tutti e
21 i file toccati stasera** al setaccio dei caratteri di controllo: gli altri
sono puliti. Due backspace restano in `CONTINUA.md`, in una voce vecchia che
racconta questa identica trappola — non li ho toccati, sono parte del racconto.

Dopo la correzione il cancello è stato **collaudato**: rimesso `haPro` come
codice → rosso; tolto → verde. Prima non lo era, ed è per questo che è passato.

### Il legame che mancava, e che si è dimostrato subito utile

`quota.ts` finisce in un pacchetto del browser, quindi non può importare
`listino.ts` (un import simile è già costato 1.245 byte misurati). A tenere
insieme i tre posti — listino, brand kit, spazio — c'è una prova che li importa
tutti.

⚠️ **E la prima stesura era troppo debole**: chiedeva di consegnare *almeno*
quanto promesso. Con 25 GB nel codice e 5 GB nel listino sarebbe stata **verde**
— cieca proprio al caso che l'ha resa necessaria. Adesso pretende
l'uguaglianza, con la conversione fra MB decimali del listino e MiB del codice
scritta esplicitamente.

### Cosa NON è chiuso

Il client non sa ancora **quale** dei tre piani ha: `usePaywall` conosce solo
«attivo / non attivo». Serve al blocco 4 per la schermata di passaggio a un
piano superiore, e va aggiunto lì, non qui.

---

## 8 agosto 2026 (nono blocco) - il lancio commerciale, blocco 2: `/prezzi` rifatta

Marco aveva segnalato tre cose: «*manca sia il footer che il header. Attenzione:
manca anche l'Ultra*». Ce n'era una quarta che nessuno aveva chiesto e che vale
più delle altre tre: **non c'era modo di scegliere fra mese e anno**. L'annuale
era una riga di testo sotto il prezzo mensile, cioè la si leggeva dopo aver già
deciso.

**Il selettore non ha JavaScript, ed è la decisione centrale.** Sono due
`<Link>` a `?periodo=mensile|annuale`, il server legge il parametro e rende la
pagina già col prezzo giusto. Cosa si compra con questa scelta:

- la scelta **sopravvive alla registrazione**, perché sta nell'indirizzo e non
  in uno stato React che il giro di autenticazione azzera — è la richiesta
  esplicita del mandato;
- un link si può **mandare a qualcuno** già sul periodo di cui si parla;
- tastiera e lettori di schermo funzionano senza scrivere una riga di `role` o
  di gestione delle frecce: sono link, e i link il browser li sa già annunciare;
- **nessun listino passa dal browser** — un selettore in JavaScript avrebbe
  dovuto spedire al client entrambe le fasce per poterle alternare.

Il costo è una navigazione al clic, morbida grazie a `scroll={false}`: nessuna
ricarica e nessun salto in cima, che è il vincolo scritto nel mandato.

**Zero cifre nel JSX.** Ogni numero viene da `listino.ts` (blocco 1). Il
contrassegno «in arrivo» e l'avviso «oggi non si può comprare nulla» si derivano
ancora da `PIANI_A_PAGAMENTO_ATTIVI`. Durante la beta la vetrina mostra il
**listino pieno**, non quello promozionale: «restano 500 posti» su una porta
chiusa è un conto alla rovescia su niente.

### ⚠️ Tre difetti trovati misurando, non ragionando

**1. La pagina sporgeva di 9px a 320.** Non l'avrei indovinato: il colpevole è
il `white-space: nowrap` di `.btn` nel sistema condiviso, che sull'etichetta
«Entra nella beta — è gratis» chiede **257px** non spezzabili. E dentro una
griglia **il minimo di UN elemento detta la colonna di TUTTI**: la scheda
gratuita, che si stringerebbe a 214px, veniva trascinata a 289. Corretto
lasciando andare a capo i pulsanti a tutta larghezza dentro le schede — **non**
accorciando l'etichetta, perché «è gratis» è la parte che dice che il clic non
apre un pagamento.

**2. `/prezzi` non era nell'elenco del controllo di accessibilità.** Il
controllo con axe esiste da tempo e guarda dieci rotte: la pagina su cui si
decide di pagare non era fra quelle, né prima né dopo la riscrittura. È di nuovo
«**un gate vede solo dove lo si punta**», come `/video` fuori dalla sitemap il
27/7. Appena aggiunta, ha bocciato subito: il link del periodo non scelto usava
`var(--muted)`, calibrato sul bianco della pagina, mentre il fondo lì è la pista
della pillola — **4,06:1**, sotto il minimo di 4,5. Rossa su desktop e su
telefono, verde dopo aver scurito il colore.

**3. La prova esistente conteneva la mina che il suo stesso commento
descriveva.** `smoke-prezzi-invito.mjs` pretendeva «7,90» e «79» scritti a mano,
mentre venti righe più sotto un commento spiegava — per il contrassegno — che
un test che nomina un solo stato «diventa rosso il giorno in cui si gira
`PIANI_A_PAGAMENTO_ATTIVI`, cioè nel momento peggiore». Le due righe dei prezzi
avevano esattamente quel difetto. Adesso verificano l'**invariante**: la coppia
mostrata è una fascia del listino, ed è quella coerente con lo stato della
pagina. Collaudata su sei casi, fra cui **il difetto vero del paywall** (5,90 al
mese e 79 all'anno insieme) e il controllo positivo con due stringhe vuote.

### Cosa c'è nella pagina

Intestazione e piè di pagina condivisi · briciole di pane (visibili e
`BreadcrumbList`) · selettore con l'**annuale preselezionato** e il badge «2 mesi
gratis» · **tre** schede · tre garanzie (disdetta, progetti tuoi, IVA inclusa) ·
tabella di confronto a undici righe che **su telefono smette di essere una
tabella** e diventa schede impilate, ognuna con il nome della sua colonna ·
confronto con Canva · codici sconto e passaparola · sette domande in
`<details>` nativi · invito finale. Le domande sono anche `FAQPage`, e
`mainEntity` legge **lo stesso array** che rende i `<details>`: non possono
divergere.

### Misurato in browser

320 · 375 · 414 · 768 · 1280: nessuno scorrimento orizzontale, telaio presente,
tre schede visibili, comandi tutti ≥44px, tabella impilata sotto i 780px e
tabella vera sopra. Il selettore cambia davvero il numero grande (79 € → 7,90 €)
e un `?periodo=` scritto a caso torna all'annuale invece di rompere.
Accessibilità: 0 violazioni serie o critiche su desktop e telefono. SEO: nessun
problema. `npm run check` a 0.

### Due cose che restano, e non sono mie da chiudere qui

- **Il pulsante «Inizia gratis» dell'intestazione è alto 40px**, sotto i 44
  raccomandati. Sta nel telaio condiviso, quindi è su **ogni** pagina di
  marketing: cambiarlo è un intervento sul sistema, non su questa pagina, e va
  fatto guardando tutte le pagine insieme.
- **La tabella promette 100 GB all'Ultra** e `quota.ts` conosce due soli livelli
  (voce 84). La promessa era già nel listino e l'Ultra non è acquistabile, quindi
  oggi non danneggia nessuno — ma **è un blocco del blocco 3**, non un dettaglio.

---

## 8 agosto 2026 (undicesimo blocco) - voce 32: altri tre gruppi fuori da `en.ts`

Marco: «poi procedi con la 32 se nessuno la sta portando avanti». **Verificato
prima di partire**: l'ultimo commit su `src/lib/i18n/` era di stamattina (voce
82, già chiusa), nessuna modifica in sospeso, e l'altra sessione era su prezzi
e quote. Nessuno ci stava lavorando.

### Misurato prima di toccare

`en.ts` era a **36.670 byte**, 668 chiavi, 36 gruppi. Di questi, **23 gruppi
per 17.691 byte l'editor non li mostra mai** — e `en.ts` è il dizionario di
riserva **sincrono**, quindi lo scarica *ogni* pagina.

⚠️ La voce diceva «restano 37.891 byte»: il numero vero oggi è **17.691**. La
differenza l'ha già tolta la voce 82, e la riga non era stata aggiornata.

### Tre gruppi scelti, e perché proprio quei tre

Fuori **brand** (33 chiavi), **todo** (22) e **gallery** (18): **4.558 byte**.
Sono i tre che hanno una superficie sola e **una pagina dove guardarli** —
`/dev/brand-kit-preview`, `/dev/dashboard-preview`, `/gallery`.

**Scartati, con la ragione scritta**: `quest` è il più grosso (3.841 B) ma
costruisce le chiavi **a runtime** in `lib/quest.ts`, quindi una ricerca
letterale non le troverebbe e l'estrazione lascerebbe chiavi grezze in giro;
`np` perché il dialogo che lo usa potrebbe viaggiare con l'editor; `review`
perché **la navbar dell'editor ne usa due**.

### Il gate ha trovato quello che avevo mancato

`gallery` non era registrato da `design-grid.tsx` e da `messages/page.tsx` —
due superfici che mostrano quelle stringhe **fuori** da `/gallery`. Il
controllo «chi usa un gruppo lo registra» è diventato rosso e le ha nominate.
Senza, lì sarebbero comparse le chiavi grezze.

E la prova in browser ha trovato l'altro mezzo passo falso: il gruppo si chiama
**`brand`**, dal prefisso delle chiavi, non `brandkit` dal nome del file.

### I numeri, e i tetti che scendono con loro

| | prima | dopo |
|---|---|---|
| `en.ts` | 36.670 | **32.112** |
| peso totale (raw) | 1.679.518 | **1.676.136** |
| peso totale (gzip) | 508.323 | **507.261** |
| dashboard | 750.002 | **747.593** |

I tre tetti sono stati **abbassati** con i numeri — è il criterio scritto nella
voce: «la prova non è che compila, è che il numero scenda e che il tetto scenda
con lui».

⚠️ **E il gzip torna a 508.000**, cioè dove stava prima del rialzo di stamattina
per la mesh: quel rialzo, deciso da Marco, è **ripagato nella stessa giornata**.

**Verifiche**: typecheck e lint puliti · unitari 2150/2150 · `smoke-i18n-estratti`
tutti i controlli passati · gruppo social **30 su 30** · budget verdi.

**La voce 32 resta aperta**: restano ~13.000 byte in venti gruppi piccoli, più
`quest` che vuole un lavoro suo.

## 8 agosto 2026 (decimo blocco) - voce 83: il bianco che tornava nero, spiegato

Marco: «*mi stai riproponendo questa voce, anche se io sono sicuro che è già
sistemata! Sistemala*».

⚠️ **La sua diagnosi andava verificata, non applicata** (regola 15) — e la
verifica dice che **non era sistemata**: il difetto si riproduce ancora, e in
quattro gesti.

### Riprodotto PRIMA di correggere

| passo | sullo schermo | ricordato |
|---|---|---|
| testo nero + ombra | `#000000` | `#000000` |
| **si sceglie il bianco** | `#ffffff` | `#000000` ← resta il vecchio |
| **si cambia effetto** | **`#000000`** | `#000000` |

Il bianco torna nero. Ed è il sintomo del 3/8, alla lettera.

### La causa: una riga che leggeva nell'ordine sbagliato

`baseFill()` leggeva `effectBaseFill` **prima** del colore attuale. Quel campo
nasce per ricordare il colore quando il riempimento smette di essere un colore
— con «contorno» diventa `transparent`, con una texture un motivo — ma **una
volta scritto vinceva per sempre**, anche dopo che l'utente aveva scelto un
altro colore. Adesso vince il colore **attuale**, e il ricordo serve solo
quando il riempimento non è leggibile come colore.

⚠️ **«Senza che nessuno lo tocchi» si spiega**: non serve toccare il testo,
basta una qualunque azione che riapplichi l'effetto. E il valore **salvato**
era già quello vecchio — quindi anche riaprendo il progetto.

### ⚠️ Quello che NON è spiegato, e resta scritto

**Il ritardo di mezz'ora.** Nel codice non esiste nessun lavoro programmato:
questo meccanismo non produce un'attesa, produce il sintomo. Se il difetto
dovesse ripresentarsi **con** questa correzione dentro, il colpevole è un altro
e si cerca in `/admin` → attività, azione `project.save.conflitto`.

Prova permanente nella suite, **collaudata**: col difetto dentro è rossa.

**Verifiche**: typecheck e lint puliti · unitari 2150/2150 · prova in browser
38 controlli · gruppo editor 32 su 32.

## 8 agosto 2026 (nono blocco) - voce 62 CHIUSA: mesh e rise

Marco: «procedi con mesh e rise». Sono gli ultimi due pezzi, e **la voce 62 si
chiude**.

### Rise: la quinta forma

La scritta sale da sinistra a destra, e sale **accelerando** — una retta
inclinata darebbe solo un testo storto, che è un'altra cosa. Il tracciato parte
piatto e si alza verso la fine. Costo: una riga nella funzione che già
costruisce le altre quattro forme.

### Mesh: l'unica che cambia il DISEGNO della lettera

È di natura diversa da tutto il resto della voce. Le forme su tracciato
spostano e ruotano i glifi, ma il loro disegno resta quello del carattere; qui
il disegno stesso si deforma — «Bombata» alza le lettere al centro,
«Prospettiva» le degrada da sinistra a destra.

⚠️ **Perché NON si leggono i contorni del font.** La strada da manuale sarebbe
estrarre i tracciati dei glifi e piegarne i punti: vuole una libreria che sappia
leggere i font, cioè **centinaia di kilobyte** su un editor che aveva appena
alzato un tetto di 5.000 byte. Qui si deforma il **rendering**: la scritta si
disegna una volta su una tela di servizio e si ricopia a **strisce verticali**,
ognuna con la sua altezza. Stessa deformazione, costo quasi nullo.

⚠️ **Il limite, scritto invece di lasciarlo scoprire**: essendo una
deformazione del disegno e non dei contorni, ai forti ingrandimenti i bordi
sono quelli della tela di servizio. A dimensioni normali, su schermo e in
stampa, non si distingue; su un poster ingrandito dieci volte sì. La mesh «da
manuale» resta un motore a sé, e non viene spacciata per fatta.

⚠️ La mesh è entrata in `needsUncachedRender` con le ombre: la deformazione
cresce **oltre** il riquadro che Fabric ritaglia per la cache, e senza sarebbe
uscita tagliata.

### La prova misura l'ALTEZZA dell'inchiostro

Una mesh deforma, quindi la scritta occupa più righe di pixel: **30 → 45** con
«Bombata», e **45 → 30** togliendola. Un controllo su «l'oggetto ha una mesh?»
sarebbe stato verde anche se il disegno non fosse cambiato di un pixel — ed è
il difetto già visto due volte oggi.

**Verifiche**: typecheck e lint puliti · unitari verdi · prova in browser **35
controlli** · gruppo editor **32 su 32**, zero flaky · budget verdi ·
guardate con gli occhi alla risoluzione vera (non dallo screenshot del foglio,
che è a zoom ridotto — la lezione del blocco precedente).

## 8 agosto 2026 (ottavo blocco) - voce 62: la texture dentro le lettere

Marco: «procedi con la texture dentro le lettere».

**Il motivo si GENERA, non si carica.** Kittl mette immagini dentro i glifi;
un'immagine però va scaricata, pesa nel progetto e va servita da qualche parte.
Qui il motivo si disegna da codice su un quadratino che poi si ripete: quattro
motivi — righe, punti, quadri, grana — a **zero byte** nel pacchetto e zero
rete. E si adatta al colore del testo invece di combatterlo, perché il colore
del tratto è quello della scritta scurito.

⚠️ **La grana è REGOLARE, non casuale**: `Math.random()` darebbe un disturbo
diverso a ogni ridisegno, cioè un testo che «formicola» mentre lo si sposta.
Il motivo dipende solo dalla posizione.

### Due difetti trovati dalla prova, non dal ragionamento

**1. Togliendo la texture si perdeva il colore.** Appena il riempimento diventa
un motivo, `fill` non è più una stringa: alla chiamata dopo, la funzione che
legge il colore vero non sapeva più leggerlo e ripiegava sul predefinito. Il
testo arancione tornava **viola scuro**. Adesso il colore si ricorda *prima* di
sostituire il riempimento.

**2. L'immagine del motivo finiva dentro OGNI salvataggio.** Un `Pattern` di
Fabric si serializza come immagine in chiaro: dieci scritte sarebbero state
decine di kilobyte in ogni progetto, che viaggiano a ogni apertura **e a ogni
salvataggio automatico**. Adesso `toObject` rimette il colore al posto del
motivo, e all'apertura il motivo si ridisegna da `textTexture` — che è una
parola. Stessa scelta del tracciato delle forme: ciò che si sa ricalcolare non
si conserva. La prova lo pretende: `data:image/png` non deve comparire nel
progetto salvato.

### ⚠️ E una diagnosi mia che era viziata dalla misura

Guardando gli screenshot la texture sembrava «rumore», e ho cambiato i
parametri per farla scalare col corpo del testo. Poi ho controllato: **il
canvas dell'editor era a zoom 0.41**, quindi lo screenshot mostrava il motivo
due volte e mezzo più fitto del vero. Esportando l'oggetto alla sua risoluzione
naturale — come esce in stampa — le righe erano pulite **già prima**.

La scala **resta** perché è giusta lo stesso (su un testo piccolo un motivo
grande sarebbe illeggibile), ma la ragione per cui l'ho scritta era sbagliata,
e resta scritto: uno screenshot del foglio non è la resa del lavoro. Per
guardare un effetto si esporta l'oggetto, non si fotografa lo schermo.

### ⚠️ Un tetto è stato alzato, ed è una decisione di Marco

«Peso totale per aprire l'editor (raw)» da **1.676.000 a 1.681.000**: la
texture pesa **2.196 byte** misurati.

**Che cosa è stato provato prima**, perché la regola 18 dice di pagare il posto
invece di alzare il tetto: il disegno dei motivi è uscito in
`text-texture-motivi.ts` e arriva con `import()` (chi non usa la texture non lo
scarica), e il codice è stato compattato. **Il gzip è rientrato** — 507.958 su
508.000 — **il raw no**, e la ragione sta nella natura del numero: `rawTot`
somma **tutti** i chunk, compresi quelli differiti. Su quel budget il
caricamento pigro non toglie un byte, sposta solo **quando** lo si paga.

Portati i numeri a Marco, che ha scelto il rialzo dichiarato. L'argomento: in
rete viaggia il **gzip**, e lì la texture costa ~700 byte e rientra nel tetto
di sempre. Il rialzo è scritto per esteso accanto alla riga del gate — un
numero cambiato in silenzio è proprio ciò che quel commento vieta.

**Verifiche**: typecheck e lint puliti · unitari **2118/2118** · prova in
browser **31 controlli** · budget verdi.

## 8 agosto 2026 (settimo blocco) - voce 62: le ombre a blocco e 3D

Marco: «procedi con le ombre a blocco e 3D».

**Perché erano economiche, come avevo scritto**: il meccanismo esisteva già per
«eco» e «glitch» — `_render` è sovrascritto una volta sola sul prototipo di
`Textbox`, e disegna copie sfalsate prima dell'originale. Le due ombre nuove
sono la stessa idea con altri numeri: **una** copia per il blocco, **sedici**
molto ravvicinate per il 3D — ed è la vicinanza che rende la parete continua
invece di una scaletta.

⚠️ **`fabric.Shadow` non serviva e non poteva bastare**: sfoca o non sfoca, ma
resta **una copia sola**. Un'estrusione ne vuole molte, e questa è la ragione
per cui l'effetto non passa dalla proprietà `shadow` dell'oggetto.

⚠️ **Il riempimento si cambia e si rimette dentro un `finally`.** `_render`
legge `this.fill` mentre disegna: è l'unico punto in cui si può colorare
l'ombra senza toccare l'oggetto per davvero. Se qualcosa lanciasse a metà, il
testo resterebbe del colore dell'ombra — quindi il ripristino non sta in fondo
alla funzione, sta in un `finally`.

⚠️ **Etichette non tradotte: «Block» e «3D».** Come Lift, Neon, Splice e
Glitch, che erano già così: sono nomi propri di effetti tipografici. Due chiavi
nuove sarebbero costate trentadue dizionari per due parole che nessuno
tradurrebbe.

### La prova conta l'INCHIOSTRO, non una proprietà

Un'ombra fatta di copie disegnate non compare da nessuna parte
nell'oggetto: chiedere «ha un'ombra?» darebbe **falso** mentre lo schermo la
mostra, e viceversa un giorno potrebbe dare vero senza che si veda niente. La
prova conta i pixel scuri sul canvas:

| | pixel scuri |
|---|---|
| senza effetto | 1206 |
| **Block** | **1929** |
| **3D** | **2876** |
| tornati a «Nessuno» | 1175 |

Il terzo controllo è quello che chiude il giro: un effetto che non si toglie è
una trappola, come lo sfondo bloccato senza «togli la foto» (voce 84).

⚠️ E i due effetti sono entrati in `needsUncachedRender`, insieme a eco e
glitch: disegnano **fuori** dal riquadro che Fabric ritaglia per la cache.
Dimenticarli lì non darebbe un errore — darebbe un'ombra tagliata a metà, che
si nota solo guardando.

**Guardato anche con gli occhi**, non solo contato: «POSTER» in arancione con
l'estrusione scura in basso a destra, parete piena e continua.

**Verifiche**: typecheck e lint puliti · unitari 2111/2111 · prova in browser
**26 controlli** · budget verdi, tetto non toccato.

## 8 agosto 2026 (sesto blocco) - voce 62: le forme del testo, e due difetti vecchi che stavano sotto

Marco: «vai, parti dalla voce 62».

**La voce NON si chiude, e va detto subito.** Kittl ha arch, wave, rise, flag,
cerchio, distorsione e mesh; ombre drop, line, **block** e **3D**; texture
dentro le lettere. Qui sono arrivate le **forme** — arco (che c'era), onda,
bandiera, cerchio. Ombre a blocco, 3D, texture e mesh restano.

### Le forme: quattro al prezzo di una

Fabric sa già disporre il testo lungo un tracciato, ed è il meccanismo che
l'arco usava dal #57. Cambiare forma vuol dire cambiare **una stringa di
path**, non scrivere un motore di deformazione. `pathDellaForma()` è una
funzione **pura** — larghezza e intensità in, stringa fuori — quindi il pezzo
dove i conti sbagliano si prova senza browser.

⚠️ **Quello che NON fa, invece di lasciarlo scoprire**: i glifi restano nella
loro forma e si dispongono lungo la linea, ruotando. Kittl deforma anche il
disegno della lettera (mesh). Non è stato finto.

### ⚠️ E SOTTO C'ERANO DUE DIFETTI VIVI DAL #57, tutti e due in produzione

Sono usciti perché la voce 62 pretende che «un effetto applicato si riapra e si
modifichi», quindi le prove sono andate a guardare proprio lì.

**1. Un progetto con un testo curvo NON SI RIAPRIVA.** Misurato col controllo
positivo accanto: `loadJson` con testo curvo → `e.isNotVisible is not a
function`, stesso testo senza deformazione → si riapre benissimo. Causa:
Fabric salva `path` come oggetto semplice e al ricaricamento lo rimette sul
Textbox **così com'è**, senza ricostruirlo come `fabric.Path`; alla prima
passata di disegno chiama un metodo che quell'oggetto nudo non ha, e
l'eccezione parte **dentro** `loadFromJSON`. Rimedio: il tracciato è un
**derivato**, quindi si toglie dal JSON prima di caricare e si **ricalcola**
da `textShape` + `curve`. Stessa forma della normalizzazione dello sfondo
(voce 84): ciò che non viaggia nel salvataggio si riapplica all'apertura.

**2. Il testo su tracciato era ILLEGGIBILE se andava a capo.** Trovato
guardando lo **schermo**, non le asserzioni: «ONDA VERA» a corpo 56 usciva come
un groviglio. Il tracciato non c'entrava — misurato lungo **179** contro
**162** di testo, lo spazio c'era. Il colpevole era il ritorno a capo: un
`Textbox` largo quanto la sua riga più lunga spezzava la scritta in **due
righe** («ONDA» / «VERA»), e su un tracciato ogni riga riparte dallo stesso
punto. Le due righe finivano una sopra l'altra. Rimedio uguale a Canva:
curvando, la scritta diventa **una riga sola** (162 → 330 di larghezza,
misurato). ⚠️ **Questo riparava anche l'arco**, che era così da luglio.

### Il collaudo ha trovato un difetto NELLA PROVA

La prova su «intensità 0 non genera un raggio infinito» era **verde con il
difetto dentro**: cercava numeri non finiti con un'espressione che raccoglie
**cifre**, e la stringa `"Infinity"` non ne contiene una. Passava per il motivo
sbagliato. Trovato togliendo il clamp apposta e vedendo che restava verde. Ora
cerca la **parola**, e col difetto dentro fallisce: `M 0 0 A Infinity Infinity`.

Stessa storia in browser: le prime asserzioni dicevano «ha un tracciato» ed
erano tutte verdi mentre lo schermo era illeggibile. Adesso c'è la riga che
conta — **la scritta sta su UNA riga** — ed è quella che avrebbe fermato il
lavoro.

### Il budget ha detto di no tre volte, e il tetto NON è stato alzato

`as any` 239/238 · `use-editor.ts` 2263/2245 · `properties-panel.tsx`
1115/1108. Pagati con due estrazioni e un tipo:

- gli strumenti del testo escono in **`utils/editor-text-tools.ts`**:
  `use-editor.ts` **2263 → 2232**;
- il selettore delle forme entra in **`property-sections.tsx`**, che un tetto
  non ce l'ha: il pannello **1115 → 1099**;
- `TextboxInterno` sostituisce le asserzioni sparse: `as any` **239 → 233**.

⚠️ **Il peso non si è mosso**: JavaScript iniziale dell'editor **434.025 B**
prima e dopo, su un tetto di 436.000.

**Verifiche**: typecheck e lint puliti · unitari **2111/2111** (17 nuovi) ·
prova in browser **23 controlli** · budget verdi · conteggio prove allineato
(172).

## 8 agosto 2026 (quinto blocco) - la issue #3 diceva due cose opposte in quattro documenti

Marco: «sistema anche le contraddizioni sulla issue #3 nei documenti».

**Chi aveva ragione: il codice.** Rimisurati uno per uno i criteri di
accettazione — e sono **sei**, non nove: anche quel numero era sbagliato, e
girava identico in tre posti.

| Criterio | Misura dell'8/8 |
|---|---|
| `assets:write` | c'è: `mcp.ts`, `oauth/protocollo.ts`, `api-token.ts` |
| duplicare un progetto | c'è: rotta `/projects/:id/duplica` |
| i retry non duplicano | c'è: `lib/idempotenza.ts`, migrazione `v40` |
| tutte le scritture registrate | ci sono: **11** `logActivity` |
| accessi senza ambito rifiutati | `insufficient_scope`, col challenge che dice quale manca |
| nessun token nei log | verificato dalle 38 prove di `test-mcp-server` |

⚠️ **Un solo scarto, e resta scritto invece di essere nascosto**: la issue
chiede che la risposta porti `projectId` ed `editorUrl`; porta `id` e
`url: /editor/<id>`. Sostanza sì, lettera no — ed è proprio questo genere di
differenza che ha prodotto due letture opposte della stessa issue.

### La causa non è stata una svista di giudizio: è un orologio

- **7/8, 21:05** — `f98155c` scrive «quattro criteri non sono soddisfatti».
  **Era vero in quel momento.**
- **7/8, 22:18** — `47af58b` fa il lavoro: «voci 80 e 81 chiuse, e la issue #3
  completata».
- Nessuno torna indietro a riscrivere le righe delle 21:05.

Settantatré minuti, e da lì in poi **quattro documenti** hanno raccontato uno
stato che non esisteva più: `LANCIO.md` (dove Marco decide), la tabella dei
lavori in corso di `ROADMAP.md`, la tabella «Non miei» della stessa roadmap, e
`docs/DOVE-SIAMO.md`. La riga della tabella «Non miei» era **contraddittoria da
sola**: diceva «NON è consegnata» e nove righe dopo «si chiude, non si decide».
Chi leggeva sceglieva la versione che incontrava per prima.

### Che cosa NON è stato toccato, e perché

- **Il diario**: le voci del 7/8 restano come sono. Un diario è cronologico —
  «l'ottavo blocco» racconta le 21:05 e «il decimo» le 22:18, ed è giusto che si
  leggano in quell'ordine. Riscrivere il passato per farlo somigliare al
  presente è il modo migliore per non accorgersi mai di questi scarti.
- **La sezione storica del 4/8** in `ROADMAP.md`: stessa ragione, ed è la regola
  già scritta in testa al file.
- **La issue su GitHub**: chiuderla è un gesto pubblico sul profilo di Marco.
  Qui si scrive che il lavoro c'è; il pulsante lo preme lui.

⚠️ **E una cosa che nessun documento può misurare**, ripetuta perché non si
perda di nuovo: il giro completo *due chiamate vere → un progetto solo* non è
mai stato eseguito contro un database vero. Sono provati il ragionamento (9
unitarie) e la superficie. Serve il ramo Neon di prova — lo stesso blocco della
cancellazione del cestino.

## 8 agosto 2026 (quarto blocco) - le azioni di GitHub escono da Node 20

Le corse erano verdi ma portavano un avviso: `upload-artifact@v4` e
`download-artifact@v4` girano su Node 20, che GitHub sta ritirando dai runner,
e oggi vengono **forzate** su Node 24. Finche' e' un avviso non rompe niente;
quando smetteranno di forzarlo si ferma il passo che passa il build — cioe' si
ferma tutta la catena, perche' i quattro job del browser prendono il build da
li'.

Aggiornate al major piu' recente: **upload `v4 → v7`**, **download `v4 → v8`**.
`checkout@v5` e `setup-node@v6` erano gia' a posto.

⚠️ **Sono tre e quattro major saltati, e le note dei rilasci NON elencano gli
input**: dicono «BREAKING: supporta Node 24» e poco altro. Quindi la verifica e'
stata fatta sull'`action.yml` **del tag**, che e' la fonte vera — uno per uno,
i quattro parametri che usiamo esistono ancora con lo stesso significato
(`include-hidden-files`, `if-no-files-found`, `retention-days`,
`compression-level`), e `runs.using` dichiara `node24` su entrambe.

Le due novita' che potevano mordere, guardate prima e non dopo:

- **`archive`** (upload v7), predefinito `true`: l'artefatto resta uno zip,
  che e' cio' che lo scaricamento si aspetta. A `false` si potrebbe caricare un
  solo file e il nome dell'artefatto verrebbe ignorato;
- **`digest-mismatch`** (download v8), predefinito `error`: un artefatto
  corrotto adesso ferma il job invece di proseguire. E' un guadagno — prima il
  danno sarebbe emerso piu' avanti, come una suite rossa senza motivo apparente.

Le due versioni sono disallineate (v7 e v8) perche' le due azioni hanno storie
di rilascio diverse: vanno guardate **come coppia**, ed e' il motivo per cui
`skip-decompress` e `archive` sono stati letti insieme.

Il file e' stato validato con un parser YAML prima di spingerlo — un file dei
controlli rotto non fa nemmeno partire la corsa, quindi non darebbe un rosso:
darebbe silenzio.

## 8 agosto 2026 (terzo blocco) - «Community» passa sotto l'avatar

Marco, guardando `/reputazione`: «Community devi spostarlo sotto avatar».
Consegnata subito: senza numero di release, come le altre riorganizzazioni di
menu.

È la **terza** applicazione dello stesso criterio — Analytics il 3/8, Premi e
Impostazioni il 5/8 — e stavolta il criterio si legge da solo guardando la
pagina: portfolio, critiche ricevute, disponibilità e richieste aperte sono la
**tua reputazione**, non uno strumento con cui si crea qualcosa. La barra
laterale serve a CREARE, il menu dell'avatar alle cose TUE.

- fuori da `DEST` in `sidebar-routes.tsx` (con l'icona `Users`, che lì non
  serviva più), dentro `user-menu-analytics.tsx` come **collegamento vero**
  (`asChild` + `<Link>`), accanto ad Analytics: rispondono alla stessa domanda,
  «come sto andando io».

⚠️ **La cosa da verificare PRIMA di spostarla era il telefono**, e non è
scontata: uscendo da `DEST` la voce esce anche dal pannello «Altro», che era la
sua unica casa sul telefono. Regge perché `navbar.tsx` — la testata mobile —
monta lo stesso `UserButton extra={<VociMenuDashboard />}` di quella desktop.
Controllato nel codice prima di togliere la riga, non dopo.

⚠️ **Nessuna chiave nuova**: `dash.nav.community` esisteva già in `en-dash.ts`,
e quel file lo registra già. Spostare una voce non deve costare trentadue
dizionari.

⚠️ **E per strada è saltata fuori una bugia che c'era già.** In
`test-sidebar.mjs` un controllo diceva «Video Studio, **Community** e Template
presenti» mentre guardava `/video`, `/gallery` e `/modelli` — ma `/gallery` è
«Pubblica». Era impreciso da prima; con Community fuori dalla barra sarebbe
diventato un verde che afferma il contrario del vero. Rinominato **senza
toccare il controllo**: i tre indirizzi sono gli stessi, cambia il nome che si
dà a ciò che si misura.

Prove nelle **due direzioni**, scritte nello stesso momento perché lo
spostamento non abbia una finestra in cui la voce non è da nessuna parte:
`test-sidebar` pretende che `/reputazione` NON sia più nella barra,
`test-analytics-mie` apre il menu e pretende che sia un `<a href>` vero.

## 8 agosto 2026 - Planner Studio e PDF multipagina

Marco: «procedi, non trascurare nulla» dopo lo studio su Planify Pro. È stata
costruita la prima versione utilizzabile, senza infilare 400 pagine nel limite
di 30 canvas dell'editor.

- `src/features/planner/`: specifica compatta, mappa destinazioni, 7 formati,
  profili digitale/stampa/KDP, 4 sistemi e 4 temi; anno, mesi, settimane,
  giornate opzionali, tracker e note.
- PDF vettoriale in worker con progresso/annullamento; tab dei mesi, link dalle
  date, segnalibri e Google Calendar nel digitale. KDP rimuove annotazioni e
  calcola gutter/abbondanza senza crop marks.
- Nuovo ingresso «Planner» nella navbar e nel menu Esporta, con percorso in tre
  passi, anteprima e avvisi prima della generazione.
- L'export PDF storico ora include tutte le pagine, usa `px_scaling` (A4 fisico
  corretto), `compress: true` e conserva URL e destinazioni interne. Il pannello
  proprietà permette di scegliere la pagina destinazione di un elemento.
- Verifica: 4 test planner, unitari complessivi 2092/2092, typecheck, build,
  budget, prova E2E con download reale dal worker. Render Poppler ispezionati:
  cover, anno, mese, modulo, settimana e giornata.

Confine: non è stato aggiunto `svg2pdf.js`. La prima versione disegna testo e
forme PDF native (già vettoriali); il master Fabric completamente libero resta
un'evoluzione, non un prerequisito nascosto.

## 8 agosto 2026 (terzo blocco) - il lancio commerciale, blocco 1: il listino

Marco ha dato un mandato lungo: portare Immaginia online come prodotto a
pagamento per Gratis, Pro e Ultra. Poi l'ha **corretto**: la promozione dei
primi 500 non andava eliminata, resta — 5,90/mese o 59/anno, bloccati ai
rinnovi finche' l'abbonamento non si interrompe. Quindi i Price ID non sono
sei ma **otto**.

### Prima di scrivere: una mappa fatta da otto letture parallele

Il repository ha 1.672 file e un prezzo dimenticato in un angolo diventa un
sito che dice un numero e un checkout che ne addebita un altro. Ho fatto
mappare in parallelo sette dimensioni — la sorgente attuale, i numeri cablati
sparsi, le quote e chi le fa rispettare, le divergenze fra i controlli di
piano, lo stato di Stripe, sconti e referral, e **quali prove diventeranno
rosse** — piu' un ottavo agente con una domanda sola: *cosa manca*.

⚠️ **Ed e' l'ottavo ad aver trovato le due cose peggiori**, che nessuna delle
sette cercava:

**(a) I termini di servizio non permettono di incassare.** `legal-content.tsx`
dice «durante la beta il servizio e' gratuito», e le parole recesso, rimborso,
rinnovo, disdetta compaiono **zero volte**. Verificato da me: `grep -ci` → 0.
In Italia il recesso di 14 giorni e' di legge. Non e' un difetto di codice: e'
la porta d'ingresso, e va scritta prima del primo euro.

**(b) `/rimuovi-sfondo` e' una finta.** Pagina pubblica, nella sitemap, «100%
gratis». Il pulsante di caricamento chiama `toResult()`, che fa un `setTimeout`
di 1700 ms e scopre un risultato disegnato in CSS; quello di download cambia
etichetta in «Scaricato» e non scarica niente. Dichiara 40 MB dove il limite
vero e' 16, e promette che «le immagini vengono cancellate dopo un'ora» — di
file che non vengono mai caricati. Nessuno l'aveva vista perche' tutti davamo
per scontato che l'unico HTML statico fosse quello della home: **sono due**.

### Il listino: centesimi interi e zero import

`listino.ts` e' la verita'. Due scelte, e nessuna e' di stile:

**Soldi in centesimi interi.** In virgola mobile `7.9 * 12` fa
`94.80000000000001`. Su un listino non si vede; su una fattura, su un credito
referral o su un proraggio diventa un centesimo di differenza fra quello che il
sito dice e quello che Stripe addebita — cioe' un cliente che ha ragione.

**Zero import**, con una prova che lo impone. Non e' pignoleria: il commento in
`prezzi.ts` documenta che importare `KIT_PER_PIANO` costo' **+1.245 byte** sul
pacchetto iniziale dell'editor e una build rossa, perche' trascina il listino
in un chunk condiviso che l'editor scarica pur non mostrando mai un prezzo.

### ⚠️ Due firme cambiate di proposito, e il compilatore ha fatto il resto

Le forme vecchie producevano numeri sbagliati **in silenzio**. Cambiarle
trasforma un difetto invisibile in un errore che indica il punto esatto: `tsc`
ne ha trovati tre.

**Il peggiore e' il paywall.** Mostrava «5,90 al mese» e nella riga sotto
offriva l'annuale a **79** — il prezzo ordinario a chi aveva appena letto la
promozione. Chi entrava fra i primi 500 pagava **venti euro di troppo**
sull'anno. Causa: `mesiRegalati()` aveva valori predefiniti e veniva chiamata
senza argomenti, confrontando il mensile promozionale con l'annuale ordinario.
Adesso non ne ha piu': chi la chiama dice di quale coppia parla, o non compila.

**E `statoPromo` aveva un solo `prezzo` mensile.** Non poteva esprimere «5,90 al
mese oppure 59 all'anno», cioe' meta' dell'offerta di lancio — e infatti i 59
non li mostrava nessuno. Un tipo troppo stretto non e' un dettaglio: e' una
parte di prodotto che non si puo' dire.

### Il lato server: il browser non sceglie il prezzo

`listino-server.ts` ha `server-only` in cima, che e' un errore di compilazione
se qualcuno lo importa dal browser. Il difetto che chiude e' concreto: con un
identificativo di prezzo accettato dal client, chiunque potrebbe aprire gli
strumenti di sviluppo, sostituire quello dell'Ultra annuale con quello del Pro
promozionale mensile e comprare **149 EUR di prodotto per 5,90**.

⚠️ E la fase del Pro non arriva **mai** dal client: `primi500` la assegna il
server dopo aver contato i posti occupati. Chiederla al browser vorrebbe dire
regalare la tariffa di lancio a chiunque sappia scrivere una parola.

### I cancelli riscritti, non fatti tacere

Tre controlli di coerenza sono diventati rossi, e avevano ragione: pretendevano
il testo letterale `export const PREZZO_MESE = 7.9;`, cioe' descrivevano una
**forma** che l'offerta definitiva non puo' avere. Riscritti sull'invariante
vera — la verita' sta nel listino, `prezzi.ts` la deriva — e **collaudati in
tutte e due le direzioni**: diventano rossi sia se qualcuno ricopia un prezzo
nella pagina, sia se qualcuno tocca il listino.

⚠️ Il terzo era rosso per un motivo diverso e istruttivo: pescava «5,90» dentro
**il commento che spiega il difetto appena corretto**. La sua ripulitura
toglieva le righe `//` ma non i blocchi. E' la quinta volta che questo progetto
paga «un cancello che cerca una stringa non distingue il codice dalla prosa che
lo descrive»: adesso c'e' una `soloCodice()` in un posto solo, invece della
stessa espressione ripetuta in ogni controllo.

### Il lavoro e' isolato

Marco: «non scegliere fra fermare te o fermare l'altra sessione, isola il
lavoro». Worktree su `C:/immaginia-lancio`, ramo `lancio-commerciale`, da
`origin/main` verificato al momento della creazione. Il loro commit `8d84bf3`
non e' stato toccato e ha un ramo di salvataggio.

⚠️ **Niente junction per `node_modules`**, `npm ci` separato: rimuovere un
worktree cancella *attraverso* il collegamento e porta via i pacchetti del
clone principale. E' quasi certamente quello che li ha distrutti stamattina.

## 8 agosto 2026 (secondo blocco) - chi scrive le bozze

Marco, dopo che gli avevo chiesto «chi la scrive»: «mettiamo una llm (forse
gratuita o forse no, dopo dammi la possibilita' di scegliere) che legge tutto il
ticket e con delle regole che dare propone una risposta, una cosa simile a
quello che abbiamo fatto con OpenWA AI Bridge». Poi: «a pagamento per iniziare,
e le regole scrivile tu leggendo gli 8 ticket, ma aggiungi l'opzione che posso
scegliere quelle free, perche' magari metto anche ollama».

### Tre quarti c'erano gia', in due pezzi che non si parlavano

Il meccanismo delle bozze e' del 31/7 (voce 19). `openrouterChat()` in `ai.ts`
prova sei modelli in fila, che e' lo stesso schema del bridge. Mancava il pezzo
in mezzo.

E il pattern non l'ho inventato: sono andato a leggere `C:\Users\Marco\OpenWA-AI-Bridge`.
Modello a pagamento predefinito (`anthropic/claude-3.5-haiku`), catena di
gratuiti come ripiego, regole in un file per azienda
(`istruzioni-domostaff.md`). Fra un impianto nuovo e uno che vive gia' nelle
sue mani, vince il secondo.

### ⚠️ Le regole le ha scritte la misura, non io

Ho letto gli otto ticket veri in produzione. Il conto:

| | |
|---|---|
| Progetto scomparso ×2 | l'unico report completo |
| Password | «ho perso la password» — credenziali |
| marco e' il piu' forte | provocazione, nomina la morte di una persona |
| la grafica delle icone | solo il titolo |
| non funziona | il testo e' «non funziona» |
| mi arrivera' la mail | il testo e' «qwerty» |
| test | «Test 123456» |

**Sei su otto non contengono niente a cui rispondere.** Questo ha capovolto
l'impostazione: non «scrivi una bozza e stai attento», ma **di norma non
scrivere niente**. Un assistente su quegli otto avrebbe dovuto tacere sette
volte. E la soglia dei 60 caratteri non e' scelta a occhio: sta fra «la grafica
delle icone» (21) e il report di Federico (383).

### Tre strati, e ognuno fa solo quello che sa fare

1. `decidiSeProporre` — **pura**: stato, categoria, credenziali, ultimo
   messaggio, lunghezza. Si prova senza modello e senza database.
2. Le regole date al modello — il giudizio: provocazioni, fatti che non
   sappiamo, domande sui tempi.
3. Marco, che approva.

⚠️ Il primo strato **non pretende** di riconoscere una provocazione. Un elenco
di parole proibite contro il sarcasmo e' una battaglia persa, e scriverlo
darebbe l'impressione sbagliata di essere coperti.

### La scelta che conta piu' di tutte: niente ripiego di nascosto

A pagamento, se il fornitore tace, **non si ripiega sui gratuiti**. Sembra un
servizio in meno ed e' il motivo per cui la scelta esiste: si paga per NON
mandare i ticket a chi puo' conservarli. Un ripiego silenzioso li manderebbe li'
proprio nelle giornate storte, e nessuno lo saprebbe. Si accende a mano.

E una modalita' scritta male in una variabile d'ambiente ricade su `pagamento`,
non su `gratuito`: un refuso non deve spedire i ticket al fornitore piu'
permissivo. C'e' una prova apposta.

### Il silenzio che non deve restare silenzio

`OPENROUTER_API_KEY` c'e' su Vercel da 24 giorni, ma finora serviva **solo i
modelli gratuiti**: il credito potrebbe essere zero. In quel caso il modello a
pagamento risponde `402` e non esce nessuna bozza — identico a «non funziona».
E' esattamente il difetto che il 6/8 ha tenuto spento il Centro assistenza per
quattro giorni: tre `catch` nudi e nessuno che scrivesse niente. Adesso il log
dice lo stato e, se e' 402, lo traduce in «credito esaurito».

### LA PROVA A FUOCO, FATTA: Ollama era gia' installato

Aspettando i controlli ho chiesto alla macchina se Ollama ci fosse. C'era, con
`gemma4` caricato. Quindi la prova che avevo dichiarato mancante — «l'assistente
non ha ancora scritto una bozza vera» — si poteva fare subito, in locale, senza
database e senza mandare niente fuori.

**Tre casi veri, e il terzo e' quello che nessun codice puo' filtrare:**

| Caso | Atteso | Uscito |
|---|---|---|
| il report di Federico | una bozza sensata | ✅ una risposta corretta, del Lei, coi soli fatti dell'elenco |
| «marco e' il piu' forte» (provocazione) | `NESSUNA_BOZZA` | ✅ |
| «quando esce l'app? costa di piu'?» | `NESSUNA_BOZZA` | ✅ |

La bozza vera: «*Buongiorno. La ringraziamo per la segnalazione… puo' accedervi
direttamente all'indirizzo www.immaginia.com/cestino… i progetti nel cestino
vengono cancellati definitivamente dopo 60 giorni*». Niente emoji, niente
elenchi, nessun fatto inventato.

### ⚠️ E la prova ha trovato un difetto mio, che nessun test avrebbe preso

Al primo giro il caso 1 — **l'unico che doveva produrre una bozza** — non
rispondeva: tredici secondi e niente. Guardando la risposta grezza: `HTTP 200`,
`finish_reason: "length"`, 600 token consumati, **contenuto vuoto**.

I modelli che ragionano scrivono il pensiero in un campo a parte (`reasoning`)
ma **lo pagano con lo stesso budget**: su gemma4 erano 2.434 caratteri, e il mio
`max_tokens: 600` finiva li' dentro senza arrivare alla risposta. Alzato a 2000,
la stessa domanda esce corretta in 733 token.

Due cose corrette, non una:
1. il tetto dei token, con una prova che pretende almeno 1500 e porta la misura;
2. ⚠️ **il silenzio.** La mia registrazione guardava `risposta.ok` — e qui lo
   stato era **200**. Quindi il giro finiva senza una riga da leggere, e «il
   modello si e' astenuto» e «il modello non ce l'ha fatta» erano
   indistinguibili. Adesso una risposta vuota scrive il `finish_reason`.

E' la stessa famiglia dei quattro giorni di Centro assistenza spento: non il
guasto, ma il fatto che il guasto non lasciasse traccia. Ci ero appena cascato
di nuovo, con la mia stessa protezione addosso.

### Quattro code, chiuse subito dopo

**0. Avevo rimesso dentro io il guasto del 6/8, e l'ho trovato rileggendo.**
`programmaBozza` faceva `await import("next/server")` e poi chiamava `after()`.
Ma `after()` va chiamato **durante** la richiesta: l'attesa dell'import fa
slittare la chiamata di un giro della coda, e su Vercel a quel punto la funzione
puo' essere gia' congelata — `after()` lancia, si cade nel ramo di riserva col
`void`, e quella promessa puo' non finire mai. E' **identico** al difetto che il
6/8 ha fatto sparire le mail di avviso dei ticket, di cui avevo perfino scritto
il commento due righe sopra.

⚠️ In locale non si vede: il modulo e' gia' in cache e l'import risolve subito.
Quindi nessuna prova a runtime poteva prenderlo. `ticket-avviso.ts` lo importa
staticamente dalla riga 1, ed e' il motivo per cui il suo funziona: ho copiato
il ragionamento e non la forma. Adesso l'import e' statico e c'e' una prova che
guarda **la forma dell'import**, collaudata.

**1. Registra anche quando tace.** Mancava, ed e' la stessa regola della
potatura del cestino: qui la risposta normale e' «nessuna bozza» (sei ticket su
otto), quindi senza traccia «ha guardato e ha deciso di tacere» e «non e' mai
partito» sono indistinguibili — e il secondo e' un guasto. Adesso ogni decisione
finisce nel registro **col motivo**, che e' anche l'unico modo per capire fra un
mese se le regole sono troppo strette.

**2. Il buco della colonna `bozza`, tappato.** L'avevo trovato leggendo il
codice per rispondere a «dove sta scritto?»: `ticket_message.bozza` la creava
solo la migrazione manuale, non stava in `schema.ts`, e quindi il controllo nato
il 6/8 **per non far ripetere i quattro giorni di supporto spento** non poteva
vederla — confronta drizzle con la rete, e cio' che non e' in drizzle e'
invisibile a tutti e due. Non mordeva perche' in produzione la migrazione era
passata; su un database nuovo sarebbero stati di nuovo 42703 → `catch` → «Il
supporto non e' disponibile». Adesso la colonna sta in tutti e due i posti e il
controllo la sorveglia: collaudato togliendo la riga, diventa rosso e la nomina.

⚠️ Il codice nuovo di oggi ci si appoggia, quindi non era piu' un difetto
teorico.

**3. Una prova mia sapeva troppo.** `page-background.test.ts` cercava le due
chiavi dello sfondo in `en.ts`, e l'altra sessione le ha spostate in
`en-editor.ts` mentre estraeva il gruppo dell'editor: rosso su un codice giusto.
Adesso guarda in `en.ts` **e** in tutti i pezzi staccati, quindi e' indifferente
a dove il gruppo vive oggi — che e' l'unica cosa che quella prova non deve
sapere.

### E una correzione a me stesso, sul ticket di Federico

Avevo detto a Marco: «la sua segnalazione era stata risolta il 6 agosto ma non
gliel'abbiamo detto». **Falso.** Leggendo i ticket veri: Federico ne ha aperti
**due identici a tre minuti di distanza** (07:50:27 e 07:53:13), perche' il
Centro assistenza sembrava rotto — e su quello delle 07:50 la risposta l'ha
ricevuta, alle 19:45, con tanto di «risolto». Quando la mattina dopo scrive
«questo e' rimasto appeso» intende letteralmente **questa copia qui**. La
risposta giusta e' molto piu' corta di quella che avevo preparato, e soprattutto
non deve scusarsi per un silenzio che non c'e' stato.

## 8 agosto 2026 - il ramo di prova c'era gia', e il pericolo era un altro

Marco: «fai il ramo di prova su Neon. Per le cose mie prepara i prompt operativi
che le faccio fare a chatgpt cowork».

### Il ramo c'era gia'

Aperta la console: il progetto ha **`staging`**, figlio di `production`, creato
**da Marco il 6/8**. La roadmap intanto ripeteva da giorni «serve il ramo di
prova su Neon — aiuto esterno: Marco». Non era vero, ed e' la stessa famiglia
dell'errore di ieri sul certificato di posta: un blocco **dedotto** e mai
guardato.

Non l'ho riusato — non so cosa ci giri sopra, e una prova che cancella non si
fa sul ramo di qualcun altro. Ne ho creato uno dedicato: **`prova-cestino`**,
copia di `production` coi dati, **autodistruzione il 15/8**. Cosi' non resta
niente da ricordarsi di spegnere.

### ⚠️ Il pericolo vero, e non e' il ramo

**Il database si ramifica. Il magazzino dei file no.** Il bucket e' UNO,
condiviso con la produzione, e `potaCestino` cancella anche i file. Quindi una
prova a fuoco fatta col database finto **e** lo storage vero **cancellerebbe
file veri di persone vere, in modo definitivo** — e il database di prova
darebbe la sensazione opposta, cioe' di essere al sicuro. E' esattamente il tipo
di trappola che una precauzione a meta' costruisce da sola.

La cura e' semplice e va scritta dove qualcuno la legge: la prova si fa **senza
nessuna variabile `STORAGE_*`**. Senza, `getStorage()` torna un
`NullStorageProvider` il cui `delete()` non fa niente — verificato nel codice,
non supposto.

⚠️ Conseguenza dichiarata invece che scoperta dopo: con lo storage finto
`f.chiavi` resta vuoto, quindi la `DELETE FROM "user_file"` **non viene
eseguita**. La prova a fuoco cosi' copre i quattro livelli di tabelle ma NON le
righe dei file. Quel pezzo resta da provare a parte, e dirlo adesso vale piu'
che scoprirlo leggendo un verde che copriva meno di quanto sembrava.

### Perche' da questa macchina non gira niente

`.env.local` ha **tre righe**: `AUTH_SECRET`, `AUTH_TRUST_HOST`, `NEXTAUTH_URL`.
Nessun `DATABASE_URL`, nessuna `STORAGE_*`. Non e' un ambiente monco per caso:
e' la ragione per cui ieri ogni interrogazione usciva con «api.0.0.1». La nota
in CLAUDE.md e' gia' stata corretta.

Quindi il pezzo che manca non e' un ramo: e' **una riga**. Ed e' una password,
quindi la mette lui.

### `docs/COSE-DI-MARCO.md`

Su sua richiesta. Tre voci — `CRON_SECRET` su Vercel, la stringa di connessione
del ramo, e il controllo del consumo Neon del 30/8 — ognuna con **perche'
serve**, **cosa succede se non si fa**, quanto tempo prende, e un prompt
autosufficiente.

⚠️ Due regole dentro quel file, e valgono anche per i prossimi: **nessun prompt
chiede di rimandare un segreto in chat** (una conversazione resta scritta), e
ogni prompt porta **il modo di verificare da soli** che sia servito a qualcosa —
per `CRON_SECRET` e' il codice della rotta che passa da 503 a 401.

## 7 agosto 2026 (quattordicesimo blocco) - voce 82: 39 kB in meno su OGNI pagina

Marco: «fai la 82, alleggerisci la dashboard».

### La strada ovvia era sbagliata, e l'ho misurata invece di crederci

Prima cosa: caricare pigramente la riga finale della Dashboard (premi + controllo
qualità), che sta sotto la piega. **+1.745 byte.** L'involucro di `next/dynamic`
costa più di quel che sposta — è già scritto nei gotcha del progetto, ed è la
terza volta che questo clone lo paga.

Allora ho misurato **quanto vale il premio** prima di costruire altro: togliendo
del tutto quella riga si guadagnano **19.506 byte su 798.899**. Il 2,4%. Non era
lì la leva. Escluse anche le icone: **zero** definizioni nei pacchetti iniziali
della Dashboard (Next 15 le ottimizza da sé, verificato con un controllo
positivo — 1.653 icone nella libreria, 209 distinte in tutta la build).

### La leva vera era il dizionario, e ribalta quello che avevo scritto io

Nella voce 32 avevo concluso: «il peso restante (`props`, `navbar`, `ai`,
`diagram`, `stamp`…) è roba dell'editor: non si sposta». **Sbagliato**, e il
motivo è che guardavo la rotta sbagliata.

`en.ts` è il fallback **sincrono** di `t()`. Misurato:

- la rotta `/editor` **non contiene affatto** il dizionario nel pacchetto
  iniziale — il suo guscio arriva a caricamento differito
- la rotta `/dashboard` **sì**: 76.948 byte, il suo pacchetto più grosso

Cioè: le stringhe dei pannelli dell'editor le pagava **chi non apre l'editor**.
Chi guardava i propri progetti scaricava le parole del pannello del codice a
barre. **860 chiavi in 50 gruppi** che nessun file fuori da `features/editor/` e
`app/editor/` cita mai — misurati, non scelti a mano.

### Il risultato, chiesto a un browser vero

`npm run misura:editor`, prima e dopo:

| rotta | JS iniziale prima | dopo |
|---|---|---|
| `/dashboard` | 837,1 kB | **798,4 kB** |
| `/` (home) | 708,9 kB | **670,0 kB** |
| `/gallery` | 743,9 kB | **705,2 kB** |
| `/demo` (l'editor) | 1806,6 kB | 1809,8 kB |

**~39 kB in meno su ogni pagina del sito**, e l'editor ne paga 3. Dai manifesti:
Dashboard **798.899 → 749.978 byte**.

### ⚠️ La trappola che ha quasi rovinato il lavoro

Per far passare il controllo delle registrazioni avevo registrato il pezzo anche
in `src/app/editor/[projectId]/page.tsx`. Quella pagina è **statica**: i 44 kB
sono finiti dritti nel pacchetto iniziale dell'editor — **433.814 → 475.093**,
misurato. Il peso non spariva, **traslocava** dalla Dashboard all'editor.

La correzione: registrare solo in `features/editor/components/editor.tsx`, che
arriva già differita, e lasciare in `en.ts` il **solo** gruppo `rail.*` (550
byte) — le etichette dentro `editor-plugin-manifest.ts`, che la pagina importa
per forza per leggere `?strumento=`. **550 byte pagati per non pagarne 41.000.**

### Quattro difetti del cancello, trovati facendolo passare

1. **Seguiva solo gli import statici**: i quaranta pannelli arrivano con
   `import("…")` da `editor-tool-panels.tsx`, quindi risultavano orfani e il
   controllo chiedeva quaranta registrazioni per una cosa che la radice fa una
   volta. Ora segue anche quelli — ed è sicuro, perché chi scatena l'import ha
   già eseguito il proprio corpo.
2. **Contava gli `import type`**, che a runtime non esistono. Bastava
   `editor/types.ts` per rendere irraggiungibile mezzo albero.
3. **Confrontava i NOMI dei file**: c'è una `sidebar.tsx` nell'editor e una
   nella Dashboard, e le scambiava. Adesso confronta i percorsi veri.
4. `card-quick-actions.tsx` (Dashboard) importava `editor-tool-link` **solo per
   una costante di dieci caratteri**, tirandosi dietro il manifesto dei quaranta
   strumenti. La costante ora vive in un file suo.

### Cosa resta della voce 82

La Dashboard è ancora la rotta più pesante: **749.978 byte** contro i 434.025
dell'editor. Ma il residuo è **diffuso**, non un pezzo grosso: **355 kB sono un
pavimento** che paga anche una pagina d'errore (React, motore di Next, librerie
di base) e ~395 kB sono la sua interfaccia — cockpit, griglia progetti, modelli,
filtri, dialoghi. Due strade sono già state provate e scartate **con la misura in
mano**, e restano scritte perché nessuno le rifaccia.

⚠️ **Un tetto si è alzato, e lo dico invece di nasconderlo**: «Peso totale per
aprire l'editor» da 1.673.000 a 1.676.000. Il numero è cresciuto davvero (+2.844
byte): le stringhe dei pannelli sono diventate un modulo suo, con il suo
involucro. È stato accettato invece che pagato perché dall'altra parte ci sono
48.921 byte in meno sulla pagina che ogni persona apre per prima. Senza il
rialzo restavano **12 byte** di margine, e con ±130 byte di variazione fra build
sarebbe diventato un rosso a caso — cioè un cancello che si impara a ignorare.

---

## 7 agosto 2026 (tredicesimo blocco) - la pista era falsa, e sotto c'era un metro rotto

Marco: «fai quella pista, l'editor che si porta dietro la dashboard». La pista
l'avevo scritta io sei ore prima, nel blocco dodicesimo. **Era falsa.**

### Che cosa era falso, e perché ci ero cascato

Avevo letto `page_client-reference-manifest.js`, ci avevo trovato dentro
`dashboard-client` e `dashboard-header`, e avevo concluso che l'editor se le
portasse dietro. Tre misure indipendenti dicono di no:

- **nessun percorso di import**, diretto o differito, dall'editor a quelle
  superfici: 499 file raggiungibili dall'albero completo della rotta (layout
  radice, error, global-error, page, loading), **zero** sotto `app/(dashboard)/`
- **zero occorrenze** cercando 50 stringhe uniche di quelle superfici dentro i
  17 chunk iniziali della rotta editor
- `dashboard-client` **sì** compare nel manifesto dell'editor — con
  `chunks: []`, cioè **zero byte**

⚠️ **L'errore di lettura**: `clientModules` non è il grafo della rotta, è
l'elenco di **tutte** le frontiere `"use client"` dell'app — identico su tutte e
77 le rotte costruite (stessa firma, 104 chiavi). Vederci dentro un nome non
dice niente. Quello che è specifico della rotta è il campo `.chunks`.

⚠️ **E una seconda cosa che avevo detto e che era sbagliata**: «manca
`use-editor.ts`, quindi il manifesto non è dell'editor». Falso ragionamento:
`use-editor.ts` non ha la direttiva `"use client"` — comincia con
`import { fabric } from "fabric"` — quindi non è una frontiera client e **non
potrebbe comparirci mai**, in nessun progetto Next. Un'assenza attesa non è un
sintomo.

### Le tre cose vere che la pista falsa ha fatto trovare

**(1) Il budget saltava in silenzio il file più editor di tutta la build.**
`module.chunks` è un array **a coppie** `[id, percorso, id, percorso…]`. Lo
script mescolava tutto e faceva `if (!existsSync(…)) continue`, buttando via gli
identificatori — giusto — **e con loro qualunque file davvero mancante**. Dentro
quel silenzio: il manifesto scrive il chunk della pagina editor
percent-encoded (`static/chunks/app/editor/%5BprojectId%5D/page-….js`), su disco
il file ha le parentesi vere, `existsSync` diceva no, e i suoi **12.476 byte
contavano zero**. Cioè: **nessuna riga scritta in
`src/app/editor/[projectId]/page.tsx` poteva muovere il numero che porta il nome
dell'editor.** Corretto leggendo solo le posizioni dispari, decodificando, e
soprattutto facendo diventare **rosso** un percorso dichiarato e non trovato.

**(2) Il CSS non lo guardava nessuno.** La stringa «.css» non compariva
**nemmeno una volta** in `scripts/check-quality-budgets.mjs`, e una riga
`f.endsWith(".js")` scartava 365.628 byte di fogli di stile — 852 regole
`@font-face` dei font self-hosted. ⚠️ Ridimensionamento onesto, arrivato da un
verificatore e non da me: quel CSS si comprime quasi **10:1** (365.628 →
27.999), quindi sulla rete costa 28 KB, non 365. Per questo il tetto sta sul
compresso e il numero grande resta accanto come spia.

**(3) La dashboard pesa il doppio dell'editor.** 798.770 byte di JavaScript
iniziale contro 433.814, e la rotta editor è **50ª su 109**. Per settimane si è
combattuto per 35 byte su un budget che porta il nome dell'editor, mentre la
pagina che ogni persona apre per prima ne spendeva il doppio senza nessun tetto
sopra. È la **voce 82**.

### Che cosa è cambiato nei controlli

Il budget vecchio **non è stato buttato**, ed è una scelta: è un cattivo *metro*
(copre il 42,6% del JavaScript che l'editor scarica davvero) ma un buon
*cricchetto* — si muove quando si muove il codice client dell'editor, e ha una
storia arbitrata di cinque rialzi e due discese, ognuno con la sua misura e il
nome di chi ha deciso. Cancellarla per rifare tutto da capo vuol dire
ricominciare da zero il giorno in cui serve di più. Quindi: **cambia nome**
(«moduli client dichiarati dalla rotta editor»), perché quello vecchio
prometteva il falso, e accanto nascono quelli veri.

⚠️ **Il tetto passa da 410.500 a 423.000, e NON è un rialzo.** È la correzione
dello strumento: 12.476 byte che l'editor scaricava già e che il conto saltava.
Verificabile: 408.163 (cieco) + 12.476 = 420.639 (misurato), più il margine di
sempre. Nessun byte nuovo è entrato nel prodotto.

Tetti nuovi: JavaScript iniziale **vero** della rotta editor (433.814 / 436.000)
· CSS iniziale compresso (28.019 / 30.000) e in chiaro (365.628 / 368.000) ·
JavaScript iniziale della **dashboard** (798.770 / 801.000).

### Un metro nuovo, e perché non è una prova

`e2e/misura-rete-editor.mjs`, che si lancia con **`npm run misura:editor`**. Non
asserisce niente: apre le pagine con un browser vero e stampa i byte presi dalla
rete, divisi per tipo e fra iniziale e differito. Serve perché tutti i numeri di
sopra vengono da file di manifesto, e un manifesto è un'opinione della build.
Quello che ha detto il browser:

| rotta | JS iniziale | JS totale | CSS |
|---|---|---|---|
| `/demo` (l'editor) | 1.806,6 kB | 1.885,0 kB | 494,5 kB |
| `/dashboard` | 837,1 kB | 889,1 kB | 494,5 kB |
| `/` | 708,9 kB | 708,9 kB | 162,9 kB |
| `/gallery` | 743,9 kB | 872,2 kB | 137,4 kB |

### La lezione, che è la stessa di stamattina

Ho annunciato una scoperta partendo da un file letto male, per la **seconda
volta nella stessa giornata** (la prima era la sonda sui chunk). Stavolta non
l'ho pubblicata come verità: ho fatto attaccare la tesi da quattro verificatori
indipendenti, ognuno con l'istruzione di cercare la spiegazione alternativa più
forte. **Mi hanno smentito sul meccanismo e confermato la conclusione, per una
via che non avevo visto** — ed è così che è saltato fuori il difetto di codifica,
che vale più di tutto quello che stavo cercando.

---

## 7 agosto 2026 (dodicesimo blocco) - voce 32: il dizionario si spezza, e il tetto scende

Marco: «fai la 32». Poi, a lavoro finito: «aspetta che l'altra sessione
committi, poi aggiorna le roadmap».

### Che cos'era la voce 32, e qual era il criterio

`src/lib/i18n/en.ts` è l'unico dei 32 dizionari che sta nel pacchetto iniziale:
è il fallback **sincrono** di `t()`, quindi non si può caricare pigramente come
gli altri 31. Ogni chiave che vive lì la paga **ogni pagina** — la home, i
prezzi, il blog, le nove pagine di marketing — non solo l'editor. Il file era
arrivato a 99.608 byte, e per tre giorni di fila era stato lui a far alzare il
tetto del budget dell'editor.

Il criterio non l'ho scelto io: era già scritto nella voce. «La prova non è
"compila": è che il numero del budget **scenda**, e che il tetto scenda con lui.»

### I numeri, misurati

| | prima | dopo |
|---|---|---|
| `en.ts` | 99.608 B (1880 chiavi) | **79.342 B** (1506) |
| pacchetto iniziale editor | 418.996 B | **408.163 B** |
| **tetto** del budget | 423.500 B | **410.500 B** |
| peso totale per aprire l'editor | 1.680.859 B | **1.670.144 B** |
| tetto sul peso totale | 1.694.000 B | **1.673.000 B** |

Sei gruppi fuori, 295 chiavi: `auth`, `account`, `social`, `dash`, `collab`,
`board`. Il tetto è sceso **due volte** e non è mai stato alzato.

### Le cose che non erano nel piano

**`src/app/error.tsx` bloccava tutto.** È il confine d'errore di *tutte* le
rotte, editor compreso, e come sottotitolo scriveva `t("auth.error.generic")`:
la stringa della schermata di accesso, prestata a una pagina che con l'accesso
non c'entra. Finché stava lì il prefisso `auth.` viaggiava nel pacchetto di ogni
pagina, e far uscire il gruppo non serviva a niente. Ora ha la sua
(`toast.errorRetry`), che è la cosa giusta a prescindere dai byte.

**Il cancello leggeva i commenti — settima volta che quella trappola costa.**
Estraendo `auth.*` sono usciti rossi tre file che non usano **nessuna** chiave:
due nominano un file (`auth.config.ts`, `auth.ts`) e il terzo è il commento che
spiega perché la chiave è stata tolta. Rossi che si potevano chiudere solo
censurando i commenti. Ora si tolgono i blocchi `/* */` e le righe che
*iniziano* con `//` — solo quelle, perché tagliare da un `//` a metà riga
mangerebbe le URL e con loro il codice che segue.

**E ragionava per prefisso, cosa che rendeva impossibile il pezzo grosso.** I
gruppi rimasti sono grossi proprio perché l'editor ne usa qualche chiave: di
`social` ne usa **2 su 93**, di `dash` **3 su 139**. Farli uscire interi e
registrarli nell'editor avrebbe rimesso dentro tutto. La cosa giusta è lasciare
in `en.ts` le poche chiavi dell'editor e far uscire le altre — ma un controllo
per prefisso accusava l'editor di non registrare un pezzo di cui non usa niente.
Ora confronta le **chiavi esatte**, e tiene la regola del prefisso solo per le
chiavi costruite a runtime (`` `dash.preset.${id}` ``), dove nessuna analisi
statica può sapere quale finisce in `t()`.

**La mia prima sonda era rotta, e l'avevo già riportata come misura.** Per
verificare che le chiavi fossero uscite dal pacchetto leggevo
`app-build-manifest.json` (17 chunk); il budget somma
`page_client-reference-manifest.js` (46). Rispondeva «✔ fuori» a tutto — anche
a una chiave **mai uscita** da `en.ts`. Col set giusto: `auth`, `account`,
`social` e `collab` sono fuori, `dash` e `board` **sono ancora dentro** quel
conteggio, perché le loro superfici compaiono nel manifesto della rotta editor.
Sono rimaste fuori da `en.ts` lo stesso, ed è per quello che non le ho rimesse.
⚠️ **Una sonda che risponde "assente" a tutto non è una buona notizia: è il
sintomo di una misura rotta.** Si valida sempre con un caso atteso positivo.

### Cosa è nato per non ripetere il lavoro a mano

`e2e/smoke-i18n-estratti.mjs`. Apre in browser ogni superficie estratta e cerca
le chiavi grezze — il difetto peggiore di questo lavoro, e l'unico che il
cancello non può vedere, perché dipende dall'ordine di esecuzione. **L'elenco
dei gruppi si deriva da `src/lib/i18n/en-*.ts`**: un'estrazione futura senza una
pagina dove guardarla diventa rossa e chiede dove guardare.

Ha già trovato due buchi suoi. `/account` era l'unico gruppo estratto senza una
pagina apribile da una prova (sta dietro `useSession()`) — da lì
`src/app/dev/account-preview/page.tsx`. E `/dev/collaboration-preview` ha un
segmento dinamico: da solo è 404. In tutti e due i casi il controllo sulle
chiavi grezze **passava**, perché su una pagina vuota non c'è niente da
leggere — ed è la ragione per cui accanto c'è sempre la misura dei caratteri.

### Cosa resta della voce 32

**37.891 byte** in gruppi che l'editor non usa, ma è una coda lunga: il più
grosso è `quest` (3.921 B), intrecciato con `lib/quest.ts` che costruisce le
chiavi a runtime ed è importato da tre moduli server, compresi gli attestati
pubblici. Poi ~70 gruppi piccoli. Tutto il resto (`bc` 4.508, `props` 4.415,
`hero` 3.561, `navbar` 3.529, `ai`, `diagram`, `stamp`, `settings`) è **roba
dell'editor**: non si sposta, si può solo caricare pigramente.

⚠️ **QUI AVEVO SCRITTO UNA PISTA FALSA, e sei ore dopo l'ho ritirata.** Diceva
che la rotta editor si porta dietro `dashboard-client` e la testata della
dashboard. Non è vero. Il seguito — e quello che la pista falsa ha fatto trovare
per davvero — sta nel blocco successivo e nella **voce 82**.

### Verifiche

`tsc` pulito · `npm run check` (solo `CRON_SECRET` rosso, ed è lavoro dell'altra
sessione) · budget verdi coi tetti nuovi, su build senza `NEXT_PUBLIC_E2E` come
fa la CI · gruppi e2e `core` (21 verdi) e `smoke` (62) · controlli GitHub verdi
su tutti e cinque i job del commit `6d8bd06`.

---

## 7 agosto 2026 (dodicesimo blocco) - l'immagine di sfondo non si tocca

Marco: «devo poter impostare anche un'immagine come sfondo e quando l'immagine
è impostata come sfondo non può essere toccata o spostata, come fa Canva». E
poi la parte che pesa di più: «*è una cosa di cui abbiamo parlato in passato e
avevi detto che l'avresti sistemata, e non l'hai fatto. Ecco un'altra
dimostrazione di cose che dovevano essere inserite nella roadmap e non è stata
più ritrovata: una richiesta andata persa*».

### Prima di rispondere: ho cercato

Regola 16 di CLAUDE.md. Ho letto tutte le conversazioni su disco — 64 file dal
18 giugno, i suoi messaggi e i miei. «Sfondo» + «immagine» da' 13 risultati e
nessuno e' questo; «come sfondo / immagine di sfondo / sfondo bloccato» ne da' 5
e sono tutti altro. **Non la trovo.** Ma non concludo che non l'abbia chiesta:
il progetto e' nato in Cowork, e quelle conversazioni qui non ci sono.

Quello che invece e' certo: **in `ROADMAP.md` non c'era**. «Sfondo» compariva 57
volte, sempre per *togliere* lo sfondo o per il colore. Su questo aveva ragione,
e adesso c'e' la sezione «2b · Le tue richieste del 7 agosto».

### Non mancava: era fatta a meta'

Mettere una foto come sfondo funzionava gia'. Misurato in browser **prima** di
toccare niente:

```
selectable: true · evented: true · hasControls: true
```

`isPageBackground` esisteva in tre punti — dove nasce, nell'elenco delle
proprieta' salvate, e nel pannello Livelli che lo legge per scrivere
«· immagine» — e **non lo bloccava nessuno**.

### Le tre scelte

**1. `evented: false`, non `applyLockProps`.** Nel progetto c'e' gia' il blocco
«alla Canva» della voce #60: lascia l'oggetto **cliccabile**, apposta, per
poterlo sbloccare. Sullo sfondo sarebbe il difetto: copre tutto il foglio,
quindi resterebbe il bersaglio di ogni clic a vuoto — si vorrebbe deselezionare
e invece si prende lui. E' la stessa scelta gia' fatta il 26/7 per il livello di
ritocco del timbro clone, per la stessa ragione.

**2. Riapplicato al CARICAMENTO.** `selectable` ed `evented` non viaggiano nel
JSON: Fabric ricostruisce l'immagine coi valori predefiniti. Senza
`normalizzaSfondoPagina` sui due percorsi di caricamento, il blocco varrebbe
**solo nella sessione in cui hai messo la foto** — e riaprendo il progetto
domani sarebbe di nuovo trascinabile. E' il difetto che non si vede provando
subito dopo aver scritto il codice.

**3. Si puo' togliere.** ⚠️ Conseguenza obbligatoria, non un extra: da quando il
clic le passa attraverso, senza un comando di rimozione chi mette una foto per
sbaglio non ha piu' nessun modo di levarla. Un blocco senza via d'uscita e' una
trappola. Il pannello «Sfondo» adesso dice che e' bloccata **e perche'**, e
offre «Togli la foto di sfondo».

E la riga «Sfondo» del pannello Livelli adesso porta al pannello giusto: alle
foto se lo sfondo e' una foto, alle impostazioni se e' una tinta. Prima portava
sempre alle impostazioni — dove il colore c'e' e la foto no.

### Il budget, pagato invece che alzato

`use-editor.ts` e' arrivato a **2269 righe su 2245**. Regola 18: il tetto non si
alza, si paga il posto. `setBackgroundImage` si e' spostata in
`utils/page-background.ts` — dove sta gia' tutto il resto dello sfondo, quindi
non e' un trasloco di comodo — e il file e' sceso a **2233**: dodici righe piu'
corto di **prima** di questo lavoro.

⚠️ Una prova unitaria e' diventata rossa per lo spostamento, e ha fatto bene:
sorvegliava che il blocco passasse dalla funzione condivisa, e guardava
l'indirizzo vecchio. Adesso guarda tutti e due i file.

### Tre prove sbagliate mie, prese dal collaudo

**La prima.** Avevo scritto un controllo che spostava la foto con
`bg.set({ left: ... })` e pretendeva che non si muovesse. E' rosso su un codice
giusto: in Fabric `set` **scrive sempre** la proprieta', i `lock*` valgono per
l'interazione. Sostituito con un **trascinamento vero col mouse**, che e' quello
che Marco ha chiesto.

⚠️ E la stessa svista era anche nella misura *iniziale*: avevo annotato «un
`set({left})` la spostava davvero» come se fosse una prova del difetto. Non lo
era. Le prove erano gli altri tre flag. Sta scritto nel file, perche' e' il tipo
di dato che sembra confermare una diagnosi giusta senza confermarla.

**La seconda, ed e' la piu' istruttiva: due controlli passavano per il motivo
sbagliato.** Misuravo il clic e il trascinamento **al centro del foglio** — dove
questa suite mette un rettangolo rosso all'inizio. Quindi il mouse prendeva il
rettangolo, e «il clic non ha preso lo sfondo» risultava vero **anche con lo
sfondo sbloccato**. L'ho scoperto solo perche' il collaudo, rompendo il blocco
apposta, li ha lasciati verdi: senza quel passaggio avrei spedito due controlli
che non controllano. E' esattamente la famiglia del 27/7 («una verifica che
passa per il motivo sbagliato e' peggio di una che manca»).

La cura ha due pezzi: si misura in un punto **dentro il foglio e lontano dal
rettangolo**, e prima c'e' un **controllo positivo** — «il punto scelto e'
davvero sopra la foto» — perche' altrimenti «il clic non prende lo sfondo»
sarebbe vero anche puntando fuori dal foglio. Rifatto il collaudo: adesso
rompendo `evented` diventano rossi **cinque** controlli invece di tre.

**La terza.** L'elenco delle lingue nella prova unitaria l'avevo scritto a
mano e conteneva `tr`, `ar`, `ja` — lingue che questo progetto non ha. Adesso si
deriva dalla cartella: cosi' non e' rossa per colpa propria, e non resta verde
ignorando una lingua nuova.

## 7 agosto 2026 (undicesimo blocco) - il cestino cancella per davvero

Marco: «1 procedi con la cancellazione vera del cestino (Elimina
definitivamente)». Dopo aver guardato il numero dell'anteprima in produzione:
**21 progetti nel cestino, zero scaduti, il primo il 6 ottobre 2026**.

### Che cosa c'e' adesso

`src/lib/server/cestino-scadenza.ts` — la condizione di scadenza, **in un posto
solo**. La usano in due: l'anteprima che conta e la cancellazione che distrugge.
Due copie prima o poi divergono, e il giorno in cui succede l'anteprima dice
«non sparirebbe niente» mentre la cancellazione porta via qualcosa. Una prova a
vuoto che non descrive il vero e' peggio di non averla, perche' la si guarda e
ci si fida.

`src/lib/server/cestino-pota.ts` — la cancellazione. Quattro scelte, e nessuna
e' di stile: i **file prima del database** (al contrario, una riga cancellata e
uno spazio che fallisce lasciano file pagati per sempre e irraggiungibili); un
`db.batch()` per riga di progetto, che su `neon-http` e' l'unico modo di avere
una transazione; la riga del progetto **per ultima**, perche' e' l'unico modo di
ritrovare i suoi orfani; e un **tetto di 25 per corsa**, che trasforma «il
database si svuota» in «venticinque progetti spariti, e ce ne accorgiamo».

`/api/cron/cestino` + `vercel.json` — la corsa notturna. ⚠️ **Senza questa, il
cestino non si svuota "dopo 60 giorni": si svuota se qualcuno passa di li'.**
Marco aveva chiesto di automatizzare tutto, e il pulsante nel pannello piu' la
pulizia opportunistica quando qualcuno butta qualcosa non sono un automatismo.

### La scelta che vale piu' del resto: fallire chiusi

La rotta della corsa notturna e' raggiungibile da Internet **e distrugge dati**.
Vercel la chiama con `Authorization: Bearer $CRON_SECRET`, ma **solo se quella
variabile esiste**: senza, la chiamata arriva nuda — e la stessa chiamata nuda
la puo' fare chiunque conosca l'indirizzo. Quindi senza `CRON_SECRET` la rotta
**rifiuta**, e lo dice. Il costo di sbagliarsi nelle due direzioni non e'
paragonabile: rifiutando a torto il cestino si svuota dal pannello e qualcuno se
ne accorge; accettando a torto un estraneo cancella i progetti degli altri con
una `curl`.

### ⚠️ Quello che questo blocco NON ha dimostrato

**Il codice non ha mai cancellato una riga vera.** Non per pigrizia: *per
costruzione*. La condizione parte dal piu' tardi fra la data di cancellazione e
il giorno dell'avviso, quindi **non esiste oggi un progetto scaduto** e non
puo' esistere prima del 6 ottobre 2026. La prova a fuoco non e' rimandata da me,
e' rimandata dalla regola stessa. Serve il ramo di prova del database su Neon,
oppure si aspetta quella data.

Le 13 unitarie di `tests/cestino-pota.test.ts` guardano il **testo del
sorgente** — ordine delle `DELETE`, le due liste di tabelle che devono
coincidere, il tetto, il metodo della rotta, il confronto a tempo costante. E'
una scelta, non un ripiego: il difetto che temo qui non e' un'eccezione, e' una
`DELETE` spostata di tre righe durante un riordino, che non fa fallire niente e
lascia orfani che si scoprono mesi dopo. Un tipo non la prende; un test
d'integrazione nemmeno, perche' passerebbe lo stesso.

Tutte e 13 **collaudate rompendo il codice**: spostando la `DELETE` del progetto
in cima, togliendo una tabella dalla lista, togliendo il rifiuto senza chiave e
sostituendo `timingSafeEqual` con `===`. Ogni rottura ha fatto diventare rossa
la prova che doveva prenderla.

### Due trappole gia' scritte, riprese tutte e due nello stesso pomeriggio

**La prima.** La prova «la condizione non e' riscritta qui» bocciava il codice
giusto: cercava `GREATEST` nel sorgente e lo trovava **dentro il commento che
spiega perche' li' dentro non ci deve stare**. E' la trappola di CLAUDE.md del
27/7 (il `data-testid` cercato nel componente). Le prove di assenza adesso
passano da `senzaCommenti()`.

**La seconda, ed e' peggiore.** Ho scritto due controlli nel browser passando da
un heredoc Python, e i `` delle espressioni regolari sono diventati
**caratteri BACKSPACE (0x08)**: `/<BS>2<BS>/` non combacia con niente, e nei
registri `grep` non li mostra — la riga si legge `/2/`, che sembra giusta. I due
controlli sono diventati rossi su un pannello che funzionava, e ho perso un giro
a cercare il difetto nel codice.

⚠️ **Era gia' successo il 2/8**, e sta scritto dentro `scripts/check-env.mjs`
riga 100: stesso heredoc, stesso ``, stesso 0x08. Li' pero' era finito in una
condizione che doveva *trovare* qualcosa, quindi il gate **restava verde senza
guardare** — molto piu' pericoloso di due rossi. Oggi ho scandito tutti i file
toccati cercando caratteri di controllo: quattro, in un file solo.

### Poi `main` e' diventato rosso, e NON era questo lavoro

`npm audit` interroga il registro **dal vivo**: fra il controllo completo verde
in locale e la corsa su GitHub, quaranta minuti dopo, sono usciti avvisi nuovi
su `image-size`, `nanoid`, `dompurify`, `hono` e `postcss`. Il commit non
c'entrava; il cancello si': `npm audit --omit=dev --audit-level=high` e' uscito
1 e ha fermato tutto.

⚠️ **La misura prima della diagnosi.** Ho rifatto girare il cancello in locale
e usciva 1 anche li' — quindi non era «la CI ha qualcosa di diverso», erano
avvisi nuovi. Il primo tentativo di leggerlo diceva `USCITA=0` perche' avevo
messo `| tail`: e' l'exit code di `tail`. Stessa trappola gia' scritta nei
gotcha, ripresa oggi.

`nanoid` e `dompurify` avevano un rimedio: applicato con `npm audit fix`, tre
aggiornamenti di livello minimo, nessun cambio in `package.json`.

**`image-size` no**, e qui la cosa si fa interessante: l'intervallo vulnerabile
e' `*` — **ogni versione pubblicata**, la 2.0.2 compresa. Non c'e' niente a cui
aggiornare, e il «rimedio» che npm propone e' retrocedere `pptxgenjs` da 4.0.1
a 1.1.5, tre versioni maggiori indietro.

### Il cancello nuovo: `scripts/check-audit.mjs`

Le strade erano tre e due erano sbagliate. Abbassare la soglia a `critical`
vorrebbe dire smettere di guardare **tutti** gli avvisi gravi futuri per non
guardarne uno. Togliere il cancello e' peggio. La terza: dire **quale** avviso
si accetta, **perche'**, e farlo scadere da solo.

I difetti stanno nei lettori **ICNS, JXL e HEIF**. A noi `image-size` arriva
solo dentro `pptxgenjs`, che gira **nel browser** e riceve esclusivamente
immagini che produciamo noi — `sc.toDataURL()` in `pptx-export.ts:116` da' PNG
o JPEG. Nessuno di quei tre formati entra in quel percorso, e non c'e' modo per
un utente di farcene entrare uno.

⚠️ **Le due regole che rendono onesto un elenco di eccezioni**, entrambe
collaudate rompendole:
1. **Scade da sola.** Appena `npm audit` dichiara un rimedio vero (non una
   retrocessione di versione maggiore), il controllo torna rosso *nonostante*
   l'eccezione — perche' la ragione per cui l'avevamo accettata non c'e' piu'.
2. **Un'eccezione che non serve piu' viene segnalata.** Se `image-size` uscisse
   dalle dipendenze, la riga resterebbe li' a perdonare in anticipo un rischio
   che nessuno ha piu' deciso di correre.

E il motivo deve essere lungo almeno 80 caratteri: senza una soglia si finisce
per scrivere «falso positivo» e chiamarlo motivo. Stessa regola dell'elenco in
`check-prove-tradotte.mjs`.

### Resta a Marco

**`CRON_SECRET` su Vercel.** Finche' non c'e', la corsa notturna risponde 503 e
non cancella niente — il resto funziona.

## 7 agosto 2026 (decimo blocco) - voci 80 e 81 chiuse, issue #3 completata

Marco: «procedi con la voce 80, voce 81 e Issue #3 fino al completamento. Non
essere pigro. Finisci il lavoro».

### ⚠️ IL NUMERO DELLA VOCE 80 ERA GONFIATO

Diceva «dieci file, 15 occorrenze». Rimisurato riga per riga: **zero difetti
veri**. Il rilevatore contava (a) le stringhe dentro il MESSAGGIO del `check` —
che nessun browser legge — e (b) le frasi su superfici italiane scritte a mano,
dove la stessa stringa esiste per caso anche nel dizionario: `/roadmap` non
chiama mai `t()`, e il pannello Admin ha la sua mappa in `admin-types.ts:225`.

Conseguenza: l'ordine «prima si sganciano, poi il controllo» che avevo scritto
nella voce **era sbagliato**, ed era una conseguenza del numero sbagliato. Il
cancello si poteva fare subito, e nasce verde.

### 1 · `check-prove-tradotte.mjs`

Cerca i **prefissi** delle stringhe italiane nei file di `e2e/` — prefissi
perche' il difetto del 7/8 stava dentro un'espressione regolare, che la stringa
intera non avrebbe trovato.

Due soglie: 14 caratteri **e tre parole**. Con la sola lunghezza pescava
«dimensione», «pubblicato», «ripristina»: diciassette segnalazioni, nessuna
vera.

Tre esclusioni dichiarate: il messaggio del `check` (virgolette **e apici
inversi** — la prima versione scordava i secondi), le suite che forzano la
lingua, e `AMMESSE` con il motivo obbligatorio.

**Collaudato rimettendo il difetto vero di stamattina**: lo trova e lo nomina.

### 2 · Idempotenza (voce 81)

La decisione in `lib/idempotenza.ts`, con i **tre** casi — e il terzo e' quello
che conta: «prenotata ma senza risultato» risponde `409 in-corso`, NON
«procedi». Due chiamate simultanee altrimenti creerebbero due progetti.
9 unitarie, collaudate invertendo proprio quel caso.

Migrazione v40, `ON CONFLICT DO NOTHING` (una sola istruzione: fra un SELECT e
un INSERT ci sta un'altra richiesta), prenotazione liberata se il lavoro
fallisce.

⚠️ Se il database non risponde **si procede lo stesso**: fra un doppione raro e
un assistente che non crea piu' niente, il primo e' il danno minore.

La prova **deriva** gli strumenti dai nomi invece di elencarli — e ha subito
trovato che `create_complete_project` la chiave non ce l'aveva.

### 3 · Issue #3

`immaginia_duplicate_project` (404 e non 403 su un id altrui: dire «non e' tuo»
confermerebbe che esiste), e `assets:write` preteso **solo quando ci sono
davvero immagini**, perche' gli ambiti si congelano alla creazione del token.

⚠️ **E il registro delle scritture C'ERA GIA'**: nove rotte su dodici chiamano
`logActivity`. Il mio controllo cercava altri tre nomi e non quello. Sesta
ricerca incompleta raccontata come misura, in un giorno solo.

### Non provato

Il giro *due chiamate vere → un progetto solo*: la suite remota usa un token
finto e non tocca il database. Provato il ragionamento e la superficie. Stesso
blocco della cancellazione del cestino — serve il ramo Neon.

---

## 7 agosto 2026 (nono blocco) - voce 81: i retry non devono duplicare

Marco, dopo la misura sulla issue #3: «mettila in coda come voce».

**Il pezzo staccato dalla issue e' UNO SOLO**, e non a caso: degli altri tre
mancanti (`assets:write`, `immaginia_duplicate_project`, il registro delle
scritture) nessuno puo' fare danno adesso. Questo si.

⚠️ **Perche' e' diverso dagli altri tre**: il server MCP remoto **e' vivo** — i
due `.well-known/` rispondono 200 in produzione. Un assistente che chiama
`immaginia_create_project` e non riceve risposta in tempo **rifa' la chiamata**:
ritentare e' il comportamento normale di un client, non l'eccezione. Senza
idempotenza si ritrova due o tre progetti identici.

**Il confine scritto nella voce**: non e' «il campo esiste», e' che **due
chiamate con la stessa chiave restituiscano lo stesso `projectId`** — la
seconda non crea niente e risponde come la prima. La prova e' mandare due volte
la stessa richiesta e pretendere un solo progetto. E vale per **tutte** le
scritture, non solo per la creazione.

Posizione 10, non piu' in alto: oggi gli assistenti collegati sono pochissimi,
quindi il danno possibile e' reale ma raro.

---

## 7 agosto 2026 (ottavo blocco) - la issue #3 non era consegnata

Marco: «chiudi la issue #3 e cancella gli otto rami gia' uniti».

### I rami: fatti, dopo aver verificato

Otto cancellati dal remoto. ⚠️ Prima ho verificato con `git branch -r --merged
origin/main` che fossero **davvero uniti**: i cinque non uniti — i quattro
`agent/*` e `staging` — non sono stati toccati. Cancellare un ramo non unito e'
lavoro perso, e la lista degli otto veniva da un documento, non da una misura.

### La issue: NON chiusa, ed e' il punto

La roadmap e `LANCIO.md` dicevano da giorni «gia' consegnata, si chiude e
basta, non e' una decisione». Prima di eseguire ho rimisurato i nove criteri di
accettazione uno per uno. **Quattro non sono soddisfatti:**

  · scope `assets:write` — zero occorrenze in tutto il repository;
  · `immaginia_duplicate_project` — non esiste, con nessun nome;
  · `idempotencyKey` — zero. E' l'unica difesa contro un assistente che
    riprova e crea tre progetti identici;
  · il registro delle scritture — nessuna traccia in `mcp.ts`.

Vero invece: i due `.well-known/` rispondono 200 in produzione, gli scope
`projects:read`/`projects:write` ci sono, `immaginia_create_project` esiste, i
token hanno `revokedAt`.

Marco, messo davanti alla misura: **lasciarla aperta e correggere le righe.**

### Come nasce un errore cosi', e perche' lo scrivo

Chi scrisse quella frase controllo' **le due cose piu' visibili** — gli
endpoint OAuth e gli scope, che ci sono davvero — e concluse per il resto. Una
verifica parziale raccontata come completa. Poi la frase e' stata **copiata in
`LANCIO.md`**, dove e' diventata un compito per Marco, e da li' e' tornata
indietro come istruzione: lui me l'ha girata in buona fede.

⚠️ E' la quinta volta oggi che trovo la stessa cosa — qualcosa letto invece che
misurato — ma la prima in cui stava per farmi **agire**: chiudere quella issue
avrebbe fatto sparire quattro pezzi di lavoro vero, fra cui l'idempotenza.

### Corretti QUATTRO posti, non due

Marco ne aveva contati due; erano quattro: `LANCIO.md` (riga 87), e in
`ROADMAP.md` la tabella delle issue (211), la voce «Non miei» (481) e il punto
5 dell'audit del 4/8 (1174). `docs/DOVE-SIAMO.md` si e' rigenerato da solo.

⚠️ Il punto 5 dell'audit **non e' stato riscritto**: sotto c'e' un riquadro che
dice che era sbagliato e perche'. Cancellare la traccia di un errore lo fa
ripetere — e questo si e' propagato proprio perche' nessuno vedeva da dove
veniva.

---

## 7 agosto 2026 (settimo blocco) - la prova a vuoto del cestino

Marco: «procedi con la prova a vuoto del cestino». Serve a guardare il numero
PRIMA di accendere una cancellazione che non si annulla.

### La misura che ha motivato tutto: quattro livelli, non uno

Enumerati dalle migrazioni, non a memoria:

  livello 1  `project` — i progetti scaduti
  livello 2  **nove** tabelle con `projectId` (board_card, design_like,
             project_member, project_note, project_review_state,
             project_share_link, project_version, public_design, review_comment)
  livello 3  cio' che punta a `public_design.id`: `design_comment`,
             `collection_item` — portano `designId`, NON `projectId`
  livello 4  `comment_report`, che punta ai commenti del livello 3
  piu'       `user_file`: i file, che pesano nello spazio di una persona

⚠️ Il livello 3 e' quello che si dimentica: cancellando `public_design` senza
seguirlo restano commenti e raccolte che puntano al vuoto. Non da' errore — si
scopre mesi dopo come conteggi sbagliati o pagine che non si aprono.

### Che cosa e' stato fatto

`lib/server/cestino-analisi.ts` fa il giro completo e **restituisce i numeri
senza toccare niente**. La rotta e' `GET /api/admin/cestino-anteprima`, in sola
lettura; il riquadro sta in /admin sotto Manutenzione.

⚠️ **La regola che rende utile quel file**: le query sono le STESSE che usera'
la cancellazione, cambiando `SELECT count(*)` in `DELETE`. Se la prova a vuoto
usasse una selezione diversa non proverebbe niente — direbbe solo che *un'altra*
query trova *altri* dati.

⚠️ E la condizione SQL e' la regola tradotta: `GREATEST("deletedAt", avviso) +
60 giorni`. Deve restare d'accordo con `scadenzaCestino()`, altrimenti la
scheda direbbe «ti restano 12 giorni» mentre il server cancella stanotte.

### Le prove, e i due difetti che hanno preso

5 in browser dentro `smoke-admin-aree`, in **entrambi i casi**. ⚠️ Quello che
conta di piu' e' il caso VUOTO: per i primi due mesi la risposta vera sara'
sempre «zero scaduti», e uno zero senza motivo si legge come un guasto — il
riquadro deve dire anche perche' e da quando. Provando solo il caso pieno, la
schermata che Marco vedra' davvero non sarebbe provata da nessuno.

**Collaudata** togliendo l'elenco delle righe collegate — che e' il pericolo
vero, non il progetto in se': la prova cade.

**E due difetti presi dai cancelli che esistevano gia':**
1. Il pulsante misurava 43,x px e `smoke-admin-mobile` l'ha bocciato: sotto i
   44 il dito sbaglia bersaglio. Ora ha un minimo dichiarato che non dipende
   dal testo — che cambia con la lingua e col fatto che stia contando.
2. (nel blocco precedente) la prova del ripristino pretendeva un cestino vuoto.

### ⛔ Che cosa NON e' stato fatto, di proposito

La cancellazione. Questa e' la lente, non il bisturi. Si accende quando il
numero avra' senso — e comunque non ha niente da cancellare prima del
6 ottobre.

---

## 7 agosto 2026 (sesto blocco) - voce 79: l'avviso, prima della cancellazione

Il secondo punto verde. **Meta' consegnata, e la meta' e' quella giusta.**

### L'ordine non e' prudenza: e' l'unico conto onesto

Il conto alla rovescia NON parte da quando hai buttato il progetto, parte da
**quando l'avviso e' andato online**. Senza questa regola, il giorno
dell'accensione sparirebbe di colpo tutto cio' che sta in cestino da oltre due
mesi — la punizione piu' dura proprio per chi ha buttato le cose prima che la
regola esistesse, e senza che nessuno abbia potuto leggere niente.

Conseguenza, dichiarata ovunque: **nessun progetto puo' sparire prima del
6 ottobre 2026.**

### Consegnato

`lib/cestino.ts` (regola pura, 9 unitarie), il **conto alla rovescia** sulla
scheda dentro il cestino, e la riga nei **termini di servizio**.

⚠️ Il conto usa `orologio` come la data accanto, e per lo stesso motivo:
dipende da «adesso», quindi server e browser calcolerebbero numeri diversi.

⚠️ `deletedAt` **arrivava gia' dal server** nella lista: era il tipo scritto a
mano in `projects-view.tsx` a non dichiararlo. Il conto alla rovescia non
poteva esistere per un dato che c'era gia'.

### Le prove, e i due collaudi

9 unitarie sulla regola — data illeggibile, mezza giornata, scadenza esatta al
millisecondo, e il caso del progetto buttato un anno fa. **Collaudate** facendo
partire il conto da `deletedAt`: 1 rossa su 8.

3 in browser (`smoke-project-views`), nelle due direzioni: nel cestino il conto
c'e' e dice un numero coerente, **fuori dal cestino non compare**.
⚠️ Non si asserisce «60»: il conto dipende da oggi e domani sarebbe 59. Si
pretende cio' che la regola garantisce — un progetto buttato **un anno fa** ha
ancora del tempo. **Collaudata ricostruendo col difetto**: il conto dice
«0 giorni» e la prova cade.

### E una trappola chiusa in `scripts/i18n-add.mjs`

Lo script infilava le chiavi anche in `extra.ts`, che **non e' un dizionario**:
esporta una funzione, e la sua chiusura e' `};` come quella di un dizionario.
Le tre chiavi sono finite **dentro il corpo, dopo il `return`** — file rotto,
`tsc` in errore su quattro righe, e il guasto scoperto lontano dalla causa.
Adesso lo script riconosce la forma (`export const <lingua> = {`) e salta il
resto, dicendolo.

### ⛔ Che cosa manca, con la misura che l'ha fermato

La cancellazione vera. **Non esiste nessun vincolo a cascata sui progetti** —
solo su `users.id`. Cancellare la riga lascerebbe orfani in `project_version`,
`public_design`, `design_like`, `review_comment`, `project_share_link` e
`project_note`, piu' i file nello spazio. Serve una cancellazione
multi-tabella esplicita, e **non c'e' un database di prova** su cui
verificarla: e' il ramo Neon che aspetta Marco.

Il tempo pero' c'e' per costruzione: due mesi.

---

## 7 agosto 2026 (quinto blocco) - voce 70: la home dice chi siamo

Marco: «procedi con i primi due punti verdi». Questo e' il primo.

### Misurato prima di toccare: zero

Zero occorrenze di `llms.txt`, GPTBot, ClaudeBot, PerplexityBot in tutto il
repository. `robots.ts` non nominava nessun assistente. E **la home non aveva
nessun blocco di dati strutturati**: nessuno schema `Organization`, `WebSite` o
`SoftwareApplication` esisteva nel codice. Per una macchina, Immaginia era una
pagina qualunque con un titolo.

### Tre cose

1. **`lib/dati-strutturati.ts`** — un grafo solo, tre entita' collegate da
   `@id`. Una funzione, non nove copie nelle nove home.
2. **`app/llms.txt/route.ts`** — una ROTTA, non un file: l'elenco si deriva
   dalle stesse fonti della sitemap, quindi non puo' diventare falso al primo
   modello nuovo. E non e' una sitemap: le pagine dei singoli modelli restano
   fuori apposta.
3. **`robots.ts`** — undici crawler nominati. ⚠️ Non cambia cio' che e'
   permesso (`*` li ammetteva gia'): cambia che la scelta e' scritta.

### La regola che ha guidato tutto

Non si dichiara cio' che non si fa. Il `SearchAction` c'e' perche' `/gallery`
legge davvero `?q=` (verificato nel codice). Il prezzo si **deriva** da
`PIANI_A_PAGAMENTO_ATTIVI`: finche' e' `false` dichiara `0`, e il giorno che si
accende cambia da solo. Un prezzo scritto a mano sarebbe stata la prossima
bugia viva, su una superficie che resta nell'indice per settimane.

### Il cancello era verde mentre il buco c'era

`test:seo` diceva di controllare i dati strutturati e **avvisava soltanto se
erano zero in tutto il sito**: bastavano le briciole di `/modelli`. Adesso la
home e' guardata per nome e deve contenere le tre entita'; `llms.txt` deve
rispondere E contenere le sezioni.

**Collaudo a costo zero**: gli stessi controlli puntati sulla PRODUZIONE — che
e' lo stato «prima» — danno 4 errori (le tre entita' e il 404 di `llms.txt`).
Sul build nuovo, verdi. Piu' 5 unitarie sulla forma del grafo, collaudate
scollegando le entita': 1 rossa su 5.

### Il secondo punto verde: perche' non e' in questo commit

La voce 79 (cestino a 60 giorni) e' piu' grande di come l'avevo stimata, e
la misura e' questa: **non esiste nessun vincolo a cascata sui progetti** —
solo su `users.id`. Cancellare la riga di un progetto lascerebbe orfani in
`project_version`, `public_design`, `design_like`, `review_comment`,
`project_share_link`, `project_note`. Serve una cancellazione multi-tabella
esplicita, e **non c'e' un database di prova** per verificarla.

⚠️ E il confine scritto nella voce dice l'ordine: **prima l'avviso, poi il
lavoro che cancella**, col conto che parte da quando l'avviso e' online. Quindi
la prossima consegna e' il conto alla rovescia sulla scheda piu' la riga nei
termini — che fa partire l'orologio — e la cancellazione arriva dopo, con
sessanta giorni di margine per costruzione. ⛔ Il tipo della scheda non porta
`deletedAt`: va fatto arrivare dal server al client.

---

## 7 agosto 2026 (quarto blocco) - voce 58: le immagini generate restano

La promessa del 5/8 su `/prezzi` e' mantenuta. **Due decisioni erano di Marco**
e le ha prese prima che scrivessi una riga: **le ultime 100, senza scadenza**, e
**solo per gli abbonati veri**.

### Il bivio che la voce non conteneva

Nel codice «ha il Pro» ha DUE definizioni, separate apposta:
`puoUsareIlPro()` dice si' a tutti durante la beta (e' quella dei modelli
riservati), `haPro()` di `spazio.ts` legge solo l'abbonamento. Il commento in
`abbonamento.ts` spiega perche': «regalare i modelli a chi prova la beta e'
marketing; regalare lo storage e' una bolletta».

Questa voce e' storage, quindi `haPro()`. ⚠️ **Conseguenza: oggi gli abbonati
sono zero, quindi non conserva niente a nessuno.** E' la scelta di Marco, ed e'
scritta perche' nessuno la scambi per un guasto. La promessa diventa vera il
giorno in cui qualcuno paga, senza altro sviluppo.

### Costruito

Migrazione **v39** (`immagine_generata`), `lib/server/immagini-generate.ts`, e
la regola del tetto in `lib/immagini-tenute.ts` — pura, provabile con un array.

⚠️ **Agganciato a ENTRAMBE le strade di generazione.** La seconda e' il ripiego
sullo Space quando i crediti sono esauriti, cioe' quando si genera di piu'.
Coprirne una sola dava «a volte le ritrovo e a volte no».

⚠️ **Scritta `dimenticaFile()`, che non esisteva.** Nessuno cancellava righe da
`user_file`: il totale poteva solo crescere. La potatura e' la prima cosa nel
progetto che distrugge file davvero, e senza quella funzione lo spazio si
sarebbe riempito di immagini **che non esistono piu'**.

### Prove

9 unitarie sulla regola che cancella (**collaudate invertendo l'ordinamento**:
4 rosse su 9) e 4 in browser nelle due direzioni — senza immagini la sezione
non esiste, dopo un **ricaricamento** ci sono, con le miniature che si caricano
davvero (`naturalWidth > 0`). **Collaudate cambiando la forma della risposta**
del server: la striscia sparisce.

⚠️ **NON provato**: il giro completo genera → S3 → database. Vuole un
abbonamento attivo e non ne esiste nessuno; le prove usano un server finto. Si
verifichera' col primo pagante, o con un ramo di sviluppo del database su Neon.

### Aperto di proposito

La striscia sta **solo** su `/genera-immagini`. Nell'editor no: li' ogni chiave
viaggia in 32 dizionari e il margine del budget e' **4.616 byte**.

---

## 7 agosto 2026 (terzo blocco) - il menu diceva due volte la stessa cosa

Segnalato da Marco: «*nel menu c'e' scritto "beta gratuita" due volte*», con il
link a `/it_it#template`. Verificato prima di correggere (regola 15): vero, e
**vivo dal 30 luglio su tutte e nove le home**.

### La causa, e il difetto piu' grande che nascondeva

Due link identici a `/prezzi` nella barra di `_landing.html`. Nascono in
`95d95f6` (rel. 67, «il prezzo esiste»): il commit che ha messo «Prezzi» nel
menu ce l'ha messo due volte. In italiano la traduzione rende «Prezzi» come
«Beta gratuita», quindi si leggeva due volte di fila.

⚠️ **Sotto ce n'era un secondo che dall'italiano non si poteva vedere.** La
traduzione delle etichette e' posizionale e `navOriginal` ne elenca **sei**;
la barra nel frattempo era arrivata a **sette**. «Immaginia o Canva?» e
«Diventa beta tester», aggiunte il 30/7, non erano nell'elenco e restavano **in
italiano** su inglese, portoghese, russo, arabo, cinese, giapponese e coreano.

### Perche' si tolgono invece di tradurle

`/immaginia-vs-canva` e `/beta` hanno **un solo `page.tsx`**, in italiano.
Tradurre l'etichetta avrebbe mantenuto meta' promessa: una voce in giapponese
che apre una pagina italiana e' peggio della voce che manca (regola 17). Il
riconoscimento passa da un **attributo** (`data-solo-it`), non dal testo — ed e'
proprio l'aggancio al testo ad aver prodotto il difetto.

### Due cose imparate scrivendo la prova

1. **`_landing.html` serve i suoi commenti al pubblico.** La prima asserzione
   cercava `data-solo-it` in `page.content()` ed e' diventata rossa per il
   commento che spiegava l'attributo. Identica alla trappola del 27/7. Ora
   legge l'attributo sul nodo, e il commento e' di una riga: quello lungo lo
   scaricavano nove home a ogni visita.
2. **Le asserzioni erano tutte negative.** «Non ci sono etichette ripetute» e
   «non ci sono link solo italiani» restano verdi anche cancellando il menu.
   Aggiunto il blocco sull'italiano che pretende che i due link **ci siano**.

`smoke-editoriale-lingue.mjs`: da 50 a **70 verifiche**, collaudata rimettendo
il difetto — rossa su tutte e nove le lingue, col messaggio che stampa
`Beta gratuita | Beta gratuita`, cioe' le parole di Marco.

### Non toccato, e detto

`replaceAll` agisce su tutto il documento: la riga 241 dice «Prezzi onesti», che
diventerebbe «Beta gratuita onesti». **Non e' vivo** — quella sezione in
produzione e' sostituita dai blocchi del pannello. Mina come la voce 76, non
difetto di oggi.

### E una voce nuova in coda: la 79

Marco: «*i prodotti che sono nel cestino vengano cancellati dopo 60 giorni e
automatizzi tutto con questa regola*». Il cestino oggi non si svuota **mai**.
⛔ Il confine scritto nella voce: il lavoro difficile non e' cancellare, e'
**avvisare prima** — conto alla rovescia sulla scheda, riga nei termini, e il
conto che parte da quando l'avviso e' online. Altrimenti il giorno
dell'accensione sparisce di colpo tutto cio' che e' in cestino da oltre due
mesi, senza che nessuno abbia potuto leggere niente. E' l'unica voce del suo
gruppo con `pubblica` non nullo: una regola che distrugge dati si annuncia.

### E `LANCIO.md` chiedeva a Marco lavoro gia' fatto

Le sezioni «Login con Google», «Login con GitHub» e «Riavvia e controlla»
erano ancora aperte: le chiavi le ha accese lui il **5 agosto**. Verificato in
tre modi (elenco provider, reindirizzamento vero con gli ID client, pulsanti
visti sulla pagina). Ed era marcato «*facoltativo*» il certificato del server
di posta, che e' invece **l'unico modo che ha di rientrare chi perde la
password**: rimisurato il 7/8, ancora autofirmato Plesk.

---

## 7 agosto 2026 (secondo blocco) - la voce 55 e' chiusa: l'attesa si vede

Marco: «*cabla tutte le operazioni, procedi fino al completamento*».

### Che cosa e' stato cablato, e che cosa NON andava cablato

Misurato prima di scrivere codice, invece di fidarsi dell'elenco nella voce:
`filter-sidebar` e `magic-wand-sidebar` hanno **zero `await`** — sono sincroni,
e non hanno niente da far aspettare. La voce diceva «`filter-sidebar` non ha
nessuno stato»: era vero e **non era un difetto**.

Le operazioni vere sono cinque, e adesso hanno tutte i tre stati sull'immagine:
rimuovi sfondo (gia' fatta il 5/8), **gomma magica** (cancella e «estrai come
livello»), **livelli magici**, **animazione** e **ingrandimento**.

⚠️ Nei livelli magici c'erano **due uscite anticipate** — «nessuna scritta e
nessun soggetto» e «l'immagine e' sparita nel frattempo» — che con un `return`
nudo avrebbero lasciato la foto attenuata **per sempre**, con la banda che
scorre su un lavoro gia' finito. E l'animazione non aveva **nessun `catch`**: un
guasto della registrazione faceva lo stesso danno.

### Il manifesto adesso dichiara chi fa aspettare

E' il pezzo che Marco aveva chiesto per nome: «*la prova non e' "l'effetto
compare", e' un controllo che **deriva gli strumenti asincroni dal manifesto dei
plugin**, altrimenti il decimo strumento nasce senza e non se ne accorge
nessuno*».

`EditorPluginDefinition` ha un campo `lento`, e **non e' un booleano**:
· `"oggetto"` = il lavoro avviene su qualcosa gia' sul foglio → l'effetto deve
  stare **sull'immagine**;
· `"pannello"` = il lavoro PRODUCE qualcosa che ancora non esiste (genera
  un'immagine, impacchetta uno zip, carica un file) → non c'e' nessun oggetto su
  cui posare l'effetto, e pretenderlo sarebbe pretendere l'impossibile.

`tests/elaborazione-manifesto.test.ts` legge il manifesto e pretende gli stati.
Uno strumento nuovo o dichiara `lento`, e allora deve essere cablato, o non lo
dichiara — ma la dichiarazione la fa chi lo scrive.

### ⚠️ E il controllo passava per il motivo sbagliato — SESTA VOLTA

Collaudandolo (togliendo il cablaggio da un pannello per vederlo diventare
rosso) e' rimasto **verde**: avevo commentato la riga, e la prova cercava
`erroreElaborazione(` **anche dentro i commenti**. E' la stessa trappola di
`CODA_CANONICA` che pescava il commento invece del codice, e del gate che
leggeva `cestino=1` nella riga che spiegava perche' quell'indirizzo era stato
abbandonato. Adesso i commenti si tolgono prima di cercare, e il collaudo
diventa rosso davvero.

### La prova in browser, perche' il codice giusto non basta

`/dev/elaborazione-preview` monta un canvas vero e i tre stati a comando;
`e2e/smoke-elaborazione.mjs` guarda **12 cose**: che sotto la soglia non compaia
niente, che lo strato abbia **pixel veri** (301x201 misurati, non «esiste nel
DOM»), che stia **dentro la tela e non nel pannello**, che ci siano la banda e
il messaggio, che lo annunci anche un lettore di schermo, che l'errore
**sostituisca** l'animazione e porti il «Riprova», e che a lavoro finito
l'immagine torni limpida.

### E il tetto non si e' alzato

Cablare l'ingrandimento portava `properties-panel.tsx` da 1108 a 1122 righe.
Regola 18: si paga il posto. E' nato `properties/use-upscale.ts` — quarta
estrazione di quel file, dopo `use-report-actions`, `use-feedback-actions` e
`use-piani`. Il pacchetto iniziale dell'editor regge: 418.599 su 423.500 byte.

⚠️ E la prova del manifesto **ha preso lo spostamento**: era rossa finche'
puntava al vecchio file. E' la dimostrazione che guarda il codice e non un
elenco scritto a mano.

### La promessa pubblica e' uscita dalla pagina

La voce 55 era `pubblica`: «*Che si veda che Immaginia sta lavorando*» stava
sulla roadmap pubblica. Adesso e' fatta, quindi la riga e' stata tolta —
promettere una cosa gia' consegnata e' il difetto che la release 73 esiste per
aver chiuso.

---

## 7 agosto 2026 - il canonical che spegneva la crescita, e la 59 chiusa

### La 59 e' chiusa, e l'ha chiusa Marco

Ha aperto un ticket e **la mail e' arrivata**. Era il confine scritto nella voce:
«una mail davvero recapitata per un ticket vero, non una funzione che la
comporrebbe». Ha anche risposto al ticket di `federico@` e l'ha chiuso.

### Il difetto trovato indagando il collocamento, e vale piu' della ricerca

`src/app/layout.tsx:35` dice `alternates: { canonical: "/" }`. Ogni pagina che
non lo sovrascrive **dichiara a Google di essere una copia della home**.
Misurato in produzione il 7/8:

    /d/<id>       -> canonical https://www.immaginia.com
    /u/marcodelia -> canonical https://www.immaginia.com
    /prezzi       -> canonical https://www.immaginia.com/prezzi   (giusto)

⚠️ **Erano le UNICHE due rotte del sito senza canonical proprio, e sono
esattamente le due del livello social**: il design pubblicato e il profilo
pubblico. Cioe' i due anelli del ciclo che Marco aveva deciso il 20 luglio —
«CREA → PUBBLICA → CONDIVIDI → **un altro utente scopre** → USA COME MODELLO» —
erano spenti da una riga scritta altrove. Diciotto giorni.

Il gate SEO non poteva vederlo: **legge la sitemap**, e quelle due rotte nella
sitemap non ci sono. E' la stessa trappola gia' scritta in CLAUDE.md per `/video`
il 27/7: un gate vede solo dove lo si punta.

Corretto: canonical proprio su `/d/[id]` e `/u/[handle]`.

### Il collocamento e' la voce 78

I numeri, misurati il 7/8: **77 pagine pubbliche nostre contro 103.797 di Canva**
(3.926 solo in italiano) e 683 di Kittl. Le nostre sei pagine-strumento hanno
**223-444 parole e nessuna FAQ**; quella equivalente di Kittl ne ha 1.313 con FAQ.

⚠️ **La lezione che ribalta l'istinto, verificata alla fonte: nessun concorrente
e' partito dalla SEO.** `canva.com/create/*` non esiste su Wayback prima del
**marzo 2015**, due anni dopo il lancio; Canva parti' da *blogger outreach* su un
pubblico identificato. Kittl converti' i clienti di un negozio di font. Photopea
scrisse commenti a mano sotto ogni articolo sulle alternative a Photoshop, per
anni. Excalidraw uso' il pubblico Twitter di vjeux. E Show HN funziona per
pubblico tecnico (remove.bg 640 punti) e non per il design: Kittl fece **1 punto**.

### E la 66 passava per il motivo sbagliato

Chiudendo la 59 e' venuto fuori che il controllo delle CHIUSE per la voce 66 era
verde per un accidente: la frase sorvegliata usava `&#187;` mentre la pagina
scrive `»`, quindi non poteva fallire. Corretta. E le voci chiuse sono uscite
dall'elenco «cosa posso fare autonomamente»: una cosa fatta non sta in una lista
di cose da fare, ed e' anche cio' che rende vero quel controllo.

---

## 6 agosto 2026 (quinto blocco) - la voce 66, e la porta che era murata

**Fatta.** Dal pannello si assegna Pro o Ultra a una persona.

### Che cosa mancava davvero

La tabella `piano_assegnato` c'era dal 3/8, la migrazione v38 la creava e
`abbonamento.ts` la **leggeva** per decidere il piano. Ma **nessuna riga del
progetto ci scriveva dentro**: meta' struttura, con la porta murata. Non si
vedeva perche' `BETA_OPEN_ACCESS` rende tutti Ultra — si sarebbe scoperto il
giorno del lancio, cioe' il giorno in cui non deve essere rotto.

⚠️ Un controllo sui tipi non poteva accorgersene: **mancava del codice, non ce
n'era di sbagliato**. E' una famiglia di difetti che nessun cancello attuale
vede, ed e' il motivo per cui `tests/assegna-piano.test.ts` finisce con una
prova che legge i sorgenti e pretende che la scrittura esista.

### Come e' fatta

- `lib/server/assegna-piano.ts` fa il lavoro. La rotta e' un modulo suo,
  `/api/admin/piani`, e **non una rotta dentro `admin.ts`**: quel file e'
  esattamente al suo tetto di 1108 righe e la regola 18 dice che il tetto non
  si alza. Stessa strada gia' battuta da `blog-admin.ts`.
- **E' un registro, non un interruttore**: assegnare AGGIUNGE una riga, lo stato
  corrente e' l'ultima. Cosi' resta scritto chi ha deciso, quando e perche', e
  ogni decisione e' reversibile senza cancellare la precedente.
- Il **motivo e' obbligatorio**. Fra sei mesi «perche' questa persona ha
  l'Ultra?» e' una domanda che si fa davvero, e la risposta o e' scritta li' o
  non esiste. Con una riga mutabile sarebbe stata una falsa garanzia — lo dice
  gia' il commento dello schema, scritto il 3/8.
- **`gratis` e' un'assegnazione, non una cancellazione**: togliere un regalo
  lascia la traccia del regalo. E chi paga con Stripe non perde niente, perche'
  `risolviPiano` prende il piano piu' alto fra le fonti.
- Le assegnazioni si leggono in **una query sola** (`DISTINCT ON`), non una per
  riga della tabella: il 26/7 una lettura per scheda ha esaurito la quota.

### Verifica

`npx tsc --noEmit` pulito · 5 prove unitarie · **prova in browser: 10 controlli
su 10** — la colonna legge l'assegnazione esistente, dice «nessuna assegnazione»
quando non c'e', **rifiuta senza motivo** e lo scrive, manda la richiesta giusta
e aggiorna la riga in loco.

### E una voce nuova, la 77

Marco ha chiesto di rifare `/sign-in`, portando un riferimento visivo:
`Nazia-99/Premium-Sign-Up-Login-UI`. ⛔ **Verificato: quella repository non ha
nessun file di licenza**, quindi per difetto sono tutti i diritti riservati — la
regola 7 dice MIT/Apache/BSD per il codice riusabile, tutto il resto solo
ispirazione. Sono comunque due file, HTML e CSS, zero stelle e un commit: non
c'e' niente di tecnico da prendere. Vale come **riferimento visivo**, e il lavoro
e' guardare e rifare col nostro sistema.

---

## 6 agosto 2026 (quarto blocco) - due mesi di chat riletti, 29 cose ritrovate

Marco: «*hai gia' saltato almeno 10 funzionalita' da inserire nella road map,
forse anche di piu'. Tu hai accesso solo a questa ultima chat e io ti assicuro
che ce ne sono tante di chat tra di noi.*»

⚠️ **Aveva ragione sul fatto e torto sulla premessa: le chat vecchie SONO su
disco**, in `~/.claude/projects/C--*/`. 64 trascrizioni, **557 suoi messaggi dal
18 giugno**, 1,79 milioni di caratteri. Estratti, spezzati in sei e setacciati
uno per uno confrontandoli con ROADMAP.md, CONTINUA.md, CLAUDE.md e il codice.
Ne stimava dieci: **sono ventinove**.

### La forma della perdita

Quindici su ventinove non erano funzioni: erano **regole di lavoro**. Marco
diceva come voleva che si lavorasse, nessuno lo scriveva, e la sessione dopo
ripartiva senza saperlo — quindi lui lo ridiceva. Il conto:
· «consegna finito, non a pezzi»: **sette volte in quattordici ore**
· «dammi link ed etichetta esatti»: **cinque volte in tre giorni**
· «non alzare il tetto del budget»: **sei volte**
· «fallo tu invece di darmi una guida»: **quattro volte in venti minuti**
Sono diventate le **regole 11-20 di CLAUDE.md**, con la citazione che le motiva.
`CLAUDE.md` e' l'unico file riletto a ogni avvio: e' l'unico posto dove una
preferenza sopravvive.

### Tre modi di sparire

1. **Mai scritta.** Detta a voce, risposta a voce, finita. Il caso peggiore e' il
   **motore musicale** (voce 65): il 31/7 Marco ha CONSEGNATO la classifica delle
   repository con le licenze verificate, e la voce 2f dice ancora oggi «serve che
   Marco riporti le repository». Il suo lavoro e' andato perso, e intanto il
   piano Ultra vende «30 canzoni al mese».
2. **Scritta solo in un commento nel codice.** Per la roadmap non esiste: la
   pubblicazione del video sulle reti (71), le dieci schermate da telefono (67),
   il primo articolo con la copertina (74), «Progetti» che duplica «Home» (75).
3. **Scritta al contrario.** La voce del sito gemello (68) DICHIARA
   INSORMONTABILE un ostacolo che era gia' stato risolto e confermato gratuito
   il 2/8: il *Protection Bypass for Automation*.

### La piu' grave e' la 66

Dal pannello admin **non si puo' assegnare Pro o Ultra a nessuno**. La tabella
`piano_assegnato` esiste, la migrazione la crea, `abbonamento.ts` la legge — e
**nessuna riga del repository ci scrive dentro**. Oggi non si nota perche'
`BETA_OPEN_ACCESS` rende tutti Ultra: si scoprirebbe il giorno del lancio, che e'
il momento peggiore possibile.

### Una mina, non un difetto vivo

`_landing.html` — il file che serve tutte e nove le home — contiene ancora
«Primi 500: 4,90 € a vita», «9,90 € / mese» e «200 GB»: i prezzi sostituiti il
30 luglio. **Misurato oggi: quei numeri non arrivano al pubblico** (`/` e `/it`
non li contengono, `/prezzi` dice 5,90 e 7,90). Ma chiunque riabiliti quel blocco
pubblica un prezzo sbagliato in nove lingue. E' la voce 76.

### Da chiedere a Marco

Il 6/8: «*non vedo il collocamento*». La parola non esiste in nessun file del
repo e non ho una lettura sicura — collocamento sul mercato? negli store? una
parola trasformata dalla dettatura? Meglio chiedere che aprire una voce sbagliata.

---

## 6 agosto 2026 (terzo blocco) — il confronto con Kittl, e tre voci nuove

Marco ha segnalato **kittl.com** («fa piu' o meno quello che volevamo fare noi»)
e ha chiesto un'analisi non superficiale. Sei sonde previste, due arrivate
(funzioni e font); template e nomi brevi restano da fare.

⚠️ **Metodo, e una lezione**: le prime due volte la ricerca girava come workflow
in background ed e' morta con il processo, **due volte, senza lasciare nulla in
cache** (journal a zero risultati). Le attese lunghe in background non
sopravvivono all'uscita del processo: se un lavoro deve arrivare, va fatto
girare DENTRO il turno.

### I tre buchi, e perche' sono voci e non appunti

⚠️ **Li avevo scritti in chat e non in roadmap**, e Marco me l'ha chiesto: e'
esattamente il difetto del 4/8, quello per cui esiste `CODA_CANONICA`. Una
lacuna che vive in una conversazione **non esiste**. Corretto lo stesso giorno.

- **62 — effetti veri sul testo** (pos. 8). Oggi c'e' solo `props.curve`. Loro
  hanno arch, wave, flag, mesh, ombre a blocco e 3D, texture nelle lettere.
  Miglior rapporto resa/costo: tutta canvas, zero modelli, zero GPU.
- **60 — vettoriale AI e vectorizer** (pos. 11). L'unica differenza che si vede
  in tre secondi. Due lavori distinti: il vectorizer raster→SVG si fa in casa,
  la generazione vettoriale pretende un modello da scegliere e misurare.
- **61 — un ingresso solo per l'AI** (pos. 12). Il motore difficile **c'e' gia'**
  in `api/mcp.ts` — schema comandi, coda, proposte che una persona conferma — ma
  parla solo agli assistenti esterni. Manca la superficie dentro l'editor.

### I font: la premessa era sbagliata, in nostro favore

Kittl **non** ha migliaia di font: dichiara **1.400 stili** = 200-350 famiglie,
contro le nostre 155. Divario 2×, non 20×. E **non li mette dietro il piano a
pagamento**: fanno pagare l'uso commerciale dell'export.

Il tetto per noi e' **2.096 famiglie**, l'intero catalogo `@fontsource` che gia'
usiamo: **zero euro di licenze**. Il costo vero e' il manifesto CSS (oggi 231
`@import` statici, 389 KB grezzi; a 2.096 famiglie ~450 KB gzip che bloccano il
primo disegno) e la **curatela**. Un catalogo con font a pagamento va scartato,
non prezzato: Adobe Fonts vieta per nome il nostro caso, MyFonts esclude il
SaaS-come-prodotto. Tutto questo e' finito nella **voce 37**.

🔴 **Una non conformita' trovata, mezza giornata**: la OFL vuole che copyright e
licenza accompagnino la distribuzione, e non abbiamo una pagina di attribuzioni
dei font. Anche questa e' nella voce 37.

### E tre voci del «non inseguire» vanno rimesse in discussione

La roadmap elenca nove lavori da non rincorrere. Kittl ne ha spediti **tre in
quattro mesi**: CMYK, video AI 4K, stampa e spedizione. La decisione fu presa
quando erano rari. Non e' un motivo per copiarli in blocco: e' un motivo per
riguardarli.

---

## 6 agosto 2026 (secondo blocco) — voce 59: un ticket adesso sveglia qualcuno

La meta' che e' codice e' fatta. Ogni richiesta aperta dal Centro assistenza
manda una mail a `SUPPORT_ALERT_TO` — o al superuser, che di norma e' gia'
configurato. Dentro: oggetto nel soggetto (con `[urgente]` quando la categoria
e' *account*), mittente, categoria, priorita' e **il testo per intero**. Una
notifica che dice solo «hai un ticket» obbliga ad aprire il pannello per capire
se e' urgente, e chi la legge al telefono la rimanda a dopo.

**Tre regole la tengono innocua**, e stanno scritte in `lib/server/ticket-avviso.ts`:
l'invio parte DOPO la scrittura e non viene atteso (`void`), quindi una posta
giu' non puo' far fallire l'apertura di un ticket; nei log finisce solo l'ID, mai
il corpo — nei ticket ci finiscono email, indirizzi e ogni tanto password scritte
per sbaglio; e senza destinatario non spedisce a nessuno invece di inventarsi un
indirizzo.

### La prova apre un server SMTP vero

La voce diceva: «una mail davvero recapitata, non una funzione che la
comporrebbe». Quindi `tests/ticket-avviso.test.ts` **apre un server SMTP** su
una porta libera, manda l'avviso e legge il messaggio arrivato sul socket.
Collaudata togliendo lo scappamento: diventa rossa e dice «il tag e' passato
intero».

⚠️ **Le prime asserzioni erano sbagliate, e in un modo istruttivo**: sostituivo
`=3D` con `=` «per leggere meglio», e cosi' trasformavo `onerror=3Dalert` in
`onerror=alert` — la prova gridava a un XSS che si era inventata da sola,
mentre la mail era corretta. Adesso il quoted-printable si decodifica per
davvero. Stessa famiglia della «verifica che passa per il motivo sbagliato»,
girata al contrario: una che FALLISCE per il motivo sbagliato manda a
correggere codice sano.

### E una cosa che si vedeva solo guardando la mail vera

Il pie' di pagina di `shell()` dice «Ricevi questa email perche' fai parte di un
progetto su Immaginia» — falso per un avviso che va al proprietario. Adesso e'
un parametro. Una riga sbagliata in fondo a una mail che si legge tutti i giorni
si smette di leggere, e con lei si smette di leggere la mail.

### La seconda meta' non e' codice

E' la **regola 8 di CLAUDE.md**: un ticket si INDAGA — causa misurata,
correzione proposta per iscritto con file e riga — e poi ci si ferma. Il motivo
l'ha dato la giornata stessa: sotto «il cestino e' vuoto» c'erano DUE difetti, e
il secondo non si sarebbe mai visto partendo a correggere il primo.

### E infatti non e' arrivata — un `void` non basta su Vercel

Marco ha aperto un ticket: **nessuna mail**. Codice online (`/api/health`
riporta la revisione `55cd2427dc38`, che e' il commit), database sano.

La causa e' un errore mio, e di quelli che in locale non si vedono: avevo
scritto `void avvisaDelTicket(...)` **di proposito**, per non far aspettare al
cliente un server di posta. Il ragionamento e' giusto su un server sempre
acceso; su Vercel **la funzione viene congelata appena ha risposto**, e una
promessa lasciata andare puo' non arrivare mai in fondo. E' la stessa famiglia
del `.next` condiviso fra due server: **l'ambiente in cui gira cambia il
significato del codice**, e una prova locale non lo dice.

La correzione e' `after()` di `next/server` (stabile in 15.5.21, e nessuno lo
usava ancora nel repo): la risposta parte subito e la funzione resta viva finche'
il lavoro non e' finito. Il `try` attorno non e' pignoleria: fuori da una
richiesta `after()` **lancia**, e se lanciasse dentro la rotta il `catch`
risponderebbe 503 per un ticket gia' scritto — un avviso perso diventerebbe un
ticket che sembra fallito. La ricaduta e' provata.

⚠️ **E la diagnosi non deve costare un altro giro.** Le cause di «ho aperto un
ticket e la mail non e' arrivata» sono due — manca il destinatario, oppure la
posta non parte — e stavano in due posti, nessuno dei quali visibile senza i log
di Vercel. Adesso il pannello SMTP dice in chiaro se un destinatario c'e' e da
quale variabile arriva (solo il booleano e il nome: l'indirizzo non serve a
nessuno li'). Il pulsante di prova risponde all'altra meta'.

⛔ **Cosa manca per chiudere la voce**: una mail recapitata per un ticket VERO in
produzione. Non posso farlo io — servirebbe aprire una richiesta da un account
reale.

---

## 6 agosto 2026 — il Centro assistenza era spento da quattro giorni

Un cliente (`federico@`) ha scritto a Marco a parte: «progetto in bozza, lo
sposto nel cestino, nel cestino non c'e' nulla». Aveva provato ad aprire un
ticket e il Centro assistenza gli aveva risposto **«Il supporto non e'
disponibile in questo momento»**. Due difetti, non uno.

### Il supporto: una colonna, quattro giorni, zero righe di log

`db.select().from(tickets)` non chiede `SELECT *`: elenca in SQL **tutte** le
colonne dichiarate nello schema drizzle. Il 2/8 (commit `1934568`, release 95)
`roadmapTitolo` e' entrata in `schema.ts` e nella migrazione **manuale** v37 —
ma **non** in `ensureSupportTables()`, che e' la rete di sicurezza nata apposta
per non dipendere da un clic su `/admin/migrate`. Da quel momento ogni lettura
dei ticket moriva con `42703`, con il database perfettamente sano.

Non si e' visto per quattro giorni perche' **l'errore veniva cancellato**: tre
`catch` nudi, nessun `console.error`, e la rotta rispondeva **200** con
`{data: [], unavailable: true}`. Nei log di Vercel non c'era niente da leggere,
e all'utente arrivava sempre la stessa frase — indistinguibile fra «riprova» e
«e' rotto da giorni».

**Il discriminante che ha chiuso la diagnosi** e' che due rotte accanto si
comportavano in modo opposto sullo stesso guasto: l'ELENCO dei ticket nel
pannello admin usa `SELECT t.*` e funzionava, mentre APRIRE un ticket usa
`db.select().from(tickets)` e falliva. Marco l'ha verificato in trenta secondi:
«6 ticket attivi su 6» nell'elenco, «Impossibile aprire il ticket» aprendone uno.

E i due ticket del cliente **c'erano**: l'`INSERT` elenca le colonne
esplicitamente, quindi la creazione riusciva. Il toast di errore arrivava dopo,
rileggendo il thread appena creato. Lui credeva di non essere riuscito a
scrivere, e intanto ne aveva aperti due.

### Cosa e' stato fatto

- `roadmapTitolo` aggiunta a `ensureSupportTables()`: la rete torna a bastare.
- I quattro `catch` ciechi del supporto (tre in `tickets.ts`, uno in `admin.ts`)
  adesso scrivono. Il messaggio all'utente non cambia; quello nei log si'.
- **`tests/rete-di-sicurezza-schema.test.ts`**: confronta meccanicamente lo
  schema drizzle con i bootstrap `ensure*Tables()` e diventa rosso se una
  colonna dichiarata non e' creabile dalla sua rete. E' la classe intera, non
  questo caso. Collaudato togliendo la correzione: nomina colonna e funzione.
- Voce **59** in coda: un ticket deve **avvisare per mail**. Il 6/8 due ticket
  identici sono rimasti nel database senza svegliare nessuno.

### Il cestino: DUE difetti, non uno

`projects-section.tsx:77` leggeva `?cestino` in un effetto con le **dipendenze
vuote**: partiva solo al montaggio. Premere «Cestino» e' una navigazione
morbida, non rimonta niente, quindi la scheda restava su «attivi». Misurato
cinque giri su cinque: **zero** richieste al cestino. E l'evidenziazione si
spostava lo stesso, perche' la barra correggeva a mano il proprio stato:
l'interfaccia diceva «sei nel cestino» mostrando l'elenco dei progetti attivi.

Correggendo il contenuto e' venuto fuori il **secondo** difetto, che dal codice
non si sarebbe mai indovinato: da `/dashboard` a `/dashboard?cestino=1` —
**stesso percorso, altra query** — la navigazione di Next **si perde circa una
volta su tre**. Il clic arriva, `preventDefault` viene chiamato, e poi non
succede niente. Ogni voce della barra che punta a un percorso DIVERSO arriva 5
volte su 5. Non e' l'idratazione (fallisce anche aspettando che la rete si fermi
e altri otto secondi) e non e' lo stato della barra (tolto, e restava).

⚠️ **Ho creduto per un giro che la causa fosse lo stato della barra**, perche' la
sola voce che lo cambiava era anche la sola verso lo stesso percorso: due cose
confuse in una. La prova che sembrava confermare l'ipotesi la confermava per il
motivo sbagliato.

**Cosa e' stato fatto**

- `dashboard/page.tsx` legge `searchParams` nel **server** e passa un booleano
  fino a `ProjectsSection`. Niente `useSearchParams` sul ramo, niente lettura di
  `window` durante il render, e la prop arriva aggiornata a ogni cambio di query.
- La barra non tiene piu' una **copia** dello stato del cestino: legge
  l'indirizzo. Il confine `Suspense` che `useSearchParams` pretende sta in
  `sidebar.tsx` e avvolge solo la barra — non «tutto il ramo», che era il timore
  scritto nei tre commenti precedenti.
- **Il cestino ha un percorso suo**, `/cestino`. E' cio' che chiude il secondo
  difetto: 8 giri su 8. `/dashboard?cestino=1` continua a funzionare.
- `smoke-project-views.mjs` adesso **preme il pulsante** invece di guardare solo
  l'`href`: e' il buco da cui e' passato tutto. Il commento dice anche cosa la
  prova NON dimostra — la pagina di anteprima non ha sessione e ha una copia
  propria dei filtri.
- Il controllo in `check-roadmap-consistency.mjs` cercava `cestino=1` nel
  sorgente della barra: quella stringa **c'e' ancora, nel commento** che spiega
  perche' l'indirizzo e' cambiato. Sarebbe rimasto verde raccontando il passato.
  Riscritto su forme che in un commento non compaiono. E' la quinta volta che
  questo progetto paga «un gate che cerca una stringa non distingue il codice
  dalla prosa che lo descrive».
- ⚠️ **Ho lanciato solo il gruppo `core` e main e' andato rosso**: la stessa
  lezione del 5/8, un gruppo piu' in la'. In `social`,
  `test-mobile-recovery.mjs` verificava «il Cestino diventa attivo al clic» —
  cioe' **esattamente il meccanismo tolto**, che era la causa di entrambi i
  difetti. La prova e' stata RIBALTATA, non adattata: a indirizzo fermo il
  Cestino non deve accendersi. Dopo un cambio di navigazione si lancia
  `npm run staging`, che gira tutti i gruppi della CI, non quelli che sospetti.

---

## 5 agosto 2026 (ottavo blocco) — OAuth acceso, e il collegamento degli account

Marco ha messo le chiavi Google e GitHub su Vercel. Misurato subito:
`/api/auth/providers` in produzione espone `credentials`, `github`, `google`.

### Il difetto trovato da Marco in un minuto

Entrando con Google su un'email già registrata: «Email o password non validi».
La riga era `t("auth.error.invalid")` **fissa per qualunque codice**.

### La misura che ha deciso il disegno

Marco: «non assumere che `signIn(provider)` con una sessione JWT colleghi da
solo». Eseguito `handleLoginOrRegister` (la funzione vera di `@auth/core
0.41.3`) con adapter in memoria e JWT vero: **14/14**. Con sessione attiva
Auth.js chiama `linkAccount` da sé; senza, rifiuta; su un account di un altro
utente, rifiuta; con cookie non verificabile, rifiuta. `sameSite: "lax"`, quindi
il cookie arriva davvero al callback.

**Conseguenza**: nessun callback `signIn` a mano, nessuna transazione.

### Il secondo difetto, e l'errore che avrei fatto senza misurare

Con sessione attiva, `/sign-in?error=…` rimbalzava a `/` per tutti e tre i
codici: il messaggio spariva. Corretta **una** condizione in `sign-in/page.tsx`,
non `pages.error` che vale per tutta l'autenticazione.

### ⚠️ Tre inciampi miei, tutti della stessa famiglia

1. Due `eslint-disable` per una regola che questo ESLint non registra → lint rosso.
2. Tolta la direttiva, il budget restava a 47: a contare era **il mio commento**
   che nominava la stringa per dire di non averla usata.
3. Il test sulla forma della risposta falliva perché **il mio commento** elencava
   i campi vietati.

Tre volte lo stesso schema: **un gate che cerca un testo non distingue il codice
dalla prosa che ne parla.** Rimediato scartando i commenti prima di cercare, come
già fa `check-roadmap-consistency` per `PIANI_A_PAGAMENTO_ATTIVI`.

### Che cosa resta

**Voce 57**: «Scollega», col divieto di togliere l'ultimo metodo. Rinviata da
Marco sapendo il motivo. E due cose sue: il giro vero con Google dopo il deploy,
e la collisione concorrente — che richiede un ramo Neon.

**Verifica**: `npm run check` 0, 1972 test, CI verde su 5 job, PR #17 unita.

---

## 5 agosto 2026 (settimo blocco) — Premi e Impostazioni sotto l'avatar

Marco: «ora fai la voce 51 e 52». Fatte. Il pezzo che vale la pena rileggere non
sono le due voci: è che **il budget ha bocciato la prima versione** e la
correzione ha lasciato il progetto meglio di come l'ha trovato.

### Le due voci

Fuori da `DEST` in `sidebar-routes.tsx` (il gruppo `IN_FONDO` scende da quattro
voci a due), dentro `user-menu-analytics.tsx` come **collegamenti veri**
(`asChild` + `<Link>`). Le montano le due testate della Dashboard passando
`VociMenuDashboard` a `extra`: **mai dentro `user-button.tsx`**, che è montato
anche nella testata dell'editor. Zero chiavi di traduzione nuove.

### ⚠️ Il budget, e le due ipotesi misurate

Prima versione: **423.695 / 423.500**, 195 byte oltre.

- Ipotesi 1 (**sbagliata**): il costo è il confine di modulo del file nuovo.
  Unendo tutto al modulo esistente: **423.695, identico al byte**.
- Ipotesi 2 (**giusta**): è l'icona `Gift`, **335 byte**, in un chunk condiviso
  che l'editor scarica. `Settings` no — era già nel grafo.

Nessuna delle due l'ho dedotta: due build, due misure.

**Pagato invece che alzato il tetto** (regola della release 40, e divieto
esplicito di Marco del 4/8): estratte le 29 chiavi di `support.*` in
`en-support.ts`, un pezzo della voce 32. **Margine da 140 a 1.042 byte.**

### Il controllo nuovo, e il suo collaudo

`check-quality-budgets.mjs` adesso pretende che chi usa le chiavi di un
`en-*.ts` ne registri il modulo. ⚠️ **La prima stesura accusava quattro file
giusti** (importati solo da chi registra): la registrazione è **transitiva**, e
ora si calcola a punto fisso sul grafo degli import. Collaudato togliendo la
registrazione da `report-dialog.tsx`: rosso, col nome del file; rimessa: verde.

### Prove

`tsc` · `lint` · budget · `test-analytics-mie` **22/22** ·
`test-mobile-recovery` **205/205** · `test-support-collaboration` **11/11**.

### ⚠️ E `main` è diventato rosso lo stesso — l'errore vale più delle prove

La corsa su `d6b03e0` è caduta: `test-sidebar.mjs`, **20 ok e 1 fallito**, «voce
Impostazioni account → /account». Il prodotto non c'entrava — la produzione
serviva `d6b03e0` con `status: ok` e il menu funzionava. Quella riga pretendeva
`/account` **dentro la barra laterale**, cioè il mondo di ieri.

**Perché mi è sfuggita, e non è distrazione.** Prima di spingere avevo cercato
le prove toccate e ne avevo corrette **due** — `test-analytics-mie` e l'ordine
scritto a mano in `test-mobile-recovery` — e avevo lanciato **solo quelle due**.
`test-sidebar` sta nel gruppo `core`, che non avevo eseguito, e conteneva
**esattamente la stessa classe di asserzione** che avevo già corretto altrove:
un elenco di `href` attesi scritto a mano.

**La regola che ne esce**: cercare i file giusti non basta, perché una prova
sbagliata la trovi solo se la esegui. Dopo una modifica alla navigazione si
lancia il **gruppo** (`npm run test:e2e:core`), che è l'unità che gira in CI —
non le singole suite che si sospettano.

Corretta invertendo l'asserzione, nella forma già usata per Billing dal 19/7 e
per Analytics dal 3/8, e **aggiungendo la riga su `/premi`** che prima non
esisteva: era possibile rimettere quella voce nella barra senza che niente
diventasse rosso.

---

## 5 agosto 2026 (sesto blocco) — La carta stampabile, e due residui della riconciliazione

Marco ha segnalato [incompetech.com/graphpaper](https://incompetech.com/graphpaper/):
77 generatori di carta stampabile. **Verificato in browser, non dedotto** — e le
tre misure che decidono la voce sono queste.

1. **Licenza CC0 1.0, pubblico dominio**, letterale sulla pagina: «This file and
   the PDFs it produces are released under CC0 1.0 (public domain). Based on the
   original Perl graph paper generators by Kevin MacLeod.» È **sopra** la soglia
   della regola 7, che pretende MIT/Apache/BSD: CC0 non chiede nemmeno
   l'attribuzione. La metteremo lo stesso.
2. **I generatori non scrivono un PDF.** Ognuno è un oggetto
   `{id, name, blurb, spacing, weight, extras[], draw(p)}`, e `draw` restituisce
   una **display list** di sole **sette primitive** — `L` linea, `P` polilinea,
   `D` disco, `C` cerchio, `T` testo, `R` rettangolo, `S` stile. Il PDF nasce
   **dopo**, in `dlToPdfOps(p, dl)`: **3.180 caratteri, l'unico punto del file
   che conosce il formato d'uscita**. Il lavoro non è portare 77 generatori — è
   scrivere **una funzione gemella** verso Fabric, e arrivano tutti insieme.
   Anche gli `extras` sono dichiarativi (undici tipi di controllo), quindi il
   pannello dei parametri si genera invece di scriverne 77.
3. **Un file HTML solo, 447 KB, zero risorse esterne** — misurate con
   `performance.getEntriesByType('resource')`: nessuna richiesta oltre al
   documento. **Non è su GitHub** (cercato: l'unico repository col nome giusto è
   un altro progetto) e non serve — l'applicazione **è** il sorgente, e il sito
   la offre sotto il titolo «Copy, Remix, Reuse».

⛔ **Il confine sul peso**: ~238 KB di JavaScript **non** entrano nel pacchetto
iniziale dell'editor, che ha **140 byte** liberi. Si caricano con `import()` alla
prima apertura dello strumento — la strada già presa per la penna Bézier, e qui
più giusta ancora: nessuno apre l'editor per caso volendo carta millimetrata.

⚠️ **Da non confondere con `grid-guides.ts`**, che disegna su `contextTop` ed è
**esclusa da export e salvataggio per costruzione**: quello è un aiuto al
disegno, questa è il contenuto. Verificato: nessuna sovrapposizione.

### E due cose che la riconciliazione aveva lasciato indietro

La PR #16 ha unito il lavoro pendente mentre giravano queste verifiche, e due
pezzi non erano passati. Nessuno dei due era invisibile — bastava rileggere.

- **Tre residui di «listino»**, la parola che Marco ha chiesto di sostituire
  ovunque con «la pagina dei prezzi»: uno nell'indice di priorità di ROADMAP.md,
  due in questo file. La tabella era stata aggiornata, l'indice no.
- **L'ordine di priorità era tornato quello di prima**, con le quattro richieste
  del 5/8 appese in fondo (posizioni 27-31) e la voce **39** — chiesta da Marco
  il **18 luglio** — di nuovo in posizione 19, sotto undici lavori che nessuno
  aveva chiesto. Rifatto: adesso la 39 è in 9 e la carta in 10.

**Gate**: `test:roadmap-consistency` **561 OK, zero FAIL, uscita 0**; `tsc`
pulito. **32 voci aperte**, 32 posizioni consecutive.

---

## 5 agosto 2026 (quinto blocco) — La coda riconciliata, e una richiesta che non si può soddisfare

Sul clone erano rimasti **sette** file modificati e mai committati, non i cinque
che ci si aspettava: oltre a `ROADMAP.md`, `CONTINUA.md`, `docs/STATO.html`, il
gate e la pagina pubblica, anche `src/lib/changelog.ts` e
`docs/immaginia-roadmap.html`. Seguire l'elenco atteso alla lettera avrebbe
lasciato indietro lavoro vero.

### La scoperta che ha cambiato il lavoro

Quel lavoro locale aveva codificato **le stesse richieste** con numeri diversi:

| locale | già pubblicato |
|---|---|
| 47 Impostazioni sotto l'avatar | **51** |
| 48 Premi sotto l'avatar | **52** |
| 49 stato di elaborazione | **55** (chiesta oggi) |
| 50 dossier sul marchio | **53** |

⚠️ **Tenere entrambe avrebbe messo quattro requisiti in coda DUE VOLTE** — che
è esattamente la deriva contro cui esiste `check-roadmap-consistency`. I numeri
pubblicati non si rinumerano, quindi il **contenuto** di 47-50 è stato travasato
dentro 51-54 e 55. Nessuna riga di quel lavoro è persa, nessun requisito compare
due volte. Le voci pubblicate erano abbozzi; adesso portano le misure vere.

### Che cosa è stato conservato, e vale più dei numeri

- **La 51 dice dove NON mettere l'icona**: `user-button.tsx` è montato anche
  nella testata dell'**editor**, e il 3/8 metterci `BarChart3` ha sforato il
  tetto di **191 byte**. Il margine è 148.
- **La 52 dice la conseguenza**: `/premi` passa a due clic di distanza mentre la
  voce 35 («ricompense che si sentono») è aperta. Non è un veto, è un fatto che
  deve stare accanto alla decisione.
- **La 55 parte da un censimento**: l'effetto non c'è su **nessuna** operazione.
  Undici pannelli hanno lo stesso `Loader` dentro un pulsante, `filter-sidebar`
  non ha nessuno stato. Cioè lo spinner generico che Marco esclude è oggi
  l'**unico** meccanismo del prodotto.
- **La 53 dichiara il proprio limite**: una banca dati dice se un marchio
  *esiste*, non se il nostro *confliggerebbe*. Quel giudizio è di un consulente.

### La richiesta che non si può soddisfare

⚠️ Il dominio chiesto da Marco **non è registrabile, e non per prezzo**: il TLD
non esiste nella radice DNS. Misurato in prima persona, non ereditato: una
richiesta NS per quel TLD a `8.8.8.8` torna **NXDOMAIN**, mentre la stessa per
`ai.` risponde con i server di `nic.ai`. Non c'è nessun registro a cui chiedere.

Chiederlo a un rivenditore avrebbe dato «non disponibile» — la risposta giusta
per il motivo sbagliato, e nessuno se ne sarebbe accorto. Resta la decisione su
`.ai`, che costa molto più di un `.com`, non ha valore SEO e servirebbe come
redirect e difesa del nome. ⚠️ E l'assenza di DNS **non prova** che un dominio
sia libero: uno registrato e mai configurato si presenta identico.

### Il vincolo su 51 e 52

Restano **due requisiti** — Marco può volerne uno e non l'altro — ma se si fanno
si fanno **insieme**: stessa PR, stessa verifica, stesso rilascio. Il motivo è
misurabile: toccano la stessa lista `DEST`, lo stesso gruppo e le stesse prove, e
la barra del telefono è una griglia a **cinque colonne** con cinque figli
diretti. Spostarne una sola lascia **un buco visibile**, e
`test-mobile-recovery` diventa rossa a 320, 360, 375 e 414 px — com'è giusto.

`roadmap-consistency` **559/559**.

---

## 5 agosto 2026 (quarto blocco) — Quattro richieste di Marco entrano in coda

Solo documentazione: nessuna riga di prodotto. Marco ha chiesto quattro cose, e
adesso hanno un numero, un posto nell'ordine e una riga in ogni superficie che
il gate sorveglia.

- **51 — Impostazioni sotto l'avatar** · **52 — Premi sotto l'avatar**. Sono una
  decisione sola: entrambe sono voci di **account**, non destinazioni di lavoro.
  ⚠️ Vanno fatte insieme alla barra del telefono: quella ha **cinque posti**, e
  liberarne uno senza riassegnarlo lascia un buco — la griglia è a cinque
  colonne, non a «quante ne restano».
- **53 — ricerca legale sul marchio** · **54 — dominio breve alternativo**.
  Sono **ricerche**, non lavori: possono finire con «non adesso».

### Due scelte da spiegare

**Perché 51-54 e non 47-50.** Mentre scrivevo, un'altra sessione aveva 47, 48,
49 e 50 nel proprio lavoro non ancora committato. I numeri di voce non devono
essere consecutivi (il gate pretende consecutive le **posizioni dell'ordine**,
non i numeri): riusarli avrebbe prodotto due voci diverse con lo stesso
identificativo in due rami, e nessun controllo se ne accorge finché non è tardi.

**Perché 53 e 54 hanno `pubblica: null`.** Non è pigrizia, ed è il motivo per
cui il campo esiste (lo usano già 42, 44, 46). Annunciare «stiamo valutando se
registrare il marchio» dice a chiunque legga che oggi **non** è registrato. E
scrivere su una pagina indicizzata il dominio che vorremmo comprare è il modo
più rapido per trovarlo già preso, a un prezzo deciso da chi l'ha letto lì. Per
la stessa ragione **il nome del dominio non è scritto in nessuno dei file**:
sta nella richiesta di Marco del 5/8.

### Il file conteso

⚠️ `ROADMAP.md`, `docs/STATO.html`, `check-roadmap-consistency.mjs` e la pagina
pubblica erano **tutti e quattro occupati** da modifiche non committate di
un'altra sessione sul clone principale. Questo blocco è stato scritto in un
**worktree separato su `origin/main`**, senza toccare quel lavoro. Quando l'altra
sessione committerà ci sarà un conflitto su questi file: è normale, è visibile, e
si risolve. Committare il clone com'era avrebbe invece spinto a metà il lavoro di
qualcun altro — il guaio del 27/7, che CLAUDE.md descrive per esteso.

Qui dentro c'è anche la **nota di roadmap su `aria-current`**, che era rimasta
fuori dalla PR #14 per la stessa ragione.

`roadmap-consistency` **557/557** · `tsc` pulito · `lint` pulito.

---

## 5 agosto 2026 (terzo blocco) — La voce attiva si sente, non solo si vede

La navigazione della Dashboard marcava la sezione corrente **solo con due classi
di colore** (`text-violet-700`, `bg-violet-100`) in `sidebar-item.tsx`. Due
conseguenze, e la seconda è quella che si ripete.

**Chi non vede il viola non sa dov'è.** L'informazione «sei in questa sezione»
esisteva unicamente come colore: nessun `aria-current`, quindi per un lettore di
schermo la voce corrente era una voce come le altre.

**E la prova era costretta a leggere uno stile.** `cestinoAttivo`, in
`test-mobile-recovery.mjs`, cercava `/violet-700|violet-100/` nell'`innerHTML`
della voce, perché non c'era altro a cui aggrapparsi. Stessa forma del guaio del
27/7 con le parole tradotte: una classe di stile è fatta per cambiare, un
attributo semantico no.

### Non era un rischio teorico — misurato, non dedotto

Elencando in browser le voci delle due barre con `?cestino=1` attivo: **una
sola** porta `aria-current="page"` (il Cestino, giusto), ma **due** sono viola —
l'altra è `/genera-immagini`, che ha il badge «NOVITÀ» con quelle stesse classi
e non è affatto la sezione corrente. Il vecchio controllo era a **un badge di
distanza** dal diventare verde per il motivo sbagliato: se un giorno il Cestino
avesse guadagnato un'etichetta, la prova avrebbe detto «attivo» di una voce
spenta.

### Che cosa è stato fatto

- `sidebar-item.tsx` rende `aria-current` quando `isActive` è vero: **`page`**
  sulle destinazioni (`Link`), **`true`** sulle altre due forme — l'azione
  (`<button>`) e la voce non ancora navigabile (`<span role="link">`), che non
  sono pagine.
- `test-mobile-recovery.mjs` legge `getAttribute("aria-current") === "page"`.

⚠️ **La discriminazione è dentro la corsa verde**: i quattro controlli del
Cestino *alternano* — vero al clic, falso tornando alla Home, falso con
«indietro», vero con «avanti». Una lettura che non vedesse davvero l'attributo
non potrebbe produrre quell'alternanza.

### Il budget: 35 byte, tetto non toccato

Misurato su **due build pulite** della stessa macchina, con e senza la modifica:
**423.325 → 423.360 su 423.500**. Costo esatto **35 byte**. Margine residuo
**140**.

⚠️ La nota preparatoria parlava di `423.371 → 423.406` e 94 byte di margine:
quei numeri erano corretti sulla base di ieri, ma l'hotfix del consenso ha tolto
`z-[80]` dal JSX e liberato 14 byte. Un numero di budget vale solo insieme al
commit su cui è stato misurato — riportarlo senza rimisurare avrebbe scritto in
CONTINUA.md una cifra falsa.

### Verifica

`npx tsc --noEmit` pulito · `npm run lint` pulito · build di produzione con
`NEXT_PUBLIC_E2E=true` · `npm run test:budgets` verde ·
**`npm run test:e2e:mobile` 205/205**.

⚠️ **Il server non si verifica col codice HTTP.** La 3000 e la 3001 erano
occupate da altri processi; una porta che risponde `200` può essere
l'applicazione di qualcun altro, e la suite girerebbe contro il bersaglio
sbagliato senza accorgersene. Il controllo giusto è **«il log del MIO processo
dice `Ready`»**. Scelta la 3401 dopo aver elencato le porte in ascolto, e
atteso `Ready` nel log del processo avviato da me.

⚠️ **E i file non si copiano da un worktree più vecchio di `main`.** Il worktree
di questo lavoro stava a `0a1567a`: copiare `test-mobile-recovery.mjs`,
`CONTINUA.md` e `ROADMAP.md` per intero avrebbe cancellato **73 righe** del
blocco sul banner del consenso (PR #11) e l'intera voce della PR #13, senza
alcun conflitto e senza alcun errore. Si riparte dalla versione di `main` e si
riapplica **solo** la modifica voluta.

---

## 5 agosto 2026 — Il rosso della PR #11 era la prova, non il prodotto

Il job `browser (smoke)` è caduto su `e2e/test-card-actions.mjs` riga 124. La
barra delle azioni rapide funzionava: si stava mostrando col focus, e la CI ha
misurato `opacity 0.966996` mentre saliva.

### Perché

`transition-opacity duration-150` sulla barra. Il test toglieva il mouse, dava
il focus e leggeva `getComputedStyle(...).opacity` **subito**, pretendendo
esattamente `"1"`: cioè misurava un fotogramma dell'animazione e lo scambiava
per l'esito. In locale la macchina è veloce e la lettura cadeva quasi sempre
dopo la fine; su un runner carico no. La lettura di partenza (a riposo, "0") è
rimasta istantanea — lì nessuno stato è ancora cambiato, quindi non c'è nessuna
transizione da confondere con l'esito.

### Che cosa è stato fatto

- L'opacità si **aspetta** invece di coglierla al volo, e l'invariante resta
  **stretta**: `"0"` o `"1"`, mai una soglia. Una soglia direbbe «abbastanza
  visibile», che non è la domanda; a transizione finita `getComputedStyle` non
  restituisce nient'altro. Se il valore non arriva si legge quello vero, così
  un rosso legittimo dice **quanto** è mancato invece di un `TimeoutError` nudo.
- **Un controllo in più (22, prima 21)**, ed è il pezzo che conta: prima di
  provare la tastiera si aspetta che la barra sia tornata **a 0**. Senza,
  l'attesa poteva accontentarsi di un `"1"` ancora merito del mouse in uscita —
  e la prova sarebbe rimasta verde anche togliendo `group-focus-within` dal
  componente. La «verifica che passa per il motivo sbagliato», stesso angolo
  del proxy immagini del 27/7.

### Verifica

`tsc` pulito · build `NEXT_PUBLIC_E2E=true` ok · **card-actions 22/22** su
server di produzione · **tre giri concorrenti** (macchina in contesa, la
condizione che ha rotto la CI) tutti 22/22 · controprova: al rallentatore (3s)
la lettura vecchia misura `0` e sarebbe fallita mentre la nuova legge `1`, e
disattivando `focus-within` il controllo torna rosso. Fallisce quando deve.

### Nota per chi lavora in un worktree

`next.config.mjs` costruisce gli alias di `onnxruntime-web` e `transformers`
con percorsi **assoluti** dentro `projectDir/node_modules`. In un worktree
senza `node_modules` proprio il build muore su `Can't resolve 'onnxruntime-web'`
anche se il pacchetto c'è nel clone padre: Node risale la gerarchia, un alias
scritto come percorso no. Si risolve con una junction —
`New-Item -ItemType Junction -Path <worktree>\node_modules -Target C:\immaginia\node_modules`.

---

## 5 agosto 2026 — La navigazione del telefono, e la prova che mancava

Marco, dal telefono: «le schermate di Immaginia non sono ottimizzate», con la
fotografia. Nella barra in fondo alla Dashboard c'erano **tredici voci** su uno
schermo da 320 px: l'ultima usciva dal bordo e non si poteva toccare.

### Perché nessun gate l'aveva visto

`test-mobile-recovery` misurava il **rettangolo dell'`aside`** — che stava dentro
il viewport — e restava verde mentre le voci dentro erano tagliate. Il
contenitore rispettava il contratto, il contenuto no. È la stessa forma della
«verifica che passa per il motivo sbagliato» già pagata il 27/7 col proxy
immagini: la prova esisteva e non guardava dove faceva male.

Il secondo motivo è che non si poteva guardare: `/dev/dashboard-preview` **non
eredita il layout `(dashboard)`**, quindi non ha né testata né barra, e tutto il
resto senza sessione reindirizza al login. Da lì «zero difetti» voleva dire
«niente da misurare».

### Che cosa è stato fatto

- **Quattro destinazioni principali più «Altro»**: `.nav-barra` è una griglia a
  cinque colonne; le nove secondarie stanno in un pannello che si apre **sopra**
  la barra (`bottom: 100%`), non dentro — l'`aside` resta 72 px in entrambi gli
  stati, ed è il numero da cui dipende il sollevamento del banner dei cookie.
- **Un'istanza sola** di stato, hook e `FeedbackDialog`: prima erano tre, con
  cinque destinazioni duplicate e `.nav-barra` che aveva **un solo figlio
  diretto** invece di cinque.
- **Feedback e «Passa a Pro» sono pulsanti**, non più link con `href={pathname}`
  — cioè collegamenti alla pagina in cui sei già.
- **Il banner dei cookie non è più coperto**: `body:has(...) .consenso-banner`
  lo solleva di `72px + safe-area`. In CSS e non in JavaScript, perché
  `consenso.tsx` vive nel layout radice e la prima versione con `useEffect` è
  costata **1.392 byte** a tutte le pagine, editor compreso.
- **Anteprima autenticata** (`/dev/dashboard-vera`, undici varianti): anteprima
  del **layout condiviso**; solo il contenuto esplicitamente montato è reale, le
  altre varianti verificano sessione, testata, barra e area del contenuto. In
  produzione fa `notFound()`.

### Il budget, e come è tornato verde senza alzare il tetto

La navigazione nuova sforava. Recuperati **161 byte di margine** spostando
quattro stringhe di classi statiche da `sidebar-routes.tsx` a `globals.css`
(`.nav-desktop-list`, `.nav-desktop-bottom`, `.sidebar-toggle`, il box promo):
le classi Tailwind stanno nel pacchetto JS, il CSS no. E `Escape` è passato da
un listener globale a `onKeyDown` sul pannello, sfruttando il fatto che il focus
è già dentro: −332 byte fra effetto, cleanup e closure.
**423.339 / 423.500.** Il tetto non è stato toccato.

### La prova

`test-mobile-recovery` sale da 100 a **202 controlli** e adesso misura **ogni
figlio**, non il contenitore: 320/360/375/414 px × cinque figli diretti, quattro
href attesi, niente fuori dal viewport, 44×44, nessun doppione nel pannello,
`aside` 72 px aperto e chiuso, Escape con ritorno del focus, Cestino attivo al
clic e dopo avanti/indietro del browser, ordine del gruppo inferiore sul
desktop, banner del consenso cliccabile col pannello aperto.

⚠️ **Il Cestino si misura a pannello aperto**: è una voce secondaria, quindi nel
DOM esiste solo mentre il pannello è aperto. La prima versione lo leggeva dopo
la chiusura e trovava «elemento assente», non «non attivo».

⚠️ **Controllo negativo fatto**: sesto figlio iniettato → rilevato; comando
rimpicciolito con `!important` → rilevato (senza `!important` il CSS lo difende
davvero, `min-height: 44px`); banner senza il sollevamento → −71 px invece di
+1. Una prova che non sa diventare rossa non protegge niente.

---

## 4 agosto 2026 — Voce 9: il workflow n8n, e il codice che nessuno avrebbe provato

Marco: «procedi con il punto 4». Era la voce **9** — SDK plugin e workflow n8n —
quella che sblocca la 33.

### Che cosa mancava davvero

`POST /api/templates/ingest` è la porta per n8n **dal 22 luglio**. In dodici
giorni non ci è passato niente: nel repository n8n era «solo una parola in due
file», e la voce dava per mancante tutto il pezzo. Guardando, mancava **una cosa
sola**: quello che si infila nella porta.

### Il pezzo che fa la differenza: il codice è generato, non scritto

La strada comoda era scrivere il JavaScript dentro un nodo «Code» del workflow.
Sarebbe stato **codice che nessuno può provare**: vive dentro un JSON, su una
macchina in casa, e si scopre rotto quando il modello esce storto. E sarebbe
stato una **copia** della logica — la stessa cosa in due posti, cioè il difetto
già pagato coi due cataloghi di icone il 3/8.

Invece: `features/templates/n8n-payload.ts` è un modulo **puro** con 14 prove, e
`scripts/build-n8n-workflow.mjs` **genera** il workflow estraendo quelle funzioni
e togliendo i tipi. `npm run test:n8n-workflow` — dentro `npm run check` — si fa
rosso se i due divergono. **Collaudato** cambiando una parola nel JSON.

⚠️ **E c'è una prova che vale più delle altre**: esegue il codice **dentro il
workflow** come lo esegue n8n (`new Function` con un `$input` finto). Se la
trasformazione producesse JavaScript rotto, tutti gli unitari resterebbero verdi
e la fabbrica non sfornerebbe niente — in silenzio, su una macchina che nessuno
guarda.

### Due scelte che si vedono all'uso

**`upsertByName` sempre acceso**: n8n riprova da solo quando una chiamata non
risponde, e senza ogni ritentativo lascerebbe un doppione. I doppioni non li
vede chi guarda i log, li vede chi cerca un modello.

**Una riga storta non ferma le altre**: viene marcata con il motivo scritto
(«larghezza fuori dai limiti (50-8000): 5») e le altre proseguono. Il motivo è
per chi guarda n8n: un workflow che fallisce senza dire perché manda a cercare
l'errore nei log di Immaginia, che è il posto sbagliato.

### Il confine, detto invece che taciuto

È una **giuntura**, non una fabbrica di grafica bella: fondo colorato e due
scritte. Dimostra che il giro funziona da capo a fondo e niente di più. La
qualità dei modelli è la **voce 15**.

E la voce 9 resta **mezza aperta**: l'**SDK plugin** — permessi e sandbox — non
è stato toccato. Segnata 🔶, non ✅.

**Verifiche**: `npm run check` verde per intero, 1962 unitarie (14 nuove), gate
del workflow collaudato in rosso e in verde.

---

## 4 agosto 2026 — Voce 32, terza misura: la strada esiste, e la causa era un import

Marco: «procedi con la voce 32». Non l'ho chiusa, ma il giro non è stato a
vuoto: ho trovato **perché** le due strade precedenti fallivano, e il numero che
dice quanto vale il lavoro.

### La causa, che non avevo indagato

Le due strade di stamattina spostavano le chiavi in un modulo e misuravano
**+185 byte invece di −7.000**. Avevo attribuito la colpa alla strategia di
webpack. Sbagliato: la causa era che **`en.ts` importava il modulo estratto**,
sia pure con `import type` — e finché il file che sta nel pacchetto iniziale lo
tocca, webpack li tiene insieme.

### L'esperimento decisivo, e il numero

138 chiavi `video.*` estratte in un modulo che **nessuno importa, nemmeno come
tipo**:

| | |
|---|---|
| prima | 428.709 byte |
| dopo | **422.317 byte** |
| | **−6.392**, e le stringhe spariscono da tutti e 23 i chunk dell'editor |

⚠️ Quella build **non compila** — i 31 dizionari tradotti hanno chiavi che
`TranslationKey` non conosce più. È un esperimento, non una consegna, ed è stato
**ripristinato subito**: `tsc` pulito, budget verdi, tetto non alzato.

### Che cosa lascia a chi riprende

**(1)** Il risparmio è reale: ~6,4 KB per il solo gruppo `video`, su **26 gruppi
estranei all'editor**. L'ordine di grandezza del lavoro intero è **decine di
KB** — contro i 765 byte che il 3/8 avevano fatto alzare il tetto.

**(2)** Il problema da risolvere non è «come divido il dizionario»: è **come
comporre `TranslationKey` senza che `en.ts` tocchi il modulo estratto**. Serve
un tipo che includa le chiavi estratte senza importarle da lì, più un controllo
che impedisca ai due di divergere. È lì che va speso il prossimo giro.

---

## 4 agosto 2026 — I due dubbi, sciolti misurando

Marco: «indaga i due dubbi». Erano le uniche due voci che avevo lasciato senza
risposta invece di indovinare, ed entrambe si sono sciolte **guardando**, non
ragionando.

### (a) Lo storage esterno è ACCESO

Due documenti si contraddicevano: una riga di ROADMAP.md lo dava spento
(`configured:false`, manca `STORAGE_SECRET_KEY`), `docs/CUTOVER-SERVERPLAN.md`
diceva che miniature, avatar e `/api/upload` sono su **Cloudflare R2 dal 27/7**.

Sciolto in un colpo: esiste `/api/storage-status`, **pubblica**, e distingue due
cose diverse — se le variabili ci sono, e se **funzionano**. In produzione:
`configured: true`, sei variabili su sei, e con `?check=1` la prova vera —
«scritto, riletto identico e cancellato» in **456 ms**.

⚠️ **Chi aveva ragione**: il documento del cutover. La riga di ROADMAP.md era
una misura del **24 luglio** rimasta ferma mentre il fatto cambiava — la stessa
famiglia della voce 0f, un testo che nessun controllo può sapere se è ancora
vero.

### (b) La pipeline kanban è COSTRUITA, e lo era dal 25 luglio

`lib/project-workflow.ts`, **cinque giorni prima della Bacheca**: stati
`bozza → lavorazione → revisione → approvato → pubblicato`, ruoli separati, e il
principio scritto nel file — «chi approva non è chi esegue», quindi `approve`
non è concesso a `editor`, perché un flusso in cui l'autore approva se stesso è
un pulsante. Manca **solo** «controllo testi», che non esiste da nessuna parte;
in più c'è «pubblicato», che Marco ha chiesto il 30/7.

⚠️ **Perché restava ⬜, ed è il pezzo interessante.** Un controllo di coerenza
pretendeva la stringa `"Pipeline stile Trello | ⬜"`: **imponeva** quello stato
invece di verificarlo. Un gate che esige una parola non misura niente — tiene in
vita ciò che dovrebbe sorvegliare. Sostituito con il suo contrario: adesso è
rosso se la voce torna a dirsi da fare.

---

## 4 agosto 2026 — Chiuso il lavoro sui tre livelli di abbonamento

Marco: «chiudi tu il lavoro sui piani abbonamento». Era fermo **non committato**
sul clone dal 3/8 alle 16:56, di un'altra sessione, ed è la sua richiesta «la
struttura sia fatta totalmente».

### Che cosa ho trovato, e perché l'ho committato quasi intatto

Il lavoro era **completo e fatto bene**, non una bozza. `features/subscriptions/
piani.ts` è un modulo **puro** — non legge il database e non chiede l'ora, che è
la regola già scritta per `statoAbbonamento` e `filtraPerVista` — con 16 prove.
`lib/server/abbonamento.ts` legge il database e gli passa tutto, invece di
aggiungere un secondo risolutore: sarebbe stato il difetto del 2/8 («ha il Pro»
con due definizioni divergenti) moltiplicato per tre.

⚠️ **La scelta che regge l'insieme**: piano e stato del pagamento sono **due
assi separati**, non uno appeso all'altro. Un Ultra che non paga da un mese ha
livello `ultra` e stato `scaduto`: non può usare niente, ma **il livello non si
perde** — se rientra torna Ultra, non Pro. Con un solo asse diventerebbero
rappresentabili stati privi di senso.

### Il difetto era una riga, e teneva rossa tutta la catena

`piani.ts` legge `STRIPE_PRICE_ID_ULTRA`, che non era dichiarata: `test:env`
diventava rosso e — siccome `npm run check` incatena con `&&` — **fermava i
dodici gate successivi**. Dichiarata in `src/lib/ambiente.ts` e in
`.env.example`, con scritto perché va lasciata **vuota**: senza, un pagamento
viene letto come Pro, che oggi è il comportamento giusto perché l'Ultra non si
vende.

⚠️ **Non ho toccato la logica.** Il codice spiega da sé perché `pianoDelPrezzo`
risponde sempre `pro` oggi, e fingere una mappa completa di price id inventati
sarebbe stato peggio del silenzio.

**Verifiche**: `npm run check` **verde per intero** — 21 gate su 21, per la
prima volta da quando quel lavoro era sul clone. tsc pulito, 1944 unitarie di
cui 16 dei piani.

---

## 4 agosto 2026 — I lavori 1, 2 e 3: due chiusi, il terzo misurato e riaperto

Marco: «procedi con i lavori 1, 2 e 3 fino al completamento». **Senza numero di
release.**

### 1 · Il changelog ospita le consegne senza numero (voce 34) — CHIUSA

`version` è diventato **facoltativo**: una consegna senza numero si presenta
come «Consegna del <data>» invece di ricevere un numero inventato — che sarebbe
un dato falso, inesistente in ROADMAP.md e su `/roadmap`, messo lì per far
tornare un'impaginazione.

⚠️ **La causa, non l'istanza.** Il vecchio controllo guardava
`changelog.includes(version)`: una consegna senza numero non cambia la versione,
quindi era invisibile **per costruzione**. Adesso quattro controlli derivano le
consegne dalle **sezioni datate di ROADMAP.md** — che si scrivono per forza — e
pretendono un marcatore: `<!-- changelog: si · data -->` o `no` col motivo. Un
«sì» senza voce corrispondente è rosso, e me l'ha preso mentre scrivevo questa
consegna.

### 2 · La copertina dell'articolo (voce 24) — CHIUSA

Campo con `alt` obbligatorio, tre superfici da un dato solo, host ristretti,
`og-image` a 1200×630. 5 unitarie + 11 in browser.

⚠️ **Due difetti che il tipo non poteva vedere.** La rotta compilava, passava
lint, e in browser rispondeva **niente**: stato 000, zero byte. Satori pretende
un URL **assoluto**; e `new ImageResponse()` non disegna dentro il `try` —
prepara uno stream, quindi l'errore cadeva **fuori** dal `catch` e la
connessione moriva a metà. I byte ora si materializzano dentro il try.

⚠️ **Il budget ESLint ha fermato la consegna**: 49 su 46. Non l'ho alzato —
`next/image` e `backgroundImage` lo riportano a **46/46**, e la rotta produce lo
stesso identico file (592.409 byte).

### 3 · Spezzare `en.ts` (voce 32) — ⛔ NON FUNZIONA COSÌ, e ora c'è il numero

La premessa era vera: il chunk con `en.ts` è **101 KB** ed è fra i 23
dell'editor. Ma spostare le 138 chiavi di `video.*` in un modulo importato dalla
sua superficie dà **+185 byte invece di −7.000**. Seconda strada (modulo dati
puro, registrazione dalla pagina): **stesso identico numero**. La causa,
misurata cercando le stringhe nei file costruiti: **webpack rimette il modulo
nello stesso chunk condiviso** di `en.ts`. È lo stesso fenomeno già scritto per
GA il 3/8.

Resta `import()` dinamico, che però reintroduce ciò per cui `en` è sincrono: un
istante di **chiavi grezze** sullo schermo. Chi riprende parta da lì. Tutto
ripristinato, budget verde, **tetto non alzato**.

### E una decisione di Marco sulla voce 33

«Quando attiveremo n8n saranno decine al giorno, non modifichiamo quella
frase.» Quindi la 33 cambia natura: non è più «correggi il testo», è «fai quello
che il testo promette», ed è diventata un pezzo della **voce 9**, che per questo
è salita al quarto posto dell'ordine.

---

## 4 agosto 2026 — L'ordine di priorità era la quarta coda, e l'unica non sorvegliata

Marco: «rileggi attentamente tutto, fai un'analisi approfondita; se non capisci
qualcosa fammelo sapere; solo quando avrai finito verifica che tutto funzioni;
poi ordina tutto e aggiorna tutte le roadmap». **Senza numero di release**: non
c'è nessuna funzione nuova.

### Prima le verifiche, perché il resto vale solo se sono vere

⚠️ **Girate sul clone locale**, che in questo momento contiene anche lavoro non
committato di un'altra sessione: un verde qui è un'affermazione su **questa
macchina**, non su un commit.

- `npx tsc --noEmit` → **pulito**, uscita 0.
- `npm run check` → **20 gate su 21**. Il rosso è `test:env`, e non è di `main`:
  `STRIPE_PRICE_ID_ULTRA` è letta da `src/features/subscriptions/piani.ts`, che
  **non è committato**, e non è dichiarata in `.env.example`. ⚠️ Siccome `check`
  incatena con `&&`, quel rosso aveva fermato **dodici gate che non erano mai
  girati**: lanciati uno per uno, tutti verdi.
- `npm run staging` → **14 suite del browser su 14 verdi**, `ESITO_STAGING=0`
  **letto dal log**, non l'esito dell'involucro.
- Produzione → `/api/health` `ok`, revisione `614f002` (= ultimo commit di
  `main`: il deploy è allineato), database 99 ms, impronta `f00e0e51`.
- `gh run list` → CI verde sull'ultimo commit.

### Il difetto principale: un elenco nato ieri che già mentiva

L'**ordine di priorità** l'ha chiesto Marco il 3/8 ed è stato scritto dentro il
commit `b89cc68`. In meno di un giorno diceva quattro cose false:

| | |
|---|---|
| voce **31** (Google Analytics) | data per **aperta** 🔴 in posizione 2 — **consegnata la sera stessa** |
| voce **32** (spezzare `en.ts`) | **assente dall'ordine**, benché sia nella coda canonica e la sezione di GA scriva che sta «in cima allo scaglione 3» |
| posizione **4** | saltata: 1, 2, 3, 5, 6… |
| «diciassette voci aperte» | erano **quattordici** |

⚠️ **La causa non è la distrazione, ed è la stessa della voce 0a un anello più
in là.** La 0a ha chiuso il buco fra `CODA_CANONICA`, `docs/STATO.html` e la
roadmap pubblica, legandole nelle due direzioni. L'ordine è nato **lo stesso
giorno, nello stesso commit**, e nessuno l'ha agganciato: era la **quarta** coda,
e l'unica non sorvegliata. Un elenco scritto a mano **sopra** tre elenchi
controllati deriva più in fretta di quelli che sorveglia — chi chiude una voce
tocca la tabella, dove il gate lo obbliga, e all'indice non ci pensa nessuno.

**Chiuso con quattro controlli, non con una correzione a mano**: le voci
dell'ordine devono essere esattamente quelle aperte (nelle due direzioni), le
posizioni consecutive da 1, e il numero scritto in prosa uguale a quello vero.
**Collaudati facendoli fallire apposta**, uno per uno: rimettendo la 31 →
`chiuse ma in elenco: 31`; togliendo la 32 → `senza posto: 32`; scrivendo
«17 voci» → `dice: 17, sono: 16`. I controlli **non** giudicano se l'ordine sia
giusto: la priorità è un giudizio, e un giudizio non si mette in un gate.

### Le altre cinque cose trovate

**Il changelog non aggancia le consegne senza numero di release** (voce **34**
nuova). Si ferma alla 103 e non nomina né la misurazione del sito né la voce
sotto l'avatar. ⚠️ È la **voce 0d, chiusa ieri e tornata lo stesso giorno**: il
gate verifica solo `changelog.includes(version)`, e una consegna senza numero
**non cambia la versione**, quindi è invisibile per costruzione. La 0d ha
rimediato all'istanza, non alla causa.

**Tre righe di `/immaginia-vs-canva` promettono un ritmo che non c'è** (voce
**33** nuova, ed è la **prima** dell'ordine). «Decine, e ne nascono ogni
giorno»: i modelli sono **10**, l'ultimo del **17 luglio**. È la stessa riga su
cui la release 103 corresse «Centinaia» in «Decine» — ha sistemato la quantità e
ha lasciato il **ritmo**, che è la metà falsificabile.

**La voce «Creators» descriveva un pericolo già disinnescato.** Diceva che la
sezione live promette «compensi reali»; è stata riscritta il 3/8 — dallo stesso
commit `b89cc68` — e oggi dice «nessun compenso oggi». **Verificato con `curl`
sulla pagina vera**, non nel sorgente. La decisione di spesa resta, l'urgenza no.

**La issue #3 è già stata consegnata e nessuno l'ha chiusa.** Chiede MCP remoto
con OAuth e gli scopes `projects:read`/`projects:write`: sono le release 97-98,
e il codice lo conferma. Non è una decisione, è una chiusura. Le altre quattro
issue sono aperte davvero.

**`LANCIO.md` prometteva di contenere tutte le azioni di Marco, e ne ometteva
tre**: i minuti di CI (che costano ogni giorno), Creators, e i rami/PR/issue.
⚠️ Il difetto non è l'omissione ma la frase «**non serve leggere altro**», che
la trasforma in un'istruzione a non cercare.

### E i numeri della CI, rimisurati

Il 3 agosto ha avuto **29 corse**, non 23: il giorno della scoperta è il picco
assoluto. Costo misurato sulle ultime tre corse di codice: **25, 26 e 28
minuti**. Il 3 agosto da solo vale ~**725 minuti**, oltre un terzo del piano
mensile in un giorno. ⚠️ E lo **skip dei commit di sola documentazione**,
consegnato ieri sera, **non è mai stato esercitato**: zero job saltati in tutte
le corse successive, perché ogni commit dopo toccava codice e i documenti
usavano `[skip ci]`. Questo aggiornamento sarà la **prima prova vera** — e non
porta `[skip ci]`, perché `roadmap-consistency` legge proprio questi file.

### ⚠️ Il push ha fatto rosso `main`, e la colpevole era una prova che passava per fortuna

`smoke-barcode-artistico` è caduta in CI — **36/37, due volte di fila** — su un
commit che toccava sei file, quattro dei quali documenti. In locale la stessa
suite faceva **40/40, tre volte su tre**.

**La causa.** Al passo 10 la prova **seleziona apposta** un barcode per
verificare che il pulsante diventi «Aggiorna», e poi non deselezionava mai. Al
passo 15 premeva **lo stesso pulsante** aspettandosi un **secondo** barcode: ma
con una selezione viva quel pulsante *aggiorna quello che c'è*. `onClick` è
identico, ed è `inModifica` — l'oggetto attivo — a decidere cosa fa. I barcode
restavano uno, e la `waitForFunction` scadeva dopo 25 secondi **senza dire
perché**.

⚠️ **Il prodotto non c'entra**: quel comportamento è voluto. Era la prova a dare
per scontato uno stato che si era creata da sola — in locale qualcosa lo perdeva
per strada, in CI no. **Passava per fortuna**, che è la variante peggiore della
«verifica che passa per il motivo sbagliato»: il motivo sbagliato era il caso, e
il caso non lascia tracce da leggere.

**Chiusa** deselezionando prima di premere e **aspettando che la selezione sia
davvero caduta** invece di sperarlo. L'attesa guarda `getActiveObject()`, **non**
il testo del pulsante: l'etichetta è tradotta in 32 lingue, ed è la trappola già
pagata il 27/7. Il timeout muto è diventato un messaggio con dentro i numeri, e
«selezione attiva: sì» è la firma di questo difetto.

**Collaudo**: rimettendo la selezione al posto della deselezione la suite torna a
**36/37**, identico al rosso della CI — quindi la causa è quella e non
un'ipotesi. ⚠️ Il testo del messaggio nuovo **non sono riuscito a esercitarlo**
(nei due tentativi lo stato diverge prima), e per questo le letture che lo
compongono stanno in un `try` loro.

⚠️ **E non era instabilità nuova**: la stessa suite era già caduta e recuperata
dal secondo tentativo nella corsa `30834320121` del 3/8, **chiusa verde**. La
ripetizione l'aveva nascosta una volta; stavolta è caduta due volte e si è vista.

### Il lavoro non committato che ho trovato, e non ho toccato

`src/features/subscriptions/piani.ts` + `tests/piani.test.ts` (16 prove), più
`db/schema.ts`, `abbonamento.ts` e `admin-migrations.ts` modificati: sono i
**tre livelli di abbonamento**, la richiesta di Marco «la struttura sia fatta
totalmente». Fermi dal 3/8 alle 16:56. È fatto bene — livello e stato del
pagamento tenuti come **due assi separati**, così un Ultra che non paga resta
Ultra invece di retrocedere a Pro. **Non l'ho toccato**: è di un'altra sessione.
Ma com'è renderebbe `main` rosso per una riga: `STRIPE_PRICE_ID_ULTRA` non è in
`.env.example`.

---

## 3 agosto 2026 — Il menu prometteva testi PSD modificabili, e non lo sono

Commit `b4991ff`, **senza numero di release**: e' una correzione di una frase,
non una funzione nuova, e non le serve un numero per esistere (stesso caso di
`b51a53b` dell'1/8).

Marco: «metti quella che a livello utente sia la scelta piu' giusta (non la piu'
semplice per te)».

### Il difetto

Il menu Importa diceva, in tutte e 32 le lingue: «Ogni livello Photoshop diventa
un oggetto separato e **MODIFICABILE**». Vera come oggetto, falsa come testo:
`psd-import.ts` non legge mai il testo del livello e non crea nessun `Textbox`
— zero occorrenze, verificato. Chi importa un volantino per correggere una
parola lo scopre DOPO aver caricato il file.

### ⚠️ Perche' NON dice «usa l'SVG»

La prima proposta indirizzava all'SVG, che i testi li tiene davvero. Ma la riga
dell'SVG **nello stesso menu** dice «perfetto per gli SVG esportati da CANVA»:
da Photoshop l'export SVG e' un'altra storia e non posso garantire che i testi
arrivino come testo. Un consiglio che non so mantenere e' peggio del silenzio.
La frase dice il fatto e basta:

> «Ogni livello diventa un oggetto separato. Le scritte sono immagini, non testo.»

### ⚠️ Ed e' corta per un motivo MISURATO

La versione lunga («si sposta e si ridimensiona…») pesava **+2.177 B** di
sorgente su 32 dizionari. Il budget «peso totale per aprire l'editor» aveva in
quel momento **356 B di margine**: l'avrei sfondato io, con una frase piu'
gentile. Stretta a due fatti e nessun riempitivo: **+759 B**, e i budget passano.
Una frase mostrata in 32 lingue e' un costo, non solo un testo.

### La prova non guarda la frase, guarda il fatto

Una verifica agganciata alla parola «modificabile» sarebbe agganciata a un testo
tradotto in 32 lingue — la trappola gia' scritta in CLAUDE.md. Quindi
`e2e/test-psd-import.mjs` costruisce ora un PSD con un **livello di testo vero**
(`text` + `imageData` insieme, come li fa Photoshop) e pretende che dal canvas
non nasca nessun oggetto di testo. **20/20.**

Nel file c'e' scritto cosa fare se un giorno diventasse rossa: NON e' un guasto,
vuol dire che qualcuno ha reso i testi PSD davvero modificabili — e in quel caso
va riscritta `navbar.openPsd.desc` in tutti e 32 i file, altrimenti il prodotto
migliora e il menu continua a scusarsi.

Il livello nuovo sta in CIMA e non in fondo (le verifiche leggono gli oggetti per
indice). Ha comunque fatto emergere **tre conteggi «3» scritti a mano**, due
nascosti dentro le attese.

### ⚠️ E un errore mio, disfatto prima che uscisse

Il primo commit ha inghiottito **cinque chiavi dell'altra sessione** negli stessi
32 file: `git commit -- src/lib/i18n/` prende il file INTERO, e i percorsi
espliciti non bastano quando l'altro tocca gli stessi file. Me ne sono accorto da
un numero: **7 righe per dizionario, quando io ne avevo cambiata una**. Disfatto
con `reset --mixed` — il loro lavoro sul disco non e' mai stato toccato — e
rifatto mettendo in staging i soli hunk miei (`git diff -U0` +
`git apply --cached`). Controprova prima di ricommittare: zero loro chiavi nel
`git diff --cached`.

⚠️ **La voce 29 della coda resta APERTA**: e' stata corretta la frase, non la
funzione. I testi PSD continuano ad arrivare come immagini.

---

## 3 agosto 2026 — RELEASE 2026.08.03-102: un conflitto lascia una traccia, col ritardo dentro

Marco: «fai il log dei conflitti in activity_log».

La 101 aveva insegnato al salvataggio a **rifiutare** chi arriva con un
documento vecchio. Ma il rifiuto non lasciava traccia da nessuna parte: la
domanda «chi ha sovrascritto il mio titolo?» tornava a dipendere da quello che
qualcuno si ricorda.

### ⚠️ IL NUMERO CHE CONTA NON E' IL FATTO, E' IL RITARDO

«C'e' stato un conflitto» non fa capire niente. **Quanto era vecchio** il
documento di chi ha perso separa due cause completamente diverse:

- **200 ms** → due salvataggi della stessa persona che si accavallano;
- **quarantacinque minuti** → una scheda dimenticata aperta, un'automazione in
  ritardo, o un lavoro di manutenzione.

Nella riga finiscono il ritardo in secondi e i due istanti, per poter
ricostruire. Niente id, niente contenuto del disegno, niente che somigli a un
segreto — e una prova verifica anche che stia **sotto i 300 caratteri**, che e'
il taglio di `logActivity`: piu' lunga uscirebbe monca proprio dove sta
l'informazione utile.

### DOVE FINISCE

`activity_log`, che esisteva gia': nessuna tabella nuova, nessuna migrazione.
L'azione e' `project.save.conflitto` e si legge dal pannello. E `logActivity`
inghiotte i propri errori per costruzione — registrare un conflitto non puo'
far fallire un salvataggio, nemmeno se la tabella non esistesse.

### VERIFICATO

4 prove nuove (13 in tutto nel file), con **controprova eseguita**: togliendo
il ritardo dalla traccia una prova diventa rossa, rimettendolo torna verde.
tsc pulito.

⚠️ NOTA SUL BUG APERTO. Il titolo bianco che torna nero **non e' spiegato**.
Oggi e' stata esclusa l'ultima pista automatica (l'ingest dei modelli: colpisce
solo `isTemplate = true`, e il progetto di Marco non e' un modello). La scritta
e' rimasta bianca, ma il deployment della 101 era finito da due secondi: non
puo' essere merito suo. Questa traccia serve esattamente a quello — la prossima
volta si guarda un elenco, non un ricordo.

## 3 agosto 2026 — RELEASE 2026.08.03-101: il salvataggio smette di cancellare chi ha scritto prima

Marco: «correggi il controllo di concorrenza sul salvataggio».

### IL DIFETTO

`PATCH /api/projects/:id` non confrontava **niente**: nessun `updatedAt` in
ingresso, nessuna colonna di versione, nessun `If-Match`. Chi scriveva per
ultimo vinceva, anche portando un documento letto un'ora prima — e senza
lasciare traccia. E' emerso indagando il difetto del titolo bianco che torna
nero: non e' provato che sia quella la causa, ma questa e' la radice che rende
possibili difetti di quella forma.

### LA CORREZIONE

Il client manda con ogni salvataggio il riferimento alla versione che ha in
mano; il server lo confronta **dentro la stessa `UPDATE`**. «Leggo, controllo,
poi scrivo» sarebbero tre istruzioni, e due salvataggi che arrivano insieme le
passerebbero entrambe prima che l'altro scriva.

`date_trunc('milliseconds', ...)` non e' pignoleria: Postgres tiene i timestamp
al microsecondo, JavaScript arriva al millisecondo. Senza confrontare alla
stessa precisione, una riga scritta coi microsecondi non combacerebbe MAI —
conflitto perpetuo su ogni progetto, cioe' il guasto peggiore possibile.
Verificata la SQL davvero generata, non dedotta.

### ⚠️ IL VINCOLO CHE VIENE PRIMA DEL DIFETTO

Il repository ha una cicatrice: la prima protezione delle immagini rifiutava il
salvataggio e Marco «si e' ritrovato il progetto di sola lettura». Qui il costo
massimo di un difetto e' **un giro di rete in piu'**, mai una modifica persa:

- il controllo e' **facoltativo** — chi non manda il riferimento scrive come
  prima. Renderlo obbligatorio avrebbe rotto ogni altro chiamante nell'istante
  del deploy;
- il riferimento si aggiorna **anche dopo un conflitto**: se restasse fermo,
  ogni salvataggio successivo fallirebbe uguale e il progetto diventerebbe di
  sola lettura;
- davanti a un valore assente o malformato la funzione **si fa da parte**
  invece di pretendere.

### ⚠️ IL BROWSER HA SMENTITO UNA MIA DEDUZIONE, E LA PRIMA STESURA ERA SBAGLIATA

Avevo concluso dal codice che **aprire un progetto lo riscrive**
(`loadFromJSON` → `object:added` → `save()`). La catena esiste; la MISURA in
browser dice **zero** salvataggi all'apertura, perche' dentro `save()` una
guardia si ferma prima. L'avevo riferito a Marco come verificato: non lo era, e
i commenti che lo ripetevano sono stati corretti.

Sulla deduzione sbagliata era costruito il pezzo piu' importante: distinguere
un salvataggio che porta lavoro da uno che e' solo l'eco del caricamento. Usavo
«il primo salvataggio della sessione» — e dove l'apertura NON salva, il primo
che parte e' gia' il disegno di una persona: il suo conflitto veniva
abbandonato, cioe' la prima modifica di chi disegna sarebbe andata persa.

Adesso il segnale e' `canUndo()`: la cronologia nasce con una sola voce e
diventa annullabile solo quando qualcuno cambia qualcosa. E si pretende un
`false` esplicito — se non lo sappiamo, si assume che ci sia lavoro da
difendere.

### CHI VINCE

Niente da annullare → si abbandona (non si perde nulla, e si dice di
ricaricare). C'e' un disegno → insiste, perche' la persona batte
un'automazione che puo' rifare — ma lo si dice, invece di dare una precedenza
silenziosa.

### ⚠️ E UNA PROVA CHE MENTIVA, PRIMA DI ESSERE ESEGUITA

La prima stesura della prova in browser faceva rispondere al conflitto lo
**stesso** riferimento delle risposte riuscite: sarebbe passata anche se il
client non avesse aggiornato niente. Adesso il 409 porta un valore che il
client non puo' avere da nessun'altra parte.

### ⚠️ E UNA TRAPPOLA IN CUI SONO CADUTO DA SOLO

Ho ricostruito mentre il **mio** server serviva `.next` — la trappola scritta
in `CLAUDE.md`, evitata con l'altra sessione e non con me stesso. Due suite di
fila rosse per un ambiente rotto, non per un difetto. A salvare la diagnosi e'
stato eseguire una suite **gia' esistente** contro lo stesso server: fallendo
allo stesso modo ha spostato la colpa dal test all'ambiente in un colpo solo.
Da qui in poi: si verifica che la porta sia libera **prima** di costruire, e
`pkill` su Windows non basta — serve `Stop-Process` e una verifica.

### VERIFICATO

9 prove unitarie nuove, **contro-prove eseguite** (rompendo la funzione
diventano rosse, ripristinandola tornano verdi). Prova in browser
`smoke-salvataggio-concorrente.mjs` **verde sul codice finale**, con
`smoke-buttons` verde accanto come controllo dell'ambiente. La contro-prova
della prova in browser non e' artificiale: era rossa con la logica difettosa e
verde con quella corretta.

tsc pulito, lint 0, coerenza roadmap verde, variabili d'ambiente, budget,
orfani e2e, gruppi delle suite, resilienza, audit produzione.

## 3 agosto 2026 — RELEASE 2026.08.03-100: EDITORIALE, RTL E CJK

Chiusa la voce 7. Benefici, strumenti e footer delle home estere non restano
più in italiano: sono blocchi editoriali per mercato. Il registro passa da
quattro a nove home con arabo, cinese semplificato e tradizionale, giapponese e
coreano; metadata, hreflang, lingua e negoziazione derivano dallo stesso dato.

L'arabo riceve `dir="rtl"` nell'HTML iniziale. CJK e arabo hanno metriche e
stack tipografici dedicati. Verifica: typecheck, build e budget verdi, prove
unitarie pertinenti verdi e **50/50 in browser** a 390×844 su testo nativo,
`lang`, `dir`, stile calcolato e overflow. Resta esterna soltanto la revisione
professionale madrelingua, che una prova software non può certificare.


### 3/8 (sera) — le corse su commit di sola documentazione si saltano

Marco ha deciso di **pagare l'eccedenza** dei minuti nel breve periodo, con un
budget a 30 $. Il che rende la riduzione dei consumi un lavoro con un prezzo
scritto sopra, non un'igiene astratta.

**Che cosa cambia.** `static-checks` gira **sempre** — e non è prudenza:
`roadmap-consistency` legge ROADMAP.md, CONTINUA.md e `docs/STATO.html`, quindi
un commit di sola documentazione può romperlo davvero, ed è successo oggi. Sono
le **quattro suite del browser** a non avere niente da dire su un file di testo,
e sono loro **sedici dei ventitré minuti**.

Un passo in cima al job chiede a GitHub quali file sono cambiati e mette il
verdetto in un output; i job del browser hanno un `if` su quello.

⚠️ **Nel dubbio si prova tutto.** Ramo nuovo, cronologia riscritta, API muta →
la risposta è «codice». Sbagliare per eccesso costa minuti; sbagliare per
difetto manda in produzione roba non provata. E `.github/**` conta come codice:
un cambio al workflow va provato, compreso questo.

**Quanto vale.** Dal 1° agosto, 7 commit su 54 toccavano solo `.md`/`.html`:
sarebbero stati 7 × 16 = **112 minuti**, cioè il 5% del piano mensile, spesi per
provare un browser contro del testo.

### ⚠️ E la parte che non è codice: le corse sono troppe perché le faccio io

Ventuno al giorno. La metà sono mie, e diverse erano correzioni di documenti
spinte una per una. **Il risparmio più grande non è nel workflow: è smettere di
spingere a ogni riga.** Accorpare i commit e usare `[skip ci]` sui documenti —
come già fatto due volte oggi — vale più di ogni ottimizzazione fatta finora:
a dieci corse al giorno il conto passa da 76 a 29 dollari al mese.

---

## 3 agosto 2026 — Google Analytics entra in coda (voce 31)

Marco, con urgenza: «al sito manca Google Analytics, aggiungilo alla roadmap,
non dimenticarlo». ID `G-3MP3BQ7QTF`. **Registrata, non ancora costruita.**

### ⛔ Non si incolla nel `<head>`, e non è una sfumatura

La guida di Google dice «copialo e incollalo subito dopo `<head>` di ogni
pagina». **Questo progetto ha già deciso il contrario, e per iscritto.**
`features/marketing/pixel.ts`, sul pixel Meta: «uno strumento di
**profilazione**: in Europa non si può caricare prima che qualcuno abbia detto
di sì. Non *parte e poi si spegne*: non viene proprio caricato, perché uno
script di Meta caricato ha già fatto la sua richiesta al loro server».

Google Analytics è lo stesso tipo di strumento, e il banner di consenso esiste
già (`features/marketing/consenso.tsx`, con il rifiuto come predefinito). GA va
agganciato lì dentro.

### Le quattro cose concrete, verificate il 3/8

1. **La CSP lo blocca oggi.** `script-src` in `next.config.mjs` ammette solo
   `'self'`, `'unsafe-inline'`, `'wasm-unsafe-eval'` e `va.vercel-scripts.com`:
   senza `https://www.googletagmanager.com` il tag non parte affatto.
2. **L'ID in una variabile d'ambiente**, come `NEXT_PUBLIC_META_PIXEL_ID`,
   dichiarata in `lib/ambiente.ts` (o `test:env` è rosso) e accesa **solo in
   Production** — il gemello `staging` con lo stesso ID mescolerebbe i dati di
   prova nella stessa proprietà, per sempre.
3. **La pagina privacy** nomina Meta tre volte: dovrà nominare anche Google.
4. **La prova** non è «il tag c'è»: è che **senza consenso la richiesta a
   `googletagmanager.com` non parta**.

### La tensione, detta invece che nascosta

La home dichiara Immaginia «privacy-first» e «studio creativo europeo».
Aggiungere GA non è incoerente **se** resta dietro il consenso e sta scritto
nella privacy; lo diventa se lo si incolla nel `<head>` come chiede Google.
Lo strumento lo vuole Marco; **la forma in cui entra è responsabilità mia.**

### ⚠️ E il gate di stamattina ha preso me

La prima stesura della riga era `| 31 | 🔴 **Google Analytics**`: il
riconoscitore della tabella pretende `| N | **`, e con l'emoji davanti al
grassetto la riga **non veniva riconosciuta**. Rosso immediato:
«ogni riga della tabella è stata riconosciuta (13 su 14)». È esattamente il
caso per cui quel controllo è stato aggiunto oggi (voce 0a) — e ci ha messo
mezza giornata a servire.

---

## 3 agosto 2026 — i 2.000 minuti di CI finiti in tre giorni

GitHub a Marco: **2.028 minuti usati su 2.000**. Da adesso ogni corsa si paga.

### L'aritmetica

Repository **privato** → i minuti si fatturano. Una corsa costa **31 minuti**:
i cinque job si **sommano**, non si sovrappongono. **59 corse dal 1° agosto** ×
31 ≈ 1.830, più le cancellate che pagano il già girato. Fine del mistero.

### ⚠️ Errore 1 — il workflow dichiarava il falso, di suo pugno

`quality.yml` diceva: «**Stessi minuti fatturati**, un terzo del tempo
d'attesa». Le *suite* sì, la **preparazione** no: si è moltiplicata per quattro.
Ogni job del browser spendeva `npm ci` 30 s + **build 163 s** + playwright 24 s
per poi provare due-tre minuti — **quasi undici minuti di build duplicato a
ogni push**.

E la ragione scritta per non passarsi `.next` («una cartella da centinaia di
megabyte») era **un numero mai preso**: 1,5 GB in tutto, ma 1,4 sono
`.next/cache`, che a `next start` non serve. Da passare: **63 MB**.

La regola generale, che vale oltre questo caso: **un argomento sul tempo
d'attesa non risponde a una domanda sui costi.** Il compromesso del 30/7 era
sensato quando si pagava in attesa; nessuno ha notato che si pagava in soldi.

### ⚠️ Errore 2 — nessuno guardava il contatore

Nessun controllo sul consumo. Ed esiste già la **issue #5**, «Monitoring: daily
repository, CI and roadmap watch», aperta il 31/7 e mai eseguita: è la
**seconda volta oggi** che avrebbe evitato un danno — la prima è il ramo rosso
rimasto dodici ore in produzione.

### Cosa ho fatto

`static-checks` il build lo faceva già e lo buttava via. Adesso lo carica come
artefatto (63 MB, `retention-days: 1` perché anche lo spazio si paga) e i
quattro job del browser lo scaricano. **31 → 25 minuti, −19%** (misurato, non stimato: prevedevo −30%). Prezzo: i job
del browser vanno in fila dopo i controlli statici, attesa da ~9 a ~12 minuti.

### ⚠️ E il primo tentativo e' stato rosso, per un difetto che vale la pena

Il passo di caricamento ha prodotto **zero byte**: `actions/upload-artifact@v4`
scarta i file nascosti, e nascosto vuol dire «il nome comincia con un punto» —
cioe' **`.next` stesso**. Serve `include-hidden-files: true`.

Ma la parte che conta e' un'altra: il predefinito `if-no-files-found: warn` ha
fatto **avvisare** invece di fallire, quindi `static-checks` e' rimasto
**VERDE senza aver prodotto niente**, e il rosso e' comparso quattro job piu'
in la' come «Artifact not found» — la causa a un job di distanza dal sintomo.
Messo `if-no-files-found: error`: **un passo che non fa il suo lavoro deve
fallire dove sta**, non lasciare che se ne accorga qualcun altro.

(La corsa rossa e' costata 10 minuti invece di 31, che almeno conferma il conto.)

### ⛔ E non basta

A 25 minuti a corsa — misurati — i 2.000 mensili bastano per **meno di tre push al giorno**. Ne
facciamo venti. È un divario di un ordine di grandezza e non si chiude
riscrivendo il workflow: le vie sono repository pubblico, runner self-hosted
sulla macchina di casa (quella di n8n), minuti a pagamento, o budget a zero che
spegne la CI. **Decide Marco** — la voce è nella tabella «Non miei».

---

## 3 agosto 2026 — Google Analytics, dietro il consenso e con un interruttore

Chiesto da Marco tre volte, e alla terza me l'ha fatto notare: **non era
installato.** L'avevo costruito e lasciato fermo sul clone spiegando un budget.
La risposta alla domanda «l'hai installato?» era **no**, e andava detta in una
riga invece che in tre paragrafi.

### Che cosa c'è adesso

| | |
|---|---|
| **`/admin` → Sistema → Google Analytics** | il campo per l'identificativo. **Vuoto = misurazione spenta** |
| **Dietro il consenso** | senza un sì lo script **non viene richiesto**. Non «caricato e poi spento» |
| **Solo sul dominio vero** | staging, anteprime e `localhost` non misurano mai |
| **CSP** | aperta a `googletagmanager.com`, o il tag non partiva affatto |
| **Privacy** | riscritta in italiano e inglese |

### ⚠️ La privacy dichiarava il falso — e sarebbe diventato vero installando GA

Diceva: «Usiamo solo cookie tecnici. **Non usiamo cookie pubblicitari o di
profilazione di terze parti**». Installare Google Analytics senza toccarla
avrebbe messo una **dichiarazione falsa su una pagina legale online**. È la
cosa più importante di tutta questa consegna, e non c'entra col codice.

### La forma, che non è quella della guida di Google

Google dice «incollalo nel `<head>` di ogni pagina». Qui no: il progetto aveva
già deciso il contrario per il pixel Meta, e per iscritto. GA passa dallo stesso
interruttore. **Lo strumento lo voleva Marco; la forma era mia responsabilità.**

### ⚠️ E il budget: undici build, sei strade, un tetto alzato

Il tetto sul peso dell'editor aveva **undici byte** di margine. GA ne costa
**765**. Le sei strade provate, tutte misurate:

| | |
|---|---|
| tutto nel client | +1.748 |
| solo GA con `next/dynamic` | **peggio**: l'involucro costa più del contenuto |
| intero banner con `next/dynamic` | **molto peggio**, +6 KB di macchineria |
| iniezione a mano invece dei `<Script>` | invariato |
| host deciso sul server | −776 |
| `idGa` fuori dal pacchetto client | −18, era già tree-shaken |
| GA in un layout di `(marketing)` | **peggio**, +1.622 — un layout nuovo ribilancia i chunk condivisi **senza che una riga entri nell'editor**, verificato |

**Il costo è la funzione, non come è scritta.** Quindi il tetto è stato alzato
di 800 byte, per la **terza** volta in tre giorni — e il commento del budget lo
vietava. La contraddizione è scritta lì dentro invece di essere nascosta dietro
un numero cambiato: la causa è nuova (una funzione chiesta tre volte) e il
debito che la ripaga è ora la **voce 32**, in cima allo scaglione 3.


### ⚠️ E la prova del telefono ha preso il pulsante «Salva»

`smoke-admin-mobile` boccia ogni comando più basso di **44px**: sotto quella
soglia il dito sbaglia bersaglio. Il pulsante del pannello nuovo veniva
**43,x** — con `py-2.5` e testo da 15px — e la prova l'ha fermato in CI, non a
occhio. Aggiunto `min-h-[44px]`.

È la seconda volta oggi che un gate scritto per un difetto vecchio prende una
consegna nuova (la prima era il riconoscitore della tabella, sulla voce 31): è
esattamente il lavoro che devono fare, e va contato come tale invece che come
un intoppo.

---

## 3 agosto 2026 — Analytics sotto l'avatar, e i due cataloghi che nessuno allineava

Punti 3 e 4 dell'ordine di priorità. Senza numero di release: l'altra sessione
sta lavorando, e prendere un numero lega dieci superfici.

### Analytics esce dalla barra laterale (voce 23)

Stesso ragionamento che il 26/7 aveva portato lì «La tua attività»: la barra è
per **creare**, il menu dell'avatar è per le cose **tue**.

⚠️ **Il confine era la prova, e le cose da sistemare erano due insieme.**
`test-analytics-mie` contava `a[href="/analytics"]`, e quel selettore sarebbe
sparito per due motivi indipendenti: le voci di quel menu **non erano
collegamenti** (navigavano con `window.location.href`) e `UserButton` **non si
disegna senza sessione**, che l'anteprima non ha. Risolti tutti e due — la voce
è un `<Link>` vero con `asChild`, e la prova simula `/api/auth/session` come
fanno già una quarantina di suite.

Un test che diventa rosso mentre il prodotto migliora è un test da **capire**,
non da aggirare: rendere quella voce un link non è stato un espediente per far
passare l'asserzione, è ciò che le altre voci del menu dovrebbero essere.

E adesso la prova verifica **anche il contrario**: a menu chiuso non deve
esserci nessun `a[href="/analytics"]`. Senza, la voce poteva restare in tutti e
due i posti col test verde — misurando l'esistenza invece dello spostamento.

⚠️ La prima stesura cercava `aside a[href="/analytics"]`. La barra **è** un
`<aside>`, quindi avrebbe funzionato — e sarebbe rimasta verde il giorno in cui
qualcuno cambia quel tag, senza che nulla si fosse spostato.

### ⚠️ E la consegna è stata ROSSA in CI, per tre motivi tutti miei

**1. Il budget dell'editor: 1.694.191 su 1.694.000.** Avevo messo la voce dentro
`UserButton`, che è montato anche nella testata dell'editor, e avevo *dichiarato*
la scelta di lasciarla comparire lì — con tanto di motivazione scritta. 191 byte
di troppo per un'icona che nell'editor non serve.

Il difetto non era il peso: era **aver chiamato «decisione» una cosa di cui non
avevo misurato il costo**. Sembrava una scelta fra due opzioni equivalenti; una
sforava un tetto bloccante, e questo non compariva nel ragionamento. Stessa
lezione del Brand Kit (rel. 40), che sforò di 115 byte. Rimedio: la voce vive in
`(dashboard)/user-menu-analytics.tsx` e arriva come prop `voceExtra`; la montano
solo le testate della Dashboard, l'editor non importa più niente.

**2. `test-sidebar.mjs` asseriva che Analytics fosse nella barra.** La roadmap
mi aveva avvisato di `test-analytics-mie`, non di questa: una seconda asserzione
congelata sullo stesso fatto, che ho trovato solo dalla CI. Adesso verifica il
**contrario** — che non sia rimasta anche lì — così le due prove insieme
distinguono uno spostamento da una duplicazione.

**3. Il menu dell'avatar non si apriva.** E la causa non era il selettore, come
credevo al primo giro: era che **`UserButton` non veniva disegnato affatto**.

### ⚠️⚠️ La scoperta che vale oltre questa voce

Avevo simulato `/api/auth/session` con `page.route`, come fanno **una
quarantina di suite in `e2e/`**. Non funziona, e non è un'opinione: contando le
richieste con `page.on("request")` ne partono **ZERO**.

Il motivo è nel layout radice — `const session = await auth()` e
`<SessionProvider session={session}>`: quando la sessione arriva già risolta dal
server, il client non la chiede mai a nessuno. **Intercettare una richiesta che
non parte non fallisce: non fa niente**, e lascia credere di aver preparato uno
stato che non c'è. Le suite che lo scrivono e passano, passano per un altro
motivo.

Il posto giusto è la pagina `/dev/*`, che esiste apposta: un `SessionProvider`
**annidato** vince sul suo sottoalbero, e la rotta è 404 in produzione. Scritto
in `CLAUDE.md` fra le trappole, perché è una riga che una quarantina di file
contengono già.

*(E il selettore era comunque fragile: `.size-10` sulla pagina corrisponde a tre
elementi. Adesso c'è `data-testid="menu-avatar"`.)*

### Come sono usciti i venti byte

Il budget vieta esplicitamente un altro scatto («questo scatto è l'ultimo
accettabile per questa causa»), quindi andavano **restituiti**. Tre tagli, tutti
onesti: via la classe `hover:opcaity-75` — un **refuso**, quindi una classe che
non è mai esistita —, il nome della prop accorciato da `voceExtra` a `extra`, e
un `data-testid` più corto. Misurato dopo il build: **427.989 su 428.000**,
undici byte di margine.

### E `smoke-piu-oggetti` era un flake

Rossa in CI nello stesso giro, verde in locale sullo stesso codice. Non
c'entrava con questa consegna.

### I due cataloghi delle icone (voce 28)

`docs/COME-AGGIUNGERE-ELEMENTI.md`, che comincia dicendo che **quasi sempre non
c'è niente da aggiungere** (sopra le 48 in vista c'è una libreria da diecimila).

Il pezzo che conta è il **controllo di parità**: le icone in vista stavano in
due elenchi scritti a mano — `ICONS` in `shape-sidebar.tsx` e `CATALOGO` in
`mcp/icone-mcp.ts` — che nessuno teneva allineati. Il confronto è per
**componente**, non per nome: le chiavi MCP sono italiane perché le legge un
modello. Oggi combaciano, 48 e 48. Collaudato togliendo `pizza`: 🔴
`fuori: FaPizzaSlice`.

Il documento dichiara anche ciò che il controllo **non** copre: `ICONS` e
`ICON_LABELS` sono accoppiati per posizione, e inserire in mezzo in uno solo
sposta ogni etichetta successiva di una — senza errori e senza rossi.

### Verifica

`roadmap-consistency` **506/506**, typecheck e lint puliti. La prova in browser
di Analytics la conferma la CI: qui non posso ricostruire `.next`, perché il
server dell'altra sessione lo sta servendo.

---

## 3 agosto 2026 — RELEASE 2026.08.03-103: la pagina dei prezzi dice che non si può ancora comprare

Marco: «prendile in blocco». Le cinque voci rimaste dello scaglione 0, chiuse
insieme. Non sono funzioni: sono i motivi per cui i difetti degli ultimi giorni
sono passati.

### 0b · `PIANI_A_PAGAMENTO_ATTIVI` era codice morto

La costante aveva sopra un commento che la dichiarava «una riga sola da
cambiare» per non vendere un abbonamento che non si può comprare. **Non la
importava nessuno.** Cambiarla non cambiava niente, e `/prezzi` mostrava il
piano Pro col prezzo e un pulsante «Passa a Pro» senza dire in nessun punto che
il pagamento non esiste — mentre `/immaginia-vs-canva` lo diceva, in prosa
scritta a mano. Due pagine sulla stessa offerta, due verità diverse.

Adesso la leggono tutte e due. Su `/prezzi`: contrassegno «in arrivo», avviso
esplicito, pulsante che cambia parola. E il contrassegno della **promozione
sparisce** quando i piani non sono attivi — «restano N posti» su una porta
chiusa è un conto alla rovescia su niente.

⚠️ Il gate «il prezzo si scrive una volta sola» ha bocciato la prima stesura del
commento che spiega tutto questo, perché citava la cifra. Aveva ragione.

### 0c · `e2e/smoke-creators.mjs`

La direzione che conta è la **negativa**: non che la sezione si veda, ma che non
torni a promettere denaro. Assenza di quattro formule, assenza di cifre in euro,
presenza delle due frasi che dichiarano lo stato vero. E il contrasto misurato
sul **colore calcolato**, non sulla classe.

Collaudata rimettendo nel DOM le frasi vecchie e il colore vecchio: quattro
asserzioni su sette diventano rosse, e il contrasto torna a misurare 3,97 —
lo stesso numero del difetto originale.

### 0d, 0e, 0f

Il **changelog** recupera barcode artistico e transizioni video, consegnate il
3/8 senza numero: due funzioni che si vedono, mai raccontate, per chi legge non
esistono.

**Un ramo rosso è già in produzione** è scritto nella regola 6 di `CLAUDE.md`,
accanto alla riga sul deploy, con due controlli che gli impediscono di uscire in
silenzio. ⚠️ Il primo è nato rosso con la lezione scritta bene: cercava una frase
che in quel file **va a capo**. Una frase-chiave si sceglie corta e dentro una
riga sola.

La **voce 25** è riscritta su ciò che resta vero: le home sono nove, il difetto
delle sezioni italiane è chiuso, e quello che manca è `page_content` senza
dimensione lingua — cresciuto da quattro superfici a nove.

### Verifica

`roadmap-consistency` **500/500**, e2e-orphans, suite-groups, lint e typecheck
verdi. `smoke-creators` 9/9 contro il server locale.

---

## 3 agosto 2026 — l'elenco che sorvegliava tutti, e che non sorvegliava nessuno

Voce **0a**, chiesta da Marco: «procedi con la 0a».

### Che cosa c'era di rotto

`CODA_CANONICA` controllava le due code derivate, ma **nessuno controllava lei**.
Una voce scritta nella tabella di ROADMAP.md e dimenticata nell'elenco era
invisibile: il 3/8 è successo alla voce 30, con il gate a 483/483 verde.

Non era un difetto del controllo, era la sua forma: **un elenco non può
accorgersi di ciò che non contiene.** E la rel. 73 non era bastata perché aveva
spostato il punto di dimenticanza di un anello invece di chiuderlo — sopra ogni
elenco scritto a mano ne serve un altro, finché uno non si aggancia a qualcosa
che si tiene aggiornato per forza: la tabella che la persona legge.

### La scelta che regge tutto: si deriva il numero, non la frase

Generare `stato` e `pubblica` dal titolo della tabella sarebbe stato più
«automatico» e sbagliato: STATO.html parla a chi sviluppa, la roadmap pubblica a
chi usa Immaginia. Derivare le frasi le obbligherebbe a dire la stessa cosa con
le stesse parole — cioè peggiorerebbe la pagina pubblica per comodità di un
controllo. Si deriva l'**insieme** delle voci; le frasi restano dichiarate, ma
la loro **esistenza** diventa obbligatoria. Da qui il campo `voce`.

### ⚠️ Il collaudo, e il difetto che ha trovato NEL CONTROLLO

Quattro guasti introdotti apposta e ripristinati: riga nuova nella tabella
(`scoperte: 99`), riga tolta dalla tabella (`fantasmi: 4`), `voce` mancante
(`senza: SDK plugin`), numero doppio (`doppie: 4`). Tutti rossi, tutti per il
motivo giusto.

E il terzo ha scoperto un difetto **nel controllo appena scritto**: senza `voce`,
`fantasmi` diventava `[undefined]` — rosso, giusto — ma `[undefined].join(", ")`
è la stringa vuota, quindi stampava **«fantasmi: nessuno»**. Un rosso che dice
di non aver trovato niente manda a cercare nel posto sbagliato. È la famiglia
della «verifica che passa per il motivo sbagliato» in una forma nuova: falliva
per il motivo giusto e lo **raccontava male**. Nessuno se ne sarebbe accorto
senza rompere il controllo apposta.

### Il buco che restava, e la prova che non provava niente

Il riconoscitore pretende la forma `| N | **Titolo**`: una riga scritta in
un'altra forma sarebbe stata **saltata in silenzio**, cioè una voce invisibile
di nuovo. Aggiunto un settimo controllo che conta le righe-dati della tabella e
pretende che coincidano con quelle riconosciute.

⚠️ **E la sua prova, la prima volta, è passata senza provare niente.** Risultava
verde, e sembrava dire che il controllo non funzionasse. Il difetto era nella
prova: dopo `git checkout -- ROADMAP.md` il file torna **CRLF**, e il `perl` che
inseriva la riga finta si ancorava a `$` senza tenere conto del `\r` — la
sostituzione non avveniva, e il gate girava su un file intatto.

Qui è andata bene perché ci si aspettava un rosso e non è arrivato. Il caso
pericoloso è l'inverso: guastare, vedere un rosso, e concludere che il controllo
funziona mentre falliva per un altro motivo. **La prova di una prova è
verificare che il guasto sia entrato davvero** — `grep -c "^| 31 |"` doveva dare
`1` e dava `0`.

⚠️ Nota di metodo: lo script di collaudo faceva `git checkout` anche sul file
del gate, che era ancora **non committato**. All'ultimo giro ha ripristinato il
controllo appena scritto e ha cancellato il backup. Riscritto. Chi collauda un
file non ancora committato non lo mette nella stessa riga di `git checkout` dei
file che vuole ripristinare.

### Verifica

`test:roadmap-consistency` **495/495** (erano 488), typecheck pulito, lint a
zero warning. Cinque guasti introdotti apposta, cinque rossi per il motivo
giusto — il quinto solo dopo aver corretto la prova.

---

## 3 agosto 2026 — la coda ha un ordine, e tre voci escono dall'ombra

Seguito dell'audit. Marco: «ordina tutto in ordine di priorità, scrivi quello
che puoi fare da solo e quello che serve me».

### L'ordine di priorità, e il criterio

La coda diceva da sempre **che cosa** c'è da fare, mai **in che ordine**. Con
diciassette voci aperte, «scegli tu» vuol dire che l'ordine lo decide l'ultima
cosa letta. Adesso c'è, in cima a ROADMAP.md, e il criterio è scritto accanto:
**non la difficoltà, ma il costo di lasciare la voce aperta un mese**. Una bugia
viva su una pagina pubblica costa più di una funzione che manca — la funzione
che manca non la vede nessuno, la bugia sì.

Il primo scaglione non sono lavori nuovi: sono i **debiti di coerenza**, cioè i
motivi per cui gli ultimi tre difetti sono passati.

### ⚠️ Il gate era verde mentre la coda perdeva una voce, e non per un difetto

La **voce 30** («la pagina dei prezzi promette due cose che il codice non fa») era stata
scritta il 3/8 in ROADMAP.md e in CONTINUA.md, e **in nessun'altra superficie**:
non in `CODA_CANONICA`, non in `docs/STATO.html`, non sulla roadmap pubblica.
Il controllo era **483/483 verde** mentre succedeva.

Non è un difetto del controllo: è **come è fatto**. Verifica che ogni voce **del
suo elenco** compaia nelle due code — quindi una voce che a quell'elenco non è
stata data **non esiste per lui**. È il difetto della rel. 73 spostato di un
anello: allora ogni coda derivava per conto suo, adesso derivano tutte da un
elenco unico, ma quell'elenco si scrive a mano. Il punto di dimenticanza si è
spostato, non è stato chiuso. Il rimedio vero è la voce **0a**: derivare
`CODA_CANONICA` dalla tabella di ROADMAP.md.

### ⚠️ E un controllo verde su una frase che diceva il contrario

La roadmap pubblica elencava, **dentro la voce aperta** dello Studio Video,
cinque cose già consegnate: «…l'animazione dei testi e **le transizioni fra una
clip e l'altra ci sono già**». Il gate cerca lì la frase della voce aperta, e la
trovava — dentro una proposizione che afferma l'opposto. **Legge la presenza di
una frase, non il suo segno.**

Il rimedio non è una frase più furba: è che **una coda di lavori aperti nomini
soltanto lavori aperti**. Il fatto ha già la sua lista, `delivered`. La voce ora
dice che il ritaglio dell'inquadratura e i keyframe sono una **proposta
nostra** — non le ha chieste nessuno, le ha aggiunte una nostra revisione del
codice il 31/7 — e
«transizioni fra una clip» è entrata in `CHIUSE`, dove ricomparire la rende
rossa.

### Le altre due bugie chiuse oggi

**`docs/STATO.html` era indietro di un giorno**: diceva delle transizioni «non è
collegato e non c'è nessun pulsante» mentre erano consegnate. Il gate non poteva
vederlo perché controlla che quella pagina porti **la data di ROADMAP.md**, e
tutte e due dicevano «2 agosto»: due documenti fermi insieme sono coerenti fra
loro. Ora dicono 3 agosto, e la riga dice il vero.

**Il programma Creators è registrato per quello che è.** Decisione di Marco del
3/8: *«Prima la strada gratuita, comunità e reputazione; quando ci saranno
ricavi, riprenderemo questo discorso.»* La sezione pubblica resta, **riscritta
senza cifre né promesse di compenso**; `docs/IMMAGINIA-CREATORS.md` si dichiarava
«direzione di prodotto approvata» e adesso dice il vero — studio, non approvato,
non finanziato.

### Verifica

`test:roadmap-consistency` **487/487** (erano 483: i quattro in più sorvegliano
proprio le voci che prima non guardava nessuno), typecheck pulito, lint a zero
warning, `test:e2e-orphans` verde. Le suite del browser le conferma la CI.

---

## 3 agosto 2026 — il ramo era rosso davvero, e la pagina rotta era ONLINE

Audit integrale chiesto da Marco. La verifica ha trovato una cosa che nessuno
dei documenti diceva: **`main` era rosso**, e lo era da dodici ore.

### Il difetto

`src/app/(marketing)/roadmap/creator-program-roadmap.tsx`, l'ultimo paragrafo:
`text-slate-500` (#64748b) su fondo `#0f1115`. **Contrasto 3,97:1** dove la
soglia per un testo da 14px è 4,5. `test:e2e:a11y` lo segnalava su desktop **e**
su telefono.

Il numero non è calcolato: è quello che stampa axe sulla pagina servita davvero
(`node e2e/test-accessibility.mjs` contro il server acceso). E anche il rimedio
è stato **misurato prima di scriverlo**: cambiando la classe nel DOM vivo e
rifacendo girare axe sullo stesso nodo, `text-slate-400` dà **zero violazioni**.
È per giunta il colore che le schede della stessa sezione usano già.

### ⚠️ Le due cose che contano più del difetto

**1. Vercel deploya anche col ramo rosso.** La CI è un cancello sul ramo, non
sul deploy: la violazione non è rimasta «in attesa di correzione», è stata
pubblica su www.immaginia.com per dodici ore. Verificato interrogando il sito,
non dedotto.

**2. Il commit precedente si chiamava «fix: main era rosso, e avevo annunciato
un verde che non c'era» — e main era ancora rosso.** Quel commit ha chiuso il
budget di `admin.ts` (1153 righe su 1126) e ha lasciato aperto questo, che
falliva nello stesso identico giro. Due dichiarazioni di verde di fila su un
ramo rosso: il modo di accorgersene non è ricontrollare meglio, è **guardare la
corsa** (`gh run list`) invece del ricordo di quello che si è appena sistemato.
Ultimo verde vero: `4d22c1d`, 2/8 20:55 UTC.

### Da dove veniva

Dai tre commit «Creators» del 2/8 sera (`56bb1e1`, `34e4648`, `bf5746f`), che
hanno pubblicato una sezione su `/roadmap` senza passare da nessuna coda, senza
una prova in browser, e senza una riga in questo file. La sezione è **in attesa
di una decisione di Marco** — vedi ROADMAP.md, «il programma Creators».

---

## 3 agosto 2026 — LA DISTANZA DAL CODICE, e l'intensita' che andava al contrario

Marco, guardando l'anteprima: «devo poter gestire la distanza del barcode
dall'immagine (dove il valore 0 si toccano)». Chiesta una cosa, uscite due.

### La distanza c'e', e a zero si toccano davvero

`artGap`, in multipli dell'altezza delle barre, 0–1,5. A zero il cursore scrive
**«si toccano»** invece di «0.00×»: e' il valore che Marco ha chiesto per primo,
e merita un nome invece di un numero.

⚠️ Lo spazio si toglie al DISEGNO, mai al codice — c'e' una prova apposta che lo
verifica su tre distanze diverse. Allontanare il disegno accorciando le barre
sarebbe invisibile a occhio e fatale per il lettore.

E il vuoto fisso e' sparito: le sagome della galleria avevano `scale: 0.95` e
`padding: 0.02`, cioe' un margine del 5% che sommato alla distanza avrebbe reso
il numero mostrato diverso da quello vero. Adesso lo spazio sotto il disegno lo
decide `artGap` e nient'altro.

### ⚠️ E L'INTENSITA' ANDAVA AL CONTRARIO

Trovato da una prova che contava i rettangoli, non guardando il codice.

`conIntensita` a zero tornava `[{da:0,a:1}]` — la colonna piena. Giusto col
modello vecchio, dove la sagoma viveva DENTRO le barre e «meno effetto» voleva
dire barra piu' intera. Da stamattina il disegno vive SOPRA il codice, e quella
stessa formula riempiva l'intera area del disegno a intensita' zero: **piu'
inchiostro invece di meno**, cioe' l'opposto di quello che il cursore dice.

Adesso l'intensita' e' **quanto e' alto il disegno dentro la sua area**: a zero
non c'e' disegno e resta il barcode di sempre, a meta' la sagoma e' alta la
meta', e i VUOTI restano a qualunque valore. Il verso vecchio li fondeva in un
tratto solo, quindi le orecchie di un gatto sparivano appena si toccava il
cursore — ed e' anche il motivo per cui stamattina avevo dovuto portare la
partenza a 100 per vederle.

### Verificato

78 unitarie (due nuove sulla distanza, una sui vuoti a qualunque intensita'),
**40 in browser** — fra cui che a zero il vuoto misurato sul disegno e' **0** e
che alzando il cursore diventa 120.

⚠️ Una prova in browser e' stata corretta, e va detto perche': confrontava tutti
i rettangoli in fila per dire «x e larghezza non si muovono». Funzionava solo
perche' il verso vecchio dell'intensita' fondeva sempre ogni colonna in un
tratto solo. Col verso nuovo il NUMERO di rettangoli cambia legittimamente:
adesso confronta l'insieme distinto delle colonne, che e' quello che la prova
voleva difendere.

---

## 3 agosto 2026 — «L'IMMAGINE SI DEVE VEDERE»: quattro difetti in fila

Marco, con una schermata in allegato: l'anteprima sotto il formato, le voci
opzionali richiudibili, e soprattutto — **l'immagine sul barcode si deve
vedere**, con un esempio di come la vuole.

Aveva ragione, e il difetto non era uno solo. Le 75 prove unitarie erano verdi
per tutto il tempo: verificavano che la geometria non si muovesse, non che
l'immagine si vedesse. **Trovati tutti e quattro GUARDANDO IL RISULTATO.**

### 1. La sagoma viveva DENTRO le barre

Con la fascia protetta al 50% restavano sessanta pixel su cinquecento di
larghezza: un gatto e un cuore producevano lo stesso identico barcode. Adesso
l'area del disegno si **aggiunge sopra** il codice (`artHeight`, 0–6× l'altezza
delle barre) e la striscia in basso resta **intera** — cioè più leggibile di
prima, non meno. Il tetto della zona protetta sale da 0,7 a 1: nel modello
vecchio proteggere tutto voleva dire non disegnare niente, adesso è la scelta
migliore.

### 2. ⚠️ Un parametro accettato e IGNORATO

`collocaMaschera` riceveva `proporzioneArea` e **non la leggeva mai**: adattava
la sagoma alla griglia interna 512×160 (rapporto 3,2) invece che allo spazio
vero. Misurato: il gatto occupava il **24%** della larghezza.

È anche il motivo per cui la prima correzione non aveva cambiato niente — avevo
passato la proporzione giusta a una funzione che la buttava via. Un parametro
inerte non dà nessun errore e resiste alle correzioni a monte: si trova solo
misurando il risultato.

### 3. L'intensità distruggeva i vuoti

Sotto il 100% `conIntensita` **fonde i segmenti di una colonna in uno solo**,
ancorato al fondo. La partenza era 80, quindi la sagoma arrivava sempre piena
fino alla striscia: niente orecchie staccate, niente buchi. Adesso si parte da
100, e il cursore serve ancora a tornare verso il barcode pieno.

### 4. La finestrella dell'anteprima

Alta 112 px: un disegno alto ci veniva rimpicciolito fino a sembrare una
striscia, e il difetto sembrava del disegno.

### E le due cose chieste per prime

**Anteprima subito sotto il formato.** La prova ne verifica l'**ordine nel
documento**, non le coordinate: quelle cambiano se una sezione è aperta o
chiusa, l'ordine no.

**Voci opzionali richiudibili** — Sagoma, Altezza del disegno, Intensità, Area
protetta, Colori e sfondo, Regolazioni del logo, Colore e valore. Si riusa
`CollapsibleSection`, che esisteva già, con due proprietà nuove: partenza chiusa
e **sommario nell'intestazione**. Il sommario non è decorazione: senza, chiudere
NASCONDE lo stato e si riaprono tutte una per una — a quel punto chiuderle non
serviva.

⚠️ Le sezioni chiuse **smontano** il contenuto, quindi due prove che contavano
la soglia sarebbero passate per il motivo sbagliato (zero sempre, su SVG e su
PNG). Adesso la prova apre la sezione prima di contare, ed è anche il gesto che
fa una persona vera.

### Il tetto del peso: alzato, ma con la misura

Rosso a 1 693 834 B. Nel commit prima avevo scritto che non l'avrei più alzato
«per questa causa», e la causa era `en.ts`. Qui la causa è **diversa e
verificata**: le utility Tailwind nuove, e il CSS pesa in quel conto. Il
dizionario l'ho anzi ALLEGGERITO — cinque chiavi tolte da tutti e 32 i file
riusando quelle che c'erano già (−165 B). Resta in piedi l'impegno a spezzare
`en.ts`.

---

## 3 agosto 2026 — STUDIO VIDEO: le transizioni sono COLLEGATE

Il 2 agosto avevo consegnato `transizioni.ts` — il modello del tempo, puro, con
le sue prove — e avevo scritto che **non era agganciato a niente**. Era vero: le
unitarie erano verdi e accendere una transizione non produceva nessun effetto,
perche' non c'era nessun interruttore da accendere. Adesso c'e', e la funzione
esiste per chi la usa.

### Che cosa si puo' fare

Selezionando una clip che non sia la prima compare «Transizione dalla clip
precedente»: quattro tipi (dissolvenza, dal nero, dal bianco, scorrimento), la
durata con un cursore, e **il numero della durata VERA** accanto — non quella
chiesta. L'anteprima mostra il passaggio dal vivo, la timeline accavalla le due
barre, il montaggio si accorcia, e l'esportazione usa `xfade`/`acrossfade`.

### Il collegamento e' in cinque punti, e passano tutti dallo stesso calcolo

`locate` (anteprima) → `posizioneA`; `totalDur` e il motore di riproduzione →
`durataMontaggio`; `clipSpans` (timeline) → `montaggio`; l'esportazione →
`passiXfade`. **Nessuno dei cinque rifa' il conto**: e' letteralmente lo stesso
modulo chiamato da posti diversi, ed e' per questo che anteprima, timeline e
file non possono divergere. Rifare anche solo la sottrazione — che e' una riga —
sarebbe stato il modo di vederli divergere il giorno in cui uno cambia.

### ⚠️ L'anteprima disegna DUE clip, non una

`posizioneA` restituisce anche la clip che ESCE, e il fotogramma le compone: la
uscente sotto, l'entrante sopra. Ogni tipo traduce il `mix` a modo suo, e la
traduzione corrisponde a quello che fa `xfade` nel file — la dissolvenza le
sovrappone, «dal nero» le fa passare per il colore (a meta' non si vede nessuna
delle due), lo scorrimento le trasla. Misurato sul pixel centrale: a meta'
dissolvenza r=127 b=128, a meta' «dal nero» (0,0,0).

### L'esportazione: il percorso veloce resta quello di prima

Senza transizioni si continua a fare `concat` **senza ricodifica** — secondi
invece di minuti. Sostituirlo con `xfade` per tutti avrebbe rallentato ogni
esportazione per una funzione che quasi nessuno accende. Con le transizioni si
costruisce un solo `filter_complex`: `xfade`+`acrossfade` dove c'e' la
dissolvenza, `concat` dove non c'e'. **Se l'unione fallisce si dice**, e si
ripiega sui tagli netti: un file diverso dall'anteprima senza avviso e' il
difetto peggiore che questo progetto conosca.

### ⚠️ Tre errori miei, tutti nella PROVA e nessuno nel codice

1. **Le due immagini di prova erano rotte**: il «rosso» aveva alpha 127 e il
   «blu» era interamente trasparente. Il fotogramma leggeva (127,0,0) e
   (0,0,0), e per mezz'ora il difetto sembrava del montaggio. Adesso le PNG le
   fabbrica il canvas del browser: il colore e' quello che si chiede.
2. **`el.value = …` non muove React**: il cursore si spostava sullo schermo e il
   fotogramma restava fermo. Serve `fill()`.
3. **La transizione sta all'inizio della SECONDA clip**, non alla fine del
   montaggio: campionavo `dopo − effettiva` e trovavo blu dove aspettavo rosso.
   Con due clip da 3 s e mezzo secondo di dissolvenza il passaggio e' a 2,5 s.

### ⚠️ E una trappola gia' scritta, ripresa in pieno

Un `next start` vecchio teneva la 3100 e serviva una build i cui chunk non
esistevano piu': la pagina non si idratava e la prova andava in timeout senza
dire perche'. `pkill` non lo chiude, su Windows serve `Stop-Process`. E' la
stessa cosa gia' costata tempo il 2 agosto: **se una suite fallisce per
idratazione, la prima domanda e' chi c'e' sulla porta.**

### Verificato

`tsc` pulito, lint 0, budget miei rientrati, **47 unitarie** fra transizioni e
timeline, **13 in browser** nuove, e le cinque suite video esistenti (32+30+19+
16+17) tutte verdi: nessuna regressione.

⚠️ **Cosa NON e' coperto**: la prova in browser non esporta un mp4. Che
`passiXfade` produca gli argomenti giusti lo dicono le unitarie; che ffmpeg.wasm
li esegua davvero **nessuna prova automatica lo dice** — e' la ragione per cui
il ripiego avvisa invece di consegnare in silenzio. Restano fuori dalla voce 6
il **ritaglio della clip** e i **keyframe**.

⚠️ **E quelle due sono una PROPOSTA NOSTRA, non lavoro dovuto** (segnato il 3/8,
dopo che Marco ha chiesto da dove venissero). Non le ha chieste lui: le ha messe
in coda una nostra revisione del codice il 31/7 (`ddca996`), che aveva trovato
incompleta la lista dei mancanti. Le altre due voci — animazione dei testi e
transizioni — erano lavoro dovuto; queste no. **Una cosa scritta in roadmap non
diventa dovuta perche' e' scritta li'**, e quando la si riporta va detto da dove
viene.

---

## 3 agosto 2026 — BARCODE ARTISTICO: la sagoma decide quali barre si vedono

Marco: un capitolato lungo — modalita' artistica, sagome, logo caricato
dall'utente, fascia protetta, persistenza, esportazione.

### ⚠️ LA DECISIONE CHE REGGE TUTTO: niente clipPath

La strada ovvia era una `<mask>` sopra le barre. Non funziona qui, e il motivo
si scopre solo guardando dove va a finire l'SVG: `editor.addSvg` passa da
`fabric.loadSVGFromString`, e **Fabric 5.3 non riporta le maschere**. Il barcode
sarebbe arrivato sul foglio senza sagoma: bello in anteprima, sbagliato nel
progetto.

E c'e' un secondo motivo, piu' profondo: **la risoluzione orizzontale di
qualunque sagoma su un barcode e' il numero di barre**, per costruzione —
spezzare una barra cambierebbe la geometria, che e' il divieto principale.
Quindi campionare una colonna per barra non e' un'approssimazione, e' il massimo
esprimibile.

Si calcola l'intersezione e si emettono **rettangoli**. Tre conseguenze:
l'SVG entra intatto in Fabric; **non esistono `id`**, quindi due barcode sulla
stessa pagina non POSSONO collidere (il problema e' tolto, non gestito); e anche
con un logo PNG l'esportazione non contiene raster.

### ⚠️ Tre difetti veri, e tutti trovati da prove su dati reali

Le unitarie fanno girare **JsBarcode vero** dentro jsdom, non un finto. Costava
di piu' e ha trovato subito due cose:
1. JsBarcode mette le barre dentro un `<g transform="translate(m,m)">`: le loro
   `x` sono RELATIVE. Ignorarlo spostava **tutte** le barre del margine — il
   divieto principale violato in silenzio, senza nessun errore;
2. su EAN-13 il numero non e' una scritta sola: sono tre `<text>` separati.
   Leggerne uno mostrava un EAN-13 con sotto la sola cifra «5».

Il terzo l'ha trovato la prova in browser: la configurazione si caricava
**solo cambiando strumento**, quindi selezionare un barcode col pannello gia'
aperto non faceva niente. Adesso si ascoltano gli eventi di selezione — con le
dipendenze su `[canvas, activeTool]` e non su `editor`, che si ricostruisce a
ogni salvataggio.

### La fascia protetta non e' un ramo del codice

Ogni barra riceve il tratto dalla zona protetta in giu' come **prima riga del
ciclo**, prima ancora di guardare la sagoma. Non c'e' nessun `if` in cui possa
mancare, e il minimo del 40% non si scavalca: `zonaProtettaValida` riporta
dentro i limiti qualunque valore, anche zero.

### Il logo non si sovrappone, e non si salva come object URL

Un logo caricato diventa una **griglia di copertura**, e da li' decide quali
porzioni superiori delle barre restano visibili. Nell'SVG non c'e' nessuna
`<image>`, e la prova in browser lo verifica.

Per la persistenza: gli SVG si salvano **sanificati**, i raster come **griglia
gia' calcolata e ridotta** — qualche kilobyte invece di qualche megabyte. Il
motivo sta in `db-egress-audit`: un'immagine dentro il progetto viaggia per
intero a ogni apertura E a ogni salvataggio, ed e' il modo esatto in cui il 26/7
e' finita la quota del database.

### `use-editor.ts` era al tetto, e i metadata sono passati lo stesso

Il file e' a 2245 righe su 2245. Per far arrivare `barcodeConfig` sull'oggetto
serviva una riga: e' stata **scambiata**, non aggiunta — `Object.assign` fa il
lavoro di due assegnazioni in una. Il tetto ha fatto quello per cui esiste:
costringere a cercare la forma piu' compatta invece di alzare il numero.

### Verificato

`tsc` pulito, lint 0, budget rientrati (46/46 disabilitazioni, e un `as any`
in meno), **51 prove unitarie** e **25 in browser**: fra queste, che lo script
dentro un SVG caricato NON viene eseguito, che la modalita' standard non ha
regressioni, e che cambiando intensita' le colonne restano identiche.

⚠️ **Cosa restava**: l'esportazione con logo PNG provata solo indirettamente
(la prova in browser caricava un SVG); nessuna prova di decodifica vera; il
drag and drop del logo assente. Chiusi tutti e tre — qui sotto.

### I tre buchi dichiarati sopra: chiusi tutti e tre

**1. La decodifica vera** (`tests/barcode-decodifica.test.ts`, 21 prove). Si
prende l'SVG che l'utente si porta via — dopo sagoma, intensita', palette e
logo — si ricostruisce la sequenza di moduli leggendo i rettangoli che abbiamo
emesso, e la si confronta con la **codifica canonica** che JsBarcode calcola
dalle tabelle di CODE 128, EAN, UPC, CODE 39 e ITF. Tutti e sei i formati,
anche con la maschera a righe piu' aggressiva e la zona protetta al minimo:
identica, bit per bit.

⚠️ Dice questo, e non «un lettore lo legge»: contrasto, inchiostro, supporto e
ottica non stanno in una prova software. Per questo il pannello continua a
consigliare di provare sul supporto di stampa.

⚠️ **La prima versione della prova era invariante per traslazione**, e l'ho
scoperto solo mettendo il guasto apposta: ricavava l'origine dal rettangolo piu'
a sinistra fra quelli che avevamo emesso noi, quindi spostando OGNI barra della
stessa quantita' si spostava anche l'origine e la stringa non cambiava. Adesso
l'origine arriva dalla geometria canonica.

E la coppia di prove e' stata **misurata**, non dichiarata: aggiungendo a ogni
barra un gemello spostato di un modulo, `barcode-render` diventa rossa 1 volta
su 28 e `barcode-decodifica` **20 su 21**. Una guarda se le barre attese ci sono
ancora, l'altra se c'e' qualcosa che non dovrebbe esserci. Nessuna delle due, da
sola, bastava.

**2. Il logo PNG e l'esportazione vera.** La prova in browser ora fabbrica un
PNG col canvas del browser (non un finto file con l'estensione giusta: quello
avrebbe provato il controllo del tipo, non il decodificatore), lo carica, mette
il barcode sul foglio e chiama la stessa `toSVG` di `saveSvg`. Niente raster nel
file esportato, col logo PNG dentro.

⚠️ Anche qui era **sbagliata l'asserzione, non il codice**: cercavo `clipPath`
nell'SVG intero e diventava rossa. Misurando: un foglio **vuoto** ne esporta
gia' uno — e' il ritaglio del foglio stesso, che c'e' da sempre. Adesso si
contano prima e dopo, e l'affermazione riguarda noi: il barcode non ne aggiunge
nessuno.

**3. Il trascinamento del file.** Il gesto che la gente prova per primo. Il
pulsante resta, perche' il trascinamento non e' raggiungibile da tastiera e sul
telefono non esiste: e' una scorciatoia in piu', mai l'unica strada. La prova
usa un `DataTransfer` vero con dentro un `File` vero, non una scorciatoia sul
gestore React — quella direbbe solo che la funzione esiste.

**Verificato**: 72 prove unitarie, **32 in browser**, 13 suite su 13 verdi
(`PORT=3100 npm run staging`, con l'altra sessione viva sulla 3000).

---

## 2 agosto 2026 — STUDIO VIDEO: l'animazione dei testi esce nel file

Marco: «lo Studio Video non è più in pausa, procedi con quello». Erano quattro
voci. **Una è chiusa**, e di una seconda c'è il pezzo difficile.

### ⚠️ Il difetto chiuso era il peggiore dei quattro

L'esportazione cuoceva **un PNG per testo, a metà della sua vita**, cioè a
regime. In `page.tsx` c'era scritto, per onestà: *«l'animazione di
ingresso/uscita si vede in anteprima ma NON nel file esportato»*. Dichiarare un
difetto è meglio che nasconderlo, ma resta il difetto peggiore che un editor
possa avere: **l'anteprima prometteva una cosa e il file ne consegnava
un'altra**. Chi monta si fida di quello che vede.

**La strada ovvia non regge**: un PNG per fotogramma per ogni testo sono
trentaseimila immagini per quaranta testi su trenta secondi, e `filter_complex`
con trentaseimila ingressi non è lento — non parte.

**L'osservazione che rende il problema piccolo**: un testo è animato *soltanto
nelle rampe*, che durano al massimo 0,35 s per lato; tutto il resto è identico a
sé stesso, e un'immagine che non cambia si cuoce una volta sola. Quindi il tempo
si taglia in **segmenti** (`overlay-segments.ts`, puro): dentro le rampe si
campiona, fuori un segmento solo, e ogni fotogramma porta **tutti** i testi
visibili insieme. Il conto dipende da quanta animazione c'è, non da quanti testi
ci sono: cinque testi su trenta secondi fanno ~50 immagini invece di 900.

⚠️ **L'istante cotto sta nel MEZZO del segmento, mai sul bordo.** Sul primo
bordo di una rampa l'opacità vale zero: cuocere lì darebbe un fotogramma
trasparente, cioè un testo che sparisce dal file. È la stessa trappola per cui
l'anteprima a pausa ferma disegna a regime (nota del 28/7 nel renderer), e una
prova la copre esplicitamente.

**E i tetti si dichiarano**: se c'è troppa animazione la cadenza scende invece
di troncare, e il pannello lo dice. Un'esportazione che riduce di nascosto la
fluidità produce di nuovo un file diverso dall'anteprima, solo più difficile da
scoprire. I testi lasciati fuori dal tetto hanno un canale a parte, **non
rosso**: «ho lasciato fuori tre testi» non è un guasto, e scriverlo accanto ai
guasti veri insegna a ignorare il rosso.

### La prova che conta non è quella del piano

`video-overlay-segments.test.ts` (12) prova **quali istanti** si cuociono. Un
piano giusto non dimostra niente se i fotogrammi a quegli istanti sono poi
tutti identici — sarebbe il difetto di prima, sopravvissuto dentro una funzione
nuova. Quindi `video-overlay-bake.test.ts` (7) chiama il renderer **vero** agli
istanti che il piano produce, con un contesto finto che registra: l'opacità
deve **crescere** lungo la rampa d'ingresso, calare in uscita, la scala deve
cambiare con «pop», la y con «rise», e nessun fotogramma può essere trasparente.

### Transizioni: c'è il pezzo difficile, e NON c'è il pulsante

Una transizione non è un filtro: **accorcia il montaggio**. Due clip da 5 s con
una dissolvenza da 1 s fanno 9 s, non 10 — quel secondo lo vivono insieme. E se
il tempo totale cambia, cambiano il playhead, le barre della timeline,
**l'istante in cui compaiono i testi** e la durata dell'audio.

Quindi il tempo si calcola in un posto solo (`transizioni.ts`, puro, 18 prove),
e `posizioneA` restituisce **due** clip durante la sovrapposizione: se ne
tornasse una sola, l'anteprima mostrerebbe un taglio netto dove il file ha una
dissolvenza. Il modulo è **generico** e non importa `VideoClip`: la pagina dello
Studio Video ha un suo tipo di clip, e un modulo del tempo che ne conosce due
diventa il posto dove si aggiunge il terzo.

⚠️ **Non è collegato, e non c'è nessun pulsante.** Mancano anteprima, timeline,
il comando nel pannello e la catena `xfade` nell'esportazione. Collegarne solo
una parte — per esempio il solo export — ricreerebbe **esattamente** il difetto
che questa stessa voce ha appena chiuso. Il modello è neutro sul comportamento:
senza transizioni `durataMontaggio` dà la stessa somma di sempre, e una prova lo
pretende, così i progetti già salvati non cambiano di un fotogramma.

`xfade` **c'è** nel core ffmpeg.wasm che ospitiamo: verificato sulle stringhe
che esistono solo nella sua tabella di opzioni (`wipeleft`, `circlecrop`,
`hlslice`, `fadeblack`), tutte presenti nel binario. `acrossfade` pure.

**Restano tre voci**: collegare le transizioni (lavoro dovuto), e — come
**proposta nostra**, non chiesta da nessuno — il ritaglio dell'inquadratura e i
keyframe.

---

## 2 agosto 2026 — QUATTRO VOCI DELLA CODA: diagrammi dal testo e tre hero

Marco, dopo l'audit: «procedi fino al completamento con i punti da 1 a 5».
Sono i primi cinque della lista «cosa posso fare da solo».

**1 · Gli avvisi SEO diventano bloccanti dove le meta le scrive una persona.**
Il difetto trovato dall'audit (`/immaginia-vs-canva`, 197 caratteri) era passato
perché era un *avviso*. Adesso su una pagina scritta a mano è un errore. ⚠️ **Non
su tutte**: le meta di una scheda modello o di un articolo si derivano dai dati,
e bloccare quelle vorrebbe dire che un nome lungo battuto nel pannello ferma la
consegna del sito. Il rapporto **dichiara la divisione** (26 bloccanti, 43 no):
un cancello che copre meno di quanto sembra deve dirlo. Controprova **su dati
veri**: puntato sulla produzione, che aveva ancora la descrizione vecchia, esce
`EXIT=1`; prima usciva 0.

**2 · Diagrammi dal testo (voce 5).** Il confine era «nodi e archi
**verificabili**». `validaSchemaDiagramma` gira sul server prima di rispondere e
nel browser prima di disegnare: due controlli, un solo posto dove le regole
esistono. ⚠️ **Si scarta e si dice** (frecce verso il nulla, su sé stesse,
ripetute); si **rifiuta** solo ciò che rende il risultato non interpretabile —
e gli id ripetuti rifiutano, perché lì la freccia finirebbe sulla casella
sbagliata **in silenzio**. La disposizione tocca solo le caselle nuove: quella
disegnata a mano resta dov'è, e la prova lo misura.

**3 · Hero: zone sicure, punto focale, leggibilità (voce 13).** ⚠️ **La prova
che conta non guarda la bandiera**: esporta col foglio pulito, accende le guide,
esporta di nuovo e pretende due immagini **identiche**. Un controllo su
`showInExport === false` resterebbe verde il giorno in cui l'esportazione
smettesse di leggerla. I ritagli sono scritti come **convenzioni, non garanzie**
— un tema su misura fa come vuole, e dirlo è la stessa scelta della nota Shopify
del 31/7.

**4 · Hero: anteprima (14) ed esportazione SEO (16).** L'anteprima è una
fotografia e non tocca il progetto; il ritaglio lo fa `background-size: cover`,
cioè il browser, quindi il numero e ciò che si vede non possono divergere. I due
campi SEO si **propongono** dai testi che stanno davvero nel disegno, e il
controllo prende la **sequenza innaturale di parole chiave** — tre volte la
stessa parola non capita scrivendo.

**5 · Il tetto sul peso dell'editor si è fermato.** 422 707 su 420 000. ⚠️ **Prima
di alzarlo, la misura**: i pannelli nuovi non c'entrano — cercati nei 23 chunk
contati, zero occorrenze, sono `lazy()`. È tutto `en.ts`, +4 907 B per 62 chiavi.
Alzato a 425 000, che lascia **2 293 B**: più stretto di prima. La pista per
l'estrazione vera (il dizionario pesa 98 501 B all'apertura) è scritta nel gate,
così chi arriva dopo trova una pista e non un mistero.

**Un rosso vero, ed è la parte migliore.** La prova dell'hero sosteneva che un
punto focale a `x=0` fosse fuori dalla zona sicura. Aveva torto **lei**: sul
foglio del demo (1080×1350) la zona sicura di Shopify è larga quanto tutto il
foglio e stringe solo in altezza. Corretta muovendo l'angolo, che è fuori per
qualunque forma di foglio. Se l'avessi «aggiustata» nel codice avrei rotto una
cosa giusta per far passare una prova sbagliata.

**Verificato**: `tsc` pulito, lint 0, **54 unitarie nuove**, e in browser 13/13
sui diagrammi e **19/19** sull'hero. Le quattro voci sono uscite da
`CODA_CANONICA` ed entrate in `CHIUSE`: una riga per ciascuna, e le due code
derivate hanno dovuto seguirla.

---

## 2 agosto 2026 — AUDIT INTEGRALE: cinque incoerenze, e una era live

Marco: «rileggi attentamente tutto, fai un'analisi approfondita, verifica che
tutto funzioni, poi aggiorna tutte le roadmap». Nessuna funzione nuova, versione
invariata (2026.08.02-98). Quello che segue è **misurato**, non dedotto.

### Su cosa è girata la verifica — che è la prima cosa da dire

Su **questo computer**, `C:\immaginia` — HEAD `8357472` all'inizio, `1fcc903`
alla fine (un'altra sessione ha committato nel frattempo). Non su un CI, non in
produzione: `npx tsc --noEmit` pulito · `npm run check` **verde** (21 gate) ·
`PORT=3100 npm run staging` **13 suite su 13 verdi** (la porta 3100 e non la
3000 perché `staging` uccide chi occupa la 3000, e con due sessioni sulla stessa
macchina è il modo in cui ci si ammazza a vicenda).

E poi **la produzione**, con `curl`, perché il resto è una macchina sola:
`/.well-known/oauth-protected-resource/mcp` espone due ambiti **senza**
`offline_access`, `/.well-known/oauth-authorization-server` **con**; e `POST
/mcp` senza token risponde `401` con `scope="projects:read projects:write"` —
cioè **solo gli ambiti concedibili**, la correzione della rel. 98, vista uscire
dal filo e non dedotta dal codice.

### ⚠️ 1. Una promessa già consegnata, viva sul sito

La roadmap pubblica diceva, **nella stessa pagina e nello stesso momento**, che
le richieste «adesso si votano» (rel. 95, oggi) e che il voto era il «prossimo
passo». Non in un file di lavoro: su `www.immaginia.com`, verificato con `curl`
prima di toccare niente.

**Togliendo la scheda, `e2e/test-roadmap.mjs` è diventata rossa** (7/8, dopo due
tentativi): pretendeva quel titolo fra il testo della pagina. Non è un difetto,
è il controllo che chiede conto di una superficie sparita — e va detto perché la
tentazione, davanti a un rosso che *sai* di aver causato tu, è cancellare la
riga. Invece segue il fatto, come già per il «Quinto split» tre righe sopra
nello stesso file: adesso verifica che la funzione sia raccontata dalla parte
giusta, cioè fra le cose disponibili.

### ⚠️ 2. E il motivo: il gate guardava un terzo della pagina

`codaPubblica` si ferma a `const active = [`. Quindi `active` e `planned` — due
sezioni intere — non erano guardate da **nessun** controllo, sotto un commento
che dichiara «queste frasi non possono ricomparire». Era vero per una lista su
tre. *«Un gate vede solo dove lo si punta»* è scritto in CLAUDE.md dal 27/7:
questa volta lo ha applicato a sé stesso.

Adesso copre tutte e tre le sezioni. **Controprova eseguita**: con la promessa
rimessa il gate va a 468/469, togliendola torna 469/469.

**La trappola che ho quasi preso**: quelle porzioni comprendono i **commenti**,
quindi il commento che spiega perché la voce è stata tolta non può ripetere la
frase — la farebbe risorgere agli occhi del controllo. È lo stesso errore del
27/7 col `data-testid` del menu schede, e me ne sono accorto **provando le
frasi con uno script prima di scriverle**, non rileggendo.

### ⚠️ 3. L'audit SEO segnalava un difetto vero, e passava lo stesso

37 URL, 37 titoli distinti, 31 con JSON-LD, 37 con `og:image`, **1 avviso**:
`/immaginia-vs-canva`, descrizione di **197 caratteri** su un massimo di 160.
È un *avviso*, quindi il gate resta verde — e la pagina è uscita così stamattina.
Oltre i 160 Google tronca, e a cadere sarebbe stata la coda **col prezzo**, che
è l'unica riga per cui si clicca su un confronto. Riscritta a **152**.

### ⚠️ 4. Un numero derivabile, scritto a mano, sbagliato di cinque

`STATO.html`: «**153** prove e2e». `check-e2e-orphans.mjs` ne conta **158**, e
le conta lui. Stava cinque righe sotto la card che dice «un numero che nessuno
deriva non si scrive». Corretto, e adesso **quel gate confronta la cifra scritta
con quella derivata**: col 153 dice `FAIL · docs/STATO.html dice 153 prove e2e,
ma ce ne sono 158`.

Cercando lì, gli altri numeri a mano della stessa griglia erano vecchi allo
stesso modo: pacchetto editor `416.627`/`143.435` contro i `417.852`/`143.856`
misurati oggi, e i JSON-LD fermi a 15 quando sono 31. Riscritti tutti, e
aggiunto il **peso totale per aprire l'editor** (`1.682.697` raw, `506.848`
gzip) che il budget misura a ogni corsa e la card non riportava.

### ⚠️ 5. Due documenti descrivevano un'infrastruttura che non esiste

`STATO.html` elencava sei pezzi che si spostano sul VPS e **taceva l'unico che
non si sposta**: il database. Aggiunta la scheda. E la tabella storica del 23/7
afferma che «serverplan supporta Postgres+MySQL» — falso dal 27/7, quel Plesk ha
solo MySQL 8 — consigliando una strada che non esiste: ha adesso la correzione
sopra. Le icone vecchie di una sezione storica non riaprono un lavoro chiuso,
ma un **fatto tecnico falso** si segue, ed è diverso.

### La coda è stata riverificata contro il codice

Voce per voce, senza fidarmi di come è scritta: `features/hero/` ha **solo**
`formati-hero.ts`; in `features/video/` non c'è transizione, keyframe né
ritaglio; i 32 dizionari sono **tutti europei**; `n8n` è una parola in tre file;
`rate-limit-store.ts` ha il contratto e lo store in memoria. **Nessuna voce da
chiudere, nessuna da riaprire** — la coda diceva la verità.

### Una cosa che si è risolta da sola mentre l'audit girava

All'inizio `main` era **un commit avanti** a `origin/main` (`8357472`, il brief
MCP minimo): la produzione serviva la -98 mentre il riquadro in cima a
ROADMAP.md descriveva già il brief minimo al presente. Non l'ho spinto —
pubblicare è una decisione di Marco.

Mentre le suite giravano, **un'altra sessione sullo stesso clone** ha aggiunto
`1fcc903` («fix(mcp): inoltra i layout completi») e ha spinto tutti e due.
Verificato: `main` e `origin/main` allineati, e la roadmap pubblica espone
`data-revision="1fcc903"`. La mia area di lavoro — sette file — è sopravvissuta
intatta al commit dell'altra sessione, che è esattamente quello che deve
succedere: percorsi espliciti, mai `git add -A`.

---

## 2 agosto 2026 — Una frase breve è già un brief MCP

`immaginia_create_complete_project` espone ora `brief` come unico campo
obbligatorio. La descrizione in `tools/list` dice esplicitamente che argomenti e
frasi nominali brevi devono attivare subito la creazione. Il backend deriva
nome, formato, palette, testi e composizione e salva sei livelli Fabric
separati: non è un'immagine appiattita. La prova locale copre il contratto e la
generazione; la selezione effettiva del tool resta da ripetere nell'interfaccia
ChatGPT dopo la pubblicazione.

## 1 agosto 2026 — Le variabili d'ambiente hanno un elenco solo (audit, punto 4)

Commit `b51a53b`, senza numero di release: la 92 era già presa dalle briciole,
e questo lavoro non ha bisogno di un numero per esistere.

**Il difetto non era «manca una variabile»**: era che codice, `.env.example` e
documentazione usavano **nomi diversi per la stessa cosa**, e niente lo rendeva
rosso. Trovati dal gate al primo giro, tutti veri: `docs/NOTE.md` diceva di
configurare `GITHUB_CLIENT_ID` e `GOOGLE_CLIENT_ID` — nomi che il codice **non
ha mai letto**, perché NextAuth v5 legge `AUTH_GITHUB_*`; `.env.example` non
nominava nessuna delle sei `STORAGE_*`; e chiedeva ancora le chiavi UploadThing
della v6.

**⚠️ `validaAmbiente` non lancia mai.** Su Vercel ogni rotta è la stessa
funzione: morire all'avvio per una variabile *facoltativa* abbatterebbe tutto il
sito. La validazione descrive; si fallisce a voce alta prima, nel gate.

**⚠️ Il confronto è in una direzione sola.** `AUTH_GOOGLE_SECRET` e
`AUTH_GITHUB_SECRET` non compaiono in nessun `process.env.` nostro: le legge
NextAuth. Un controllo che cercasse solo quello le direbbe morte, e toglierle
spegnerebbe l'accesso in silenzio. Il catalogo può dichiarare più di quanto il
codice nomina, e ogni voce del genere dice **chi la legge**.

**La controprova ha bocciato il controllo stesso.** La prima versione cercava i
prefissi che usiamo e non avrebbe mai visto `GITHUB_CLIENT_ID`, cioè il caso da
cui nasce: un nome sbagliato ha un prefisso diverso da quello giusto, altrimenti
non sarebbe sbagliato. Adesso cerca la **forma**.

**Prove**: gate 5/5 controprovato nelle due direzioni, 13 unitarie nuove. `npm
run check` completo non su albero pulito — seconda sessione nello stesso clone —
ma il commit contiene solo i miei sei percorsi, e la CI ha verificato quello.

---

## 1 agosto 2026 — MCP: il riquadro era grande, il bitmap restava piccolo

La prova reale col gelato ha trovato un difetto che la risposta `asset: 1` non
poteva vedere: il JSON dava all'immagine `width: 900` e `height: 900`, ma Fabric
aveva ricevuto un bitmap 256×256 senza scala e lo disegnava nell'angolo del
riquadro. Ora l'upload legge la misura intrinseca con Sharp e il compilatore
scrive `width`/`height` reali più `scaleX`/`scaleY` verso la misura richiesta.
Una prova misura entrambe: 1254×1254 deve occupare esattamente 900×900.

---

## 1 agosto 2026 — Modelli AI fuori dalla build

BiRefNet e Whisper non vengono più scaricati da `npm run build` né copiati
nel deploy. Il browser li prende solo al primo uso da URL Hugging Face CDN
bloccati a commit immutabili, verifica dimensione e SHA-256, quindi li mette
nella Cache API usata da Transformers.js. Se rete, dimensione o impronta non
corrispondono, la funzione fallisce in chiaro e non usa un artefatto diverso.

Misura Vercel, entrambe le corse senza cache per il cambio Node: fase da
`npm run build` a `Build Completed` **190,3 s → 162,8 s** (-27,5 s). Cache
caricata **664,33 MB → 664,21 MB**: praticamente invariata, perché Vercel
salva `node_modules` e `.next/cache`, non i file generati in `public`. Il dato
da 862 MB dell'audit apparteneva alla vecchia chiave Node 24 e non è quindi un
prima confrontabile. Dal deploy spariscono invece **142.235.304 byte** di
artefatti modello/configurazione.

---

## 1 agosto 2026 — Node 22 uguale in CI e produzione

`package.json`, entrambi i job di `.github/workflows/quality.yml` e il progetto
Vercel dichiarano ora la stessa major: Node 22. Prima la CI provava Node 20
mentre Vercel costruiva con Node 24: un controllo verde su una major diversa
non dimostrava che la build di produzione fosse sana.

---

## 29 luglio 2026 — VOCE 2i: la misura prima del codice, e il pezzo che ne esce

**La roadmap chiedeva di misurare il costo in byte prima di scegliere. Fatto, e
la risposta cambia la strada.**

MobileSAM/SAM in ONNX stanno fra 25 e 40 MB. Il pacchetto iniziale DELL INTERO
EDITOR e 395 kB: sarebbero cento volte l editor per una funzione sola. Fuori
discussione, non «pesante».

**E non serve.** BiRefNet non produce «un soggetto»: produce una MATTE. Quella
mappa puo contenere macchie separate — due persone, un cane e una bici — e noi
le incollavamo tutte in un livello solo NON perche fosse giusto, ma perche
nessuno le aveva mai separate. Terza volta in tre giorni che il lavoro e
«collegare» e non «costruire».

Consegnato `src/lib/separa-oggetti.ts`, puro, zero byte nuovi. Quattro
decisioni con la loro prova: collegamento a 4 direzioni e non 8 (in diagonale
due persone che si sfiorano tornerebbero un blocco solo); esplorazione
iterativa e non ricorsiva (su 12 megapixel la ricorsione chiude la scheda —
provato su 2000x2000); le briciole sotto lo 0,4% non diventano livelli; sopra
otto macchie si torna a uno, perche una matte rumorosa non e una foto con
quaranta oggetti. Unitari 11/11.

**QUELLO CHE NON ERA ANCORA quando ho scritto questa voce** — e che e' stato
fatto lo stesso giorno, poche ore dopo. La riga qui sotto e' rimasta a dire il
falso fino alla release 53, e vale la pena lasciarla visibile: il commit che ha
collegato la separazione al foglio (`8411473`) ha aggiornato ROADMAP.md e NON
questo file, cioe' la memoria del progetto. Chi avesse ripreso il lavoro
leggendo qui avrebbe rifatto una cosa gia' fatta.

· ~~non si vede nel prodotto — `replaceWithDecomposition` accetta ancora UN
  soggetto, e finche non prende un elenco la separazione non arriva sul
  foglio~~ → ✅ **COLLEGATO lo stesso giorno**: `replaceWithDecomposition`
  accetta `subjectUrls`, due macchie diventano «Oggetto 1» e «Oggetto 2», con
  una sola resta «Soggetto» (una funzione nuova non cambia il comportamento di
  chi non la usa). Si aspettano TUTTI i ritagli prima di toccare il foglio —
  aggiungerli via via darebbe un passo di annulla per oggetto — e si riempie
  per indice, non accodando, perche' i caricamenti finiscono quando vogliono e
  «Oggetto 1» deve restare il piu' grande. `smoke-piu-oggetti` 5/5;
· e non risolve il caso di Marco. Il paesaggio con l isola non fallisce perche
  la matte ha piu macchie: fallisce perche BiRefNet non trova NIENTE, non
  essendoci un primo piano saliente. Li serve che sia la persona a indicare l
  oggetto, con `magicWandSelect` che c e gia. Due passi, questo e il primo.

---

## 1 agosto 2026 — NOTA (subito dopo la 87): la card dei numeri adesso dice su cosa ha misurato

**Non è una release: è la chiusura di un difetto preso due volte in tre ore.**

La release 86 aveva corretto tre numeri fermi a una corsa vecchia in
`docs/STATO.html` («unitari 1296/1296 su 223 suite», «12 suite su 12»,
«resilienza 41/41»). La release 87 è uscita poche ore dopo e li ha lasciati
indietro **di nuovo**: 1462 invece di 1486, coerenza 390 invece di 396,
resilienza 48 invece di 50 — con sopra scritta la frase *«rimisurato l'1/8»*,
che nel frattempo era diventata falsa anche lei. Un numero sbagliato con
accanto la parola «rimisurato» è peggio di un numero sbagliato e basta.

**Non è distrazione: è che niente derivava quei numeri.** L'unico che ha tenuto
è il conteggio delle suite (13/13), perché la rel. 86 gli aveva messo accanto un
controllo che lo confronta con `suite-groups.mjs`. Gli altri tre erano testo
libero, e il testo libero invecchia da solo — stessa lezione della coda
(rel. 73) e della motivazione dell'MCP di moderazione (rel. 86).

**Cosa può promettere onestamente un gate qui.** Quanti siano i test unitari,
un controllo statico non lo sa senza eseguirli. Ma può pretendere che la card
**nomini la release corrente**: la versione cambia a ogni consegna, quindi una
card rimasta indietro diventa **rossa** invece di restare plausibile. Non
garantisce che i numeri siano giusti; garantisce che qualcuno li abbia
guardati. Controprova fatta: rimessa la versione a `-86`, il gate va a
**396/397**; rimessa a posto, **397/397**.

Numeri della 87, rimisurati: unitari **1486/1486** su **266** suite · coerenza
**397/397** · resilienza **50/50** · budget EXIT=0.

### Seguito (1/8, poche ore dopo): il timbro ha funzionato a metà, e i numeri sono usciti dalla card

**Il controllo qui sopra ha fatto meno di quanto pensassi.** Ha costretto la
release 88 ad aggiornare la release citata — quello sì — ma **non i numeri
accanto**: coerenza 397 invece di 406, unitari 1486 su 266 invece di 1509 su
271. Quindi la lezione vera è più stretta di come l'avevo scritta: *un controllo
che pretende un timbro fa guardare la riga, non fa rimisurare chi guarda.*

**Decisione di Marco: togliere dalla card i numeri che il gate non può
derivare.** È la scelta giusta e va detta per intero — quei conteggi il gate non
li sa: quanti test unitari esistano non si scopre senza eseguirli, e un
controllo statico che finge di saperlo sarebbe la quarta versione dello stesso
errore. Quindi si toglie la causa invece di rincorrere l'effetto.

Nella card restano gli **esiti** (verde, `EXIT=0`) e il conteggio delle suite,
che è **derivato** da `suite-groups.mjs` ed è infatti l'unico che non è mai
andato fuori sincrono in tre giorni. I conteggi esatti vivono nelle note delle
release: sono la fotografia di **una** corsa, e per definizione non invecchiano.

Un controllo nuovo vieta che i numeri tornino: guarda la card senza gli `<code>`
e senza le entità HTML, e boccia sia un rapporto `N/N` sia qualunque numero di
tre cifre. Per questo la card non porta più nemmeno **date con la barra** —
`31/7` e un conteggio sono la stessa cosa per una regola, e una regola che deve
distinguerli si sbaglia il giorno che cambia il testo. Controprova nelle due
forme: rimettendo `407/407` il gate va a **406/407**, rimettendo `1509` idem;
ripristinato, **407/407**.

*(E il controllo ha pescato sé stesso al primo giro: `&#171;` e `&#187;` — le
virgolette basse — per una regex sono tre cifre. Sesto caso in questo progetto,
e stavolta l'ho scoperto dal rosso invece che dopo.)*

---

## 2 agosto 2026 — VOCE 22 IN CODA: animare una foto (analisi di LongCat-Video)

Marco ha segnalato [LongCat-Video](https://github.com/meituan-longcat/LongCat-Video)
chiedendo se si puo' inserire. **In Immaginia la funzione non c'e'**: lo Studio
Video monta clip e immagini con `ffmpeg.wasm`, e l'«Anima» dell'editor e' un
modello temporale sui livelli — cioe' una GIF/MP4 di cio' che hai gia' disegnato.
Da una foto ferma non nasce niente che si muova.

### Cosa dice la repo, verificato

- **13,6 miliardi di parametri**, denso. Licenza **MIT**, pesi compresi:
  compatibile con la regola 7 del progetto.
- Fa testo→video, **immagine→video**, continuazione, avatar audio-driven.
- 480p/720p a 30 fps, fino a minuti di durata.
- **116,5 s per 93 fotogrammi 720p** e 142,0 s per 189, *su una singola H800*,
  con tutte e tre le ottimizzazioni attive (LCM a 16 passi, coarse-to-fine,
  block sparse attention).
- ⚠️ **La VRAM non e' dichiarata**: ne' nel paper ne' nella scheda su Hugging
  Face. Una latenza dichiarata senza la memoria che serve per ottenerla e'
  meta' informazione.

### Perche' non si ospita

Non e' una questione di ottimizzazione, e' un **ordine di grandezza**. La
rimozione sfondo gira nel browser perche' BiRefNet Lite pesa 98 MB; qui servono
decine di gigabyte di pesi e una GPU da datacenter. E il server GPU non e' una
scelta tecnica ma **di costi**: un'H800 in affitto sta fra i 2 e i 3 dollari
l'ora, cioe' ~8 centesimi di solo calcolo per video, piu' la macchina accesa.

La strada e' **Replicate**, gia' collegato per FLUX: li' si comprano secondi di
GPU invece di una macchina. E allora la domanda vera non e' «LongCat si' o no»
ma **quale modello immagine→video prendere**, e si decide sul prezzo per secondo
e sulla qualita' — non su questa repo. La repo e' la prova che la cosa si puo'
fare, non la strada per farla.

### La voce in coda, col confine scritto

E' la **voce 22**. Sei confini, e il piu' importante e' il secondo: un video
richiede **minuti**, quindi serve una coda e non un'attesa — chiudere la scheda
non deve perdere il lavoro. Poi: il costo si vede prima con un tetto per
persona; un video che non arriva non consuma la quota; solo Pro, perche' ogni
clic costa soldi veri; e nessuna anteprima che poi esce diversa.

⛔ **Accenderla e' di Marco**: scegliere il modello e aprire la spesa non sono
decisioni mie. Il resto lo scrivo io, spento.

---

## 2 agosto 2026 — «Immaginia o Canva?»: la pagina che sembrava di un altro sito

Senza numero di release: la 97 era già presa dall'OAuth, e questo lavoro non ha
bisogno di un numero per esistere (stessa scelta del commit `b51a53b`).

Marco, guardando la pagina: **«sembra una grafica fatta da un bambino… è troppo
lontana dal mokup di Immaginia.com»**.

### Il difetto non era il gusto, era l'appartenenza

La pagina era un `h1`, un riquadro violetto e una `<table>` nuda, **in Tailwind
grezzo** — mentre la home, `/modelli` e `/rimuovi-sfondo` vivono tutte su
`immaginia-landing.css`. Non era brutta: **era un altro sito**. Riscritta col
foglio condiviso non ho inventato un solo colore: `.hero-badge`, `.btn-magia`,
`.card`, `.eyebrow`, `.close-cta`, `.pill` c'erano già tutti.

⚠️ **`--container` è 1568px**, giusto per una vetrina e troppo largo per una
pagina che si **legge**: qui il contenuto si stringe a 1180px. Un token si
rispetta, non si subisce.

Header e footer sono saliti da `modelli/_chrome.tsx` a
`features/marketing/site-chrome.tsx`: stavano in una cartella che parla di
modelli, e il confronto era la seconda pagina a chiederli. `_chrome.tsx` resta
come ri-export, così i percorsi dei modelli non cambiano.

### Il terzo piano esisteva solo nella chat

Marco: «se non ricordo male c'è immaginia pro e immaginia ultra». Aveva ragione
— sessione «Immaginia Grafica 3» del **31/7**: Ultra a **14,99 €/mese**, 100 GB,
30 canzoni + 10 di bonus, 4,22 € di margine nel caso peggiore. Non era mai
arrivato in pagina perché **il via finale non c'era mai stato**. L'annuale a
**149 €** è dedotto dalla regola del Pro (dieci mesi pagati, due in regalo) e
confermato da Marco il 2/8.

⚠️ **Né Pro né Ultra si possono comprare**: le chiavi Stripe non sono su Vercel.
Mostrare i prezzi come attivi sarebbe una promessa che il sito non mantiene al
primo clic. La fonte è **`PIANI_A_PAGAMENTO_ATTIVI`** in `features/prezzi`: una
riga, non sei pagine, il giorno che si accende.

### I numeri gonfiati costano più di quanto rendono

La pagina scriveva «Centinaia» di modelli. Ne abbiamo **decine** (22 in
`templates-seed.json` + 11 predefiniti). Su una pagina il cui unico argomento è
l'onestà, un numero verificabile in un clic non fa perdere una riga: fa perdere
**anche quelle vere**. Ora dice «Decine, e ne nascono ogni giorno» — la leva è
il **ritmo**, non la quantità, che contro 600.000 modelli perdiamo comunque.

Per lo stesso motivo la frase «ne vinciamo sei, ne perdiamo due» **si calcola
dai dati** invece di essere scritta a mano: una riga aggiunta alla tabella
l'avrebbe smentita senza far diventare rosso niente.

### `COSA_RESTA_GRATIS` smentiva la tabella due sezioni più sotto

Elencava quattro voci generiche («l'editor», «i font») e **taceva le tre
funzioni per cui la gente compra Canva Pro** — sfondo, ridimensiona, Brand Kit —
che da noi sono gratis e che la tabella rivendicava riga per riga. Portata a
nove voci, ognuna corrispondente a una riga del confronto. Vale anche per
`/prezzi`, che legge la stessa costante.

### Due incoerenze trovate e lasciate a Marco

- **Nel menu Scarica non c'è nessun paywall**: PDF, PDF da stampa, PPTX e WebP
  sono liberi. Ma la scheda Pro di `/prezzi` vende «Esportazione senza filigrana,
  in PNG, JPG, PDF, SVG e video» — promette a pagamento roba già gratis.
- **Il «limite giornaliero» dell'AI non esiste nel codice**: l'unico limite vero
  è *8 immagini al minuto* (`IMAGE_LIMITS`), e la pagina scrive quello.
  `COSA_C_E_NEL_PRO` promette «senza limite giornaliero» su un tetto mai
  costruito.

⚠️ Scritte anche nella **coda corrente come voce 30** (2/8, su domanda di
Marco: «hai inserito questa cosa nella roadmap?»). Non bastava averle qui: una
voce aperta che vive solo in una nota di diario è **persa**, ed è precisamente
il difetto per cui esiste la coda in cima al file — «le code dicono la verità»,
release 49. Il diario racconta cosa è successo; la coda dice cosa manca.

### Verificato su cosa

⚠️ Durante il lavoro l'altra sessione ha committato **due volte** (release 96,
97) toccando anche `check-roadmap-consistency.mjs`. Le verifiche fatte sugli
alberi precedenti sono state **buttate e rifatte**: un verde vale per l'albero su
cui è girato, non per il commit che uscirà. Ultima corsa su un **worktree
isolato** (mai la 3000 né `.next` del repo, perché il loro `npm run staging` era
in corso): `tsc` 0 · eslint 0 · unitari 12/12 · gate coerenza 449/449 · budget
qualità passati · `smoke-prezzi-invito.mjs` verde (14 righe) · 21 controlli in
browser su desktop e telefono, tabella che diventa schede sotto i 900px compresa.

---

## 2 agosto 2026 — RELEASE 2026.08.02-99: i modelli per abbonati

Marco: «vorrei assegnare i modelli solo agli utenti pro. […] LO avevo chiesto e
se non ricordo avevi detto di averlo fatto». Aveva ragione — e anch'io, ma su
meta' diverse. Il badge PRO e il blocco nel pannello c'erano dal 21/7. Il resto
no.

### ⚠️ Misurato con curl, non dedotto

GET /api/projects/templates → 401 senza sessione (giusto).
GET /api/projects/templates/:id → **200, 22.961 byte di disegno Fabric**.
POST /api/projects/from-template → 200, copiava il modello.
Dopo: 401, 401, 401.

### Mancavano due cose, e la seconda era la porta

1. **Nessuno poteva accendere il flag**: la rotta admin che pubblica un modello
   scriveva `isPro: false` e quella che lo toglie pure; l'unico `isPro: true`
   del repository stava dentro l'`.omit()` che ne VIETA la scrittura.
2. **Due porte**: `from-template` non restituisce il disegno, lo COPIA. Una
   porta chiusa e una aperta sulla stessa stanza fanno una stanza aperta.

### ⚠️ «Ha il Pro» aveva DUE definizioni

Il client passa da `/api/subscriptions/current`, che PRIMA del database applica
beta aperta e allowlist; `haPro()` in `spazio.ts` non conosce nessuna delle
due. Col secondo lettore, oggi: pannello che mostra il modello sbloccato e
server che risponde «paga», senza un errore nei log. La regola sta ora in
`lib/server/abbonamento.ts`, una volta.
⚠️ La differenza con lo SPAZIO e' voluta: i gigabyte costano, un modello no.

### ⚠️ Due trappole prese in faccia

**`verifyAuth()` come middleware ha fatto rosse due suite che avevano la rotta
MOCKATA** (`smoke-brand-template`, `test-cockpit`): intercettano
`**/api/projects**`, quindi la mia risposta non la vedevano. Il difetto era il
MONTAGGIO della catena, non la risposta. Bisecato — verdi senza il mio cambio,
rosse con — e risolto usando `getAuthUser` DENTRO il gestore.

**Il pulsante «Solo Pro» ha portato la riga a 391px su 320**, e l'ha preso
`smoke-admin-mobile`, la prova scritta ieri, alla prima occasione utile.

### ⚠️ Cosa non succede ancora

Con la beta aperta tutti sono Pro: marcare un modello «Solo Pro» oggi non blocca
nessuno. Comincia a mordere a beta chiusa — e la beta si chiude SOLO con la
stringa esatta `false` (un `=0` la lascia aperta in silenzio: c'e' un test).

### ⚠️ AVEVO ANNUNCIATO UN VERDE CHE NON C'ERA

`npm run check` non e' mai stato exit 0. Il comando finiva con
`; echo "exit=$?"` e quell'`echo` riesce SEMPRE: la notifica riportava zero
parlando dell'echo, non del controllo. Nel log: «Budget superati: dimensione
API admin.ts» — l'interruttore «Solo Pro» aveva portato il file a 1.153 su
1.126, e main e' rimasto rosso finche' non me ne sono accorto.
Non ho letto il numero: ho creduto alla scatola che lo conteneva. Il codice di
uscita si legge dal comando, mai da un involucro che ne aggiunge un altro dopo.

Pagato con l'OTTAVA ESTRAZIONE: le tre rotte `manage-templates` hanno lasciato
il lavoro sui dati in `lib/server/admin-templates.ts` e tenuto il controllo
d'accesso. 1.153 → 1.108, tetto sceso a 1.108. Il modulo e' dichiarato fra i
propagatori voluti (la rotta distingue «vuoto» da «irraggiungibile»).

### L'anteprima chiesta da Marco

`/dev/modelli-pro-preview`: corona e finestra coi componenti veri, forzando il
solo stato «non sei abbonato». La pagina dichiara di NON provare il rifiuto del
server. ⚠️ Scrivendola avevo montato il modale che il sito monta gia': due
finestre sovrapposte, invisibili perche' identiche. L'ha trovato Playwright, e
adesso il conteggio e' un'asserzione.

Verificato: npm run check exit 0 · 5 unitarie con controprova · 4 sulla porta
vera senza cookie · quattro suite del browser tornate verdi.

---

## 2 agosto 2026 — RELEASE 2026.08.02-98: il pulsante «collega», la seconda meta'

Marco: «fai la parte del bridge, securitySchemes e _meta».

La release 97 aveva consegnato l'authorization server e lasciato scritto un
rischio: *«la UI di collegamento di ChatGPT vuole DUE meta'; senza, non
fallisce niente — semplicemente il pulsante non compare»*. Questa e' l'altra
meta'.

### ⚠️ TRE COSE CHE LA DOCUMENTAZIONE NON DICE, E CHE CAMBIANO L'IMPIANTO

**1. `securitySchemes` non e' nella specifica MCP.** Verificato sugli schemi
ufficiali di TUTTE le revisioni (draft, 2026-07-28, 2025-11-25, 2025-06-18):
zero occorrenze. Esiste come proposta SEP-1488, non recepita. E'
un'**estensione proprietaria di ChatGPT**. Sta scritto nel codice perche' fra
sei mesi qualcuno la cerchera' nella specifica e non la trovera'.

**2. E va in `_meta`, non accanto a `description`.** La documentazione OpenAI la
mostra come campo di primo livello del tool, e il loro server di riferimento la
emette in tutti e due i posti — ma quello e' Python, dove Pydantic e'
configurato con `extra="allow"`. Il nostro SDK e' TypeScript e costruisce la
risposta a `tools/list` con un elenco **CHIUSO** di campi (`server/mcp.js`:
name, title, description, inputSchema, outputSchema, annotations, execution,
_meta). Misurato leggendo il pacchetto: un campo di primo livello sconosciuto
**sparisce in silenzio**. Copiare l'esempio della documentazione avrebbe
prodotto codice che sembra fare qualcosa e non fa niente.

**3. Gli apici singoli nell'esempio sono un artefatto.** Nel Markdown di OpenAI
il valore di `mcp/www_authenticate` e' avvolto in apici singoli. Il loro server
di riferimento non li produce, e un valore cosi' violerebbe la RFC 9110
(`'Bearer` non e' un auth-scheme valido). Scritto senza.

### LA TRAPPOLA VERA, che una dichiarazione onesta avrebbe fatto scattare

Sette dei tredici strumenti chiedono ambiti che OAuth non concede — `tickets:*`,
`users:*`, `moderation:propose`, `commands:write`. Dichiarare
`{type:"oauth2", scopes:["tickets:read"]}` sarebbe **esatto** e romperebbe
tutto: ChatGPT chiederebbe quell'ambito, il nostro authorize risponderebbe
`invalid_scope`, e il giro morirebbe **prima** della pagina di consenso. Per una
dichiarazione vera.

Quindi si dichiara `oauth2` solo dove OAuth arriva davvero: **cinque**
strumenti, quelli dei progetti. Gli altri sette non dichiarano niente — meglio
nessun collegamento che un collegamento che non sblocca.

### ⚠️ E LO STESSO DIFETTO CE L'AVEVO IO, DALLA MATTINA

Il 403 di una rotta che vuole `tickets:read` annunciava `scope="tickets:read"`
nel `WWW-Authenticate`. Un client conforme fa **esattamente quello che gli si
dice**: rifa' il giro chiedendo quell'ambito, e sbatte contro `invalid_scope`.
Cioe' l'header mandava il client in un vicolo cieco, con la voce di chi sa la
strada. Adesso si annunciano solo gli ambiti concedibili; se non ne resta
nessuno il parametro sparisce e la descrizione dice come si fa davvero (un token
personale). Trovato scrivendo il bridge, non rileggendo il codice.

### L'HEADER SI INOLTRA, NON SI RISCRIVE

`createApiRequest` lanciava un `Error` con dentro una frase, buttando via lo
stato HTTP e il `WWW-Authenticate` che il server aveva appena mandato. Adesso
c'e' `ErroreApi` che li porta, e `safeTool` mette la sfida in
`_meta["mcp/www_authenticate"]` — **quella del server**, tale e quale. Una
seconda copia costruita nel ponte divergerebbe al primo cambiamento, e la copia
sbagliata sarebbe proprio l'unica che il client legge.

E si mette **solo** su 401 e 403: un 429 o un 500 non si risolvono
riautorizzando, e far comparire «collega» per un guasto temporaneo fa rifare il
consenso a vuoto.

### LE REGISTRAZIONI PASSANO DA UN AIUTANTE, E IL GATE L'HA PRESO

I tredici tool non chiamano piu' `server.registerTool` direttamente: passano da
`registra(...)`, che attacca il `_meta` da solo. Se ognuno se lo scrivesse
addosso, il quattordicesimo nascerebbe senza — e non lo direbbe nessuno.

`check-roadmap-consistency` deriva l'elenco degli strumenti proprio da quelle
chiamate: ha trovato **zero** tool e ha concluso che `docs/MCP.md` ne prometteva
tredici inesistenti. Aveva ragione a diventare rosso — guardava nel posto giusto
con gli occhi vecchi. Adesso riconosce entrambe le forme.

### VERIFICATO

16 prove nuove in `tests/mcp-securityschemes.test.ts`, **contro-prove eseguite**:
togliendo il filtro sugli ambiti diventano rosse 3 prove, spegnendo il `_meta`
ne diventano rosse 2, e al ripristino tornano 16/16.

La catena intera e' misurata sulla rotta vera: `tools/list` chiamato su
`src/app/mcp/route.ts` restituisce 13 strumenti, cinque con
`{"type":"oauth2","scopes":[...]}` dentro `_meta`, sette senza, uno `noauth`.
Non e' un'affermazione sul codice: e' quello che esce dal filo.

tsc pulito, lint 0, coerenza roadmap 449/449, unitarie verdi, MCP 33/33.

## 2 agosto 2026 — RELEASE 2026.08.02-97: il server MCP si collega a ChatGPT

Marco: «rendere il server MCP remoto di Immaginia collegabile come app
personalizzata di ChatGPT mediante OAuth 2.1».

### Il motivo non era la comodita'

La schermata «Crea app» di ChatGPT non ha un posto dove incollare un PAT:
offre OAuth, «nessuna autenticazione» o mista. Quindi `https://www.immaginia.com/mcp`
non era scomodo da collegare — era **incollegabile**. Il PAT resta intatto per
il server locale, per Claude e per Cursor; accanto nasce un secondo modo di
presentarsi.

Endpoint: `/.well-known/oauth-protected-resource/mcp` (e anche senza coda) ·
`/.well-known/oauth-authorization-server` · `POST /api/oauth/register` ·
`GET /oauth/authorize` + `POST /api/oauth/consenso` · `POST /api/oauth/token` ·
`POST /api/oauth/revoke`.

### ⚠️ Le rotte sono state MISURATE, non dedotte

In App Router una cartella che inizia con «.» poteva benissimo essere ignorata
dal router, e i documenti di scoperta avrebbero risposto **404 senza che niente
lo segnalasse** — con il PAT che continuava a funzionare, quindi con nessun
sintomo. Letto alla fonte (`next/dist/build/entries.js`: filtra solo i segmenti
che iniziano con `_`) e poi verificato nel manifesto della build: le cinque
rotte ci sono.

### ⚠️ Due specifiche che si contraddicono, e non era una scelta

MCP 2026-07-28 dice **SHOULD NOT** mettere `offline_access` fra gli
`scopes_supported` della risorsa protetta. La documentazione OpenAI dice che
senza `offline_access` negli `scopes_supported` ChatGPT «may lose access after
the original authorization expires».

Nel primo giro i due documenti condividevano una sola costante, quindi sembrava
una scelta fra chi violare. **Non lo era**: sono due documenti diversi che
parlano di due cose diverse. Adesso la risorsa protetta non ce l'ha e
l'authorization server si', e una prova pretende che i due elenchi restino
diversi esattamente per quello.

E `offline_access` sta FUORI dagli ambiti concedibili: si puo' chiedere, non
apre niente. Se finisse nell'elenco sbagliato diventerebbe un permesso
sull'API con un nome che non somiglia a un permesso — invisibile a chi rilegge
fra sei mesi.

### Perche' la registrazione dinamica non e' un vezzo

La redirect di ChatGPT e' `https://chatgpt.com/connector/oauth/{callback_id}`,
generata per app e leggibile solo dopo averla creata. Scriverla a mano sarebbe
stato un controllo severo che non protegge niente. Registrata dal client, si
confronta **carattere per carattere**: niente prefissi, niente normalizzazioni,
nemmeno una barra finale in piu'.

### Due errori miei, trovati e corretti

1. **Un commento prometteva un custode che non esisteva**: «il gate
   `check-oauth-ambiti` verifica che resti vero», scritto accanto a un
   `as unknown as`. Il gate non c'era. Adesso il custode e'
   `tests/oauth-ambiti.test.ts`, che importa i due elenchi VERI — vista
   diventare rossa aggiungendo un ambito finto.
2. **Un gestore `OPTIONS` che era codice morto**: `route.ts` non esporta
   `OPTIONS`, quindi a Hono non arriva mai. Sembrava una garanzia. Tolto, con
   la conseguenza scritta: il preflight del browser non e' servito.

### Le prove: 79 nuove, e quello che NON coprono

Tre delle nove categorie chieste non si eseguono senza database (registrazione
riuscita, emissione, revoca). Per non fingere copertura, le **regole** stanno
in funzioni pure (`src/lib/oauth/decisioni.ts`) e si eseguono tutte: codice
riusato, scaduto al millisecondo esatto, di un altro client, redirect diversa
di una sola barra, PKCE `plain` che combacerebbe, refresh gia' ruotato, un
refresh speso come access token. E si asserisce il **motivo**, non solo il
rifiuto — un test che pretende «rifiutato» passa anche quando la funzione
rifiuta per la ragione sbagliata.

### ⚠️ Cosa resta, e potrebbe bastare a far fallire tutto

La UI di collegamento di ChatGPT vuole **due meta'**: i metadati (fatti) e
errori dei tool che portino `_meta["mcp/www_authenticate"]`, con i tool che
dichiarano `securitySchemes`. La seconda riguarda il bridge, non il server di
autorizzazione. Senza, non fallisce niente: semplicemente il pulsante non
compare.

### Nota di cantiere

Codice e documenti sono in **due commit** (`6839a1b` e questo): mentre
lavoravo, un'altra sessione teneva aperti tutti e sette i file del rituale di
release per la 96. Marco: «committa il codice adesso, la voce datata dopo».

## 2 agosto 2026 — RELEASE 2026.08.02-96: il pannello diventa un indice

Marco: «la pagina admin e' troppo disordinata, collaps le voci gestione
template e attivita' recenti, poi se riesci anche le altre. Fai in modo che a
livello mobile l'esperienza sia piacevole e non adattata. ci sono orrori di
visualizzazione».

### Gli orrori sono stati MISURATI

Aperto `/admin` in un browser vero a 375×812 con le API finte, PRIMA di toccare
una riga. Documento largo **406px su 375** — cioe' la pagina scorreva di lato —
altezza **5.440px** (6,7 schermate), **undici** pulsanti sotto i 44px, la barra
delle aree su **tre righe**.

Dopo: 375px netti, **2.604px** (3,2 schermate), un solo tocco piccolo (una
casella di spunta dentro un'etichetta larga), barra su una riga che scorre nel
suo contenitore.

Lo scorrimento orizzontale non e' estetica: una pagina piu' larga del telefono
si trascina di lato mentre provi a scorrerla in giu'. Il colpevole erano i tre
pulsanti in cima in un `flex` senza `wrap`.

### ⚠️ IL CONFINE — chiudere nasconde il contenuto, mai il numero

Finche' a richiudersi erano migrazione e diagnostica (28/7), dietro il titolo
c'era **uno strumento**: chiuso o aperto non cambiava niente finche' non lo
cercavi. Dietro «Commenti segnalati» c'e' una **coda**, e tre segnalazioni che
aspettano non possono sparire perche' ho deciso io che la sezione e' rara.

Quindi il conteggio sta nel titolo — la parte che si vede sempre — e in ambra
quando quel numero e' gente che aspetta una risposta invece di un archivio. Un
blocco con una coda dentro e nessun conteggio e' un difetto: vorrebbe dire
aprire tredici blocchi per sapere se c'e' del lavoro, cioe' il problema che i
blocchi dovevano risolvere.

Aperto o chiuso si decide sulla **frequenza**, non sulla lunghezza: i cinque
contatori restano fuori dai blocchi perche' si guardano ogni volta.

### Una scelta motivata da un'emergenza va rivista quando finisce

Il recupero immagini era l'unico pannello aperto, e il commento del 28/7 diceva
perche': «e' quello che serve ADESSO — un guasto che ha toccato tredici
progetti». Quel guasto e' chiuso da cinque giorni, e il pannello costava
**1.259px**. Adesso e' chiuso come gli altri e resta il primo titolo della
manutenzione. Se avessi lasciato la scelta com'era non sarebbe stata una
scelta: un residuo.

### Il tetto ha fatto il lavoro per cui esiste

`page.tsx` era a **904 righe su un tetto di 911**: sette libere per otto
sezioni da richiudere, tre righe l'una. Il budget ha bloccato la strada facile
e provocato l'estrazione: e' uscita `admin-templates-section.tsx` — l'unico
pezzo del pannello con stato tutto suo, cinque `useState` che nessun altro
leggeva — piu' nove import morti rimasti dal 30/7. **676 righe, tetto sceso a
676.**

### ⚠️ La prova che sarebbe passata mentendo

`apriBlocco` cercava il blocco con `ancestor::details`. Ma certe sezioni ora
non stanno DENTRO un blocco: **sono** il blocco. Con `ancestor` la ricerca non
trovava niente, la funzione non apriva nulla, e l'attesa passava lo stesso —
perche' un blocco chiuso il titolo lo mostra. Verde, col contenuto invisibile.
E' la stessa famiglia del proxy immagini (27/7): una verifica che passa per il
motivo sbagliato e' peggio di una che manca. Corretto in `ancestor-or-self`;
cinque suite ora premono il titolo come farebbe una persona.

### ⚠️ La revisione avversariale ha trovato sei difetti VERI, e li ho pagati

Dopo il push ho fatto passare il diff sotto quattro lenti indipendenti, con tre
scettici per ogni segnalazione. Dodici sospetti, trentaquattro confutazioni su
trentasei voti. Ma il voto degli scettici non e' la verita': quattro delle sei
cose che ho poi corretto erano state confutate a maggioranza, e le ho tenute
perche' le ho MISURATE io.

1. **I titoli non erano piu' titoli.** Le otto sezioni convertite avevano un
   `<h2>` vero; nel blocco erano diventate `<span>` in grassetto. Grassetto e
   heading si vedono uguali e si ascoltano diversi: avevo tolto otto voci
   dall'elenco dei titoli senza accorgermene. Ora `<summary>` contiene un `<h2>`
   (il suo modello di contenuto lo ammette), con una griglia perche' il
   sottotitolo stia sotto senza incapsulare l'heading in uno `<span>`.
2. **Il pallino ambra dell'antifrode non si sarebbe azzerato MAI.** Contava
   `entries.length`, ma la coda contiene anche i casi gia' decisi — tanto che
   `counts.reviewed` li conta proprio da li' dentro. Un numero che non torna a
   zero smette di essere letto, ed e' peggio di nessun numero.
3. **Zero che non e' una buona notizia.** Se la migrazione `abuse_review` non e'
   passata la coda non esiste, e da fuori «nessuno da guardare» e «non so
   guardare» si leggevano uguali. Adesso il sottotitolo lo dice a blocco chiuso.
4. **Un numero che satura.** `/api/admin/activity` ha `.limit(200)`: il pallino
   si sarebbe fermato a 200 accanto a una card che dice 3.100. Il titolo adesso
   dichiara la finestra, cosi' i due numeri misurano due cose diverse e si
   capisce quale e' quale.
5. **Campi sotto i 16px.** Safari su iPhone INGRANDISCE la pagina appena tocchi
   un campo piu' piccolo, e con la pagina ingrandita torna lo scorrimento
   laterale che questa release aveva appena tolto. Sedici campi portati a 16px.
6. **La voce attiva della barra restava fuori schermo.** Aprire `?area=sistema`
   mostrava le sezioni giuste con la barra ferma all'inizio: il link che doveva
   orientare disorientava.

### ⚠️ Il punto 6 mi e' costato TRE tentativi, e i primi due sembravano giusti

- 1º: `offsetLeft`, che e' relativo all'`offsetParent` — e la barra non e'
  posizionata, quindi erano numeri di un altro contenitore. In browser:
  identico a prima.
- 2º: conti giusti, ma eseguiti UNA VOLTA al montaggio, col carattere di
  ripiego ancora attivo. Le etichette erano piu' strette, «Sistema» risultava a
  291px invece che a 536, e la barra si fermava a 275: un numero calcolato
  benissimo per una pagina che mezzo secondo dopo non esisteva piu'. Un font
  self-hosted arriva SEMPRE dopo il primo disegno — non e' un caso limite, e'
  il caso normale. Ora si riallinea su `document.fonts.ready` e su `resize`.
- 3º: restava un pixel. `snap-mandatory` riagganciava a 284 invece di 295.
  Tolto: era un abbellimento mio e combatteva una garanzia.

### E la prova che mancava: `e2e/smoke-admin-mobile.mjs`

Tre larghezze (320/375/430) × niente scorrimento orizzontale + nessun comando
sotto i 44px + nessun campo sotto i 16px + le cinque aree raggiunte per link.
**Appena scritta ha trovato altri due difetti che la mia misura a mano non
vedeva**: i campi dell'editor pagine a 14,5px e «Articolo nuovo» a 40px. E'
esattamente il motivo per cui una misura fatta a mano una volta non e' una
prova. 27/27 dopo le correzioni.

### Cosa e' stato toccato

`admin-blocco.tsx` (conteggio, tono, `testId`, tocco da 56px) ·
`admin-templates-section.tsx` (nuovo) · `admin-lists.tsx` (le tre sezioni-elenco
diventano blocchi) · `admin-sidebar.tsx` (barra che scorre, tocchi da 44) ·
`admin-abuse-console.tsx`, `admin-blog-editor.tsx`, `admin-recovery-panel.tsx`
(diventano blocchi) · `page.tsx` (intestazione, crea-utente, −235 righe) ·
`admin-offload-panel.tsx`, `admin-proposte.tsx`, `admin-sections.tsx` (tocchi) ·
`e2e/admin-blocchi.mjs` + quattro suite · budget.

---

## 2 agosto 2026 — RELEASE 2026.08.02-95: il voto sulla roadmap

**Voce 8 chiusa.** Il confine: «regole di voto/moderazione: da definire —
**definirle e' il lavoro**». Il pulsante e' mezz'ora; le regole stanno in
`lib/roadmap-voti.ts`, che e' il posto dove si va a leggerle.

### ⚠️ Il voto ORDINA, non promuove

Nessuna soglia sposta una richiesta da «proposto» a «in arrivo». Una soglia
automatica e' **una promessa presa da un contatore**: cento persone votano e
all'improvviso c'e' un impegno che nessuno ha deciso di prendere, su una cosa
che magari costa tre mesi o dipende da un fornitore. Il voto dice *cosa
interessa* e in che ordine. Una prova cerca la parola «soglia» nei tre file.

### ⚠️ Il titolo pubblico non era il titolo pubblico

Buco aperto fino a oggi: la roadmap mostrava il `subject` **cosi' com'e' scritto
dall'utente**. Bastava promuovere un ticket con un insulto, un nome proprio o un
indirizzo email nell'oggetto per pubblicarlo sul sito. Adesso c'e'
`roadmapTitolo`, che l'admin riscrive: senza, il pulsante «Pubblica» resta
spento. E' la moderazione vera di questa voce.

### Le altre regole

- **Un account, un voto**, revocabile, garantito da `UNIQUE(ticketId, userId)`.
  Un `if` si supera correndo, un indice no. Il tetto orario per persona e' una
  difesa **diversa**: l'indice non impedisce a uno script di votarne trecento.
- **Non si vota cio' che e' fatto**: il voto decide la coda. Resta visibile,
  perche' sparire toglierebbe la prova che il ciclo funziona.
- **Esce il titolo, lo stato e un numero.** Mai l'autore, mai i votanti: un
  elenco di chi ha votato cosa e' un profilo di opinioni.
- **Il ciclo si chiude**: chi ha votato viene avvisato quando arriva, una volta
  sola (stesso lucchetto delle notifiche dei traguardi).

### La pagina e' in cache, il voto no

Servire «l'ho votata io» da una pagina in cache vorrebbe dire mostrare a una
persona il voto di un'altra. L'elenco arriva dal client e la vecchia query lato
server e' stata **tolta**: due sorgenti per la stessa lista divergono. La
lettura resta pubblica (`getAuthUser`, non `verifyAuth()`).

### Un difetto trovato dalla prova — nella prova

Il pulsante e' ottimistico; la parte delicata e' il ritorno indietro quando il
server rifiuta. La prova e' andata rossa proprio li', **ma il difetto era suo**:
il finto server rispondeva sempre ripartendo dal numero iniziale. Corretto il
mock, non il componente — un mock che mente fa cercare il difetto nel posto
sbagliato.

### Settima estrazione

`admin.ts` a 1.157/1.146 → i conteggi in cima al pannello sono usciti in
`lib/server/admin-conteggi.ts`, tetto a **1.126**. Nel farlo e' rimasto scritto
che quei conteggi possono valere `null`, e `null` **non e' zero**.

### Prove

25 unitarie nuove, prova in browser 13/13.

---

## 2 agosto 2026 — RELEASE 2026.08.02-94: i warning del build sono dichiarati

**Punto 7 dell'audit.** Prima cosa: il warning **non è nostro**. Sta in
`@huggingface/transformers`, arriva da `speech-engine.ts`, e da questa parte non
c'è niente da correggere. «Trasformarlo in un controllo bloccante» preso alla
lettera vorrebbe dire far fallire il build per una riga che non dipende da noi.

**Il rischio vero è quello che l'audit scrive nella colonna accanto**: una
rottura dopo un aggiornamento di Next o webpack. Cioè che il prossimo
aggiornamento ne aggiunga uno **nuovo** e nessuno se ne accorga, perché
«Compiled with warnings» era già lì ed era diventato paesaggio.

Adesso l'insieme è **dichiarato**, con il motivo di ognuno, e
`scripts/check-build-warnings.mjs` gira dentro `npm run check`.

**⚠️ Due direzioni, come la coda.** Un warning nuovo è rosso; un warning
dichiarato che *sparisce* è rosso anche lui, perché quella riga è diventata una
bugia. Stessa regola della rel. 73.

**Non tocca `npm run build`**: il gate lancia il build lui e cattura l'uscita.
`build` è il comando che esegue Vercel, e mettere uno script mio fra il deploy e
la produzione non vale un file di log. Dentro `check` il gate **sostituisce** il
passo `build`, quindi la corsa non ne fa uno in più.

**Prove**: `test:warnings` 2/2. Controprove viste diventare rosse: togliendo
l'impronta dichiarata → **0/2** (cadono tutti e due i controlli); facendo
contare come warning una riga prima scartata → **1/2**, col messaggio che
**nomina** la riga nuova.

---

## 2 agosto 2026 — RELEASE 2026.08.02-93: la pagina dei traguardi

**Voce 3 chiusa.** Ricopiare il pannello Quest in una pagina non sarebbe stato
«raccogliere»: sarebbe stata la stessa cosa due volte. Quello che nessuna
superficie mostrava e' **quando** le cose sono successe — e il dato c'era gia',
in `quest_notice`: una tabella nata il 30/7 per non ripetere una notifica, con
una riga per traguardo e la sua data. **Un registro tenuto e mai aperto.**

### ⚠️ La parola «registrato», che e' tutta la voce

La riga si scrive la **prima volta che il sistema vede** il traguardo, non
quando e' stato raggiunto: chi aveva il livello Artigiano il 25/7 ha una riga
datata 30/7. «Raggiunto il 30 luglio» sarebbe falso in un modo che nessuno
potrebbe correggere — **la data vera non ce l'ha nessuno**. Quindi la pagina
dice «registrato», spiega da quando, e chi non ha data se la vede scritta
(«data non registrata») invece di riceverne una inventata.

### Il modulo puro non traduce

Le sfide portano la **chiave i18n**, e a tradurla e' il componente che ha `t`:
una stringa tradotta cotta in un modulo puro torna in italiano a chi usa
l'inglese. Livelli e percorsi invece **non si traducono** (scelta del 30/7: un
attestato e' un documento). Una chiave non riconosciuta non sparisce.

### Non e' pubblica, e ha una porta

`noindex` in pagina **e** in `robots.txt`: qui ci sono le sfide settimanali e i
percorsi a meta' di una persona. Si arriva dal pannello Quest — senza
collegamento sarebbe la «funzione senza porta», gia' costata tre volte.

### ⚠️ La prima prova in browser era verde senza aver guardato niente

Puntava a `/traguardi`, dietro `protectServer()`. Senza sessione la pagina
rimandava a `/sign-in`, il ramo del contenuto non girava **mai**, e stampava
«tutte le verifiche superate» avendo verificato solo il redirect. E' la trappola
scritta in CLAUDE.md, e stavo per consegnarla. Adesso: protezione sulla rotta
vera, contenuto su `/dev/traguardi-preview`.

E anche il secondo giro era rosso: **`NEXT_PUBLIC_E2E` si inlinea alla BUILD**,
non all'avvio. Costruito senza e avviato con: la rotta `/dev/*` rispondeva 404
mentre `curl` trovava lo stesso il selettore nel payload RSC.

### Prove

17 unitarie nuove, prova in browser 15/15.

---

## 1 agosto 2026 — RELEASE 2026.08.01-92: le briciole di pane su tutte le pagine

**Voce 17 chiusa.** Search Console contava **3-4 elementi validi**, e non era un
difetto: `BreadcrumbList` esisteva solo su `/modelli/[slug]` e
`/modelli/[slug]/[template]` — **2 URL su 37**. Sulle altre non era mai stata
scritta.

### La parte difficile era il confine

«La scala deve rispecchiare la NAVIGAZIONE VERA, non inventare livelli che nel
sito non esistono.» La tentazione ovvia era `Home > Strumenti > Collage`:
**`/strumenti` non esiste**, quindi quell'anello punterebbe a un 404 e Google
marcherebbe la struttura non valida. Una briciola che promette una pagina
inesistente e' **peggio** di nessuna briciola. Le cinque pagine-strumento stanno
a un livello solo; `/modelli` e `/blog`, che una gerarchia ce l'hanno davvero,
la tengono per intero (categoria compresa).

### Un componente solo per la nav e per la struttura

`<Briciole>` disegna la `<nav>` visibile e il `BreadcrumbList` **dalla stessa
variabile**: due sorgenti divergono col tempo, e una struttura che non
corrisponde alla pagina e' proprio cio' che Google boccia. Una prova pretende
che `briciolePer` sia chiamata **una volta sola** nel componente.

I nomi sono scritti per una persona (`/immaginia-vs-canva` → «Immaginia o
Canva?»): ricavarli dall'URL sarebbe automatico e sbagliato. Una pagina che
l'elenco non copre **non prende un nome inventato** — non prende briciole, e il
controllo automatico e' gia' rosso.

### Due pagine non ne hanno, col motivo scritto

`/demo` e' l'editor a schermo intero (nessuna intestazione visibile per scelta
dal 25/7) e `/sign-up` e' un modulo da compilare. L'elenco e' corto e va difeso.

### Il controllo nuovo ha bocciato quattro pagine mie

L'audit SEO pretende su **ogni URL della sitemap** sia il `BreadcrumbList` sia
la briciola **visibile**. Al primo giro:

- `/pt_pt` e `/ru_ru` — avevo scritto **a mano** l'elenco delle home localizzate
  e ne avevo messe due su quattro. Adesso si deriva da `LANDING_LOCALE_CODES`.
- `/rimuovi-sfondo` e `/genera-immagini` — credevo che tutte e cinque le
  pagine-strumento passassero da `ToolLanding`. Due no.

Da **2 URL su 37** a **35 su 37**, con le due mancanti nominate e motivate.

### E un rosso trovato per strada, che non era mio

Staging rosso su `test:e2e:ai-engine`: «config.json non valido: 81 byte, attesi
82». Ho misurato **tutte e dieci** le righe di `verified-models.ts` contro la
revisione pinnata: **sette sbagliate**, byte e sha256, e non corrispondevano ne'
alla revisione pinnata ne' a `main` — numeri **mai presi**. Le tre giuste erano
i tre `.onnx`, gli unici file che qualcuno aveva davvero scaricato.

«Rimuovi lo sfondo» e i sottotitoli **rifiutavano i propri modelli**: si
rompevano per colpa del controllo che doveva proteggerli. Corrette con le misure
vere; `npm run modelli:verifica` le riprende invece di ricopiarle (fuori da
`npm run check`: vuole la rete e scarica 140 MB).

### Prove

20 unitarie nuove, audit SEO 37/37 verde, manifesto modelli 10/10.

---

## 1 agosto 2026 — RELEASE 2026.08.01-91: il caricamento passa alla versione nuova

**La causa trovata dalla 90**: *«Unsupported operation»* perché l'SDK v6 chiamava
`/api/uploadFiles`, endpoint **ritirato**. Non la chiave, non il file: la strada.

**Prima la notizia buona:** i due percorsi usano endpoint diversi — il browser
passa da `/api/prepareUpload`, e i caricamenti dal sito **non sono mai stati
rotti**. Era chiusa solo la strada lato server, quella dell'assistente.

`uploadthing` **6.12.0 → 7.7.4** · `@uploadthing/react` **6.6.0 → 7.3.3**.

### ⚠️ Variabile nuova, e senza non parte niente

La v7 legge **solo `UPLOADTHING_TOKEN`** (otto occorrenze nel pacchetto contro
zero di `UPLOADTHING_SECRET`). È la stessa variabile che il controllo rotto della
89 accettava per sbaglio quando non valeva.

**Rischio misurato, non stimato**: senza il token il sito regge (home, galleria,
prezzi, demo tutte 200, log pulito) e si fermano solo i caricamenti. Ma il
percorso del browser oggi funziona: questa release **non si spinge prima** che la
variabile sia su Vercel.

### Trappola disinnescata

La v7 tira dentro `effect < 3.20.0` — vulnerabilità **high**
(GHSA-38f7-945m-qr2g), quattro in dipendenze di produzione, cioè CI rossa.
`override` a `effect@^3.20.0`: ora **3.22.1**, audit **zero**.

### Due cose che sarebbero state difetti silenziosi

- **Il dominio cambia**: v7 serve da `<app>.ufs.sh`. `next.config.mjs`
  autorizzava solo `utfs.io` → ogni immagine nuova rifiutata da `next/image`, e
  te ne accorgi aprendo una scheda. Aggiunto. (`fit-box` lo accettava già.)
- **Il campo cambia**: `ufsUrl` invece di `url`, deprecato. `indirizzoDelFile()`
  in un posto solo, col ripiego su `url` per i file **già caricati** — un logo
  che sparisce da un Brand Kit sarebbe un danno fatto a mano.

E corretta la classificazione: *«Unsupported operation»* ≠ *«unsupported file
type»*, il caso specifico ora viene prima di quello generico.

### Prove

`npm run check` exit 0 · gate **420/420** · unitarie **1529/1529** · audit
produzione **0** · budget rispettato (+140 byte sull'editor) · **staging 13/13**.

### ✅ Chiusa: provata in produzione

`UPLOADTHING_TOKEN` era già su Vercel. Deploy `success`, e la prova rifatta
**attraverso il tool MCP**: progetto `a61960b4-bc3d-4cd3-aaef-e8cda5946203`,
2 oggetti, 1 asset, **`saltati: []`**. Prima: `400 Unsupported operation`.
Nei tre tentativi falliti non è rimasto nessun progetto parziale — l'atomicità
della release 89 ha retto sul caso vero.

---

## 1 agosto 2026 — RELEASE 2026.08.01-90: una correzione che non correggeva

**La 89 è andata in produzione e ha continuato a dire la stessa cosa.** `causa`
era nuova, il `dettaglio` no: ancora «failed with status 400». Avevo consegnato
la struttura e non l'informazione.

### Perché non mordeva

Cercavo il corpo della risposta seguendo `cause` **per nome**. L'SDK gira dentro
Effect e l'errore è un `FiberFailureImpl`: il corpo sta in
`e[Symbol.for("effect/Runtime/FiberFailure/Cause")].error.json`, cioè dietro una
chiave **Symbol**. `Object.keys` non le vede. La ricerca tornava `undefined` in
silenzio e il dettaglio ripiegava sul messaggio di prima.

### Come l'ho scoperto

Non rileggendo il codice: **riproducendo l'errore vero** con una chiave finta
mia, e camminando sull'oggetto lanciato per stampare dove stesse `json`.

⚠️ **La lezione ha già un nome qui**: *una funzione senza prova in browser non è
consegnata* (27/7). Stessa cosa in un'altra stanza — **una diagnosi provata solo
su un errore inventato da me non è una diagnosi.** Le prove sintetiche erano
18/18 verdi e descrivevano un oggetto che non esiste.

### Adesso

Ricerca in ampiezza su nomi **e** Symbol, con protezione da cicli e da getter
che esplodono. Verificata contro l'errore vero dell'SDK: torna
`causa: "credenziale"` e `«il servizio risponde: Invalid API key»`. Fra le prove
c'è la forma **misurata** (Symbol compreso) e un oggetto circolare.

---

## 1 agosto 2026 — RELEASE 2026.08.01-89: un caricamento che falliva senza spiegare

**Trovato da Marco usando davvero l'MCP da Codex**, ed è la parte che conta: la
funzione era stata provata e dichiarata verde, ma nessuno l'aveva mai vista
fallire **da fuori**. `immaginia_create_complete_project` con un PNG in base64
rispondeva `Immaginia API error: upload-fallito`. Punto.

### Due strati che perdevano l'informazione, uno sopra l'altro

1. **Il bridge scartava metà della frase.** La rotta rispondeva già
   `{error, dettaglio}`; il bridge leggeva **solo `error`**. Non era il server a
   tacere: era il traduttore a buttare via la parte utile.
2. **E il `dettaglio` non spiegava niente**: *«Request to …/uploadFiles failed
   with status 400»* nomina l'URL e il numero. Il motivo sta nel **corpo** della
   risposta, che l'SDK conserva in `json` e che non guardavamo. Ora lo leggiamo,
   anche annidato sotto `cause`, e lo classifichiamo in sei famiglie:
   `configurazione`, `credenziale`, `tipo`, `limite`, `provider`, `rete`.

### ⚠️ Un controllo verde per il motivo sbagliato

Accettava `UPLOADTHING_SECRET` **oppure** `UPLOADTHING_TOKEN`. L'SDK installato
è la **v6.12.0** e `UPLOADTHING_TOKEN` non compare **nemmeno una volta** in quel
pacchetto: è il nome della v7. Un ambiente configurato alla maniera nuova
passava il controllo e falliva dopo, mandando le indagini su UploadThing invece
che sull'ambiente. Stessa famiglia del test del proxy immagini (27/7).

### Nessun segreto nel testo, e la colpa che non si sposta

Il dettaglio arriva all'assistente e finisce nei suoi log: passa da
`senzaSegreti` (cancella `sk_…` e i token lunghi, taglia a 300 caratteri).
E `configurazione`/`credenziale` rispondono **500**, non 502 — un 502 per una
nostra chiave sbagliata manda a incolpare UploadThing.

### Atomicità: era vera, non era verificata

Il caricamento sta prima della `INSERT`. Ora una prova guarda l'**ordine** nel
sorgente e una seconda pretende che il `catch` **risponda** invece di ingoiare:
un catch che tornasse una lista vuota creerebbe il progetto lo stesso, senza
immagini e senza dirlo. Controprova: mutando il `catch`, **2 rossi su 18**.

### Quello che NON risolve, detto chiaro

Il 400 di UploadThing **resta**. La chiave in produzione c'è ed è nel formato
giusto — se non lo fosse `new UTApi()` fallirebbe prima, con un altro messaggio
— quindi è il servizio a rifiutare. Questa release non ripara la causa: la
rende **leggibile**. Il prossimo tentativo dirà il perché invece del numero.

### Prove

Unitarie **18 nuove** (`tests/carica-asset.test.ts`), typecheck e lint puliti.
Trovata per strada e corretta: `docs/immaginia-roadmap.html` portava la versione
88 con **il titolo della 86** — un'altra etichetta che nessuno derivava.

---

## 1 agosto 2026 — RELEASE 2026.08.01-88: MUSA V2 calibrata

**Voce 1 chiusa.** Il risultato non e' un numero nuovo: e' sapere **da cosa
dipende** il numero, e cosa misurare per deciderlo. La conclusione della
calibrazione e' **non toccare la costante di produzione**.

### Perche' una simulazione e non i dati veri

Sui dati veri manca la cosa che serve: il **valore reale** di un progetto. Si
osservano i like, non se il progetto meritava quei like. Qui il valore vero lo
decidiamo noi, e i segnali si derivano da quello con rumore e con un
**confondente**: le impression seguono la popolarita' dell'autore, non il
valore. Senza confondente ogni braccio sembrerebbe bravo.

Si lancia con `npm run musa:calibra`. Deterministico: niente `Math.random`,
niente orologio, mulberry32 col seme passato.

### Quattro errori miei, trovati misurando

1. **La prima simulazione non distingueva niente**: segnali quasi puliti, tutti
   e tre i bracci a NDCG 0,94. Una simulazione che da' lo stesso numero a un
   braccio buono e a uno cattivo e' una decorazione.
2. **Due metriche sature**: «varieta'» contava i formati distinti (1,000
   sempre, per tutti) ed «esordienti» usava una soglia fissa che non prendeva
   mai nessuno.
3. **⚠️ Con un seme solo il verdetto si ribalta**: su 2 semi su 5 il controllo
   batte MUSA V2, su 3 perde. Chi avesse guardato una corsa sola avrebbe
   scritto una conclusione con la faccia di un dato.
4. **Il criterio del verdetto era troppo severo**: pretendevo che il guadagno
   superasse la dispersione fra i semi, e con quella regola una configurazione
   che vince su TUTTI e cinque veniva dichiarata rumore — uno strumento
   incapace di raccomandare qualunque cosa. Il confronto e' appaiato: conta il
   segno seme per seme (5 su 5 per caso = 1 su 32).

### Cosa dice, e perche' si ferma

Media su 5 semi: control 0,858 · musa 0,872 · musa2 **0,878** — ma distano meno
della loro dispersione (0,042-0,081): **a questo campione non si distinguono**.

La spazzolata direbbe di alzare `maxCraftContribution` da 1,1 a 8 (+0,040 su
tutti i semi). Ma quel numero dipende quasi tutto da un'assunzione mia — quanto
la cura del canvas dice del valore:

| correlazione | tetto consigliato |
|---|---|
| 0,10 | **1,1** (quello di oggi) |
| 0,25 | 2,2 |
| 0,55 | 8 |
| 0,80 | 8 |

**Il prossimo passo e' una misura, non una modifica**: correlazione fra
`canvasCraftScore` e le aperture *a parita' di impression*, sui dati veri.

### Il pannello storico

Il funnel per versione e' un totale su 30 giorni: dice CHI ha vinto, non QUANDO.
Adesso c'e' il tasso di apertura settimana per settimana per braccio — il tasso
e non le impression, perche' i tre bracci non ricevono lo stesso traffico. Le
settimane sotto le 50 impression sono in grigio con «pochi dati».

### Prove

Unitarie **1509** (23 nuove), gate **403**.

---

## 1 agosto 2026 — RELEASE 2026.08.01-87: l'assistente propone, Marco conferma

**Voci 20 e 21 chiuse.** Con loro finiscono le **cinque richieste MCP** scritte
da Marco il 31/7.

### Un meccanismo solo per tre cose

Moderare un account, cambiargli il ruolo, mandargli un avviso: la parte che
conta e' identica — **una riga che non ha ancora fatto niente**. Tre tabelle
sarebbero tre posti dove dimenticarsi di controllare lo stato, e basta
dimenticarlo una volta perche' un'automazione agisca da sola.

### ⚠️ Il lucchetto: un avviso parte una volta sola

Due clic ravvicinati, due schede aperte, un ritentativo della rete: sono modi
**normali** di mandare la stessa mail due volte, e nessuno produce un errore.
L'approvazione passa dallo stato — `UPDATE ... WHERE "stato" = 'in_attesa'
RETURNING "id"` — e l'azione parte **solo se quella UPDATE ha morso**. Chi
arriva secondo si sente dire «qualcun altro l'ha gia' decisa: niente e' stato
rifatto», con parole sue: raccontarlo come un guasto farebbe **riprovare**, cioe'
esattamente quello che il lucchetto esiste per impedire.

Nella mail: la notifica nell'app si scrive **prima** dell'invio e il risultato
dipende solo dalla mail. Se la notifica fallisse dopo un invio riuscito, tornare
`false` rimetterebbe la proposta in coda — cioe' una **seconda mail** alla stessa
persona. Fra una notifica mancante e una mail doppia non c'e' partita.

### Cosa non si puo' proporre

- **`superuser`**: si assegna solo dalla migrazione, e resta intoccabile anche
  in applicazione — il controllo sta nella `WHERE` della UPDATE, non in un `if`.
- **Piano e quota**: si *derivano* dall'abbonamento. Un secondo posto dove
  scriverli sarebbe un secondo posto dove sbagliarsi su chi ha pagato.
- **Cancellare un account**: non e' reversibile, quindi non esiste.

### Gli indirizzi non escono, e gli ambiti dicono `propose`

`immaginia_list_users` da' id, nome, handle, ruolo, date e numero di progetti:
niente email, telefono o data di nascita. E gli ambiti si chiamano `users:read`,
`users:propose`, `moderation:propose` — un `users:write` avrebbe fatto credere
il contrario a chi lo legge fra sei mesi, ed e' su quella lettura che si fanno i
danni.

### Due difetti trovati, non ragionati

1. **La prova in browser**: decidendo l'ULTIMA proposta la scheda spariva, e con
   lei l'unica frase che diceva se l'azione era partita. Adesso resta finche'
   c'e' un esito da raccontare.
2. **Lo strumento MCP**: `immaginia_propose_user_change` era una `z.union`, che
   produce `anyOf` e **non** porta `additionalProperties: false` in cima — e una
   prova pretende quella riga su ogni strumento. Diventato un oggetto solo con
   `tipo`; la coppia giusta di campi la controlla il server dicendo quale manca.

### Quinta e sesta estrazione

`admin.ts` a 1.177/1.146 e il pannello a 918/911 → `lib/server/admin-segnalazioni.ts`
e `admin/use-report-actions.ts`.

### Prove

Unitarie **1486** (24 nuove), gate **396**, prova in browser delle proposte
**14/14**, MCP **33/33**, staging verde.

---

## 1 agosto 2026 — RELEASE 2026.08.01-86: un account limitato sa di esserlo

**Nessuna voce della coda si chiude qui.** Questa consegna nasce da una verifica
della release 85 rifatta da capo, e porta un difetto vero più tre numeri
dichiarati che non erano quelli veri.

### Il blocco c'era, il messaggio no

La rel. 85 ha fatto la parte difficile: **403 `account-limitato`** su `publish` e
su `comments`, prima della scrittura, valido anche per chi apre le API a mano. Ho
seguito quel 403 fino allo schermo e non ci arrivava.

`use-publish-design.ts` aveva un ramo per `no-handle` e tutto il resto in un
`else` → *«Pubblicazione non riuscita.»* · `comments.ts` faceva
`throw new Error("failed")` per qualunque risposta non ok → *«Non è stato
possibile pubblicare il commento»*.

Sono i messaggi di un **guasto**: chi li legge conclude che il sito è rotto e
**riprova**, invece di scrivere a Supporto. Una moderazione che non si spiega è
un difetto travestito. Adesso tutte e due dicono la stessa frase, in 32 lingue.

### ⚠️ Il `motivo` non arriva a chi è stato limitato

L'API lo restituisce; non si mostra. È la nota interna del moderatore, scritta
per lo storico: «like comprati» detto in faccia è un'accusa. Una riga della prova
verifica che quella stringa **non compaia** sullo schermo.

### La controprova, sullo stesso gesto

Verificare solo «compare il messaggio giusto» sarebbe verde anche se comparisse
**sempre** — cioè accusando di essere limitato chi non lo è, a server caduto.
Stessa pagina, stesso clic, risposta **500**: si pretende il messaggio generico.
E la prova apre **due** superfici, perché le rotte bloccate sono due.

### I tre numeri rimisurati

gate `378` → **379** · staging `12/12` → **13/13** · unitari `1296/1296` su 223
suite → **1462/1462** su 260. Più `resilienza 41/41` → **48** e il peso
dell'editor, fermi a una misura vecchia in `docs/STATO.html`. Il 12/12 spiega
gli altri: le suite erano dodici finché `test:mcp-grafici` non è entrata nel
gruppo `editor`, nella rel. 85 stessa.

### E due cose viste per strada

- La coda di `docs/STATO.html` prometteva ancora che l'MCP di moderazione
  aspettasse «le azioni vere», consegnate tre ore prima. Il gate non se n'era
  accorto perché guarda la **frase canonica** della voce; la motivazione accanto
  è testo libero, e il testo libero invecchia da solo.
- `main` era **rossa** dalla release 84: `test:mcp-grafici` stava in
  `npm run check`, cioè nel job che non installa i browser
  (`browserType.launch: Executable doesn't exist`). La rel. 85 l'ha spostata nel
  gruppo `editor` e il ramo è tornato verde.

### Prove

Unitarie **1462/1462** su 260 suite, gate di coerenza **390/390**, resilienza
**48/48**, budget EXIT=0, `smoke-account-limitato` in browser **9/9** (nuova),
staging **13/13** — tutte e tredici, contate.

**Controprova fatta, e vista diventare rossa.** Tolta la correzione dai due
file, ricostruito e rilanciata la prova: **4 rossi su 9**, due per superficie —
e i due controlli del caso 500 **restano verdi**. È la prova che i due casi si
distinguono davvero e che non sto guardando un verde che vale sempre. Poi
ripristinata, ricostruita, riverificata.

*(E anche qui il fine riga ha morso: lo script che toglieva la correzione non
trovava niente, perché `comments.ts` sta su disco con CRLF. Stavolta non ha
stampato «ok»: si è fermato con un errore, perché l'avevo scritto con
`assert`. È lo stesso inciampo delle release 81 e 85 — la differenza è solo se
lo strumento fallisce a voce alta.)*

---

## 31 luglio 2026 — RELEASE 2026.07.31-85: le azioni di moderazione vere

**Voce 2 chiusa**, e con lei si **sblocca la voce 20** — che aspettava proprio
questa: non si puo' *proporre* un'azione che non esiste.

### Il difetto era scritto in chiaro nel codice

`admin-abuse-console.tsx` dichiarava, nel suo stesso commento: «nessun account
viene bloccato da qui — la console fa vedere e imparare, non punisce». Era
onesto ed era il difetto: **una coda che segnala e non permette di fare niente
e' una lista che si guarda**. Un controllo nuovo verifica che quella frase non
torni: una promessa rimasta indietro e' una bugia scritta in pagina.

### Le due regole di Marco sono la stessa scelta

«Reversibile» e «resta scritto chi l'ha presa» sono due cose sole se **non
esiste uno stato da aggiornare**: c'e' un registro che si aggiunge e non si
tocca, e lo stato corrente e' l'**ultima riga**. Annullare = scrivere
`riabilita`, cioe' una riga in piu' e non una in meno. Una `UPDATE` messa li'
un giorno per «semplificare» perderebbe tutte e due insieme, in silenzio: il
gate la vieta.

Tre azioni e nessuna quarta: `limita`, `sospendi` (a scadenza — **passata la
data torna libero da solo**, altrimenti «sette giorni» diventa «per sempre, se
nessuno se ne ricorda») e `riabilita`. Nessuna cancella un account: una
cancellazione non e' reversibile, quindi non esiste.

### Il blocco sta sulla strada, e PRIMA della scrittura

Dentro `POST /publish/:projectId` e `POST /comments/:designId`. Un blocco che
vale solo per l'interfaccia non e' un blocco; e un controllo messo **dopo** la
`INSERT` non e' un controllo, e' un messaggio di errore su una cosa gia'
successa. Una prova verifica l'**ordine**, non la presenza.

**⚠️ Cede APERTO**: se la query fallisce (tabella non migrata, database
irraggiungibile un istante) cedere chiuso vorrebbe dire **tutti bloccati**, e
prima della migrazione il blocco totale del prodotto.

### Terza e quarta estrazione in un giorno, due tetti scesi

`admin.ts` a 1.226/1.190 e `social.ts` a 1.121/1.105. Si estrae, non si alza:
`lib/server/admin-analytics.ts` (tre sezioni dell'analitica) e
`lib/server/social-notifiche.ts` (tre query della campanella). Tetti a **1.146**
e **1.094**.

### Tre errori miei, e come li ho visti

1. **Un `replace` che non ha morso**: script Python che stampa `ok` senza
   cambiare niente — cercavo CRLF in un file LF. E' **lo stesso errore della
   release 81**, ripetuto da chi l'aveva scritto in roadmap. Rifatto con lo
   strumento che fallisce a voce alta.
2. **Una prova che non trovava il testo**: `social.ts` e' CRLF, la ricerca era
   con `\n`. `indexOf` torna −1, `slice(-1)` non da' errore, e una prova scritta
   con meno attenzione sarebbe diventata **verde confrontando due −1**.
3. **Una controprova che non mordeva**: per due giri ha detto verde anche col
   codice rotto, perche' la mutazione colpiva la rotta sbagliata (`replace` con
   una stringa cambia la **prima** occorrenza, e `crypto.randomUUID()` compare
   prima in `publish`). Corretta: l'asserzione passa da `true` a `false`.

E il quinto caso di un controllo che pesca i propri commenti: il budget che
vieta `= ANY(${array})` bocciava il file che ne spiegava il divieto. Adesso
guarda le righe di codice.

### Prove

Unitarie **1462** (19 nuove), gate ~~378~~ → **379**, console antifrode in
browser **33/33** (10 nuove), staging ~~12/12~~ → **13/13**.

> **Corretto il 1/8 (rel. 86), rimisurando.** I due numeri barrati erano
> sbagliati, e il secondo si spiega da solo: le suite dello staging erano dodici
> **finché `test:mcp-grafici` non è entrata nel gruppo `editor`** — cioè in
> questo stesso commit, poche righe più in là. Il conteggio è l'unico modo che
> ha chi legge per sapere se una corsa ha guardato tutto: «12/12» accanto a
> tredici suite dice che una non è girata.

---

## 31 luglio 2026 — RELEASE 2026.07.31-84: il QR e i grafici a torta e a linea

**Voce 18 chiusa**, e si chiude correggendo prima una cosa che avevo scritto io.

### La ragione che teneva fermo il QR era sbagliata

In coda avevo scritto: «`qr-code-styling` non parte fuori dal browser
(`window is not defined`), quindi il QR vuole o un DOM finto — una dipendenza
pesante per un elemento solo — oppure un codificatore scritto da noi, come fu
per la GIF».

**La misura era esatta, la conclusione no.** Quella libreria *disegna*, e per
disegnare le serve il DOM; ma il pezzo che **calcola** il codice e' un'altra
libreria — `qrcode-generator` — pura, MIT, e **gia' nell'albero delle
dipendenze**: ci arriva proprio da `qr-code-styling`. Verificata lanciandola in
Node: 25×25 moduli, nessun errore. Non serviva scrivere niente di nuovo:
serviva **guardare di cosa era fatta** la libreria che avevo dichiarato
inutilizzabile. E' entrata fra le dipendenze **dirette** — prenderla di rimbalzo
funziona finche' `qr-code-styling` non cambia idea.

### Il QR esce vettoriale, e ha due controlli che potrebbe non avere

Rettangoli veri, non un PNG: si ricolora con un clic e si stampa grande senza
sgranare. *Un QR sgranato non e' brutto: e' un QR che il telefono non legge.* I
moduli scuri si uniscono in orizzontale — su `www.immaginia.com` sono **310
moduli e 166 rettangoli**, stessa grafica con meta' livelli.

I due controlli esistono perche' **il difetto non da' nessun errore**: il
quadrato c'e', sta nel posto giusto, e la fotocamera non lo prende. **Scuro su
chiaro** (gli scanner cercano il contrasto in quel verso) e **contrasto almeno
3:1**. Una coppia che rompe una delle due **non viene disegnata**: il livello e'
saltato e torna il motivo con la misura. Consegnarlo lo stesso sarebbe peggio,
perche' un QR che non funziona nessuno lo riprova. La **zona di silenzio** di 4
moduli sta dentro il lato chiesto: fa parte del codice, non e' un margine.

### Torta e linea: poligoni, e il motivo e' una trappola di Fabric

Un figlio di gruppo va scritto con `left`/`top` **gia' calcolati**, e il riquadro
di un tracciato con arco Fabric lo ricava **dopo** aver convertito l'arco in
curve di Bezier: il mio e il suo non coinciderebbero al pixel — nessun errore,
spicchi spostati di un capello, e ci si accorge dalla stampa. Un poligono ha il
riquadro **esatto** (minimo e massimo dei punti, la stessa cosa che calcola
Fabric); campionando ogni 2° lo scostamento e' **0,026 px** su raggio 170.
Griglia a rettangoli e non `fabric.Line`: e' in CLAUDE.md fra i difetti pagati.

Chi non dice `stile` ha ancora **le barre della rel. 82**: il valore di riposo e'
l'unica cosa che protegge chi non ha cambiato niente.

### La prova che serviva era in browser, e l'ho vista diventare rossa

Le 28 prove pure verificano la geometria che ho calcolato **io**; `left` e `top`
dentro un gruppo li decide **Fabric**. `e2e/smoke-mcp-grafici.ts` da' il JSON del
compilatore vero a un Fabric vero in un browser vero e guarda i **pixel**: torta
— 360 campioni, **zero** pixel di sfondo fra gli spicchi; QR — si legge il centro
di ogni modulo e si **ricostruisce la matrice**, **625 su 625**; linea — la
polilinea resta un tratto (24 pixel su 2301), non la macchia che darebbe un
`fill` pieno. **Controprova**: rompendo l'unione delle corse la prova e' andata a
**149 moduli sbagliati su 625**.

### Trovate strada facendo, e sistemate

- La roadmap **pubblica** prometteva ancora come da fare le risposte ai ticket e
  il codice via pull request: consegnati dalla **rel. 83**, cioe' poche ore
  prima. Tolte.
- `docs/STATO.html` era **ferma alla rel. 77**: sei release senza una riga di
  cronaca, col gate verde perche' guardava la versione in cima e la coda, mai se
  la pagina raccontasse la consegna. Ora c'e' un controllo che pretende che il
  titolo di STATO sia quello della release corrente. Non recupera le sei
  mancanti — **impedisce la settima**, e le sei sono dichiarate nella pagina.

### Prove

Unitarie **1443** (28 nuove), gate **373**, prova in browser dei grafici e del
QR **17/17**, MCP 33/33 + contratto 15/15, staging 12/12.

---

## 31 luglio 2026 — RELEASE 2026.07.31-83: le bozze ai ticket, e il codice via PR

**Voci 19 e 22**, decise da Marco: «prepara, io confermo» per i ticket, «una PR,
tu approvi» per il codice.

### Voce 19 · Non esiste un modo di mandare, ed e' il punto

Due ambiti nuovi (`tickets:read`, `tickets:draft`) e **non ce n'e' un terzo**:
nessuna rotta invia, nessuno strumento invia, nessun permesso invia. **Un
permesso che non c'e' e' l'unico che non si puo' usare per sbaglio**, e un
messaggio partito a nome nostro non si richiama.

### Il confine sta sulla LETTURA

Le bozze si filtrano nella rotta che legge **il cliente**, non fidandosi di chi
scrive: una riga nata per sbaglio con `bozza = false` sarebbe gia' partita. Nel
pannello di chi approva **si vedono** — invisibili anche li' sarebbero risposte
preparate e perse.

### La porta, che rende vera la decisione

Senza, la bozza si scriverebbe e resterebbe li' per sempre: **funzione senza
porta**, gia' pagata tre volte. Nel thread admin e' gialla, tratteggiata, con
«NON inviata» e due pulsanti — e **non somiglia a una risposta di proposito**:
chi scorre di fretta deve capirlo senza leggere.

### Approvare toglie il flag, non copia

Copiandola si perderebbe `bozzaDi`: fra sei mesi non si saprebbe che l'aveva
preparata un'automazione. **La data invece si aggiorna**, o il messaggio
comparirebbe nel thread con la data in cui l'assistente l'aveva scritto —
spuntando in mezzo a una conversazione vecchia.

### Due dettagli che sembrano piccoli

Il default della colonna e' **`false`**: se nascesse `true`, ogni risposta gia'
letta sparirebbe dai thread. E l'elenco dei ticket **non porta fuori le email**:
per preparare una risposta non serve l'indirizzo.

### Voce 22 · Il codice passa da GitHub, non dal nostro token

Il token MCP **non tocca il repository, e non deve**: un permesso che scrive nel
codice, se esce, manda in produzione qualunque cosa — e un token dentro una chat
esce piu' facilmente di uno in un file. Token GitHub ristretto: `Contents` +
`Pull requests`, e **`Workflows: nessuno`** — senza, l'assistente potrebbe
disattivare i controlli che dovrebbero bocciarlo.

**🔑 Resta a Marco**: attivare la protezione di `main`. Finche' non c'e', «su
main non si scrive» e' una convenzione, e le convenzioni si dimenticano.

### Due estrazioni: `admin.ts` era ESATTAMENTE al tetto

1190 su 1190 — qualunque rotta nuova lo sfondava, e infatti l'ha sfondato (1246).
Come alla release 67 non ho alzato il limite: sono usciti
`lib/server/ticket-bozze.ts` (cosa succede a una bozza, `decidiBozza` compreso) e
`lib/server/admin-ticket-letture.ts` (contatore + elenco). Rotta a **1180**.
Il difetto evitato non e' la lunghezza: e' avere **due posti** che decidono di
una bozza, di cui uno aggiornato e uno no — e una prova nuova pretende che in
`admin.ts` non resti nessuna SQL sulle bozze. Le due letture propagano di
proposito (lo dichiara `check-resilience.mjs`), e due controlli nuovi verificano
che la rotta le avvolga davvero: il permesso di propagare non e' gratis.

### Prove

**18 unitarie sul confine**, non sulla funzione. La piu' importante e' al
contrario: **non esiste una rotta che invia** — se qualcuno aggiungesse
`POST /tickets/:id/invia`, diventa rossa. MCP **33/33**, incluso che nessuno
strumento abbia un nome che parli di inviare e che la risposta dica a chiare
lettere che la bozza non e' partita. Gate **362/362**, resilienza **45**.

---

## 31 luglio 2026 — RELEASE 2026.07.31-82: icone, adesivi, cornici e grafici

**Voce 18, il resto.** Piu' una correzione che va detta per prima.

### 🔴 Ho spedito la rel. 81 con lo strumento MCP non aggiornato

La 81 annunciava i caroselli. Lo **strumento** MCP non e' mai stato aggiornato:
una sostituzione automatica e' andata a vuoto e ha stampato «ok» lo stesso — e
io ho letto quell'«ok» e sono andato avanti. Conseguenza: `pagine` non era
dichiarato nello schema `.strict()` dello strumento, quindi **un assistente che
chiedeva un carosello se lo vedeva rifiutare dal suo stesso strumento**, mentre
il server lo accettava. Nessun errore: solo una funzione annunciata e inusabile.

**Terza volta oggi** che una sostituzione cieca produce un no-op silenzioso. Le
prime due le ha prese il gate; questa no, perche' nessun controllo guardava lo
strumento. **Adesso lo guarda**: nove controlli verificano che ogni tipo di
livello sia dichiarato sia nel server sia nello strumento.

### Le icone sono tracciati

Le 48 icone sono componenti React: non esiste un file da leggere. Nel browser
l'editor fa `renderToStaticMarkup(<Icon/>)`; qui si fa **la stessa cosa**, ed e'
per questo che l'icona dell'assistente e' LA STESSA del pannello. Incollarla
come immagine avrebbe dato un'icona morta — non si ricolora, sgrana.

### La scala, il difetto che non si vede

Un tracciato nasce grande quanto il suo `viewBox` (spesso 512): in un riquadro
da 64 esce **otto volte troppo grande**, senza errori. Idem le cornici (native
400).

### Adesivi, cornici, grafici

Adesivi = immagine che punta al file nostro (limite dichiarato: non si
ricolorano). Cornici = tracciato puro da `frame-shapes.ts` + `isFrame`, senza il
quale trascinarci una foto non fa niente. Grafici = **solo barre**, e si dice:
torta e linea vogliono archi e polilinee. Una barra a zero resta visibile due
pixel — invisibile sembrerebbe un dato mancante.

### Il QR resta fuori, con una ragione misurata

`qr-code-styling` non parte fuori dal browser: **«window is not defined»**,
provato. Serve un DOM finto (dipendenza pesante per un elemento solo) o un
codificatore scritto da noi, come fu per la GIF.

### Prove

Da 47 a **56 unitarie**. Il compilatore resta **puro**: la funzione che disegna
le icone e' **iniettata**, cosi' si misura senza React.

---

## 31 luglio 2026 — RELEASE 2026.07.31-81: bottoni veri, tabelle e caroselli

**Voce 18.** La rel. 80 dava testi, sei forme e immagini. Qui arrivano
**bottoni**, **tabelle** e **pagine multiple**.

### I bottoni si scelgono, non si descrivono

`utils/buttons.ts` ha sedici stili disegnati apposta ed e' un modulo **puro**,
zero Fabric: l'assistente indica `stile: "gradient-purple"` e ottiene **il**
pulsante di Immaginia. Lasciarglielo descrivere avrebbe dato pulsanti che
*somigliano* ai nostri — raggio sbagliato di due pixel, ombra assente,
gradiente al contrario: cose che nessun controllo vede.

### La trappola dei gruppi

**Fabric serializza i figli di un gruppo relativi al CENTRO, non all'angolo.**
Con le coordinate assolute il gruppo si apre **scomposto**, e non da' nessun
errore. La traduzione sta in **una funzione sola**, e la prova la misura: il
rettangolo di un pulsante 280×88 deve stare a `-140, -44`.

### Le tabelle rispecchiano l'originale

Stessa altezza di riga, stessa intestazione viola, e soprattutto
**`name: "table"`** — il marchio con cui l'editor la riconosce: senza, il doppio
clic non la separa in celle. *Un elemento che somiglia a quello dell'editor
senza esserlo e' peggio di uno che manca.*

### Le pagine multiple, e il limite che non e' una scelta

Ogni pagina riceve **il suo id** (due uguali si confondono nella striscia). E
**tutte condividono le misure del progetto**, perche' `projects` ha una sola
coppia `width`/`height` — scritto nello schema perche' nessuno ci sbatta contro.
E' la stessa ragione per cui la coppia hero desktop+mobile resta la voce 11.

### Due rifiuti nuovi

**Un progetto vuoto non si crea** — un foglio bianco chiamato «fatto» e' il buco
che questa rotta esiste per chiudere. E **`livelli` e `pagine` insieme** si
rifiutano: un'ambiguita' risolta in silenzio e' una grafica consegnata a meta'.

### Prove

Da 29 a **47 unitarie**, che guardano il documento **riaperto**: figli relativi
al centro, gradiente nella forma che Fabric rilegge (uno scritto male non da'
errore — da' un pulsante nero), `name: "table"`, contenuto nelle celle giuste,
tre pagine con tre id diversi.

---

## 31 luglio 2026 — RELEASE 2026.07.31-80: un post completo in una chiamata sola

**Marco sceglie la strada C ed estende:** «l'agente deve poter creare un post
completo in autonomia in una sola chiamata».

### Il fatto che rende possibile tutto il resto

**Costruire il JSON di Fabric non richiede un canvas: il canvas serve per
disegnarlo.** E' l'intera differenza con la coda dei comandi, che aspettava che
qualcuno aprisse il progetto perche' `executeEditorCommands` pretende un
`fabric.Canvas`. Il documento e' una struttura dati: si compone sul server.

### Perche' una descrizione, non il JSON

Un campo sbagliato in Fabric **non da' nessun errore**: il progetto si salva, si
apre, e il foglio e' storto. Qui l'assistente descrive cosa vuole con parole
verificabili, e cio' che non passa lo schema non arriva al documento.

### Le quattro decisioni

**Asset prima, progetto dopo** — l'ordine inverso lascia in dashboard un
progetto con immagini che non esistono. **Il file non finisce nel documento**:
un `data:` URI viaggia per intero a ogni apertura e a ogni salvataggio (audit
egress del 26/7). **Il foglio `clip` si costruisce esplicitamente**, o
`ensureWorkspace` ne ricrea uno di misura predefinita e il progetto nasce
grande sbagliato. **`styles: {}` su ogni testo**, o Fabric esplode: difetto gia'
pagato una volta, adesso con la sua prova.

### Quello che NON fa, detto

**La miniatura non si genera qui** (disegnare vuole un canvas): la risposta lo
scrive. **I livelli saltati si restituiscono**: un'immagine senza asset non
diventa un rettangolo grigio — un segnaposto silenzioso e' una grafica sbagliata
che sembra giusta.

### Prove

29 unitarie sul compilatore, che guardano il documento **riaperto**. E l'ultima
e' quella che Marco ha chiesto esplicitamente: **un post professionale completo
passa i limiti senza inciampi**. MCP end-to-end **28/28**, con il controllo che
verifica **una sola chiamata** e asset+livelli nella stessa richiesta.

---

## 31 luglio 2026 — RELEASE 2026.07.31-79: l'MCP sa creare

**Marco: «modifica l'MCP in modo che possa creare template, pagine, immagini,
elementi e progetti; scrivere codice; rispondere ai ticket; moderare i
contenuti; aggiornare gli utenti»**, poi precisato: *«l'obiettivo è permettere a
ChatGPT di creare in autonomia dei template e dei progetti»*.

### Non era rimandato: era impossibile

L'MCP sapeva elencare, ispezionare e mettere in coda. In
`api/[[...route]]/mcp.ts` non esisteva **una sola scrittura** sulla tabella
`project`, e `/api/projects` pretende il cookie di sessione.

### Perché non ho riusato `/api/templates/ingest`

Crea progetti e funziona dal 22/7, ma si apre con `ADMIN_SETUP_KEY` — **la
chiave che apre anche le migrazioni**. Un PAT invece si revoca da solo,
appartiene a una persona e porta scritto cosa può fare.

### Tre scelte, e la ragione di ognuna

**L'ambito `projects:write` non raggiunge i token vecchi.** Gli ambiti si
salvano nella riga del token quando nasce; `parseApiTokenScopes` filtra contro
l'elenco corrente. Serve un token nuovo — e va detto nella descrizione dello
strumento, o l'assistente legge un 403 e non capisce.

**Cinquanta creazioni all'ora per token.** Dietro c'è un'AI, cioè qualcosa che
sbaglia **dentro un ciclo**; nessuna quota lo fermerebbe (quella del 31/7 conta
i file, non le righe).

**Il `json` non è un parametro dello strumento.** Un assistente che scrive a
mano il JSON di Fabric produce fogli storti **senza errori**: il foglio nasce
vuoto e si compone coi comandi, validati uno per uno.

### 🔴 Dove l'obiettivo di Marco si ferma, e va detto

**Creare il foglio sì, riempirlo no.** `executeEditorCommands` pretende un
`fabric.Canvas`: i comandi restano in coda finché **Marco apre il progetto nel
browser**. Quindi «ChatGPT crea in autonomia» oggi arriva a metà.

Tre strade, proposte a Marco:
- **A** canvas headless sul server (`node-canvas`): dipendenza binaria da
  compilare in CI;
- **B** una pagina «operaia» che svuota la coda: zero dipendenze, serve una
  scheda aperta;
- **C** *(consigliata)* l'AI manda una **descrizione validata** e il **server la
  compila** in JSON Fabric. Costruire quel JSON **non richiede un canvas** —
  serve solo per disegnarlo — e la strada è già provata: `/api/templates/ingest`
  riceve JSON Fabric da n8n e funziona dal 22/7.

### Le decisioni prese con Marco sulle altre quattro richieste

**Codice → pull request**, fuori dal token Immaginia: un PAT che scrive nel
repository è un PAT che, se esce, manda in produzione qualunque cosa.
**Ticket e moderazione → prepara, conferma lui.** **Utenti**: leggere, ma
modificare dati e mandare avvisi seguono la stessa regola dei ticket — un avviso
è una mail a persone vere e parte una volta sola. Tutte in coda, voci 18-22.

### Prove

7 unitarie sugli ambiti, e quella che conta è al contrario: *un token emesso
prima non guadagna il potere di creare*. MCP end-to-end **23/23**, che guarda il
**corpo che parte** (`POST /projects` con le misure, senza `json`). E il
controllo sul numero di strumenti è diventato un **elenco per nome**: un numero
dice che sono sei, un elenco dice **quali**.

---

## 31 luglio 2026 — RELEASE 2026.07.31-78: la matitina di «Da spuntare»

**Marco, con lo screenshot.** Mancava su **due strati**: il testo era uno
`<span>` non modificabile *e* la rotta accettava solo `{ fatta }`. Costruiti
entrambi.

### I due difetti che ha trovato la prova, non io

1. **Escape salvava ciò che stava annullando.** `setInModifica(null)` è
   **asincrono**, `blur()` è **sincrono**: `onBlur` partiva col testo buttato.
   Serve un `useRef`, che cambia nello stesso istante in cui lo si scrive.
2. **Escape chiudeva tutta la scheda.** Il pannello ha un ascoltatore su
   `window`: annullare una parola faceva sparire descrizione, commenti e tutto.
   `e.stopPropagation()` — in un campo di testo Escape annulla **il campo**.

Nessuno dei due dà errore: si sarebbero scoperti usando la bacheca, cioè tardi.

### Regole

Il **vuoto non si salva** (su tutti e due gli strati): una spunta senza testo
non si sa più cosa fosse. **Uscire cliccando altrove salva.** **Correggere non
spunta**: nel corpo parte `testo` e basta.

### Un difetto di contorno

La matitina era `opacity-0 group-hover`: **da telefono l'hover non esiste**,
quindi invisibile e comunque toccabile. Ora è nascosta **solo dove c'è un
mouse**. Stessa correzione al cestino, che aveva il difetto da prima.

### Prova

Guarda il corpo che parte **e quello che non parte**: testo nuovo sì; Escape
**zero** richieste; riga svuotata **zero** richieste; spunta non toccata.

---

## 31 luglio 2026 — RELEASE 2026.07.31-77: una prova instabile che NON sono riuscito a riprodurre

**Marco ha mandato lo screenshot di una CI rossa.** Questa voce non chiude
niente: dice cosa ho trovato, cosa ho misurato, e cosa **non so ancora**.

**Il rosso non era su `main`.** Le release 73, 74 e 75 sono passate tutte. Era su
**PR #7**, che tocca **un solo markdown** — zero codice. Ed è proprio questo che
lo rende un problema nostro: una prova che fallisce su un ramo che non tocca il
codice è **instabile di suo**, e su `main` era stata solo fortunata.

**L'ipotesi comoda è falsa, e l'ho misurata.** «La lista cresce ancora e il nodo
si stacca»: no — dopo il primo risultato il conteggio resta **16 per due
secondi**. Vero e misurato è invece che il grilletto ha `opacity: 0` senza hover
e `1` con hover.

**🔴 Non l'ho riprodotto.** 12 giri della versione vecchia con CPU rallentata
**8×**, quattro in parallelo: zero fallimenti. Quindi **non ho una cura
dimostrata**.

**Un errore mio nel mezzo.** Il primo confronto diceva «0 fallimenti su 14», ed
era **falso**: gli script giravano da una cartella senza `node_modules`,
morivano su `ERR_MODULE_NOT_FOUND`, e io contavo cercando la stringa `FALLITO` —
che uno script morto non stampa. **Quattordici crash contati come successi.** È
la regola del 27/7 commessa da chi l'aveva scritta. Rifatto sui codici d'uscita.

**Cosa ho cambiato.** Tolto `click({ force: true })` — non come cura, ma perché
`force` salta i controlli di azionabilità e non riprova: toglierlo toglie
l'unica cosa che impediva a Playwright di **accorgersene**. E aggiunta la
**diagnostica al fallimento**: risultati, grilletti, opacità calcolata, popover
nel DOM, e chi c'è davvero sotto al puntatore (`elementFromPoint`) — la domanda
che oggi non ha risposta. Finché non si riproduce, la cosa utile è che il
prossimo rosso arrivi **con i dati addosso**.

Resta **🟡**: 12 giri verdi dimostrano che non ho rotto niente, non che il
difetto sia chiuso.

---

## 31 luglio 2026 — RELEASE 2026.07.31-76: il formato HERO c'è, e la coppia responsive ha un ostacolo con un nome

**Marco: «Tra i formati tra cui scegliere, manca il formato HERO»**, con allegata
una specifica in venticinque sezioni scritta da ChatGPT.

### L'onestà sulla misura, prima di tutto

Quella specifica **non è una release**: è un cantiere di settimane. Questa
consegna porta la cosa chiesta per prima — il formato che mancava — per intero
e verificata. Il resto è in coda, sei voci col confine scritto.

### L'architettura trovata

`components/new-design-dialog.tsx` ha quattro categorie in `CATS`, i formati in
`FORMATS`, e **un solo** aggancio: `onCreate(w, h)`. Le misure dei social
vivono già in un file solo (`lib/social-formats.ts`) dal 29/7. Le tavole sono le
**pagine** (`editor/utils/pages.ts`), e le misure stanno su `projects`.

### L'ostacolo, che ha un nome preciso

**La coppia «Shopify Responsive» oggi non è costruibile.** `PageState` è
`{ id, name, json }` — **nessuna misura per pagina** — e `projects` ha **una
sola** coppia `width`/`height`. Tutte le pagine di un progetto sono grandi
uguali, per costruzione. Farlo vuol dire portare le misure dentro la pagina e
seguirle in tutto ciò che legge `project.width`: editor, miniature, export,
duplicazione, e i progetti **già esistenti**.

Quindi il preset «Responsive» **non c'è**. Metterlo come pulsante che crea due
tavole della stessa misura sarebbe il pulsante finto che la specifica vieta.

### Cosa c'è

Cinque preset (1600×900, 1920×1080, 1200×630, 1600×500, 800×1200) più il
personalizzato, in una categoria che sta **prima** dei social. Le misure in
**un file solo**, importato sia dal dialogo sia dalla ricerca del Cockpit —
prima che nasca il secondo elenco, come successe ai social.

La nota Shopify sta **sopra** i formati e dice **due** cose: che il tema
ritaglia diversamente, **e cosa fare**. Una cautela senza rimedio è un
disclaimer.

La validazione **rifiuta invece di aggiustare**: `"1600px"` non si legge
(`parseInt` indovinerebbe), i decimali non si arrotondano, `NaN` e infinito sono
respinti apposta perché passerebbero un `n > 0`.

### Le prove, e quella che mi ha corretto

23 unitarie con le misure **riscritte a mano** dentro la prova. In browser si
legge il **corpo della POST**: 1600×500, non il testo del bottone.

**Una prova mi ha corretto**: avevo previsto che 1600×901 non avesse etichetta
di rapporto. Sbagliavo — dista lo 0,11% da 16:9, cioè **è** 16:9 per qualunque
occhio, ed è esattamente ciò per cui la tolleranza esiste.

### La richiesta arrivata a metà lavoro

Marco, con lo screenshot: **la matitina per correggere una riga di «Da
spuntare»** nella scheda della bacheca. Verificato prima di rispondere:
**manca su due strati** — il testo è uno `<span>` senza modifica, e la rotta
`PATCH /:id/carte/:carta/voci/:voce` accetta **solo `{ fatta: boolean }`**.
Non è «una funzione senza porta» come il nome della bacheca (rel. 70): manca
davvero anche il server. Voce 17 della coda.

---

## 31 luglio 2026 — RELEASE 2026.07.31-75: il tetto sul peso dell'editor guarda dove il peso cresce

**Marco: «fai anche il tetto sul peso dell'editor».** Era la voce 11, aperta
poche ore prima dalla release 74.

### Prima una correzione: ieri ho scritto una cosa falsa

Avevo scritto che il budget «conta 46 chunk, e 24 non esistono su disco». **Non
è vero.** Quel manifesto alterna **id numerico e percorso**: i ventiquattro
erano id, e il codice li saltava correttamente. Avevo visto dei numeri in un
elenco e concluso troppo in fretta. Corretto nei tre documenti dove era finito.

**Il difetto vero era uno solo, ed era quello grosso**: il chunk col codice
dell'editor non era in elenco.

### Quanto pesa davvero aprire l'editor

| | file | raw | gzip |
|---|---:|---:|---:|
| Rotta, all'apertura *(quello che il tetto vedeva)* | 11 | 433.187 B | 132.519 B |
| **Editor, differito** *(nessun tetto)* | 16 | **1.244.931 B** | **372.298 B** |
| **Totale** | **27** | **1.678.118 B** | **504.817 B** |

Il tetto sorvegliava 416.117 B: **un quarto** del peso vero.

### Il tetto di prima non era sbagliato: era parziale

Distinzione che conta, perché quel numero **va difeso**: misura ciò che arriva
all'apertura, e il 29/7 Fabric (676 kB) è stato spostato apposta nel differito
facendolo scendere da 1.391.328 a 395.300 B. Ma **la metà differita non aveva
nessun tetto**, cioè 1,2 MB liberi di crescere senza un rosso. «Differito» vuol
dire *dopo*, non *gratis*.

### Come è fatto

L'elenco si **deriva** da due manifesti del build (`app-build-manifest.json` per
gli iniziali, `react-loadable-manifest.json` per il differito di `next/dynamic`),
mai scritto a mano: se domani qualcuno sposta altro codice nel differito, il
tetto se ne accorge da solo.

La chiave del manifesto si **cerca** invece di scriverla, perché contiene
separatori di percorso — `\` su Windows, `/` in CI. Un budget che vale solo
sulla macchina di chi l'ha scritto non vale niente.

Tetti a **1.690.000 raw** e **510.000 gzip**: margini stretti per scelta. Quando
servirà spazio si guadagna **spostando**, come il 29/7 con Fabric.

### Quello che non deve poter succedere: morire in silenzio

Tre casi che altrove sarebbero un `continue` qui sono **rossi dichiarati**:
manifesto assente, chiave non trovata, chunk citato e non trovato. L'ultimo
soprattutto — sommare solo i file presenti darebbe un numero più basso del vero,
cioè un tetto che **si allarga da solo**.

### Le quattro volte che l'ho visto fallire

Rotto il manifesto → rosso. Tolta la chiave → rosso. Aggiunto un chunk
inesistente → rosso. Abbassato il tetto → rosso. **Tutte e quattro dicono
perché.** E gira in CI: `npm run check` termina con `build && test:budgets`.

---

## 31 luglio 2026 — RELEASE 2026.07.31-74: la selezione a rettangolo come nei CAD

**Marco: «fai la selezione a rettangolo CAD».** Chiesta la mattina, messa in
coda con la release 73, costruita subito dopo. Sotto c'è la voce di quando era
ancora una richiesta: si conserva perché l'analisi fatta *prima* di scrivere il
codice è quella che ha deciso la forma.

### Il difetto che avrebbe reso la funzione morta

La prima versione dell'aggancio usciva quando `event.target` esisteva. Sembra
ovvio — *«se hai preso un oggetto non stai selezionando»* — ed **era
sbagliato**: `_checkTarget` di Fabric richiede `visible && evented`, **non**
`selectable`. Il **piano di lavoro bianco** sotto al disegno viene restituito
come bersaglio, quindi ogni trascinamento che comincia sul foglio sarebbe
uscito di lì e la convenzione non si sarebbe accesa **mai**. Fabric intanto il
suo rettangolo lo disegnava lo stesso: **nessun errore, nessun sintomo**.

L'ho trovato **leggendo il sorgente di Fabric prima di scrivere la prova**.
Adesso la condizione è copiata da quella che governa `_groupSelector`, e un
controllo automatico impedisce di «semplificarla».

### Le quattro decisioni

- **Il verso si decide una volta sola** — altrimenti chi allarga a destra e poi
  torna indietro vede la selezione ribaltarsi a metà gesto.
- **Soglia di 4 px** — un trascinamento quasi verticale ha un `dx` che oscilla
  di segno; e protegge il **clic**, che con «interamente dentro» acceso su un
  rettangolo di misura zero non selezionerebbe niente.
- **Continuo o tratteggiato** — un comportamento che cambia in silenzio è
  peggio di uno sbagliato ma costante.
- **Col dito resta l'intersezione** — il verso non è un gesto deliberato con la
  mano.

### Le prove

Unitarie **15/15** su `selezione-cad.ts` (puro, zero dipendenze), compresa
quella che conta: *le due regole danno numeri diversi*. In browser
`smoke-selezione-cad.mjs` **conta gli oggetti** invece di leggere la proprietà:
col mouse vero, verso destra **1**, verso sinistra **2**. E verificato che vale
nell'**editor vero** e non solo nella demo — rendono lo stesso componente
`Editor`, controllato, perché qui «funziona nella demo» è già stato scambiato
per «funziona» una volta.

### Un difetto del gate trovato per strada

Il codice nuovo pesa **1.537 B raw / 893 B gzip**, e il budget delle prestazioni
è rimasto **identico al byte**. Non perché sia gratis: perché **non lo misura**.
Somma i chunk presi dal manifesto della rotta, e il chunk che contiene davvero
il codice dell'editor (**373 kB**) non è fra quelli contati.

> 🔧 **Correzione del 31/7 (rel. 75).** Qui avevo scritto anche che «24 dei 46
> chunk non esistono su disco». **Era falso**: il manifesto alterna id numerico
> e percorso, quindi erano id. Il difetto vero era uno solo.

È lo stesso difetto della release 73 su un altro gate — *un controllo vede solo
dove lo si punta*. **Messo in coda** (voce 11) invece di essere sistemato di
corsa: allargare la copertura può far diventare rosso un tetto oggi verde, e
quel numero si sceglie dopo aver misurato, non durante una consegna.

---

## 31 luglio 2026 — RICHIESTA DI MARCO: la selezione a rettangolo come nei CAD

**Marco, subito dopo la release 73:** *«la convenzione di AutoCAD, ereditata da
mezzo mondo CAD: da sinistra a destra («finestra») seleziona solo ciò che sta
interamente dentro il rettangolo; da destra a sinistra («intersezione»)
seleziona tutto ciò che il rettangolo tocca, anche solo sfiorato.»*

**Messa in coda, non costruita** — è quello che ha chiesto.

**Cosa fa oggi Immaginia**, letto nel codice prima di scrivere la voce: il
canvas nasce in `features/editor/components/editor.tsx:519` **senza**
`selectionFullyContained`, quindi vale il predefinito di Fabric —
**`false` = intersezione**. Una regola sola, in tutte e due le direzioni: il
rettangolo prende tutto quello che sfiora, e non c'è modo di chiedere l'altro
comportamento.

**Perché la convenzione CAD è quella giusta.** Non è gusto: è l'unico modo di
avere due regole **senza aggiungere né un tasto né un menu**. Il verso del
trascinamento è un'informazione che la persona sta già producendo e che oggi
buttiamo via. E chi non la conosce non se ne accorge, perché il caso comune —
trascinare verso destra — continua a comportarsi come prima.

**Il pezzo difficile non è la regola.** Impostare `selectionFullyContained` dal
segno di `Δx` è una riga. Fermarsi lì vorrebbe dire costruire una funzione che
si comporta in due modi **senza dirlo**: chi oggi si lamenta di prendere
troppo, domani si lamenterebbe che «a volte prende e a volte no». Vanno
insieme, nello stesso lavoro: il rettangolo **continuo o tratteggiato**, il
verso **deciso al primo movimento e mai più cambiato** (se cambiasse a metà la
selezione si ribalterebbe sotto le dita), una **soglia morta** di pochi pixel
perché un trascinamento quasi verticale ha un `Δx` che oscilla di segno, e da
**telefono resta l'intersezione** — col dito il verso non è un gesto
deliberato.

**La prova dovrà contare gli oggetti**, non leggere la proprietà: due oggetti,
uno dentro e uno a cavallo; verso destra ne seleziona **uno**, verso sinistra
**due**. Un test che guardasse `selectionFullyContained` resterebbe verde anche
se Fabric smettesse di applicarlo.

**Registrata dove serve** — ed è la prima voce entrata in coda *dopo* che
l'elenco canonico esiste: è bastato aggiungere una riga a `CODA_CANONICA`
perché il gate pretendesse `docs/STATO.html` e la roadmap pubblica. Controprova
fatta: togliendola da una delle due, rosso e nominata. Da 280 a **282**
controlli.

---

## 31 luglio 2026 — RELEASE 2026.07.31-73: la coda torna in cima, e smette di promettere il fatto

**Marco: «rileggi attentamente tutto, fai un'analisi approfondita, verifica che
tutto funzioni, poi aggiorna tutte le roadmap».** Fatto in quest'ordine, che è
l'unico che regge: senza la verifica non si può scrivere niente su nessun
documento.

### La verifica, prima di tutto

Typecheck pulito · ESLint `--max-warnings=0` pulito · `npm audit --omit=dev`
**0 vulnerabilità** · unitari **1296/1296** su 223 suite · resilienza **41/41** ·
**148** prove e2e citate, nessuna orfana né inventata · budget **EXIT=0**,
editor a **416.117 B raw** su 420.000 e **143.221 B gzip** su 150.000 ·
`npm run staging` **12 suite su 12 verdi** compreso l'audit SEO: **37 URL, 37
titoli distinti, 15 con JSON-LD, 37 con og:image, zero problemi**.

**Il prodotto sta bene. A stare male erano i documenti.**

### Tre cose che ho trovato, e la quarta che le spiega

**1. La coda non era dove il file diceva.** ROADMAP.md dichiara alla riga 29 che
«la coda corrente sta in cima a questo file». In cima non c'era niente: l'unico
elenco vivo stava a **duemilaottocento righe**, dentro le note della release 49,
e prometteva ancora *blog scrivibile dal pannello* e *barra delle aree
nell'admin* — chiusi dalla **release 57**, sedici release fa.

**2. `docs/STATO.html` prometteva come aperta una cosa consegnata il 30/7.** In
coda c'era ancora «la casella *per il tuo brand* non si ricorda». Si ricorda
dalla **release 63**: `templates-section.tsx` legge `immaginia.templates.conBrand`
in un effetto e lo riscrive a ogni cambio. Nove release di ritardo.

**3. Tre lavori aggiunti il 30/7 non sono mai entrati in nessuna coda**: **reel
automatici**, **diagrammi di flusso dal testo** e il **sito di prova gemello**.
Erano stati scritti in cima a ROADMAP.md dentro la risposta a una domanda di
Marco, e lì sono rimasti. Un lavoro che vive solo dentro la risposta a una
domanda sparisce quando la domanda invecchia.

**4. E perché i gate non l'hanno vista.** `check-roadmap-consistency` era
**249/249 verde**, e aveva ragione: nessuno dei suoi controlli guardava queste
cose. I controlli della release 63 verificano che la presentazione nasca col
brand e che `atempo` non superi 2 — cioè che la **funzione sia arrivata**.
Nessuno verifica che la **coda abbia smesso di prometterla**.

È letteralmente la frase scritta il 29/7 in questo file — *«un gate scritto una
riga per volta protegge il passato, non il presente»* — che si è riavverata,
perché il rimedio di allora era ancora **una riga per volta**.

### Il rimedio, e perché stavolta è diverso

La coda canonica vive adesso **in un posto solo** dentro il gate
(`CODA_CANONICA`). Ogni voce porta tre cose: la frase che deve stare in
`docs/STATO.html`, quella che deve stare sulla **roadmap pubblica**, e le frasi
che **non devono più comparire** perché quel lavoro è chiuso.

Prima si aggiungeva un controllo *dopo* aver consegnato, ricordandosene. Adesso
per chiudere una voce si **sposta una riga** in quell'elenco, e le due superfici
sono obbligate a seguirla **in tutte e due le direzioni**: se una coda dimentica
una voce diventa rossa, e se ne ripropone una chiusa diventa rossa lo stesso.

Più due controlli che sarebbero bastati a prendere proprio questa deriva: la
**data** stampata su STATO.html deve coincidere con quella di ROADMAP.md (era
ferma al 30 luglio mentre la roadmap era al 31), e
`docs/CONDIVIDERE-CON-CHATGPT.md` deve portare la **versione corrente** — era
una riga libera che nessun gate guardava, proprio nel documento che esiste
perché un assistente esterno non riproponga il fatto.

### Due stati sbagliati, corretti

**La voce 2i era ancora 🟡**, cioè rossa per la legenda del file, benché il suo
ultimo passo sia stato consegnato dalla **release 55** con 13 unitari e 11 prove
in browser.

**`LANCIO.md` era fermo al 20 luglio**: avvertiva di un segnaposto `P.IVA
IT0000000000` che **non esiste più** nel codice, e descriveva Stripe come
«rimandato» quando dalla release 59 l'accesso segue il pagamento e dalla 67 il
prezzo esiste.

### Una cosa da ripetere finché non è chiusa

🔴 **Search Console, «pagine ingannevoli»: serve premere «Richiedi esame».** La
causa è chiusa dal 29/7 e riverificata oggi — niente SVG fra i caricamenti, file
serviti con `default-src 'none'; sandbox`. **Il flag non si spegne da solo.**
Finché nessuno preme quel pulsante, Chrome può mostrare l'interstiziale rosso sul
sito. È l'unica voce che va ripetuta a ogni consegna.

### Verifica dopo le modifiche

Coerenza roadmap da **249 a 280** controlli, tutti verdi, nelle due convenzioni
di fine riga. Controprova: rimettendo in coda una qualunque delle voci chiuse il
gate diventa rosso e la nomina.

---

## 31 luglio 2026 — RELEASE 2026.07.31-72: lo spazio ha un limite, e la compressione lo fa bastare

**Marco: «vai con il limite di spazio e la compressione».**

**IL BUCO.** Fino a oggi NON C'ERA NESSUN LIMITE: nessuna quota, nessun tetto ai
progetti, nessun controllo. Con la pubblicita' accesa sarebbero stati gigabyte
pagati da noi per gente che non paga, e nessuno se ne sarebbe accorto fino alla
fattura. Ora: 500 MB gratis, 5 GB Pro.

**LA COMPRESSIONE VIENE PRIMA DEL LIMITE**, ed e' tutta la sostanza. Un limite
da solo dice «non puoi»; la compressione fa si' che non si incontri quasi mai.
12 MB → ~800 kB a 2500px in WebP: quindici volte meno, e in un volantino non si
vede. Con 500 MB sono seicento foto invece di quaranta. E SI FA NEL BROWSER: il
file grande non parte nemmeno. Costo per noi zero.

**LE REGOLE CHE SI SBAGLIANO IN SILENZIO:** un'immagine piu' piccola del massimo
NON si tocca (ingrandirla la peggiora e la fa pesare di piu'); le GIF NON si
comprimono (si perderebbe l'animazione — una perdita silenziosa di contenuto e'
peggio di un file grande); se il risultato pesa di piu' si tiene l'originale; se
la compressione fallisce si carica l'originale.

**IL CONTROLLO STA SUL SERVER.** Il browser lo fa per gentilezza — per dirlo
prima di far aspettare — ma un controllo che vive solo nel browser non e' un
limite, e' un suggerimento. Il 507 dice QUANTO usi e QUANTO hai: «spazio
esaurito» senza numeri non fa capire se cancellare una foto o cinquanta.

DIFETTO TROVATO SCRIVENDOLO: la prima versione passava `spazioDelPiano(false)`
sempre — 500 MB ANCHE A CHI PAGA.

**IL CONTO SI RICALCOLA**, non si accumula: una riga per file. Un contatore che
si incrementa prima o poi diverge, e quando diverge non c'e' modo di sapere di
quanto. Una riga per file dice CHE COSA occupa lo spazio.

**L'INTERRUTTORE** e' solo per il Pro, e accanto c'e' scritto che gli originali
occupano quindici volte lo spazio: e' la differenza fra una scelta e una
trappola. La barra si vede anche a zero — un limite che si scopre quando lo si
incontra fa arrabbiare — e l'avviso scatta all'80%, non al 95.

PROVE: 17 unitarie, 9 in browser.

---

## 31 luglio 2026 — RELEASE 2026.07.31-71: il flusso di revisione compare quando serve

**Marco: «ok nascondilo».**

**NASCONDERE NON E' CANCELLARE.** Il riquadro era in cima a `/board` e Marco ci
e' finito dentro convinto che fosse la Bacheca. Il 30/7 l'ho spostato in fondo e
NON E' BASTATO: il problema non era la posizione, era che a chi lavora da solo
quel riquadro non serve — parla di «avvisi a chi deve muoversi» quando non c'e'
nessuno da avvisare.

Ora si mostra SOLO a chi lavora con qualcuno (ha invitato una persona su una
bacheca, o ha un compagno su un progetto), e ricompare DA SOLO il giorno in cui
inviti qualcuno. La funzione non e' toccata: resta intera a `/board/revisione`.
Cancellarla avrebbe buttato via l'unica cosa che le bacheche non fanno — stati
che non si saltano, il ruolo che impedisce di approvare il proprio lavoro, le
mail automatiche.

NEL DUBBIO SI NASCONDE: se la lettura fallisce il riquadro non compare.
Mostrarlo per errore riporta la confusione che questa modifica toglie;
nasconderlo per errore lascia una funzione raggiungibile dal suo indirizzo.

**BUCO SVG CHIUSO ANCHE SULL'ALTRA PORTA.** Il caricamento degli allegati usava
la CATEGORIA `image` di UploadThing, che comprende `image/svg+xml`. Quei file
stanno su utfs.io e non sul nostro dominio — quindi non c'entrano con «pagine
ingannevoli» — ma il tipo non ha ragione di essere accettato da nessuna delle
due porte. Ora i tipi si ELENCANO, e l'elenco e' lo stesso di `/api/upload`: due
porte che accettano cose diverse sono due porte di cui una si dimentica.

**SU «PAGINE INGANNEVOLI».** Causa chiusa dal 29/7, riverificata oggi: niente
SVG nei caricamenti, file serviti con `default-src 'none'; sandbox`. Il flag NON
si spegne da solo — serve «Richiedi esame» in Search Console. Gliel'avevo
scritto il 29/7 e NON GLIELO HO PIU' RICORDATO IN SEI GIORNI. Una cosa che tiene
l'interstiziale rosso di Chrome sul sito va ripetuta a ogni consegna finche' non
e' chiusa, non sepolta in un documento.

PROVE: la prova verifica LE DUE DIREZIONI — che chi lavora da solo non lo veda,
e che ricompaia sotto le proprie bacheche quando serve. Una che guardasse solo
l'assenza sarebbe verde anche se la funzione fosse sparita per sempre.

---

## 31 luglio 2026 — RELEASE 2026.07.31-70: la bacheca, le cinque cose che mancavano

**Marco, con gli screenshot alla mano.** Cinque segnalazioni, tutte giuste.

**1 · IL NOME NON SI CAMBIAVA.** La rotta c'era dal 30/7 e non c'era nessun modo
di chiamarla: una funzione senza porta, per l'ennesima volta. Si clicca il
titolo e si scrive; Escape annulla.

**2 · LE SCRITTE INVISIBILI.** «Condividi» e «Tutte le bacheche» erano
`text-slate-700` e `text-primary` su viola. Il colore segue lo sfondo, come gia'
faceva il titolo. LA PROVA LEGGE IL COLORE CALCOLATO dal browser, non la classe:
una classe giusta con un fondo diverso resterebbe invisibile lo stesso.

**3 · COLLEGARE UN PROGETTO A UNA SCHEDA ESISTENTE.** Prima si poteva solo
CREARE una scheda da un progetto: chi aveva gia' scritto descrizione, spunte e
commenti su un appunto doveva rifare tutto.

**4 · ALLEGATI.** Il file NON passa dal nostro server: UploadThing lo carica dal
browser e qui arriva solo l'indirizzo — farlo transitare sarebbe pagarne la
banda due volte per non aggiungere niente. E si accettano SOLO indirizzi nostri:
un URL qualsiasi dal browser sarebbe un'immagine caricata da un sito che non
controlliamo, e un allegato che sparisce quando quel sito lo toglie.

**5 · LA COPERTINA SI SCEGLIE FRA GLI ALLEGATI**, come su Trello. NON e' «il
primo allegato»: cambiare copertina non deve voler dire riordinare i file. Se si
cancella l'allegato che era copertina, la copertina va via con lui — un file
cancellato ancora puntato sarebbe un rettangolo rotto in cima alla scheda.

**NOTA:** scadenza, checklist e membri Marco li ha chiesti e C'ERANO GIA' (rel.
64-65), dentro il pannello che si apre cliccando una scheda. Che non li abbia
trovati dice comunque qualcosa: erano dietro un clic che nessuno ha mai
suggerito. Con la copertina in cima e gli allegati sotto, ora la scheda SEMBRA
apribile.

PROVE: 24 verifiche in browser su questa superficie.

---

## 30 luglio 2026 — RELEASE 2026.07.30-69: pronti ad accendere gli annunci

**Marco: «fai i punti 1, 2 e 3».**

**0 · IL CONSENSO, CHE NON ERA NELLA LISTA.** Il pixel Meta e' profilazione: in
Europa non si carica prima di un si'. Non c'era NESSUN meccanismo di consenso,
quindi fa parte di questa consegna — e' la differenza fra una campagna e una
sanzione, e i clienti sono italiani. Il pixel NON viene caricato finche' non c'e'
un si': non «parte e si spegne», perche' uno script di Meta caricato ha gia'
fatto la sua richiesta. La prova guarda le RICHIESTE DI RETE VERE. I due
pulsanti hanno lo STESSO PESO. Chi dice no non se lo vede richiedere. Senza
pixel configurato il banner non compare affatto.

**1 · TRE CONVERSIONI, non venti**: prezzi, iscritto, cassa. Nomi STANDARD di
Meta — quelli personalizzati non si possono usare per ottimizzare, che e'
l'unica ragione per cui un pixel esiste.
DIFETTO TROVATO MENTRE LO SCRIVEVO: «si e' iscritto» sarebbe partito a OGNI
apertura della Dashboard, cioe' cento conversioni per una persona. Un numero
gonfiato e' quello su cui Meta decide a chi mostrare gli annunci: lo manderebbe
a cercare gente che si iscrive e non torna. Ora parte una volta per browser.
Manca solo `NEXT_PUBLIC_META_PIXEL_ID`.

**2 · `/prova`.** Chi arriva da un annuncio ha visto UNA frase e cerca quella.
Una promessa e un pulsante: la prova conta i collegamenti e sono UNO. `noindex`,
perche' non deve competere nei risultati con la home e con `/prezzi`.

**3 · `/beta`.** Scala 2→3 mesi, 5→12. La parte che conta e' la definizione di
ACCETTATA: ha prodotto una correzione o e' entrata in roadmap. Senza criterio
scritto, «feedback vero» e' una promessa che qualcuno si sente tradire — manda
tre messaggi, non riceve niente, e ha ragione lui. C'e' anche cosa NON conta.
Nessun modulo: per essere beta tester serve SEGNALARE, non iscriversi.

PROVE: 10 unitarie (fra cui che «SI», «true» e 1 NON siano un si') e 12 in
browser, di cui una guarda il traffico di rete verso Meta.

---

## 30 luglio 2026 — RELEASE 2026.07.30-68: i premi in cassa, e «Immaginia o Canva?»

**Marco: «fai i punti 1, 2, 7 e 8».**

**1 · I MESI DIVENTANO SCONTO.** Coupon Stripe al 100% per i mesi guadagnati,
creato AL MOMENTO e valido una volta sola: uno riutilizzabile e' un codice che
gira, e un codice che gira non e' piu' un premio. Se la creazione fallisce si va
al checkout SENZA sconto — bloccare un pagamento per non essere riusciti a fare
un regalo e' il baratto sbagliato. E 1 EURO IL PRIMO MESE per chi entra con un
codice (confermato da Marco): i due sconti si escludono, precedenza ai mesi
guadagnati — il contrario brucerebbe un premio da dodici mesi per sei euro.

**2 · IL CONTATORE E' VERO.** «5,90 per i primi 500» con un numero inventato e'
la cosa che, scoperta, costa piu' di quanto la fretta faccia guadagnare. Si
contano gli abbonamenti ESISTITI (non gli attivi: contare solo quelli farebbe
RISALIRE il numero a ogni disdetta), in cache perche' la pagina e' pubblica.

**7 · IL PAYWALL DICE IL PREZZO.** Elencava cosa si ottiene e non diceva quanto
costa: chiedere di premere senza dire il prezzo e' chiedere di firmare in bianco.

**8 · «IMMAGINIA O CANVA?».** «alternativa a Canva» e' fra le ricerche piu' fatte
della categoria: chi la scrive sta gia' decidendo. E la pagina DICE ANCHE COSA
FA MEGLIO CANVA — una in cui vinciamo su ogni riga non la crede nessuno, e chi
la legge smette di credere anche alle righe vere.

**PUBBLICITA', deciso da Marco:** Facebook e Instagram, 5-10 EUR al giorno = 225
al mese, 2.700 l'anno. A 15-25 EUR per abbonato sono 9-15 al mese. Si ripaga
lentamente: il punto e' imparare quale messaggio funziona spendendo poco. PRIMA
di accendere serve il pixel Meta su `/prezzi` e `/immaginia-vs-canva` con le
conversioni «iscritto» e «abbonato», o si spende alla cieca.

PROVE: 14 in browser (era 10).

---

## 30 luglio 2026 — RELEASE 2026.07.30-67: il giro dei premi si chiude, e il prezzo esiste

**Marco: «fai i punti 1, 2, 3 e 7».**

**1 · IL PREMIO MATURA AL PAGAMENTO.** Il webhook Stripe segna «ha pagato» su
`checkout.session.completed`: e' l'unico momento che non si puo' simulare
creando account. In un `try` suo — perdere un abbonamento per un premio e' il
baratto sbagliato.

**2 · LE SEGNALAZIONI SI ACCETTANO.** La scala contava le ACCETTATE e non c'era
nessun posto dove accettarle: quel numero restava zero per tutti. «Accettata»
non e' «letta»: leggere e' archiviare, accettare e' un giudizio che vale dei
soldi. Due pulsanti diversi, apposta.

**3 · IL CODICE INVITO SOPRAVVIVE.** Chi arriva da `?invito=` non ha ancora un
account: fra il clic e l'esistenza di un utente passano iscrizione, giro su
Google e conferma via email. Si ricorda 30 giorni (oltre e' un residuo), si usa
da solo appena c'e' una sessione, e si prova UNA VOLTA SOLA — un rifiuto non
cambia idea.

**7 · IL PREZZO ESISTE.** Viveva solo dentro il checkout di Stripe: chi arrivava
sul sito non poteva saperlo senza cominciare a pagare. `/prezzi`: 7,90 al mese,
79 all'anno (DUE mesi in regalo), promozione 5,90 per i primi 500 CON LA SUA
FINE — senza, il prezzo di lancio diventa il prezzo e alzarlo sembra un rincaro.
Confronto col listino ITALIANO di Canva (110). E si dice cosa resta GRATIS: una
pagina che elenca solo il Pro fa pensare che senza non si faccia niente. Nella
sitemap nello stesso rilascio (gotcha del 27/7).

**DUE ESTRAZIONI IMPOSTE DAL BUDGET:** `admin.ts` 1225→ tetto 1191 e `page.tsx`
942→918. Una funzione nuova non alza il limite, paga il suo posto: SQL dei
feedback in `lib/server/admin-feedback.ts`, i due gesti in
`admin/use-feedback-actions.ts`, tetti SCESI a 1190 e 911.

**CORREZIONE MIA:** avevo scritto nel test che l'annuale regala UN mese. Sono
DUE (94,80 − 79 = 15,80). Il codice era giusto, il mio conto no.

PROVE: 23 unitarie nuove, 10 in browser sui numeri DECISI e sul giro sign-up →
dashboard.

---

## 30 luglio 2026 — RELEASE 2026.07.30-66: calendario, «Pubblicato», filtri, premi

**Marco: «fai i punti 1, 2, 4 e 5».**

**1 · CALENDARIO (.ics).** Non un'integrazione: collegarsi a Google vorrebbe
dire OAuth e i permessi di SCRITTURA sul calendario di qualcun altro. Tre regole
del formato si sbagliano in silenzio: righe oltre 75 OTTETTI da spezzare («à» ne
occupa due, un file italiano sfora sembrando corto), virgole da proteggere, a
capo che diventano `\n`. `DTEND` e' ESCLUSIVA, e l'UID deve restare STABILE o
chi si abbona vede l'evento cancellato e ricreato ogni ora. Le completate non
entrano. DETTO SUBITO: oggi si SCARICA; l'abbonamento webcal richiede un token
firmato, il formato e' gia' pronto.

**2 · «PUBBLICATO».** «Approvato» dice che va bene, non che e' USCITO: fra le due
cose passano giorni ed e' li' che un lavoro finito si perde. Si pubblica SOLO
cio' che e' approvato, e pubblicare pretende `approve`: e' l'atto piu'
irreversibile del flusso.

**4 · FILTRI.** Testo (anche nella descrizione), etichette, persone, in scadenza,
nascondi fatte. Etichette in OR, criteri diversi in AND — in AND anche le
etichette darebbero quasi sempre zero. Le colonne restano TUTTE. Il filtro NON
si salva: sopravvivendo alla chiusura farebbe riaprire la bacheca con tre schede
su venti e pensare che le altre siano sparite. Il numero nascoste si vede
sempre.

**5 · PREMI (v31).** Porta un amico: un mese per amico che PAGA, tetto dodici.
Il premio scatta al PAGAMENTO — premiare le iscrizioni e' un invito a creare
account finti. Tre rifiuti: non ci si invita da soli, un codice per persona, chi
ha gia' un abbonamento non e' un invito. Beta tester, scala decisa da Marco: 2
accettate → 3 mesi, 5 → 12. A SCALINI, non cumulativa. Il codice non ha O/0/I/1/L:
si detta al telefono. Il totale si RICALCOLA dalle righe, non si accumula.

PROVE: 47 unitarie nuove, 12 in browser che contano le schede prima e dopo ogni
filtro — non che i pulsanti si accendano.

---

## 30 luglio 2026 — RELEASE 2026.07.30-65: chi se ne occupa, l'avviso, la porta giusta

**Marco: «fai i punti 1, 2 e 5».**

**1-2 · PERSONE SULLA SCHEDA + MAIL.** Fino a cinque assegnati, coi cerchietti
visibili sulla bacheca senza aprire la scheda. Pulsante «Avvisa per email»:
manda a chi e' assegnato una mail con chi l'ha assegnato, la bacheca, la
scadenza se c'e' e le prime righe della descrizione.

SI ASSEGNA SOLO CHI E' DAVVERO MEMBRO, e il filtro sta sul SERVER: un id
qualsiasi mandato dal browser diventerebbe un destinatario di mail senza accesso
alla bacheca. Chi viene tolto sparisce anche dalle schede.

DIECI CLIC NON SONO DIECI MAIL: la scheda ricorda quando l'avviso e' partito e
per un'ora rifiuta — e LO DICE, perche' «non ha funzionato» farebbe premere di
nuovo. Chi manda non riceve la propria mail.

NON SI RIUSA `sendStageEmail`: quella ha un «da» e un «a», parla di un progetto
che cambia stato. Qui non c'e' nessuno stato.

**5 · LA PORTA SBAGLIATA.** Il flusso di revisione stava in cima a `/board` in
un riquadro viola grande: Marco ha cliccato la cosa piu' evidente ed e' finito
nel vecchio flusso a quattro colonne. Un riquadro piu' vistoso di quello che
stai cercando E' una porta sbagliata. Adesso sta sotto, e la prova misura le
POSIZIONI IN PIXEL: se tornasse in cima diventerebbe rossa.

**PREZZI (decisi da Marco):** 7,90/mese, 79/anno, 5,90 in promozione. Irlanda no
per ora. Beta tester: un anno di Pro gratis, due + bonus per feedback veri.
«Porta un amico»: un mese gratis per amico che PAGA, tetto dodici mesi. Conti
rifatti in ROADMAP.md: a 7,90 restano 3,17 EUR netti (40%), pareggio a 35
abbonati con due persone senza stipendio.

PROVE: 11 unitarie nuove (31 in tutto), 6 in browser nuove (28 in tutto).

---

## 30 luglio 2026 — RELEASE 2026.07.30-64: la scheda della bacheca si apre

**Marco: «nella bacheca manca praticamente tutto».** Aveva ragione.

**0 · DUE COSE CHE C'ERANO, E UNA PORTA SBAGLIATA.** Lo schermo fotografato e'
`/board/revisione` — il vecchio flusso a quattro colonne con TUTTI i progetti.
Le bacheche nuove (su `/board`) avevano gia' colonne che crei tu, trascinamento
col mouse, anteprima del progetto e condivisione con ruoli. Ci e' finito perche'
IO avevo messo il flusso di revisione in cima all'elenco in un riquadro viola
grande: ha cliccato la cosa piu' evidente. E in produzione LE TABELLE NON
ESISTONO ANCORA — il pannello lo dice, ma finche' nessuno preme «Esegui la
migrazione» l'unica Bacheca raggiungibile E' quella vecchia.

**1 · v29: LA SCHEDA HA UN CORPO.** Descrizione, completata, scadenza,
etichette, colore su `board_card`; `sfondo` su `board`; tabelle `board_check` e
`board_comment`.

LE NUOVE COLONNE SI LEGGONO IN UNA QUERY SEPARATA. Nella stessa `SELECT`, prima
della migrazione, la query fallirebbe INTERA: bacheca VUOTA, come se le schede
fossero sparite. Separata, il peggio e' una bacheca senza etichette.

LE ETICHETTE SONO UNA STRINGA: sei, da un elenco chiuso, sempre tutte insieme
alla scheda. Una tabella vorrebbe dire una join in piu' a ogni apertura per
venti caratteri.

**2 · SI SALVA A OGNI GESTO.** Nessun «salva»: una bacheca si usa mentre si
parla al telefono, e un pulsante in fondo al pannello e' quello che non si
preme. La descrizione scrive all'uscita dal campo, non a ogni tasto.

**3 · SULLA SCHEDA PICCOLA** si vedono etichette, striscia di colore, scadenza
colorata per urgenza, «1/2» delle spunte e il numero di commenti: su venti
schede, aprirle una a una per sapere cosa c'e' dentro rende inutile la bacheca.

**4 · LE REGOLE CHE SI SBAGLIANO IN SILENZIO.** Lista vuota = 0%, non 100%
(«0/0 · 100%» direbbe che una cosa mai iniziata e' finita). «Completata» vince
su «scaduta»: lasciare rossa una cosa finita in ritardo insegna a ignorare il
rosso. Il colore del testo delle etichette e' SCRITTO, non calcolato: su giallo
il bianco non si legge. L'orologio arriva da fuori (#418).

RESTA DELLA LISTA DI MARCO: mail dal task, calendario, membri sulla singola
scheda, stato «Pubblicato».

PROVE: `tests/board-card.test.ts` (20), `e2e/smoke-scheda-bacheca.mjs` (22) —
che verifica che i campi CAMBINO qualcosa, non che esistano.

---

## 30 luglio 2026 — RELEASE 2026.07.30-63: presentazioni col brand, clip a velocita' variabile

**Marco: «fai il punto 1, 2 e il 3 fino al completamento».**

**0 · UNA CORREZIONE.** Avevo scritto che alle presentazioni AI «mancano le
diapositive impaginate». NON ERA VERO: `buildDeck` le impagina dal 17/7. Ho
riletto il codice invece di fidarmi della mia nota. Quello che mancava e' piu'
preciso: il deck nasceva con una tavolozza inventata dall'AI, e chi ha un Brand
Kit si ritrovava i colori di nessuno. Stessa verifica sul video: i sottotitoli
automatici NON sono da fare, ci sono dal 26/7 (Whisper nel browser). Restano le
transizioni e i titoli animati.

**1 · LA CASELLA «PER IL TUO BRAND» SI RICORDA** (`immaginia.templates.conBrand`).
Letta in un effetto e MAI durante il disegno: `localStorage` durante il render e'
il #418, pagato tre volte in un giorno.

**2 · VELOCITA' DELLE CLIP.** Sei valori 0.25×→4×, solo per i video: un'immagine
ferma ha una durata, non una velocita'. L'aritmetica sta in
`features/video/clip-speed.ts` perche' tocca QUATTRO cose che devono restare
d'accordo — durata sul montaggio, punto nella sorgente, anteprima, riga ffmpeg —
e se una sbaglia il difetto non e' un errore: e' un audio che scivola.

LA TRAPPOLA: `atempo` accetta solo 0.5–2.0. A 4× la riga non da' errore
leggibile, il segmento non nasce, l'export muore su «conversione fallita». Si
incatena: `atempo=2,atempo=2`.

ANCHE IL RIPIEGO TIENE LA VELOCITA'. Se il ripiego «sicuro» la perdesse, il
segmento durerebbe quanto il taglio intero mentre il montaggio lo conta
accorciato: da li' in poi OGNI clip successiva scivolerebbe, e il ripiego
passerebbe per un successo.

TRE PUNTI CHE SI SPOSTAVANO INSIEME, trovati leggendo il codice e non
dall'interfaccia: il taglio col Forbici usava un istante del MONTAGGIO come se
fosse un istante del FILE; il trascinamento dei bordi muoveva la sorgente alla
velocita' del mouse invece che a quella della clip; la trascrizione automatica
estraeva l'audio a velocita' naturale, e da li' tutti i sottotitoli successivi si
sarebbero spostati.

DIFETTO TROVATO PER STRADA: i filmati REGISTRATI (MediaRecorder, OBS, quasi ogni
.webm) dichiarano durata `Infinity` finche' non si cerca oltre la fine.
Diventava `end = Infinity`, barra larga `NaN`, clip non tagliabile. Ora si cerca
oltre la fine.

**3 · LE PRESENTAZIONI AI NASCONO COL BRAND.** Non si riusa `applicaBrand`:
quello lavora sul JSON a disegno gia' fatto. Qui si arriva PRIMA — la tavolozza
e' ancora un oggetto di sei valori — e sostituirla alla fonte e' piu' preciso e
piu' economico: il deck NASCE giusto invece di nascere sbagliato e venire
corretto. Fondo e testo non si toccano MAI: sono la leggibilita', non
l'identita'. Con un colore solo l'accento resta quello del deck, o due elementi
dello stesso colore smettono di distinguersi.

PROVE: `tests/clip-speed.test.ts` (22), `tests/brand-deck.test.ts` (14),
`e2e/smoke-video-velocita.mjs` — che REGISTRA un filmato vero nel browser, perche'
un mp4 finto di quattro byte dura zero e una barra lunga zero resta lunga zero a
qualunque velocita': sarebbe stata verde senza misurare niente.

---

## 30 luglio 2026 — RELEASE 2026.07.30-62: bacheche condivise, attestati sul profilo

**Marco: «fai il punto 1 e il 2 fino al completamento».**

**1 · LE BACHECHE SI CONDIVIDONO.** Due ruoli: editor sposta e aggiunge, lettore
guarda — e il lettore serve a far vedere l'avanzamento a un cliente senza che
possa spostare le schede. Nessun «amministratore»: il proprietario e' gia'
registrato sulla bacheca, duplicarlo sarebbe un posto in piu' dove le due verita'
divergono.

UN SOLO PUNTO DECIDE: non `eMia` piu' controlli sparsi, ma `permesso` che dice
QUALE ruolo hai, e ogni rotta dichiara il minimo che pretende. Invita e revoca
solo il PROPRIETARIO: un editor che potesse invitare farebbe entrare gente nella
bacheca di un altro. E se l'indirizzo non ha un account lo diciamo, invece di far
finta di aver invitato qualcuno che non ricevera' niente.

IL CONFINE E' SCRITTO NEL PANNELLO: non c'e' lavoro simultaneo, l'ultima
scrittura vince, ci si accorge ricaricando. Una condivisione che sembra Google
Docs e non lo e' fa perdere lavoro alla seconda persona.

**2 · GLI ATTESTATI SUL PROFILO.** Chi riceveva il link di un traguardo non aveva
modo di vedere gli altri. La regola («uno per il livello, uno per ogni percorso
completato, nessuno senza @handle») stava DENTRO la rotta quest: estratta, cosi'
le due superfici non possono divergere. Si leggono IN CACHE — su una pagina
pubblica una manciata di `count(*)` per visitatore e' la forma con cui il 26/7 e'
finita la quota. E la sezione non si disegna per chi non ne ha.

**UN TETTO CHE E' SCESO.** `social.ts` ha sforato (1.129 su 1.118): estratta la
raccolta dati in `lib/server/social-profile.ts`, tetto SCESO a 1.105. E' l'unico
modo in cui un budget resta un budget.

**Verifica:** check EXIT=0 · unitari 1140/1140 (sei nuovi, compreso il percorso
VUOTO che non deve risultare completato per vacuita') · due prove in browser
verdi · coerenza 194/194 (erano 190) · migrazione v28.

---

## 30 luglio 2026 — RELEASE 2026.07.30-61: la bacheca completata

**Marco: «fai il punto 1 e il 2 fino al completamento».**

**1 · SI AGGIUNGE UN PROGETTO, non solo un appunto.** Fino a ieri una scheda si
creava scrivendo un titolo: su un prodotto di grafica e' il modo sbagliato, e
finche' non si poteva scegliere da un elenco le copertine non avevano niente da
mostrare. Il selettore SPEGNE i progetti gia' dentro — un doppione non da'
errore, da' due schede identiche — e ha la ricerca. L'elenco arriva dalla lista
leggera (22/7), che non porta disegno ne' miniatura: per una tendina servono
nomi e misure.

**2 · LE COLONNE SI SPOSTANO E SI RINOMINANO.** Si trascinano dalla MANIGLIA e
non dall'intestazione intera: due gesti diversi sullo stesso pixel si annullano
a vicenda, e ogni clic per rinominare diventerebbe un trascinamento
accidentale. Escape annulla la rinomina.

**IL PEZZO CHE MANCAVA AL TRASCINAMENTO.** Ieri una scheda trascinata finiva
SEMPRE in fondo: si cambiava colonna, non si riordinava. Adesso ogni scheda e'
anche un posto dove lasciarne un'altra, e l'ordinamento a numeri decimali serve
finalmente a quello per cui era stato scritto.

**Verifica:** check EXIT=0 · prova in browser a VENTI verifiche, nessuna sulla
sola esistenza di un pulsante · coerenza 190/190 (erano 187).

---

## 30 luglio 2026 — RELEASE 2026.07.30-60: le bacheche che crei tu

**Marco: «bacheche che crei tu, come Trello» e poi «procedi».**

**IL DIFETTO ERA IL MODELLO, non l'aspetto.** La Bacheca vecchia prendeva TUTTI
i progetti (fino a 200) e li metteva in quattro colonne fisse: con 44 bozze,
«Bozza» era un muro e le altre tre vuote. Aggiungere trascinamento e copertine
li' dentro sarebbe stato decorare un muro. Adesso `/board` e' l'elenco delle tue
bacheche e `/board/[id]` e' una bacheca vera.

**IL FLUSSO DI REVISIONE NON SI E' PERSO**, ed era il rischio: quella vista era
l'UNICO posto dove si cambia lo stato di un progetto, coi permessi e le mail.
Sta in `/board/revisione`, prima voce dell'elenco, e non si crea ne' si cancella.

**IL TRASCINAMENTO C'E' DAVVERO.** `@atlaskit/pragmatic-drag-and-drop`, Apache
2.0 letta nel LICENSE: e' il motore di Trello, Jira e Confluence. I pulsanti
restano (tastiera e telefono). E il commento che diceva «il drag c'e'» — falso —
e' stato cancellato.

**DUE DECISIONI DI COSTRUZIONE.** La posizione e' un numero con la virgola: una
scheda fra due altre prende il valore a meta', UNA riga scritta invece di
cinquanta. Il limite e' reale — dopo ~50 spostamenti nello stesso punto i numeri
finiscono e due schede collidono, cioe' ordine casuale — e c'e' una prova che lo
DIMOSTRA, piu' `serveRinumerare` che lo vede prima. E si sposta subito, si scrive
dopo: se la scrittura fallisce la scheda torna dov'era e lo si dice.

**LA SCHEDA MOSTRA IL DISEGNO**, con una JOIN e non una chiamata per scheda: su
cinquanta schede e' una lettura invece di cinquantuno.

**IL TERZO #418 DELLA GIORNATA, FATTO DA ME.** L'anteprima leggeva `?board=` con
`typeof window !== "undefined"` dentro il render. Stessa famiglia degli altri
due, trovato dalla prova in un minuto perche' conta gli errori JS.

**Verifica:** check EXIT=0 · unitari 1134/1134 (dieci nuovi) · prova in browser
verde, coi contatori che vanno 2→1 e 0→1 · migrazione v27 (tre tabelle nuove).

---

## 30 luglio 2026 — RELEASE 2026.07.30-59: l'accesso segue il pagamento

**Marco: «3 giorni di tolleranza e blocco morbido, procedi».** Il buco di ricavo
trovato stamattina e' chiuso.

**IL DIFETTO.** `checkIsActive` guardava solo la data di fine periodo; lo `status`
di Stripe lo salvavamo e non lo leggevamo mai. Ma su un rinnovo fallito Stripe
AVANZA comunque il periodo e mette `past_due`: ricevevamo la data nuova e
rispondevamo «attivo». Chi non pagava teneva il Pro per un periodo intero. Non si
vedeva perche' `BETA_OPEN_ACCESS` da' accesso a tutti — si sarebbe visto il
giorno della chiusura della beta, cioe' quando contava.

**TRE STATI.** attivo · in ritardo (apre, modifica e SCARICA quello che ha gia'
fatto, niente Pro ne' progetti nuovi) · scaduto. I tre giorni si contano da
`updatedAt`, che il webhook scrive SOLO quando lo stato cambia davvero: Stripe
ritenta per settimane e rinfrescare la data a ogni tentativo avrebbe reso la
tolleranza INFINITA, in silenzio.

**L'AVVISO.** `invoice.payment_failed` non era ascoltato da nessuna parte. Adesso
parte una mail che dice cosa CONTINUA a funzionare e porta dove si cambia la
carta (non ai prezzi), e c'e' un avviso in cima alla Dashboard.

**DUE DIFETTI MIEI, TROVATI DALLE PROVE.** `lib.ts` importava `@/db/schema` e da
oggi la legge anche il browser: quella riga trascinava drizzle nel pacchetto del
client e mandava la Dashboard intera nel riquadro d'errore. E la prova aveva dato
DUE VERDI su quella pagina rotta, perche' «non si vede l'avviso» e' vero anche
quando non si vede niente: adesso conta gli appigli (162 viva, 4 rotta). Il finto
era pure troppo largo — rispondeva `{data: []}` anche a `/api/quest`, che si
aspetta un oggetto, e rompeva quello che non stava provando.

**Verifica:** check EXIT=0 · unitari 1124/1124 (dodici nuovi) · prova in browser
verde · coerenza 181/181 (erano 177), quattro controlli nuovi e due controprovati.
Uno pescava il commento invece del codice — QUARTA volta — e adesso guarda
l'`import` a inizio riga.

---

## 30 luglio 2026 — RELEASE 2026.07.30-58: togliere un articolo, il #418 chiuso, l'attestato che si manda

**Marco: «fai i prossimi 3».** Le prime tre voci della coda appena riscritta.

**1 · UN ARTICOLO SI TOGLIE, SENZA CANCELLARE NIENTE.** Era il buco piu' stretto
della release 57: si pubblicava e si riscriveva, non si toglieva. `page_content`
e' versionata e la lettura prende la riga PIU' RECENTE per chiave, quindi una
DELETE butterebbe via la cronologia: si inserisce una LAPIDE, cioe' una riga che
dice «da qui in poi questo indirizzo non c'e' piu'». Ripubblicare lo stesso slug
lo riporta in vita da se'. Un articolo del SEME non si archivia e il pulsante
non c'e': sparirebbe finche' il database risponde e tornerebbe quando non
risponde — un pulsante che funziona solo quando tutto va bene e' peggio di un
pulsante assente.

**2 · IL #418 SOTTO CARICO: TROVATO, E LA MIA STRADA ERA SBAGLIATA.** Nella 57
avevo lasciato la voce aperta e scritto il prossimo passo: «riprodurlo in
sviluppo sotto carico artificiale». NON funziona — in sviluppo il difetto non
esiste (sei prove in parallelo, zero errori). Ha funzionato misurare in
PRODUZIONE: intercettare il documento HTML che il browser riceve, tenerlo da
parte e confrontarlo parola per parola col DOM idratato, su otto prove in
parallelo. Otto su otto, e la riga era `Jul 30, 06:59 AM` contro
`30 lug, 07:00`: `toLocaleString` nella scheda «riprendi» del Cockpit, che
dipende dal FUSO e dalla LINGUA — due cose che il server non conosce. A macchina
libera le due stringhe combaciano per caso; sotto carico il minuto cambia.

Curato come «2 ore fa» della 57, e il FILTRO E' STATO TOLTO: la prova torna a
contare tutti gli errori. Verificato con lo stesso carico che lo faceva uscire —
otto su otto puliti dove prima erano otto su otto rossi.

**3 · L'ATTESTATO SI MANDA: ADESSO HA UN'IMMAGINE.** Zero letture del database
(l'attestato e' firmato dentro il token). Un token manomesso non da' 404: da'
un'immagine che dice «non valido», perche' un 404 farebbe sembrare rotto il
nostro sito invece del link ricopiato male.

DUE STRADE SBAGLIATE, E LA SECONDA ERA UNA FALLA. Leggere i font con
`import.meta.url` non funziona dopo la compilazione, e NON da' errore: scatta il
ripiego e l'immagine esce col carattere predefinito. Me ne sono accorto solo
perche' il PNG pesava ESATTAMENTE gli stessi 32.750 byte. Il secondo tentativo
li scaricava dall'origine della richiesta: era una SSRF, perche' l'origine viene
dall'intestazione `Host` che la manda il client. Adesso si legge dal disco con
`outputFileTracingIncludes` in `next.config.mjs`. E il ripiego silenzioso e'
diventato controllabile: la rotta dichiara in un'intestazione quale carattere ha
usato, e la prova lo verifica.

**Verifica:** `npm run check` EXIT=0 · unitari 1112/1112 (otto nuovi) · tre prove
in browser verdi · coerenza roadmap 176/176 · staging 12/12.

---

## 30 luglio 2026 — RELEASE 2026.07.30-57: template col tuo brand, blog dal pannello, aree nell'admin

**Marco: «fai i prossimi 3».** Tre voci in coda da giorni. Due avevano un pezzo
che valeva piu' della funzione, e per strada e' saltato fuori un difetto che
c'era da prima e che nessuna prova guardava.

**1 · «PER IL TUO BRAND», E LA PAROLA SBAGLIATA ERA «FILTRATI».** La voce diceva
«i template **filtrati** per il tuo brand», e cosi' scritta non si poteva
soddisfare: filtrare vuol dire mostrare solo i modelli che *per caso* usano gia'
i tuoi colori, e su un catalogo di poche decine il risultato sarebbe quasi
sempre **nessuno** — una sezione vuota, cioe' peggio di una sezione assente. La
frase originale del Creative Cockpit era piu' giusta: «coi colori gia' dentro».
Non si sceglie fra i template: si **applica** il brand a quello che scegli.

Quarta volta in una settimana che il lavoro e' **collegare**: `extractPalette`,
`matchPalette` e `applyPalette` esistono dal 27/7 con quindici prove. L'unica
cosa nuova e' che la tavolozza e' quella del kit attivo, e che coi colori
viaggiano i caratteri. Il logo NON lo mette, ed e' dichiarato: sostituire un
colore e' reversibile, infilare un logo vuol dire comporre al posto di chi
disegna.

**2 · IL BLOG SI SCRIVE DAL PANNELLO, E IL SITO LO LEGGE.** La porta e' stata la
**prima** cosa, non l'ultima: `/blog`, `/blog/[slug]` e la **sitemap** leggono il
seme del modulo dati piu' gli articoli salvati, coi secondi che vincono a parita'
di indirizzo. Nessuna tabella nuova (un articolo e' una riga di `page_content`
con chiave `blog:<slug>`), quindi nessun pulsante da premere in produzione, e in
regalo arriva il versionamento. Lettura in cache con la sua etichetta e
invalidazione al salvataggio: senza cache si ripete il 26/7 di Neon, senza
invalidazione chi pubblica non vede niente per cinque minuti e ripubblica.
`lib/blog-sanitize.ts` ricostruisce ogni blocco pezzo per pezzo e **scarta**
quello che non riconosce, anche in **lettura**.

**3 · LA BARRA DELLE AREE, E L'ESTRAZIONE CHE VENIVA PRIMA.** La voce si apriva
con una misura: `admin/page.tsx` a 1055 righe contro un tetto di 1056. Prima si
estrae, poi si aggiunge: le tre sezioni-elenco sono uscite in `admin-lists.tsx`
senza cambiare una riga di JSX, e il tetto e' **sceso** con loro. Netto:
**−144 righe** con dentro sia l'editor del blog sia la barra. La ragione della
barra non e' l'ordine: e' che **un'area si puo' mandare per link**.

**LE DUE PROVE IN BROWSER, E PERCHE' NON BASTAVANO GLI UNITARI.** 26 prove
unitarie nuove (11 sul brand, 15 sul filtro degli articoli) non dicono niente su
cio' che conta: che premendo un pulsante succeda qualcosa. Quindi
`smoke-admin-aree.mjs` **conta le sezioni visibili** prima e dopo (non quale
voce e' accesa: e' l'errore della release 50) e `smoke-brand-template.mjs`
intercetta il JSON che parte e confronta **due esiti reali** — senza casella
rosso 2 / verde 0, con casella rosso 0 / verde 2. Se l'interruttore non facesse
niente i due sarebbero identici e la prova sarebbe rossa.

**IL DIFETTO TROVATO PER STRADA, E QUELLO CHE RESTA APERTO.**
`smoke-brand-template` conta gli errori JS e ne trovava DUE su una pagina che
nessuno sospettava. Il primo era vero e riguarda la Dashboard di tutti:
`formatDistanceToNow` legge l'orologio nell'istante del render, il server ne ha
uno e il browser un altro, e fra i due «meno di un minuto fa» diventa «circa un
minuto fa». Per React e' una pagina diversa: butta via l'HTML del server e
ridisegna — errore #418. Curato col sistema canonico, e da sola la pagina adesso
e' pulita (zero errori, misurati).

Il secondo NON l'ho identificato, e lo scrivo invece di dichiararlo chiuso:
compare SOLO SOTTO CARICO — cinque volte su cinque a macchina occupata, zero su
nove a macchina libera. Le due strade solite non hanno dato la risposta: il diff
HTML-server contro DOM-idratato pesca la barra laterale che si apre DOPO (falso
indizio), e la build di sviluppo riporta solo il `lang` dell'`<html>`, che e' un
disallineamento voluto e documentato per il WCAG. L'ipotesi in piedi — non
dimostrata, quindi non scritta come causa — e' che il dizionario i18n arrivi
mentre React sta ancora idratando. La prova ora ignora i #418/423/425 (non sono
guasti: React dice «ridisegno») e continua a contare gli errori veri, perche' un
rosso intermittente che parla d'altro si impara a ignorare. RESTA APERTO: per
chiuderlo serve riprodurlo in sviluppo sotto carico artificiale, l'unico modo
per avere il diff coi nomi dei componenti.

Il terzo errore, visibile prima, veniva dall'editor in cui la prova finiva dopo
la creazione: li' adesso si ferma sulla soglia.

**LA TRAPPOLA COSTATA TRE GIRI.** Per leggere il messaggio esteso di React ho
avviato `next dev` sulla 3200 mentre `next start` serviva la 3100: **condividono
`.next`**. Il server di produzione rispondeva `200` su ogni pagina e aveva
smesso di montare mezza Dashboard, e io cercavo il difetto in una prova che era
giusta. Sta nei gotcha di `CLAUDE.md`: se una suite comincia a fallire senza che
tu abbia toccato niente, chiediti chi altro ha scritto in `.next`.

**Verifica:** `tsc` pulito, `lint` pulito, budget rispettati (quello dell'admin
**sceso**), unitari **1104/1104**, le due prove nuove verdi in browser.

---

## 30 luglio 2026 — RELEASE 2026.07.30-56: multi-brand, avatar, CI parallela

**Marco: «fai anche i prossimi tre».**

**1 · MULTI-BRAND.** Il kit era uno per persona PER COSTRUZIONE: `userId` era la
chiave primaria. Non mancava il pulsante, mancava il posto dove mettere il
secondo. La **v26** e' l'operazione piu' delicata di tutto il file delle
migrazioni — se si applica a meta', la tabella resta senza chiave — quindi ogni
passo guarda il catalogo di Postgres prima di agire: si aggiunge `id` riempito
con lo `userId` (il kit di oggi resta lo STESSO oggetto, non un duplicato), si
sposta la chiave solo se non e' gia' spostata, si aggiunge l'indice su `userId`.

La decisione che conta e' `attivo`: con piu' kit, «i colori del brand» diventa
una domanda ambigua e «il primo che torna dal database» significa «uno a caso,
che cambia». Ordine dichiarato e provato: attivo → piu' recente → primo. E
cancellando l'attivo, il piu' recente viene PROMOSSO.

Chi ha un brand solo non si accorge di niente: il selettore compare da due kit
in su, `GET` torna in `data` il kit attivo, `PUT` senza `id` salva quello.
Controllo che non si vede ma serve: `PUT` con un `id` non tuo → **404**
(`userId` viene dalla sessione, `id` no).

**Confine dichiarato:** la voce diceva «piu' kit E i template filtrati per il tuo
brand». I kit ci sono, **il filtro sui template no** e non e' cominciato.

**2 · AVATAR FUORI DAL DATABASE (D4).** Era un data URL in `user.image`: 15-25 kB
letti a ogni accesso. E il 22/7 questo ha gia' rotto il sito — l'incidente 494
nasce da qui: immagine nel token, token nei cookie, cookie oltre il limite degli
header, TUTTO il sito a 494 per quell'utente. Allora si tolse l'immagine dal
token; la causa e' rimasta fino a oggi. Adesso il ritaglio passa da
`/api/upload` e nel database va solo l'indirizzo. Nessuna migrazione di dati.

Il rifiuto e' un rifiuto: niente ripiego sul data URL se il caricamento fallisce,
altrimenti il problema tornerebbe SOLO quando lo storage ha un guasto, cioe'
quando nessuno guarda.

**Un difetto mio trovato dalla prova in dieci secondi:** la prima versione faceva
`toDataURL()` + `fetch(dataUrl)`, e nel commento avevo scritto che «un data: non
tocca la CSP». FALSO — `connect-src` non ammette `data:`. Adesso `toBlob`.
Seconda volta in due giorni che la CSP mi smentisce un commento (la prima fu il
`blob:` della GIF).

**3 · CI IN JOB PARALLELI.** Dodici suite in fila: sedici minuti e mezzo. Adesso
`static-checks` e quattro job `browser` insieme. MISURATO a cose fatte: la prima
corsa parallela ha impiegato **8 minuti** contro i **16** della precedente —
esattamente la meta'. Tetto di `static-checks` sceso da 30 a 15.

Il pezzo che vale piu' della parallelizzazione e' quello che l'ha resa sicura:
l'elenco delle suite stava scritto DUE VOLTE (workflow + `staging.mjs`), e
spezzarlo in gruppi avrebbe trasformato la duplicazione in una macchina per
perdere pezzi — **una suite che non sta in nessun gruppo non gira, e non girando
non fallisce**. Stessa famiglia dei diciannove file del 27/7. Unica definizione:
`e2e/suite-groups.mjs`, letta da staging e CI. `test:suite-groups` (dentro
`npm run check`) verifica sei cose; controprova fatta togliendo `test:seo` da un
gruppo: rosso, e lo nomina.

Gruppi divisi per DURATA MISURATA, non alfabeticamente: il tempo della CI e'
quello del gruppo piu' lento.

`npm run check` EXIT=0, staging verde su dodici suite (che continua a eseguirle
in fila: li' serve la corsa completa, non la velocita').

---

## 30 luglio 2026 — RELEASE 2026.07.30-55: i primi tre della coda, chiusi

**Marco: «fai i punti 1, 2 e 3 della lista autonoma».**

**1 · IL PULSANTE CHE CORREGGE.** Il Controllo qualita' misura dal 28/7 e
taceva. La parte difficile non e' correggere: e' decidere cosa NON correggere.
Si correggono **margini** (c'e' una posizione giusta sola: dentro) e
**risoluzione** (l'immagine torna alla sua misura vera, col centro fermo). NON
si toccano testo (ingrandirlo cambia gli andare a capo e puo' far uscire il
blocco: si correggerebbe un difetto creandone un altro), contrasto (scegliere un
colore al posto di chi disegna e' gusto travestito da correzione), tavolozza
(quale tinta si toglie?) e brand (ricolorare il disegno di qualcun altro). Le
quattro esclusioni NON sono lavoro rimandato: sono il confine, scritto in
`features/quality/design-fix.ts`, e c'e' una prova che lo fissa.

Tre dettagli che valgono piu' del codice: **prima la scala, poi la posizione**
(un'immagine riportata alla sua misura e' piu' piccola e potrebbe essere gia'
rientrata); il **centro resta fermo** (una che si rimpicciolisce saltando in alto
a sinistra sembra un guasto); cio' che e' **piu' largo del foglio** si conta e si
dice, non si finge risolto.

**Un solo passo di annulla**, e non passa da `editor.save()` — che `Editor` non
espone: si emette UNA volta `object:modified`, che la cronologia gia' ascolta.
Sta nella barra Ctrl+K e non in un pannello nuovo: il pacchetto iniziale
dell'editor e' a 396 kB su 420. Unitari 19/19, browser 11/11 — e il controllo che
vale piu' degli altri e' «quello che era a posto non si e' mosso di un pixel».

**2 · INDICARE L'OGGETTO COL DITO (2i, ultimo passo).** Il caso di Marco non si
risolveva coi due passi del 29/7, e il motivo va ricordato: quelli separano una
matte, e su un paesaggio senza primo piano saliente **BiRefNet non produce
nessuna matte**. Non c'era niente da separare meglio: doveva scegliere la
persona. Costo zero byte, e i pezzi c'erano tutti — `magicWandSelect` per la
maschera, `sheetPointToSourcePixel` per il punto, `inpaintMasked` per lo sfondo,
`replaceWithDecomposition` per i livelli. **Quarta volta in tre giorni che il
lavoro e' collegare.**

Due guardie: sotto lo 0,3% e' rumore, sopra il 90% si e' toccato lo sfondo e
«staccare l'oggetto» svuoterebbe la foto. Si rifiuta dicendo QUALE dei due.

**Un difetto vero trovato dalla prova:** la prima versione ritagliava il PNG sul
riquadro della selezione, e a valle `replaceWithDecomposition` gli applicava la
geometria dell'immagine intera — quindi un 60x60 veniva STIRATO a 200x200 e
l'oggetto compariva tre volte piu' grande. Restando a piena misura combacia. La
prova lo ha visto perche' misura i PIXEL, non i livelli.

**3 · EXPORT GIF.** `src/lib/gif-encoder.ts`, LZW e 256 colori scritti da zero,
**zero dipendenze**: `gif.js` e' MIT ma porta un worker e decine di kB. Tre
decisioni per l'apribilita': tavolozza LOCALE per fotogramma (una globale sola
darebbe bandeggio), **anche** una globale che a noi e' inutile (alcuni lettori
vecchi rifiutano un GIF senza), ritardo MAI zero (0 = «il piu' veloce possibile»,
e i browser lo reinterpretano a 10).

La cattura NON registra in tempo reale: lo stato si chiede a istanti calcolati,
quindi la GIF esce identica su qualunque macchina. Misure dichiarate: 10 fps,
lato lungo 480, cento fotogrammi.

**La verifica e' la parte migliore:** le prove unitarie contengono un
DECODIFICATORE LZW scritto per l'occasione, e il giro completo torna anche su
20.000 byte casuali (dizionario a 4096 che si azzera). Nel browser: **Chrome
decodifica** il file — 4113 byte, 8 fotogrammi, 200x118.

**E un budget ha fatto il suo lavoro:** la disabilitazione ESLint che avevo
aggiunto ha sforato il tetto (47 su 46). Tolta spostando una costante fuori dal
componente, non alzando il tetto.

`tsc` pulito, lint pulito, unitari 1060/1060.

**E LA COSA PIU' GRAVE L'HA TROVATA LO STAGING, NON IO: l'audit SEO mentiva.**
Lo staging e' finito con una suite rossa — `test:seo`, ECONNREFUSED sulla 3000 —
e la causa e' la **voce 2h rimasta aperta sull'ultima suite**. La 2h (rel. 45) ha
fatto leggere `BASE_URL` a 106 prove; `test:seo` e' rimasta fuori perche' il suo
indirizzo stava scritto DENTRO LO SCRIPT NPM (`seo-audit.mjs
http://localhost:3000 --gate`). Su `PORT=3100` interrogava la 3000.

E per due giorni ha risposto «34 pagine, zero problemi» perche' sulla 3000 c'era
un `next start` AVANZATO da una corsa precedente: undici suite provavano la build
nuova sulla 3100 e l'audit ne provava un'altra altrove. E' il «verde falso» che
la 2h temeva, dall'unica porta rimasta aperta. Oggi la 3000 era libera, quindi ha
smesso di mentire.

**Cosa fa alle affermazioni delle rel. 53 e 54:** «audit SEO su 34 pagine, /blog
dentro» aveva il numero giusto ma la macchina sbagliata. Rifatto sulla porta
giusta: 34/34, zero problemi. La sostanza tiene, la verifica no.

Chiuso da due lati: l'indirizzo arriva da `BASE_URL` (che `staging.mjs` gia'
passava e che ora la CI dichiara), e col cancello acceso il ripiego e'
`localhost:3000` e NON il sito live — togliendo l'URL dallo script avevo creato
il rischio opposto. Due controlli nuovi nel gate (157).

---

## 29 luglio 2026 — RELEASE 2026.07.29-54: «pagine ingannevoli» (SICUREZZA)

**Marco ha mandato lo screenshot di Search Console: «1 problema rilevato —
Pagine ingannevoli». Non e' SEO: finche' e' attivo, Chrome mostra
l'interstiziale rosso a chi apre il sito.**

**La causa piu' probabile, trovata leggendo il codice.** Il 29/7 (rel. 47) i
file caricati hanno smesso di passare da UploadThing e hanno iniziato a essere
serviti DAL NOSTRO DOMINIO (`/api/files/...`). Scelta giusta e necessaria —
l'editor legge le immagini con `crossOrigin` e da un dominio senza CORS
fallivano in silenzio — con una conseguenza che non era scritta da nessuna
parte: **da quel momento un file caricato da un utente e' una pagina di
www.immaginia.com**. E fra i tipi accettati c'era `image/svg+xml`.

Un SVG e' XML: puo' contenere `<script>` e `<foreignObject>` con dentro HTML.
Aperto direttamente il browser lo ESEGUE, e la CSP globale del sito ha
`script-src 'self' 'unsafe-inline'` — quello script viene dalla nostra origine,
quindi e' autorizzato. Chiunque avesse un account poteva pubblicare una finta
pagina di accesso col nostro dominio nella barra.

**Onesta': non posso dimostrare che sia questa la pagina che Google ha visto.**
Il rapporto dice «URL di esempio: N/D» e non ho accesso ne' a Search Console
ne' al database di produzione. E' un buco vero, aperto oggi, che produce
esattamente quel tipo di pagina — e adesso e' chiuso.

**Due strati, perche' uno solo non basta:**
1. `image/svg+xml` esce dai tipi accettati in `api/upload`. Non e' una funzione
   tolta: l'editor importa gli SVG LEGGENDOLI SUL COMPUTER
   (`input.accept=".svg"` → `loadSVGFromString`), e non passa mai da li'.
   Verificato prima di toglierlo;
2. ogni risposta di `/api/files` porta una CSP propria — `default-src 'none';
   sandbox` — perche' il primo strato non tocca cio' che e' GIA' nel bucket.
   Due CSP si applicano entrambe e vince la piu' restrittiva; `sandbox` senza
   `allow-same-origin` mette il documento in un'origine opaca.
Piu' `nosniff` esplicito e `Content-Disposition: attachment` SOLO per cio' che
non sappiamo mostrare: un `attachment` su un PNG farebbe sparire le foto dai
disegni, e una difesa non deve costare la funzione.

`tests/file-headers.test.ts` 7/7, e prova le due direzioni. Tre controlli nuovi
nel gate (148).

**Serve Marco:** dopo il deploy, «RICHIEDI ESAME» in Search Console. E se
Google rifiuta, l'URL di esempio che dara' e' l'unica cosa che trasforma questa
diagnosi in una certezza.

---

## 29 luglio 2026 — RELEASE 2026.07.29-53: il ramo rosso, il blog senza porta, l'ultimo accesso

**Quattro cose, e tre erano difetti di ONESTA' del progetto, non del prodotto.**

**1 · `main` era ROSSO da CINQUE COMMIT.** Dalle 13:47 in poi ogni push
falliva: release 50, 51, 52, e i due commit della voce 2i. Ognuna aveva
scritto «verifica» sotto di se', e ognuna diceva il vero — aveva eseguito **la
propria suite nuova**. Il ramo intero non lo guardava nessuno. E' lo stesso
problema che la release 49 aveva chiuso due giorni prima («main era rosso da
un'ora»): la lezione era scritta, e una lezione scritta non e' un controllo.

Tre prove rotte, **nessuna per un difetto del prodotto**, tutte per lo stesso
motivo — dipendevano da dati che qualcun altro ha cambiato:
· `test-dashboard-organization` dava per scontato che «Post saldi estate»
  partisse SENZA stella. La release 50 gli ha messo `starred: true` (serviva
  alla vista «Preferiti», fino ad allora finta): il clic TOGLIEVA la stella;
· `test-social` usava `.first()` e `.nth(1)` con accanto il commento che
  diceva quali progetti fossero. La release 50 ha introdotto le SEZIONI: le
  schede si raggruppano, la prima del DOM non e' piu' la piu' recente. Un
  commento che dice quale scheda si sta usando non e' un controllo;
· `test-real-poster` pretendeva al massimo DUE immagini (sfondo + un
  soggetto). La voce 2i separa le macchie in livelli distinti: su quel poster
  ne escono quattro. E il messaggio d'errore diceva «soggetto scartato dalla
  guardia» — una diagnosi inventata che con cinque livelli non c'entrava
  niente. Una prova che fallisce dando la causa sbagliata costa piu' di una
  che tace.

Le correzioni tolgono le ipotesi invece di alzare i limiti: si chiama il
progetto **per nome**, si **legge** lo stato iniziale e si verifica la
transizione, e il poster controlla la regola nuova (mai zero, uno solo sfondo,
i livelli nominati come impone la 2i, nove come massimo).

**2 · Il blog era in produzione e non lo sapeva nessuno.** `/blog` e
`/blog/[slug]` consegnati il 29/7 — 633 righe, un articolo vero, canonical e
OpenGraph giusti, in sitemap (e l'audit SEO infatti li promuove, 34/34). E
poi: **nessuna pagina del sito li collegava** (quarta volta in questo progetto,
dopo bacchetta magica, pagine-strumento e menu dei social), **nessuna roadmap
li nominava** — il commit del blog e' l'unico degli ultimi venticinque a non
aver toccato NESSUN documento — e **nessuna prova nel browser**. Adesso: link
nel footer della home e delle pagine-strumento, `e2e/smoke-blog.mjs` che
**parte dalla home e cerca la porta**, e il blog scritto in tutte e cinque le
code.

**3 · Una prova che diceva di confrontare, e non confrontava.**
`tests/blog.test.ts` aveva un controllo chiamato «le misure dei social
nell'articolo coincidono con quelle del prodotto» che non importava nemmeno
`social-formats.ts`: cercava sei stringhe scritte a mano. Cambiando una misura
nel prodotto restava verde. Adesso legge le misure dell'articolo e le cerca in
`RETI_SOCIAL`, senza creare una terza copia dei numeri. Controprova fatta:
rimettendo 820x312 diventa rossa e nomina la riga.

**4 · Ultimo accesso (richiesta di Marco).** Migrazione v25: `lastSeenAt` su
`"user"`, FUORI dallo schema drizzle come impone la regola. NULL per le righe
esistenti — `now()` come default direbbe che sono passati tutti oggi, cioe' un
numero inventato al posto di «non lo sappiamo». Si scrive **una volta ogni sei
ore per persona** (`lib/server/last-seen.ts`): a ogni richiesta sarebbe la
forma esatta che il 26/7 ha esaurito Neon. Nel callback della sessione e non al
login, perche' chi resta collegato per giorni non fa piu' un accesso. Colonna
«Ultimo accesso» nel pannello con TRE stati: una data, «Mai» (migrato e mai
tornato: e' un fatto), «—» (migrazione non eseguita: non sappiamo).
🔑 **Serve un clic di Marco**: «Esegui la migrazione» in /admin.

**5 · Due controlli che non vanno riscritti a ogni release.** Il gate era
124/124 verde mentre succedeva tutto quanto sopra. I nuovi si DERIVANO dai
file: ogni rotta pubblica della sitemap dev'essere collegata da una pagina del
sito (15 su 15 oggi; col blog orfano sarebbe stato rosso), e il blog dev'essere
nominato nelle cinque code. Piu' tre al contrario per le voci chiuse rimaste
aperte. Coerenza 144/144.

---

## 29 luglio 2026 — RELEASE 2026.07.29-52: il Cestino non ci portava, e il logo era doppio

**Due segnalazioni di Marco, due difetti gia' visti in questo progetto.**

Il **Cestino** era `href="/dashboard"`: dalla Dashboard — e ci si e' sempre,
perche' e' da li' che si preme — portava dove si era gia'. Identico al «+»
della testata (voce 2b). Il cestino ESISTE ed e' pieno: e' il filtro
`tab: "trash"`, raggiungibile solo aprendo il menu «Filtra». Ora la voce porta
a `?cestino=1`, letto in un EFFETTO e non durante il render (sul server
`window` non esiste, e leggerlo li' darebbe due HTML diversi).

Il **logo era doppio** su desktop: la testata disegnava `Spark` E `Wordmark`,
ma il Wordmark contiene gia' la sua stella. Stesso difetto della release 37
rientrato da un'altra porta: allora erano due loghi in due contenitori, adesso
un logo dentro un logo. Ora si escludono per larghezza.

Le due prove nuove CONTANO invece di verificare che ci sia: «il logo c'e'» era
vero anche con due stelle, e «la voce Cestino esiste» era vero anche quando non
portava da nessuna parte.

---

## 29 luglio 2026 — IL BLOG: /blog con contenuti strutturati e il primo articolo

**Consegnato il 29/7 e rimasto fuori da ogni documento fino alla release 53:
questa voce e' scritta dopo, ed e' bene che si veda.**

Il changelog racconta le FUNZIONI, e nessuno cerca su Google «anteprime dei
livelli corrette». Cercano «che misura ha una storia Instagram». Il blog
risponde a quelle domande, e chi arriva per la risposta resta per l'editor.

**Gli articoli NON stanno nel database**, e le tre ragioni sono scritte in
`src/lib/blog.ts`: niente markup libero salvato nel DB (regola del progetto),
un articolo e' contenuto STRUTTURATO e non un blocco di testo (quindi uno
sbagliato non compila), e zero letture del database per una pagina pubblica —
che e' il modo esatto in cui il 26/7 e' finita la quota Neon.

**La lingua sta sull'articolo, non nel sistema**: `lang` e' una stringa BCP-47
qualunque, perche' l'interfaccia parla 32 lingue tutte europee e il blog dovra'
andare oltre.

Primo articolo: le misure dei social 2026, con le tabelle rete per rete. In
sitemap dal primo giorno — la lezione del 27/7 (l'audit SEO legge quella lista)
applicata bene.

---

## 29 luglio 2026 — RELEASE 2026.07.29-51: «Post social» chiede dove pubblichi

**Richiesta di Marco, chiusa. E il lavoro era COLLEGARE, non costruire.**

Le misure per rete c'erano dal 29/7 (voce 2k), ma vivevano dentro
`NewDesignDialog`, che si apriva da `banner.tsx` — **un componente non montato
in nessuna pagina**. Il menu si poteva aprire solo da DENTRO l'editor, cioe' solo
dopo aver gia' scelto una misura. Terza volta in questo progetto (bacchetta
magica rel. 19, pagine-strumento rel. 25). `banner.tsx` **cancellato**: un file
che sembra una porta e non lo e' fa credere che la funzione sia raggiungibile.

**Una sorgente sola:** l'elenco e' passato in `src/lib/social-formats.ts` e il
dialogo completo lo importa. Due elenchi delle stesse proporzioni vorrebbero
dire aggiornarne uno solo il giorno che Instagram cambia una misura — e una
misura sbagliata NON da' errore: si scopre a pubblicazione fatta. Le misure non
sono state reinventate, sono state spostate.

**Tre scelte per il pubblico dichiarato** (ragazzini, telefono): la forma
disegnata a proporzione vera (un rettangolo alto dice «verticale» a chi non sa
cosa voglia dire 1080×1920); il nome della rete come titolo del gruppo, perche'
si scorre cercando «TikTok»; bersagli grandi, e la prova gira a **390px**.

**L'ordine delle reti non e' alfabetico** ed e' deliberato: Instagram e TikTok in
cima, LinkedIn in fondo. Alfabetico metterebbe Facebook davanti a Instagram:
corretto per un computer, sbagliato per la mano che scorre.

**Un difetto l'ha trovato uno SCREENSHOT, non la prova.** La barra di
navigazione in basso era `z-[70]`, il menu `z-[60]`: copriva l'ultima riga —
«Miniatura» e «Banner» tagliate a meta'. La prova era verde e non mentiva: il
menu c'era, le reti c'erano, scorreva. Nessuna delle tre e' falsa con mezza riga
coperta. Portato a `z-[80]` e aggiunto `elementFromPoint`, la tecnica di
«Specchia» (rel. 47).

**E la prima versione di quel controllo era cieca:** guardava il CENTRO del
bottone, mentre la barra ne copre il FONDO — l'etichetta e la misura. L'ha
smascherata la controprova (zero coperti anche col difetto rimesso). Adesso
guarda tre punti e trova esattamente i due bottoni della foto. Da ricordare:
**una controprova che non fallisce non ha ancora provato niente.**

**La prova segue il PULSANTE**, non l'esistenza del componente: verifica che
prima del clic il menu non ci sia e dopo si'. Un controllo sull'esistenza
sarebbe stato verde anche quando il menu era irraggiungibile — cioe' per tutto
il tempo in cui il difetto c'era. 12/12 a 390px.

---

## 29 luglio 2026 — RELEASE 2026.07.29-50: le cinque viste non filtravano niente

**Doveva essere «aggiungere le sezioni». Guardando il codice per farlo, le VISTE
— dichiarate fatte il 27/7 — erano decorative.**

`view2` dichiarato, messo in stato, passato al componente, usato UNA volta per
colorare la linguetta attiva, riscritto al clic. Mai letto da un filtro.
Verificato per esaurimento: undici occorrenze in tutto il repository, nessuna e'
un filtro. Premendo «Pubblicati» il bottone si accendeva e l'elenco restava
identico.

**Peggio di una funzione mancante:** il comando c'e', si vede, si preme e
RISPONDE. Chi lo usa non puo' accorgersi che non e' successo niente, perche'
qualcosa e' successo. Famiglia della bacchetta magica, ma quella non aveva
nemmeno il pulsante.

**Fatto:** le cinque viste filtrano (finestra «Recenti» a **sette** giorni, non
trenta — altrimenti e' un sinonimo di «Tutti»); rotta `/api/team/shared-with-me`
+ `useSharedWithMe` per il dato che mancava a «Condivisi» (`project_member`
c'era dal 25/7 e nessuno lo chiedeva); le **sezioni** in «Tutti», coi titoli che
riusano le chiavi delle linguette — zero traduzioni nuove; e lo stato «vista
vuota ma i progetti ci sono», che prima non poteva esistere.

**Da ricordare — il difetto l'ha trovato la prova, non io:** i dati di
`/dev/dashboard-preview` non avevano NESSUN progetto attivo piu' vecchio di
sette giorni, ne' preferiti, ne' condivisi. Su quei dati la prova sarebbe stata
verde **anche con la vista rotta**. Un'anteprima che contiene solo il caso
facile rende verdi delle prove che non provano niente — ed e' la stessa lezione
del 28/7 sulla sezione template, ripagata su un'altra superficie.

**E la prova non guarda la linguetta accesa: conta le schede.** Un controllo
sullo stato attivo sarebbe stato verde per tutti i due giorni in cui il difetto
c'era. `{all:7, recent:6, starred:1, shared:1, published:1}`; prima 7 cinque
volte.

---

## 29 luglio 2026 — RELEASE 2026.07.29-49: il ramo rosso, e le code che raccontavano il passato

**Prima di tutto il resto: `main` era ROSSO.**

> ⚠️ **E qui ho corretto una riga di questo diario che è FALSA.** La voce della
> release 48, qui sotto, dice «finché è rossa Vercel non pubblica». L'ho
> ripetuta per un'ora senza verificarla. **È sbagliata:**
> `gh api repos/.../commits/2e95898/status` risponde `Vercel=success` sul commit
> il cui Quality è **fallito**, e lo stesso vale per `ac3a0c1`, `357c3ff` e
> `f96fbff`. Il commit di oggi è andato live in **due minuti**, con Quality
> ancora in corso. **Vercel costruisce a ogni push, indipendentemente da GitHub
> Actions.**
>
> Quindi le correzioni della 48 **erano online**. Il rosso resta grave per
> un'altra ragione — si pubblica senza rete, e un rosso che resta insegna a non
> guardarlo — ma non per quella scritta.
>
> Da ricordare: **una riga letta in un documento del progetto non è una
> misura.** Bastava un comando, e non l'ho dato prima di riscriverla.

Falliva `smoke-upload-guard` («un caricamento fallito non resta muto»), due
tentativi su due. Il prodotto l'errore lo dice in tutte e 32 le lingue: era la
**prova** a cercare «riprova» per dieci secondi e «again» solo dopo. Su CI, che
parla inglese, i dieci secondi finivano a vuoto e l'avviso — misurato: **4,2
secondi di vita** — era già sparito. Verde sulla macchina di chi l'ha scritta,
rosso ovunque altro.

**Terza volta** che una parola tradotta rende rosso un ramo verde
(`aria-label="menu"`, «senza titolo», e adesso questa). La regola è già in
CLAUDE.md e l'ho ripagata lo stesso: lì l'aggancio era a un attributo, qui al
contenuto, e non l'ho riconosciuta come la stessa famiglia. Ora si aspetta
l'avviso per **tipo** (`data-type="error"`), che non si traduce.

**Sotto il primo difetto ce n'era un secondo, che si vedeva solo togliendo il
primo.** Corretta la prova, la corsa e' arrivata piu' in la' ed e' stata
**ANNULLATA dal `timeout-minutes: 15`** dentro `test:e2e:a11y` — non fallita:
tagliata, con tutto verde fino a li'. Il tetto era stato scelto quando le suite
erano meno; da allora ne sono state aggiunte sei e nessuno ha rimisurato il
budget. Il difetto della prova lo teneva nascosto, perche' la corsa moriva
prima. Portato a 30 minuti, con scritto nel workflow che **non e' la soluzione
giusta**: quella e' spezzare il job in job paralleli (stessi minuti fatturati,
un terzo dell'attesa), e tocca anche `scripts/staging.mjs`. In coda.

**E un terzo difetto l'ho introdotto io, nello stesso commit in cui scrivevo la
lezione.** Il controllo nuovo che doveva impedire il ritorno della frase falsa
su Vercel **era rosso solo in CI**: cercava una frase che ATTRAVERSA un a capo
(`…continua a non\nfunzionare…`). Su Windows i file hanno CRLF, quindi non la
trovava e passava; su Linux hanno LF, la trovava, e falliva. `npm run check` in
locale EXIT=0, in CI 122/123. **Verde sulla macchina di chi l'ha scritto, rosso
ovunque altro** — la stessa identica frase con cui avevo descritto il difetto
della prova del caricamento, due paragrafi sopra.

**Un a capo non e' un carattere del testo**: e' una convenzione di sistema
operativo, e dove va a capo una frase in un documento e' un caso — basta
riscrivere un paragrafo e un controllo cosi' cambia esito da solo.

Corretto due volte. La regola era sbagliata in partenza: non volevo vietare la
frase, che **resta barrata** perche' spiega da dove nasceva l'errore; deve solo
non comparire mai SENZA barratura. Ora si **conta**, su una riga sola. E la
regola «un controllo non cerca mai attraverso un a capo» e' diventata
automatica: il gate legge il proprio sorgente e boccia ogni `.includes()` con un
`\n` dentro, guardando le righe di codice e non i commenti. Controprova su sei
casi — pesca i due difetti veri (compresa la riga esatta che ha fatto rossa la
CI) e non tocca i quattro sani.

**Da ricordare, perche' e' il vero costo della giornata:** ho dichiarato
verificato un lavoro con `npm run check` verde in locale, e non lo era. La
verifica locale su Windows **non riproduce il checkout di Linux**: fine riga
diverse, lingua diversa. Sono due differenze note, e mi hanno fregato tutte e
due nello stesso giorno.

**ESITO: CI verde per intero** (corsa `30453728125`, 16m28s, dodici suite piu'
l'audit SEO, zero rossi). `main` era rosso dalle 11:30.

**E una terza stima mia, corretta dalla misura:** avevo scritto che al job
servivano «~22 minuti». Ne servono **16 e 28 secondi**. Le ultime sei suite
costano **novanta secondi in tutto**, non sei minuti. Quindi il tetto dei 15 non
era largamente insufficiente: era mancato **per un minuto e mezzo** — ed e'
esattamente il motivo per cui nessuno se n'era accorto, fino a ieri ci stava
dentro.

**Due cose imparate scrivendo la correzione**, entrambe per misura:
· la controprova in `en-US`, `it-IT` e `de-DE` è l'unica che dimostra qualcosa —
  in italiano sarebbe stata verde anche la logica vecchia;
· l'avviso del controllo precedente (foto da 17 MB) è **anche lui**
  `data-type="error"`: cercarlo subito avrebbe dato un verde per il motivo
  sbagliato. Adesso si aspetta che sparisca prima di provocare il nuovo.

---

**La seconda lezione: le note di release si aggiornano da sole, perché si
scrivono quando il lavoro è fresco. Le code no — stanno in fondo, e nessuno le
rilegge.**

Rilettura integrale di ROADMAP.md, CONTINUA.md, STATO.html e roadmap pubblica.
Il codice è sano (`npm run check` EXIT=0, coerenza 102/102 prima delle
aggiunte). Il difetto era nei **documenti**, e proprio nella parte che si legge
per decidere cosa fare dopo.

**Contato, non stimato:** roadmap pubblica **6 voci su 14** in «Nuovi requisiti
registrati» promettevano lavoro già consegnato, più **4 su 11** nella coda
autonoma; ROADMAP.md **10 righe su 37** nella tabella canonica (più 3 date per
aperte quando ne restava solo un pezzo); STATO.html **5 su 12**;
`ANALISI-CONCORRENZA-2026-07.md` **9 voci su 12** (dove la riga sul Brand Kit
ha fatto ✅ → ⬜ → ✅ in tre giorni, e la terza volta è quella vera);
`CONDIVIDERE-CON-CHATGPT.md` **5 su 6** sotto il titolo «Cosa manca
DAVVERO». Fra le sei della pubblica: il limite a 16 MB sulle foto, il messaggio
d'errore del caricamento, le tre correzioni del telefono, lo sfondo senza
fantasmi, Ctrl+K e le campagne, il motore del Controllo qualità. Tutte
consegnate fra il 27 e il 29 luglio.

**Perché nessun gate se n'è accorto.** `check-roadmap-consistency` controlla che
la versione sia identica in otto documenti e che certe stringhe **congelate**
esistano (o non esistano). Le stringhe si scrivono a mano, una release per
volta, e le release 45-48 non ne avevano nessuna: le loro chiusure non potevano
contraddire niente. Un gate costruito così protegge il passato, non il presente
— stessa famiglia dell'audit SEO che leggeva la sitemap invece delle rotte.

**Il rimedio, oltre a riscrivere le code:** ventidue controlli nuovi (102 →
**124**), di cui **otto al contrario** — la coda pubblica non può contenere le
frasi delle cose appena consegnate. Un controllo che dice «questa riga NON deve
esserci» è l'unico che si accorge di una promessa diventata bugia. Più uno che
confronta la **data** stampata sulla roadmap pubblica con quella di ROADMAP.md:
era ferma di due giorni, perché la versione è una costante controllata e la
data scritta accanto era testo libero.

**Un dettaglio da ricordare sui controlli al contrario:** la prima versione
vietava i *nomi delle funzioni* («penna Bézier, maschere sui livelli…») e
diventava rossa sul riquadro che **spiega l'errore** — per farla passare avrei
dovuto cancellare la spiegazione insieme al difetto. Si vieta la riga
d'apertura dell'elenco vecchio, non le parole che servono a raccontarlo. Stessa
trappola già pagata due volte con `aria-label="menu"`.

**Le voci chiuse non sono state cancellate**: portano la release che le ha
chiuse. Cancellarle avrebbe tolto la data, e senza data una chiusura non si
verifica — si crede.

**Quello che resta aperto davvero** (e non era ovvio prima di contarlo): le
sezioni dell'elenco progetti, i Livelli Magici su più oggetti, l'export GIF, il
multi-brand, gli avatar fuori dal database, la correzione automatica del
Controllo qualità, MUSA V2, moderazione, rate-limit distribuito, editoriale e
RTL/CJK, voto sulla roadmap, SDK plugin, workflow n8n. Dodici blocchi miei, e
cinque cose che dipendono da Marco.

---

## 29 luglio 2026 (notte) — RELEASE 2026.07.29-48: quattro guasti, una causa sola

**La lezione: quando tre segnalazioni diverse arrivano nello stesso giorno,
conviene chiedersi se non siano la stessa.**

Anteprime dei livelli, «Adatta il riquadro», miniature delle pagine: tutte e tre
leggono i pixel, e il browser lo vieta se sul foglio c'e' UNA sola immagine di
un altro dominio senza permesso. Ho inseguito i tre sintomi separatamente per
mezza giornata prima di vedere il meccanismo.

Dove i pixel non servono davvero (livelli, effetti) si evita di leggerli; dove
servono (ritaglio) si passa dal server, che quella regola non ce l'ha.

**Tre errori miei in questo blocco**, tutti annotati perche' si ripetono:
· il server rifiutava le immagini DEI NOSTRI UTENTI — la lista dei domini
  consentiti conosceva solo le CDN di foto libere, e il messaggio diceva
  «controlla la connessione» mentre la connessione stava benissimo;
· un segno invertito nel giro dal server faceva SPOSTARE l'immagine: la stessa
  formula scritta due volte, e la seconda scritta male;
· una deroga ESLint di troppo (47/46): pareggiata togliendo una ripetizione,
  non alzando il tetto.

**E la CI rossa non era rumore:** sei prove del giorno prima non erano citate in
nessuna suite. ~~Finche' e' rossa Vercel non pubblica — quindi «continua a non
funzionare» era vero due volte.~~ ⚠️ **CORRETTO il 29/7 (rel. 49): questa frase
e' FALSA.** Misurato con `gh api repos/.../commits/<sha>/status`: Vercel
risponde `success` anche sui commit con Quality rosso. **Vercel costruisce a
ogni push, indipendentemente da GitHub Actions.** Il rosso resta grave perche'
si pubblica senza rete, non perche' fermi la pubblicazione — e «continua a non
funzionare», se e' stato detto, va spiegato con altro.

---

## 29 luglio 2026 (sera tardi) — RELEASE 2026.07.29-47: un megabyte, e tre difetti che vedevo solo io

**La lezione della giornata, di nuovo: una prova verde non dimostra che una
persona ci arrivi.**

· **«Specchia»** — segnalato TRE volte da Marco, e tre volte avevo risposto
  «funziona» portando prove verdi. Il menu si apriva davvero, ma la barra aveva
  `overflow-x-auto`, che RITAGLIA i discendenti: invisibile e non cliccabile.
  Playwright ci arrivava perche' SCORRE il contenitore — un dito no. Ora la
  prova chiede al browser chi c'e' in quel punto, e la controprova (difetto
  rimesso a runtime) risponde «coperto da CANVAS».
· **Il caricamento foto** — 476 KB contro 16 MB: era UploadThing. Spostato sul
  nostro spazio. Poi non compariva ancora niente, «neanche nei livelli»: quel
  dettaglio E' la diagnosi — se l'oggetto non nasce, il file non e' stato
  LETTO. `crossOrigin` + dominio senza CORS = fallimento silenzioso. Ora i file
  si servono dal nostro dominio.
· **La guardia anti-perdita** che avevo scritto il 28/7 bloccava OGNI
  salvataggio successivo al primo errore: il progetto diventava di sola
  lettura. Ora rimette l'immagine persa invece di rifiutare.
· **Scelta B di Marco**: Fabric dopo l'interfaccia. 1 391 328 -> 395 300 byte.
· **«Adatta il riquadro»** e **2k** (formati per social).

**Da ricordare:** ho consegnato due volte dicendo «fatto» cose fatte a meta' —
la voce nel menu Importa (funzione scritta, pulsante mai aggiunto) e il pulsante
che taceva quando non aveva niente da stringere. Verificare nel browser cio' che
si dichiara, non il fatto che il codice esista.

---

## 29 luglio 2026 (sera) — RELEASE 2026.07.29-46: il blocco 1b e' chiuso

· **Ctrl+K che esegue**: 13 comandi, ZERO chiavi di traduzione nuove (si riusano
  quelle dei pulsanti). Prima versione: elenco e finestra montati sempre, +1465
  byte per chi non lo usa. Rifatto: nel pacchetto iniziale resta solo l'ascolto
  del tasto.
· **I 477 byte residui sono stati PAGATI**, non condonati: estratta
  l'importazione SVG/PSD a caricamento differito. Risultato 1 394 916 B, piu'
  leggero di prima della funzione nuova. Tetto sceso a 1 395 100.
· **Campagne multi-formato**: quattro file da un disegno. Il ripristino della
  misura sta in un `finally` — se restasse in formato storia, l'utente si
  ritroverebbe il lavoro deformato, cioe' un danno peggiore del non avere la
  funzione. Il test lo verifica come controllo principale.
· **2d**: il caricamento foto non era rotto, RIFIUTAVA in silenzio. Limite a 16
  MB, messaggio col peso reale, controllo prima di spedire. Nel test il
  controllo «non l'ha spedita» conta i BYTE, non le richieste: UploadThing
  chiama il proprio endpoint anche solo per configurarsi, e contare le richieste
  dava un rosso per il motivo sbagliato.

**Resta aperto:** 1g (serve il PNG del mockup da Marco), 2f (servono le
repository della musica), gli ambienti separati stage/produzione (decisione sua)
e l'alleggerimento di Fabric (676 KB: cambia la prima cosa che si vede aprendo
un progetto, quindi non lo decido io).

---

## 29 luglio 2026 — RELEASE 2026.07.29-45: il telefono, gli export, e tre prove che mentivano

**La lezione della giornata: una prova puo' fallire per un difetto del codice o
per un difetto della prova, e confonderle costa piu' di entrambi.**

· **2c (dito sui livelli)** — committato ieri come «scritto, non verificato».
  Verificato oggi: NON funzionava. Il browser mandava `pointercancel` invece di
  `pointerup` perche' `touch-action: none` arrivava dopo l'inizio del gesto.
  Rifatto con una maniglia dedicata. Ma la PRIMA versione del test cercava una
  classe `touch-none` che nel codice non c'e' (il blocco e' inline): chiedeva la
  cosa sbagliata e sarebbe fallita anche a codice perfetto. Corretta prima di
  fidarsi del rosso.
· **2e (specchia)** — funzionava sulle immagini; sui testi il pulsante era
  nascosto. La prima prova l'ho scritta su un TESTO e diceva «manca il
  pulsante»: diagnosi giusta per caso, su un difetto inventato. Rifatta su
  un'immagine (il caso di Marco), poi abilitato anche per i testi.
· **2g (dimagrire)** — misurato prima di agire: Fabric 676 KB non e'
  rimandabile, il dizionario `en` (87 KB) nemmeno (e' anche quello del render
  sul SERVER). Spostati gli export: −3246 byte, tetto sceso a 1 396 000.
· **2h (due sessioni)** — l'indirizzo del server ora nasce in un posto solo.
  Provato con due server vivi, sulla 3000 e sulla 3100.
· **Budget rosso da 35 byte** — non era mio: misurato togliendo il mio codice e
  ricostruendo. E il primo tetto che avevo messo (valore esatto, zero margine)
  era sbagliato: la stessa build misurata due volte da' 1399085 e 1399079.

**Non fatto:** 2d (messaggio d'errore sul caricamento) e 1b (campagne
multi-formato, Ctrl+K che esegue). Restano in coda: la giornata e' finita sulle
prove, e consegnare 2d senza provarlo sarebbe ripetere l'errore che 2c ha appena
mostrato.

---

## 🟡 STUDIO VIDEO 28/7 — le fondamenta rifatte, e cosa resta da fare

Richiesta di Marco: rifacimento sostanziale di `/video`, che «sembra
un'applicazione esterna incollata al sito» e «un prototipo separato».
**Questo blocco chiude le fondamenta (P0 sui testi). NON chiude la richiesta:
sotto c'è l'elenco esatto di cosa manca.**

### Diagnosi — il difetto non era grafico

Lo Studio Video era **un solo componente da 1.531 righe** (`app/video/page.tsx`),
fuori dall'architettura `features/` del resto del prodotto. Tre difetti
strutturali, non di aspetto:

1. **Il testo non era un oggetto.** Era un campo della clip, `caption`, con
   `captionPos: "top" | "center" | "bottom"`. Non esisteva alcun posto dove
   scrivere una coordinata: la segnalazione «non posso mettere il testo in
   basso» **non era correggibile nell'interfaccia**, andava cambiato il modello.
2. **Il progetto non si poteva salvare.** Le clip tenevano un `File` in
   memoria, che non è serializzabile. Bastava ricaricare per perdere tutto: è
   la ragione per cui sembrava una demo — lo era.
3. **Nessuna cronologia.** Ogni azione era definitiva.

In più: colori cablati (`#F6F4FF`, `#7C3AED`) invece dei token del tema — uno
dei motivi per cui la pagina non sembrava parte di Immaginia.

### Analisi dei repository — letto il codice, non i README

- **`opencut-app/opencut`** (MIT, 79k★): **7.027 righe in 65 file, e ZERO file
  che contengano «timeline» o «renderer»**. È boilerplate shadcn/ui più uno stub
  di API; il README dichiara la riscrittura in corso e rimanda a classic.
  **Niente da riusare oggi**, vale come riferimento di architettura futura.
- **`opencut-app/opencut-classic`** (MIT, archiviato): 91.428 righe. È qui che
  sta la lezione utile, e l'ho **reimplementata**, non copiata: la posizione
  **non appartiene al tipo dell'elemento** (`timeline/types.ts`), vive in un
  insieme di parametri uniforme (`params/registry.ts` →
  `transform.positionX/Y`), che pannello proprietà, renderer ed export leggono
  dallo **stesso** posto. La parità preview/export non è una promessa scritta
  nei commenti: è una conseguenza di avere un solo posto che decide.
- **`Ekaanth/OpenCut-AI`** (MIT): 109.140 righe. Verificato **nel codice** quali
  funzioni esistono: trascrizione (96 file), filler-words (30), keyframe (54)
  sono reali; scene-detection (3), chroma key (4), ducking (5), speed-ramp (4)
  sono sottili. **Rimozione delle pause: 0 file. Reframing automatico: 0 file.
  Copilot AI: 0 file** — dichiarate e non implementate. E l'AI gira su
  **microservizi Python** (`services/ai-backend`, `clip-service`,
  `face-service`), non nel browser: incompatibile con la scelta privacy-first e
  a costo zero di Immaginia senza un backend nuovo.
- **`ArcReel/ArcReel`** (**AGPL-3.0**, Python): non è un editor browser, è una
  pipeline di generazione. Trattato in **clean-room**: nessuna riga copiata,
  nessuna dipendenza. Valutazione nel report a Marco.

### Cosa è stato fatto, e verificato

Nuovo modulo `src/features/video/`:

- **`types.ts`** — modello serializzabile. Il testo è un **oggetto** con
  coordinate **normalizzate** (frazioni del fotogramma): è così che la posizione
  sopravvive al cambio di formato senza alcuna conversione.
- **`text-layout.ts`** — calcolo **puro** di dove finisce ogni riga. Separato dal
  disegno per una ragione precisa: finché il calcolo vive dentro una funzione
  che tocca `<canvas>`, la parità preview/export non è dimostrabile e l'unica
  verifica possibile è «le due immagini sembrano uguali».
- **`renderer.ts`** — **un solo** codice di disegno. L'anteprima lo chiama a
  ogni fotogramma, l'export lo chiama per cuocere i testi nel filmato.
- **`history.ts`** — annulla/ripeti sul documento, con **chiave di gesto**.
- **`project-storage.ts`** — IndexedDB per gli asset, `localStorage` per il
  documento.
- **`text-panel.tsx`** — pannello proprietà con i componenti e i token del
  design system, e 28 chiavi i18n in **tutti e 32** i dizionari.

**Tre difetti veri trovati dalla prova in browser**, non dal typecheck:

1. La cronologia si inizializzava DOPO aver aggiornato il riferimento: il primo
   stato coincideva col nuovo e «Annulla» restava spento dopo la prima azione.
2. L'accorpamento fondeva il trascinamento **dentro l'azione precedente**:
   annullare cancellava il testo invece di riportarlo indietro. Rimedio: la
   fusione vale solo fra stati dello **stesso** gesto.
3. Con una dissolvenza in ingresso, all'istante esatto di comparsa l'opacità
   vale zero: si aggiungeva un titolo sotto il playhead e **non si vedeva**,
   quindi non lo si poteva nemmeno afferrare. A pausa ferma il testo si disegna
   a regime; l'animazione torna in riproduzione e in export.

E due difetti di contorno: lo strato dello stato vuoto (`absolute inset-0`)
intercettava i clic sul canvas, e senza clip il fotogramma usciva prima di
disegnare i testi.

**Verifica:** 25 controlli unitari nuovi (808/808 in totale), `tsc` ed ESLint
puliti, e `e2e/test-video-text.mjs` **17/17 in browser** — aggiunta, coordinata
vera, trascinamento in fondo (y=0,940), un solo annulla, ripeti, salvataggio,
**ricaricamento con la stessa posizione**, i pixel che cambiano davvero
cambiando testo e colore, nessun errore in console. In CI dentro
`test:e2e:core`.

### Cosa NON è stato fatto — elenco onesto

Il rifacimento chiesto da Marco è molto più ampio di questo blocco. Restano:

- **Timeline multi-traccia** (oggi le clip sono una sequenza lineare): tracce
  separate per video/audio/testo, drag-and-drop, ripple delete, blocco traccia,
  zoom temporale, waveform.
- **I testi non sono ancora sulla timeline**: hanno un tempo (da/a) ma non una
  barra da trascinare.
- **Persistenza delle CLIP**: il modulo IndexedDB c'è ma è cablato solo per il
  documento. Oggi si salvano i testi, non i filmati — ed è dichiarato
  nell'interfaccia invece di far credere il contrario.
- **Transizioni, effetti video, animazioni degli elementi, regolazioni colore,
  velocità, crop, keyframe**: non fatti.
- **Animazione dei testi nell'export**: la cottura avviene a regime, quindi
  ingresso/uscita si vedono in anteprima ma non nel file. Limite dichiarato nel
  codice.
- **Funzioni AI (P2)**: non toccate. Prima P0 e P1, come chiesto.
- **Riprogettazione completa dell'interfaccia** (barra strumenti laterale,
  pannelli, layout): fatta solo la parte legata ai testi. I colori cablati nel
  resto della pagina sono ancora lì.

---

## 🔧 CORREZIONE 27/7 — diciannove prove che nessuno eseguiva, e il fantasma di Giove

Blocco nato da una rilettura integrale del repository. Nessuna funzione nuova:
due difetti di **verifica** e un difetto di **prodotto** che i primi due
avevano lasciato passare.

### 1 · Diciannove prove esistevano in `e2e/` e non le apriva nessuno

Su 119 file di prova, **23 non erano citati da nessuno script di
`package.json`**: né la CI né `npm run staging` li avevano mai eseguiti. Tre
dipendono dalle rotte-arnese `/dev/*` (in produzione fanno `notFound()`, quindi
in CI non possono girare) e uno — `smoke-env.mjs` — non è una prova ma il
modulo di configurazione che gli smoke importano. Restavano **diciannove**.

Rilanciandoli a mano: **dodici passavano al primo colpo**, 156 controlli su
like, follow, amicizie, profilo, 32 lingue, moderazione dei commenti, portale
di feedback, forme e iscrizione. Copertura che c'era e che nessuno incassava.
Gli altri sette erano rimasti indietro rispetto al prodotto, e due di loro
dicevano **rosso su funzioni sane** — il caso peggiore, perché è quello che
insegna a non fidarsi delle prove.

Cos'erano davvero, uno per uno:

| Prova | Diceva | Era |
|---|---|---|
| `test-dock` | «post-it aggiunto 0 → 0», 4 rossi | Il post-it **funziona**: `dock-note` ora apre il taccuino e il post-it è l'azione secondaria dentro il pannello (`notes-sticky`). Verificato in browser: textbox giallo `#FEF3C7` col testo d'esempio |
| `test-feed` | «Scopri carica sort=popular» | «Scopri» chiede `sort=quality` da **MUSA V2** (`rankingVersion: musa-v2.0`, verificato anche sul live). Un miglioramento scambiato per regressione |
| `test-notes`, `test-navbar-publish` | timeout | L'**onboarding** dell'editor, nato dopo, copre la pagina: mancava `immaginia.onboarding.v1` |
| `test-roles`, `test-db-round` | timeout su `admin-stats` | I mock leggevano la chiave da `?key=`. **Dal 24/7 viaggia in `x-admin-key`** — è la regola scritta in CLAUDE.md, e i mock erano rimasti indietro |
| `test-sidebar` | timeout | Verificava la barra **solo-icone** del 19/7, sostituita il 27/7 da quella apribile |

**Nove prove salvavano gli screenshot in `/root/progetto-canva/`**, percorso del
vecchio sandbox Cowork. Sul computer di sviluppo Playwright creava la cartella
in silenzio e nessuno se ne accorgeva; sul runner della CI, che non è root, la
scrittura fallisce e il test muore **prima delle sue asserzioni**. Era una delle
ragioni per cui restavano fuori. Ora vanno in `e2e/out-*.png`, che era già la
convenzione ed era già in `.gitignore`.

`test-sidebar` non è stato cancellato ma **riscritto**: la barra apribile è una
funzione del 27/7 che non aveva alcuna prova. Ora verifica il contratto vero —
`data-expanded`, la larghezza che cambia, `--sidebar-w` che segue, e **la scelta
che sopravvive al ricaricamento**, che era il punto della funzione. Le voci si
riconoscono dall'**href**, non da una parola tradotta.

**Due asserzioni sono state tolte perché non potevano passare**, e il motivo
vale più della riga: `useSession` di NextAuth v5 riceve la sessione **dal
server** attraverso il SessionProvider. Il browser non chiede mai
`/api/auth/session` — misurato: **zero richieste intercettate** — quindi
`page.route` non ha niente da intercettare e **nessuna prova può fingere un
login**. È per questo che i test moderni usano le anteprime `/dev/*`. Al posto
loro c'è ciò che si può davvero dimostrare, e in un caso vale di più: **un
anonimo non deve vedere la voce «Pannello di controllo»**, ed è il verso che
conta.

Nuova suite `test:e2e:core` in CI e in `npm run staging`. Le tre prove
`/dev/*` hanno `test:e2e:dev-only`: non girano in CI per costruzione, ma
esistono, sono documentate e si lanciano con un comando.

### 2 · Il guardiano: `scripts/check-e2e-orphans.mjs`

Il controllo che c'era proteggeva **un nome alla volta**
(`check-roadmap-consistency` verificava che `test-social.mjs` fosse negli
script, aggiunto il giorno in cui era stato tolto). Proteggere un nome per volta
significa accorgersene una volta per file, sempre dopo. La regola nuova è
generale: **se il file esiste, deve girare**. Quattro controlli — prove orfane,
percorsi del vecchio sandbox, file citati che non esistono, e il quarto qui
sotto. Gira dentro `npm run check`, quindi in CI.

### 3 · Sei controlli su release diverse verificavano la stessa riga

`check-roadmap-consistency.mjs` aveva sei blocchi i cui **commenti** dicevano di
proteggere le release 17, 19, 20, 21, 23 e 24: tutti e sei asserivano la stessa
identica stringa, `RELEASE 2026.07.26-24`. Le altre cinque esistevano nella
roadmap e **nessuno le guardava** — cancellarne una avrebbe lasciato il gate
verde. Stesso difetto sul Cockpit (controllo intitolato alla `-26` che
verificava la `-32`) e sulla `-33` (che verificava la `-35`).

È esattamente la trappola che il progetto si è scritto da solo in CLAUDE.md:
*«una verifica che passa per il motivo sbagliato è peggio di una che manca»*.
Ogni controllo ora nomina la propria release — e il quarto controllo del
guardiano nuovo **impedisce che il duplicato torni**: è stato lui a trovare la
settima occorrenza, che a mano mi era sfuggita.

### 4 · Il fantasma di Giove — ed era una diagnosi sbagliata

La segnalazione di Marco era in cima alla ROADMAP con una diagnosi scritta:
«l'area mascherata non viene svuotata prima, resta seminata con Giove». **Non
era così**: il seme che riempie il buco interpolando i bordi di riga esiste in
`inpaintMasked` dal giorno in cui è nato. La «strada 1» del piano era già
implementata: chi l'avesse costruita avrebbe speso mezza giornata per non veder
cambiare niente.

La causa vera sta un passo prima, in `subjectMask`. BiRefNet calcola la matte a
**512 px** e la si ingrandisce alle dimensioni della foto: il bordo sfumato
diventa largo diversi pixel ed è colorato **come il soggetto**. La soglia
`alpha > 40` lo lasciava **fuori** dal buco, e il riempimento prendeva i propri
valori di bordo da pixel che erano ancora Giove — ricopiandoli verso l'interno,
riga per riga. Il fantasma non era un residuo mai cancellato: era **il contorno
del pianeta ridisegnato**. Ecco perché aveva la forma di un disco, e dentro le
bande orizzontali.

Correzione: la maschera si **allarga** oltre l'alone prima di ricostruire
(`dilateMask` + `matteDilationRadius`, raggio ricavato dall'ingrandimento della
matte). E le passate di diffusione non sono più 96 fisse ma proporzionali al
buco (`diffusionIterations`) — quello, il secondo difetto scritto nella
roadmap, era reale.

Il motore è stato **estratto dal DOM** (`inpaintPixels`) per una ragione
precisa: stava dentro una funzione che crea `<canvas>`, quindi nessun test
poteva arrivarci. Ora `tests/inpaint-ghost.test.ts` **misura i pixel**, come
chiedeva la roadmap: soggetto a bande su fondo uniforme, varianza dentro l'area
occupata sopra 200 con la maschera grezza, **sotto 1** allargandola, col colore
che coincide col cielo.

E la prima versione di quella prova era sbagliata in un modo istruttivo:
impastava R, G e B in un elenco solo, e su un cielo `[8,10,24]` restituiva
varianza **50 su un riempimento perfetto** — perché misurava quanto il blu è
diverso dal rosso, non quanto l'immagine è disomogenea. Sarebbe stata una prova
che boccia il codice giusto, e la tentazione sarebbe stata alzare la soglia
finché smette di servire. Un fantasma è una variazione **nello spazio**: si
guarda un canale alla volta.

### Verifica

`npx tsc --noEmit` pulito · ESLint `--max-warnings=0` pulito · unitari
**782/782** con le soglie di copertura rispettate · `check-roadmap-consistency`
**78/78** · `check-e2e-orphans` 4/4 · le diciannove prove recuperate verdi una
per una · `npm run staging` completo (build di produzione + tutte le suite
nell'ordine della CI, `test:e2e:core` compresa).

### Nota per chi riprende

Questo blocco è stato lavorato **in parallelo a un'altra sessione** sullo stesso
clone, che nel frattempo consegnava la `2026.07.27-37`. Per questo non tocca
nessuno dei documenti di release e non alza la versione: i file sono stati
committati con i **percorsi espliciti**, come prescrive CLAUDE.md. Se serve una
voce nel changelog pubblico, va aggiunta con la prossima release.

---

## 🔴 RICHIESTA 27/7 — lo sfondo ricostruito conserva il fantasma del soggetto

Marco, provando i Livelli Magici su una foto di Giove:

> «Quando viene ricostruito un livello, il livello deve essere coerente con la
> parte di **sotto**, non con la parte di **sopra**. Se sotto naturalmente è
> nero, quindi c'è uno sfondo, l'intelligenza artificiale che ricrea l'immagine
> inferiore deve tenere conto che un fondo non può tenere conto della parte
> superiore, quindi deve essere pulito.»

Nella sua schermata il livello «Sfondo (ricostruito)» **conserva la sagoma del
pianeta**: si vede il cerchio, più scuro, con dentro le bande orizzontali di
Giove. Intorno c'è cielo nero uniforme, che è ciò con cui il buco andava
riempito.

Uno sfondo, per definizione, non sa cosa gli sta davanti. Se conserva la forma
di ciò che è stato tolto, non è uno sfondo: è il soggetto sbiadito.

### La diagnosi, che non è «l'AI sbaglia»

Il motore è `inpaintMasked` (`src/lib/inpaint.ts`): ricostruzione **per
diffusione** (Gauss-Seidel), i pixel del bordo invadono il buco. Nessuna rete
neurale — ed è una scelta giusta, perché è gratis, istantanea e non manda niente
fuori dal browser. Su buchi piccoli e sfondi piatti funziona bene, ed è il caso
per cui era stata scritta (gomma magica, tratti di pennello).

Qui il caso è un altro: **il soggetto occupa quasi tutto il fotogramma**. Due
cause, entrambe strutturali:

1. **La diffusione parte dai pixel del soggetto.** L'area mascherata non viene
   svuotata prima: resta seminata con Giove, e il bordo deve «riconquistarla»
   passata dopo passata. Al centro di un buco grande non ci arriva mai.
2. **Le passate sono un numero fisso** (96), non proporzionale al buco. Su
   un'area grande sono troppo poche per costruzione, qualunque immagine sia.

### Le tre strade, in ordine di costo

| | Cosa | Costo | Cosa risolve |
|---|---|---|---|
| **1** | **Svuotare la maschera prima di diffondere** — riempirla col colore medio del bordo invece di lasciarci il soggetto | poche righe | Toglie il fantasma. Da solo basta sugli sfondi uniformi, che è il caso di questa foto |
| **2** | **Diffusione multi-risoluzione** — rimpicciolire, diffondere, ingrandire, rifinire | mezza giornata | Fa attraversare buchi grandi a costo basso: è il modo standard di far propagare una diffusione su distanze lunghe |
| **3** | **MI-GAN onnx in-browser** (MIT), già registrata come V2 dell'inpainting | 2-3 gg | Ricostruisce anche le texture (muri, erba, folla), non solo i fondi lisci |

**1 e 2 insieme risolvono la segnalazione di Marco** e non aggiungono nessuna
dipendenza. La 3 resta la V2, e si innesta dietro la stessa firma.

### Come si verifica che sia risolta

Non «l'immagine sembra meglio». La prova deve **misurare i pixel**: preso un
soggetto su fondo uniforme, dentro l'area che occupava il colore ricostruito
deve stare vicino a quello del bordo, e la **varianza** dentro il buco deve
essere bassa — un fantasma è esattamente una varianza che non dovrebbe esserci.

## ✅ RELEASE 2026.07.28-44 — le immagini sparite: l'incidente della giornata

«Quando apro qualunque progetto le immagini inserite spariscono. Non va bene,
risolvi ora.» Aveva ragione su tutto: era una perdita di dati permanente, e
l'ho trattata come tale — tutto il resto e' stato messo da parte.

### La catena

`isStorageConfigured()` non pretendeva `STORAGE_PUBLIC_URL`. Senza,
`publicUrl()` ripiegava sull'endpoint API di R2, che al browser risponde 401.
La bonifica ha caricato le immagini — riuscendo — e ha scritto QUELL'indirizzo.
All'apertura il caricamento falliva, Fabric SCARTAVA l'oggetto, e il
salvataggio automatico scriveva un disegno senza quella foto.

Un errore temporaneo di lettura diventava una perdita definitiva, con causa ed
effetto separati da giorni.

### Ho sbagliato due diagnosi su tre

**Prima**: «manca STORAGE_PUBLIC_URL». L'ho scartata perche' la montagna si
vedeva. Era GIUSTA — la montagna si vedeva perche' non era mai passata da R2.
Ho buttato via la risposta corretta per un controesempio che non era tale.

**Seconda**: «il src viene azzerato». Ci ho costruito sopra una guardia e un
conteggio. Il conteggio diceva ZERO mentre una foto mancava davvero: lo zero era
corretto, era la domanda a essere sbagliata.

**Terza**, quella vera: lo screenshot dei livelli. Non c'era un riquadro vuoto —
non c'era NESSUN livello. Fabric scarta l'oggetto, non lo azzera.

Tre volte oggi (1e, 1j, e questa) un ragionamento solido si e' rivelato falso
appena misurato. **Non e' sfortuna: e' che continuo a pensare invece di
guardare.** Quando Marco mi ha mandato lo screenshot la diagnosi ha richiesto
dieci secondi.

### Quello che resta scritto

· la guardia al primo salvataggio (numero di immagini, non indirizzi vuoti);
· `STORAGE_PUBLIC_URL` obbligatoria — meglio pesante che mancante;
· il recupero in Admin, che ricollega da solo quando l'abbinamento e' obbligato
  e si RIFIUTA quando ci sarebbe da scegliere;
· la pagina Admin diventata un indice: il pulsante che serviva c'era, ed era
  introvabile. Una cosa che esiste ma non si trova, per chi la cerca non esiste.

### Verifica

13 prove unitarie sulla guardia, 7 sul ricollegamento, 5 sulla riscrittura dei
link. npm run check verde.

---

## ✅ RELEASE 2026.07.28-43 — il «+» che prometteva e non manteneva

Marco: «si' committa e vai avanti con 2b», e poi «fai B, e intanto A come
ponte». Il «+» in alto era un `<Link href="/dashboard">`: premuto DALLA
Dashboard portava dove sei gia', cioe' non faceva niente. Su schermo largo la
parola «Crea» accanto lo fa leggere come navigazione e nessuno se ne accorge;
su telefono resta solo il simbolo, che promette di creare.

### Il menu che volevo, e perche' non c'e' (ancora)

Tre percorsi come nel Cockpit. Costavano ~3KB sul budget bloccante del
pacchetto iniziale dell'editor. Ho provato a pagarli tre volte: file separato
con `next/dynamic` — **peggio**, l'infrastruttura pesa piu' di cio' che
risparmia; `fetch` grezza al posto della mutazione react-query, 3.087 -> 2.899;
niente menu e creazione diretta, 2.899 -> **305 byte**.

A 305 byte mi sono fermato e **ho chiesto**, invece di alzare il tetto da solo.
E' una regola che ho scritto io, e il valore di una regola sta nel non
rinegoziarla ogni volta che costa. Marco ha scelto: ponte adesso, dimagrimento
come lavoro a se' (voce 2g). Il tetto sale di 305 byte **con la scadenza scritta
accanto**, nel commento del budget: quando 2g e' fatta, torna giu' e qui torna
il menu.

### Una diagnosi che avevo dato sbagliata, e corretta

Avevo scritto — a Marco e in due commenti — che «`/editor` vive dentro
`(dashboard)`». **E' falso**: sta in `src/app/editor/[projectId]`. Il costo
passa dai CHUNK CONDIVISI: il budget somma tutti i moduli client del manifesto
dell'editor, e il codice della testata finisce in un pacchetto che l'editor
scarica pur non mostrandola mai. L'ho corretto prima di committare, perche' una
spiegazione falsa lasciata nel codice e' peggio di nessuna spiegazione: la
prossima persona ci costruisce sopra.

---

## ✅ RELEASE 2026.07.28-42 — il motore del Controllo qualita', e sei segnalazioni

Marco: «poi lavora su 1b», piu' un elenco di bug da mettere in coda e due
domande dirette.

### Le due domande, risposte prima di tutto

**Musica: no.** Non c'e' nessun ramo in roadmap per GENERARE musica. Esiste la
musica di **sottofondo** nello Studio Video (voce A3, fatta) e una riga in
`docs/immaginia-audit-canva.html` che segna «Genera audio con AI» come lacuna.
Le repository che Marco ricorda non sono mai diventate una voce.

**Archify: si', ed e' stato SCARTATO con motivazione** il 19/7 (CONTINUA 68ª):
«architecture-software-specific, produce HTML standalone, motore diverso dal
nostro canvas». Al suo posto la roadmap propone connettori intelligenti +
Mermaid + Excalidraw. Non e' una dimenticanza: e' una decisione presa.

### Le sei segnalazioni: tre diagnosticate leggendo il codice

· **Chrome traduce la pagina** (2a): `htmlLangFromPath` deriva la lingua
  dall'INDIRIZZO e fuori dalle pagine di mercato torna `"en"`. Su `/dashboard`
  il documento dichiara inglese mentre il testo e' italiano — e Chrome mobile,
  che vede la contraddizione, offre di tradurre. Causa certa.
· **Il «+» non fa niente** (2b): e' un `<Link href="/dashboard">`. Se sei gia'
  li', porta dove sei. Su schermo largo la parola «Crea» accanto lo fa leggere
  come navigazione; su telefono resta solo il «+», che promette di creare.
· **Le schede non si trascinano** (2c): il riordino usa il trascinamento HTML5,
  che sui dispositivi a tocco **non esiste**. Non e' un difetto nostro, e' una
  lacuna dello standard: va riscritto con gli eventi puntatore.

E tre che **non ho riprodotto**, scritte come tali: l'import immagini (limite
4MB e nessun `onUploadError`, quindi un fallimento non dice niente), «specchia»
(il codice sembra corretto — e oggi mi sono gia' sbagliato due volte fidandomi
del ragionamento invece di misurare) e la musica.

### Il motore del Controllo qualita'

Il widget leggeva i metadati. Adesso apre il disegno: corpo del testo relativo
al foglio, contrasto WCAG contro lo sfondo VERO, tinte distinte, elementi fuori
foglio, immagini ingrandite oltre i loro pixel.

**Dove gira**: nell'editor, dove il canvas e' gia' in memoria. Il disegno pesa,
il verdetto meno di duecento byte. Sul server avrebbe voluto dire caricare il
JSON di ogni progetto a ogni apertura della Dashboard — il modo esatto in cui il
26/7 la quota Neon e' finita. Rotta dedicata e non dentro il PATCH: **il
salvataggio del disegno non deve fallire perche' un giudizio non e' riuscito.**

**Quello che non si giudica**: un testo su una foto non riceve un contrasto
inventato. E un progetto senza verdetto non e' «a posto», e' non misurato.

### Un errore mio, trovato dalla prova

Le tre voci le avevo cablate nel ramo sbagliato — quello del caso «nessun
progetto» — invece che nei controlli veri. `tsc` pulito, unitari verdi, e il
pannello continuava a dire «Non verificato». L'ha trovato la prova nel browser
in trenta secondi. E' la terza volta oggi che la verifica batte il ragionamento.

### Da fare dopo il deploy

**Migrazione v25**: `/admin` → «Esegui la migrazione», e verificare che
`tables` contenga `project.quality`. Prima di allora i verdetti non si salvano
e il pannello dice «Non verificato», che resta vero.

### Verifica

19 prove unitarie sul motore · 889/889 unitarie · 32/32 nel browser.

---

## ✅ RELEASE 2026.07.28-41 — Analytics: i dati c'erano, li vedeva solo Marco

Marco: «vai avanti con 1d fino al completamento». La coda diceva «i dati ci sono
gia' nella telemetria, serve la pagina». **L'ho verificato prima di crederci**,
perche' e' una frase che avevo scritto io e le mie ipotesi non verificate oggi
sono state smentite due volte (1e e 1j). Stavolta era vera: `gallery_impression`,
`design_open`, `design_remix`, `design_like` e `project_export` vengono emessi
da mesi, con l'id del design dentro — quindi si possono attribuire all'autore.

Il punto e' che li guardava **solo il pannello Admin**, in forma aggregata su
tutto il prodotto. Chi pubblica non ha mai visto i propri numeri.

### Le tre decisioni che distinguono questa pagina da un pannello di vanita'

**1 · Si mostra anche cio' che non ha funzionato.** I lavori pubblicati che
nessuno ha aperto hanno un riquadro proprio SOPRA l'elenco — e la prova nel
browser lo verifica misurando i pixel, non fidandosi. Un cruscotto che mostra
solo le buone notizie e' pubblicita' del proprio lavoro, e dopo due visite non
lo si apre piu'. Con una spiegazione accanto, perche' il numero da solo
scoraggia: «mai aperto» di solito vuol dire *non trovato*, non *non piaciuto*.

**2 · «Zero» e «non lo sappiamo» sono schermate diverse.** Se la telemetria non
risponde, niente pagina di zeri: si dichiara che i numeri mancano. Una fila di
zeri davanti a chi ha pubblicato dieci lavori si legge «nessuno ti guarda» —
falso, e la lettura piu' scoraggiante possibile. E' lo stesso principio delle
spunte «Non verificato» del Controllo qualita', applicato a un altro pannello.

**3 · I progetti privati non hanno numeri, e va detto in pagina.** Non e' un
limite da nascondere: e' la definizione del dato. Chi non lo sa conclude che i
suoi progetti non funzionano, quando semplicemente non sono pubblicati.

### Due dettagli che sembrano piccoli e non lo sono

Il tasso di apertura senza impressioni **non e' 0%**, e' «nessuno l'ha ancora
visto passare»: non farsi trovare e non farsi scegliere sono due problemi con
due rimedi diversi, e uno 0% li confonderebbe in uno solo.

Nell'elenco i design senza un solo evento **compaiono lo stesso** (`LEFT JOIN`
voluto): «pubblicato e mai aperto» e' l'informazione che serve di piu', e una
JOIN normale l'avrebbe fatta sparire proprio nei casi che contano.

### Egress

Nessuna riga grezza esce: solo conteggi aggregati e venti righe con quattro
colonne leggere. `public_design` ha la colonna `json` col disegno intero —
portarsela dietro per mostrare cinque numeri e' esattamente il modo in cui il
26/7 la quota Neon e' finita davvero.

### E il solito rosso, che stavolta aspettavo

`test-sidebar` verificava «Analytics resta fuori dal menu finche' non esiste».
Come ieri col Brand Kit: la regola vera — una voce di menu porta a una pagina
che esiste — non cambia, cambia da che parte si verifica. Stavolta l'ho
aggiornata nello stesso commit invece di scoprirlo dallo staging.

### Verifica

10 prove unitarie · 14/14 nel browser.

---

## ✅ RELEASE 2026.07.28-40 — il Brand Kit, cioe' la voce di menu chiesta tre volte

Marco: «vai avanti con 1c». Era il blocco che ho tenuto chiuso piu' a lungo:
tre volte mi ha chiesto la voce «Brand Kit» nel menu, e tre volte ho risposto
che dietro non c'era niente e che una voce che porta a una pagina vuota insegna
a diffidare di tutto il menu. Oggi c'e' il dietro.

### La decisione che regge la pagina

**I colori vengono per primi**, prima del nome e prima del logo. Non e' ordine
estetico: «che rosso avevo usato?» e' la domanda che fa perdere dieci minuti a
ogni volantino, ed e' l'unica ragione per cui questa pagina esiste. Il nome e i
contatti sono comodi; i colori sono il motivo.

### E per la stessa ragione, il kit finisce nell'editor

Una pagina che raccoglie dati e non li restituisce dove servono e' un modulo.
La fila «Il tuo brand» compare nel selettore colore, **sopra** i colori del
progetto: quelli del progetto dicono «che cosa ho usato qui», quelli del brand
«che cosa devo usare» — e quando si apre il selettore per scegliere, la seconda
domanda viene prima.

Il kit si legge dal componente, non dai cinque chiamanti: i selettori colore
sono cinque (riempimento, contorno, sfondo, testo, ombra) e passarlo a mano da
ognuno sarebbe stato cinque occasioni di dimenticarlo. La chiave della richiesta
e' condivisa, quindi la lettura del database e' **una per sessione** — la quota
Neon e' finita davvero il 26/7 e da allora ogni lettura nuova si giustifica.

### Le regole sui colori

Massimo **otto** (una fila di venti non e' una tavolozza: e' la cronologia dei
tentativi, ed e' anche quanto ne sta in una riga del selettore) · normalizzati a
`#rrggbb` accettando `#FFF`, `rgb(...)`, con o senza cancelletto, perche' e' cio'
che una persona incolla davvero · niente doppioni, perche' due pallini identici
affiancati sembrano un errore di disegno e chi li vede prova a capire una
differenza che non c'e'.

### Un kit solo per persona, e perche'

Il multi-brand (l'agenzia con dieci clienti) e' una richiesta vera, ma e' anche
il modo piu' rapido per trasformare questa pagina in un gestionale: selettore di
contesto, kit attivo, cosa succede ai progetti quando cambi kit. `brand_kit` ha
`userId` come chiave: diventare `(userId, kitId)` sara' una migrazione, non una
riscrittura.

### Quello che NON si chiude

La spunta «Brand applicato» del Controllo qualita' resta «Non verificato», e il
motivo e' **cambiato**: prima mancava il termine di paragone, adesso manca chi
guarda il disegno. «Brand applicato» non chiede se il kit esiste, chiede se il
foglio lo rispetta — e per quello serve il motore del blocco 2. Metterci una
spunta adesso vorrebbe dire dire «il tuo brand e' applicato» a chi ha appena
riempito un modulo.

### Verifica

12 prove unitarie sulla logica dei colori · **17/17** nel browser, fra cui
quella che conta davvero: i colori salvati compaiono nel selettore dell'editor
e **premendoli il colore cambia**. Per averla vera ho dovuto aprire
`dev/color-preview` anche nelle build E2E: la prima versione di quella verifica
passava comunque, ed era esattamente l'antipattern che ho passato la giornata a
smontare.

### Da fare dopo il deploy

**Chiamare la migrazione**: `/admin` → «Esegui la migrazione», e controllare che
`tables` contenga `brand_kit`. Finche' non passa, la pagina mostra il modulo
vuoto (GET risponde 200 con un kit vuoto) ma il salvataggio risponde 503 con un
messaggio leggibile — perche' li' la differenza conta: dire «salvato» senza aver
salvato e' la bugia peggiore che possa fare un modulo.

---

## ✅ RELEASE 2026.07.28-39 — «suite instabile» era una diagnosi sbagliata

Marco: «vai avanti con 1i e 1j». Erano scritti tutti e due come test ballerini.
Uno non lo era, e l'altro non lo e' nel modo in cui pensavo.

### 1i · L'audit stampava PASS su una pagina che non ha mai visto

`test:e2e:a11y` elencava `/support` fra le «pagine che un ospite raggiunge senza
account». Non lo e': sta dentro `(dashboard)` e chiama `protectServer()`, quindi
da ospite rimanda al login. La suite misurava la schermata d'accesso e stampava
il nome di `/support`. Quando il rimando portava `?error=`, il riquadro rosso
c'era e la violazione compariva; quando non lo portava, spariva. Ecco i «tre
esiti sulla stessa build»: non un test ballerino, **un test che guardava
un'altra pagina**.

E' il gemello del gate SEO che leggeva la sitemap invece delle rotte. Due volte
in due giorni la stessa forma di bugia: un controllo vede solo dove lo si punta,
e il nome che stampa non e' una prova di cosa ha guardato.

### Il difetto vero che ci stava sotto

Contrasto **4,32** contro i 4,5 di WCAG AA sul riquadro d'errore
dell'autenticazione: `#c81e5f` su `#f7dde7`, misurato dal browser, non stimato.
Ripetuto **cinque volte** — accesso, registrazione, password dimenticata,
reimpostazione, verifica email.

Non e' una spunta da soddisfare. E' l'unico testo che una persona legge **nel
momento in cui e' bloccata fuori dal proprio account**, e chi ha una vista
ridotta o lo schermo al sole e' esattamente chi in quel momento non deve
faticare. Adesso e' un componente solo, `AuthError`: luminosita' 45% -> 41%,
contrasto 5,02. Ho scartato il 44% che dava 4,50 esatti — un margine di zero
torna sotto al primo ritocco del colore del marchio, e nessuno se ne accorge.

Aggiunto `role="alert"`, che non c'era: il messaggio compare DOPO l'invio del
modulo, quindi chi usa un lettore di schermo restava sul pulsante senza sapere
perche' non era entrato.

### 1j · Ho misurato, e la mia ipotesi era falsa

Avevo scritto che cedeva sotto carico. Misurato: otto browser in parallelo sulla
stessa build, **64 reload, zero fallimenti**, mediana 310ms, massimo 455ms. Da
sola 98ms. La contesa di CPU non c'entra.

Con **una** occorrenza e nessuna riproduzione non ho una diagnosi, e alzare il
timeout sarebbe stato fingere di averla — oltre a non risolvere niente, perche'
un blocco con piu' timeout aspetta soltanto di piu'. Quindi il caricamento si
ritenta una volta e, se il primo giro cade, stampa **le prove sul posto**:
indirizzo, presenza della radice, stato di idratazione, errori di console. La
riga «RESET LENTO» resta nel registro anche quando il secondo giro riesce.

### Da ricordare

Due voci di coda scritte come «instabilita'» erano: una un difetto di
accessibilita' vero piu' un gate bugiardo, l'altra un'ipotesi mia mai
verificata. **«E' flaky» e' quasi sempre il nome che diamo a una cosa che non
abbiamo ancora guardato.**

### Verifica

`tsc` pulito · a11y **5 corse su 5** verdi e deterministiche ·
`test-dashboard-organization` 21/21.

---

## ✅ RELEASE 2026.07.28-38 — guardare una sezione basta a trovare tre difetti

Marco: «vai avanti con 1f». Il punto diceva che la sezione template non era mai
stata verificata con gli occhi. La causa non era pigrizia: **non era montata**
in `dev/dashboard-preview`, che è la pagina su cui girano nove suite e su cui
faccio gli screenshot. Una sezione che non compare da nessuna parte non viene
guardata da nessuno.

### Il difetto che conta

Un template **senza miniatura** faceva sparire l'intera sezione. Non la sua
card: tutto — titolo, sei card, «Vedi tutti i template». `thumbnailUrl || ""`
arrivava a `next/image`, il browser tratta `src=""` come «riscarica la pagina»,
React fallisce l'idratazione di quel sottoalbero e non resta niente.

Non è un caso di laboratorio: **la miniatura si genera al salvataggio**, quindi
ogni template appena pubblicato ne era privo, e uno solo bastava a togliere la
sezione a tutti. Senza errori a schermo. Il tipo di guasto che non arriva mai
come segnalazione, perché chi lo subisce non sa di subirlo: vede una Dashboard
senza template e pensa che i template non ci siano.

### Gli altri due, e uno in più

**a)** Le anteprime venivano **tagliate**: il riquadro aveva `aspectRatio: w/h`
e insieme `h-full`, e in griglia `h-full` vince — tutte le card si allungano
quanto la più alta, quindi ogni formato prendeva la forma della storia 9:16.
Misurato: 191×342 anche per le miniature 1080×1080 e 1920×1080. Stesso difetto
di «-50%» letto «50%», stessa cura: riquadro 4:5, verticali che riempiono,
tutto il resto intero.

**b)** «Parti da un template» compariva **due volte** nella stessa schermata:
pulsante nella scheda «Crea» e titolo della sezione, in tutte e trentadue le
lingue. Ora la sezione si chiama «Template», come la voce di menu. Regola che
ne esce: le sezioni sono nomi, i pulsanti sono azioni.

**c)** E l'anteprima riproduceva ancora la struttura **vecchia** della testata —
dentro la colonna, con la barra sopra — cioè quella che aveva prodotto il logo
duplicato e che in produzione era già corretta da un giorno. Verificare lì
dentro era verificare il passato: la cosa peggiore che possa fare una prova.

### Verifica

Dieci verifiche nuove in `e2e/test-cockpit.mjs`, **29/29**. La prima è il
template senza miniatura, perché è quella che oggi sarebbe rossa.

### Da ricordare

Il difetto (a) è il terzo dello stesso tipo in due giorni: un riquadro che
impone una forma e un `object-cover` che taglia. Quando una griglia mostra
formati diversi, la domanda da farsi è sempre **«che cosa perde chi non ha la
forma del riquadro?»**.

---

## ✅ RELEASE 2026.07.27-37 — allineata al mockup, e i quattro punti che restano fuori

Terzo giro. Marco ha indicato due segnali — logo duplicato, icone dei formati
non colorate — dicendo che erano **sintomi di una mancata replica della
composizione**, non due difetti isolati. Aveva ragione.

### 1 · Il logo era duplicato perché la struttura era sbagliata

La testata stava **dentro** la colonna del contenuto, quindi cominciava dopo la
barra laterale: il simbolo finiva a 224px dal bordo e nell'angolo restava
l'interruttore della barra. Due marchi vicini.

Ora la testata attraversa tutta la larghezza e la barra comincia sotto.
Non è allineamento: è ciò che fa leggere il logo come identità del prodotto
invece che come intestazione di una colonna.

### 2 · Sette icone grigie non si distinguono: si contano

Ogni formato ha la tinta del riferimento. Il rosa di Instagram fa trovare il
post social **senza leggere**: è la differenza fra riconoscere e cercare.

### 3 · Quattro difetti miei, trovati guardando e misurando

**a)** `object-fit: cover` **tagliava** le anteprime: un 1920×1080 in un
riquadro 4:5 perdeva metà disegno, e «-50%» si leggeva «50%». Un'anteprima che
mente su cosa contiene è peggio di una con un bordo.

**b)** A cinque colonne la barra rapida **non entrava più** nella card: il menu
`•••` finiva fuori dal riquadro e non si poteva premere. Terzo giro sullo stesso
angolo — prima era la barra a coprire il badge delle pagine.

**c)** Il sollevamento di 1px all'hover spostava i pulsanti sotto il cursore e
il clic non si stabilizzava mai.

**d)** Due etichette della barra si troncavano a 196px.

### 3-bis · Una suite instabile, vista mentre verificavo questa release

`test-dashboard-organization` è caduta al primo tentativo — `projects-view` non
compariva entro 30s dopo un `reload` — e ha fatto 21/21 al ritentativo, che il
runner esegue **in seriale**. Cioè cede sotto carico, quindi **in CI più che
qui**. Non l'ho nascosta sotto il verde del ritentativo: è in coda come 1j,
accanto a 1i. Un gate che diventa rosso a caso insegna a non leggere il rosso,
ed è esattamente il modo in cui un difetto vero passa inosservato.

### 3-ter · 28/7 — ho misurato l'hero, e la mia diagnosi era sbagliata

Marco ha chiesto esempi grafici di cosa comportano le sue due decisioni. Invece
di disegnarli ho applicato i tagli alla pagina vera e ho misurato dove finisce
l'altezza (`e2e/` temporaneo, a 1440px):

| variante | hero | card di creazione | anteprima |
|---|---|---|---|
| com'e' adesso | **405px** | 164px | 182px |
| senza i suggerimenti sotto i tre percorsi | **391px** | 123px | 182px |
| senza i sette formati rapidi | **391px** | 164px | 182px |
| «riprendi» da sola, anteprima a 97px | **336px** | — | 97px |

Avevo scritto che 320px e card a 100px erano incompatibili fra loro. **Non e'
quello il conflitto.** Schiacciare le tre card di creazione fa scendere l'hero
di **quattordici pixel**: la riga e' alta quanto la scheda «riprendi», che non
si accorcia insieme a loro — infatti nella variante senza suggerimenti resta
solo spazio bianco in fondo alla colonna destra.

Il pavimento vero e' 336px, e ci si arriva rimpicciolendo **l'anteprima del
progetto che stai riprendendo** da 182 a 127px. Sotto, comanda la colonna del
testo accanto. Quindi lo scambio da mettergli davanti e' un altro: hero piu'
bassa contro anteprima piu' piccola — cioe' contro la cosa che quella scheda
esiste per mostrare.

Vale come promemoria: una misura presa vale piu' di un ragionamento
sull'architettura, anche quando il ragionamento sembra solido. Era solido, ed
era sbagliato.

**Esito**: Marco ha scelto A — l'hero resta a 405px. Non e' una rinuncia
mascherata da decisione: messo davanti al costo vero, ha tenuto l'anteprima del
progetto, che e' la ragione per cui quella scheda esiste. I 320px escono dagli
obiettivi, e il gate di coerenza ora protegge la decisione (79 controlli), non
l'attesa — cosi' fra un mese non tornano fuori come se non se ne fosse parlato.

### 4 · Una decisione mia ribaltata, e va scritto

«Progetti non completati» compare **anche quando è tutto sano**. L'avevo
scritta, bocciata dai test e tolta: scattava su ogni progetto privato, e il
principio di `project-health.ts` è che il pannello taccia quando non ha niente
da dire.

Marco l'ha chiesta due volte: «non nascondere la card». È una decisione di
prodotto e vale più della mia obiezione. C'è, con finestra stretta a sette
giorni, e i tre test aggiornati citando la sua frase.

### Verifica

`tsc` pulito · eslint pulito · unit **772/772** · staging verde su nove suite ·
coerenza **75/75** · 0 vulnerabilità · CI verde · a 1440/1600/1920: un solo
logo, nessun saluto, 5 colonne, 3 schede, nessun overflow.

### Quello che NON è allineato — blocchi 1e-1h della coda

· ~~**hero contro 320**~~ → **chiusa il 28/7**: «tieni A, lascia l'hero com'è».
  Resta a 405px, il bersaglio dei 320 è ritirato. La diagnosi che avevo scritto
  qui era sbagliata e l'ha smontata una misura: non erano le card di creazione a
  tenere alta la riga (schiacciarle vale 14px), era la scheda «riprendi», il cui
  minimo è 336px con l'anteprima del progetto ridotta da 182 a 127px. Messo così
  lo scambio — hero più bassa contro anteprima più piccola del progetto che stai
  riprendendo — Marco ha tenuto l'anteprima;
· **diff pixel automatico**: chiesto e non consegnato. Il mockup è un'immagine
  in conversazione, non un file: senza PNG su disco non c'è un originale da dare
  a `pixelmatch`. Non è rimandato, è impossibile finché non arriva il file;
· **sezione template mai vista con gli occhi**: non è nell'anteprima di
  sviluppo, quindi negli screenshot non compare. Frecce e caricamento immagini
  restano non verificati, e l'ho segnato FAIL apposta;
· **tre spunte «Non verificato»** nel Controllo qualità: nel mockup sono verdi.
  È l'unico punto in cui **ho scelto di non replicare il riferimento** — una
  spunta accanto a «Colori equilibrati» senza aver guardato un colore è una
  bugia che chi legge non può smascherare. Si chiude col motore vero e col
  Brand Kit, non mettendoci una spunta.

## ✅ RELEASE 2026.07.27-36 — la Dashboard desktop riallineata al riferimento

Marco ha mandato lo stato online, il riferimento desktop approvato e il
confronto fra i due: *«non devi limitarti a prendere ispirazione»*. Fasi 1-4.

### 1 · La testata non esisteva

Su desktop la vecchia `navbar` era una striscia trasparente con tre icone a
destra e **nessun logo** (`lg:hidden`). La Dashboard non sembrava
un'applicazione: sembrava una pagina lunga con comandi sparsi nel contenuto.

Ora logo, ricerca universale da 480px con `Ctrl + K`, «Crea», notifiche, aiuto,
avatar. La ricerca è salita dal Cockpit alla testata, e le due parti — testata
nel `layout`, filtro nella pagina — sono unite da un **contesto minimo**
(`dashboard-search.tsx`), non da un parametro URL che scriverebbe nella
cronologia a ogni tasto.

### 2 · Due voci del riferimento che ho rifiutato di mettere

**Brand Kit e Analytics non esistono.** Nessuna pagina, nessun codice: è la
stessa assenza che avevo trovato dichiarata per errore come «fatta» nell'analisi
della concorrenza. Una voce che porta a una pagina che non c'è, la prima volta
sembra un guasto e la seconda insegna a diffidare del menu intero.

### 3 · Controllo qualità: la decisione che conta più del widget

Punteggio derivato da **dati reali** — anteprime, nomi, formati, verticali sui
pubblicati. «Brand applicato» resta **dichiarato non misurabile** invece di
essere verde: un motore vero legge il contenuto del disegno, e quel motore non
c'è. Un verde calcolato senza guardare un solo logo è una bugia che chi guarda
non può smascherare, e che gli farebbe pubblicare fidandosi di un controllo mai
fatto. Le voci non misurabili non diluiscono il punteggio.

### 4 · Cinque difetti miei, trovati verificando

**a)** La ricerca navigava **al focus**: un `Tab` di passaggio portava via dalla
pagina. Legata poi alla digitazione, la prima lettera cambiava pagina e le altre
finivano nel vuoto. Ora è **Invio**.

**b)** Con `lg:block` la ricerca **spariva sotto i 1024px** — l'unica rimasta
dopo averla tolta dal Cockpit. Trovato da `test-mobile-recovery` a 320px.

**c)** I tre percorsi impilati lasciavano **200px di gradiente vuoto** nella
colonna accanto, perché le due colonne avevano la stessa altezza.

**d)** La barra rapida **copriva il badge «8 pagine»**: l'anteprima multipagina
non si caricava più. Nessun errore, il badge si vedeva sotto il vetro.

**e)** Il gradiente di Quest **non era stato committato**. Avevo elencato i file
uno per uno per non inglobare il lavoro della sessione parallela, e
`quest-panel.tsx` mancava: **lo screenshot che ho mostrato non descriveva quello
che avevo consegnato**. Corretto in un commit suo, con la ragione scritta.

### Verifica

`tsc` pulito · eslint pulito · build ok · a 1440px: cockpit 19/19, card-actions
21/21, dashboard-pages 15/15, dashboard-organization 21/21, quest-v2 14/14,
format-search verde · header 72px, sidebar 224px, ricerca 480px, 4 colonne,
nessun overflow orizzontale.

### Cosa NON è allineato

Toolbar dei progetti ancora su **due righe** (il riferimento ne vuole una con
Tutti · Recenti · Preferiti · Condivisi · Pubblicati) e mancano le **sezioni**
dell'elenco. Impianto, gerarchia e proporzioni sono allineati; questi due no, e
restano in coda scritti così.

### Nota di ambiente

Per buona parte di questo lavoro **una seconda sessione scriveva sullo stesso
albero**: HEAD si è spostato una decina di volte, i miei file sono finiti dentro
commit altrui e `main` è stato rosso per un tratto. Da qui la scelta di
committare a percorsi espliciti — che ha però prodotto il difetto (e) sopra.
Marco ha poi chiuso l'altra sessione.

## ✅ RELEASE 2026.07.27-35 — penna, mockup, animazioni: gli ultimi tre pezzi grossi

Marco: «Allora seguiamo il tuo consiglio. Risolvi tutto e completali.»

Tre voci fra le più care della roadmap, più il test orfano che era rimasto in
sospeso — e che è stato il primo a ripagare.

### 1 · Il test che nessuno eseguiva ha trovato un difetto vero

`e2e/test-social.mjs` non era referenziato né in `package.json` né nei workflow:
fermo al 20 luglio, cercava `/esplora` (rinominata `/gallery`) e uno stato vuoto
che aveva cambiato nome. Riparato e **rimesso in CI**, la prima cosa che ha fatto
è stata trovare questo:

> **Sulle schede multipagina le azioni non si potevano premere.** Su un deck,
> passando il mouse compare l'anteprima a scorrimento delle pagine, a `z-20`. La
> barra rapida e la stella non avevano nessun z-index. Il puntatore finiva
> **sempre** sulla miniatura: i pulsanti si vedevano, erano illuminati, e non
> rispondevano. Nessun errore in console, niente in rete.

È la stessa trappola del livello di ritocco sopra la foto (26/7), qui in DOM.
Invece di forzare il clic — che avrebbe nascosto il difetto e fatto passare il
test su un pulsante impossibile da premere — si è chiesto al browser **chi riceve
davvero il puntatore** in quel punto. Quella domanda è diventata una verifica.

### 2 · Penna Bézier (A4) — l'ultima cosa per cui si usciva da Immaginia

Clic fa un angolo, clic e trascina fa una curva con le maniglie speculari. Si
chiude tornando sul primo punto, disegnato **quadrato** perché è l'unico su cui
bisogna saper mirare.

Due punti d'angolo danno `L` e non una cubica degenere: la stessa retta, ma con
un terzo dei numeri — e quella stringa finisce nel JSON del progetto, nel
database e in ogni salvataggio.

**La trappola di `buildEditor` pagata una quarta volta**, e stavolta l'ha presa
la prova. Il motore della penna è a caricamento differito per rispettare il
budget, e il ponte che lo carica teneva lo stato in una chiusura: appena si
salvava, il ponte rinasceva vuoto e il pannello si congelava a «0 punti» mentre
l'utente disegnava. `e2e/smoke-pen.mjs` l'ha trovato in venti secondi. È
esattamente il motivo per cui quella disciplina esiste.

L'estrazione ha tolto più di quanto la penna aggiungesse, quindi **il tetto
scende** a 1 398 000 B: è l'altra metà della stessa regola.

### 3 · Mockup di prodotto (B4) — il problema della licenza tolto di mezzo

Il costo indicato era «reperire mockup con licenza libera», e quello era il
problema vero: le fotografie che si trovano in giro sono quasi tutte sotto
licenze che vietano la ridistribuzione.

Quindi i mockup **li disegniamo noi**, in vettoriale. Pesa meno di qualunque
JPEG, resta nitido a ogni ingrandimento, e il problema sparisce invece di essere
amministrato. Cinque prodotti: maglietta, confezione, schermo, borsa, quadro.

L'area di stampa è un **parallelogramma**, dichiarato con tre angoli e non
quattro: su un parallelogramma l'affine è esatta, su un quadrilatero generico
servirebbe una prospettiva vera e approssimarla darebbe un'immagine storta.
Chiedere quattro angoli permetterebbe di scriverne uno che parallelogramma non è.

### 4 · Animazioni ed export (A1 + C) — e la decisione sul codificatore

Non «una dissolvenza»: un modello temporale sul documento. Otto entrate/uscite,
quattro movimenti continui, ritardo per elemento, durata per pagina.

**La decisione che la roadmap chiedeva di prendere insieme e non dopo: nessuno
dei due.** ffmpeg.wasm vorrebbe dire centinaia di PNG dati a un codificatore
software — lento proprio nel formato più richiesto, cioè quello che il punto C
diceva di evitare. WebCodecs è la direzione giusta ma produce pacchetti, non un
file: servirebbe un multiplatore MP4 in più. Oggi si usa **`MediaRecorder` sul
flusso del canvas**: dentro al browser, zero dipendenze nuove, stessa
accelerazione hardware, e il costo è il tempo del filmato.

Il modello è già pronto per il passaggio: i fotogrammi si chiedono a un
**istante** e non a un indice, quindi cambiare codificatore non toccherà né il
documento né le animazioni salvate.

### Quello che NON è stato consegnato, detto qui e non nascosto

- **La GIF.** Vuole un codificatore LZW e la riduzione a 256 colori con
  dithering: consegnarla a metà darebbe file che certi programmi aprono e altri
  no. Resta in coda.
- **La registrazione non è verificata automaticamente.** Manda in crash il guscio
  senza interfaccia con cui girano le prove — prima con H.264, poi anche in WebM,
  perché lì la scheda grafica è emulata via software. Su un browser vero
  funziona; in CI non è provabile, e una prova che fa cadere il browser è peggio
  di non averla. La prova verifica tutto il resto e **lo dichiara nel file**.

## ✅ RELEASE 2026.07.27-34 — le rifiniture del timbro, e due verdi che mentivano

Marco: «Rifiniture del timbro: scorciatoie `[` e `]`, gomma sul livello di
ritocco, pressione della penna grafica.»

### 1 · `[` e `]` — la misura si cambia senza staccarsi dal foglio

Sono le scorciatoie di Photoshop, GIMP, Krita e Procreate: chi ritocca le ha
nelle dita. Inventarne altre due avrebbe significato chiedere a quelle persone
di **disimparare** qualcosa.

Il passo non è fisso, ed è la parte che conta: due pixel su un pennello da 6
sono un terzo della sua misura, gli stessi due su un pennello da 120 sono
impercettibili e per raddoppiarlo servirebbero sessanta pressioni. Il passo è
**un ottavo della misura corrente**: controllo fine dove serve, corsa veloce
dove serve.

Dentro un campo di testo le parentesi quadre si scrivono e basta — altrimenti
rinominare un progetto sarebbe diventato impossibile.

### 2 · La gomma, e la promessa che non si poteva rompere

Non è un attrezzo nuovo: è **lo stesso pennello che invece di aggiungere
toglie**, e toglie **solo dal livello di ritocco**. La foto sotto resta intatta.
Una gomma che avesse intaccato l'originale sarebbe stata la contraddizione
peggiore possibile del ritocco non distruttivo.

Un dettaglio che non si vede e senza il quale non funziona: cancellando, il
canvas di lettura torna a mostrare la foto originale in quel punto. Senza,
la passata successiva avrebbe ripescato i pixel appena cancellati.

E la gomma **non pretende una sorgente**: chiedere di sceglierne una per
cancellare non avrebbe avuto senso.

### 3 · La pressione della penna, e il caso che rovinava tutto

Con una penna grafica l'intensità segue la mano. Ma **il mouse riporta pressione
0,5 fissa** e certi browser riportano 0: presa alla lettera, un mouse avrebbe
dipinto per sempre a metà intensità — o a zero, cioè non avrebbe dipinto. Il
difetto sarebbe stato «il timbro è diventato debole», senza nessun indizio.

Solo `pointerType: "pen"` con una pressione diversa dai valori fissi è una penna
che sta davvero misurando. Chi non ne ha una non deve accorgersi che questa
funzione esiste.

Quindici prove nuove sulle regole pure, timbro **17/17** in browser.

### 4 · Il ramo principale rosso, due volte, e nessuna delle due per il codice

**Un selettore agganciato a una parola tradotta.** Il menu delle schede aveva
`aria-label="menu"` — inglese fisso su trentadue lingue — e una sessione
parallela l'ha giustamente tradotto. Quattro file di prova cercavano quel testo:
tradurre una parola li ha rotti **senza dare nessun errore**, solo un
`TimeoutError` in CI un'ora dopo. Il rimedio non è rimettere l'inglese: il
pulsante ha ora `data-testid="card-menu"`. Un identificatore di prova non è
contenuto — non si traduce, e chi lo tocca sa di toccare un contratto.

**Un `git add -A` con due sessioni sullo stesso clone.** Ha spinto la release
`-33` a metà: quattro documenti aggiornati, cinque fermi. Il gate di coerenza ha
fatto esattamente il suo mestiere — 52/61 e ramo rosso. Da adesso: `git add` con
i percorsi espliciti, mai `-A`, finché c'è più di una sessione.

### 5 · La verifica anti-SSRF passava senza verificare niente

La più importante del file, e mentiva. Il proxy immagini risponde 403 per due
motivi diversi — `bad-signature` e `host-not-allowed` — e il test guardava solo
il **numero**. Con i segreti disallineati, `example.com` veniva respinto per la
firma: la richiesta non arrivava mai al controllo dell'host, ma il test scriveva
OK. **Se qualcuno avesse cancellato la whitelist, sarebbe rimasto verde.**

Una verifica che passa per il motivo sbagliato è peggio di una che non c'è: una
che manca si vede, una che mente no. Ora ogni controllo pretende il codice
d'errore giusto. Provato sul serio — server avviato con un segreto noto,
**26/26**, con `host-not-allowed` verificato davvero.

## ✅ RELEASE 2026.07.27-33 — Cockpit 3, il seguito: le azioni escono dal menu

L'intervento 3 era chiuso «sette su nove» nella `-30`. Restava la parte che
Marco aveva scritto per prima, ed era la più concreta:

> «Al passaggio del mouse comparirebbe una barra rapida: Modifica · Anteprima ·
> Duplica · Ridimensiona · Condividi · ••• […] **Le azioni importanti non
> emergono.**»

### 1 · Sei azioni al posto di un pulsante solo

Al passaggio del mouse compariva **un solo pulsante**, il `•••`. Duplicare,
rinominare, archiviare, pubblicare: tutto dietro due clic e la lettura di un
menu. Un'azione che si fa dieci volte al giorno dietro un menu è un'azione che
si smette di fare.

Sta in `card-quick-actions.tsx` e non dentro la griglia: `projects-view.tsx` ha
un budget bloccante, e una barra di sei azioni scritta lì dentro sarebbero cento
righe in più. Qui costa due righe di montaggio — la stessa regola dei sette
split dell'editor.

### 2 · Tre decisioni che cambiano il comportamento

**«Ridimensiona» non è costato logica nuova**: riusa `?strumento=settings`, il
deep-link della `-25`. Il test unitario lega le due cose, perché se quel
parametro cambiasse nome il pulsante aprirebbe l'editor **senza pannello e senza
errore**.

**«Anteprima» compare solo sui progetti pubblici**: `/d/<id>` esiste solo per i
pubblicati, mostrarla sempre manderebbe metà delle volte su una pagina che non
c'è.

**«Condividi» fa due cose e lo dice**: copia il link se è già pubblico, pubblica
se non lo è. Un pulsante che pubblica in silenzio sarebbe un tranello. E se gli
appunti non sono disponibili (http, incognito) **mostra il link** invece di dire
«non riuscito» lasciando la persona senza niente in mano.

### 3 · Il difetto che nessuno dei controlli avrebbe visto

Alla prima scrittura la barra era posizionata dentro la card intera invece che
dentro l'anteprima: compariva **sopra titolo e metadati**, cioè copriva proprio
le informazioni che servono per decidere su quale progetto agire.

`tsc` pulito, eslint pulito, test verde: «esiste», «è visibile», «si clicca»
erano tutti veri. L'ho trovato **misurando i rettangoli**: barra fino a 677,
metadati da 649. Adesso la misura sta **dentro** il test (581 contro 649), così
un ritorno indietro diventa rosso invece che silenzioso.

È la stessa lezione del timbro, in una forma nuova: un test che verifica
l'esistenza non verifica l'utilità.

### 4 · Uno stato che non ho inventato

Marco chiedeva «Bozza, Pubblico, Programmato, Template». Ne mostro **tre**: la
pubblicazione programmata **non esiste**, e un badge che non può mai comparire è
peggio di un badge mancante. Mancava «Bozza», che è lo stato della maggior parte
dei progetti: senza, la card diceva lo stato solo quando era eccezionale.

### 5 · «+ Crea» sempre visibile, e un `aria-label` inglese su 32 lingue

Da Bacheca, Reputazione, Studio Video o Supporto si poteva cominciare un
progetto solo tornando prima alla schermata iniziale. Porta ai tre percorsi del
Cockpit invece di creare al volo un foglio bianco: quella sarebbe una scelta
presa al posto di chi clicca.

Nel farlo è saltato fuori che il `•••` aveva `aria-label="menu"` **fisso in
inglese**: su trentadue lingue uno screen reader diceva «menu», e «menu» da solo
non dice menu di che cosa.

### 6 · La suite di accessibilità è ballerina, e non è colpa di questa release

`test:e2e:a11y` è fallita durante la verifica. **Stesso codice, stesso build,
tre esecuzioni: `/support`, poi otto pagine su mobile, poi zero.** Le pagine
coinvolte — `/privacy`, `/termini`, `/sign-in`, `/attestato` — non montano una
riga di Dashboard.

Un gate che dice cose diverse a ogni giro è peggio di un gate assente: la prima
volta lo si indaga, la seconda lo si rilancia, la terza si smette di leggerlo.

Una cosa vera l'ha però trovata, ed è misurata: nel riquadro d'errore
dell'accesso `text-destructive` su `bg-destructive/15` dà **4,32** contro i
**4,5** richiesti. Chi sbaglia la password legge il perché in un rosso troppo
chiaro. **Non l'ho corretto**: basta portare `--destructive` da `45%` a `40%`
(contrasto 5,22, stessa tinta), ma è un colore del marchio e la decisione è di
Marco.

### 7 · Due sessioni sullo stesso repository

Mentre lavoravo, un'altra sessione ha committato con `git add -A` e ha
**inglobato i miei file a metà** (`card-quick-actions.tsx`, il test, le chiavi
i18n) dentro un commit sul timbro clone. Poi il ramo principale è diventato
rosso — la mia traduzione dell'`aria-label` aveva rotto quattro test che
cercavano il `•••` per la stringa inglese — e la stessa sessione l'ha corretto
in `a5c2b8f`.

Nessun lavoro è andato perso, ma la storia è mescolata e per un po' `main` è
stato rosso. Va detto perché è una condizione che si ripete finché due sessioni
scrivono insieme, non un incidente isolato.

### Verifica

`tsc` pulito · eslint pulito · **barra rapida 20/20 in browser** · dashboard
multipagina 15/15 e organizzazione 21/21 col flusso nuovo · unit +4 in
`tests/card-quick-actions.test.ts` · coerenza roadmap · budget rispettati.

### Cosa resta dell'intervento 3

Le **sezioni** dell'elenco («Continua a lavorare», «Condivisi con te»,
«Pubblicati» come raggruppamenti, non come filtri) e la **riga principale**
Tutti · Recenti · Preferiti · Condivisi · Pubblicati. Restano scritte così
invece di essere dichiarate chiuse.

## ✅ RELEASE 2026.07.27-32 — la verifica trova due cose, e la seconda è grossa

Marco ha chiesto di verificare il lavoro. Rieseguire i verdi non è una verifica:
quello che serviva era cercare **ciò che è rotto senza dirlo**. Ha trovato due
cose.

### 1 · Quattro funzioni su cinque non avevano nessuna prova in browser

Di quanto consegnato ieri e oggi, solo le **maschere pronte** avevano una prova
che fossero raggiungibili e funzionanti. Ricolorazione, statistiche, blocchi e
«i miei blocchi» avevano `tsc` pulito, unitari verdi, budget rispettati — e
nessuno che avesse mai verificato **che premendo il pulsante succedesse
qualcosa**.

È la classe di difetto che sul timbro clone è costata **tre consegne**.

`e2e/smoke-editor-additions.mjs`, nove verifiche. Non che la funzione esista:
che **faccia**. Il numero di oggetti sul foglio prima e dopo, la percentuale
scelta che finisce davvero nell'anello, i colori che cambiano davvero.

Buona notizia: **funzionano tutte, 9/9**. Ma questo si sapeva solo adesso.

### 2 · «Da completare» non avrebbe segnalato mai un progetto senza nome

Il difetto vero, e in silenzio. La regola confrontava il nome con «senza
titolo» e «untitled». Il nome che l'editor mette davvero è
`t("dash.untitled")` — cioè **«Progetto senza titolo»** in italiano e «Untitled
project» in inglese, più altre trenta stringhe nelle altre lingue.

Nessuna delle due combaciava. Il pannello non avrebbe mai mostrato quella riga,
e sarebbe sembrato semplicemente «vuoto perché è tutto a posto».

Ora l'etichetta la passa **chi conosce la lingua** — il componente ha `t`, la
regola no. Una regola che prova a indovinare la lingua è una regola che sbaglia.
Tre test nuovi usano le **stringhe vere dei dizionari**, che è ciò che mancava:
i primi test usavano nomi inventati che combaciavano per caso.

### Il resto della verifica

CI verde su tutte le consegne della giornata · `tsc` pulito · eslint pulito ·
unit **675/675** · contratto plugin 11/11 · coerenza roadmap 57/57 · 0 pagine
pubbliche che leggono il database senza cache · 0 selezioni pesanti non
giustificate · budget rispettati · `npm run staging` verde su tutte e otto le
suite.

## ✅ RELEASE 2026.07.27-31 — «Da completare»: cosa manca, detto prima

Prima parte dell'intervento 4 del Cockpit, che era la voce 2 della richiesta.

È l'opposto di una notifica. Una notifica dice «è successo qualcosa»; questa
dice **«manca qualcosa, ed ecco cosa»**. Chi apre la Dashboard non ricorda di
avere tre bozze senza nome di due settimane fa: gliele deve dire lo schermo.

### Le tre regole che rendono utile un elenco del genere

**Solo cose vere, mai supposizioni.** «Forse volevi pubblicarlo» è fastidioso e
si impara a ignorarlo. «Questo è pubblico e non ha la versione verticale» è un
fatto, e si agisce.

**Ognuna con la sua azione.** «Mostrameli» restringe l'elenco a quei progetti.
Un avviso che dice cosa manca senza offrire il modo di rimediare fa fare il
doppio del lavoro: leggere, e poi andarseli a cercare.

**Silenzio quando non c'è niente da dire.** Se non c'è nulla, la sezione non
compare affatto. Un pannello che trova sempre qualcosa da segnalare diventa
rumore in una settimana, e da quel momento non lo guarda più nessuno — nemmeno
quando avrebbe ragione.

### Le quattro cose che guarda, e in che ordine

Prima quello che **gli altri vedono già** — un progetto pubblico incompleto è
online adesso — poi quello che riguarda solo chi lavora:

1. pubblicati senza versione verticale (sul telefono si vedono tagliati);
2. pubblicati senza anteprima (nella galleria sembrano vuoti);
3. progetti che si chiamano ancora «Senza titolo»;
4. bozze ferme da due settimane.

**Quattordici giorni e non tre**: un progetto lasciato lì tre giorni è normale,
non è un problema. Segnalarlo troppo presto trasforma l'elenco in un rimprovero,
e a un rimprovero quotidiano si smette di guardare.

Le regole stanno in `project-health.ts`, pure e con diciotto test — fra cui
quello che verifica il silenzio, e quello che verifica che una bozza senza nome
**e** ferma produca una riga sola invece di due.

### Cosa resta dell'intervento 4

Pacchetti campagna multi-formato, controllo qualità con punteggio e barra Ctrl+K
restano nella coda, alle voci 2, 3 e 4. Sono tre lavori distinti, non tre
dettagli di questo.

### Verifica

`tsc` pulito · eslint pulito · unit **672/672** (18 nuovi) · coerenza roadmap ·
budget rispettati · `npm run staging` verde su tutte e otto le suite.

## ✅ RELEASE 2026.07.27-30 — Cockpit, intervento 3: due menu al posto di dieci pulsanti

Voce 1 della richiesta di Marco. **Sette su nove.**

### Prima di tutto: due parti su cinque c'erano già

Andando a scriverle è venuto fuori che il **titolo modificabile sul posto** e le
**azioni rapide al passaggio del mouse** erano state consegnate il 18/7 e
funzionano. Rifarle sarebbe stato lavoro buttato, e dire di averle fatte sarebbe
stato peggio.

Restavano tre: i filtri, l'anteprima, la barra laterale.

### Filtra e Ordina, con la difesa contro il rischio che creano

Dieci controlli affiancati non si leggono come dieci scelte: si leggono come
rumore. Adesso sono due pulsanti.

Ma nasconderli crea un problema serio: **un filtro attivo diventa invisibile**.
«Non trovo più il volantino» quando in realtà è nascosto da un filtro
dimenticato è il modo più veloce di far credere che il programma abbia perso il
lavoro. Tre difese, tutte visibili senza aprire niente:

· il pulsante porta **quanti** filtri sono attivi;
· sotto la barra compaiono le etichette di **quali**, ognuna con la sua crocetta;
· «togli i filtri» azzera tutto in un colpo.

E sul secondo pulsante c'è il **criterio corrente** invece della parola
«Ordina»: si sa com'è ordinato l'elenco senza aprirlo. La barra è appiccicata in
alto, così scorrendo un elenco lungo i comandi restano raggiungibili.

### Un difetto trovato mentre lo scrivevo

Il menu salvava l'**etichetta tradotta** del formato, mentre il filtro confronta
con la **chiave**. Non avrebbe dato errore: avrebbe dato zero progetti trovati,
sempre, e in silenzio. È la stessa famiglia di difetti del timbro — corretto
prima di consegnare.

### Anteprima più grande e barra laterale apribile

Una colonna in meno sugli schermi larghi e un riquadro più alto: su quattro
colonne le anteprime erano francobolli, e per capire quale fosse il volantino
giusto bisognava leggere il titolo invece di guardarlo.

La barra laterale si apre con le parole accanto alle icone. **Apribile e non
aperta**: sempre aperta costa 130 pixel a chi la conosce a memoria, e su un
portatile quei pixel sono anteprime in meno. La scelta **resta**, perché
chiederla a ogni apertura sarebbe una domanda ripetuta ogni giorno.

### Verifica

`tsc` pulito · eslint pulito · unit **654/654** (15 nuovi) · dashboard **21/21**
in browser · coerenza roadmap · budget rispettati · `npm run staging` verde su
tutte e otto le suite.

## ✅ RELEASE 2026.07.27-29 — blocchi di contenuto e «i miei blocchi»

Voce 5 della richiesta di Marco, C2 e C3 del confronto. **Sei su nove.**

Un modello è una pagina intera: o ti va bene o non ti serve. Un **blocco** è un
pezzo mezzo disegnato — intestazione, invito all'azione, citazione, piè di
pagina — da lasciar cadere dove serve. È il modo in cui Visme fa comporre una
pagina a chi non sa comporre: non gli chiede di disegnare, gli chiede di
scegliere.

«I miei blocchi» è la stessa idea rovesciata: si salva un pezzo proprio — la
propria intestazione col logo — e lo si ritrova in ogni progetto. Per chi lavora
tutti i giorni vale più di mille modelli, e nessun catalogo può indovinarlo al
posto suo.

### Perché stanno nel browser e non nel database

Un blocco salvato è il JSON di qualche oggetto: pochi kilobyte, ma letti e
riletti. Nel database vorrebbe dire una tabella da migrare, una rotta da
proteggere, e — proprio adesso che la quota Neon è esaurita — altro traffico per
un dato che riguarda **una persona sola**.

Il limite è dichiarato **dentro il pannello**: cambiando browser non ci sono.
È un compromesso vero, e va detto dove si usa, non nascosto in una nota di
rilascio che nessuno legge.

### Quello che arriva dal browser non è dato nostro

Una stringa in `localStorage` può essere stata modificata, può venire da una
versione vecchia, può essere mezza scritta perché il browser si è chiuso durante
il salvataggio. Ogni voce si valida, e quelle rotte si **scartano in silenzio**:
chi ha salvato dieci pezzi in sei mesi non deve perderli perché uno si è scritto
male. Sedici test, fra cui proprio questo.

E un nome già usato **sostituisce** invece di aggiungere: chi salva due volte
«Intestazione» sta correggendo la prima, non creandone una seconda identica da
distinguere a occhio.

### Restano due

**Cockpit interventi 3 e 4** (voci 1 e 2): giornate di lavoro sull'interfaccia
della Dashboard, non ore.

### Verifica

`tsc` pulito · eslint pulito · unit **639/639** (16 nuovi) · coerenza roadmap ·
budget rispettati · `npm run staging` verde su tutte e otto le suite.

## ✅ RELEASE 2026.07.27-28 — cinque voci su nove: traffico, maschere pronte, ricolorazione, statistiche

Marco ha chiesto i lavori da 1 a 9. **Cinque sono chiusi e verificati**, quattro
no — e sotto c'è scritto quali e perché, invece di lasciarlo capire.

### Fatte: 3, 4, 6, 7, 8, 9

**C1 · Maschere pronte** *(voce 3)*. Le maschere esistevano dal 26/7 ma per
usarne una bisognava disegnarsi la forma. Undici sagome cliccabili — otto
riusate dalle cornici porta-foto, tre nuove: anello, croce, ellisse. La scelta
che conta: la sagoma si scala **in modo uniforme**, non deformata per riempire
il riquadro. Un cuore stirato non è un cuore, è un errore che sembra un difetto
del programma. Dieci test puri, e dieci verifiche in browser.

**C5 · Ricolorare tutto il disegno** *(voce 4)*. Il problema vero non era
sostituire: era che lo stesso nero compare nel JSON come `#000`, `#000000`,
`rgb(0,0,0)` e `rgba(0,0,0,1)`. Senza normalizzare, la tavolozza mostrerebbe
quattro voci per un colore solo e il disegno resterebbe **a chiazze** — il
difetto peggiore, perché sembra che il comando funzioni a metà. Sei tavolozze
pronte, e il colore più usato prende il primo della nuova.

**C4 · Numeri e statistiche** *(voce 6)*. Un grafico confronta, una statistica
**dichiara**: anello, barra, pittogramma. La trappola che il test protegge:
l'arco parte da **ore dodici** e gira in senso orario — l'opposto di come lo
disegna la matematica, e sbagliarlo dà un anello che sembra solo «storto».

**D1–D3 · Traffico del database** *(voci 7, 8, 9)*. Il rapporto contava
ventisei selezioni larghe tutte uguali: adesso distingue le tabelle **pesanti**
dalle leggere e accetta un marcatore `egress-ok:` per le letture che devono
esserlo — con il motivo scritto accanto. Quattro delle pesanti erano legittime:
aprire un progetto nell'editor *deve* portarsi via il disegno. Selezioni pesanti
non giustificate: **4 → 0**. E `scripts/project-weight.mjs` dice con un numero
quanto pesano i progetti, perché una migliorìa che non si misura è
indistinguibile da una che non c'è stata.

### Non fatte: 1, 2, 5

· **Cockpit interventi 3 e 4** *(voci 1 e 2)* — sono giornate di lavoro
  sull'interfaccia della Dashboard, non ore. Cominciarle e lasciarle a metà
  sarebbe peggio che non averle cominciate.
· **C2+C3, blocchi di contenuto e «i miei blocchi»** *(voce 5)* — restano in
  coda, sono le prossime.

Le tre restano nella coda canonica, ai posti che avevano.

### Verifica

`tsc` pulito · eslint pulito · unit **623/623** (42 nuovi) · maschere pronte
10/10 in browser · 0 pagine pubbliche scoperte · 0 selezioni pesanti non
giustificate · coerenza roadmap · budget rispettati (`use-editor.ts` 2.310 →
**2.245**: `makeCollage` è uscita per pagare la ricolorazione) · `npm run
staging` verde su tutte e otto le suite.

## ✅ RELEASE 2026.07.27-27 — la coda dice tutto quello che c'è da fare

Nessuna funzione nuova: una messa in ordine. Marco ha chiesto di aggiornare la
roadmap con i task nuovi, e controllando è venuto fuori che **tre gruppi di
lavori erano stati proposti in chat e mai scritti da nessuna parte**.

È un difetto che si paga tardi e in silenzio: una proposta che vive solo in una
conversazione sparisce alla conversazione dopo. Chi riprende il lavoro — io fra
una settimana, o chiunque altro — legge la roadmap, non la chat.

### Che cosa mancava

**Le cinque voci del confronto con Visme (C1–C5)** stavano in una tabella
dell'analisi ma **non nella coda canonica**: quella che si legge per decidere
cosa fare dopo. Una voce in una tabella laterale è una voce che nessuno vede.

**Il seguito sul traffico del database.** La misura del 26/7 aveva trovato
ventisei selezioni che portano via tutte le colonne quando ne servono tre, e le
liste di progetti che se le tirano dietro. Risolte le cinque pagine pubbliche, il
resto era rimasto in una frase della consegna.

**Le rifiniture del timbro clone.** Tre cose emerse mentre lo si aggiustava —
scorciatoie da tastiera per raggio e durezza, una gomma sul livello di ritocco,
la pressione della penna grafica — proposte e mai messe in fila.

### Adesso stanno tutte nella coda numerata

Voci **15, 16 e 17**, con il dettaglio nelle tabelle C e D. La coda canonica è
l'unico posto che conta: se un lavoro non è lì, non esiste.

### E un documento era rimasto due release indietro

`docs/CONDIVIDERE-CON-CHATGPT.md` portava ancora la versione **24**: le consegne
25 e 26 lo avevano dimenticato, e nessun controllo se n'era accorto. È il
documento che dice a un assistente esterno che cosa esiste già — se resta
indietro, quell'assistente propone cose fatte, che è il modo più rapido di far
perdere tempo a tutti.

Adesso c'è un controllo che pretende la **stessa stringa di versione in tutti e
otto** i documenti. Non guarda il contenuto, guarda la versione: è meccanico
apposta, perché un controllo che richiede giudizio non si esegue da solo. Il
gate di coerenza passa da 49 a **57 verifiche**.

### Verifica

`tsc` pulito · eslint pulito · unit **581/581** · traffico DB: 0 pagine
pubbliche scoperte · contratto plugin 11/11 · **coerenza roadmap 57/57** ·
budget rispettati · `npm run staging` verde su tutte e **otto** le suite.

## ✅ RELEASE 2026.07.27-26 — Creative Cockpit, interventi 1 e 2

Marco ha mandato un'analisi completa della Dashboard con mockup e quattro
interventi in ordine di priorità. Questa release chiude i primi due.

La frase che è la specifica vera di tutto il resto:

> **La dashboard non deve mostrare tutto ciò che l'utente ha fatto. Deve suggerirgli la cosa migliore da fare adesso.**

### 1 · Il blocco viola è stato cancellato, non nascosto

`src/app/(dashboard)/hero.tsx` non esiste più. «Che cosa vuoi creare oggi?» era
gradevole e non accompagnava nessuno: occupava mezza schermata per fare una
domanda a cui non dava strumenti per rispondere.

Al suo posto `src/app/(dashboard)/cockpit/`, due colonne:

**«Riprendi da dove avevi lasciato»** — anteprima cliccabile dell'ultimo
progetto, titolo, formato, misure, ultima modifica, pagine, e una **frase** di
stato. Una frase, non un pallino: «Il progetto è pronto per essere completato»
dice cosa fare; un badge grigio «bozza» no. Poi una sola azione primaria
(**Continua a modificare**) e tre secondarie: Anteprima, Duplica, Pubblica.

**«Crea qualcosa di nuovo»** — i tre percorsi (*Crea con l'AI*, *Parti da un
template*, *Crea un progetto vuoto*) e **sotto** i formati rapidi. Prima la
dashboard offriva solo la seconda metà della frase di Marco: sei icone di
formato. Chi non sapeva ancora *come* cominciare doveva scegliere una misura in
pixel per scoprirlo.

### 2 · Le cose che avrei sbagliato se non le avessi decise adesso

**a) Senza progetti la scheda cambia mestiere.** Una scheda «riprendi» vuota
sarebbe peggio del blocco viola che sostituisce: a chi si è appena registrato
mostrerebbe un buco al centro della pagina. Diventa un invito e manda a destra.
È il caso che rompe tutte le testate di questo tipo, ed è l'ultima verifica del
test nuovo.

**b) «Pubblica» quando è già pubblico lo DICE**, invece di sparire. Un'azione
che scompare senza spiegazione sembra un guasto.

**c) L'ora è quella di chi guarda.** Il saluto si calcola nel browser dopo il
mount: renderizzato sul server, avrei detto «buongiorno» a chi ha le 22, col
fuso del server. Prima dell'idratazione non si saluta per fascia oraria — meglio
niente che l'ora di un altro.

**d) La query dell'ultimo progetto NON è una lettura in più.** Usa la stessa
chiave react-query di `ProjectsSection`, quindi le due richieste si fondono. I
parametri sono scritti espliciti e uguali proprio per questo: cambiarne uno
aggiungerebbe in silenzio una lettura per ogni apertura della Dashboard —
esattamente la voce che ha esaurito la quota Neon il 26/7.

### 3 · La ricerca è uscita dal blocco di creazione

Stava dentro, col segnaposto «Cerca tra i tuoi progetti…»: sembrava servire a
creare, e invece cercava. Ora è in cima, staccata.

La ricerca dei **formati** (scrivi «biglietto» e compaiono i formati pronti da
creare) continua a funzionare, e i `data-testid` sono rimasti quelli: sono
contratto di `test-format-search` e `test-mobile-recovery`. Cambia posto, non
comportamento.

### 4 · Template sopra Quest, e Quest compressa

L'ordine era: testata → progetti → **Quest** → template. I template arrivavano
dopo un blocco di gradiente viola alto mezza pagina, cioè quando chi cercava un
punto di partenza aveva già smesso di cercarlo. Ora: testata → progetti →
**template** → Quest.

Quest mostra livello, XP, barra e «Vedi missioni». Misurato dal test: **111 px da
chiusa**.

**Niente è stato buttato.** Sfide della settimana, attestati e Sala dei Trofei
sono gli stessi, dietro un clic. Comprimere non è tagliare: buttare le sfide
avrebbe risolto il problema dello spazio creandone uno peggiore.

`test-quest-v2` e `test-dashboard-pages` ora aprono il pannello prima di
guardarci dentro. **Non è un test aggiustato per far passare il codice**: è il
flusso che è cambiato. E `test-dashboard-pages` verifica anche il contrario —
che il pannello esteso **non** sia aperto di suo, cioè proprio la cosa che Marco
ha segnalato.

### 5 · L'anteprima di sviluppo mostra il prodotto vero

`/dev/dashboard-preview` usava ancora il blocco viola — ed è la pagina su cui
girano i test della Dashboard. Lasciarlo lì avrebbe tenuto verdi dei test su una
schermata che non esiste più: la stessa famiglia del difetto di ieri sull'audit
SEO. Un controllo che guarda il posto sbagliato non è un controllo.

### 6 · Un difetto trovato da un test unitario, prima di qualunque utente

`resumeStateKey` riconosceva il nome predefinito con
`/^(untitled|senza titolo)/i`. Sbaglia in **tutte e trentadue** le lingue tranne
l'inglese — e anche in italiano, perché la stringa è «**Progetto** senza titolo»
e l'ancora `^` non la prende; in tedesco è «Unbenanntes Projekt», che non
somiglia a nessuno dei due pattern.

Adesso la funzione riceve `t("dash.untitled")` e confronta con quella: l'unico
modo che non indovina. Il test l'ha bocciata al primo colpo — ed è il tipo di
difetto che nessun `tsc` e nessun lint può vedere, perché il codice era
perfettamente valido e semplicemente sbagliato.

### 7 · Il budget ha bloccato la consegna, e ha fatto bene

La miniatura del Cockpit è un `<img>` grezzo — le miniature sono `data:` URL o
URL di storage arbitrarie, i due casi che `next/image` non gestisce senza
dichiarare ogni host — quindi una soppressione ESLint in più: **48 su 47**, e
`npm run check` si è fermato.

Non ho alzato il tetto. Le tre soppressioni identiche (griglia progetti, lista
progetti, scheda «riprendi») sono diventate **una**, in
`app/(dashboard)/thumb-img.tsx`: 48 − 3 + 1 = **46**, e il tetto è sceso con
loro. È la regola del progetto applicata a me: una funzione nuova paga il suo
posto invece di alzare il numero. Un tetto che si alza e non torna giù smette di
significare qualcosa.

### Due volte lo stesso falso rosso, e adesso è scritto

`test-roadmap` è diventato rosso due volte oggi, sempre per la stessa ragione:
avevo cambiato la versione **mentre** staging girava. La build viene fatta
all'inizio, le suite girano contro quella, e il test confrontava la versione
nuova con la pagina vecchia. Nessun difetto, due giri di verifiche buttati.
Adesso sta in `CLAUDE.md`: si scrive prima, poi si lancia.

### Verifica

`tsc` pulito · eslint pulito · unit **581/581** (13 nuovi in
`tests/cockpit.test.ts`) · **Cockpit 19/19 in browser** · Quest V2 e Dashboard
multipagina verdi col flusso nuovo · pagine-strumento 47/47 · audit SEO · audit
runtime 0 vulnerabilità · coerenza roadmap **49/49** · budget rispettati con il
tetto ESLint **sceso** a 46 · `npm run staging` verde su tutte e otto le suite.

`e2e/test-cockpit.mjs` segue il pulsante primario **fino al progetto giusto**:
un pulsante che apre l'editor generico sarebbe verde a un controllo sbadato e
sbagliato per chi lo usa. Ed è lo stesso test che misura l'altezza di Quest da
chiusa — perché «non deve dominare la pagina» si verifica solo misurandolo.

### Cosa resta dei quattro interventi

| # | Intervento | Stato |
|---:|---|---|
| 1 | Testata «riprendi» + tre percorsi | ✅ fatto |
| 2 | Template sopra Quest, gamification compressa | ✅ fatto |
| 3 | Card, filtri in due menu, azioni rapide, sidebar espandibile | ⬜ prossimo |
| 4 | «Da completare», campagne, controllo qualità, barra Ctrl+K | ⬜ |

Dell'intervento 2 resta la parte che **ha bisogno di dati**: «Scelti per te» si
può fare dai progetti recenti; «Per il tuo brand» e «Continua la tua campagna»
aspettano il **Brand Kit**, che non esiste — era la spunta falsa trovata ieri — e
resta il blocco 5 della coda.

## ✅ RELEASE 2026.07.27-25 — gli strumenti hanno una porta d'ingresso

Punto **14** della coda del 26/7: pagine dedicate a collage, sottotitoli e
diagrammi, come si era fatto per il generatore. Nel farlo sono usciti due
difetti che valgono più delle pagine.

### 1 · Il problema non era la pagina: era come si arriva allo strumento

Collage e diagrammi esistevano da giorni. Per usarli bisognava creare un
progetto e poi indovinare quale dei ventiquattro pannelli aprire — il collage
sta dentro «Cornici», che nessuno andrebbe a cercare.

Adesso `/collage`, `/diagrammi` e `/sottotitoli` hanno una pagina loro, e il
pulsante **apre l'editor col pannello già aperto**. Lo apre sulla **demo**:
l'unica superficie dell'editor che funziona senza account. Chi cerca «fare un
collage online» vuole farlo, non registrarsi prima di sapere se gli serve.

### 2 · `?strumento=<id>`, e le tre cose che rendono il link affidabile

`src/features/editor/plugins/editor-tool-link.ts`. Funziona su `/demo` e su
`/editor/<id>` (serve a chi si registra dalla pagina-strumento e vuole
ritrovarsi lo stesso pannello, e a un link mandato a un collega).

**a) L'elenco si deriva dal manifesto.** Non è una lista scritta a mano: uno
strumento nuovo entra o resta fuori da solo, senza che nessuno se ne ricordi.

**b) Gli strumenti che pretendono una selezione restano fuori.** Timbro,
bacchetta, riempimento, filtro: `onClearSelection` nell'editor li richiude nello
stesso fotogramma in cui si aprono, perché senza niente selezionato non hanno su
cosa lavorare. `?strumento=clone-stamp` sarebbe un link rotto **che non dà alcun
errore** — la famiglia di difetti che qui è già costata tre consegne. Il filtro
sta nel modulo che legge la URL, non nella pagina che costruisce il link:
altrimenti la prossima pagina ricomincia da zero.

**c) Passa da `onChangeActiveTool`, non da `setActiveTool`.** È la stessa strada
del clic, quindi la modalità disegno si accende come deve invece di mostrare un
pannello su un foglio che non disegna. E l'effetto si disarma dopo il primo
colpo: `onChangeActiveTool` cambia identità a ogni cambio di strumento, e senza
il fermo riaprirebbe il pannello che l'utente ha appena chiuso.

Un valore inventato non è un errore: si ignora e l'editor si apre normalmente.

### 3 · Difetto: lo Studio Video era fuori dai motori — e fuori dal gate

`/video` non aveva **niente**. Nessun titolo, nessuna descrizione, nessun
canonical — quindi dichiarava la home come originale, che equivale a chiedere di
non essere indicizzata — e **nessuna riga in sitemap**. Una superficie intera
del prodotto, invisibile.

La parte che serve ricordare non è il difetto: è perché è sopravvissuto
all'audit. **L'audit SEO del 25/7 legge la sitemap** e controlla le URL che ci
trova. `/video` non c'era, quindi non l'ha mai guardata, e ha continuato a
riportare 26/26 verdi. Un gate vede solo dove lo si punta, e **l'elenco a cui lo
si punta va riletto insieme al gate**: averne uno non basta.

Corretto in tre punti: `src/app/video/layout.tsx` (lo Studio è un client
component e non può esportare `metadata`, quindi lo fa il layout — stesso schema
di `/demo` e `/gallery`), la sitemap, e **`test:seo` ora gira in CI** invece che
solo dentro `npm run staging`, cioè solo su richiesta.

### 4 · Difetto: venti schede di `docs/STATO.html` erano scolorite

L'HTML usava `warn` (20 volte), il CSS conosceva solo `wait` (4). Tutte le
schede ambra si vedevano come schede neutre, e le loro etichette come testo in
grassetto senza pillola. Su una pagina che esiste **per dare lo stato a colpo
d'occhio**, tutto verde e nessun ambra è una pagina che mente. Nessun errore da
nessuna parte: il CSS ignora in silenzio una classe che non conosce.

### 5 · La coda pubblica prometteva il passato

Quattro voci in «in programma» erano già live: Bacheca/Kanban, sottotitoli
video, strumenti pro in stile Adobe, Quest V2. Spostate fra le cose fatte.

### Verifica

`tsc` pulito · eslint pulito · unit **568/568** (11 nuovi) · **pagine-strumento
47/47 in browser** · audit SEO su sitemap allargata · audit runtime 0
vulnerabilità · contratto plugin · coerenza roadmap · budget rispettati.

`e2e/test-tool-pages.mjs` **segue il pulsante fino dentro l'editor** e guarda
che il pannello sia aperto sul foglio vivo. Controllare che la pagina rispondesse
200 avrebbe dato verde anche con un pulsante che non apre niente: è precisamente
l'errore del timbro clone, e non si ripaga due volte.

### 6 · Difetto: `npm run staging` non si poteva lanciare due volte di fila

Il primo tentativo si è fermato subito: «c'è un altro server acceso su :3000».
Era il fermo aggiunto nella `-17b`, e ha fatto il suo lavoro. Ma alla seconda
esecuzione ha ridetto la stessa cosa — e il server acceso, questa volta, era il
**suo**.

`server.kill()` non basta: su Windows il server parte con `shell: true`, quindi
il figlio è `cmd.exe` e `kill()` chiude **lui**, non il `next start` che tiene la
porta. Ogni esecuzione lasciava :3000 occupata, e la successiva veniva fermata
dal proprio predecessore. Il comando che CLAUDE.md indica come **la** verifica
canonica era usabile una volta per riavvio.

Ora `stopServer()` usa `taskkill /T /F` su tutto l'albero (il nipote è quello che
ascolta) e `child.kill()` altrove. Nello stesso giro è andato via il
`process.exit()` secco, che su Windows tronca stdout e può far morire libuv con
`Assertion failed: !(handle->flags & UV_HANDLE_CLOSING)`: il codice di uscita che
arrivava fuori non era quello vero — un verdetto falso proprio nel punto che
esiste per evitarne uno.

### 7 · Difetto: una spunta falsa nell'analisi della concorrenza

`docs/ANALISI-CONCORRENZA-2026-07.md` dava **Brand Kit** come ✅. Non esiste:
nessun codice, nessuna chiave di traduzione, niente. L'ho trovata cercandola nel
repository invece di fidarmi della riga — che è la stessa cosa che ha fatto
emergere le sei voci già consegnate nella coda.

Quel documento entra nel controllo di coerenza proprio perché **dice al futuro
quali funzioni esistono già**: una spunta sbagliata lì è peggio di una riga
mancante, perché fa cancellare dalla coda un lavoro che nessuno ha fatto. E la
richiesta del 27/7 di Marco («Per il tuo brand»: template che usano logo, colori,
caratteri e contatti) lo dà per esistente. È entrato in coda come **blocco 5**,
prerequisito di quel punto.

### Un falso rosso che era mio

`e2e/test-tool-pages.mjs` bocciava la navigazione verso `/video`: aspettava un
`h1` che **la pagina di partenza aveva già**, quindi tornava subito e i controlli
guardavano ancora `/sottotitoli`. Corretto con `waitForURL`, e la trappola è
finita in `CLAUDE.md`: per una navigazione si aspetta la URL, non un selettore
che potrebbe esistere da entrambe le parti.

### Cosa posso fare autonomamente adesso (coda RISCRITTA al 27/7)

Non allungata: **riscritta**. La coda del 26/7 elencava quattordici voci di cui
**sei erano già consegnate** dalle release 18-25 — cronologia del generatore,
inviti senza account, settimo split, timbro/bacchetta/cornici, notifica in-app
di invito e passaggio di stato, pagine-strumento. Le ho verificate nel codice
una per una prima di toglierle, non fidandomi delle spunte.

Una coda che ripropone il lavoro fatto non è una coda: è rumore, e chi la legge
smette di fidarsi anche delle righe giuste.

In cima c'è il **Creative Cockpit** chiesto da Marco il 27/7 (specifica integrale
in `ROADMAP.md` → «RICHIESTA NUOVA DI MARCO (27/7)»).

> **Aggiornata dalla release 26:** interventi **1 e 2** del Cockpit chiusi.

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| **1** | **Cockpit, intervento 3**: schede con azioni rapide e titolo modificabile sul posto, dieci filtri raccolti in due menu con barra sticky, sidebar espandibile con badge | Nessuno: interamente nel repository |
| **1b** | **Cockpit, intervento 4**: «Da completare», campagne, controllo qualità, Ctrl+K (voci 2-4) | Nessuno |
| 2 | Controllo qualità del progetto con punteggio e correzione automatica | Il «correggi da solo» va deciso caso per caso |
| 3 | Barra comandi Ctrl+K che cerca **ed esegue** | Nessuno: il command-layer serializzabile esiste già |
| 4 | Pacchetti campagna multi-formato in una card sola | Nessuno per la V1 senza generazione cloud |
| 5 | Brand Kit — prerequisito del «Per il tuo brand» che Marco dà per esistente | Nessuno |
| 6 | Ricompense concrete per Quest | Crediti AI e premi esterni sono una decisione commerciale |
| 7 | Calibrazione MUSA V2 su dati simulati e confronto | La calibrazione vincente richiede dati beta reali |
| 8 | Azioni di moderazione vere sulla coda antifrode | Le regole definitive sono una scelta di prodotto |
| 9 | Editoriale en/it/pt/ru; arabo/RTL e CJK | QA madrelingua finale è esterna |
| 10 | Voto/moderazione roadmap e ciclo ticket→rilascio | Regole editoriali definitive sono una scelta di prodotto |
| 11 | SDK plugin interno, permessi e sandbox | Marketplace e firma terzi sono una fase successiva |
| 12 | Workflow n8n esportabili, SEO tecnico, monitoraggio release | Installazione remota/Search Console richiedono accessi tuoi |
| 13 | Collegamento dell'adapter Redis/VPS del rate-limit | L'attivazione richiede l'infrastruttura |
| 14 | Animazioni + export GIF/video, mockup di prodotto, penna con curve | Nessuno |

**Serve Marco:** certificato Let's Encrypt per `mail.immaginia.com` in Plesk +
«proteggi il server di posta» (oggi il TLS è autofirmato e l'invio viene
rifiutato) · DKIM nella zona ServerPlan · SSH al VPS e Cloudflare per il cutover
· account Apple/Google e Team ID · licenza dei contenuti pubblici · pagamenti e
contratti prima di marketplace o ricompense a pagamento.

## ✅ RELEASE 2026.07.26-24 — dove va il traffico di Neon, e come farlo scendere

Neon ha esaurito i 5 GB mensili di trasferimento del piano gratuito e ha
avvisato che il compute rischia la sospensione. Tre lavori, nell'ordine giusto:
prima **misurare**, poi togliere il peso, poi togliere le letture.

### 1 · Misurare — e perché la misura non interroga il database

`scripts/db-egress-audit.mjs`. Sembrerebbe naturale collegarsi a Neon e guardare
le tabelle: sarebbe sbagliato due volte. Interrogarlo **consuma altro traffico**
proprio mentre è esaurito, e il peso delle righe non dice quante volte vengono
lette. Il traffico è `peso × letture`, e le letture stanno nel codice.

Il rapporto ha risposto subito, e la risposta era netta:

| | |
|---|---|
| pagine e rotte che leggono il DB | 6 |
| **di queste, senza cache** | **5 — tutte pubbliche** |
| selezioni che portano via tutte le colonne | 26 |

Cinque pagine pubbliche che interrogavano Neon **a ogni singola visita**: la
scheda di ogni design, ogni profilo, le loro immagini di anteprima, le miniature
dei modelli. Sono le voci che crescono da sole — ogni visitatore, ogni crawler,
ogni anteprima di link incollato su WhatsApp è una lettura.

### 2 · Le immagini escono dal database

La miniatura era già stata spostata su storage a luglio. Restava il pezzo grosso:
le immagini **dentro** il disegno. Ogni foto incollata, ogni ritocco del timbro,
ogni pagina creata in blocco finisce nel JSON come base64 — e quel JSON viaggia
per intero **a ogni apertura e a ogni salvataggio automatico**. Un ritocco da
300 kB su un progetto aperto venti volte fa sei megabyte che non si vedono da
nessuna parte: la riga sembra una riga.

Adesso, al salvataggio, le immagini in linea vanno sullo storage e nel JSON resta
il link. Tre scelte che contano:

· **Si fa sul server**, non nell'editor: vale per chiunque scriva un progetto,
  non aggiunge un giro di rete prima di ogni salvataggio, e un progetto vecchio
  si ripulisce da solo al primo salvataggio — nessuna migrazione da lanciare.
· **Il nome del file deriva dal contenuto** (impronta sha256): la stessa foto
  usata in duecento pagine create in blocco diventa **un file solo**.
· **Sotto i 6 kB non si sposta niente.** Un'icona costerebbe una richiesta di
  rete e un file in più per un guadagno che non si misura.

Rete di sicurezza totale, come per le miniature: se qualcosa va storto il JSON
resta com'era. Un progetto pesante è un problema di costi; un progetto con un
buco al posto della foto è un lavoro perso.

### 3 · Le pagine pubbliche non interrogano più il DB a ogni visita

Tutte e cinque passano da `lib/server/cached-read.ts`. Le durate non sono uguali,
e la differenza ha una ragione: **cinque minuti** per profili e schede design —
cambiano di rado, li guardano in molti — e **un'ora** per le immagini di
anteprima, che cambiano solo insieme alla loro URL.

Il compromesso, detto invece che nascosto: un titolo appena cambiato comparirà
nelle anteprime dei link fino a cinque minuti dopo.

Il rapporto adesso dice **0 letture pubbliche senza cache**.

### La misura si è corretta da sola, e vale la pena dirlo

Applicata la cache, lo strumento continuava a segnare «nessuna cache»: cercava
`unstable_cache` nello stesso file, e la cache adesso passa da un helper. Uno
strumento che mente su un lavoro fatto porta a rifarlo e a non fidarsi del
rapporto dopo. Corretto prima di andare avanti.

### Verifica

`tsc` pulito · eslint pulito · unit **557/557** (14 nuovi) · traffico DB: 0
pagine pubbliche scoperte · contratto plugin 11/11 · coerenza roadmap · budget
rispettati · `npm run staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-23 — «il timbro non funziona»: aveva ragione, e i colpevoli erano due

Marco, netto: **«il timbro non funziona, cazzo provalo prima di dire che
funzioni.»**

Aveva ragione su tutto, compreso il rimprovero. La prova in browser scritta
poche ore prima diceva 8/8 mentre da lui lo strumento non dipingeva: **un test
che dice verde mentre l'utente dice rotto è peggio di nessun test**, perché
sposta la fiducia sul posto sbagliato.

Il test controllava che il livello di ritocco **nascesse**, non che ci fosse
dentro qualcosa. E faceva **una sola pennellata**. Riscritto per guardare i
pixel, ha bocciato subito: *zero* dipinti.

### Colpevole 1 · Lo stato del tratto viveva in una chiusura che si azzerava

`createStampTools` viene chiamata dentro `buildEditor`, e **`buildEditor` gira a
ogni ricostruzione dell'oggetto editor** — `canUndo`/`canRedo` sono fra le
dipendenze del suo `useMemo`. La sequenza era questa:

1. si preme e comincia il tratto;
2. la prima pennellata crea il livello di ritocco;
3. creare un livello chiama `save()`;
4. `save()` fa passare «si può annullare» da falso a vero;
5. l'editor viene ricostruito, e con lui `sessione`, `dipingendo`, `ultimo`
   **tornano a zero — nel mezzo del tratto**.

Da fuori: si trascina e non compare niente. Nessun errore, nessuna eccezione,
`tsc` pulito, unitari verdi. Adesso lo stato sta in una `WeakMap` legata al
**canvas**, che di ricostruzioni non ne ha.

### Colpevole 2 · Il livello di ritocco rubava i clic

Il ritocco sta **sopra** la foto. Dalla seconda pennellata in poi il clic
trovava lui, Fabric lo rendeva l'oggetto attivo, e lo strumento — che
giustamente lavora solo sulle foto — non partiva più. Ecco perché la prima
sembrava funzionare e le altre no.

Il livello nasce `selectable: false, evented: false`, e in più, se per qualunque
strada l'oggetto attivo fosse un ritocco, si risale alla sua foto invece di
arrendersi. Due difese, perché una sola non basta: questo difetto ha attraversato
tre consegne.

### Come sono stati trovati

Non ragionando: **misurando**. Chiamando le funzioni del timbro a mano dipingeva
(1627 pixel), quindi il motore era sano e il guasto stava nel percorso del
mouse. Una sonda ha contato gli eventi: Fabric ne emetteva quattordici, il
pannello li riceveva tutti, `moveStamp` non veniva mai raggiunta. Da lì
l'identità dell'oggetto editor, che cambiava a metà tratto.

Le prime tre ipotesi — cleanup dell'effetto, `setSrc` che orfanava il canvas,
sovrapposizione dei tratti — erano **sbagliate**. Sono state scartate una per
una, e ognuna è costata una build. È il modo lento; è anche l'unico che porta
alla causa invece che a una toppa.

### La prova, riscritta perché servisse

`e2e/smoke-clone-stamp.mjs` adesso fa **quindici** verifiche su una foto metà
blu e metà arancione, e guarda i pixel:

· il tondo del pennello si vede, anche prima di scegliere la sorgente;
· la prima pennellata dipinge davvero — e di che colore;
· **la seconda e la terza dipingono come la prima** (era «dalla seconda in poi»);
· nasce **un** livello, non uno per pennellata;
· **la foto di partenza non viene toccata**;
· il ritocco finisce nel progetto salvato, coi suoi pixel;
· spostando la foto, il ritocco la segue.

La taratura di questa prova ha sbagliato in **entrambe** le direzioni prima di
funzionare: tratti troppo vicini si ridipingono sopra e il conto non cresce;
troppo lontani e la sorgente esce dalla foto. Sta scritto nel file, perché il
prossimo che lo tocca non ci perda un'ora.

### Le tre trappole sono ora in CLAUDE.md

Niente stato dentro `buildEditor`. Un livello sovrapposto va creato non
cliccabile. Un pannello che si aggancia a `editor` si rismonta a ogni
salvataggio. Sono costate tre consegne: adesso le legge chiunque riprenda il
lavoro, prima di ripagarle.

### Verifica

`tsc` pulito · eslint pulito · unit **543/543** · **timbro clone 15/15 in
browser** · contratto plugin 11/11 · coerenza roadmap · budget rispettati ·
`npm run staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-22 — il timbro provato da un browser, non solo dai test

Marco ha rifatto le tre domande, e ha fatto bene:

> «Quando faccio un clone con il timbro, devi creare un livello nuovo, senza
> modificare il livello sorgente. · Devo poter vedere il tondo del timbro, della
> grandezza che ho selezionato. · Devo poter vedere la diretta del timbro clone,
> cosa sta andando a clonare. Si può fare?»

Le tre cose erano state consegnate nella release 21. Ma andandole a ricontrollare
riga per riga sono usciti **tre difetti** che gliele avrebbero fatte vedere
esattamente come non funzionanti.

### 1 · Il tondo non compariva finché non sceglievi la sorgente

L'anteprima usciva subito se mancava l'ancoraggio: si apriva il timbro, si
muoveva il mouse e non compariva **niente**. Ma il pennello esiste da prima di
scegliere da dove copiare, e vederne la misura è ciò che serve per decidere il
raggio — cioè *prima* di cominciare. Ora il tondo si vede sempre: sulla foto in
coordinate della foto, fuori dalla foto nello spazio dello schermo.

### 2 · Leggevo i pixel senza i filtri

`_originalElement` è il file come è stato caricato; `_element` è quello che si
**vede**, con filtri e ritocchi colore già applicati. Leggevo il primo: su una
foto con un filtro, la toppa sarebbe venuta di un altro colore — e sia la diretta
sia il risultato avrebbero mostrato pixel diversi da quelli sullo schermo.
Nessun errore, solo un risultato che non torna.

### 3 · Il tondo non seguiva il cursore del raggio

Cambiando la dimensione del pennello, la misura nuova si vedeva solo dopo aver
mosso il mouse: cioè proprio mentre si guarda il cursore e non il foglio.

E una quarta, trovata leggendo: l'anteprima veniva disegnata **prima** del
ridisegno del foglio. Il velo su cui vive è lo stesso che Fabric usa per il
riquadro di selezione, e può ripulirlo durante un ridisegno: i due tondi
sarebbero spariti a intermittenza proprio mentre si dipinge. Adesso si disegnano
dentro il fotogramma, subito dopo il foglio.

### La cosa che conta più delle correzioni

**Il timbro è stato consegnato tre volte e tre volte Marco ha trovato qualcosa.**
Ogni volta `tsc` era pulito, i test unitari verdi, il contratto dei plugin al
completo. Perché nessuno di quei controlli guarda la sola cosa che conta: **che
lo strumento faccia qualcosa di visibile, e che non rompa quello che c'era.**

Da questa release c'è `e2e/smoke-clone-stamp.mjs`, che apre l'editor vero in un
browser, mette una foto, timbra, e verifica otto cose — fra cui le tre che Marco
ha chiesto:

· il pulsante nella barra apre il pannello *(sarebbe bastato alla prima consegna)*;
· il tondo del pennello **si vede**, anche prima di scegliere la sorgente;
· timbrando nasce **un** livello di ritocco, non uno per pennellata;
· **la foto di partenza non viene toccata** — la promessa scritta in sei
  documenti, adesso anche verificata da una macchina;
· spostando la foto, il ritocco la segue.

Gira dentro `test:e2e:smoke`, quindi in CI a ogni push.

### Verifica

`tsc` pulito · eslint pulito · unit **543/543** · **timbro clone 8/8 in browser**
· contratto plugin 11/11 · coerenza roadmap · budget rispettati · `npm run
staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-21 — il timbro rifatto: livello separato, anteprima, fluidità

Seconda prova di Marco sul timbro, e quattro difetti in una riga sola:

> «Non va bene così. Sarebbe opportuno che creassi un livello sovrapposto per le
> modifiche, non che modificassi l'immagine sorgente. Anche il movimento
> dovrebbe essere un po' più fluido e devo vedere cosa sto clonando in tempo
> reale. Se togli il dito dal click, perdi il sorgente del clone.»

E poi, preciso: **«devo vedere il cerchio del pixel sorgente, la grandezza reale,
non il crocino»**.

Tre di questi erano di impostazione, non dettagli. Uno per uno.

### 1 · Il ritocco va su un livello suo

La versione precedente finiva con `setSrc`: **l'immagine originale veniva
riscritta**. Da fuori sembrava funzionare — c'era pure l'annulla — ma salvato e
riaperto il progetto la foto di partenza era persa per sempre. Un ritocco che non
si può togliere non è un ritocco, è un danno.

Adesso le pennellate vanno su un livello trasparente appoggiato esattamente
sopra: si nasconde, si schiarisce con un cursore, si butta via. Sotto, la foto è
rimasta quella. È la stessa idea delle maschere di ieri — non distruggere mai
quello che si può coprire.

Il livello nasce alla **prima pennellata**, non all'apertura del pannello: un
livello vuoto che compare fra i Livelli solo perché ci si è passati col mouse
sopra è un oggetto che l'utente non ha chiesto e non sa da dove arrivi.

E segue la sua foto anche a pannello chiuso: se la foto si sposta e il ritocco
resta indietro, si ottiene un alone che galleggia in mezzo al disegno. Quindici
campi di geometria copiati uno per uno — posizione, scala, rotazione,
specchiature, inclinazioni, ritaglio — con un test che li confronta tutti,
perché **dimenticarne uno non dà errore: dà un ritocco che scivola**.

### 2 · La fluidità aveva una causa misurabile

`stampOnce` **ricopiava l'intera immagine a ogni passo del tratto**. Su una foto
da tre megapixel sono ventiquattro megabyte copiati decine di volte al secondo, e
il passo è un quarto del raggio — con un pennello da 24 px e una mano veloce,
sono decine di copie per singolo evento del mouse.

Adesso disegna il canvas del browser, con un pennello a gradiente radiale:
lavora **solo sull'area del pennello** ed è accelerato dalla scheda grafica. Il
canvas di lavoro *è* l'elemento del livello Fabric, quindi durante il tratto non
si passa mai da un PNG — era l'altra metà della lentezza. E si chiede un
ridisegno **una volta per fotogramma**, non a ogni evento: gli eventi del mouse
arrivano più fitti dei fotogrammi, e il resto è lavoro che nessuno vedrà.

`stampOnce` è stata **tolta**, non lasciata accanto alla nuova: codice morto con
i test è comunque codice morto. Al suo posto `brushGradientStops`, che ricava le
fermate del gradiente da `brushWeight` — così la forma del pennello resta **una
sola**, definita in un punto solo, e non due che col tempo divergono.

### 3 · Vedere cosa si sta clonando

Due cerchi **della stessa misura**, disegnati sul velo sopra il foglio:

· quello **viola** segue il puntatore e mostra dentro **i pixel veri** che stanno
  per essere copiati;
· quello **verde** sta sulla sorgente e mostra l'area esatta da cui vengono;
· una linea tratteggiata li unisce, e rende visibile lo scarto — che governa
  tutto e altrimenti resta invisibile.

Alla sorgente un cerchio a grandezza reale e non un crocino, come chiesto: il
crocino dice *dove*, il cerchio dice **quanto**.

L'anteprima si disegna nello spazio dell'oggetto, applicando la vista del foglio
e poi la matrice dell'immagine: così i cerchi restano incollati alla foto anche
se è ruotata, scalata o specchiata. Calcolata a mano nello spazio dello schermo
sarebbe andata fuori posto alla prima foto ruotata.

### 4 · La sorgente che si perdeva alzando il dito

Difetto mio, e preciso: ogni nuovo tratto **ricalcolava lo scarto
dall'ancoraggio**. Alzato il dito e ripreso altrove, la sorgente saltava indietro
al punto iniziale. In pratica si poteva fare **una pennellata sola**.

Adesso lo scarto sopravvive fra un tratto e l'altro — in Photoshop la chiamano
*allineato* ed è normalmente accesa — e c'è l'interruttore per spegnerla, che
serve davvero quando si vuole ripetere lo stesso elemento più volte partendo
sempre dallo stesso punto.

### Verifica

`tsc` pulito · eslint pulito · unit **543/543** (18 nuovi) · contratto plugin
11/11 · coerenza roadmap · budget rispettati · `npm run staging` verde su tutte e
sei le suite.

## ✅ RELEASE 2026.07.26-20 — il timbro che non si poteva usare, le maschere, il blocco

Segnalazione di Marco, netta: **«Ho provato il timbro clone, ma è inutilizzabile
perché non riesci a selezionare nulla nell'immagine. Rimane sempre attiva
l'opzione che fa spostare l'immagine quando la tocchi.»**

Aveva ragione, ed è la seconda volta in due consegne che uno strumento nuovo
risulta *dichiarato ovunque e inservibile*. Vale la pena scrivere perché.

### La causa, e perché nessun test la vedeva

Sul foglio, per Fabric un `mouse:down` su un oggetto significa **«comincia a
trascinarlo»**. È il comportamento giusto per il novanta per cento del tempo e
quello sbagliato per un attrezzo che dipinge. I nostri ascoltatori ricevevano il
clic — quindi il codice «funzionava», e il contratto dei plugin era verde — ma
sotto il dito l'immagine scivolava via e la pennellata finiva altrove.

La gomma magica non l'ha mai avuto perché dipinge su un canvas suo dentro il
pannello. Bacchetta e timbro lavorano sul foglio vero, e nessuno dei due aveva
mai spento il trascinamento.

Ora c'è una **modalità pennello**: finché l'attrezzo è aperto, gli oggetti sono
immobili, le maniglie spariscono (stanno proprio dove si dipinge) e il puntatore
diventa un mirino. Alla chiusura si rimette **com'era**, non a «falso»: un
elemento che l'utente aveva bloccato apposta deve restare bloccato, e rimettere
tutto a falso sarebbe una perdita silenziosa di una sua scelta. Sette test
in `pixel-tool-mode.ts` chiedono esattamente questo.

### B1 · Maschere vere sui livelli

Il mattone che mancava sotto molte altre cose. Nascondere una parte di un
livello **senza cancellarla**: come coprire una foto con un cartoncino invece di
ritagliarla — il cartoncino si sposta, si allarga, si toglie, e sotto la foto è
rimasta intera.

· si aggiunge una maschera nuova, oppure **si usa una forma già disegnata**;
· si modifica spostando la forma vera sul foglio, non con dei numeri;
· si **rovescia** (nasconde il dentro invece del fuori): è metà delle volte
  quello che serve, e disegnare a mano la forma complementare non è realistico;
· si toglie, e il livello torna intero.

La scelta che sembra un dettaglio: una maschera creata dal nulla nasce **all'80%
e centrata**, non a copertura totale. Una che copre tutto non nasconderebbe
niente, e sarebbe il modo più rapido di far credere che il comando non abbia
funzionato.

### B2 · Creazione in blocco da un foglio di calcolo

Un elenco di prodotti diventa un mucchio di grafiche. Si scrivono `{{nome}}` e
`{{prezzo}}` nel disegno, si carica un CSV, e ogni riga diventa una grafica.

**Due modi, detti chiaramente invece di scegliere per l'utente.** Un progetto sta
in un solo campo del database e regge trenta pagine: duecento non ci stanno, e
fingere di sì significherebbe consegnare progetti che a un certo punto non si
salvano più. Quindi: **pagine** fino ai posti liberi, per le dieci varianti da
modificare a mano; oppure **uno zip di PNG** che non tocca il progetto, per i
duecento prodotti che si mandano in stampa.

Il lettore del CSV ha ventinove test, e coprono i quattro modi di sbagliarlo che
nessuno segnala mai: il **punto e virgola** (è così che esporta Excel in
italiano — un lettore che accetta solo la virgola legge il file di mezza Europa
come una colonna sola); le **virgolette** (`"Rossi, Mario"` è un campo, e
spezzarlo sfalsa tutta la riga); gli **a capo dentro un campo**; il **BOM** di
Excel, per cui l'unica colonna che non funziona è sempre la prima e sembra una
maledizione.

E un segnaposto senza colonna **resta visibile**, non diventa vuoto: sparire in
silenzio produrrebbe duecento grafiche col buco e nessuno saprebbe perché.

### Il debito è sceso mentre le funzioni salivano

`use-editor.ts` **2.405 → 2.310**. Per far entrare due funzioni nuove — quattro
righe di solo montaggio — sono uscite le composizioni QR
(`editor-qr-composition.ts`, 99 righe di geometria di disegno). È lo scambio che
il tetto esiste per provocare: una funzione nuova non alza il limite, **paga il
suo posto**.

Una dipendenza nuova: `jszip` (MIT), che era già nell'albero come dipendenza di
`pptxgenjs` ed è stata **dichiarata esplicitamente** invece di essere usata di
straforo — una libreria presa in prestito da un'altra sparisce senza preavviso
al primo aggiornamento. Si carica solo quando si usa la creazione in blocco.

### Verifica

`tsc` pulito · eslint pulito · unit **525/525** (57 nuovi) · contratto plugin
11/11 (28 strumenti, 27 pannelli) · coerenza roadmap · budget rispettati ·
`npm run staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-19 — punto 4 chiuso: timbro, cornici e una funzione che nessuno poteva aprire

Il **punto 4 è completo**. E aprendolo è saltato fuori un difetto della consegna
precedente che vale più delle funzioni nuove.

### La bacchetta magica esisteva e non si poteva usare

Registrata nel manifesto, nel contratto dei plugin, nella lista dei pannelli
dipendenti dalla selezione. Undici verifiche verdi. **E nessun pulsante che la
aprisse.** Il contratto controlla che ogni pannello sia dichiarato ovunque
serve; non controlla che esista un modo, per una persona, di arrivarci. Ora
bacchetta e timbro hanno il loro pulsante nella barra dell'immagine, accanto
alla gomma magica.

Nello stesso controllo è venuto fuori il secondo: erano gli **unici due pannelli
su ventiquattro senza traduzione**, scritti in italiano fisso. Per trentuno
lingue su trentadue erano una funzione rotta. Trentatré chiavi nuove in tutti e
32 i dizionari.

### Quello che si vede

· **Timbro clone** — si sceglie un punto da cui prendere e si dipinge altrove:
  serve a togliere un lampione, allungare un muro, coprire una data. La sorgente
  **segue** il pennello, o sarebbe un francobollo ripetuto. Il tratto è **un solo
  annulla**. E la sorgente si prende con un **pulsante**, non solo con Alt+clic:
  una scorciatoia che non si può scoprire è, per metà delle persone, una
  funzione che non esiste.
· **Cornici in stile Adobe** — si disegna un **contenitore vuoto** della misura
  che serve, ci si mette dentro una foto, e la foto si sposta **dentro** con un
  doppio clic e il mouse. Ridimensionando la cornice la foto viene **tagliata,
  non tirata**: è la differenza fra un contenitore e una gomma da tirare, ed è
  ciò che finora mancava.
· **La foto non lascia mai un buco** — spostamento e ingrandimento sono limitati
  perché un angolo scoperto non è un'opzione, è un difetto. Quindici test
  chiedono questa sola cosa, da quindici direzioni diverse.
· **Dove sta la foto ora si salva** — la vecchia funzione faceva i conti giusti
  ma non salvava dove la foto fosse finita: al ricaricamento tornava centrata, e
  chi aveva inquadrato un viso ritrovava il centro della fotografia. Lavoro perso
  senza un errore che lo dicesse.

### Il debito è sceso mentre le funzioni salivano

`use-editor.ts` **2.443 → 2.405**: due funzioni sulle cornici sono uscite dal
file mentre lo strumento diventava più capace, e il tetto è sceso con loro. Due
porte nuove — `editor-pixel-tools.ts` e `editor-frames.ts` — fanno sì che il
prossimo attrezzo di quelle famiglie costi **zero righe** al file grande invece
di due.

### Verifica

`tsc` pulito · eslint pulito · unit **468/468** (21 nuovi) · contratto plugin
11/11 (26 strumenti, 25 pannelli) · coerenza roadmap 31/31 · budget rispettati ·
`npm run staging` verde su tutte e sei le suite.

## ✅ RELEASE 2026.07.26-18 — bacchetta, fusione, WebP e inviti che funzionano

Coda autonoma: chiusi i punti **1, 2, 3, 5** e il **pacchetto da una giornata**
dell'analisi concorrenza. Del punto 4 sono pronti bacchetta magica (completa) e
il motore del timbro clone.

### Quello che si vede

· **Bacchetta magica** — si clicca una zona e si prende tutto ciò che le
  somiglia. `magic-wand.ts` puro (17 test) + `editor-wand.ts` per la parte
  Fabric. Il pezzo difficile è tradurre il clic nel pixel sorgente attraverso
  posizione, scala, rotazione, specchiatura e ritaglio: sbagliarlo non dà
  errore, dà un attrezzo che sembra rotto senza dire perché.
· **Fusione fra livelli** — otto modalità su 26, ognuna col nome italiano e la
  riga che dice *a cosa serve*. Le leggevamo dai PSD e non si potevano scegliere.
· **WebP** — ~30% di peso in meno. E nel farlo è saltato fuori che «Salva JPG»
  scaricava **un PNG rinominato**: `format: "png"` era fisso, e `image/jpg` non
  esiste come tipo MIME.
· **Leggibilità** — soglie WCAG vere sui design dell'utente, e **silenzio sopra
  una foto**: su mille colori un giudizio unico sarebbe finto.
· **Inviti senza account** — token HMAC di sette giorni, **legato all'email**,
  senza tabelle nuove.
· **Notifiche in-app** per invito e passaggio di stato: email e campanella
  raggiungono due persone diverse nello stesso momento.
· **Generatore** — cronologia delle richieste (le ricette, non le immagini),
  «rigenera», «apri nell'editor».
· **Pannello Livelli** — prezzi non più tagliati, linee non più riquadri vuoti.

### Il debito è sceso mentre le funzioni salivano

`use-editor.ts` **3.095 → 2.443** in giornata (settimo split: la scomposizione
in livelli). `as any` **265 → 238**. Le ultime tre funzioni sono entrate a
**due righe** di solo montaggio: è il segno che l'impalcatura sta al posto
giusto.

### Verifica

`tsc` pulito · eslint pulito · unit **447/447** · contratto plugin 11/11 ·
budget rispettati · `npm run staging` verde su tutte e sei le suite.

## 🔧 CORREZIONE 2026.07.26-17b — «salvato» e «nessun server configurato» insieme

Segnalazione di Marco, con schermata: il pannello SMTP mostrava la conferma
verde *«Impostazioni salvate»* e due centimetri sotto *«Nessun server di posta
configurato: salva prima le impostazioni»*. Due affermazioni opposte nella
stessa pagina.

### La causa

`readSettings` filtrava così:

```ts
WHERE "key" = ANY(${keys})
```

Drizzle **non** manda un array a Postgres: espande l'array in una lista di
parametri, e la query che parte è

```sql
WHERE "key" = ANY(($1, $2))
```

cioè un **costruttore di riga**, non un array. Postgres la rifiuta, sempre. Il
`catch` la trasformava in una mappa vuota, si ripiegava sulle variabili
d'ambiente, e da lì «nessun server configurato».

Era l'unica occorrenza di quel costrutto in tutto il progetto: nessun altro
codice l'aveva mai esercitato, quindi non era mai stata provata.

### Perché nessun test l'ha preso

Due errori miei, che contano più del refuso SQL:

1. **Il `catch` restituiva un valore plausibile.** Mappa vuota per «non c'è
   niente» e mappa vuota per «la query è rotta»: indistinguibili. Un errore
   travestito da risposta valida è peggio di un errore.
2. **La rotta dichiarava `source: "database"` senza averlo verificato**, e il
   test e2e faceva lo stesso: il mock rispondeva sempre bene al salvataggio, e
   lo scenario «scrittura riuscita, rilettura fallita» non esisteva.

### Che cosa è cambiato

· `readSettings` legge la tabella intera (poche righe di configurazione) e
  filtra in JavaScript: nessun filtro SQL, nessun modo di sbagliarlo.
· Torna `{values, stato}` con `stato` fra `ok`, `tabella-assente`, `errore`, e
  il messaggio del database. Il vuoto e il rotto non si confondono più.
· `POST /api/admin/smtp` **rilegge dopo aver scritto** e risponde 503 se non
  ritrova la configurazione. Il verde compare solo dopo una rilettura riuscita,
  e dice «salvate **e rilette dal database**».
· `POST /api/admin/smtp/test` distingue «non l'hai ancora salvata» da «non
  riesco a rileggerla» da «manca la tabella»: tre problemi, tre gesti diversi.
· Budget bloccante nuovo: nessun `= ANY(${...})` nell'SQL grezzo di `src/`.
· `e2e/test-admin-smtp` ha ora lo scenario mancante — scrittura ok, rilettura
  no — e verifica che **non** compaia la conferma verde.

### Il server di posta di Marco: verificato dal vivo

· `smtp.immaginia.com` **non esiste** nel DNS (`NXDOMAIN`).
· Il record MX di immaginia.com è **`mail.immaginia.com`** → 77.39.213.118.
· Porta **465 aperta**; 587 e 25 chiuse.
· Banner: `220 v02mup-primosugoogl.sphostserver.com ESMTP Postfix`, con
  `AUTH PLAIN LOGIN`.
· ⚠️ Il certificato TLS è **quello autofirmato di Plesk** (`CN=Plesk`), non uno
  valido per `mail.immaginia.com`. Nodemailer rifiuta un certificato non
  verificabile: finché non si genera un Let's Encrypt in Plesk e non si attiva
  «proteggi il server di posta», l'invio fallirà.
  **Non ho disattivato la verifica del certificato**: renderebbe la connessione
  che trasporta la password non autenticata, ed è una scelta che spetta a
  Marco, non un ripiego da prendere di nascosto.
· La prova di invio ora **spiega** questi casi: certificato non valido, nome
  inesistente, porta chiusa, credenziali rifiutate.

### Confermato in produzione (26/7, schermate di Marco)

· «Esegui la migrazione» → **37 tabelle**, `app_setting` inclusa.
· Salvataggio SMTP con `mail.immaginia.com:465` → riuscito, e la
  configurazione risulta «impostata da qui»: la rilettura funziona.
· «Invia prova» → `self-signed certificate`, con la diagnosi del certificato
  Plesk allegata al messaggio. È il comportamento voluto: il problema che
  resta è **fuori** dall'applicazione, e viene detto con parole invece che
  con un errore in inglese.

### La deroga sul certificato (26/7, decisione di Marco)

Il certificato è **sul suo server**, non nel nostro codice: senza accesso a
Plesk non lo posso sistemare io, e le email restavano ferme. Marco ha chiesto
di sbloccare l'invio subito. Non l'avevo fatto di mia iniziativa perché
abbassa una difesa; chiesto esplicitamente, è la sua chiamata e si fa — ma si
fa **bene**, non di nascosto:

· Spunta esplicita nel pannello, **spenta per default**, con accanto scritto
  che cosa comporta: la connessione resta *cifrata* ma non più *autenticata*,
  e su quella connessione viaggia la password della casella.
· `allowSelfSigned` vive in `SmtpConfig`, si salva nel database e vale sia per
  la prova d'invio sia per **le email vere** — altrimenti «la prova funziona»
  sarebbe stata una promessa falsa.
· Si accende solo con un `true` booleano: `"true"`, `1`, `"1"`, `"si"` non
  bastano. Cinque test unitari lo verificano.
· Quando è accesa, l'avviso compare nel pannello **e** in coda a ogni esito
  della prova d'invio. Una difesa abbassata non deve mai diventare silenziosa.

**Resta comunque a Marco, ed è la soluzione vera:** generare il Let's Encrypt
in Plesk includendo il sottodominio `mail`, assegnarlo al server di posta, e
poi **togliere la spunta**.

### «Accettata» non è «consegnata» — SPF e DKIM (26/7)

Con la spunta l'invio è partito e il pannello ha detto «Email inviata». Non è
arrivata niente. Il rimbalzo, finito su `info@immaginia.com`, diceva:

```
550-5.7.26 Your email has been blocked because the sender is unauthenticated.
Gmail requires all senders to authenticate with either SPF or DKIM.
DKIM = did not pass · SPF [immaginia.com] with ip:[77.39.213.118] = did not pass
```

`immaginia.com` non ha **né SPF né DKIM né DMARC**. Dal 2024 Gmail non li mette
nello spam: li **scarta**.

Errore mio anche qui: avevo scritto «finiranno nello spam» — falso — e il
pannello dichiarava «inviata» ciò che il server aveva solo **accettato**.

· `lib/mail-dns.ts`, modulo puro, 17 test. Distingue «né SPF né DKIM» (non
  arriva niente) da «uno dei due manca» (spam).
· `GET /api/admin/smtp/dns` + sezione «Perché un'email accettata può non
  arrivare» nel pannello, con i record da incollare **nel «Pannello DNS» di
  ServerPlan**, che è la zona autoritativa — non Plesk.
· L'SPF suggerito finisce sempre con `~all`, mai `-all`, e c'è un test.

**Serve Marco:** SPF e DKIM nel Pannello DNS di ServerPlan.

### La trappola del pannello di controllo — 15:05 (26/7)

Due ore di rimbalzi, e il record c'era: solo nel posto sbagliato.

```
Plesk  (77.39.213.118)   → v=spf1 +a +mx +a:v02mup-…sphostserver.com -all   ← c'è
ns1/ns2/ns3.dns4userver  → solo google-site-verification                     ← non c'è
```

Plesk tiene una copia della zona e ci scrive l'SPF da solo, ma i nameserver
autoritativi sono quelli di ServerPlan: il mondo interroga loro. SPF visibile
nel pannello, invisibile a Gmail.

`leggiDnsPosta` ora interroga **anche il server di posta come nameserver** e
confronta: se il record c'è là e non nella zona vera, il messaggio è «esiste,
**spostalo**» e non «manca, scrivilo». Il valore proposto è quello già scritto,
con `-all` → `~all`. Cinque test coi valori veri.

Seconda volta che la zona non autoritativa ci frega (già il 25/7). Allora l'ho
scritto in un documento; ora lo dice il programma — l'unico posto dove non si
dimentica.

### ✅ SPF pubblicato e verificato — 15:38 (26/7)

Marco ha aggiunto il TXT nella zona ServerPlan (id 1417161):

```
v=spf1 +a +mx +a:v02mup-primosugoogl.sphostserver.com ~all
```

Presente su `8.8.8.8`, `8.8.4.4`, `1.1.1.1`, `9.9.9.9`. La valutazione torna:
`+mx` → `mail.immaginia.com` → **77.39.213.118**, l'IP che spedisce. SPF passa.

✅ **Confermato da Marco: «la mail arriva».** Catena completa verificata dal
vivo: pannello → SMTP ServerPlan → SPF → casella Gmail.

Nota costata mezz'ora: interrogare `ns1/ns2/ns3.dns4userver.com` — i record NS
scritti *dentro* la zona — diceva «assente» mentre i resolver pubblici avevano
già il record. **Quei nomi non sono i server realmente delegati.** La verifica
si fa sui resolver pubblici, che è ciò che vede Gmail.

Resta (non bloccante): DKIM e certificato Let's Encrypt.

### Punti 1-3 della coda, chiusi il 26/7

**1 · Generatore: cronologia, «rigenera», «apri nell'editor».**
`lib/generation-history.ts` conserva le **ricette** e non le immagini: un data
URL da un megabyte riempirebbe lo spazio del browser in due generazioni.
`lib/image-to-project.ts` costruisce il progetto. Unit 16/16, e2e 24/24.

**2 · Inviti per chi non ha ancora un account.** `lib/team-invite.ts`, token
HMAC firmato, **nessuna tabella nuova**. Il token è legato all'email (un link
finito in una chat di gruppo non apre il progetto a chi lo trova), `owner` non
passa mai, e la firma si verifica prima della scadenza. Unit 16/16, e2e 13/13.

**3 · Settimo split.** `utils/editor-decompose.ts`: la scomposizione di una foto
in livelli, che stava in tre funzioni distanti ricopiando le stesse due idee —
la geometria che si eredita e la transazione con un solo annulla.
`use-editor.ts` 2.686 → **2.447**; `as any` 265 → **238**, perché il blocco è
uscito tipizzato e non solo spostato.

**5 · Notifiche in-app per team.** Due tipi nuovi (`project_invite`,
`project_stage`) sulla campanella esistente. Il perché: **email e campanella
raggiungono due persone diverse nello stesso momento** — chi lavora adesso vede
il pallino, chi torna domani trova l'email. Un passaggio in revisione accade
proprio mentre l'altro non sta guardando. `meta` porta nome progetto e colonna
d'arrivo; il clic va a `/board`, dove si agisce. Chiavi in 32 dizionari.

### Analisi concorrenza approvata ed entrata in roadmap (26/7)

Marco ha accettato la proposta e ha aggiunto «puoi aggiungerli se li reputi
interessanti, come li reputo io»: quindi entrano **tutte** le voci, non solo le
tre. Dettaglio in `docs/ANALISI-CONCORRENZA-2026-07.md`, coda in `ROADMAP.md`.

Ordine registrato: **B3 WebP (~1h) → A3 blend mode (½ gg) → B5 contrasto
(½ gg)**, poi **A1 animazioni** decidendo insieme su WebCodecs; poi B2 CSV, B1
maschere, B4 mockup, A4 Bézier; dopo il VPS A2 tempo reale e B6 lavagna.

Tre voci nate solo guardando le fonti primarie: **maschere** (usiamo `clipPath`
per cornici e angoli, ma l'utente non può crearne una), **export WebP** (lo
elencano tutti, noi no, e il canvas lo produce nativamente), e **WebCodecs
contro ffmpeg.wasm** — che non è una funzione mancante ma una scelta tecnica da
rivedere **prima** di costruire le animazioni.

⚠️ **OpenPolotno rimosso da GitHub il 7/7/2026 con DMCA di Polotno.** Le
funzioni si rifanno, il codice no; dichiararsi «compatibile con le API di X» è
ciò che attira una richiesta. La regola 7 di CLAUDE.md ci protegge già.

### Pacchetto da una giornata dall'analisi — chiuso il 26/7

**WebP.** E nel farlo è saltato fuori un difetto vero: `generateSaveOptions`
aveva `format: "png"` **fisso**, quindi «Salva JPG» scaricava un PNG chiamato
`.jpg`. `jpg` non esiste come tipo MIME — si scrive `jpeg` — e un canvas a cui
si chiede «image/jpg» non dà errore: dà silenziosamente un PNG. Ora i formati
sono una tabella con nome MIME e qualità giusti, e il WebP **controlla il tipo
del data URL** prima di scaricare.

**Fusione fra livelli** (`blend-modes.ts`, puro, 10 test): otto modalità su 26,
col nome italiano e la riga che dice **a cosa servono**. Una fusione importata
da PSD che non offriamo **non viene toccata**: si avvisa.

**Leggibilità** (`contrast-check.ts`, puro, 14 test): soglie WCAG vere, e
**silenzio quando il testo sta su una foto** — su mille colori un giudizio unico
sarebbe finto.

Il tetto ha lavorato tre volte: per il WebP si è tolta l'impalcatura invece di
alzarlo (`...exporters`), e ora un formato nuovo costa **zero** righe — il file
è sceso aggiungendo una funzione. `use-editor.ts` oggi: **3.095 → 2.441**.

### Pannello Livelli: tre difetti da una scelta sola (26/7)

Il pannello rasterizzava **ogni** livello con `toDataURL`. Da lì tre guasti:
i prezzi tagliati («€4.50» → «€4.5C», perché il ritaglio segue la larghezza
dichiarata e i glifi sporgono), le linee di separazione ridotte a riquadri
grigi vuoti (un'immagine 220×1 non si vede), e il testo comunque meno
leggibile del testo vero.

`utils/layer-preview.ts` (puro, 12 test) decide fra **testo, immagine e
icona**: un testo si scrive, una foto resta anteprima, una linea mostra icona
e nome. Il troncamento è nostro e con i puntini, non lasciato al CSS.

`test-layers` ha ora un prezzo e una linea nella scena, e verifica il
contenuto — «€4.50» si legge intero — non l'aspetto.

### Corsa nel test dell'attività, trovata dalla CI (26/7)

`test-attivita` leggeva `limit` subito dopo la comparsa del contenitore, ma la
fetch parte un istante dopo il montaggio: due tentativi rossi sulla CI con
`asked` a `null`, nessun difetto del prodotto. Ora si aspetta la richiesta.
Stessa classe di errore già corretta su `test-board` il 25/7.

## ✅ RELEASE 2026.07.26-17 — generatore, critica, email e sesto split

Marco: «procedi fino a portare al completamento i punti da 1 a 8» — la coda
autonoma pubblicata con la release precedente. Chiusi tutti e otto, più le
impostazioni SMTP che aveva chiesto a parte.

### 1 · Le sezioni **già esistenti** della homepage si modificano

L'editor pagine sapeva **aggiungere** blocchi in fondo, non toccare l'esistente:
per cambiare il titolo dell'eroe bisognava ancora aspettare un rilascio. Ora
`lib/page-content.ts` conosce le cinque sezioni storiche (`hero`, `gratis`,
`how`, `prezzi`, `close`) e `applySectionOverrides` riscrive **solo il testo**
dentro il primo `<h1>/<h2>` e il primo `<p>` della sezione, lasciando intatto
il markup curato a mano.

Se la sezione non c'è o non ha quei tag, l'HTML torna **immutato**: meglio una
riscrittura che non si applica di una pagina rotta. Unit **20/20**.

### 2 · Collage: riempimento in blocco e scambio fra celle

`fillEmptyFrames` riempie tutte le celle vuote in **ordine di lettura** (righe
con tolleranza di 8 px, poi da sinistra a destra: è l'ordine in cui una persona
guarda un collage) con un solo salvataggio alla fine, invece di uno per foto.
`swapFrameImages` scambia due celle.

Il codice è nato dentro `use-editor.ts` ed è **uscito appena il budget ha
segnalato la crescita** → `utils/editor-frame-fill.ts`.

### 3 · Il modello dei sottotitoli è servito da noi

Prima esecuzione della trascrizione: i pesi arrivavano dall'hub di Hugging
Face. Funzionava, ma significava far aspettare l'utente su un dominio che non
ha scelto e comunicargli il suo indirizzo IP.

`scripts/fetch-remove-bg-model.mjs` è diventato **`scripts/fetch-models.mjs`**:
un elenco e una sola procedura, invece di un secondo script copiaincollato che
sarebbe divergito. Scarica BiRefNet **e** Whisper tiny (~43 MB, pesi ONNX più
i file di configurazione) in `public/models/`. Il build **non si ferma mai** se
un download fallisce: a runtime transformers.js ripiega sull'hub.

I **pesi** restano fuori da Git; le **configurazioni** sì, sono piccole e senza
di loro il self-host non farebbe nulla — c'è un budget che lo verifica, perché
cancellarle non romperebbe niente in modo visibile e nessuno se ne accorgerebbe.

### 4 · Diagrammi: etichette sui connettori

`setConnectorLabel` aggiunge una scritta a un collegamento; `midpointOf` calcola
il punto di mezzo **lungo la linea** e non fra i due estremi — su un connettore
a gomito la differenza è tutta, perché la media dei capi cade fuori dal
percorso. Il link fra oggetti conosce ora tre parti (`line`, `head`, `label`),
così spostando una casella si muove anche l'etichetta. Unit **29/29**.

Il testo dentro la forma esisteva già (`utils/shape-text.ts`): verificato,
non riscritto.

### 5 · Sesto split e debito TypeScript

`utils/editor-shape-image.ts`: **300 righe** — foto dentro la sagoma, pan e
zoom lì dentro, propagazione sui figli di un gruppo. Era il blocco più denso
rimasto nell'hook ed era anche il punto con più `as any` del progetto: ora sono
quattro tipi con un nome (`PatternFill`, `FillableObject`, `ShiftState`,
`ShiftCanvas`).

`use-editor.ts`: **3.095 → 2.686 righe** in giornata, con tre estrazioni. Il
tetto è sceso ogni volta insieme al file. `as any` nel progetto: **260 → 247**.

### 6 · «Chiedo una critica» dove il lavoro si guarda

Le regole stavano in `lib/critique.ts` e le rotte in `api/portfolio`, ma non
c'era **nessun posto dove scriverne una**: la critica esisteva solo come elenco
su `/reputazione`, cioè dopo. Ora il modulo è su `/d/[id]`, sotto il lavoro.

L'autore non critica sé stesso, chi non è entrato legge ma non scrive, e un
voto senza spiegazione viene rifiutato con una frase — non con un codice.

Un difetto vero trovato dalle verifiche: il modulo leggeva il login da
`useSession` nel browser, e per un istante mostrava «accedi per scrivere una
critica» **a chi era già dentro**. Ora `signedIn` viaggia con il disegno,
dal server che lo sa già — un dato solo, nessun secondo indovino.

### 7 · Email di invito e di passaggio di stato

`sendTeamInviteEmail` e `sendStageEmail` con un involucro grafico condiviso.
`getStageRecipients` **esclude chi ha fatto la mossa**: avvisare qualcuno di
ciò che ha appena fatto lui è il modo più veloce per far ignorare le notifiche.

L'invio è *fire-and-forget*: un server di posta lento non deve mai far
attendere chi ha premuto «invita».

### 8 · Generatore di immagini con pagina propria

Esisteva solo in un pannello laterale dell'editor: per provarlo bisognava
creare un progetto. Chi cerca «generatore immagini AI gratis» non farà mai quei
passi. Ora c'è **`/genera-immagini`**, come `/rimuovi-sfondo`.

Le **proporzioni arrivano al modello** (`ratio` sulla rotta `generate-image`,
lati multipli di 16): un 16:9 generato è composto diversamente da un quadrato
ritagliato dopo. Gli **stili non sono filtri** ma frasi in inglese aggiunte in
coda al testo — mai in testa, perché il soggetto scelto dalla persona deve
contare più di una nostra preferenza estetica.

I **limiti sono in pagina**: coda condivisa, 8 immagini al minuto, «schnell»
significa pochi passi di calcolo, e le immagini non vengono salvate da nessuna
parte. Unit **16/16**.

Stessa correzione della critica, trovata dalla stessa verifica: il login lo
legge il **server** e scende come proprietà. Il ramo «già entrato» si prova su
`/dev/genera-preview`, perché con la sessione decisa dal server una sessione
finta nel browser non verrebbe nemmeno guardata — e un test che finge di
provare qualcosa è peggio di un test che manca.

### Extra · SMTP dal pannello Admin (chiesto da Marco a parte)

Prima l'invio si configurava solo con le variabili su Vercel, e `SMTP_PASS` è
marcata «Sensitive»: **non era più rileggibile nemmeno dal proprietario**.

`/admin` → «Email in uscita (SMTP)». La password si salva **cifrata**
(AES-256-GCM, chiave derivata da `AUTH_SECRET`) e **non torna mai indietro**:
campo vuoto significa «lascia quella che c'è», non «cancellala». C'è una
**prova di invio vera**, perché «salvato» e «funziona» sono due cose diverse, e
quando il server rifiuta si riporta **il suo messaggio** — è la cosa più utile
che abbiamo. Solo superuser. Migrazione `v24`, tabella `app_setting`. Unit
**20/20**.

### Verifica

`tsc` pulito · eslint pulito · unit **323/323** · budget rispettati (tetto di
`use-editor.ts` **abbassato** a 2.686) · `npm run staging` verde · tre suite
e2e nuove (`test-critica`, `test-admin-smtp`, `test-genera-immagini`)
registrate in `test:e2e:social`.

---

## ✅ RELEASE 2026.07.26-16 — otto cantieri, changelog e guida di migrazione

Marco: «procedi fino a portare al completamento i punti da 1 a 8». Fatti tutti.

### 1 · «La tua attività» ha una pagina sua

Era un accordion chiuso in fondo alla Dashboard: competeva con progetti e
modelli, allungava la pagina che si apre più spesso, e per vederlo bisognava
sapere che c'era. Ora è `/attivita`, dal menu sotto l'avatar.

Non è un semplice spostamento: la cronologia è **raggruppata per giorno** —
«che cosa ho fatto martedì» è la domanda vera, e un elenco piatto non la lascia
rispondere — con oggi e ieri riconosciuti, un riepilogo in cima (quante azioni,
giorno più intenso, tipi più frequenti) e la riga che dice **a che serve quel
dato e chi lo legge**, scritta dove sta il dato e non solo nell'informativa.

`lib/activity-view.ts` puro, con l'istante «adesso» passato da fuori così i
test non cambiano risultato col passare dei giorni. Unit **12/12**.

### 2 · Collage fotografico

Otto disposizioni (due affiancate, griglie 2×2 e 3×3, una grande e due piccole,
striscia, storia…), quattro formati e lo spazio fra le foto regolabile.

La scelta che conta: **ogni cella è una cornice porta-immagine vera**, non un
oggetto nuovo. Ci si trascina dentro una foto come in qualunque altra cornice,
si sposta e si ridimensiona da sola. Un tipo di oggetto in meno da mantenere, e
niente di nuovo da imparare per chi usa Immaginia.

Le griglie sono descritte a celle proporzionali, non a pixel: la stessa
disposizione funziona su un quadrato Instagram e su un A4. Il margine si toglie
dopo, così **due celle adiacenti hanno sempre lo stesso spazio in mezzo** —
l'errore classico è dimezzare i margini interni e ritrovarsi una griglia che
respira in modo diverso al centro e ai bordi. Unit **16/16**.

### 3 · Esc deseleziona, e i suggerimenti coprono anche gli Effetti

`Esc` mancava, ed è la scorciatoia che chiunque arrivi da un altro editor prova
per prima. Se un testo è in modifica non ci mettiamo in mezzo: lì Fabric la usa
già per uscire dal testo, e un solo Esc non deve fare due cose.

I coach-mark coprivano tre magie su quattro: gli **Effetti immagine** erano
l'unica senza presentazione. Ora sono quattro, e l'ordine è voluto — gli
Effetti vanno per ultimi perché sono i più facili da scoprire da soli.

### 4 · Quinto split e debito TypeScript

`use-editor.ts` da **3.095 a 2.960 righe**: pennello formato e ritaglio forma
sono usciti in `utils/editor-style-crop.ts`, che riceve canvas e save in modo
esplicito invece di leggerli dalla chiusura del hook — è ciò che li rende
leggibili senza avere in testa tremila righe di contesto.

Il modulo è nato **tipizzato**: `as any` da **265 a 260**. Tutti e due i tetti
sono scesi con i file. Un debito che cala e un tetto che resta fermo non
misurano niente.

### 6 · Le sezioni pubblicate compaiono davvero sulla homepage

L'editor pagine esisteva dal 25/7 e salvava contenuti, ma **nessuna pagina li
leggeva**: si poteva pubblicare e non cambiava niente. Adesso la landing legge
i blocchi pubblicati e applica il tema.

Il markup **non** viene salvato nel database: si salvano contenuti (titolo,
testo, pulsante) e l'HTML nasce ogni volta da noi. È la stessa ragione per cui
l'editor non ha un campo HTML libero — se il markup arrivasse dal database,
chiunque ottenga l'accesso admin lascerebbe uno script nel browser di ogni
visitatore. Doppia porta: `sanitizePageContent` in ingresso, escape completo in
uscita. Se il segnaposto non c'è, l'HTML resta **immutato**: meglio una landing
senza le sezioni nuove che una landing rotta. Unit **13/13**.

### 7 · Trascrizione automatica dei sottotitoli, in locale

**L'audio non esce dal browser.** È la ragione per cui questa funzione esiste
così e non chiamando un servizio: una traccia audio è fra le cose più personali
che si possano caricare, e mandarla a un fornitore per ottenere dei sottotitoli
sarebbe un prezzo sproporzionato.

ffmpeg (già lì) estrae una traccia WAV mono a 16 kHz dell'**intero montaggio**
— i tempi devono riferirsi al video finale, non alla singola clip, e le
immagini contribuiscono silenzio della loro durata perché i tempi non slittino.
Poi Whisper tiny gira nel browser con lo stesso runtime di rimuovi-sfondo.

Il pannello **dichiara l'attesa prima di cominciare** (quanto scarica, quanto
può volerci) e dice che i sottotitoli vanno **riletti**: «tiny» capisce bene un
parlato pulito e fatica con rumore, accenti marcati e voci sovrapposte.
Prometterlo infallibile sarebbe una bugia. Se fallisce, i sottotitoli già
scritti **restano dove sono**. Unit **14/14**.

### 8 · Diagrammi che si sistemano da soli

«Sistema il diagramma» dispone le caselle a livelli seguendo le frecce: chi non
ha frecce entranti è un inizio, e nessuna casella finisce mai *prima* di
qualcosa da cui dipende. I livelli sono **centrati** fra loro — è ciò che fa
sembrare un diagramma costruito e non buttato lì. Gli anelli non mandano in
tilt il calcolo: un processo che ricomincia è legittimo, non un errore.

E le linee che attraversano una casella la **scavalcano**, spostando il tratto
centrale. Non è un routing completo, ed è una scelta: un A* su griglia darebbe
percorsi migliori ma imprevedibili, e in un diagramma la sorpresa è il difetto
peggiore. Quando non c'è via d'uscita si tiene il tracciato diretto — una linea
brutta è meglio di una linea che sparisce. Unit **24/24**.

### 📖 Changelog pubblico — «dove trovo la changelog?»

Non c'era. Le release erano scritte in `ROADMAP.md` e `CONTINUA.md`, cioè in
due documenti di lavoro che nessun utente aprirà mai.

Ora c'è **`/changelog`**: le versioni con data, titolo e voci marcate Nuovo ·
Migliorato · Corretto, scritte per chi usa Immaginia — niente nomi di file,
niente sigle. Raggiungibile dal footer della homepage e dalla roadmap, ed è
nella sitemap. L'elenco vive in `lib/changelog.ts` così è leggibile anche dai
controlli di coerenza senza duplicarlo.

### 🚚 Guida di migrazione passo passo

`docs/MIGRAZIONE-PASSO-PASSO.md`: otto passi, ogni comando da incollare e la
risposta attesa. `CUTOVER-SERVERPLAN.md` spiega **perché**; questo spiega
**cosa digitare**.

I passi 0–4 **non toccano la produzione** e si possono fare in giorni diversi.
Il passo 0 è la verifica del backup, ed è il più importante: un backup non
verificato non è un backup, è una speranza. Solo il passo 6 cambia i DNS, ed è
reversibile in cinque minuti grazie al TTL abbassato prima.

### 📄 `CONDIVIDERE-CON-CHATGPT.md` riscritto

Il prompt-tipo diceva ancora «repo pubblico» e «Next.js 14». Ora dichiara che
il repository è **privato**, riporta le regole vere (i18n su 32 dizionari,
testi grandi, migrazioni idempotenti, modelli che girano nel browser) e
aggiunge una tabella su **che cosa incollare** in pratica: l'errore più comune
è incollare troppo, perché un assistente che riceve trenta file deve indovinare
quali contano.

**Verifica della release:** unit **275/275**, staging completo verde su tutte e
sei le suite, `npx tsc --noEmit` pulito, lint a zero avvisi, budget rispettati
con **due tetti abbassati** (use-editor e `as any`).

## 📌 RICHIESTE NUOVE DI MARCO (26/7) — da fare

### 1 · «Attività recente» esce dalla Dashboard e diventa una pagina sua

Oggi `ActivitySection` è incollata in fondo alla Dashboard
(`app/(dashboard)/dashboard-client.tsx`), dove compete con progetti e modelli
per l'attenzione e allunga la pagina che si apre più spesso.

**✅ Fatto (26/7):** pagina dedicata (`/attivita`) raggiungibile dal **menu sotto
l'avatar** (`features/auth/components/user-button.tsx`), con la cronologia
completa e non solo le ultime righe. La Dashboard resta per creare, non per
guardarsi indietro.
Stato: ✅ **fatto** nella release 2026.07.26-16.

### 2 · Funzioni da studiare guardando Pixlr

Marco ha segnalato `pixlr.com/it`. Le voci che ha elencato, con lo stato
onesto di ciascuna da noi:

| Funzione Pixlr | Da noi oggi | Nota |
|---|---|---|
| Editor immagini | ✅ c'è (editor + Effetti V2 + livelli magici) | il nostro è il cuore del prodotto |
| Generatore immagini | 🟡 c'è via provider gratuiti nell'AI sidebar | manca una pagina dedicata come la loro |
| Creatore collage fotografico | ✅ **fatto (26/7)** | otto disposizioni, quattro formati, spazio regolabile; ogni cella è una cornice vera |
| Generatore video | ⬜ da valutare | costoso e senza provider gratuiti seri: rischio promessa non mantenuta |
| Generatore suoni | ⬜ da valutare | idem; utile solo se legato ai video |
| AI face swap | 🛑 **da non fare** | è la funzione con cui si fabbricano volti falsi di persone vere: nessun beneficio che giustifichi quel danno |
| Community | 🟡 già nostra e più avanti della loro | galleria, profili, follow, critica e reputazione |

**Priorità suggerita:** collage → pagina dedicata al generatore immagini →
il resto solo se emerge una richiesta vera.
Stato: ⬜ **da decidere insieme** (il face swap resta escluso per scelta).

### 3 · Correzioni fatte il 26/7 su segnalazione di Marco

- **«Diagnostica storage R2» si chiamava male.** Il nome faceva credere che
  servisse configurare Cloudflare R2, quando la decisione presa il 24/7 è
  l'opposto: lo storage sarà **SeaweedFS sul VPS**. Ora il pannello si chiama
  **«Diagnostica storage (S3)»**, dice che *oggi non c'è niente da
  configurare* e spiega che la `STORAGE_SECRET_KEY` mancante conterrà il
  segreto di SeaweedFS al cutover. Il pannello resta perché **al cutover
  servirà**: è lo strumento con cui si verifica che SeaweedFS risponda
  davvero. ✅ **Fatto**
- **`docs/CONDIVIDERE-CON-CHATGPT.md` era sbagliato.** Diceva «il repository è
  già pubblico»: è **privato** (verificato). Era scritto il 19/7 e mai
  ricontrollato. Corretto, insieme al consiglio di incollare link a GitHub,
  che con un repo privato non funziona. ✅ **Fatto**

### 4 · Migrazione senza chiave per il superuser (26/7) — sbloccato Marco

Marco non riusciva a eseguire la migrazione. La colpa non era sua: su Vercel
`ADMIN_SETUP_KEY` è marcata **«Sensitive»**, e Vercel le variabili sensibili
**non le mostra mai più** dopo il salvataggio — nemmeno al proprietario. Gli
avevo scritto «clicca l'occhio per vederla»: quell'occhio non esiste. Il
risultato era che l'unica persona autorizzata non poteva migrare.

**Correzione:** `GET /api/admin/migrate` ora accetta **la chiave oppure la
sessione superuser**. Dal pannello basta premere il pulsante.

Perché non indebolisce niente: una sessione superuser può già cambiare i ruoli
e leggere tutto il pannello, e la migrazione è idempotente e non tocca i dati.
La chiave resta indispensabile per il **bootstrap** — a database vuoto la
colonna `role` non esiste ancora, quindi nessun superuser esiste e solo la
chiave apre la porta. Il campo per digitarla compare **solo** quando il server
risponde davvero 401, non più a ogni accesso dalla sessione.

Gate aggiornato in `test-abuse-console.mjs`: due percorsi distinti — superuser
che migra **senza** header (e senza vedere il campo chiave), e database appena
creato che risponde 401 e allora sì chiede la chiave. ✅ **Fatto**

### 5 · Diagnostica storage: tre esiti invece di due, e pannello estratto (26/7)

Il pannello diceva «oggi non devi configurare niente» e subito sotto mostrava
un **❌ rosso**. Le due cose non possono stare insieme: un rosso su uno stato
previsto insegna a ignorare i rossi, ed è così che poi si ignora quello vero.

Ora gli esiti sono **tre**:
- 🟢 **verde** — scrittura, rilettura e cancellazione riuscite;
- ⏳ **grigio** — storage non ancora configurato: **previsto**, le miniature
  restano nel database e il sito funziona;
- ❌ **rosso** — storage configurato che **non risponde**: quello sì è un guasto.

Nello stesso giro ho **restituito il debito** dichiarato poche ore prima: la
diagnostica è uscita da `admin/page.tsx` in `admin-storage-panel.tsx`, il file
è sceso da **1.208 a 1.059 righe** (sotto anche al tetto storico di 1.190) e il
tetto è stato **riabbassato con lui**, non lasciato alto. Un budget che si alza
e non torna mai giù smette di significare qualcosa. ✅ **Fatto**

## ✅ RELEASE 2026.07.25-15 — team e Kanban, sottotitoli, app, reputazione, diagrammi

Cinque blocchi chiesti da Marco, tutti portati a termine.

### 1 · Team, ruoli, Kanban, revisione e approvazioni

Nuova **Bacheca** (`/board`): i progetti attraversano quattro colonne — Bozza,
In lavorazione, In revisione, Approvato — e ogni progetto ha un team con ruoli.

Il principio che regge tutto: **chi approva non è chi esegue**. Il ruolo
`Redattore` può lavorare e mandare in revisione, ma **non** approvare. Un flusso
in cui l'autore approva il proprio lavoro non è un flusso di approvazione, è un
pulsante.

- I passaggi ammessi sono un elenco chiuso: da Bozza **non** si salta ad
  Approvato — se si potesse, la revisione sarebbe facoltativa e quindi inutile.
  Da Approvato si torna solo In lavorazione: riaprire significa rimetterci le
  mani, non rimettere in coda.
- **Le colonne raggiungibili le calcola il server** e le manda al client
  (`canMoveTo`): così un pulsante non può promettere qualcosa che verrà poi
  rifiutato. Il permesso viene comunque ricontrollato al momento dell'azione.
- Ogni rifiuto arriva **già scritto in italiano** dal server: l'interfaccia lo
  mostra, non lo inventa.
- Il **proprietario non è una riga** di `project_member`: è già `project.userId`.
  Duplicarlo creerebbe due verità sullo stesso fatto, e prima o poi
  divergerebbero. La proprietà non si assegna dal menu dei ruoli.
- Si invita chi ha **già un account**: mandare inviti per email è un altro
  lavoro (SMTP) e fingerlo sarebbe peggio che non averlo — infatti lo diciamo.

Unit **19/19** su permessi e transizioni, e2e `e2e/test-board.mjs` **22/22**.

### 2 · Sottotitoli video temporizzati, SRT/VTT, burn-in

Lo Studio Video aveva già un testo per clip. Non basta: **il testo segue il
montaggio, il sottotitolo segue la voce**. Deve poter comparire a metà clip,
finire prima, e uscire in un file che altri programmi aprono.

- `lib/subtitles.ts` (puro): legge e scrive **SRT e WebVTT**, con i due formati
  di tempo (virgola e punto), ritorni a capo di Windows compresi. Una riga
  rovinata viene saltata: un file quasi buono deve restare utile.
- **Controlli di leggibilità** che segnalano senza bloccare: sotto 0,7s non si
  fa in tempo a leggere, oltre 21 caratteri al secondo si legge a fatica, più di
  due righe coprono l'immagine.
- **Sovrapposizioni tolte da sole**: due sottotitoli insieme sullo schermo si
  coprono a vicenda, meglio accorciare il primo di un decimo di secondo.
- **Copione distribuito**: si incolla il testo e viene diviso sul video con
  tempi proporzionali. Non è trascrizione automatica (serve un modello): è il
  caso vero di chi ha già il copione e non vuole scrivere quaranta tempi a mano.
- **Burn-in**: i sottotitoli si imprimono nell'immagine con un PNG trasparente
  per sottotitolo, sovrapposto solo nel suo intervallo. Niente `drawtext` né
  `subtitles`: il core ffmpeg.wasm non porta font né libass, e un filtro assente
  fallirebbe **in silenzio** lasciando il video senza sottotitoli. Se
  l'impressione non riesce, **lo diciamo** invece di consegnare un file muto.
- Dettaglio d'insieme: se in quel tratto c'è un sottotitolo, il titolo di clip
  in basso **sale**, sia nell'anteprima sia nell'export. Due testi sovrapposti
  non si leggono né l'uno né l'altro.

Unit **31/31**, e2e `e2e/test-video-subtitles.mjs` **16/16**.

### 3 · Preparazione Capacitor: deep-link, icone, splash, checklist store

Tutto ciò che si poteva fare **senza gli account** è fatto (`docs/CAPACITOR.md`).

- `lib/deep-links.ts` (puro): decide quali link aprono l'app. Il punto è di
  sicurezza, non di comodità — se l'app aprisse nel proprio webview qualunque
  indirizzo le venga passato, una pagina straniera comparirebbe dentro la
  cornice di Immaginia, con la sessione dell'utente intorno. Fuori dal nostro
  dominio si esce nel **browser di sistema**, dove la barra degli indirizzi si
  vede. Respinti: `javascript:`, `data:`, `file:`, gli indirizzi con credenziali
  dentro (`https://www.immaginia.com@evil.example`) e i domini che ci somigliano.
- `scripts/gen-app-icons.mjs`: icone e schermate di avvio dal marchio vero, con
  i vincoli veri dei negozi (1024 senza trasparenza per iOS, primo piano entro
  il 66% per l'icona adattiva Android, avvio quadrato 2732).
- `scripts/gen-app-links.ts`: genera `apple-app-site-association` e
  `assetlinks.json` **dalla stessa lista** di percorsi che usa l'app. Senza Team
  ID e impronta di firma restano **modelli** in `mobile/well-known/`: iOS mette
  in cache l'AASA per giorni, pubblicarne uno finto rompe i collegamenti anche
  dopo averlo corretto.
- Nella checklist è scritto anche ciò che è scomodo: Apple respinge le app che
  sono solo un sito in una cornice (**linea guida 4.2**), servono fotocamera,
  condivisione di sistema e salvataggio nel rullino; Google Play chiede **12
  tester per 14 giorni** ai nuovi account, ed è il vincolo che allunga di più i
  tempi.

Unit **18/18** sui collegamenti profondi.

### 4 · Portfolio, critica strutturata, reputazione e opportunità

Nuova pagina **Reputazione e opportunità** (`/reputazione`).

- **Critica strutturata**: cinque assi con voto da 1 a 5, più due campi
  obbligatori — che cosa funziona e che cosa cambieresti. **Niente numeri senza
  parole**: un 2 su 5 senza spiegazione non insegna nulla, ferisce e basta. E
  serve sempre almeno un pregio, non per gentilezza obbligata ma perché chi deve
  trovare la cosa riuscita guarda il lavoro davvero. Copiare la stessa frase nei
  due campi non aggira la regola.
- **Reputazione da fatti verificati, non da like**: critiche dichiarate utili da
  chi le ha ricevute, progetti approvati **da un altro**, lavori pubblicati,
  remix ricevuti, livello Quest. Ogni fonte ha un tetto — nessuna si coltiva
  all'infinito — e **ogni punto ha una riga che dice da dove viene**: un
  punteggio che non si può spiegare non si può nemmeno contestare.
- Chi è appena arrivato **non è «poco affidabile», è senza dati**: sono due cose
  diverse, e il numero da solo non le distingue. Sotto la soglia di prove il
  livello resta «Nuovo» e la pagina lo scrive.
- **Disponibilità e richieste**: si dichiara se si è disponibili e che cosa si sa
  fare; ogni abbinamento porta con sé **il perché**, e chi è escluso sa perché lo
  è. **Nessun prezzo, da nessuna parte**: pagamenti e contratti sono una
  decisione commerciale che Marco non ha ancora preso, e un mezzo marketplace
  nascosto sarebbe la cosa più difficile da smontare dopo.
- Effetto collaterale utile: le metriche Quest sono state estratte in
  `lib/server/quest-metrics.ts` e ora hanno **una fonte sola** — calcolarle due
  volte avrebbe prodotto due Quest diverse.

Unit **30/30**, e2e `e2e/test-reputation.mjs` **21/21**.

### 5 · Diagrammi con connettori e strumenti pro

Nuovo strumento **Diagramma** nell'editor.

Un connettore non è una linea fra due punti: è un **legame fra due oggetti**. Se
una casella si sposta, la linea la segue; se si ingrandisce, si riattacca al
bordo nuovo. È questa la differenza fra un disegno e un diagramma — ed è il
motivo per cui non salviamo coordinate, ma le ricalcoliamo dai due riquadri.

- Sei forme di flusso originali (processo, decisione, inizio/fine, dati,
  documento, archivio), ognuna con la spiegazione di **a che cosa serve**.
- Tre forme di connettore: dritto, squadrato ad angolo retto, curvo con uscita
  perpendicolare al lato. Il lato di aggancio lo sceglie la geometria, come
  farebbe l'occhio.
- Il connettore **non si può trascinare**: trascinarlo lo staccherebbe dalle
  caselle, cioè esattamente ciò che un connettore non deve poter fare. E sta
  **sotto** le caselle: una linea sopra il testo rende il diagramma illeggibile.
- Se una casella viene eliminata, il connettore orfano **sparisce con lei**: una
  freccia appesa al vuoto è peggio di nessuna freccia.
- **Strumenti pro sul foglio**: allineamento (sinistra, centro, alto, metà) e
  spazi uguali in orizzontale e verticale, presi dall'editor e messi dove
  servono. In un diagramma contano più che altrove: caselle storte si leggono
  come un errore, non come uno stile.
- Il ridisegno passa da `requestAnimationFrame`: durante un trascinamento
  l'evento arriva decine di volte al secondo, e ricalcolare a ogni evento
  farebbe scattare il movimento.

Unit **19/19**, e2e `e2e/test-diagram.mjs` **17/17**, contratto plugin **11/11**
e barra strumenti **10/10** (24 strumenti registrati).

**Serve da Marco:** eseguire la **migrazione** da `/admin` — questa release
aggiunge `project_member`, `project.stage`, `critique`, `creator_profile` e
`brief`. Finché non gira, Bacheca e Reputazione restano vuote **senza errori**,
come previsto.


**Verifica della release:** unit **196/196**, staging completo verde su tutte e
sei le suite (social 22/22, editor 31/31, smoke 10/10, prodotto, accessibilità,
SEO 26/26 pagine pulite), `npx tsc --noEmit` pulito, lint a zero avvisi e budget
di qualità rispettati.

### Due test resi affidabili, non silenziati (25/7)

La CI ha segnato rosso su due prove che in locale erano verdi. Nessuna delle
due era un difetto del prodotto: erano **controlli istantanei su cose che
arrivano dopo**.

- `test-board`: aspettava il contenitore della bacheca, che compare subito, e
  poi contava le colonne, che compaiono quando risponde il server. Su una
  macchina lenta misurava il momento sbagliato. Ora aspetta il contenuto.
- `test-mobile-recovery`: `isVisible()` non aspetta nulla, e la pagina dei
  messaggi si ridisegna quando arriva la conversazione. Ora si aspetta che
  composer e ritorno all'elenco compaiano, e **l'attesa riuscita è la
  verifica**. Verificato con sette esecuzioni consecutive verdi (prima
  falliva 2 volte su 5).

- **La lingua dei test va fissata.** L'ultimo rosso della CI non era un difetto
  del prodotto: la macchina di GitHub ha il browser in inglese, l'interfaccia
  rispondeva «Editor» e il controllo cercava «Redattore». Le quattro prove
  nuove ora impostano `immaginia.lang = "it"` all'avvio, come già faceva
  `test-mobile-recovery`.

Le attese non nascondono nulla: se l'elemento non arriva, il test fallisce lo
stesso — solo per il motivo vero.

### Trappola operativa trovata e chiusa (25/7)

Due giri di verifiche sono risultati rossi **per niente**: sulla porta 3000 era
rimasto acceso un `next start` di una sessione precedente. `npm run staging`
avviava il proprio server, quello falliva in silenzio, e le suite giravano
contro una **build vecchia** — con fallimenti in pagine che non avevo toccato.

Ora `scripts/staging.mjs` **si ferma prima di partire** se qualcosa risponde già
su quella porta, e dice come chiuderlo. Un verdetto falso costa più di un
verdetto mancato.

### Cosa posso fare autonomamente adesso (coda aggiornata al 26/7, dopo la v17)

Gli otto punti della coda precedente sono chiusi da questa release, più le
impostazioni SMTP. Quello che resta, in ordine di utilità:

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| 1 | Generatore immagini: cronologia locale delle generazioni, «rigenera con lo stesso testo» e «apri direttamente nell'editor» | Nessuno: interamente nel repository |
| 2 | Inviti al team **per chi non ha ancora un account**: link con token a scadenza e registrazione che porta dentro al progetto | L'invio vero usa l'SMTP che ora si configura da /admin |
| 3 | Settimo split e altra riduzione dei 247 `as any` | Nessuno |
| 4 | Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe | Nessuno per la V1 locale |
| 5 | Notifica in-app (non solo email) per invito e passaggio di stato, con la campanella già esistente | Nessuno |
| 6 | Calibrazione MUSA V2 su dati simulati, replay storico e confronto | La calibrazione **vincente** richiede dati beta reali nel tempo |
| 7 | Azioni di moderazione vere collegate alla coda antifrode | Le regole definitive sono una scelta di prodotto tua |
| 8 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 9 | Attestati condivisibili come immagine e pagina profilo dei traguardi | Nessuno |
| 10 | Voto/moderazione roadmap e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 11 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 12 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |
| 13 | Adapter Redis/VPS del rate-limit già scritto: manca solo il collegamento | L'attivazione richiede l'infrastruttura, non altro sviluppo |
| 14 | Pagine dedicate agli altri strumenti (collage, sottotitoli, diagrammi), come si è fatto per il generatore | Nessuno |

**Serve Marco (non posso farlo io):** SPF e DKIM nel «Pannello DNS» di
ServerPlan · le credenziali SMTP da inserire in `/admin` → «Email in uscita»
(io ho fatto il pannello, la casella è tua) · accesso SSH al VPS e
autorizzazione Cloudflare per il cutover (guida passo passo pronta in
`docs/MIGRAZIONE-PASSO-PASSO.md`) · account Apple/Google e Team ID per l'app ·
decisione sulla licenza dei contenuti pubblici · decisione su pagamenti e
contratti prima di qualunque marketplace.

### Coda della v16 (chiusa dalla v17, conservata per la cronologia)

### Cosa posso fare autonomamente adesso (coda aggiornata al 26/7)

Gli otto punti chiesti da Marco sono chiusi. Quello che resta, in ordine di
utilità:

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| 1 | Portare **le sezioni esistenti** della homepage dentro l'editor pagine (oggi si aggiungono blocchi nuovi, non si modificano quelli storici) | Nessuno: interamente nel repository |
| 2 | Collage: riempimento con più foto in un colpo solo e trascinamento fra celle | Nessuno |
| 3 | Sottotitoli: self-hostare il modello di trascrizione in `/models` per non dipendere dall'hub alla prima esecuzione | Nessuno; allunga la build di qualche minuto |
| 4 | Diagrammi: testo dentro la forma che si adatta, ed etichette sui connettori | Nessuno |
| 5 | Sesto split e altra riduzione dei 260 `as any` | Nessuno |
| 6 | «Chiedo una critica» sulla pagina pubblica del lavoro, con notifica a chi risponde | Nessuno |
| 7 | Inviti al team via email e avvisi di passaggio in revisione | L'invio vero usa le credenziali SMTP già in tuo possesso |
| 8 | Pagina dedicata al generatore immagini, in stile Pixlr | I provider gratuiti hanno limiti da dichiarare onestamente |
| 9 | Calibrazione MUSA V2 su dati simulati, replay storico e confronto | La calibrazione **vincente** richiede dati beta reali nel tempo |
| 10 | Azioni di moderazione vere collegate alla coda antifrode | Le regole definitive sono una scelta di prodotto tua |
| 11 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 12 | Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe | Nessuno per la V1 locale |
| 13 | Attestati condivisibili come immagine e pagina profilo dei traguardi | Nessuno |
| 14 | Voto/moderazione roadmap e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 15 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 16 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |
| 17 | Adapter Redis/VPS del rate-limit già scritto: manca solo il collegamento | L'attivazione richiede l'infrastruttura, non altro sviluppo |

**Serve Marco (non posso farlo io):** SPF e DKIM nel «Pannello DNS» di
ServerPlan · accesso SSH al VPS e autorizzazione Cloudflare per il cutover
(guida passo passo pronta in `docs/MIGRAZIONE-PASSO-PASSO.md`) · account
Apple/Google e Team ID per l'app · decisione sulla licenza dei contenuti
pubblici · decisione su pagamenti e contratti prima di qualunque marketplace.

### Cosa posso fare autonomamente adesso (coda aggiornata al 25/7, dopo la v15)

I cinque blocchi 5-9 della coda precedente sono chiusi da questa release. Quello
che resta, in ordine di utilità:

| # | Blocco autonomo | Confine da non fingere completato |
|---:|---|---|
| 1 | Quinto split (`use-editor` 3.095 righe, sezioni Editor rimaste) e altra riduzione dei 265 `as any` | Nessuno: interamente nel repository |
| 2 | Portare i contenuti veri di homepage e landing dentro l'editor pagine, così ogni sezione diventa modificabile | Nessuno: interamente nel repository |
| 3 | Trascrizione automatica dei sottotitoli con Whisper **locale** (WASM), sull'onda del lavoro appena fatto | Nessuno per la V1 locale; i modelli cloud richiederebbero una chiave |
| 4 | Diagrammi: disposizione automatica delle caselle, connettori che evitano gli ostacoli, testo dentro la forma | Nessuno: geometria, tutta verificabile |
| 5 | Inviti al team via email (il ciclo SMTP esiste già per i ticket) e notifiche di passaggio in revisione | L'invio vero dipende dalle credenziali SMTP già in tuo possesso |
| 6 | Critica: pulsante «Chiedo una critica» sulla pagina pubblica del lavoro e notifica a chi risponde | Nessuno: interamente nel repository |
| 7 | Calibrazione MUSA V2 su dati simulati, replay storico e pannello di confronto | La calibrazione **vincente** richiede dati beta reali nel tempo |
| 8 | Azioni di moderazione vere (sospensione temporanea, limitazione) collegate alla coda antifrode | Le regole definitive sono una scelta di prodotto tua |
| 9 | Editoriale completo en/it/pt/ru; infrastruttura arabo/RTL e CJK | QA madrelingua finale è una validazione esterna |
| 10 | Timbro clone, bacchetta magica e cornici trascinabili in stile Adobe | Nessuno per la V1 locale |
| 11 | Attestati condivisibili come immagine e pagina profilo dei traguardi | Nessuno: interamente nel repository |
| 12 | Voto/moderazione roadmap, notifiche e ciclo ticket→rilascio | Regole editoriali definitive restano una scelta di prodotto |
| 13 | SDK plugin interno, permessi e sandbox preparatoria | Marketplace pubblico e firma terzi sono una fase successiva |
| 14 | Workflow n8n esportabili, SEO tecnico e monitoraggio release | Installazione remota/Search Console richiedono accessi proprietari |
| 15 | Adapter Redis/VPS del rate-limit già scritto: manca solo il collegamento | L'attivazione richiede l'infrastruttura, non altro sviluppo |

**Serve Marco (non posso farlo io):** migrazione da `/admin` dopo il deploy ·
SPF e DKIM nel «Pannello DNS» di ServerPlan · accesso SSH al VPS e
autorizzazione Cloudflare per il cutover · account Apple/Google e Team ID per
l'app · decisione sulla licenza dei contenuti pubblici · decisione su pagamenti
e contratti prima di qualunque marketplace.

## ✅ RELEASE 2026.07.25-14 — SEO, editor pagine, cutover pronto

### 1 · Audit SEO del sito live (fatto)
Nuovo `scripts/seo-audit.mjs`: legge la sitemap e controlla ogni pagina vera.
Sul live: **2 errori e 100 avvisi**, tutti sistematici.
- `/gallery`, `/demo`, `/sign-up` avevano **titolo identico** e canonical verso
  la home: erano client component senza metadati propri → aggiunti `layout.tsx`
  (e `export const metadata` per sign-up, che è server).
- Due modelli omonimi → stesso titolo → pagine in competizione. Il catalogo ora
  numera `metaName` senza toccare il nome vero del progetto.
- Titoli 62-75 e descrizioni 164-182 su TUTTE le pagine modello: era il
  generatore. `lib/seo-meta.ts` accorcia sul confine di parola solo se serve.
- **Next non eredita `og:image`** quando la pagina definisce il proprio
  `openGraph`: causa delle 6 anteprime social mancanti. Aggiunto esplicitamente.
- H1 assenti: galleria ne ha uno visibile (+2 chiavi i18n × 32 dizionari),
  sign-up usa un h1 vero al posto dell'h3 del Card, demo ha un h1 `sr-only`
  perché È un'applicazione a schermo intero, non un documento.
- Corretto anche un falso positivo del mio script: confrontava l'URL intero del
  canonical, che giustamente punta al dominio di produzione anche in locale.
Risultato finale: **26/26 pulite**. `npm run test:seo` entra nello staging.

### 2 · Editor pagine statiche — scelta B+A (fatto)
Marco ha lasciato a me la scelta fra A (solo tema), B (blocchi) e C (HTML
libero). Scelto **B+A**. La C è stata scartata per un motivo concreto, non per
prudenza generica: markup arbitrario reso su pagine pubbliche è XSS permanente,
e un tag non chiuso rompe la home per tutti i visitatori.
- `lib/page-content.ts` (puro): blocchi, tema a token, sanificazione. Le
  destinazioni dei pulsanti accettano **solo percorsi interni** —
  `javascript:`, `data:` e link esterni scartati; le immagini solo interne o
  https (una data URL può contenere SVG con script).
- `lib/server/page-content-store.ts`: lettura con **fallback ai testi
  predefiniti** — la homepage non deve mai dipendere da questa tabella per
  esistere. Ogni salvataggio è una riga nuova: si torna indietro.
- Migrazione v21 `page_content`. Rotte `/api/admin/pages/:page` (GET admin,
  POST solo superuser). Pannello `admin-pages-editor.tsx`.
- Niente salvataggio automatico: pubblicare è un gesto deliberato.
- Il pannello rimette in pagina ciò che il **server** ha salvato: se un link
  esterno è stato scartato, il campo appare svuotato invece di illudere.
- Unit 15/15 (metà sono tentativi di iniezione), e2e **21/21**. I gate hanno
  trovato **due difetti veri**:
  1. il messaggio «Pubblicato» spariva subito, azzerato dal ricaricamento;
  2. **grave, visto solo dallo staging completo**: `data.history.length` su una
     risposta senza `history` faceva crollare l'INTERO pannello Admin — non
     solo l'editor: sparivano anche coda antifrode, migrazione e notifica
     ticket. È il motivo per cui `test-abuse-console` e `test-ticket-badge`
     fallivano insieme senza essere stati toccati. Ora `normalizePayload`
     non si fida della forma della risposta, e un test apre /admin con una
     risposta malformata e verifica che tutto il resto resti in piedi.
  Lezione: un componente dentro una pagina condivisa deve trattare la risposta
  come non attendibile, esattamente come si fa lato server.

### 3 · Cutover ServerPlan (pronto, serve accesso)
- `docs/CUTOVER-SERVERPLAN.md`: SeaweedFS con endpoint S3 **solo su loopback**,
  sequenza reversibile, TTL a 300s prima di toccare i DNS, ritorno indietro in
  cinque minuti, cinque gesti di verifica post-cutover.
- `scripts/migrate-thumbnails.mjs`: prova a vuoto per difetto; aggiorna la riga
  **solo dopo aver riletto** l'oggetto dallo storage; riprendibile perché
  seleziona solo le righe ancora in base64; a lotti con pausa.
- Checklist di restore **da provare prima**, con tabella dei tempi misurati.
- Il codice non cambia: cambia solo `STORAGE_ENDPOINT`.

Verifica: `npm run check` verde (unit 79/79), SEO 26/26, pagine 18/18.

## ✅ RELEASE 2026.07.24-13 — notifica ticket e piano editor pagine

Due richieste nuove di Marco (24/7).

### ✅ Search Console verificata + `<html lang>` corretto (25/7)

Marco ha completato la verifica e caricato la sitemap. Controllato dall'esterno
(8.8.8.8 e 1.1.1.1): TXT propagato, `sitemap.xml` 200 con **57 URL, tutte 200**,
robots corretto con Host e Sitemap.

**Difetto trovato ispezionando la produzione:** ogni pagina serviva
`<html lang="en">`, comprese `/it_it` e `/ru_ru` che hanno titolo, descrizione
e contenuto tradotti. Conseguenze reali: gli screen reader leggevano l'italiano
con fonetica inglese (WCAG 3.1.1) e il segnale di lingua contraddiceva hreflang.

**Perché nessun gate l'aveva preso:** axe verifica che `lang` **esista e sia
valido**, non che **corrisponda** alla lingua del testo. Nessuno strumento può
saperlo da solo — serviva guardare l'HTML servito.

Correzione: il middleware copia il percorso in un header (`x-immaginia-pathname`)
perché in App Router i layout non lo ricevono; `lib/request-locale.ts` lo mappa
sulla lingua **riusando `LANDING_LOCALES`**, la stessa tabella che genera
titoli, descrizioni e hreflang: così le tre cose non possono divergere. Il
middleware non aveva callback `authorized`, quindi avvolgerlo non tocca
l'autenticazione. Unit 5/5; `test-landing-templates` aggiornato (asseriva
"esattamente un elemento con quel lang" — ora sono due, ed è giusto) → 15/15.

Verificato sul build locale: `/it_it`→it-IT, `/en_us`→en-US, `/pt_pt`→pt-PT,
`/ru_ru`→ru-RU, il resto resta `en`.

**Resta aperto:** SPF e DKIM non sono pubblicati nella zona ServerPlan (esistono
solo in Plesk, che non è autoritativo). Senza, le email da `@immaginia.com` non
hanno nulla che ne dimostri l'autenticità.

### 🔑 Verifica Google Search Console (24/7, in corso — tocca a Marco)
Marco ha aperto la verifica di `immaginia.com` e mi ha passato il token. Il DNS
è su **Plesk** (suo hosting), non su un provider con API accessibili da qui:
**non posso aggiungere io il record**. Scritta l'istruzione esatta in
`docs/DNS-immaginia-com.md` § "Passo 3-bis": TXT sul dominio **radice**, valore
completo di `google-site-verification=`, e soprattutto — se esiste già un TXT
apex con l'SPF — **un secondo record separato, mai il testo dentro l'SPF**,
altrimenti si rompe l'SPF e la posta comincia a finire in spam.
Appena il dominio è verificato si sblocca il SEO tecnico (sitemap,
indicizzazione, monitoraggio).

### ✅ Notifica ticket in `/admin` (fatta)
- `GET /api/admin/tickets/count`: due COUNT (`aperto`, `in_lavorazione`,
  `alta` fra gli aperti). Rotta minuscola apposta: il badge la chiama ogni
  minuto. Resiliente: tabella non migrata → zeri, mai 500.
- `admin-ticket-badge.tsx`: numero sulla scritta "Ticket", aggiornamento ogni
  60s **solo a scheda visibile** + riallineamento immediato al rientro.
- Decisioni prese per non essere fastidiosi: zero aperti = **nessun** pallino
  (un "0" è rumore); priorità alta = rosso invece di un secondo numero;
  >99 = "99+"; **errore API = nessuno zero inventato**, tiene l'ultimo valore.
- `e2e/test-ticket-badge.mjs` **13/13**, incluso il caso di API rotta.

### ⬜ Editor pagine statiche (piano, non costruito)
Marco vuole cambiare HTML/tema di homepage e landing dal pannello. Non l'ho
costruito perché ci sono **tre varianti con rischi molto diversi** e sceglierne
una sbagliata significa buttare il lavoro:
- **A** solo tema (token: colori, font, raggi) — rischio nullo;
- **B** contenuti a blocchi (testi, immagini, ordine, visibilità) — rischio
  nullo perché si salva **dato**, non markup — **consigliata**;
- **C** HTML libero — XSS permanente su pagine pubbliche e una parentesi
  sbagliata rompe la home per tutti.
Raccomandazione: **B + A**. Piano in tre fasi (tabella `page_content` con
fallback ai testi attuali se la riga manca; sezione "Pagine del sito" in
/admin con anteprima; solo superuser + versioni ripristinabili) scritto in
`ROADMAP.md`. La scelta è di prodotto: aspetto Marco.

Verifica: `npm run check` verde, notifica ticket 13/13.

## ✅ RELEASE 2026.07.24-12 — cinque blocchi autonomi completati

Richiesta di Marco: «procedi con tutti i punti da 1 a 5 senza fermarti,
portali al completamento». Fatti tutti e cinque, ognuno con prove.

### 1 · Quarto split
- `app/admin/page.tsx` **1.592 → 1.163**: le cinque sezioni analitiche
  (utenti, progetti, feedback, attività, prodotto) vivono in
  `admin-sections.tsx`, con un dispatcher unico.
- `api/social.ts` **1.454 → 1.117**: raccolte e messaggi privati in
  `social-collections.ts` e `social-messages.ts`. I percorsi non cambiano:
  le funzioni appendono le stesse rotte alla stessa app Hono.
- `properties-panel.tsx` **1.177 → 1.102**: etichette/campioni in
  `properties/property-labels.ts`, controller dell'ombra immagine in
  `properties/use-image-shadow.ts`.
- `as any` **279 → 265**: in `grid-guides.ts` dieci asserzioni sono sparite
  insieme alla causa — `closestSnap()` con `for…of` invece di `forEach`,
  così TypeScript non restringe più il risultato a `never`.

### 2 · Test, accessibilità, resilienza, staging
- **`npm run staging`** (`scripts/staging.mjs`, `docs/STAGING.md`): build con
  `NEXT_PUBLIC_E2E`, server di produzione, cinque suite nell'ordine della CI.
  Nato da un problema vero incontrato in questa sessione: su `npm run dev`
  React monta due volte e `test-analytics` falliva **senza regressione**.
- **`npm run test:resilience`** (nuovo, dentro `npm run check`): 20 controlli
  statici. Ha trovato un difetto reale — `getProductKpis` faceva cadere
  l'intera sezione Prodotto per una query storta; ora ogni blocco degrada.
  Chi propaga di proposito è in un elenco motivato ed è verificato che il
  chiamante lo avvolga davvero.
- Accessibilità: da 4 pagine su 1 viewport a **10 pagine × 2 viewport** (20
  controlli), con focus da tastiera e overflow orizzontale. **Tre difetti veri
  trovati e corretti**: su `/sign-up` i link legali erano distinguibili solo
  dal colore (ora sottolineati, testo 11px→13px); su `/termini` e `/privacy`
  la nota finale era `slate-400` a 13px, sotto 4.5:1 (ora `slate-600` a 14px).
  Vivevano da mesi: le quattro pagine dell'audit precedente non le toccavano.
- Coverage: da 1 modulo a **6**, soglie 95/90/85. Unit test **11 → 55**.

### 3 · Antifrode
- `lib/abuse-detection.ts` (puro): sei segnali, punteggio non lineare, livelli
  ok/watch/suspect e ragioni in italiano. Non blocca nessuno.
- Falsi positivi di prima classe: ogni assoluzione alza la soglia del 25%
  (max +100%) per quell'account; un caso grave resta grave comunque.
- `lib/server/abuse-queue.ts` + `GET /api/admin/abuse` +
  `POST /api/admin/abuse/review` (superuser) + tabella `abuse_review` (v18).
- Console `admin-abuse-console.tsx`: coda ordinata, motivi, due pulsanti.
- `lib/rate-limit-store.ts`: contratto separato, `setRateLimitStore()` per
  l'iniezione, diagnostica che **dichiara** di essere per-istanza.

### 4 · MUSA V2
- `lib/canvas-signals.ts`: cura del canvas dal JSON Fabric (elementi, respiro,
  baricentro, palette, caratteri). Locale e deterministica.
- Calcolata alla pubblicazione in `public_design.canvasSignals` (v19), con
  fallback se la colonna non c'è ancora.
- Affinità personale da comportamenti espliciti; zero per chi non è loggato.
- Guardrail dichiarati: cura ≤ 1,1 (e scende con l'evidenza), affinità ≤ 0,9,
  diversità di formato satura a 4.
- Esperimento a tre bracci (`musa-v2-launch`) e replay Admin a tre colonne.

### 5 · Quest V2
- Tre challenge settimanali deterministiche dalla settimana ISO; nessuna
  premia il tempo passato (verificato da un test).
- Notifiche sobrie: `quest_notice` (v20) con indice UNICO — una volta sola.
- Attestati firmati HMAC e pagina pubblica `/attestato/[token]`: verificabili
  senza login e senza database, non scadono, mai l'email.
- 17 chiavi i18n nuove in tutti e 32 i dizionari.

### Da fare dopo il deploy
In `/admin`, pulsante **"Esegui la migrazione"** (nuovo, 24/7): `tables` deve
contenere `abuse_review`, `public_design.canvasSignals` e `quest_notice`.

**Il pulsante migrazione era inutilizzabile proprio per il proprietario
(segnalato da Marco 24/7):** chi entra in `/admin` con la SESSIONE non ha
nessuna chiave in memoria (`key = ""`), e la schermata che la chiede compare
soltanto a chi NON è autenticato — quindi il pulsante rispondeva sempre
"chiave non valida" senza offrire un modo per fornirla. Ora il riquadro chiede
la chiave lì dentro, spiega dove trovarla (Vercel → Environment Variables) e
la ricorda in localStorage quando funziona. Senza chiave non chiama nemmeno
l'API: chiede prima.

Perché la migrate pretende comunque la chiave e non basta essere superuser: è
il percorso di **bootstrap**, deve funzionare anche a database vuoto quando
nessun ruolo esiste ancora, quindi non può fidarsi di un ruolo letto dal
database. Il confine resta dov'era.

**Correzione di rotta chiesta da Marco (24/7): R2 NON va configurata.**
Avevo elencato `STORAGE_SECRET_KEY` fra le cose da fare, ma il piano
infrastruttura aveva già deciso il contrario: lo storage di produzione sarà
**SeaweedFS sul VPS ServerPlan**, e «Cloudflare R2 resta soltanto un'eventuale
destinazione off-site, **non un requisito di produzione**»
(`docs/PIANO-INFRASTRUTTURA-ZERO-COSTI.md`, sezione Storage). Stavo chiedendo
a Marco di procurarsi una chiave per un servizio che abbiamo deciso di non
usare.
Le `STORAGE_*` non sono specifiche di R2: sono lo standard S3, quindi la
stessa `STORAGE_SECRET_KEY` conterrà il segreto di SeaweedFS al cutover — il
codice del provider non cambia. Aggiornati `docs/STATO.html` (punto 7 non è
più "in attesa della Secret Access Key"), `ROADMAP.md` e la roadmap pubblica,
che parlano di storage compatibile S3 e non più di R2 come passo pendente.

**Diagnostica R2 fuorviante (segnalata da Marco 24/7):** il pannello mostrava
`STORAGE_PUBLIC_URL` in rosso accanto a "mancano chiavi indispensabili", ma è
**facoltativa** (`isStorageConfigured` richiede solo endpoint, bucket,
accessKey e secret). Sembravano mancare due bloccanti quando ne manca una sola.
Ora `/storage-health` distingue `required` da `optional`, nomina la variabile
esatta da aggiungere su Vercel (`STORAGE_SECRET_KEY`) e il pannello mostra le
facoltative in grigio con l'etichetta "(facoltativa)".

**Errore trovato subito da Marco:** `CLAUDE.md` documentava
`/api/admin/migrate?key=imm-setup-2026`, ma `hasAdminSetupKey` legge **solo**
l'header `x-admin-key` — dal browser risponde sempre `{"error":"Unauthorized"}`.
Corretti sia `CLAUDE.md` sia il pannello: `admin-migrate-panel.tsx` manda la
chiave nell'intestazione e mostra l'elenco delle tabelle verificate.

Verifica: `npm run check` verde e `npm run staging` con tutte le suite del
browser verdi.

## ✅ RELEASE 2026.07.24-11 — terzo refactoring e tipi di dominio

Eseguito il blocco 1 della coda autonoma dichiarata nella `-10`. Solo
spostamento e tipizzazione: **nessun comportamento è cambiato**.

- `use-editor.ts` **3.586 → 3.094**: primitive, catalogo forme esteso,
  bottoni, decori, frecce vettoriali, linee stilizzate con terminali e cornici
  porta-immagine vivono in `utils/editor-shape-factories.ts`, creato con
  `createShapeFactories({ canvas, addToCanvas, getWorkspace, colori })` e
  riversato nell'`Editor` con lo spread — stesso schema di `createExporters` e
  `createLayerImporters`.
- `api/[[...route]]/admin.ts` **1.475 → 1.060**: l'intero DDL della `/migrate`
  è in `lib/server/admin-migrations.ts` (`runAdminMigrations()` +
  `MIGRATED_TABLES`). La rotta resta solo il controllo d'accesso. Per aggiungere
  una migrazione ora si tocca un file solo.
- `api/[[...route]]/social.ts` **1.732 → 1.454**: il grafo social (blocchi e
  silenzi, cuori già messi, alleggerimento thumbnail/avatar, hashtag, formato
  in ricerca, amicizie, notifiche, proprietario del design, conteggi profilo)
  è in `lib/server/social-graph.ts`.
- `app/admin/page.tsx` **1.899 → 1.592**: tipi/formattatori in
  `admin-types.ts`, grafici in `admin-charts.tsx`, elenco progetti in
  `admin-project-list.tsx`.
- `lib/server/sql-rows.ts`: `rowsOf<T>()` e `SqlRow` in un posto solo, usati
  ora anche dalle rotte admin. `social-api-helpers` li riesporta per non
  toccare i chiamanti storici.
- Tipi di dominio nuovi: `SocialSafety`, `PublicDesignOwner`, `FollowStats`,
  `FriendStatus`, `FriendInfo`, `NotificationKind`, `FrameMarks`. Le funzioni
  del grafo sono generiche: non perdono la forma della riga del chiamante e
  dichiarano i campi che aggiungono.
- Debito: `as any` **287 → 279**, `@ts-ignore` **0**, eslint-disable **46**.
- Budget: soglie abbassate su tutti e quattro i file, **nuovo tetto sul
  pannello Admin (1.593)** e controllo strutturale che verifica che ogni modulo
  estratto esista *e* sia ancora quello importato dal file grande.
- Bundle editor invariato: 471 kB First Load, 1.314.339 B raw / 396.800 B gzip.

Residuo aperto (non fingerlo chiuso): quarto split delle sezioni del pannello
Admin, di Properties e delle rotte social rimaste; il resto della coda
autonoma è invariato.

Verifica: `npm run check` verde, audit runtime **0 vulnerabilità**, coerenza
roadmap **16/16**, budget verdi.

## ✅ RELEASE 2026.07.24-10 — regola permanente di consegna

Marco richiede che **ogni consegna futura**, dopo verifica e prima della
risposta finale:

1. aggiorni `ROADMAP.md`, questo file, `docs/STATO.html`, gli archivi e
   `/roadmap`;
2. riallinei ogni passo lavorato distinguendo fatto/parziale/residuo;
3. incrementi la versione, esegua `test:roadmap-consistency`, build e test;
4. pubblichi su `main`, attenda Quality e controlli revisione/health live;
5. chiuda sempre con la lista **“Cosa posso fare autonomamente”** e con il
   confine delle sole dipendenze umane reali.

Questa è una regola di progetto permanente, non una preferenza temporanea
della conversazione. La coda autonoma canonica, ora composta da 15 blocchi, è
nella release `2026.07.24-10` di `ROADMAP.md` e nella roadmap pubblica.

Verifica locale: `npm run check` verde, audit runtime **0 vulnerabilità**,
coerenza roadmap **15/15**, build/budget verdi e roadmap browser **8/8**.

## ✅ RELEASE 2026.07.24-9 — stati roadmap riallineati

- Verifica richiesta da Marco: **copia/incolla fra progetti era già completato**
  nel commit `920275f` e correttamente segnato ✅ in `ROADMAP.md` e nella
  roadmap pubblica.
- Individuata una lacuna reale: la prova cross-tab era descritta nel commit ma
  non esisteva come test automatico durevole.
- Aggiunto `e2e/test-clipboard-cross-project.mjs`: due editor distinti,
  persistenza versionata, reidratazione, forma/colore, alt text, link,
  proprietà custom e offset progressivo, **6/6**. Collegato alla suite Editor.
- Riallineati i falsi aperti rimasti nei blocchi storici: root/locali, MUSA V1,
  Quest V1, coverage/smoke, payload Dashboard, guide/history, modello plugin,
  Stili, Sfondi e cronologia versioni.
- I residui sono stati separati senza cancellarli: MUSA/Quest V2, editoriale
  completo/nuovi alfabeti, storage esterno, terzo refactoring, team/Kanban,
  realtime, Video e app.
- Audit dettagliato: `docs/AUDIT-ROADMAP-2026-07-24.md`.
- Nuovo gate `test:roadmap-consistency`: versione e task canonici devono
  restare coerenti fra file locali, pagina pubblica, archivi e smoke.
- Verifica finale: `npm run check` verde, audit runtime **0 vulnerabilità**,
  build e budget verdi; clipboard **6/6**, coerenza roadmap **14/14** e pagina
  roadmap **8/8**.

## ✅ RELEASE 2026.07.24-8 — hotfix Dashboard progetti

- Segnalazione reale: la Dashboard mostrava «Impossibile caricare i progetti».
- Diagnosi dai log Vercel: `/api/projects` falliva con PostgreSQL `22P02`
  perché il conteggio multipagina convertiva direttamente ogni `project.json`
  a `jsonb`.
- La creazione di un progetto vuoto usa intenzionalmente `json: ""` prima
  dell'autosalvataggio: non era corruzione né perdita di dati.
- La query usa ora `pg_input_is_valid` prima del cast. JSON vuoto/troncato
  resta elencato con una pagina; JSON valido conserva il conteggio esatto.
- `check-quality-budgets.mjs` non usa più marker obsoleti: riconosce la route
  reale e rende bloccanti payload leggero e resilienza del JSON.
- Nessun record è stato modificato o eliminato.

## ✅ RELEASE 2026.07.24-7 — quattro blocchi autonomi completati

### Anteprime Admin finalmente visibili

- `GET /api/admin/projects/:id/thumbnail` serve la miniatura privata soltanto
  ad admin/superuser/chiave Admin.
- `AdminProjectThumbnail` carica soltanto le card vicine al viewport. Se la
  miniatura manca o non è valida, usa `/preview` e renderizza la prima pagina
  dal JSON Fabric.
- Il clic apre l’overlay multipagina già esistente e richiede fullscreen.
- E2E Admin **27/27**: verifica sia miniatura presente sia fallback da JSON,
  apertura, pagina 1/2, frecce, chiusura e isolamento dei proprietari.

### Refactoring e debito bloccato

- `editor-layer-importers.ts` contiene import SVG/PSD prima interni a
  `use-editor.ts`.
- `properties/property-sections.tsx` contiene sezioni comprimibili, campi
  numerici, bordo, regolazioni e preview FX prima interne a Properties.
- Misure: `use-editor` **3.723→3.587**, Properties **1.579→1.178**,
  `as any` **290→287**, eslint-disable **48→46**, `@ts-ignore` resta **0**.
- `check-quality-budgets.mjs` blocca regressioni su tutti questi valori e
  anche su Social **1.733** e Admin **1.476** righe.

### Integrità, MUSA e A/B

- `social-integrity.ts`: limiti per identità su like/follow/commento/remix/
  segnalazione; doppioni commento normalizzati NFKC e confrontati sulle ultime
  24 ore.
- Ranking: self-like peso zero; account sotto 24 ore peso 0,25; remix e
  commenti conteggiati per persone distinte, senza l’autore.
- `musa-v1.0` è assegnato stabilmente contro `beauty-v1.0`; la risposta feed
  espone esperimento/variante e le impression salvano entrambi.
- Admin Prodotto mostra il replay comparativo top 10, sovrapposizione e segnali
  sospetti. MUSA V1 usa segnali esistenti e verificabili; qualità canvas e
  embedding sono esplicitamente MUSA V2.

### Immaginia Quest V1

- 37 traguardi, 7 livelli e 4 percorsi: Crea, Esplora, Contribuisci, Lavora.
- `/api/quest` calcola tutte le metriche dal database per l’utente autenticato.
- Dashboard: XP, livello, progresso, prossimo obiettivo e Sala dei Trofei.
- 55 chiavi Quest aggiunte a tutti i 32 dizionari (inglese fallback, italiano
  tradotto).

### Root e homepage locali

- `/` autenticata → `/dashboard`.
- Ospite → `/en_us`, `/it_it`, `/pt_pt` o `/ru_ru` da cookie/preferenza e
  `Accept-Language`; ogni lingua non supportata va in inglese.
- Le quattro route hanno canonical, hreflang, `x-default`, OpenGraph e sitemap.
- Il nucleo editoriale (nav, hero, template, beta e chiusura) è locale e non
  mostra piani a pagamento: tutte le funzioni sono disponibili durante la beta.
- Resta in roadmap la traduzione editoriale completa delle sezioni lunghe e,
  dopo, arabo/RTL e CJK.

### Verifiche pertinenti

Unit **11/11**, coverage ranking 100% righe; Admin **27/27**; landing/locali
**14/14**; Dashboard/Quest **13/13**; Properties **11/11**; PSD **19/19**;
SVG **10/10**; FX **35/35**; telemetria MUSA A/B, ricerca/classifica social e
roadmap pubblica **8/8**, tutti senza retry/flaky. Per la revisione distribuita
fanno fede GitHub Quality e `data-revision`/health della roadmap pubblica,
controllati nel passaggio di consegna.

## ✅ ANTEPRIMA ADMIN A SCHERMO INTERO — release 2026.07.24-6

Da `/admin`, dopo aver aperto i progetti di un proprietario, ogni riga è ora
cliccabile:

1. il clic richiede il fullscreen nativo; se il browser lo nega resta comunque
   un overlay che occupa tutta la finestra;
2. il progetto viene ricostruito dal JSON Fabric, quindi non dipende dalla
   miniatura né dalla configurazione R2/SeaweedFS;
3. i multipagina hanno frecce, `←`/`→`, contatore ed `Esc`;
4. il catalogo analitico resta leggero: il JSON arriva soltanto con
   `GET /api/admin/projects/:id/preview` dopo il clic;
5. la rotta usa la stessa autorizzazione del pannello Admin e non è pubblica.

Test `e2e/test-analytics.mjs`: **26/26** verdi, senza retry/flaky.

## ✅ ADMIN PROGETTI PER UTENTE — release 2026.07.24-5

Richiesta Marco del 24/7 completata:

1. cliccando la card **Progetti** in `/admin` compare l’elenco dei proprietari
   con il relativo numero di progetti;
2. ogni proprietario è espandibile e mostra i propri progetti, senza mescolarli
   con quelli degli altri utenti;
3. nella tabella **Utenti registrati**, il numero della colonna Progetti è
   cliccabile e apre lo stesso dettaglio contestuale;
4. l’endpoint `/api/admin/analytics` restituisce metadati leggeri
   (`id`, titolo, formato, date e proprietario), non il JSON del canvas né la
   miniatura;
5. `e2e/test-analytics.mjs` è ora nel gate `test:e2e:social`: **20/20** controlli
   verdi, inclusa la separazione tra proprietari.

Verifiche locali: typecheck, lint e build Next di produzione verdi.

## 🆕 TOPOLOGIA REALE — decisione 2026.07.24-4

Questi dati sono stati confermati da Marco e vanno trattati come memoria
operativa permanente:

1. **n8n non è su ServerPlan:** gira su una macchina Linux separata in casa ed
   è raggiungibile da `https://n8n.primisugoogle.com/`.
2. **ServerPlan è condiviso:** ospita circa 70–80 siti, ma usa attualmente
   circa il 20% della potenza. Immaginia può entrarvi in beta soltanto con
   container e limiti CPU/RAM/disco, senza toccare i siti esistenti.
3. **SMTP ServerPlan è incluso:** è la prima scelta confermata.
4. **Backup ServerPlan:** Marco ritiene di avere backup continuativo con quota
   circa 1.000 GB; verificare pannello/contratto prima del cutover.
5. **Backup off-site:** sono già disponibili 5 TB Google Drive a pagamento;
   usare backup cifrati, retention e restore drill.
6. **Espansione:** se Immaginia cresce si può prendere un server dedicato. Una
   macchina domestica più grande o un QNAP possono diventare nodo backup o
   worker, sostituendo/affiancando l’attuale macchina n8n.

n8n/domestico non deve essere nel percorso critico delle richieste utente:
automazioni e lavori pesanti passano da code persistenti e riprendono quando il
nodo torna online.

## ZERO COSTI AGGIUNTIVI — decisione 2026.07.24-3

Marco non vuole acquistare Vercel Pro o altri servizi. Il VPS ServerPlan già
disponibile è la destinazione di produzione. L’avviso ricevuto mostra Vercel
Hobby al 75% dei 10 GB Fast Origin Transfer e il piano è limitato all’uso
personale/non commerciale: non deve restare la fondazione di Immaginia.

Architettura registrata: Cloudflare Free → Tunnel → Next.js sul VPS;
SeaweedFS S3 self-hosted; Neon come ponte e poi PostgreSQL locale; GitHub
Actions/GHCR; SMTP ServerPlan incluso; PWA senza store. n8n resta sul nodo
Linux domestico separato. Nessun passaggio live prima di audit server, staging,
backup/restore e rollback.

Piano completo: `docs/PIANO-INFRASTRUTTURA-ZERO-COSTI.md`.

## ✅ BLOCCO AUTONOMIA 1–10 COMPLETATO — release 2026.07.24-2

Questa è la verità corrente e prevale sui blocchi storici successivi.

### Implementato

1. Auth.js aggiornato a core 0.41.3, adapter 1.11.3 e NextAuth beta.32:
   `npm audit --omit=dev` riporta **0 vulnerabilità**.
2. Telemetria privacy-first costruita end-to-end: eventi allowlist, identità
   pseudonima, sessione, batch/Beacon, errori, prestazioni, impression,
   aperture, like, commenti, remix, pubblicazioni, creazioni ed export.
3. KPI prodotto nel pannello Admin: attivi 1/7/30 giorni, sessioni, errori,
   creator, attivazione, retention D1/D7/D30, serie giornaliera, eventi e funnel
   per versione ranking.
4. Feed `Scopri` passato a `quality` con formula versionata `beauty-v1.0`:
   like, remix, commenti, CTR bayesiano, freschezza e penalità di ripetizione
   autore. Formula pura e SQL sono testabili/replayable.
5. Dieci smoke storici resi portabili (base URL e Chromium configurabili) e
   collegati alla GitHub Action insieme a social, editor, telemetria e WCAG.
6. Quality gate esteso: audit runtime, unit test, coverage, storage, rotazione,
   budget raw/gzip dell’editor, peso dei moduli, payload progetti e soglie di
   debito TypeScript.
7. `GET /projects` non legge più JSON Fabric né byte/base64 delle miniature:
   selezione esplicita, `pageCount` calcolato nel DB e miniatura privata servita
   da endpoint autenticato. Il percorso S3 è completo lato codice: la decisione
   successiva usa SeaweedFS sul VPS invece di rendere R2 un requisito.
8. Query KPI e ranking estratte rispettivamente in
   `src/lib/server/product-kpis.ts` e `social-explore.ts`, alleggerendo i
   controller Admin/Social.
9. Debito ridotto: `as any` **304→290**, `@ts-ignore` **45→0**; le soppressioni
   necessarie sono `@ts-expect-error` verificabili e la CI blocca regressioni.
10. Audit WCAG con axe su home/gallery/sign-in/roadmap: **0 violazioni
    serie/critiche**, focus tastiera verde. Corretti contrasto landing e
    caricamento locale improprio di Vercel Analytics.

### Verifica finale locale

- `npm run check`: verde, incluse typecheck, ESLint, audit runtime 0, coverage,
  sicurezza MCP, build Next 15.5.21 e budget.
- E2E: Social/operativo **15/15 suite**, Editor **28/28**, smoke **10/10**,
  telemetria prodotto verde, WCAG verde, Mobile Recovery **100/100**.
- Nessun flaky nel passaggio finale.
- Editor: **470 kB First Load JS**; manifest misurato dal gate:
  **1.311.146 B raw / 396.188 B gzip**.
- Debito sotto budget: `as any` 290, `@ts-ignore` 0, eslint-disable 48;
  `use-editor` 3.723 righe, Social API 1.741, Admin API 1.474.

### Prossima coda autonoma

1. DB di staging e smoke produzione non mutanti.
2. Terzo split Editor/Social/Admin e tipi di dominio al posto degli altri
   `as any`.
3. Rate-limit distribuito e console antifrode/moderazione.
4. MUSA V2 e calibrazione A/B con dati beta reali.
5. Quest V2 con challenge, attestati e notifiche.
6. Traduzione completa delle quattro homepage, poi arabo/RTL e CJK.
7. Kanban professionale e approvazioni.
8. Sottotitoli Video.
9. Preparazione Capacitor/deep-link/store.
10. Portfolio, critica, opportunità e automazioni n8n.

### Dipendenze umane residue

Marco deve soltanto autorizzare risorse che devono essere intestate a lui:
accesso temporaneo e limitato ServerPlan/Plesk/SSH, DNS/Cloudflare,
destinazione backup off-site, client OAuth, proprietà Search Console e scelta
legale della licenza pubblica. Gli account Apple/Google sono rinviati: la beta
usa la PWA e non paga gli store. Non deve scrivere codice. La guida è
`docs/CONFIGURAZIONE-SERVIZI-ESTERNI.md`; dopo che i valori saranno inseriti
negli ambienti corretti, Codex può fare integrazione, deploy e prova finale.

### Aggiornamento documentazione/pubblico

`ROADMAP.md` è v9; `docs/STATO.html`, gli archivi redirect, questa memoria e
la route pubblica `/roadmap` sono allineati a **2026.07.24-9**. Beauty e MUSA
sono versionati e confrontabili; Quest V1 e le quattro route mercato sono
attive nel prodotto. Lo storage live resta disattivo fino al passaggio
controllato a SeaweedFS sul VPS.

## 🔎 RIAUDIT STORICO 24/7 — fotografia prima del blocco 1–10

Marco ha chiesto di rileggere il progetto dopo molte modifiche, verificare il
funzionamento, aggiornare tutte le roadmap (compresa quella pubblica) e
ricostruire la coda eseguibile senza il suo intervento. Questa sezione
**sostituisce le conclusioni operative dei blocchi storici sotto** quando sono
in conflitto.

### Stato verificato

- Repository sincronizzata: `main` = `origin/main` al commit iniziale
  `4a84520`; **953 file tracciati**, circa **95.409 righe** in
  `src/*.{ts,tsx,css}`, **91 file / 10.708 righe E2E**.
- Il batch recente ha aggiunto PWA/offline, clipboard cross-project, 156 font
  lazy, nove fix editor/mobile, split editor/export, CSP/header, runner flaky,
  storage S3/R2, sfondo come livello, Bottoni, menu elementi, colori progetto,
  ticket→roadmap e controllo rotazione sotto l'elemento.
- `npm ci` da ambiente pulito: riuscito. `npm run check`: **verde** (typecheck,
  lint, patch guard, plugin contract, provider immagini, token, MCP e build
  Next 15.5.21). Build: `/editor/[projectId]` **469 kB First Load JS**;
  warning noto `import.meta` di Transformers, non bloccante.
- GitHub Actions sul commit `4a84520`: workflow **Quality verde**, inclusi
  `npm run check`, suite Social/support/collaboration e suite editor.
- Produzione: `/api/health` 200, DB `ok`, revisione `4a84520`; `/roadmap` 200,
  versione precedente `2026.07.23-15`, zero overflow a 390 px; dominio apex
  reindirizza correttamente a `www`; sitemap contiene `/roadmap`.
- PWA live verificata con Chromium: manifest presente, service worker
  registrato e controllante, reload offline → pagina
  **“Immaginia — Sei offline”**.
- Qualità strutturale: gli split sono reali, ma restano file grandi:
  `use-editor.ts` 3.554 righe, API Social 1.595, Properties 1.503, pagina Admin
  1.431, API Admin 1.428. Nel sorgente: **304 `as any`**, **45 `@ts-ignore`**,
  **48 `eslint-disable`**, un solo TODO.

### Due correzioni importanti alle dichiarazioni del 23/7

1. **Sicurezza dipendenze RIAPERTA.** `npm audit --omit=dev` oggi riporta
   **3 vulnerabilità runtime: 2 critical + 1 high** nel grafo Auth.js:
   `@auth/core` 0.41.2, `@auth/drizzle-adapter` 1.11.1 e `next-auth`
   5.0.0-beta.31. Le patch compatibili sono già disponibili: core 0.41.3,
   adapter 1.11.3, next-auth beta.32. Next 15.5.21 e Sharp 0.35.3 restano
   corretti. L'advisory email/magic-link non coincide col provider attivo e
   quella OAuth richiede condizioni aggiuntive, ma il grafo vulnerabile va
   comunque patchato e regredito subito.
2. **R2 NON è operativo in produzione.** La lettura live di
   `/api/storage-status` è ora possibile e restituisce:
   `configured:false`; endpoint, regione, bucket e access key = presenti;
   `STORAGE_SECRET_KEY=false`; public URL opzionale = assente. Quindi il codice
   `offloadThumbnail` ricade oggi nel fallback base64/Postgres. Provider, route
   cacheabile e diagnostica admin sono costruiti, non ancora attivi.

### Valutazione 24/7

Visione **9,1** · ampiezza **9,2** · UX **8,4** · architettura **7,8** · codice
**7,6** · test **8,4** · sicurezza **5,8** · scalabilità **5,8** · prontezza
commerciale **6,4** · mobile/PWA **8,2**. **Totale: 7,7/10.**

Il voto cresce per Mobile Recovery, PWA reale, refactoring e ampiezza; non sale
artificialmente oltre perché Auth.js, R2, telemetria, DB di staging/coverage e
moduli giganti sono debiti misurati.

### Coda autonoma aggiornata

1. Patch Auth.js + regressione login/sessione + audit + smoke live.
2. Dopo la credenziale R2 di Marco: round-trip, miniatura reale, rimozione JSON
   dalle liste Dashboard e migrazione progressiva di media/JSON pesanti.
3. Telemetria S5.0 privacy-first (impression, posizione/versione ranking,
   funnel, D1/D7/D30, errori e prestazioni), poi MUSA misurabile.
4. Collegare alla CI tutti gli smoke recenti; DB di staging, coverage, budget e
   smoke produzione non mutanti.
5. Modularizzare editor/social/admin/proprietà e ridurre `any`/`@ts-ignore`;
   audit accessibilità tastiera/screen reader.
6. QA mobile emulata più profonda; preparare Capacitor, deep-link, icone/splash
   e checklist store. Hardware reale e account store richiedono Marco.
7. Root autenticata→Dashboard; routing/home editoriali per lingua, fallback
   inglese, `hreflang`; arabo/RTL, cinese, giapponese e coreano.
8. Kanban/Trello professionale; sottotitoli Video; collaborazione realtime C4.
9. MUSA/Quest, portfolio/critica/opportunità, strumenti Adobe, diagrammi,
   Magic Edit/Expand, Real-ESRGAN, assistente canvas-aware.
10. Fabbrica n8n, SEO/release monitoring e roadmap pubblica con voto/moderazione.

### Confine umano aggiornato

Servono Marco solo per: scelta/validazione legale della licenza pubblica,
completamento o rotazione della chiave R2, OAuth/SMTP/provider esterni/Search
Console, dispositivi e account App Store/Play Store, eventuale Stripe. Tutto il
codice preparatorio, i test, la documentazione, il deploy e la verifica live
restano autonomi.

### Roadmap e gate finale del blocco

- `ROADMAP.md` portata a **v6**; `docs/STATO.html`, gli archivi
  `docs/progressi.html`/`docs/immaginia-roadmap.html`, questa memoria e la route
  pubblica sono allineati alla versione **2026.07.24-1**.
- Gate finale: typecheck 0, ESLint 0, build Next 15.5.21 verde; roadmap E2E
  **8/8**, Mobile Recovery **100/100**, storage verde e rotazione verde.
- Dopo il push bisogna attendere la GitHub Action, poi controllare dal live:
  versione `2026.07.24-1`, revisione distribuita, health/DB e contenuto corretto.

## ✅ Diagnostica storage R2 + rotellina sotto (23/7, -15)
Due lavori, tutto verificato (tsc 0, build EXIT 0, test:storage + test:rotation + test-roadmap verdi).

**1. Diagnostica storage R2** — il bucket restava `--` (0 oggetti) dopo il deploy
e `offloadThumbnail` ingoia gli errori in silenzio (fallback a base64): eravamo
ciechi. Ora abbiamo occhi:
- **`GET /api/storage-status`** (rotta dedicata, pubblica, SENZA segreti): ritorna
  SOLO booleani "questa env è impostata?" per ogni `STORAGE_*`. Nessuna chiave,
  nessun endpoint, nessuna chiamata a R2 (non abusabile). Serve a confermare via
  WebFetch/browser se le env sono DAVVERO attive nella funzione deployata (causa
  #1 del bucket vuoto: env aggiunte su Vercel non si applicano finché non riparte
  un deploy, o sono sull'ambiente sbagliato).
- **`GET /api/admin/storage-health`** (in `admin.ts`, protetta da `allow()`):
  round-trip VERO su R2 — `put`→`get`→`delete` di un oggetto di test — e riporta
  ogni passo + l'errore preciso. Espone solo host endpoint (già pubblico) e nome
  bucket, mai le chiavi. È qui che l'errore R2 diventa finalmente visibile.
- **Pannello admin**: sezione "Diagnostica storage R2" con pulsante e risultato a
  testo grande (verde=ok / rosso=errore, chip per ogni env, passi put/get/delete).
- **`offloadThumbnail`**: il `catch` silenzioso ora fa anche `console.error`
  (i log funzione Vercel catturano i fallimenti R2). Mantiene il fallback.
- **Perché è importante**: il formato miniatura è `data:image/jpeg;base64,…`
  (verificato: `getThumbnail`→`renderPageToPng` con `format:"jpeg"`), la regex di
  `offloadThumbnail` lo cattura, il client invia `thumbnailUrl` a OGNI autosave
  (debounce 500ms in editor.tsx). Codice corretto: il problema è operativo
  (env/deploy/salvataggio in prod), e ora è diagnosticabile in un clic.

**2. Rotellina di rotazione SOTTO l'elemento** (richiesta Marco + screenshot): il
controllo `mtr` di Fabric stava sopra (default `y:-0.5`, `offsetY:-40`) e si
accavallava con la barra d'azione fluttuante. In `editor-object-helpers.ts`
(`setupRotationControl`): `mtr.y = 0.5` (bordo inferiore) e `mtr.offsetY = 32`
(32px sotto), come Canva. Test `e2e/test-rotation-control.mjs` (jsdom, testa il
modulo vero): 6/6.

**PRODUZIONE CONFERMATA LIVE a -15** (commit `46b3666`, verificato via WebFetch su
`/roadmap?nocache=…` — la versione secca era solo cache al bordo). Quindi il codice
storage È in produzione: il bucket vuoto NON è un deploy fermo. Restano 3 sospetti,
tutti risolti da UN clic sul pulsante "Diagnostica storage R2" in `/admin`:
  (a) env `STORAGE_*` non applicate/typo (improbabile: 4 deploy DOPO che Marco le
      ha messe) → i chip env lo dicono;
  (b) `put` R2 fallisce (permessi token / nome bucket / endpoint) → l'errore
      preciso appare nel round-trip;
  (c) nessun salvataggio in prod dopo il setup → se tutto è verde, basta aprire un
      progetto, muovere qualcosa, attendere ~2s, poi ricontrollare il bucket.
**Correzione 24/7:** `/api/storage-status` è stato letto dal live e conferma
`configured:false` per `STORAGE_SECRET_KEY` mancante. Il firewall R2 impedisce
ancora il round-trip diretto dal sandbox; il pulsante admin resta la prova
autenticata del bucket dopo il completamento della credenziale.

**PROSSIMO PASSO invariato (step 2)**: alleggerire `GET /projects` (la lista
dashboard legge ancora `json` da Neon) → usare la miniatura R2. Da fare SOLO dopo
aver confermato in prod che la pipeline miniature→R2 funziona (con la diagnostica).

## ✅ STORAGE R2 COLLEGATO — miniature fuori da Postgres (23/7)
Commit `6cc04ba`. Marco ha creato il bucket R2 **immaginia** (Cloudflare) e messo
le env `STORAGE_*` su Vercel (io ho creato il bucket via MCP; le chiavi le ha
generate lui). Collegato lo storage al salvataggio:
- **PATCH /projects/:id**: se lo storage è configurato e arriva una miniatura
  base64, `offloadThumbnail` la carica su R2 (`thumbs/<id>.<ext>`) e nel DB
  salva un URL breve alla route cacheabile. **Fallback totale**: qualsiasi
  errore R2 → resta il base64, il salvataggio non fallisce mai.
- **Route `/api/img/thumb/[file]`**: legge da R2 e serve con cache lunga (fuori
  dalla catch-all → edge-cacheabile; R2→Vercel senza egress, Neon non toccato).
- **s3-provider**: `requestChecksumCalculation`/`responseChecksumValidation` =
  "WHEN_REQUIRED" (R2 non gestisce i checksum CRC32 di default dell'SDK → "XML
  parse error"). `@aws-sdk/client-s3` è ora dipendenza vera, import dinamico.
- ⚠️ **Non testabile dal sandbox**: il firewall egress blocca
  `*.r2.cloudflarestorage.com` (403 "Host not in allowlist"). Su Vercel non c'è
  il limite. tsc 0, build EXIT 0, test:storage verde. **Verifica in prod**: dopo
  il deploy, salvare un progetto → nel bucket R2 compare `thumbs/…`.
- **PROSSIMO PASSO (step 2)**: alleggerire `GET /projects` (la lista dashboard
  legge ancora `json` da Neon) → far leggere alla dashboard la miniatura R2
  invece del json. È il taglio egress più grosso; da fare con cura + verifica.
- 🔒 Sicurezza: le chiavi R2 sono comparse in chat; consigliato a Marco di
  rigenerare il token quando tutto gira.

## ✅ Colori del progetto + nuove voci roadmap (Adobe tools, DB) (23/7)
- **Colori del progetto** (`08090ef`, Marco): `getProjectColors()` scansiona la
  tela (sfondo + fill/stroke + stop gradienti) e li propone in cima al
  `ColorPicker` (sezione "Colori del progetto"), riusabili con un clic. Passato
  da fill/stroke color sidebar. `color.projectColors` in 32 lingue. Verificato.
- **Nuove voci registrate in roadmap** (domande Marco 23/7):
  - **Co-editing in tempo reale** (presenza + cursori, tipo Google Docs): è già
    in roadmap come **C4** (collaborazione: C1-C3 async fatti, C4 real-time da
    fare). NON ancora costruito.
  - **Timbro clone** (tipo Adobe): ⬜ da fare, aggiunto.
  - **Bacchetta magica di selezione** (tipo Adobe): ⬜ da fare, aggiunto.
  - **Strumento cornice/frame** (tipo Adobe, contenitore-maschera): parziale —
    esistono le cornici porta-foto + `setImageFrame` (mascheratura #61) + crop;
    manca lo strumento "disegna un frame vuoto e trascinaci la foto". Aggiunto.
- **Domanda DB (serverplan/MySQL, server proprio):** serverplan supporta Postgres
  e MySQL (hosting + VPS). MySQL = migrazione (siamo Drizzle+Postgres, jsonb ecc.).
  Meglio **Postgres su VPS** (serverplan o server di Marco) → stesso codice, no
  limite egress, ma self-managed (backup/aggiornamenti/uptime). Dettaglio nella
  risposta a Marco. La cura egress resta lo **storage oggetti** già pronto.

## ✅ Elementi Button + tag/menu simili-segnala (23/7)
- **Bottoni** (`9fc8bde`, Marco "mi servono i button"): nuova categoria negli
  Elementi con **16 button ORIGINALI** (pill solidi, gradiente, outline, con
  freccia/cerchio, arrotondati). `utils/buttons.ts` (catalogo condiviso preview
  SVG + fabric), `addButtonElement` in use-editor, `shapes.cat.buttons`/
  `buttons.desc` in 32 lingue. Ci si scrive il testo sopra. Verificato + screenshot.
- **Tag + menu elementi** (`864f14a`, Marco "tags + menu simili/segnala"):
  componente `element-action-menu.tsx` — "..." all'hover con i TAG come chip,
  "Trova contenuti simili" (ricerca per tag) e "Segnala" (crea ticket via POST
  /api/tickets, categoria segnalazione). Cablato su button/decor/sticker (stesso
  componente per gli altri tipi). 7 stringhe (5 visibili in 32 lingue). Verificato.

### ⚠️ NEON EGRESS di nuovo al 100% (email 23/7) — la cura è lo storage oggetti
Il progetto ha di nuovo saturato i **5 GB/mese di egress** di Neon (email "il tuo
computer rischia di essere sospeso"). L'egress è guidato dai BLOB pesanti letti
dal DB (miniature base64, JSON progetti). Le correzioni sulle query (fatte) lo
riducono ma non lo azzerano. **La cura vera è l'astrazione storage** (`src/lib/
storage`, già costruita): spostare i BLOB su R2/S3 → **serve un bucket (chiave
Marco)** per accenderla. Alternative discusse: Postgres self-hostato sul server
di Marco (no egress), piano Neon a pagamento, D1. Prossimo passo appena c'è il
bucket: cablare thumbnail/autosave sullo storage dietro `getStorage().isConfigured()`.

## ✅ Export estratti + font #F5 + CSP/hardening + E2E flaky + astrazione storage (23/7)
Quattro lavori (2 editor&perf, 2 sicurezza&robustezza), tutti online e verificati.
- **Funzioni export estratte** (`f078347`): `use-editor.ts` **3757 → 3623 righe**.
  savePng/saveSvg/savePngTransparent/saveJpg/savePdf/savePptx + helper
  (generateSaveOptions, withExportObjectsHidden) → `utils/editor-exporters.ts`,
  factory `createExporters(ctx)` con deps esplicite (canvas, getWorkspace,
  autoZoom, pagesRef, activePageIdRef). Verificato: tutti gli export scaricano.
- **Font ondata #F5** (`27b9648`): **156 famiglie** totali (+16 OFL lazy). Jost,
  Sen, Epilogue, Mukta, Besley, Literata, Petrona, Paytone One, Sigmar One,
  Monoton, Shrikhand, Allura, Parisienne, Damion, DM Mono, Red Hat Mono.
- **CSP + hardening** (`c44155e`): aggiunta la **Content-Security-Policy** in
  `next.config.mjs` (mancava; era la voce più bassa dell'audit, 5,8/10). Baseline
  solido (default-src 'self', object-src none, base-uri/form-action/frame-ancestors
  'self', connect/img/font/worker vincolati), permissiva sugli inline (Next).
  `'wasm-unsafe-eval'` per la ML (verificato: onnxruntime/transformers NON usano
  eval → rimuovi-sfondo ok). DEV: 'unsafe-eval' per HMR, niente
  upgrade-insecure-requests. Verificato in prod: 0 violazioni reali. Gli altri
  header (HSTS, nosniff, X-Frame-Options, Referrer/Permissions-Policy) c'erano già.
- **E2E flaky + astrazione storage** (`50be5c5`): `e2e/run.mjs` ora distingue i
  **flaky** (falliti poi verdi al retry) dai rossi veri, retry configurabili
  (`E2E_RETRIES`), riepilogo finale (verdi/flaky/rossi + più lenti).
  **`src/lib/storage`**: interfaccia `StorageProvider` + `getStorage()`; provider
  "null" (default → resta il blob inline nel DB) e S3/R2 (SDK dinamico opzionale,
  compila senza). 🔑 Per attivarlo servono env `STORAGE_*` + `npm i
  @aws-sdk/client-s3`. Test `npm run test:storage`.

## ✅ Sfondo nei Livelli + split use-editor 2ª tornata + +16 font (23/7)
- **Sfondo come livello** (`eb72ce3`, Marco: "manca lo sfondo nei livelli, come
  Canva"): `layers-sidebar.tsx` escludeva il workspace (`name === "clip"`). Ora
  una riga "Sfondo" speciale, sempre in fondo (dietro a tutto): swatch che
  riflette colore/gradiente reale (scacchiera se trasparente) + icona
  tratteggiata come Canva. Non trascinabile né eliminabile; click → impostazioni
  sfondo. `layers.background`/`layers.backgroundHint` in 32 lingue. Verificato in
  browser (screenshot): swatch navy rgb(10,42,82), click apre le impostazioni.
- **Split use-editor 2ª tornata** (`2a7a99b`): `use-editor.ts` **3838 → 3757
  righe**. `addChart` async con import dinamico di `charts.ts` (~270 righe fuori
  dal bundle iniziale). `alignObjects`/`distributeObjects` estratti in
  `utils/align-distribute.ts` (deps esplicite canvas/getWorkspace/save). Nota:
  jsPDF, pptxgenjs e ag-psd erano già dinamici. Verificato con Playwright.
- **+16 font ondata #F4** (`2a7a99b`): **140 famiglie totali**, sempre in
  `fonts-design.css` (lazy). Overpass, Public Sans, Albert Sans, Be Vietnam Pro,
  Schibsted Grotesk, Instrument Sans, Frank Ruhl Libre, Gelasio, Piazzolla,
  Chewy, Luckiest Guy, Concert One, Rowdies, Marck Script, Gochi Hand, Fira Code.

## ✅ Editor più leggero, +16 font/lazy, pulsante admin roadmap, voce profilo (23/7)
Quattro lavori "editor & performance" chiesti da Marco, tutti online.
- **Editor più leggero all'avvio** (`8fe308f`): `savePdf` ora async con import
  dinamico di **jsPDF** (~350KB fuori dal bundle iniziale, stesso pattern di
  `savePptx`); estratti in `utils/editor-object-helpers.ts` gli helper puri
  (`setupRotationControl`, `isStyledLine`, `recolorStyledLine`,
  `getStyledLineColor`, `rebuildImageFilters`). **First Load JS route editor:
  597 → 469 kB (−128 kB, ~21%)**; `use-editor.ts` 3969 → 3838 righe. Verificato
  con smoke Playwright (shape+fill, testo+font, savePdf, 0 errori).
- **Pulsante admin promuovi ticket→roadmap** (`6e33395`): in `admin/tickets`
  blocco "Roadmap pubblica" — un click imposta `roadmapPublic` e lo stato
  mostrato (proposto/in-arrivo/fatto); badge "in roadmap" nella coda. Chiude il
  prototipo lato UI (il backend PATCH c'era già). Verificato con Playwright
  intercettando le API (nessun DB reale): PATCH corretti, toggle, cambio stato.
- **+16 font OFL + caricamento pigro** (`a53daa4`): **124 famiglie totali**. I
  ~100 font "di design" escono dal `fonts.css` globale → `fonts-design.css`,
  importato SOLO da editor (`/editor`,`/demo`) e layout dashboard (le anteprime
  pagina usano StaticCanvas). I brand (Inter/Space Grotesk/Fraunces) restano
  globali. **Verificato in prod: la landing non carica più i 2 chunk dei font di
  design (~149 KB di CSS render-blocking in meno)**; i nuovi font si applicano e
  `document.fonts` li trova. Nuove famiglie: Kaushan Script, Yellowtail, Cookie,
  Patrick Hand, Bangers, Lilita One, Titan One, Bungee, Alegreya, Vollkorn,
  Domine, Heebo, Assistant, Saira, IBM Plex Mono, Inconsolata.
- **Voce "Vai al mio profilo"** (`b621f31`): in cima al menu utente, apre
  `/u/<handle>` (o `/account` se l'handle non è impostato). Stringa
  `dash.myProfile` in tutte le 32 lingue. Dietro login → validazione visiva.

## ✅ 9 bug editor/mobile segnalati da Marco — tutti risolti (23/7)
Commit `fb854bd`. Marco ha fatto un giro nell'app e ha trovato 9 problemi
concreti; corretti in un'unica passata (tsc 0, build verde). #1, #2, #8
verificati in browser; #3-7, #9 sono mobile-only → implementati e da validare
su dispositivo fisico ("poi verifichiamo").
1. **Tabella non scrivibile** → `use-canvas-events.ts`: doppio click sul gruppo
   "table" lo esplode (`toActiveSelection`), trova la cella sotto il puntatore e
   `enterEditing()`. Verificato: 1 gruppo → 8 celle scrivibili.
2. **Mobile: tornare alla home dopo aver scelto una scritta** →
   `text-sidebar.tsx`, helper `afterAdd()` chiude il pannello solo <1024px
   (desktop resta aperto per aggiungerne altre). 5 handler aggiornati.
3. **Mobile: zoom a due dita** → `editor.tsx`, gestori touch sul container,
   pinch → `canvas.zoomToPoint` clamp 0.2–5, selezione off durante il gesto.
4. **Mobile: pannelli elementi solo su richiesta** → montava già il solo
   pannello attivo; altezza abbassata a `min(50dvh,460px)`.
5. **Box elemento non bianco pieno** → `editor-tool-panels.tsx`,
   `bg-white/90 + backdrop-blur-xl` su mobile, mezza pagina.
6. **Mobile: nascondere/mostrare le anteprime pagina** → `page-strip.tsx`,
   stato `collapsed` persistito + barra "Mostra pagine" con freccia.
7. **Mobile: guide d'ancoraggio che si riaccendono** → `use-editor.ts`,
   `setSmartGuides` persiste `imm-smart-guides` e lo rilegge all'avvio →
   restano spente.
8. **Tooltip illeggibili (anche desktop)** → `ui/tooltip.tsx`,
   `TooltipPrimitive.Portal` + `z-[100]`: senza Portal venivano clippati dagli
   `overflow-hidden` del Mobile Recovery. Verificato in browser.
9. **Mobile: dimensione testo tra le prime posizioni** → `toolbar.tsx`,
   `max-lg:order-first` sul campo font-size.
Aggiornate anche le stringhe `pages.show`/`pages.hide` in tutte le 32 lingue.

## ✅ +16 font, code-split pannelli, prototipo roadmap-da-ticket (23/7)
Commit `0bc84ed`. Tutti verificati in browser.
- **+16 Google Font + preferiti/recenti**: aggiunte 16 famiglie Fontsource
  (Nunito Sans, Mulish, Karla, Libre Franklin, Cabin, Titillium Web, Exo 2,
  Archivo, Red Hat Display, Chivo, Comfortaa, Baloo 2, Cinzel, Marcellus,
  Fjalla One, Zilla Slab) → **108 scelte**. `font-sidebar.tsx`: sezioni
  **Preferiti** (stellina) e **Recenti** (all'uso), localStorage; 5 stringhe ×
  32 lingue. Nota: `marcellus` e `fjalla-one` sono solo-400 (peso singolo).
- **Code-split pannelli** (`editor-tool-panels.tsx`): i 22 pannelli da import
  statici a `next/dynamic` (ssr:false + skeleton). Route editor First Load JS
  **813 → 596 kB** (−217 kB, ~27%). Il "solo pannello attivo" era già fatto
  (DOM 326 nodi, non più ~2.554).
- **Prototipo roadmap-da-ticket**: colonne `roadmapPublic`/`roadmapStatus` su
  `ticket` (schema + `ensureSupportTables` con `ADD COLUMN IF NOT EXISTS`,
  additivo/sicuro sul DB live); PATCH admin `/tickets/:id` esteso per promuovere;
  sezione "Richiesto dai nostri utenti" nella `/roadmap` pubblica (query
  cache-ata 60s, resiliente → empty-state se DB muto/colonne assenti, mostra
  SOLO il subject approvato, mai l'utente). ⬜ Da decidere con Marco: **voto** e
  **moderazione**; manca il pulsante di promozione nel pannello admin UI.
- Rinominata la voce pubblica "PWA e hardening" → **"App negli store"** (la PWA/
  offline è fatta ed è in "Disponibile adesso"; restava solo il pezzo store).

## ✅ Editor: ricerca font + PWA offline + copia/incolla cross-project (23/7)
Tre richieste di Marco, tutte verificate in browser (dev, `/demo`). Commit `920275f`.
- **Ricerca font** (`font-sidebar.tsx`): campo filtro live accent-insensitive in
  cima al pannello (90+ famiglie) + stato "nessun risultato". Stringhe
  `font.search`/`font.noResults` in tutte le 32 lingue (via `i18n-add.mjs`).
  Verificato: 90 font → "garam" 3 → "zzzznope" 0.
- **PWA service worker + offline minimo** (#49): `public/sw.js` conservativo —
  cache-first SOLO per asset immutabili (`/_next/static/`, `/ort/`, icone),
  navigazioni network-first con fallback `public/offline.html` (on-brand,
  auto-retry sull'evento `online`), tutto il resto rete pura → **mai dati utente
  stale**. Registrazione `service-worker-register.tsx` SOLO in produzione (in dev
  romperebbe l'hot-reload). Manifest+icone erano già presenti. Verificato: sw.js
  valido (`node --check`) e servito 200, offline.html 200.
- **Copia/incolla cross-project** (`use-clipboard.ts`): oltre al ref in memoria
  (percorso veloce in-progetto), la copia serializza in `localStorage` versionato
  (`__immaginia_clipboard_v1`) con `JSON_KEYS` (immagini/gruppi/gradienti/fx/
  metadati); al paste, se il ref è vuoto (altro progetto/scheda) si reidrata con
  `enlivenObjects`. Verificato cross-tab: copia in una scheda → in un'ALTRA
  scheda l'incolla reidrata il testo "Ciao" (1→2 oggetti). localStorage è
  condiviso tra schede della stessa origine.
- ⬜ Registrata richiesta FUTURA: **roadmap pubblica alimentata dai ticket
  utenti** (in ROADMAP.md + voce nella `/roadmap` pubblica).

## ✅ P0 Egress #3: route immagini cacheabili fuori dalla catch-all (23/7)
Chiusa la "force-dynamic trap": la catch-all `/api/[[...route]]` ha
`dynamic="force-dynamic"` (serve dati freschi a /explore/feed) che ostacola la
cache edge, quindi le immagini servite da lì venivano rilette da Neon a ogni
richiesta.
- **Nuova route dedicata `/api/img/template/[id]`** FUORI dalla catch-all e
  SENZA force-dynamic: `s-maxage=2592000` + `CDN-Cache-Control`. Aggiornati i 3
  riferimenti (landing `page.tsx`, mapping `/templates`, `catalog.ts` /modelli).
  La vecchia `/api/projects/template-previews/:id` resta per backward-compat.
- **og-image** (`/d/[id]` e `/u/[handle]`): aggiunti `s-maxage` +
  `CDN-Cache-Control` (prima solo `max-age` = cache browser, non edge). Ora
  miniature design e avatar sono cachati da Vercel.
- **`lightThumbs` esteso**: nelle liste social anche gli AVATAR base64 diventano
  URL a `/u/<handle>/og-image` (`authorHandle` sempre selezionato accanto a
  `authorImage`, 7/7). Niente più megabyte di base64 avatar ripetuti in ogni
  feed/gallery/classifica. Vale per i 6 endpoint che già usano `lightThumbs`.
Verificato: tsc 0, build EXIT 0, route dedicata registrata (Dynamic, non
force-dynamic) con **precedenza** sulla catch-all. Header cache su 200 non
verificabili in sandbox (Neon giù → 503) ma corretti nel codice; valgono su Vercel.
Commit `3f04d3f`. ⬜ Resta: dashboard slideshow (serve migrazione/decisione) e
il singolo profilo (riga ~539, avatar una volta sola, basso impatto).

## ✅ P0 Sicurezza: Next 15.5.21 + sharp 0.35.3 → 0 vuln runtime (23/7)
`npm audit --omit=dev` era a **3 high**. Ora **0**.
- `next` + `eslint-config-next` **15.5.20 → 15.5.21**: chiusi gli **8 advisory
  Next.js** (DoS Server Actions, SSRF rewrites/custom-server, cache confusion,
  disclosure endpoint server functions, DoS image-optim SVG…).
- **override `sharp` → 0.35.3**: chiusi i 3 high libvips
  (CVE-2026-33327/33328/35590/35591). L'unico fix proposto da npm era declassare
  Next a 14.2.35 (breaking): rifiutato, override mirato invece.
Verificato: tsc 0, build EXIT 0, 4 pagine chiave rendono in browser. Nota:
`images.unoptimized=true` → sharp non serve immagini a runtime (override a rischio
minimo); il motore ML è pinnato solo-WASM (webgpu mappato su wasm nel webpack
config) → se BiRefNet fp16 non gira, il fallback è **fp32**, non webgpu. Commit `ad7573d`.

## ✅ Remove background: BiRefNet 512 browser-ready verificato (23/7)
Marco: «il remove background era buono, ora è un disastro». Doppia causa
diagnosticata nel codice: (1) **MODNet è un modello di matting per RITRATTI** —
ottimo sulle persone, pessimo su prodotti/oggetti/loghi/scene; (2) il 21/7 ero
passato a **`q8`** (8 bit) che sgranava i bordi. Sostituito con **BiRefNet Lite**
(Dichotomous Image Segmentation, **licenza MIT**, general-purpose: scontorna
qualsiasi soggetto) a precisione **fp16**.
- La prima variante upstream a **1024 px** è stata respinta dalla regressione
  reale: il runtime WASM terminava con `OrtRun(): std::bad_alloc`. Non è stato
  nascosto modificando il test.
- `src/lib/remove-bg.ts` usa ora `studioludens/birefnet-lite-512`, la conversione
  browser-ready a **512×512**: input `input_image`, output `logits` + sigmoide,
  con fallback sui nomi tensore. I tensori intermedi sono circa 4× più piccoli.
- **Self-host locale-prima:** config committati in
  `public/models/studioludens/birefnet-lite-512/`; il peso fp16 da
  **98.484.532 byte** viene scaricato atomicamente al build da
  `scripts/fetch-remove-bg-model.mjs`, resta escluso da Git e usa l'hub HF solo
  come fallback.
- **Prova browser reale verde 12/12:** runtime WASM servito localmente, errore
  trasparente se il modello manca, regressione SVG già decodificato e inferenza
  completa fino al PNG RGBA. Il campione sintetico ha prodotto un cutout valido
  con copertura alpha 22,1%, senza esaurimento memoria.
- Resta un controllo qualitativo P1 su un corpus reale e vario
  (persone/prodotti/oggetti/capelli), distinto dalla compatibilità tecnica ora
  dimostrata. Base originale `e912000`; correzione browser nel rilascio Mobile P0.

## Mobile Recovery P0 completata (23/7)

Il programma P0 registrato qui sotto è stato implementato senza cancellare
funzioni. La shell Dashboard ha ora header compatto, navigazione mobile
persistente in basso con safe-area, hero ridotto, preset scorrevoli e griglie
responsive. L'Editor usa una shell a due righe su telefono e compatta in
landscape, rail touch in basso, canvas confinato, ruler disattivabili, pannello
strumento come bottom sheet, proprietà come drawer mobile, toolbar/dock/strip
pagine contenuti nella viewport e ritorno esplicito alla Dashboard.

Gallery, Video, Profilo, dettaglio Design, Revisione, Auth, Account, Supporto,
Collaborazione e Messaggi sono stati ripresi nello stesso blocco. Messaggi ha
ora un vero flusso mobile lista → conversazione → indietro; Video non allarga
più il documento e conserva timeline e azioni anche su touch. I controlli
fondamentali sono stati portati verso target da 44 px e gli scroller orizzontali
rimasti sono interni e intenzionali.

L'Editor monta soltanto il pannello dello strumento attivo: oltre al beneficio
mobile, questo chiude il primo intervento architetturale sul DOM e sostituisce
il precedente mount simultaneo dei pannelli. Il pulsante scorciatoie è stato
riposizionato fuori dalla rail; il dizionario italiano ora normalizza anche le
righe CRLF, quindi `qualità` e `perché` non vengono più falsamente segnalate.
Studio Video espone un marker di idratazione per rendere affidabile il caricamento
file nei test; il test PSD misura correttamente le richieste nate dall'import,
senza confonderle con Vercel Analytics della pagina.

**Gate mobile permanente:** `e2e/test-mobile-recovery.mjs`, collegato a
`npm run test:e2e:mobile` e al gate Social, controlla 11 superfici a
320, 360, 390, 430, 667×375 landscape e 768 px tablet. Verifica overflow globale,
navigazione primaria, Dashboard, Editor, pannelli, inserimento elemento,
proprietà, export PNG, ritorno alla Dashboard e drill-down Messaggi. Esito locale:
**100/100**. Screenshot finali di Dashboard ed Editor sono stati anche ispezionati
visivamente.

**Regressione finale locale:** `npm run check` verde (typecheck, ESLint, guardie
sicurezza/contratti, MCP e build di produzione da 46 route); suite Editor
completa **344 controlli verdi**; suite Social/operativa pulita al primo
tentativo **202 controlli verdi**, inclusi i 100 mobile. Restano soltanto il
warning build già noto di `transformers.web.js` su `import.meta` e i debiti
esplicitamente registrati nella roadmap, non errori del rilascio.
L'output di produzione avviato con `next start` ha inoltre superato lo smoke
`/roadmap` **8/8** alla versione `2026.07.23-5`; le route `/dev/*` restano
intenzionalmente 404 nella build pubblica e il gate mobile usa i dati finti
soltanto in sviluppo/CI autorizzata.

**Confine dichiarato:** il P0 software/browser è completato. Pinch, tastiera
virtuale e matrice su hardware iOS/Android reale diventano un hardening P1; anche
service worker/offline e Capacitor restano P1 PWA/app. Non vengono dichiarati
fatti prima di prove specifiche.

Roadmap riallineate alla versione `2026.07.23-5`: `ROADMAP.md`, pagina pubblica
`/roadmap`, `docs/STATO.html`, questo `CONTINUA.md`; le vecchie viste HTML
restano archiviate e puntano alla fonte corrente, senza perdere la storia.

## Mobile Recovery P0 registrata (23/7)

Marco ha inviato due nuove prove mobile: l'Editor su telefono è tagliato
orizzontalmente e presenta sovrapposizioni fra canvas, ruler, dock
Note/Cronologia e strip pagine; la Dashboard entra nella viewport ma il grande
hero occupa quasi tutta la prima schermata, disperde i preset e non sostituisce
la navigazione desktop nascosta con un percorso mobile completo.

La vecchia voce “overflow Gallery/Video a 390 px” era quindi corretta ma
insufficiente. La roadmap ora contiene un programma **P0 Mobile Recovery
trasversale** per Dashboard, Editor, Gallery/Social, Video, Messaggi,
Collaborazione/Revisione, Account e pagine pubbliche.

Ordine registrato: matrice 320/360/375/390/412/430 px + landscape/tablet →
shell e navigazione comuni → Dashboard compatta → Editor adattivo senza perdita
di funzioni → touch/tastiera/safe-area → altre aree → gate Playwright e controllo
visivo. Criteri di uscita: zero overflow del documento, target 44×44, nessuna
azione primaria tagliata/coperta e flusso mobile completo
accesso→creazione→modifica→salvataggio→export/pubblicazione→Dashboard.

Aggiornata allora la roadmap pubblica alla versione `2026.07.23-3`, con Mobile
Recovery visibile fra le priorità attive. Questa sezione conserva la fotografia
precedente; l'esito effettivo è registrato nel blocco superiore.

## Roadmap pubblica + localizzazione mondiale + nuovi requisiti (23/7)

**Pagina pubblica costruita:** nuova route `/roadmap`, inclusa in sitemap.
Mostra versione roadmap `2026.07.23-2`, data di aggiornamento, revisione Vercel
reale (`VERCEL_GIT_COMMIT_SHA`) e link a `/api/health`, così Marco può distinguere
la copia locale dalla versione realmente distribuita. Il contenuto pubblico
espone direzione e stato prodotto, non advisory, endpoint admin o dettagli
tecnici sfruttabili. Smoke E2E dedicato `e2e/test-roadmap.mjs` (200, versione,
revision, mobile 390 px, nuovi requisiti, sitemap) aggiunto anche al gate CI.

**Confronto Canva effettuato con browser pubblico reale:** `/it_it/`, `/pt_pt/`
e `/ru_ru/` hanno `lang`, title, description e copy propri. Non sono soltanto
traduzioni: il 23/7 la pagina italiana presentava anche una campagna estiva,
modelli e QR, mentre portoghese e russa ordinavano l'offerta intorno ad AI,
presentazioni, Brand Kit e video. Da autenticato Canva porta invece la radice
alla dashboard. Decisione registrata: Immaginia userà homepage **editorialmente
diverse per locale**, con componenti condivisi ma composizione/contenuto
indipendenti.

**Stato reale della localizzazione Immaginia:** l'app possiede 32 dizionari
europei e rileva la lingua nel browser lato client con fallback inglese. Non
possiede ancora route locali indicizzabili, redirect server-side, `hreflang`,
metadata per lingua o home localizzate: `_landing.html` è italiana e
`<html lang>` è fisso su inglese. L'utente autenticato su `/` vede ancora la
landing con CTA Dashboard, non viene reindirizzato automaticamente.

Nuovo percorso registrato:

1. root autenticata → `/dashboard`; root guest → locale scelto;
2. scelta: preferenza account/cookie → `Accept-Language` → inglese;
3. route locali (`/it_it/`, `/pt_pt/` ecc.), scelta manuale persistente e
   prevenzione loop;
4. registro di sezioni/varianti per-market, non un unico HTML tradotto;
5. metadata, canonical, `hreflang`, sitemap e OpenGraph per locale;
6. traduzione finale di homepage e tutte le pagine pubbliche;
7. test redirect/fallback/contenuti distinti/SEO/RTL.

**Lingue richieste:** Arabo, cinese, giapponese e coreano **non erano state
aggiunte**. Registrati `ar` (con `dir=rtl`), cinese semplificato e tradizionale,
`ja`, `ko`, font appropriati e QA su line-break/segmentazione. Restano in backlog
anche le altre lingue già elencate.

**Font:** inventario corretto = **92 scelte totali nell'editor**, 73 famiglie
self-hosted tramite Fontsource. Registrata espansione continua dei Google Fonts
gratuiti/OFL, ma tramite ondate curate, ricerca/preferiti/recenti e caricamento
lazy: caricare centinaia di famiglie tutte insieme peggiorerebbe il prodotto.
Le nuove lingue richiederanno anche famiglie Arabic/CJK.

**Pipeline Trello:** sì, era già nella ROADMAP (Area Business/Team), ma è ancora
⬜ da costruire: Bozza → Lavorazione → Revisione → Controllo testi → Approvato.

**Copia/incolla fra progetti — stato storico corretto il 24/7:** al momento di
questa fotografia non era completo; il commit successivo `920275f` lo ha
chiuso con clipboard Immaginia versionata in `localStorage`, `JSON_KEYS` e
reidratazione Fabric tra istanze dell’editor. La regressione automatica
`test-clipboard-cross-project.mjs` verifica ora il caso con due editor: **6/6**.

**Stato richieste creative:**

- ✅ Cross Cut, Linocut, Outliner, Liquid e Shifter sono già completi: algoritmi
  originali in `fx-core.ts`, filtri Fabric, UI, persistenza, 32 traduzioni e
  test E2E `test-fx`.
- ⬜ Sottotitoli video automatici non sono completi. Esiste il testo/titolo
  singolo per clip con posizione e baking nell'export; il prossimo giro Video
  è ora esplicitamente: traccia a segmenti temporizzati → editor e burn-in →
  import/export sottotitoli → trascrizione automatica Whisper.

**Verifica locale:** typecheck verde, ESLint verde, build Next verde con nuova
route `/roadmap` (45 pagine), smoke roadmap **8/8** e ispezione visiva desktop.
La pagina distingue correttamente “Anteprima locale” da “Versione pubblicata”:
su Vercel la seconda compare soltanto quando è presente la revisione Git.

## Audit integrale 23/7 — nuova fotografia e ordine di lavoro

Marco ha chiesto di rileggere tutto dopo gli ultimi lavori, senza perdere idee.
Riletti repository, cronologia, schema, API, test, configurazione, documenti e
prodotto live. Il branch locale è stato riallineato a `origin/main`; il commit
live verificato è `4f631f9`, uguale al remoto. L'ultima GitHub Action completa
(check + E2E) è verde e `/api/health` risponde con database `ok`.

**Inventario reale:** oltre 900 file tracciati, circa 112 mila righe applicative,
più di 10 mila righe E2E, 32 dizionari completi e oltre 1.200 chiavi i18n. La
copertura funzionale è eccezionale per una beta, ma alcuni moduli sono molto
grandi (`use-editor` ~4k righe; social API e pannelli proprietà ~1,5k+) e il
debito di tipo resta visibile (281 `as any`, 45 `@ts-ignore`, 48 eccezioni
lint). La CI è ampia, ma una parte importante dei test usa API simulate:
manca ancora una vera suite d'integrazione contro DB di staging e non esiste una
baseline di coverage.

**Audit live desktop/mobile:** landing e `/modelli` sono coerenti e curate;
Gallery, Video, pagine legali e API pubbliche rispondono. A 390 px `/gallery`
ha però 606 px di larghezza contenuto e `/video` 418 px: overflow orizzontale
reale da correggere prima di chiamare il prodotto “app-ready”. L'editor vuoto
monta circa 2.554 nodi DOM, 574 bottoni e 195 immagini benché soltanto una
piccola parte sia visibile: i 22 pannelli vanno montati su richiesta.

**Sicurezza — correzione importante alla memoria storica:** il 23/7
`npm audit --omit=dev` riporta **3 high** nel grafo runtime. Per Next 15.5.20
esiste la patch 15.5.21; gli altri percorsi riguardano Sharp/libvips transitivo
e vanno valutati perché il grafo attuale non propone una correzione. Restano
positivi header, auth, bcrypt/JWT, rate limit account, proxy immagini firmato e
CI; mancano però CSP, rate limit distribuito per serverless, 2FA e applicazione
forte dell'età minima. Le precedenti righe “0 vulnerabilità” descrivono audit
storici, non lo stato attuale.

**Scalabilità:** i due fix egress sottostanti sono corretti. Il rubinetto più
grande rimasto è la dashboard, che legge ancora il JSON di tutti i progetti per
slideshow e numero pagine. Inoltre Explore/classifica social ripetono avatar
base64: con soli cinque risultati Explore supera già ~50 KB e la classifica
~77 KB. Media, avatar e anteprime devono diventare URL cacheabili su storage
oggetti; la route immagini va separata dalla catch-all `force-dynamic`.

**Crescita/social:** S1-S4 sono vere e live, ma l'algoritmo attuale ordina ancora
principalmente per like grezzi. Non esiste telemetria di impression/posizione/
versione ranking né un funnel affidabile di attivazione e retention. Prima di
MUSA e Quest costruire S5.0: impression, aperture, creazioni, pubblicazioni,
remix, errori/tempi e coorti D1/D7/D30. Senza questo strato un algoritmo “più
forte di TikTok” sarebbe una dichiarazione non verificabile.

**Licenza pubblica:** il prodotto offre “Usa come modello”, ma i Termini live
oggi autorizzano gli altri soltanto a vedere i contenuti pubblici. Questo
contraddice la decisione di Marco “pubblico = copiabile”. Serve decisione finale
CC BY 4.0 oppure CC0 (MIT è pensata per il software), licenza salvata sullo
snapshot, lineage e regole per asset terzi; poi aggiornamento legale.

**Valutazione nuova:** visione 9,0 · ampiezza 9,0 · UX 7,4 · architettura 7,0 ·
codice 7,2 · test 7,8 · sicurezza 5,8 · scalabilità 5,5 · commerciale 6,2 ·
mobile/PWA 4,8. Totale sintetico **7,0/10**. Non è una bocciatura: il potenziale
è alto, ma il 10/10 richiede prove di affidabilità e crescita, non altre etichette.

**Ordine operativo aggiornato (idee preservate, nessuna cancellata):**

1. P0 patch sicurezza e nuovo audit.
2. P0 dashboard/Neon + avatar/media/storage.
3. P0 overflow mobile Gallery/Video + smoke 390 px.
4. P0 telemetria prodotto S5.0.
5. P0 decisione licenza/remix e allineamento Termini.
6. P1 staging DB, coverage e flaky visibility.
7. P1 lazy-mount pannelli e divisione dei moduli giganti.
8. P1 PWA completa/touch; poi Capacitor e store.
9. P1 MUSA V0 + Quest, quindi challenge, portfolio/critica, gig e opportunità.

**Autonomia:** l'agente può implementare, testare e pubblicare tutti i punti
tecnici sopra. Marco serve solo per scelta licenza/validazione legale, account e
chiavi esterne (OAuth, SMTP, stock, Search Console; Stripe più avanti, se e
quando la beta smetterà di essere gratuita). In questo blocco è stata aggiornata
soltanto la documentazione/roadmap: nessun codice prodotto è stato modificato.

**Documenti riallineati:** `ROADMAP.md` v3, `docs/STATO.html` e il vecchio
`docs/immaginia-roadmap.html` (ora archivio che reindirizza allo stato corrente).
Vista STATO verificata con browser headless a 390 px: 10 aree, 8 passi, nessun
overflow. Gate locali dopo `npm ci`: typecheck verde, ESLint verde e build Next
verde (resta il warning già noto di `transformers.web.js` su `import.meta`).
`npm audit --omit=dev` conferma 3 high/0 critical: il comando termina 1 proprio
perché gli advisory sono aperti, ed è registrato come debito P0.

## 🔻 Egress Neon #2: `.returning()` non ritira più il disegno (22/7)
Rubinetto grosso e SICURO (nessun cambio di feature): l'autosave dell'editor è
debounced ma frequente, e la PATCH faceva `.returning()` PIENO → rileggeva da
Neon l'intero `json` (anche MB) a OGNI salvataggio, un dato appena scritto e già
sul client. Nessun consumer legge la riga di ritorno (gli hook invalidano e
basta). Stretti tutti i `.returning()` del file progetti:
- PATCH `/:id` (autosave) → `{ id }` — il colpo più frequente.
- POST `/` (create) → `{ id }` (il client naviga solo a /editor/:id).
- POST `/:id/duplicate` → `{ id }`; la SELECT sorgente ora prende solo
  name/json/width/height (niente thumbnail base64).
- trash/restore → `{ id }`; DELETE → `{ id, name }` (name serve al log).
Verificato: tsc 0, build EXIT 0, server riparte pulito (landing 200, endpoint
template 200). Nessun `.data.json` letto da alcuna mutation (grep) → zero
rotture. Questo NON tocca la dashboard/slideshow (prossimo task).

## 🔻 Egress Neon #1: lista template non legge più `json`/base64 (22/7)
Neon free = 5 GB/mese di "public network transfer"; Marco all'86% (4,3 GB) con
~9 giorni al rinnovo. Causa tracciata nel codice: **l'egress dipende da quali
COLONNE la query SELECT legge dal DB**, non da cosa l'API restituisce. Due liste
facevano `SELECT *` tirando fuori il campo `json` (disegno Fabric, spesso MB con
immagini base64) + thumbnail base64 a ogni caricamento.
Fatto in questo giro (percorso TEMPLATE, sicuro e type-verificato):
- `GET /api/projects/templates`: ora seleziona solo metadati leggeri (id, name,
  width, height, isPro, updatedAt); niente `json`, niente base64. La miniatura
  esce come URL a `/template-previews/:id`. (Stesso pattern già usato — bene —
  da `catalog.ts` per /modelli.)
- Nuovo `GET /api/projects/templates/:id` → `{data:{json}}`: il disegno si legge
  UNA volta, al clic sul template (built-in in locale, remoto dal DB con
  try/catch → 503 pulito se Neon è giù).
- Client migrati: `template-sidebar.tsx` (editor) e `templates-section.tsx`
  (dashboard) caricano il json su clic con stato di attesa.
- `template-previews`: Cache-Control portato a 7g edge + SWR, aggiunto
  `CDN-Cache-Control`.
Verificato: tsc 0, build EXIT 0, `GET /templates/builtin-mega-sale` → 200 json,
id inesistente → 503. ⚠️ **Manca ancora la metà grossa**: la DASHBOARD (`GET /`)
legge `json` di TUTTI i progetti per lo slideshow-anteprima (feature di Marco,
~1,2s) e per il conteggio pagine → è probabilmente il consumatore maggiore.
Prossimo task dedicato: precalcolare le anteprime-pagina (immagini) così la lista
non tira più i disegni, + valutare storage oggetti (R2, egress zero) per i byte.
Nota `force-dynamic`: la catch-all `/api/[[...route]]` forza no-store, quindi la
cache edge delle immagini va resa con una route dedicata FUORI dalla catch-all
(prossimo task) perché il solo header non basta ("Vercel edge cache trap").

## ✅ Hero: split testo/editor corretto a 37% / 63% (22/7)
Marco: «La divisione testo "Crea grafiche" e box immaginia mi sembra 40% 60%. TU
me l'hai data a 50% e 50%». Aveva ragione: usavo `1.02fr 1fr` (~50/50). Ho preso
le misure esatte dal suo `preview.html` di riferimento e allineato:
- `immaginia-landing.css`: `--container: 1568px; --gutter: 40px;` (era
  1180/28); `.hero-grid { grid-template-columns: 37fr 63fr; gap: 36px;
  min-height: 660px; }`; `.hero h1 { font-size: clamp(38px,4.4vw,62px);
  line-height: 1.075; letter-spacing: -.045em; }`; `.hero .lead {
  font-size: clamp(17px,1.35vw,19.5px); line-height: 1.7; max-width: 32ch; }`.
- `_landing.html`: `<br>` dopo «Crea grafiche» per il ritmo del titolo.
Verificato sul BUILD di produzione (Playwright, 1440px): colonne
`489.875px 834.125px` = **37/63 esatto**, gap 36px, h1 62px, `has-campaign`
attivo (foto nel canvas), **overflowX 0** su desktop E mobile (390px). Build
`npm run build` EXIT 0. Screenshot desktop+mobile: look premium, testo grande e
leggibile, mockup editor pieno a destra.

## ✅ Hero: FOTO reale ONLINE (22/7)
Marco ha caricato `public/hero-campaign.png` su GitHub (commit edff363) → il
gancio `has-campaign` l'ha accesa da sola: la modella (occhiali viola, blazer
lilla) ora appare nel canvas del mockup editor e nelle miniature Prima/Dopo del
pannello «Rimuovi sfondo». Ho **ottimizzato** l'immagine: da 1448×1086 / 1,76 MB
a 840×630 / 611 KB (PIL, nessuna perdita visibile alla dimensione mostrata).
Composizione attuale: pannello promo SALDI a sinistra + foto a destra
(`background-position: 62% center`). ⬜ Possibile rifinitura: passare alla
composizione full-bleed del suo `index.html` (testo SALDI sopra il plum della
foto) se la preferisce — richiede canvas ~4:3. Verificato: foto servita 200,
`has-campaign` attivo, look premium (screenshot).

## 🖼️ Hero: predisposta la FOTO reale della campagna (22/7)
Marco ha mandato la foto della modella (occhiali viola, blazer lilla, fondale
plum) + un `index.html` di riferimento. Purtroppo il FILE della foto non è
arrivato (solo l'html) e in questo ambiente non posso generarla (l'invoke degli
Space HF è disabilitato e l'uscita verso huggingface.co è bloccata 403). Quindi
ho PREDISPOSTO il canvas per riceverla, con fallback pulito:
- `_landing.html`: nuovo layer `.ec-photo` nel soggetto del canvas editor.
- `immaginia-landing.css`: `.has-campaign .ec-photo` (e i thumb Prima/Dopo del
  pannello «Rimuovi sfondo») usano `url('/hero-campaign.png')` — SOLO se la
  classe `has-campaign` è presente.
- `page.tsx`: `fs.existsSync(public/hero-campaign.png)` → mette `has-campaign`
  sul wrapper. Se il file manca: NESSUNA richiesta 404 (verificato nel browser)
  e resta il segnaposto a gradiente (look identico a prima). Se c'è: la foto
  copre il soggetto (verificato con un'immagine di prova: il layer funziona).
- **AZIONE MARCO**: caricare la foto come FILE (drag come allegato) → la metto
  in `public/hero-campaign.png` e appare da sola; poi affino il ritaglio
  (`background-position`) sulla foto vera. Prompt di generazione salvato: era
  nel messaggio (donna a destra, negativo plum a sinistra, 4:3).

## 🔤 Font: +12 nuove famiglie + fix rendering su tela (22/7)
Marco: «aggiungi un po' di font, mi serve anche Cormorant Garamond».
- **Cormorant Garamond c'era GIÀ** (lista `fonts` in types.ts + import in
  fonts.css dal batch #F1): il problema vero era il RENDERING sulla tela.
- **Fix**: `changeFontFamily` ora chiama `document.fonts.load()` (400+700) e
  ri-renderizza appena il font è pronto. Prima i webfont (fontsource) si
  scaricavano solo "alla vista" e la tela mostrava un ripiego finché non
  arrivavano. Ora ogni famiglia appare subito corretta (verificato:
  document.fonts.check=true + screenshot con 4 font distinti sul canvas).
- **+12 famiglie nuove** (OFL, self-hostate via @fontsource, npm install +
  import 400/700 in fonts.css + voci in `fonts`): serif eleganti **Cormorant,
  Spectral, Source Serif 4, Newsreader, Bitter**; sans versatili **Sora,
  Figtree, Urbanist, Hanken Grotesk, Onest**; display/mano **Syne, Kalam**.
- Verifica: tsc + lint puliti, build produzione OK, i 4 font di prova
  (Cormorant Garamond/Cormorant/Spectral/Syne) resi distinti sulla tela.

## 🏠 Homepage: Hero rifatta su specifica di Marco (22/7)
Marco ha consegnato mockup + specifica dettagliata (header, hero content,
editor showcase, striscia vantaggi). Rifatta la Hero della landing
(`src/app/(marketing)/_landing.html` + `immaginia-landing.css`):
- **Header**: nav «Cosa puoi fare · Template · Prezzi · Risorse ▾».
- **Badge**: «EDITOR GRAFICO ITALIANO • AI INCLUSA» (uppercase, viola su lilla).
- **Titolo**: «Crea grafiche professionali. **Senza pagare** le funzioni
  essenziali.» — navy #10183F, «Senza pagare» a gradiente viola→magenta.
- **Lead** nuovo + CTA «Crea gratis il tuo primo progetto» (gradiente) +
  «Guarda la demo» (pallino play) + rassicurazione «Nessuna carta richiesta ·
  Parti subito».
- **Editor showcase** (nuovo, tutto CSS/HTML, classi `.ed*`): barra superiore
  (dots, wordmark, File, Ridimensiona, undo/redo/save, Progetti, Condividi,
  Scarica), sidebar con 8 voci ETICHETTATE (Modelli/Elementi/Testo/Foto/
  Sfondo[attiva]/Cerca/AI Tools/Altro), canvas promo «SALDI FINO AL -40% ·
  ACQUISTA ORA» col soggetto su scacchiera (scontorno), pannello «Rimuovi
  sfondo» (Prima/Dopo/Applica) flottante, toast «Sfondo rimosso», barra
  «Ridimensiona» con 5 formati. (Soggetto = placeholder a gradiente: non
  avevo la foto reale; struttura e stile fedeli alla specifica.)
- **Striscia vantaggi** (sostituisce la vecchia riga «trust»): Gratis davvero ·
  Funziona nel browser · Privacy prima di tutto · Creato in Italia (icona +
  titolo + testo, divisori verticali).
- **Responsive**: fix del "grid blowout" (min-width:0 sul wrap) così su mobile
  l'editor non sfora; pannello e barra ridimensiona diventano statici sotto
  l'editor, toast centrato; niente scroll orizzontale (verificato 1440 e 390).
- `page.tsx`: aggiornata la sostituzione CTA per utenti loggati al nuovo testo.
- Verifica: build produzione OK, screenshot desktop+mobile fedeli al target,
  resto della pagina intatto (3 funzioni, «la magia», template, prezzi, footer).

## 🌍 [A-grande/#314] i18n: colmare il divario inglese — 1ª ondata (22/7)
Le chiavi i18n sono cresciute da 756 a **1228**: le ~324 aggiunte più di
recente restavano in INGLESE in tutte le 30 lingue non-en/it. Prima ondata:
**ES, FR, DE, PT, NL ritradotte per intero** (rispettivamente 194/225/216/194/
223 chiavi). Metodo: un sub-agente "localizzatore professionista" per lingua
(legge la chiave con en+it come riferimento di tono, preserva
brand/formati/endonimi e i placeholder `{n}`/`{query}`), poi:
- validazione automatica (`/tmp/validate-trans.mjs`): copertura totale, zero
  vuoti, zero placeholder rotti;
- revisione a campione a mano (io leggo queste 5 lingue): typografia corretta
  (spazi fini FR, punteggiatura invertita ES, "du" informale DE), naturale;
- merge con sovrascrittura in-place (`/tmp/merge-trans.mjs`), tsc pulito
  (il tipo `Record<TranslationKey>` garantisce che nessuna chiave sia persa).
Residui "== inglese" per queste lingue = termini identici legittimi (QR, PDF,
PowerPoint, Magic Switch, English/Italiano, prestiti DE Text/Format/Sticker).
✅✅ **COMPLETATO (22/7) — TUTTE le 32 lingue**. Tre ondate:
- 1ª: es fr de pt nl (verificate a mano)
- 2ª: pl ru uk ro el cs sv (spot-check RO/cirillico/greco)
- 3ª/A: da no fi hu bg sk hr sl ca
- 3ª/B: et lv lt eu mt ga is be sq
Media chiavi non-tradotte crollata da 324 a **24** per lingua; i residui (7-61)
sono identità legittime (marchi/formati/endonimi/prestiti). Metodo per ogni
lingua: sub-agente "localizzatore professionista" (en+it come riferimento,
preserva brand/formati/placeholder) → validazione automatica (copertura +
placeholder + zero vuoti) → merge in-place → tsc pulito (Record<TranslationKey>
garantisce tutte le 1228 chiavi) → build ok.
ONESTÀ: le lingue a bassa risorsa (basco, maltese, irlandese, islandese,
baltiche, bielorusso, albanese) sono tradotte dall'AI senza revisione
madrelingua — comunque nettamente meglio della UI mezza-inglese di prima.
Strumenti riutilizzabili (per chiavi future): /tmp/extract-untranslated.mjs,
validate-trans.mjs, merge-trans.mjs.

## ✉️ [A14] Verifica email attivata (22/7)
`emailVerified` esisteva nello schema ma non era mai usato: ora c'è il flusso
completo di conferma (stesso stile del recupero password).
- **`src/lib/verify-token.ts`** (nuovo): token firmati HMAC (email + scadenza
  48h) con AUTH_SECRET, prefisso "verify" (un token di reset NON vale come
  verifica). Nessuna tabella extra.
- **`src/lib/send-email.ts`**: `sendVerifyEmail(to, link)` (template dedicato;
  SMTP di casa prima, Resend di riserva — come il reset).
- **Rotte** (`users.ts`): `POST /api/users/send-verification` (loggato,
  rate-limit 4/15min; se già verificata → reason "already-verified"; se SMTP
  assente → sent:false reason "not-configured") + `POST /api/users/verify-email`
  (PUBBLICA, il token basta; imposta `emailVerified=now` solo se ancora null →
  idempotente). `GET /me` ora include `emailVerified`.
- **UI**: pagina `/verify-email?token=` (`verify-email-card.tsx`) che conferma
  da sola al caricamento e mostra esito (funziona loggati o meno); prompt nel
  pannello Account (`email-verify-prompt.tsx`): badge "verificata" oppure
  avviso ambra + pulsante "Invia link di verifica". i18n ×32 (13 chiavi
  `auth.verify.*` + `account.email.*`).
- **Test**: `e2e/test-verify-token.ts` **7/7** (round-trip, scadenza,
  manomissione, reset≠verify) in `npm run check`; `e2e/test-verify-email.mjs`
  **8/8** (pagina ok/errore/senza-token + prompt account verificata/non).
  Endpoint reali provati: send-verification senza auth→401, verify-email
  token fasullo→400.
- 🔑 **Azione Marco**: configurare SMTP su Vercel (SMTP_HOST/PORT/USER/PASS +
  EMAIL_FROM) perché l'email parta davvero; il codice è già pronto.

## 🧩 [A13] Import SVG: hardening immagini esterne + fix persistenza (22/7)
Rinforzato l'import SVG come livelli. Scoperto e RISOLTO anche un bug latente:
il parser SVG di fabric 5.3 creava gli oggetti immagine ma con l'elemento VUOTO
→ `src` vuoto nel JSON → **l'immagine spariva al ricaricamento** (provato
leggendo `canvas.toJSON`). Ora:
- **`src/features/editor/utils/svg-inline.ts`** (nuovo, client): `inlineSvgImages`
  trova gli `<image>` con URL http(s) e li PRE-INCORPORA in base64
  (fetch→FileReader dataURL, timeout 8s, limite 12MB, solo content-type
  immagine). Ritorna l'SVG modificato + conteggi + gli href finali in ordine.
- **`importSvgAsLayers`** (use-editor.ts): dopo `loadSVGFromString`, RI-IDRATA
  ogni immagine con `o.setSrc(hrefFinale)` (geometria SVG conservata) e ATTENDE
  tutti i load PRIMA di `save()` → l'immagine ha sempre elemento e `src`, quindi
  sopravvive al salvataggio. Ritorna `{ imported, inlined, failed }`.
- **Avviso**: se qualche immagine esterna non si scarica (CORS/rete),
  `navbar.tsx` mostra `toast.warning` con quante non incorporate (chiave i18n
  `navbar.openSvg.extWarn` ×32). Le embedded/inlined non tainano mai la tela.
- **Test** `e2e/test-svg-import.mjs` **10/10**: href SVG2 + xlink SVG1.1 +
  **persistenza nel JSON** (il bug storico) + esterna CORS-ok (→ data URL nel
  salvato, niente URL esterno) + esterna ko (contata come fallita).

## 🌅 [A8] Sorgenti immagini: Pexels + Pixabay in /api/images (22/7)
Il pannello Immagini e il pannello Sfondi ora attingono a TRE banche foto
gratuite invece di una: Unsplash + **Pexels** + **Pixabay**, mescolate.
- **Attivazione automatica**: ogni sorgente si accende da sola quando la sua
  chiave è presente su Vercel — `PEXELS_API_KEY`, `PIXABAY_API_KEY`. Senza
  chiavi il comportamento è IDENTICO a prima (Unsplash se configurato, altrimenti
  galleria di riserva picsum). Nessuna regressione a chiavi assenti.
- **`src/features/images/providers.ts`** (nuovo): fetch Pexels (curated/search) e
  Pixabay (editors_choice/search), normalizzati nella STESSA forma StockImage di
  Unsplash (id con prefisso sorgente, attribuzione autore+pagina). `interleave`
  round-robin per mescolare le sorgenti. Timeout 6s, mai un throw (→ []).
- **Rotta** `src/app/api/[[...route]]/images.ts`: `/` (tendenza) e `/search`
  aggregano Unsplash + extra in parallelo; forma di risposta UNIFICATA
  `{ data, total, nextPage }` per un solo tipo lato client (`use-get-images.ts`
  semplificato: la pagina successiva la decide il server).
- **PROXY foto firmato** `GET /api/images/proxy?u=&s=` (nuovo): serve la foto di
  CDN come SAME-ORIGIN con CORS aperto → le foto Pexels/Pixabay finiscono sul
  canvas senza "sporcare" la tela (export PNG sempre possibile). Sicurezza:
  firma HMAC con AUTH_SECRET (solo URL generati da noi passano) + whitelist host
  (pexels/pixabay/unsplash/picsum) + solo content-type `image/*` + segue i
  redirect ma ri-valida l'host finale + tetto 20MB. Niente sessione di proposito
  (fabric carica in anonimo). Le miniature restano dirette (via next/image;
  aggiunti gli host a `next.config.mjs`).
- **Test** `e2e/test-images-providers.ts` **24/24**: interleave, firma HMAC
  (accetta/rifiuta/manomissione), `proxied()`, whitelist, normalizzazione
  Pexels/Pixabay + controlli di sicurezza del proxy DAL VIVO (firma errata→403,
  host fuori lista→403 anche con firma valida). Il "200 immagine" del percorso
  felice è saltato in sandbox (uscita verso CDN esterne filtrata) ma funziona in
  produzione. Aggiunto a `npm run check` e `test:images-providers`.
- 🔑 **Azione Marco**: creare le 2 chiavi gratuite (pexels.com/api,
  pixabay.com/api/docs) e metterle su Vercel per accendere le sorgenti.

## 🖼️ [A5] Pannello SFONDI dedicato nell'editor (22/7)
Nuova voce «Sfondi» nella barra laterale (icona Wallpaper, tra Immagini e
Testo) → pannello stile Canva per dare alla PAGINA un colore, un gradiente o
una FOTO come sfondo, con un clic. Due schede + striscia «Recenti» condivisa.
- **Scheda Colori**: 30 tinte unite (neutri + vivi + pastelli), 9 preset
  gradiente, «Colore personalizzato» col ColorPicker + pipetta (riuso).
- **Scheda Foto**: ricerca + foto «In tendenza» da `/api/images` (Unsplash,
  attribuzione + track come nel pannello Immagini). Il clic mette la foto a
  TUTTA PAGINA, subito sopra il workspace (dietro a tutto).
- **Recenti**: ultimi 10 sfondi usati (colore/gradiente/foto) in localStorage
  (`immaginia.bg.recents`), ri-applicabili con un clic.
- **Motore** (`use-editor.ts`): `changeBackground(color)` (già c'era, tinta),
  nuovo `setBackgroundGradient(colors, angle)` (gradiente sul workspace, stessa
  matematica di `applyGradientFill`), nuovo `setBackgroundImage(url)` (foto a
  tutta pagina; marca `isPageBackground` così UNA nuova foto SOSTITUISCE la
  precedente — una sola per pagina). `isPageBackground` aggiunto a `JSON_KEYS`
  → sopravvive al salvataggio.
- **Registrazione**: plugin `background` nel manifesto (`panel: true`, rail
  configurabile, `defaultVisible: true`, testId `sidebar-background`) + montato
  in `editor-tool-panels.tsx`. La barra e le preferenze si auto-derivano dal
  manifesto (nessun'altra modifica). Contract test aggiornato: 23 plugin, 22
  pannelli, 13 voci rail (12 configurabili) → 10/10.
- **i18n**: 13 chiavi `rail.background` + `bg.*` ×32 (en+it, fallback en).
- **Test** `e2e/test-background.mjs` **11/11** (apertura dalla barra, tinta,
  recenti, gradiente, foto tendenza, foto→sfondo dietro a tutto, sostituzione,
  persistenza flag). Script `npm run test:e2e:background`, in suite editor-color.

## 🔎 [A6] "Crea qualsiasi design" — ricerca formati in dashboard (22/7)
La barra di ricerca dell'hero dashboard ora, oltre a filtrare i progetti,
suggerisce i FORMATI di creazione: cercando "biglietto da visita", "CV",
"YouTube", "menu", "invito"… compaiono fino a 8 formati pronti (nome + misura)
da creare con un clic (progetto già nominato come il formato).
- `src/features/projects/formats.ts`: catalogo di 20 formati (chiave i18n +
  w/h + parole chiave extra accent-insensitive) + `searchFormats(q, t)`.
- `src/app/(dashboard)/hero.tsx`: pannello risultati sotto la ricerca (solo
  se ci sono match; a query vuota restano le 6 scorciatoie). 21 chiavi i18n
  `format.*` + `dash.formats.title` ×32 (en+it, fallback en per le altre).
- Test `e2e/test-format-search.mjs` **8/8** (su /dev/dashboard-preview).
  Script `npm run test:e2e:format-search`.

## 🚀 LEVA 1 — SEO dei template (22/7, il motore di crescita)
Prima leva di monetizzazione/crescita del PIANO-OPERATIVO: pagine indicizzabili
per portare traffico organico gratis (come Canva). **Assorbe e chiude [A7]**.
- ✅ **Catalogo** `src/features/templates/catalog.ts` (server, unstable_cache/ISR):
  unisce built-in (10) + DB (`isTemplate` && `deletedAt` null), 4 categorie
  dedotte dal formato (post-instagram / storie-e-reel / poster-e-volantini /
  presentazioni-e-banner), slug accent-safe, thumb (built-in `/templates/*.png`,
  dinamici via `/api/projects/template-previews/:id`). Resiliente a Neon down.
- ✅ **Pagine** in `src/app/(marketing)/modelli/`: `page.tsx` indice (categorie +
  ricerca client), `[slug]/page.tsx` categoria, `[slug]/[template]/page.tsx`
  landing per singolo modello (H1 keyword, anteprima reale, CTA «Modifica
  gratis», facts, «perché Immaginia», correlati, FAQ). Telaio `_chrome.tsx`
  (header/footer/JsonLd), `_search.tsx` (ricerca), `modelli.css`. Italiano
  statico + ISR (revalidate 300).
- ✅ **SEO tecnico**: `app/sitemap.ts` (statiche + categorie + template, ISR 1h)
  e `app/robots.ts` nativi Next; JSON-LD CollectionPage/CreativeWork/FAQPage/
  BreadcrumbList. metadata + canonical + OG per pagina.
- ✅ **Apri-da-template**: `POST /api/projects/from-template` (verifyAuth) crea
  un progetto dal json del template (built-in o DB) senza portarlo sul client;
  pulsante client `open-template-button.tsx` (loggato→editor, ospite→sign-up).
- ✅ Link interno dalla landing: «Vedi tutti i modelli» → /modelli.
- Test `e2e/test-modelli.mjs` **20/20** (indice/categoria/template + ricerca +
  CTA + sitemap + robots + JSON-LD). Script `npm run test:e2e:modelli`.
- ⬜ Prossimo (scala): categorie tematiche (menu, CV, biglietti da visita…) via
  tag oltre al formato; generazione programmatica di più landing keyword;
  invio sitemap a Google Search Console (azione di Marco).

## 🧹 Bonifica + lista segnalazioni (22/7 notte, autonoma)
- ✅ **[A10] Angoli arrotondati estesi a polilinee e path retti** — il
  vecchio limite «altre forme (path liberi): non supportato» in
  `setShapeRound` ora copre anche `polyline` e i `path` fatti di SOLI
  segmenti retti (M/L/H/V/Z — forme SVG importate): nuovo helper
  `straightPathPoints` in round-corners.ts, riuso di `roundedPolygonPath`.
  Le curve libere (matita) restano correttamente escluse: lo slider non
  compare nemmeno. Test `e2e/test-round-path.mjs` 6/6 + regressione
  test-shapes 5/5. In suite editor-color.
- ✅ **[A11] Endpoint fabbrica template** — nuovo file
  `src/app/api/[[...route]]/templates.ts` montato su `/api/templates`:
  `POST /api/templates/ingest` per n8n. Auth: `X-Admin-Key`=ADMIN_SETUP_KEY
  oppure sessione superuser (identità catturata a body intatto, bug-class
  safe). Body: name/width/height/json (+ thumbnailUrl data:image|https,
  isPro, ownerEmail, upsertByName per idempotenza retry). Owner di default:
  il superuser. Validazioni dure pre-DB (json parsabile, thumbnail solo
  immagine). Test `e2e/test-ingest.mjs` 6/6 (percorsi auth+validazione; il
  tratto DB usa lo stesso pattern drizzle di social.ts use/:id già in prod
  — il driver neon-http non si collega a un postgres locale in sandbox).
  Per accendere la fabbrica: ADMIN_SETUP_KEY su Vercel + workflow n8n che fa
  POST con header X-Admin-Key.
- ✅ **Bonifica bug-class «getAuthUser dopo zValidator(json)»** su TUTTO il
  backend: admin.ts era l'unico file minato (fixato); folders.ts falso
  allarme (verifyAuth sempre primo), social.ts pattern sicuro ovunque
  (optionalUserId solo nelle GET). Nessun'altra mina.
- ✅ **[A4] /admin feedback «letti»** — colonna `readAt` (lazy ensure +
  /migrate v16), rotta `POST /api/admin/feedback/:id/read?on=1|0` (senza
  body JSON, immune per costruzione al bug-class), GET /feedback con readAt.
  UI: badge «N da leggere» nel titolo, card non lette evidenziate (bordo
  primary + chip Nuovo), lette attenuate, bottone Segna come letto/Da
  leggere (ottimistico con ripristino). Test admin-manage **22/22**.
  Il «grafico azioni per giorno» chiesto in ROADMAP c'era GIÀ (card Azioni).

## ✨ Richieste Marco 22/7 sera — fatte e live (commit 3e6b60d)
- ✅ **Tour di benvenuto: spunta «Non mostrare più questo tour all'avvio»**
  (attiva di default) in editor-onboarding.tsx; senza spunta il tour
  ricompare al riavvio. Test onboarding esteso 17/17. (Ricompariva perché la
  pulizia dati del browser aveva cancellato la memoria del tour.)
- ✅ **Anteprima social col marchio VERO** — WhatsApp mostrava i
  parallelogrammi blu del template di partenza perché mancava og:image e i
  client ripiegavano su icon-192/512 (vecchio logo). Creati `public/og.png`
  1200×630 (spark + wordmark Fraunces, i viola, tagline), icone PWA rifatte
  (spark bianco su gradiente brand), `logo.svg` → spark viola (usato dai
  modali abbonamento), `openGraph.images`+`twitter.images` in layout.tsx.
  Generatore riutilizzabile: `scripts/gen-brand-assets.mjs`.
  NOTA: WhatsApp tiene in cache le anteprime già generate per URL — le chat
  vecchie mostrano ancora la vecchia; per vederla subito condividere
  l'URL con una variante (es. ?v=2).

## 🐛 BUG CRITICO RISOLTO 22/7 notte — «Serve il ruolo superuser» col ruolo GIUSTO
Dopo il claim (DB: role=superuser CONFERMATO da {"ok":true}), le mutation
admin rispondevano ancora 401. CAUSA (provata con repro minima):
`getAuthUser` di @hono/auth-js RICOSTRUISCE la Request (`new Request(url,
req)`); su una POST il cui body è già stato consumato da `zValidator("json")`
il runtime lancia «body disturbed or locked» → roleOf catch → null → 401.
Le GET (whoami/claim, senza body) funzionavano: per questo "GET ti vede,
POST no". Colpiva TUTTE le mutation admin con body JSON: crea utente,
set-role, PATCH manage-templates, risposte ticket.
✅ FIX: middleware `.use("*")` in testa ad admin.ts che cattura l'identità
A BODY INTATTO in `c.set("authUser")` + helper `authOf(c)` usato da roleOf e
da tutte le rotte (mai più getAuthUser diretto dopo i validatori). 401 di
/users ora distingue reason no-session|not-superuser (UI mostra il motivo).
VERIFICA e2e con cookie di sessione FIRMATO in locale: GET whoami estrae
l'id; POST /users con body → reason "not-superuser" (= sessione VISTA dopo
il fix); senza cookie → "no-session". Regressione admin-manage 17/17.
REGOLA per il futuro: nelle rotte Hono, MAI chiamare getAuthUser dopo un
zValidator("json") — usare la cache authUser del middleware.

## 🚨 INCIDENTE PRODUZIONE 22/7 sera — CAUSA RADICE TROVATA
**Il 494 era l'AVATAR**: il profilo salva l'avatar come data-URL base64 in
`user.image` (users.ts PATCH /me); il callback jwt lo infilava nel token →
cookie di sessione da decine di KB → ogni richiesta sfonda il limite header
di Vercel → 494 su tutto il sito per quell'utente, A OGNI LOGIN (pulire i
cookie non bastava). ✅ FIX (commit 5485759): (1) jwt callback strippa
qualsiasi picture data-URL/>600ch dal token; (2) redirect callback normalizza
il post-login su www (AUTH_URL su Vercel punta all'apex); (3) user-button
carica l'avatar da GET /api/users/me (data.image) con fallback. Diagnosi
completa qui sotto (canonico www ecc.):

## 🚨 INCIDENTE PRODUZIONE 22/7 sera — diagnosi e fix
Tre problemi visti da Marco in produzione, causa comune trovata:
1. **494 REQUEST_HEADER_TOO_LARGE su /dashboard** — il sito rispondeva sia su
   `immaginia.com` sia su `www.immaginia.com` SENZA redirect: cookie di
   sessione duplicati sui due host fino a sfondare il limite header di Vercel.
   ✅ FIX: redirect permanente apex→www in `next.config.mjs` (has:host,
   verificato con curl: apex=308 → www, www=200, localhost intatto).
   Azione utente una tantum: pulire i cookie del sito (il 494 scatta PRIMA
   dell'app, nessun codice può intercettarlo).
2. **Login che "non segue" / superuser bloccato** — stessa causa: login su un
   host, /admin sull'altro → sessione invisibile. Risolto dal canonico www.
3. **Google Safe Browsing "Sito pericoloso" su /api/auth/signin** — probabile
   falso positivo (dominio giovane + form di login). ✅ Mitigazioni codice:
   link Privacy/Termini anche nella sign-IN card (prima solo sign-up),
   `public/.well-known/security.txt`. ⚠️ La RIMOZIONE dell'avviso richiede la
   richiesta di revisione in Google Search Console = AZIONE DI MARCO
   (proprietà del dominio); istruzioni e testo pronti consegnati in chat.

## ✅ Segnalazioni risolte in autonomia (notte 22→23/7)
Marco: «se segnali qualcosa, te lo segni e lo risolvi da solo, non chiedermi».
Ricognizione di TUTTE le segnalazioni aperte nei doc/codice → risolte una a una
(ognuna con tsc + build + Playwright + commit + push):
- ✅ **Superuser sbloccato** — `GET /api/admin/whoami` (diagnosi trasparente:
  email, ruolo reale nel DB, chiave valida) + `GET /api/admin/claim-superuser`
  (auto-promozione SICURA: solo l'email in `SUPERUSER_EMAIL`, oppure bootstrap
  finché nessun superuser esiste; NESSUNA email hardcoded) + banner nel pannello
  con diagnosi e bottone «Attiva superuser». Risolve «Serve il ruolo superuser».
- ✅ **Alt text + Link su elemento** (ROADMAP: «c'è linkData nel formato, manca
  la UI») — nuova sezione «Link e accessibilità» nel pannello proprietà: campo
  Link (URL) + Testo alternativo, salvati su `linkData`/`altText`; aggiunto
  `altText` a `JSON_KEYS` così sopravvive al salvataggio. i18n ×32. Test
  `e2e/test-link-alt.mjs` 6/6.

## Cos'è
**Immaginia** (immaginia.vercel.app → futuro immaginia.com): editor grafico web
gratuito. Canva per facilità + strumenti Photoshop/GIMP + AI integrata.
Proprietario: Marco (marco.delia@gmail.com, login anche marco.roma@gmail.com).

## 🎬 Notte 21/7 → lavoro autonomo (A-G, ordine A→B→E→C→D→F, etica in standby)
Marco è andato a dormire chiedendo di portare avanti da solo. Cronologia dei task
chiusi stanotte (ognuno: tsc + build + Playwright + commit + push):
- ✅ **A1 · FILTRI VIDEO per-clip (stile CapCut)** — `src/app/video/page.tsx`. Ogni
  clip (video o immagine) ha un filtro colore: Originale, B/N, Seppia, Vintage,
  Vivido, Caldo, Freddo, Sfocato. Anteprima in tempo reale (canvas `ctx.filter` +
  CSS sulla miniatura), baking in export via ffmpeg `-vf` con **fallback automatico**
  (se il filtro non è supportato dal core, ri-encoda senza). 9 chiavi i18n su tutti
  i 32 dizionari via nuovo script `scripts/i18n-add.mjs` (riutilizzabile). Test
  `e2e/test-video-fx.mjs` 9/9, aggiunto alla suite editor-color.
- ✅ **A2 · SPLIT al playhead (stile CapCut)** — pulsante forbici nei controlli:
  divide la clip corrente in due al cursore (immagini: imgDur; video: start/end),
  guardia di 0.2s dai bordi, disattivo se non divisibile. Test esteso a 13/13.
- ✅ **A3 · MUSICA DI SOTTOFONDO** — pannello Musica: carica un audio, cursore
  volume, rimozione. Anteprima con `<audio>` sincronizzato a play/stop/seek; in
  export mix con l'audio del montaggio via ffmpeg `amix` (fallback: senza musica
  se il mix fallisce). Test esteso a 17/17.
- ✅ **A4 · MUTO per clip video** — toggle nel pannello clip: silenzia l'audio
  originale della clip (si abbina alla musica di sottofondo). Anteprima
  (`video.muted`) + export (usa la traccia silenziosa per le clip mutate).
  `data-muted` sulla clip. Test esteso a 19/19.
- ✅ **A5 · DISSOLVENZA (fade in/out) per clip** — toggle: la clip entra/esce dal
  nero (0.5s, max metà clip). Anteprima via `ctx.globalAlpha` in drawFrame + export
  via ffmpeg `fade=in/out`. `data-fade` sulla clip. Test esteso a 22/22.
- ✅ **A6 · TESTO/TITOLI su clip** — campo testo + posizione (alto/centro/basso)
  per clip. Anteprima su canvas (`drawCaption`, bianco con bordo, a capo auto).
  **Export senza font nel core**: il testo è rasterizzato in un PNG trasparente
  (`captionPng`) e sovrimpresso in ffmpeg con `overlay` (fallback: senza testo).
  `data-caption` sulla clip. Test esteso a 26/26.
- ✅ **A7 · DUPLICA clip** — bottone copia nelle azioni rapide della clip: inserisce
  una copia (stessi effetti) subito dopo. Test esteso a 27/27.
- ✅ **A8 · APPLICA FILTRO A TUTTE le clip** — link sotto i filtri (se >1 clip):
  estende il filtro della clip selezionata a tutte. Test esteso a 28/28.
- ✅ **A9 · ROTAZIONE 90° per clip** — bottone che ruota la clip a passi di 90°
  (utile per i video del telefono girati di lato). Anteprima via rotazione della
  canvas; export via ffmpeg `transpose` (prima della scala). Le clip a 0° restano
  identiche (path invariato). `data-rotate`. Test esteso a 30/30.
- ✅ **B1 · PANNELLO SCORCIATOIE "?"** (editor) — `src/features/editor/help/
  shortcuts-help.tsx`, montato in editor.tsx. Componente isolato (portal): bottoncino
  fluttuante in basso a sinistra + tasto "?" per aprire, Esc/X per chiudere. Elenca
  le 13 scorciatoie reali (rispecchia use-hotkeys.ts). i18n en+it (altre lingue:
  fallback inglese, da rifinire). Test `e2e/test-shortcuts.mjs` 7/7, in editor-color.

## 🛡️ Pannello Admin (richieste Marco 22/7) — fatte e live
Il pannello `/admin` (solo Marco/superuser) ora è una vera cabina di regia.
- ✅ **CREA UTENTE dal pannello** — nuova rotta `POST /api/admin/users`
  (admin.ts): `allowSuper`, `bcrypt.hash(password,12)` (stessa logica del
  sign-up), controllo email già in uso (`lower()`), ruolo iniziale opzionale
  (user/admin, mai superuser). UI: sezione "Crea utente" in `admin/page.tsx`
  (nome, email, password provvisoria in chiaro, tendina ruolo) con conferma
  verde/errore. La password è provvisoria (l'utente la cambia poi).
- ✅ **GESTIONE TEMPLATE completa** — nuove rotte in admin.ts, cross-owner
  (NON filtrano per l'utente in sessione, a differenza di `/templates/:id`):
  `GET /manage-templates` (lista con owner via JOIN), `GET /users-list`
  (tendina "assegna a"), `PATCH /manage-templates/:id` (rinomina e/o
  riassegna owner — la riassegnazione è `allowSuper`), `DELETE
  /manage-templates/:id?mode=unpublish|purge` (togli da template, oppure
  soft-delete via `deletedAt` solo `allowSuper`). UI: sezione "Gestione
  template" con anteprima, nome inline-editabile, tendina "Assegna a",
  bottoni Rinomina / Togli / Elimina.
- ⚠️ **"Spostare" (categorie template) NON ancora fatto**: le categorie non
  esistono ancora nello schema; lo "sposta tra categorie" richiede prima
  introdurle (prossimo passo). Per ora "assegna a" copre l'attribuzione a un
  utente.
- Test `e2e/test-admin-manage.mjs` **14/14** (mock API), script
  `npm run test:e2e:admin`.

## 🖥️ Editor UX (richieste Marco 22/7) — fatte e live
- ✅ **Pannello IMPOSTAZIONI: OGNI sezione comprimibile** — nuovo componente
  condiviso `collapsible-section.tsx` (titolo grande 15px + chevron, stato
  ricordato per-sezione in localStorage `immaginia.props.collapsed.*`, stesso
  prefisso del pannello proprietà). In `settings-sidebar.tsx` sono comprimibili
  TUTTE le voci: Dimensioni foglio, Barra laterale, Griglia, Correttore
  ortografico, Guide, Aiuti visivi, Filigrana, Sfondo, Lingua. La **Filigrana**
  (`watermark-panel.tsx`) è comprimibile dall'interno (riusa lo stesso
  componente, testid preservato). Nuova chiave i18n `settings.sheet` ×32
  ("Dimensioni foglio"). Test `e2e/test-settings-collapse.mjs` **15/15**,
  regressioni watermark **23/23** e props-collapse **11/11**. In editor-color.
- ✅ **Logo "immaginia" nell'header editor INGRANDITO** (`logo.tsx`: `text-lg`
  → `text-2xl`, da ~19px a ~25px) — più visibile e presente; resta nell'header
  da 68px senza toccare gli altri controlli (verifica screenshot).
- ✅ **"Come funziona" → solo icona** (`help-assistant.tsx`): il FAB non è più una
  pillola con testo ma un tondo con la sola icona ✨ + tooltip/aria-label "Come
  funziona"; si apre al clic come prima. Test `test-help` aggiornato (controlla
  aria-label), `test-editor-onboarding` invariato e verde.
- ✅ **Pannello POSIZIONE/LIVELLI migliorato** (`layers-sidebar.tsx`, stile Canva):
  (1) **anteprime reali** del contenuto di ogni livello (via `object.toDataURL`,
  con cache per-firma per non rigenerare ad ogni render); (2) **gruppi con
  sottogruppi**: i gruppi hanno una freccia e si espandono mostrando i figli
  indentati (ricorsivo); (3) tab **Tutti / Sovrapposizione** (overlap = solo i
  livelli che intersecano il selezionato, via bounding-box). Inoltre, per
  scopribilità, la toolbar flottante "Posizione" ora ha un pulsante **Livelli**
  (`ft-show-layers`) che apre il pannello. i18n it+en (altre lingue fallback en).
  Test `e2e/test-layers.mjs` 7/7 (verificato anche con screenshot).
  - ✅ **RILEGGIBILITÀ (Marco 22/7: "non si legge nulla")**: righe rifatte come
    Canva — **anteprima GRANDE a tutta riga** (h-11, sorgente ~220px) su **sfondo
    grigio medio `#c7ccd6`** (così il testo BIANCO si legge), maniglia di
    trascinamento (GripVertical) a sinistra, azioni su hover in una chip bianca.
    Tolta l'etichetta-testo ridondante (l'anteprima È il contenuto); nome
    personalizzato come piccola etichetta se rinominato.

- ✅ **PANNELLO PROPRIETÀ: titoli grandi + sezioni comprimibili** (Marco 22/7,
  `properties-panel.tsx`). Nuovo componente `Section` (titolo 15px slate-800 +
  chevron, stato aperto/chiuso ricordato per-sezione in localStorage). Convertite
  a Section: Posizione&Dimensioni, Allineamento, Rotazione, Colore riempimento,
  Bordo. Tutti gli altri h4 del pannello ingranditi a 15px (11 titoli).
  Test `e2e/test-props-collapse.mjs` 10/10.
  - ✅ **TUTTE le sezioni comprimibili** (Marco 22/7: "tutto deve essere collapse,
    i nomi erano esempi"): convertite anche Specchia, Ritocco foto, Cornice, Stile
    immagine, Effetti (testo `props.effects` + immagine `props.fx`), Tipografia,
    Azioni AI (testo+immagine). 14 sezioni `Section` totali, 0 titoli non
    comprimibili. Conversione via script di bilanciamento `<div>` + tsc/build.

## ✍️ Correttore ortografico (Marco 22/7) — toggle + bug accenti
- ✅ **BUG "qualità" segnalata errata**: il dizionario IT (an-array-of-italian-words
  in `public/dict/it.txt`) è memorizzato **SENZA accenti** ("citta", "perche",
  "caffe"; 0 righe accentate). Quindi OGNI parola italiana corretta con l'accento
  veniva segnalata. Fix in `src/lib/spell-engine.ts`: `check()` ora confronta
  anche la forma **senza accenti** (`stripDiacritics` via NFD) → "qualità/città/
  perché" non sono più errori; i veri refusi ("ocn") restano segnalati. Test
  `e2e/test-spell.mjs` 3/3.
- ✅ **TOGGLE on/off** (`settings-sidebar.tsx` → "Correttore ortografico"):
  `setSpellEnabled(canvas,on)` in spell-engine (persistito `immaginia.spellcheck`);
  disattivandolo pulisce `__misspells` e nasconde le ondine rosse; getSpellFixes
  e scanObject rispettano il flag. Icona SpellCheck.

- ✅ **Opacità → sezione comprimibile** (Marco 22/7: "come mai è rimasta fuori?"):
  era uno SliderField senza titolo → ora `Section id="opacity"`. props-collapse 11/11.
- ✅ **Aggiungi al dizionario** (Marco 22/7): tasto destro su una parola segnalata →
  "Aggiungi «parola» al dizionario". `spell-engine`: `customWords` in localStorage
  (`immaginia.dict.custom`, forma senza accenti), `check()` le include, `addCustomWord`
  + `getMisspelledWords`. Menu contesto `ctx-add-word`. Test spell 5/5.

- ✅ **Dashboard: fondo hover non più nero** (Marco 22/7: "un fondo nero al hover
  non mi piace, fai un grigio leggermente più scuro, esteticamente bello").
  `project-page-preview.tsx`: l'overlay slideshow da `bg-slate-950` →
  `bg-gradient-to-br from-slate-100 to-slate-200/90` + ring sottile; testo loading
  → slate-500, pallini → slate-400/slate-600 (leggibili sul chiaro). Il chip del
  numero pagina resta scuro per contrasto. Verificato con screenshot.

## 🎯 VISIONE / IDENTITÀ — «ricordati» (Marco 21/7)
> **Immaginia = studio creativo europeo, privacy-first, con automazione,
> collaborazione semplice e AI realmente consapevole del canvas.**
> **Non è soltanto il posto dove crei: è dove impari, vieni scoperto, collabori,
> riusi liberamente ciò che gli autori rendono pubblico e puoi trasformare il
> tuo lavoro in reputazione, relazioni e opportunità.**

Come si traduce in prodotto (pilastro → cosa abbiamo / cosa manca):
- **Studio creativo europeo** → posizionamento UE, dati/hosting in Europa, alternativa
  a Canva (US). Dati societari IT già pubblicati (/privacy, /termini).
- **Privacy-first** → elaborazione in-browser (regola 7 "se la vedi, la legge"), niente
  harvesting; pagine legali live.
- **Automazione** → n8n NOSTRO (n8n.primisugoogle.com): fabbrica template, moderazione,
  ticket, legale.
- **Collaborazione semplice** → team + condivisione + kanban stile Trello, ma SEMPLICE
  (non enterprise-complesso).
- **AI consapevole del canvas** → "Parla con Immaginia" + AI che legge davvero i pixel del
  canvas (rasterizeElement) + assistente "Come funziona" + layer AI-agnostico. ⟵ DA SPINGERE.
- **Impari** → cuneo scuola/classi, assistente "Come funziona", template didattici +
  "Disegna il tuo CV".
- **Vieni scoperto** → social: profili /u/, galleria, feed, pagine SEO dei template.
- **Collabori** → team + kanban (sopra).
- **⟵ NUOVO — Libertà di riuso** → un progetto privato resta privato; chi
  pubblica sa chiaramente che "Usa come modello" permette copia, modifica e
  riuso. Licenza proposta CC BY 4.0 (o CC0 se si elimina anche l'attribuzione),
  lineage automatico utile alla crescita, non predica etica.
- **⟵ BACKSTAGE FACOLTATIVO — Provenienza ("come è nato")** → log, AI/fonti e
  cronologia possono servire a professionisti o utenti che li richiedono, anche
  in futuro stile C2PA. **Non è un pilastro di marketing, non va sbandierato e
  non limita il diritto di copiare/remixare un contenuto pubblico.** Correzione
  esplicita di Marco 22/7; idea preservata come metadato tecnico opzionale.

## Regole vincolanti (NON negoziabili)
1. **Solo AI gratuite**: immagini via Hugging Face router (FLUX.1-schnell),
   testo via OpenRouter modelli `:free`. Mai API a pagamento.
2. **Licenze**: MIT/Apache/BSD = codice riutilizzabile ("Arsenio Lupin del
   codice"). GPL/AGPL/CC-NC = SOLO ispirazione, mai codice.
3. **Un punto per volta**, con verifica playwright e progressi visibili.
   Ogni funzione mancante ha un task numerato: MAI perdere pezzi.
4. Marco decide grafica/prodotto; la tecnologia la decide chi sviluppa.
5. Rispondere in italiano. Business: Free generoso + Pro 9,90€/mese
   (early adopter 4,90€ a vita, primi 500). Email: info@immaginia.com.
6. **TESTI UI GRANDI** (Marco 18/7: "fai più grande le scritte, non te lo
   far ripetere ogni volta"): titoli sezione ≥14px semibold, etichette e
   messaggi ≥13px, righe menu 15px — MAI micro-testo mono-uppercase 10px.
7. **"Se la vedi, la legge"**: OCR/AI locali lavorano sui pixel GIÀ
   decodificati nell'editor (rasterizeElement), mai ri-scaricando dalla
   rete (CORS/URL scaduti). Zero CDN, zero fetch esterni.
8. **VIDEO = SEMPLICE SOPRA, UNA BESTIA SOTTO** (Marco 21/7, direttiva importante):
   pubblico **AMPIO** — chi crea reel per i social, i **non-montatori** che vogliono
   un prodotto **maturo e facile**, E ANCHE i **professionisti**. Li vogliamo tutti,
   non solo il casual. L'**interfaccia dev'essere semplice come CapCut** (clone,
   identica non "simile"; riferimenti CapCut + OpenCut per la UI), ma **sotto
   dev'essere potente e maturo — "una bestia"**: facilità in superficie SENZA
   sacrificare la potenza. Leva = tanti effetti (sottotitoli, blur, micro-effetti)
   rubati da CapCut/OpenCut/MIT. Motore serio WebAV(MIT)+WebCodecs+Mediabunny — la
   **maturità/potenza CONTA** (è una bestia); OpenCut resta riferimento UI, non
   motore. Correzione: prima avevo scritto "non il professionista / la lentezza non
   conta" → SBAGLIATO. Dettaglio: `docs/STUDIO-VIDEO-PRO.md`.

## Stack
Next.js 15.5.20 (App Router) + React 18 + TS · Fabric.js 5.3 · Hono API ·
Drizzle + Neon Postgres · NextAuth · UploadThing · Tailwind/shadcn · bun.
Deploy: push su `main` → Vercel automatico. **Il remoto è la fonte di verità.**
Verifica locale: `npm run check` → `npm run start -- --port 3000` →
`npm run test:e2e:social` + `npm run test:e2e:editor-color` su /demo.
GOTCHA: textbox JSON richiede `"styles":{}` · `name` interno riservato
(clip/guide/group/table/chart/vignette) — i nomi utente vanno in `label` ·
pkill del server: usare pattern `next[-]server` (altrimenti uccide se stesso) ·
**MAI fabric.Line dentro gruppi stilizzati**: Line non compensa strokeWidth
nel top → dentro un Group il tratto finisce SW/2 px più in basso dei fratelli
Path/Polygon (bug frecce, 3 segnalazioni di Marco). Usare fabric.Path
(`M x1 0 L x2 0`, fill:"" + stroke). E i Rect/Circle con stroke e left/top
espliciti: fabric tratta left/top come angolo del bbox CON stroke →
compensare con -(SW-2)/2. Verifica al pixel: /tmp/measure_arrow_pixels.js.

## Fatto (21/7/2026) — consolidamento roadmap + studio video PRO (non pilotato)
Due richieste di Marco chiuse insieme (nessun codice app toccato, solo docs).

**1) Consolidamento roadmap.** Le parti Business/Team/**Trello-kanban** e
Scuola/Professori/**Aziende** erano sparse: Business/Team vivevano SOLO in
`docs/immaginia-roadmap.html` (Tappa 4), Scuola/Società SOLO nei due studi
(`STUDIO-CURRICULUM.md` §C, `STUDIO-MODELLO-SOCIAL.md` §4/§7). Ora la fonte unica
è **ROADMAP.md → nuova sezione «🏢 AREA BUSINESS / TEAM + SCUOLA»**: (A) team con
ruoli, condivisione PRO, **pipeline Trello/kanban** (Bozza→Lavorazione→Revisione
→Controllo testi→Approvato) PRO, cronologia versioni, realtime; (B) Pagina Scuola
+ Classi (cuneo studenti), Badge professore, **Pagina Brand aziende** (la "parte
aziendale" che Marco non trovava: era nascosta come "Società→Pagina Brand" nello
studio curriculum); (C) come si monetizza. Inclusa tabella "dove stava prima".
Aggiornati anche `docs/ANALISI-CANVA-2026.md` (nuovo §6) e la Fase 5.

**2) Studio video PRO — confronto vero (`docs/STUDIO-VIDEO-PRO.md`).** Marco:
«il confronto vero, non le pubblicità ma community non pilotata; niente bias
Dyson». Fonti USATE: thread reali Hacker News, repo GitHub (licenza/commit/issue
= fatti), dati hardware 1,1M sessioni. Fonti ESCLUSE: Medium hype, review
filmora/movavi (concorrenti), blog img.ly (vende SDK), roundup affiliate.
Verdetto: **OpenCut** virale (52k⭐) ma **immaturo** — lo riscrivono da zero
(issue #811, motore Rust, engine-separato-da-UI). **ffmpeg.wasm ~67× più lento**
di WebCodecs (12 vs 804 fps). Fondazione PRO = **WebCodecs** (hw, la usa anche
Clipchamp/Microsoft) + **WebAV** (hughfenghen, **MIT**, editing/compositing,
"20× ffmpeg.wasm") + **Mediabunny** (MPL-2.0, I/O file); ffmpeg.wasm solo
fallback (Safari/Firefox + codec esotici); da OpenCut si ruba l'**UI**, non il
motore. Trappole segnalate: Diffusion Studio è "open" ma **watermark a pagamento**;
Remotion non libero per team. Verità scomoda: WebCodecs è prima classe SOLO su
Chrome/Edge (Safari AV1 ~24-33%, Firefox Android 0%) → serve doppio percorso.
Roadmap video revisionata di conseguenza (Fase 5, M6, riferimento studio social).

## Fatto (21/7/2026) — cronologia affidabile + verifica snapping/guide P3
Chiuso il confronto P3 senza riscrivere il motore esistente, che era già più
completo della baseline studiata: griglia 3×3/6/12/quadretti, guide manuali,
snap a foglio/oggetti/guide/griglia, equidistanza, distanze numeriche, snap in
ridimensionamento, rotazione 15° e bypass Ctrl/Cmd.

Correzioni autonome applicate:
1. una nuova modifica dopo **Annulla** tronca davvero il vecchio ramo Ripeti;
2. snapshot identici non vengono duplicati;
3. history per pagina limitata a 50 stati e budget indicativo di 12 MB,
   conservando sempre stato corrente + almeno un Annulla;
4. lock asincrono impedisce doppi Undo/Redo mentre Fabric sta deserializzando;
5. il cambio pagina salva l’indice corrente da ref, senza closure obsoleta;
6. guide ricaricate da JSON/Undo/cambio pagina rispettano **Blocca guide**.

Nuovi gate: `test-history` **10/10** e `test-grid-guides` **12/12**, entrambi
inclusi in `test:e2e:editor-color`. Build produzione e regressione editor
completa **260/260** verdi. Il limite prudenziale già documentato dello snap
in ridimensionamento su oggetti ruotati resta intenzionale: evita deformazioni
perché gli assi locali non coincidono con quelli del canvas.

## Fatto (21/7/2026) — fondazione architettura plugin editor P3
Chiuso il P3 con un modello **interno, dichiarativo e tipizzato**, senza eseguire
codice remoto: `editor-plugin-manifest.ts` è ora la fonte unica per i 22 tool,
21 pannelli, icone/etichette/default della rail, dipendenze dalla selezione e
lifecycle canvas (oggi Disegna). `editor-tool-panels.tsx` registra i componenti
React e conserva esplicitamente l’ordine DOM storico, perché tutti i pannelli
restano montati per non perderne lo stato locale.

Eliminate le liste duplicate da `editor.tsx`, `sidebar.tsx`, `types.ts`,
`settings-sidebar.tsx` e `use-rail-prefs.ts`: aggiungere un tool interno richiede
ora manifesto + componente, mentre TypeScript impedisce di dimenticare il
mapping del pannello. Impostazioni resta non occultabile; le preferenze esistenti
in localStorage sono compatibili. I pulsanti rail ora hanno `type="button"` e
`aria-pressed`, senza nuove stringhe UI.

Gate permanenti: `test-editor-plugin-contract` **10/10** in `npm run check` e
`test-editor-plugins` **10/10** nella suite browser. Regressione editor completa
**270/270** verde. Un futuro SDK/marketplace di terze parti NON è implicito in
questa V1: resta in roadmap solo con sandbox, permessi espliciti e firma.

Durante l’audit finale è uscito l’advisory su `@hono/node-server <2.0.5`
(path traversal Windows). L’SDK MCP 1.29 dipende ancora da `^1.19.9`: applicato
override testato a **2.0.11** invece del `npm audit fix --force` che avrebbe
retrocesso l’SDK. Audit runtime 0; MCP contract 15/15 + protocollo 19/19 verdi.

## Fatto (16/7/2026) — copertura Canva dal 26% al 52%
Griglia/retine + righelli + guide (#55) · calamita e allinea/distribuisci (#56)
· raggruppa/blocca (#60) · ritocco foto: slider, crop flip-aware, specchia (#59)
· effetti testo 8 + curva (#57) · tipografia: spaziatura/interlinea/AA + 12
font fontsource (#58) · 48 icone vettoriali (#63) · duotone+vignetta (#66) ·
resize magico (#47) · traduci (#29) · riscrivi (#34) · OCR tesseract CDN (#26)
· upscale Swin2SR in-browser (#64) · SVG VERO + PNG trasparente gratis (#65)
· Magic Design v1 con fallback locale (#43 parziale) · recupero password con
token HMAC monouso (#71) · rinomina livelli + rotazione Shift+badge (#72) ·
grafici vettoriali barre/torta/linee (#62) · cornici clipPath (#61) · PWA base
(#49 parziale) · tabelle + collage automatico (#73) · fix duplicate race,
fix gradient crash (getActiveFillColor), fix contextTop null in export.
Il file `immaginia-audit-canva.html` (consegnato a Marco in chat) è la mappa
punto-per-punto vs Canva: 70 fatte · 15 parziali · 50 mancanti.

## Fatto (16/7/2026 sera) — #76 Livelli Magici V1
**Livelli Magici (#76) V1 è LIVE**: pulsante "Livelli Magici" nel pannello
Azioni AI (sotto OCR), per immagini intere non ritagliate. Pipeline:
1. OCR (tesseract.js CDN, stesso motore del #26) trova i blocchi di testo
   con bounding box in pixel-sorgente — src/lib/magic-layers.ts.
2. Il colore del testo viene stimato separando i pixel "estremi" (scuri o
   chiari) rispetto alla media di luminanza del box.
3. Lo sfondo sotto ogni scritta viene ricostruito con un riempimento per
   diffusione: seme = interpolazione bilineare dei 4 angoli appena fuori dal
   buco (gestisce bene le sfumature), poi 64 iterazioni di diffusione
   Gauss-Seidel rifiniscono la continuità col bordo reale. Verificato con
   test pixel-per-pixel: lo sfondo ricostruito combacia con la sfumatura
   vera (distanza RGB 0-6 su un range di 765). Niente rete neurale, gratis,
   istantaneo.
4. use-editor.ts → `applyMagicLayers`: sostituisce l'immagine con lo sfondo
   pulito e aggiunge una Textbox VERA per ogni scritta, posizionata con la
   matrice di trasformazione reale dell'immagine (`calcTransformMatrix` +
   `transformPoint`, stesso principio di crop.ts) — funziona anche se
   l'immagine è ruotata o scalata in modo non uniforme (verificato con
   playwright: errore di posizione 0.00px caso semplice, angolo testo
   24.999...° su rotazione di 25° impostata). I livelli nascono già
   rinominati (#72): "Sfondo (ricostruito)" + il testo di ogni blocco.
Limiti noti V1 (accettati, coerenti col piano): funziona solo su immagini
NON ritagliate (guardia esplicita, messaggio chiaro se ritagliata); niente
separazione di OGGETTI veri (foto/loghi dentro il post) — quello è la V2
con SlimSAM. L'OCR stesso richiede il CDN jsdelivr: come OCR/upscale/PDF,
NON testabile in sandbox (rete bloccata) — verificato però tutto il resto
(matematica di trasformazione, riempimento diffusivo, wiring UI, nessun
crash) con playwright iniettando risultati OCR finti, che è dove stava il
vero rischio dopo il bug del gradient di questa sessione.

## Fatto (16/7/2026 sera) — #67 Effetti testo Eco + Glitch
Aggiunti agli 8 effetti testo esistenti (#57): **Eco** (scie diagonali
sfumate, stile Canva) e **Glitch** (sdoppiamento cromatico rosso/ciano,
stile aberrazione cromatica). Fabric.js supporta UNA sola shadow per
oggetto: la soluzione è sovrascrivere `_render` sul PROTOTIPO di
`fabric.Textbox` una volta sola (stesso trucco già usato per la maniglia
di rotazione), leggendo la prop custom `textEffect` (già serializzata) ad
ogni disegno — funziona anche dopo undo/redo o un caricamento da JSON,
verificato. Cache disattivata (`objectCaching:false`) per questi due
effetti (e quando è attiva la curva), altrimenti Fabric ritaglierebbe le
copie sfalsate al bordo della cache offscreen.
ATTENZIONE per chi tocca ancora questo file: la mutazione al volo di
`this.fill`/`this.shadow` DENTRO `_render` NON funziona (Fabric legge
`this.shadow` una volta nel wrapper esterno `render()`, PRIMA di arrivare
a `_render`) — bug trovato e risolto durante l'implementazione. Per
colorare/ombreggiare le copie extra bisogna impostare le proprietà
NATIVE del canvas (`ctx.shadowColor/Blur/OffsetX/OffsetY`) subito prima
di richiamare la `_render` originale.

## Fatto (16/7/2026) — #77 Esportazione ridisegnata in stile Canva (richiesta diretta di Marco)
Marco ha mandato uno screenshot del menu "Tipo di file" di Canva facendo
notare che è più bello del nostro: ogni formato ha un'icona propria e una
descrizione di cosa serve, non un'iconcina generica ripetuta. Richiesta
esplicita: "i dettagli fanno la differenza… il nostro deve essere tutto non
bello, ma bellissimo." Menu File ed Esporta rifatti da zero in navbar.tsx:
1. Componenti `IconBadge`/`MenuRow` riusabili: ogni riga ha un badge colorato
   con icona propria (lucide-react) + titolo + descrizione a una riga. PNG
   trasparente usa uno sfondo a scacchiera (stesso linguaggio visivo di
   Photoshop/Figma/Canva per indicare la trasparenza) invece di un colore
   pieno. Badge "Consigliato" su PNG, "Gratis qui" su PNG trasparente e SVG
   (dove Canva li mette dietro al Pro). Separatori tra i gruppi affini
   (immagine / documento / progetto), come nello screenshot di Marco.
2. **Novità vera, non solo estetica**: "Stampa PDF" ad alta risoluzione
   (`multiplier=3` invece di 1 su tutte le pagine). Verificato che non è un
   placeholder: il PDF stampa pesa esattamente 9.00× il PDF standard
   (52.491.511 byte vs 5.835.508) — corretto, l'area scala col quadrato del
   moltiplicatore lineare (3² = 9).
3. **Nome del file scaricato = nome del progetto** (sanitizzato, non più un
   UUID a caso), con suffissi per evitare collisioni tra formati vicini:
   `-stampa` sul PDF alta risoluzione, `-trasparente` sul PNG trasparente
   (prima scaricavano entrambi con lo stesso nome del PNG normale).
   `generateSaveOptions`/le sei `save*` ora accettano un `filename?`
   opzionale (utils.ts → `sanitizeFilename`).
4. Download più robusto: i data: URI vengono convertiti in Blob +
   `URL.createObjectURL` prima dello scarico (stesso principio di
   FileSaver.js) invece di legare il download al data: URI grezzo.
5. **Limite onestamente segnalato**: nomi progetto con accenti italiani
   ("Società", "Città") fanno sì che `download.suggestedFilename()` in
   Playwright/Chromium headless riporti un generico "download" invece del
   nome giusto — il file scarica comunque byte-per-byte corretto (verificato
   via `download.path()`), è solo il NOME suggerito che sbaglia in
   automazione. Instrumentato `anchorElement.download` appena prima del
   click: la proprietà DOM è impostata giusta, quindi è quasi certamente un
   limite dello strato di automazione headless e non un bug reale del
   browser — ma non verificabile con certezza al 100% dal sandbox (nessun
   modo di provare un browser vero non automatizzato). Da confermare sul
   sito live, non bloccante: i nomi senza accenti (la maggioranza) scaricano
   alla perfezione.
Deciso di NON aggiungere pulsanti Video/GIF/PPTX (presenti nello screenshot
Canva) perché non li facciamo ancora: meglio un menu onesto con 7 formati
veri che uno con bottoni che non funzionano.
Verificato: build pulita, catena di 7 export di fila con playwright (PNG →
PDF standard → Stampa PDF → SVG → JSON → PNG trasparente → JPG), nessun
crash, nomi file tutti corretti, screenshot finali dei due menu confrontati
con lo screenshot di Canva mandato da Marco.

## Fatto (16/7/2026) — fix bug righello verticale (segnalato da Marco)
Marco ha mandato uno screenshot dell'editor live: "non si vede bene la
colonna del righello". Diagnosi in rulers.tsx (righello verticale, testo
ruotato -90° per leggersi dal basso verso l'alto, stile Photoshop):
`ctx.textBaseline = "bottom"` prima della rotazione fa crescere il glifo
verso Y locale negativa, che dopo `rotate(-Math.PI/2)` si mappa su
**X-schermo negativa** — cioè FUORI dal canvas del righello (che parte da
x=0, largo solo 22px). Il numero non era "poco visibile", era quasi tutto
disegnato fuori dall'area visibile, ne restava solo un filo di pixel.
Confermato col calcolo della matrice di trasformazione (stesso principio
usato per Livelli Magici: `screen = origin + R(θ)·local`) prima ancora di
guardare uno screenshot. Fix: `textBaseline = "top"` (il glifo cresce verso
Y locale positiva → X-schermo positiva, dentro ai 22px) — stesso baseline
già usato correttamente nel righello orizzontale, che infatti non aveva
questo bug. Approfittando del giro, anche il colore del testo (`#8B85A0`
su sfondo quasi bianco, contrasto ~3.5:1) è stato scurito a `#5B5470`
(contrasto ~6.4:1, supera WCAG AA) su ENTRAMBI i righelli per leggibilità.
Verificato con screenshot ritagliato e ingrandito (2× device scale) sulla
colonna: numeri -100…500 tutti nitidi e ben allineati alle tacche.
Controllato anche che la navbar non avesse problemi (temuto guardando lo
screenshot di Marco, dove appariva tagliata in alto): screenshot puliti
già fatti in questa sessione per #77 confermano che è integra — il taglio
era solo nella cattura dello screenshot di Marco, non un bug nostro.

## Fatto (16/7/2026) — #69 Sticker/illustrazioni
Nuovo pannello "Sticker" (icona propria nella barra a sinistra, tra Forme
e Disegna): 101 illustrazioni vettoriali multicolore, ricercabili in
italiano ("natale", "gatto", "computer"…) e filtrabili per 9 categorie.
1. **Licenza verificata sulla fonte primaria PRIMA di includerle** (regola
   #2): clonato il repository ufficiale di Vijay Verma
   (github.com/realvjy/illlustrations, illlustrations.co) e letto il file
   di licenza direttamente — MIT, "free for both personal and commercial
   use". Scartata invece unDraw nonostante sia la prima idea (e la prima
   suggerita nel task originale): la sua licenza vieta esplicitamente di
   "distribute the assets in packs or otherwise", troppo ambiguo per un
   editor che lascia scaricare/esportare quello che ci metti sopra — non
   valeva il rischio. Nota di provenienza completa in
   `public/stickers/LICENSE.md`.
2. Dati (src/features/editor/data/stickers.ts): tutti i 101 file mappati a
   mano a etichetta italiana + categoria + parole chiave — non i nomi
   originali inglesi tipo "day22-owl". Verificato via script che ogni voce
   del file dati corrisponde esattamente a un file su disco (101=101,
   zero mancanti, zero orfani, zero duplicati).
3. UI (sticker-sidebar.tsx): stesso pattern della libreria Icone (#63) ma
   con ricerca + filtri categoria dato il volume (101 vs 48). Le SVG
   restano file statici in public/stickers/ (leggeri, cache del browser
   sulle miniature `<img>`), il markup viene letto (`fetch` + `.text()`)
   solo al click per passarlo a `editor.addSvg` — stesso motore già usato
   dalle icone, nessun codice nuovo nel motore dell'editor.
4. **Limite onestamente da segnalare**: queste illustrazioni sono "scene"
   complete con un rettangolo di sfondo colorato incluso nell'SVG stesso
   (fa parte dell'opera originale, non è un difetto — es. il gufo ha uno
   sfondo notte), quindi NON sono sticker trasparenti in senso stretto
   come le Icone (#63). Chi vuole isolare solo il soggetto può separare il
   gruppo (Ctrl+Shift+G, funzione già esistente) e cancellare lo sfondo a
   mano. Vanno bene così per badge/card decorative su volantini e post,
   meno per sovrapposizioni trasparenti pure.
Verificato con playwright: pannello si apre, ricerca "natale" → 7
risultati esatti (santa, renna, pupazzo di neve, pallina, campanella,
regalo, buon natale), filtro categoria "Animali" → 7 esatti (gufo, pesce
abisso, piranha, balena, cane, gatto, lumaca), click aggiunge lo sticker
al foglio come gruppo modificabile (colore/opacità/specchia funzionano),
nessun crash, nessun errore in console oltre ai soliti 401 di /demo senza
login (attesi, non collegati alla feature).

## Fatto (16/7/2026) — fix ancoraggi: offset righello + snap nel ridimensionamento
Marco ha segnalato 4 problemi in un colpo solo, con screenshot dell'editor
live: (1) lo zero del righello non parte dall'angolo del foglio, (2) nessun
ancoraggio quando si ridimensiona un'immagine, (3) mancano gli ancoraggi
centrali (foglio e oggetti), (4) "correggi tutti gli ancoraggi". Diagnosi
e fix separati per ciascuno:

1. **Offset di 22px sul righello** (src/features/editor/components/rulers.tsx).
   Causa: il canvas del righello orizzontale è posizionato via CSS 22px
   (=THICK) più a destra del canvas Fabric vero (per lasciare spazio al
   righello verticale + all'angolo); quello verticale è 22px più in basso.
   La matematica di disegno usava `vpt` (relativo all'origine del canvas
   Fabric) SENZA compensare questo offset — il risultato: banda/tacche/zero
   disegnati 22px oltre il vero bordo del foglio. Confermato misurando
   `getBoundingClientRect()` reale dei due canvas (differenza esatta di
   22px) e poi verificato al centesimo di pixel leggendo `vpt`/`ws.left`
   veri via un hook di debug temporaneo (rimosso prima del commit):
   differenza post-fix = 0.000px su entrambi gli assi. Approfittando del
   giro, il valore THICK ora pilota anche lo style dei due `<canvas>`
   (prima era duplicato a mano nelle classi Tailwind `left-[22px]` /
   `top-[22px]`) — un'unica fonte di verità, per non poter più
   disallineare i due lati in futuro.
2. **Zero snap durante il ridimensionamento** (src/features/editor/utils/grid-guides.ts).
   Causa: `initGridGuides` ascoltava solo `object:moving` e
   `object:rotating` — mai `object:scaling`. Aggiunto `onScaling`, stessa
   lista di bersagli di `onMoving` (bordi/centro del foglio, bordi/centro
   degli altri oggetti — forme, testi, QR, immagini, tutti trattati allo
   stesso modo perché il motore lavora su `getBoundingRect()` — guide,
   griglia), ma applicata al bordo che si muove davvero (dedotto da
   `transform.corner`: maniglie laterali muovono un solo asse, gli angoli
   entrambi) invece che all'intero oggetto. LIMITE VOLUTO: oggetti ruotati
   >0.5° non agganciano (scaleX/Y agiscono lungo gli assi locali
   dell'oggetto quando è ruotato, non lungo schermo — agganciare comunque
   avrebbe distorto la forma; meglio nessuno snap che uno che deforma).
   Verificato con drag reale del mouse (non solo lettura del codice):
   maniglia laterale (mr) trascinata a 3px dal bordo del foglio → scatto
   ESATTO (distanza 0.000, non solo "vicino"); angolo + Shift (scala
   libera) → scatto esatto su ENTRAMBI gli assi contemporaneamente
   (distanza <3e-13, rumore di virgola mobile); angolo SENZA Shift (scala
   proporzionale forzata da Fabric) → non forza uno scatto quando i due
   bersagli sono geometricamente incompatibili con l'aspect ratio bloccato
   (comportamento corretto, non un bug); oggetto ruotato 30° ridimensionato
   → nessuna distorsione (skewX/Y restano 0, angolo invariato), conferma
   che la protezione anti-rotazione funziona. Verificato anche visivamente:
   le linee magenta appaiono sui bordi del foglio esattamente come durante
   lo spostamento.
3. **Ancoraggi centrali**: già presenti nel motore esistente per lo
   spostamento (centro-foglio e centro-oggetto erano già nella lista
   bersagli di `onMoving`) — verificato con drag reale che funzionavano
   già prima di questo fix. La sensazione di "mancano" veniva quasi
   certamente dal ridimensionamento (punto 2), dove non scattava NULLA:
   risolto insieme al punto 2.

## Fatto (16/7/2026) — Barra contestuale arricchita stile Canva (richiesta diretta di Marco)
Marco ha mandato uno screenshot della barra contestuale di Canva su
un'immagine selezionata (Modifica/Rimuovi sfondo/Cancella/Gira/Trasparenza/
Animazione/Posizione/Ritaglio tutti lì, vicino all'oggetto) e scritto:
"questa è una cosa molto intelligente che dovremmo adottare anche noi". La
nostra barra (floating-toolbar.tsx) esisteva già con la stessa idea
architetturale (pillola bianca che segue la selezione) ma con solo 3 azioni
(Duplica/Blocca/Elimina). Inventario di quanto già esisteva altrove
nell'app (properties-panel.tsx, toolbar.tsx) PRIMA di scrivere una riga:
Specchia/Ritaglia/Opacità/Ordine erano già tutte funzioni vere
dell'editor, solo mai esposte vicino all'oggetto. Nessuna nuova logica di
business: solo un secondo punto d'accesso, riusando gli stessi metodi.
1. **Nuove azioni sulla barra** (solo per immagini, dove ha senso):
   Filtri (apre il pannello filtri esistente), Rimuovi sfondo (azione
   diretta one-click con spinner, stessa `removeBackground()` di
   remove-bg-sidebar.tsx — nessun pannello di mezzo), Ritaglia
   (`editor.startCrop()`). Per immagini+forme (non testo, stessa regola già
   in properties-panel.tsx): Specchia, popover con Orizzontale/Verticale.
   Per ogni tipo di oggetto: Opacità (popover con slider) e Posizione
   (popover con Porta avanti/indietro). Durante il ritaglio la barra
   CAMBIA: sparisce tutto il resto, restano solo "Applica ritaglio"/
   Annulla, rispecchiando lo stesso stato che già esiste nel pannello a
   destra. Terminologia e icone riusate identiche a quelle già in uso
   nell'app (es. "Specchia" non "Gira", `FlipHorizontal2`/`Crop` di
   lucide-react) — coerenza interna prioritaria sul copiare alla lettera
   le etichette di Canva. "Modifica" e "Animazione" di Canva NON hanno un
   corrispettivo onesto da offrire ora (noi non abbiamo un editor foto
   avanzato separato né un motore di animazioni/timeline) — omesse
   deliberatamente invece di legarle a qualcosa che non fanno davvero.
   QR code trattati come immagini normali ovunque (stessa scelta già fatta
   nel resto dell'app, es. properties-panel.tsx: un QR è tecnicamente un
   `fabric.Image` come un altro, senza marcatore — introdurne uno solo per
   questa barra sarebbe stato incoerente col resto).
2. **Bug di z-index scoperto DAL test, non dalla lettura del codice**: la
   barra (`z-20` originale) e i suoi popover finivano SOTTO footer/toolbar
   interni (`z-[49]`) ogni volta che l'oggetto selezionato era vicino al
   bordo superiore/inferiore del canvas — preesistente ma innocuo con soli
   3 pulsanti senza popup, diventato bloccante ora che aprire un popover
   (Specchia) lo spinge oltre il footer, che allora intercetta i click
   (verificato con playwright: `locator.click` va in timeout, log mostra
   "footer intercepts pointer events"). Fix in due parti: (a) barra e
   popover a `z-[50]`/`z-[51]` — stesso livello di Dialog/Tooltip/
   DropdownMenu (`z-50` in src/components/ui/*), che restano comunque
   sopra perché montati via portal DOPO nel DOM a parità di z-index,
   quindi nessun rischio che la barra copra un dialog aperto; (b) i
   popover ora si aprono SEMPRE verso l'oggetto (in giù se la barra è
   sopra, in su se la barra è sotto) invece che sempre in giù, così anche
   a schermo piccolo restano dentro l'area visibile.
3. **Clamping orizzontale**: con più azioni la barra è più larga di prima
   — aggiunto un blocco ai bordi del canvas (misura `offsetWidth` della
   barra e `clientWidth` del container via `offsetParent`, così non serve
   una prop in più) perché non esca mai a metà quando l'oggetto è vicino
   al bordo sinistro/destro del foglio. Verificato spostando un'immagine
   quasi tutta fuori dal foglio a sinistra: la barra resta ancorata al
   bordo del canvas, mai tagliata.
4. Aggiunto `aria-label` a ogni pulsante della barra (prima solo tooltip
   visivo) — oltre a rendere i test automatici affidabili, migliora
   l'accessibilità per chi naviga con screen reader.
Verificato con playwright, 24/24 controlli passati: set di azioni corretto
per immagine/testo/forma, Specchia cambia davvero `flipX`, Opacità cambia
davvero il valore sull'oggetto (con le frecce sullo slider, non solo un
click), Ritaglio entra/esce dalla modalità corretta, Posizione cambia
davvero l'ordine z, Rimuovi sfondo parte senza crash (il download del
modello da CDN non è raggiungibile in sandbox, stesso limite noto di
OCR/upscale/PDF — il pulsante e la gestione errori sono comunque gli
stessi, già in produzione, di remove-bg-sidebar.tsx), nessuna regressione
su Duplica/Blocca/Elimina, clamping ai bordi confermato. Screenshot di
ogni stato controllati a occhio uno per uno prima del commit.

## Fatto (16/7/2026) — Analisi 4 repo concorrenti (richiesta diretta di Marco)
Marco ha segnalato 4 repo GitHub da analizzare per "rubare" idee/codice:
lidojs/canva-clone, MuhammadUsman-DevOps/react-editor, sanidhyy/canva-clone,
Davronov-Alimardon/canva-clone. Prima di riusare qualunque riga: licenza
verificata dal sorgente primario di ognuno (stessa regola già applicata a
unDraw — "nessuna licenza dichiarata" = tutti i diritti riservati anche se
il repo è pubblico).
1. **lidojs/canva-clone**: nessun file LICENSE nel repo pubblico → NIENTE è
   riutilizzabile legalmente. E comunque la parte interessante (il vero
   motore editor) vive in pacchetti npm privati, non nel repo pubblico:
   "rubare da qui" non è possibile nella pratica oltre che nel diritto.
2. **MuhammadUsman-DevOps/react-editor** (fork di Layerhub/Scenify): MIT →
   riusabile. Idee concrete portate a casa: il pattern
   `IDesign{scenes: IScene[]}` con `canvas.toJSON()/loadFromJSON()` per
   pagina + `fabric.StaticCanvas` offscreen per le miniature è la base
   scelta per **#35 Multi-pagina** (sotto); modalità presentazione
   (pre-render scene in immagini statiche + react-responsive-carousel,
   MIT) buona pista per #20.
3. **sanidhyy/canva-clone**: MIT, ma qualitativamente sotto il nostro
   codice attuale su quasi tutto — confermato che Immaginia è già più
   avanti. Il loro fallback Unsplash→picsum è meno robusto del nostro
   (src/lib/unsplash.ts), lasciato invariato.
4. **Davronov-Alimardon/canva-clone**: Apache-2.0 (corretto 16/7 sera —
   una riverifica indipendente ha trovato che l'avevo trascritto come MIT;
   Apache-2.0 resta permissiva e riusabile, cambia solo l'obbligo di
   mantenere l'attribuzione/NOTICE, nessun impatto sulla raccomandazione).
   La loro doc Stripe
   (docs/README/06-STRIPE-SETUP.md) elenca 4 eventi webhook richiesti ma
   il codice ne gestiva solo 2 — stesso tipo di bug (anche se meno grave)
   di quello poi trovato e corretto nel nostro subscriptions.ts (vedi
   sotto).
Nessun codice copiato alla lettera — nessuno dei repo MIT aveva codice
abbastanza migliore del nostro da giustificarlo. Il valore è stato tutto
nei pattern architetturali e nei bug scoperti per analogia.

## Fatto (16/7/2026) — QR con logo, fix critico webhook Stripe, verifica OAuth
Le tre iniziative scelte da Marco dopo l'analisi dei 4 repo (Multi-pagina,
Stripe+OAuth, piccole vittorie veloci). Prima ricognizione: Stripe e OAuth
erano GIÀ implementati per intero nel codice (checkout, billing portal,
webhook, provider Google/GitHub, UI di sign-in) — niente da costruire da
zero, quindi verifica riga per riga invece di riscrivere, e trovato un
bug reale piuttosto grave.
1. **QR code: logo al centro** (piccola vittoria vera, feature nuova):
   qr-sidebar.tsx, upload opzionale di un'immagine che va al centro del QR
   (`qr-code-styling` supporta `image` nativamente).
   `errorCorrectionLevel: "H"` + `hideBackgroundDots` per restare
   scannerizzabile anche con l'area centrale coperta. Verificato con
   Playwright (hook di debug temporaneo su editor.tsx, rimosso subito
   dopo e confermato pulito con `git diff`): upload mostra l'anteprima,
   generazione con logo aggiunge un'immagine distinta al foglio (QR
   visibilmente diverso, buco al centro dove va il logo, screenshot
   controllati a occhio), rimozione logo torna allo stato senza logo,
   nessuna regressione su stile/contenuto.
2. **Fix critico webhook Stripe** (bug vero, non ipotetico):
   `invoice.payment_succeeded` filtrava `WHERE subscriptions.id =
   subscription.id` — confrontava l'id Stripe ("sub_...") con la nostra
   chiave primaria interna (UUID), tipi diversi, la WHERE non trovava mai
   la riga. L'UPDATE era quindi un no-op silenzioso ad OGNI rinnovo:
   `currentPeriodEnd` restava congelato al valore del primo checkout, e
   un abbonato che paga regolarmente avrebbe perso l'accesso Pro al mese
   successivo (`checkIsActive()` calcola l'accesso proprio da
   currentPeriodEnd + 1 giorno di grazia). Corretto in
   `subscriptions.subscriptionId`. Aggiunti anche i gestori — prima
   completamente assenti — di `customer.subscription.updated` e
   `customer.subscription.deleted`, senza i quali una cancellazione dal
   Billing Portal avrebbe lasciato l'accesso Pro per sempre. Verificato
   offline (niente DB live né chiavi Stripe reali in sandbox) con uno
   script standalone temporaneo che genera firme Stripe valide per tutti
   e 4 gli eventi e confronta l'SQL prodotto (`.toSQL()`) dalla query
   corretta contro quella col bug — poi cancellato, verificato pulito con
   `git status` prima del commit. Da validare una volta sole quando Marco
   collega chiavi Stripe reali (vedi sotto).
3. **OAuth Google/GitHub**: verificato che è già tutto pronto al 100%
   (provider condizionali in auth.config.ts, bottoni "Continua con
   Google/GitHub" già cablati in sign-in-card.tsx) — zero lavoro di
   codice necessario, serve solo che Marco crei le credenziali reali
   (Google Cloud Console + GitHub Developer Settings). Corretto anche un
   refuso innocuo (`pasword` → `password`) trovato passando di lì.
Build di produzione pulita (`bun run build`, nessun errore/warning nuovo)
e typecheck pulito su tutti e 3 i file insieme prima del commit.

## Fatto (16/7/2026) — #35 Multi-pagina
Terza delle tre iniziative scelte da Marco. La più grossa delle tre:
progetti con più pagine (fogli) come Canva, ognuna col proprio contenuto,
storico undo/redo separato e miniatura di anteprima.

**Architettura zero-migrazione** (decisione deliberata): niente nuova
colonna DB, niente migrazione live. La colonna `project.json` esistente
(prima uno snapshot grezzo del canvas fabric) ora contiene una busta
versionata `{v:2, activePageId, pages:[{id,name,json}]}`. Il parsing in
`normalizeProjectJson()` è retrocompatibile al 100%: JSON grezzo vecchio
stile, stringa vuota, JSON malformato o versione sconosciuta vengono
tutti trattati come una pagina singola implicita — ogni progetto e
template esistente continua a funzionare senza toccare il database.

File nuovi/modificati:
- `utils/pages.ts` (nuovo): normalizzazione busta, serializzazione,
  creazione workspace (estratta da use-editor.ts per riuso), rendering
  miniatura offscreen via `fabric.StaticCanvas` (stessa tecnica di
  crop/scala già usata per l'export PNG).
- `page-strip.tsx` (nuovo): striscia di navigazione sotto il foglio,
  stile Canva — miniature con evidenziazione pagina attiva, badge
  numero, menu a tendina (rinomina/duplica/sposta/elimina, minimo 1
  pagina sempre garantito), rinomina con doppio clic, contatore
  "Pagina X di Y", limite 30 pagine/progetto con toast di avviso.
- `use-editor.ts`: nuovi metodi `switchPage/addPage/deletePage/
  duplicatePage/renamePage/movePage`; storico undo/redo separato per
  pagina via cache Map che salva/ripristina lo stack ad ogni cambio.
- `use-history.ts`: esposto `historyIndex` (prima solo interno) per
  poterlo salvare/ripristinare dall'esterno.

**Due bug reali trovati e corretti durante i test** (non ipotetici,
riprodotti e verificati con script diagnostici Playwright):
1. `canvas.clear()`/`loadFromJSON()` scatenano eventi
   `object:added`/`object:removed` SINCRONI durante il cambio pagina,
   intercettati dall'autosave esistente — la pagina appena lasciata
   veniva sovrascritta con contenuto vuoto/parziale prima che il
   cambio pagina finisse. Corretto con un flag `pageTransitionRef` che
   l'autosave rispetta, sospendendo il salvataggio durante la
   transizione.
2. Lo storico undo/redo per-pagina veniva salvato come *riferimento*
   all'array (`stack: canvasHistory.current`) invece che come copia —
   le mutazioni successive (stessa cascata di eventi del bug #1)
   corrompevano retroattivamente lo stack "congelato" della pagina
   lasciata. Corretto con una copia esplicita (`[...canvasHistory.current]`).

**Verifica**: 15 asserzioni su un test unitario standalone per
`normalizeProjectJson` (poi cancellato); 20/20 asserzioni Playwright
end-to-end (isolamento contenuto tra pagine, aggiunta/switch, undo
per-pagina che sopravvive a un giro andata-ritorno tra pagine,
rinomina, duplica con contenuto clonato correttamente, sposta,
elimina con minimo 1 pagina sempre garantito, limite 30 pagine,
nessun errore console nuovo); `tsc --noEmit` pulito; `bun run build`
pulito; smoke test finale in **modalità produzione** (non solo dev)
con screenshot di conferma visiva.

**Limite onesto**: il salvataggio/ricaricamento reale su database non è
verificabile fino in fondo in sandbox, perché `/demo` usa un progetto
fittizio non autenticato dove le chiamate PATCH rispondono 401 (stesso
limite già documentato per altre feature). La logica di
serializzazione/normalizzazione però è stata testata a fondo in
isolamento (15 asserzioni unitarie) e il comportamento in-memory è
stato verificato in modo esaustivo via Playwright — il rischio residuo
è quindi basso, ma vale la pena un giro di conferma sul sito live
(crea 2-3 pagine, ricarica il browser, verifica che siano ancora lì).

## Fatto (16/7/2026 sera) — Verifica indipendente su richiesta di Marco: 2 bug reali trovati e corretti
Marco ha chiesto esplicitamente di riverificare il lavoro appena fatto
(batch QR/Stripe/OAuth + Multi-pagina) invece di darlo per buono. Rifatto
un giro con un secondo paio d'occhi (agente indipendente, senza il
contesto/bias di chi ha scritto il codice) mirato apposta a cercare
problemi, non a confermare — più una riverifica diretta dei 4 repo
segnalati di nuovo da Marco. Ha trovato **due bug reali**, entrambi ora
corretti e verificati:

1. **Webhook Stripe — la cancellazione non revocava davvero l'accesso.**
   Il fix del 16/7 pomeriggio (subscriptionId vs id) era corretto, ma
   `checkIsActive()` (src/features/subscriptions/lib.ts) decide l'accesso
   SOLO guardando `currentPeriodEnd + 1 giorno di grazia` — non guarda mai
   `status`. Il gestore `customer.subscription.deleted` impostava solo
   `status: "canceled"`, quindi su una cancellazione IMMEDIATA (Stripe non
   tocca `current_period_end` in quel caso) l'utente restava Pro fino al
   rinnovo mai arrivato — settimane di accesso non pagato. Corretto
   riportando `currentPeriodEnd` indietro di oltre il giorno di grazia
   (`Date.now() - DAY_IN_MS - 1000`, con `DAY_IN_MS` ora esportato da
   lib.ts) così il controllo a data già esistente nega l'accesso da
   subito, senza insegnare un secondo criterio a `checkIsActive()`.
   Verificato con uno script standalone temporaneo (4 asserzioni: bug
   riprodotto prima del fix, fix conferma l'accesso negato, provata la
   necessità della sottrazione del giorno di grazia — "ora" da solo non
   basterebbe, nessuna regressione su un abbonamento genuinamente attivo)
   — poi cancellato, verificato pulito con `git status`.
2. **Multi-pagina — corruzione dati su doppio clic veloce tra pagine.**
   `switchPage()` si proteggeva solo da un secondo clic sulla STESSA
   pagina (`id === activePageIdRef.current`), ma `activePageIdRef.current`
   si aggiorna solo dentro `finish()`, che è asincrono quando la pagina di
   destinazione contiene immagini (`loadFromJSON` aspetta il caricamento).
   Un clic verso una pagina B seguito a ruota da un clic verso una pagina
   C — prima che la transizione verso B finisca — passava la guardia una
   seconda volta, catturava come "uscente" un canvas a metà transizione e
   ci scriveva sopra il contenuto vero della pagina di partenza, con due
   `loadFromJSON` concorrenti che finivano in ordine non deterministico.
   Corretto aggiungendo `if (pageTransitionRef.current) return;` in testa
   a `switchPage` — riusa uno stato già esistente (il flag è già `true`
   per tutta la durata della transizione), quindi un clic durante quella
   finestra viene semplicemente ignorato, zero perdita dati. **Riprodotto
   e confermato con un test Playwright dedicato**: disabilitata
   temporaneamente la guardia → il test fallisce davvero (pagina 1
   svuotata, pagina 3 mostra il contenuto della pagina 2) → riattivata la
   guardia → 4/4 test superati. Suite di regressione completa (20
   asserzioni) rieseguita dopo entrambe le correzioni: nessuna rottura.
3. **Riverifica dei 4 repo segnalati di nuovo da Marco** (lidojs,
   MuhammadUsman, sanidhyy, Davronov): stessa analisi di prima, confermata
   di nuovo — **lidojs/canva-clone non ha ancora nessun file LICENSE**,
   quindi resta legalmente non riutilizzabile (nessun codice da "rubare"
   da lì, oltre al fatto che il vero motore editor sembra vivere fuori dal
   repo pubblico). Unica correzione: Davronov-Alimardon è Apache-2.0, non
   MIT come trascritto la prima volta (vedi sopra) — resta comunque
   permissivo e riusabile, cambia solo l'obbligo di attribuzione.

`tsc --noEmit` e `bun run build` puliti dopo entrambe le correzioni
(stesso unico warning preesistente e non correlato su image-sidebar.tsx).

## Fatto (17/7/2026) — Sprint "parità LidoJS" + INGLESE NATIVO (richiesta diretta di Marco)
Marco ha confrontato demo.lidojs.com col nostro editor ("Cavolo quanto mi
hai deluso"): frame porta-immagine assenti, shape library povera, testi
stilizzati assenti, QR senza cornici, template poco professionali. Più:
"il progetto doveva essere in inglese, nativo, con switch lingua". Fatto
TUTTO in questa sessione:

1. **Analisi demo.lidojs.com** (richiesta esplicita "a quali immagini si
   collega"): il frontend open-source carica TUTTO il catalogo da un
   backend privato (`axios.defaults.baseURL = process.env.API_ENDPOINT`,
   endpoint /images /frames /graphics /templates /texts — l'endpoint è
   "cotto" nel bundle deployato e il dominio api.lidojs.com nemmeno
   risolve: catalogo NON scaricabile). Foto = **Unsplash** con
   attribuzione (username/@unsplash + utm_source=lidojs nel codice) — LO
   STESSO che usiamo noi. Font = S3 pubblico lidojs-fonts + Google Fonts
   API. Nel repo restano però: le 3 composizioni QR (SVG embedded
   base64), il catalogo tipi-shape, la struttura dati frame
   ({img, clipPath, w, h}) e i 3 preset testo base — usati come specifica,
   geometrie riscritte da zero (il repo resta senza LICENSE).
2. **#75 Shape + Linee**: catalogo esteso in utils/shapes.ts (frecce 4
   direzioni, cartello-freccia, chevron, croce, parallelogrammi/trapezi
   ×2, esagono orizz., ettagono, ottagono, triangolo retto, semicerchio,
   fumetto) + 14 stili "Linee e frecce" (piena/tratteggiata/puntinata ×
   terminali freccia/barra/cerchio/quadrato/rombo pieni e outline) come
   gruppi fabric. Anteprime SVG generate dalla STESSA geometria
   dell'oggetto (una sola fonte di verità).
3. **#76 Cornici porta-immagine** (sidebar "Cornici", icona Frame): 8
   sagome (cerchio, arrotondato, blob, pennellata, arco, stella, cuore,
   esagono) + **lettere A-Z e cifre 0-9** (path estratti da Montserrat
   900 con opentype.js: scripts/gen-frame-letters.mjs →
   data/frame-letters.json). Click = placeholder grigio sul foglio;
   riempimento immagine "cover" via fabric.Pattern + patternTransform
   (fillFrameWithImage) da: pulsante nella sidebar Cornici, o click su
   una foto della sidebar Immagini con cornice selezionata (hint visivo).
   "Svuota cornice" per tornare al placeholder. Serializzazione
   VERIFICATA round-trip (pattern + trasformazione + sorgente
   sopravvivono a save/load; nuove chiavi isFrame/frameId/frameImageSrc
   in JSON_KEYS). NON confondere con le "cornici mascheranti" (#61,
   utils/frames.ts, clipPath su immagine esistente): coesistono.
4. **#77 Preset testo** ("Stili pronti" nella sidebar Testo): 10 stili
   one-click (outline giallo/rosa, ombra dura verde/retro, neon glow,
   sticker con paintFirst:stroke, script, elegante spaziato) con
   anteprime CSS fedeli. Font extra caricati: Montserrat 800/900,
   Oswald 700, Playfair 700-italic, Poppins 800.
5. **#78 QR con cornici**: opzione "Cornice" nella sidebar QR — Solo QR /
   Carta+etichetta (carta nera, riquadro bianco, label) / Badge scuro
   (QR in negativo bianco-su-nero + freccina + label). Composizioni come
   gruppi fabric via addQrComposition; etichetta personalizzabile.
6. **INGLESE NATIVO + switch lingua (i18n completo)**: motore
   zero-dipendenze in src/lib/i18n (en.ts ~580 chiavi = fonte di verità,
   it.ts speculare, tipo TranslationKey garantisce la parità). t()
   globale per toast/utils, useI18n() per componenti
   (useSyncExternalStore, hydration-safe: primo render sempre EN come il
   server). Persistenza localStorage `immaginia.lang`; primo accesso =
   auto-detect browser (it→it, altro→en). **Selettore in
   Impostazioni** (English/Italiano, data-testid lang-en/lang-it).
   Migrato TUTTO: 35+ componenti editor, dashboard, auth, modali
   abbonamento, toast API, use-confirm, categorie sticker, effetti
   testo, nomi pagina default ("Page 1"/"Pagina 1"), html lang=en,
   metadata inglesi. Fatto con 5 subagent su file disgiunti + chiavi
   aggiunte centralmente (protocollo anti-conflitto sui dizionari).
   Le landing marketing (\_landing.html, \_rs.html) restano italiane di
   proposito (SEO su route italiane; tradurle romperebbe i replace
   session-aware — deciso e documentato).
7. **#79 Template built-in professionali**: 6 design curati costruiti
   NELL'editor reale via Playwright (font precaricati con
   document.fonts.load) e salvati come fabric JSON nel repo
   (data/templates/*.json + thumbnails PNG reali in public/templates/):
   Mega Sale 1080², Summer Fest poster, Coffee menu 1080×1350, Grow
   Business 1200×628, Modern Living A4 (usa la cornice ad arco #76 come
   porta-foto!), Quote post. Sidebar Template = built-in SEMPRE
   disponibili (anche in demo/offline) + template remoti dal DB in coda
   (loader/errore solo come nota). Nota: il DB Neon NON è raggiungibile
   dalla sandbox (host fuori allowlist) — per questo la scelta built-in;
   il builder è riutilizzabile: /tmp/build_templates.js (rigenerarlo al
   bisogno, va rilanciato con dev server attivo).
8. **Hook di test**: window.__ed + window.__fabric esposti SOLO in
   development (ramo morto in produzione) — servono a tutti i test
   Playwright e al builder template.

**Verifiche**: test nuove feature 13/13 · i18n 7/7 (default EN, switch
istantaneo, persistenza, ritorno EN, auto-detect it-IT, zero errori
hydration) · template 3/3 · regressione multi-pagina 20/20 e race
switchPage 4/4 (aggiornati i selettori dei test alla UI inglese; il test
multipagina ora forza lang=it via initScript) · tsc pulito · next lint
pulito (rimossi disable-comment orfani; resta solo il warning
preesistente no-img-element) · bun run build ok.

**Fix post-release 2 (screenshot di Marco): contenuto sidebar fuori
misura.** Il viewport della ScrollArea Radix/shadcn ha un child interno
`display:table; min-width:100%`: basta UN discendente con min-content
largo (es. Button shadcn = whitespace-nowrap con etichetta lunga, input
con larghezza intrinseca) e la "tabella" si allarga oltre i 360px → tutto
il contenuto tagliato. Doppio fix: (1) sistemico in
components/ui/scroll-area.tsx → viewport child forzato a
`[&>div]:!block [&>div]:!min-w-0` (nessuna ScrollArea orizzontale
nell'app, verificato); (2) i Toggle di settings-sidebar ora
`whitespace-normal h-auto` così le etichette lunghe vanno a capo.
Verifica strumentale: 0 elementi sbordanti su TUTTE le 11 sidebar a
viewport 530px e 1280px. REGOLA: mai testi lunghi dentro Button shadcn
senza whitespace-normal.

**Fix post-release (screenshot di Marco): lingua mista nei nomi pagina.**
UI inglese ma miniatura "Pagina 1": il nome default era SALVATO
localizzato nel JSON. Ora i nomi automatici non si salvano ("" nei dati),
l'etichetta si calcola al render (pages.ts → isAutoPageName +
pageDisplayName, regex /^(pagina|page)\s*\d*$/i) in base a posizione e
lingua corrente. Retrocompatibile coi progetti esistenti ("Pagina N"
salvato = riconosciuto automatico) senza toccare il DB; nomi custom
intoccati; duplica: auto resta auto, custom prende "(copy)"; rinomina a
vuoto = torna automatico. REGOLA per il futuro: MAI salvare stringhe
localizzate nei dati progetto — localizzare solo al render. Test
dedicati 10/10 + regressioni 20/20 e 4/4.

## Fatto (17/7/2026) — Davronov templates, login social intelligente, font Kanva
Sessione dopo le lamentele di Marco su OAuth e template.
1. **4 template da Davronov-Alimardon/canva-clone (Apache-2.0)**: Flash
   Sale, Car Sale, Travel, Coming Soon (900x1200), convertiti in built-in
   (data/templates/davronov-*.json), ora 10 template totali. Car Sale:
   l'immagine di sfondo era su un bucket UploadThing privato dell'autore →
   sostituita con nostra cornice porta-foto (#76). THIRD-PARTY-NOTICES.md
   con attribuzione Apache §4. Anteprime renderizzate nel nostro editor.
2. **Login Google/GitHub — diagnosi definitiva**: il nostro codice OAuth è
   GIÀ identico a quello di Davronov/cloni funzionanti. NON manca codice:
   mancano le CHIAVI OAuth reali (nel .env sono "placeholder"). Solo Marco
   può crearle (app OAuth legate al suo account Google/GitHub). Guida
   completa in docs/ATTIVA-LOGIN-GOOGLE-GITHUB.md con redirect URI ESATTI
   (.../api/auth/callback/google|github) e nomi env. Miglioria shippata:
   use-oauth-providers.ts interroga /api/auth/providers → i bottoni social
   compaiono SOLO se il provider è configurato (niente bottone morto), si
   accendono da soli quando Marco aggiunge le chiavi su Vercel (zero
   deploy). Verificato: con env=placeholder i bottoni sono nascosti.
3. **7 font editoriali OFL "di Kanva"**: Kanva non ha licenza (no copia),
   ma i suoi font sono Google Fonts SIL OFL → presi da fontsource (legale):
   DM Serif Text, Bodoni Moda, Arbutus Slab, Copse, Platypi, Scope One,
   Monomakh. Verificati caricati+renderizzati in fabric.

REPO NUOVE segnalate da Marco (17/7) — licenze verificate:
- **#119 presenton → PRESENTAZIONI AI FATTE** (17/7): non portato il loro
  stack Python, ricostruito nel NOSTRO motore. src/features/editor/utils/
  deck.ts: argomento → deck di slide 1920×1080 come pagine multi-pagina
  vere e modificabili. 4 tipi slide (title/content/section/closing),
  palette+font per stile. Endpoint /deck-outline (OpenRouter :free) +
  fallback locale deterministico (funziona in demo). Voce "Presentazione
  AI" nell'hub AI. Test 7/7. TRUCCO CHIAVE riusabile: buildDeck sfrutta che
  switchPage verso pagina VUOTA è SINCRONO (ramo createWorkspace) per
  costruire N pagine in modo deterministico senza race. Prossimi passi
  possibili V2: export PPTX vero (ora esporti come PDF multi-pagina già
  esistente), più layout, immagini AI per slide.
- **#120 Avnac-Studio** (github.com/striker561/Avnac-Studio, MIT, branch
  studio): design canvas React+Fabric.js (stesso motore nostro!) desktop
  Wails/Go. Clonato in repos/avnac. Da ispezionare per feature portabili
  (proxy media, Unsplash, tool canvas). Codice MIT riusabile con
  attribuzione.
- **Kanva** (github.com/Ajinkya51572Jadhav/Kanva): NESSUNA licenza → come
  lidojs, solo ispirazione. Clonato in repos/kanva. Font già presi (via
  OFL). I "banner" sono PNG raster senza provenienza (NON usabili) +
  composizioni Konva (rect+text) = come i nostri template. "Elements" da
  ricreare nostri se servono. Regola: mai i loro asset raster.

## Fatto (17/7/2026, terza sessione) — fix allineamento definitivi + ROADMAP
Marco ha segnalato TRE volte (con rabbia crescente) frecce col tratto non
centrato e slide dei deck disallineate. Diagnosi e fix definitivi:
1. **Slide deck disallineate**: `changeSize` ridimensiona il workspace senza
   ricentrarlo (a differenza di `createWorkspace`) → origini miste tra slide.
   Fix doppio: buildDeck centra il workspace dopo changeSize + `autoZoom()`
   dentro il finish() di switchPage → OGNI cambio pagina ricentra la vista,
   il che GUARISCE anche i progetti vecchi con origini sballate baked nei
   dati (niente migrazione). Test: /tmp/test_align_fix2.js 5/5, spread 0px.
2. **Tratto freccia non centrato sulle punte** (la vera terza segnalazione):
   fabric.Line ha un bias di strokeWidth/2 (misurato: 3.50px con SW=7).
   Fix: shaft e marker "bar" → fabric.Path; marker square-outline →
   compensazione stroke -(SW-2)/2. Misura al pixel PRIMA/DOPO con
   /tmp/measure_arrow_pixels.js (toDataURL multiplier 2 + scansione colonne
   pngjs): 3.50px → 0.00px su 11 stili, 0.25px (subpixel) sui 2 circle.
   14/14 OK. Vedi GOTCHA in Stack. NOTA: le frecce GIÀ salvate in progetti
   vecchi restano storte (il difetto è baked nel JSON del gruppo) —
   cancellarle e riaggiungerle.
3. **Tasto "New project"** nel menu File (Marco: "Ma il tasto NUOVO dove
   cazzo sta?"): prima voce, crea progetto 900×1200 e naviga; in /demo
   porta a /sign-up.
4. **ROADMAP.md** creata (milestone M1-M4 + tutto il fatto/da fare +
   tabella "mani di Marco"). Tenerla AGGIORNATA a ogni sessione.
Regression completa post-fix: nuove feature 13/13, deck 7/7, multipagina
20/20, align 5/5. Build di produzione ok.

## Fatto (17/7/2026, quarta sessione) — Decori + Presentazioni V2
Marco ha scelto l'ordine roadmap: 1) Elements decorativi, 2) Presentazioni V2.
1. **Elements decorativi**: src/features/editor/utils/decor.ts — 29 decori
   in 6 categorie (blob, onde, coriandoli, badge/nastri, schizzi, angoli)
   GENERATI matematicamente (mulberry32 seed fissi → catalogo deterministico;
   Catmull-Rom per blob/schizzi, sinusoidi per onde, scatter per coriandoli).
   Pannello "Decor" nel rail (icona Waves), anteprime SVG dalla stessa
   geometria, addDecorElement nel hook. 1 path = ricolorabile; multi-path =
   gruppo (pieghe scure fisse rgba per il nastro). Test 10/10.
2. **Presentazioni V2**:
   - Export PPTX VERO: utils/pptx-export.ts con PptxGenJS 4 (MIT). Strategia
     sfondo-raster + textbox di primo livello ri-emessi come testo PowerPoint
     modificabile (posizione/font/colore/bold/align/interlinea). Testi
     ruotati/con effetti/gradiente restano raster (scelta). GOTCHA: pptxgenjs
     importa "node:fs" → shim webpack in next.config.mjs
     (NormalModuleReplacementPlugin toglie lo schema node: + fallback fs:false).
     Verificato con unzip + LibreOffice→PDF: 8 slide, 1 img + 2-8 testi l'una.
   - Nuovi layout deck: "stats" (bullets "valore|etichetta" → card con numeri
     accent), "two-col" (elenco su 2 colonne + divisore), "quote" (virgolette
     accent + citazione centrata + autore). Fallback demo ora 8 slide.
     Endpoint /deck-outline aggiornato (6-9 slide, nuovi type, lingua = quella
     del prompt utente, NON più forzata a italiano).
   - Modalità presentatore: components/presenter-mode.tsx (overlay z-100,
     fullscreen best-effort, ←/→/spazio/click/Esc) + tasto "Presenta" (Play)
     in navbar. Le slide arrivano da editor.getPresentationImages() che usa
     utils/page-render.ts (loadStaticPage/renderPageToPng, condiviso col PPTX).
   - Copertina AI: ai-sidebar fetchCover → immagine FLUX clippata in cerchio
     sulla slide titolo (timeout 30s; in demo/senza chiavi si salta senza
     errori → cerchio decorativo). DA VALIDARE IN PRODUZIONE (sandbox senza
     chiavi AI).
   Test: deck_v2 10/10, deck 7/7 (aggiornato a 8 pagine), pptx 4/4, decor
   10/10. Build ok. NOTA test: i vecchi test con "6 pagine" deck sono stati
   aggiornati a 8.

## Fatto (17/7/2026, quinta sessione) — ANALISI CANVA + Dashboard V2
Marco (arrabbiato, con ragione): dashboard senza anteprime ("non so che
cos'è un 900×1200 di 8 ore fa"), senza ordinamento/gruppi/archivio, brutta.
Ha chiesto: STUDIARE Canva a fondo PRIMA di scrivere codice.
1. **docs/ANALISI-CANVA-2026.md**: studio completo (home, organizzazione
   progetti, suite 2026, princìpi grafici) + PERCORSO IN 5 FASI. Tenerlo
   come bussola UX. Fase 1 fatta; prossime: cartelle/cestino/star (Fase 2),
   polish editor (3), parità Magic Studio (4), piattaforma (5).
2. **Dashboard V2 (Fase 1)**:
   - Anteprime: editor.getThumbnail() (pagina 1, JPEG ~420px bianco) inviata
     nel debouncedSave → project.thumbnailUrl (colonna GIÀ esistente, zero
     migrazione). I progetti vecchi si "accendono" al primo salvataggio.
   - Migrazione one-shot ESEGUITA in produzione (17/7, rotta poi rimossa):
     project.archived (bool default false), project.folderId, tabella
     folder — la Fase 2 NON avrà bisogno di migrazioni.
   - API lista: sort=recent|oldest|name + archived=0|1.
   - UI: hero.tsx (grad-magia, ricerca, 6 preset formato che creano il
     progetto col formato giusto), projects-view.tsx (PURA, testabile:
     card con anteprima, hover menu ⋯ Rinomina/Duplica/Archivia/Elimina,
     rinomina inline, griglia/lista, tab Attivi/Archiviati, skeleton,
     empty state), projects-section.tsx (cablaggio), dashboard-client.tsx.
   - TEST senza DB: /dev/dashboard-preview (NODE_ENV=development, 404 in
     prod) con dati finti → Playwright 11/11 stabile ×2 + regressione
     editor 13/13 + decori 10/10. GOTCHA test: 'text=Archive' matcha anche
     il tab "Archived" → usare [role="menuitem"].
   - NOTA: ricerca client-side sulle pagine caricate (V1); server-side in
     Fase 2 se serve.

## Fatto (17/7/2026, sesta sessione) — ROADMAP v2 + Cartelle (Fase 2.1)
1. **ROADMAP.md riscritta** sull'analisi Canva: milestone M1-M5 + il
   percorso in 5 fasi come spina dorsale. Marco ha detto "VAI" sulla Fase 2.
2. **Cartelle progetti** end-to-end (ZERO migrazioni: tabella folder e
   projects.folderId già in prod dalla Fase 1):
   - API /api/folders (GET/POST/PATCH/DELETE; la DELETE ri-azzera il
     folderId dei progetti → niente orfani) + param folder nella lista.
   - use-folders.ts (get/create/delete) · patch project accetta folderId.
   - UI in projects-view: riga chips (Tutti + cartelle + "+ Nuova"),
     filtro al clic, cestino sulla chip ATTIVA (con conferma dedicata),
     dialog nuova cartella, submenu card "Sposta in cartella"
     (DropdownMenuSub), empty state per cartella vuota. i18n EN/IT.
   - Test: /tmp/test_folders.js 5/5 ×2 + dashboard 11/11. Build ok.
   Resto Fase 2 (da fare): cestino soft-delete, star, selezione multipla,
   filtro automatico per formato.

## Prossimi task (in ordine consigliato)
- **Verifica sul sito live**: multi-pagina — crea qualche pagina in un
  progetto vero (non /demo), ricarica il browser, conferma che il
  salvataggio/caricamento da database funzioni end-to-end (vedi limite
  sopra). Stesso giro anche per nomi progetto con accenti (es.
  "Società") nel download — vedi #77 sopra, sospetto limite del solo
  automation testing ma da confermare con un browser vero.
- **#28 Apri PDF sul foglio** — CODICE FATTO (File → Apri PDF, input nativo,
  src/lib/pdf-import.ts con pdf.js da CDN). DA VALIDARE SUL SITO LIVE: nel
  sandbox il browser non raggiunge jsdelivr (stesso limite di OCR/upscale,
  che in produzione funzionano). Se il toast resta su "Apro il PDF…" c'è
  da controllare la console del browser.
- **#76 LIVELLI MAGICI V2**: separazione dei singoli OGGETTI con SlimSAM
  (Xenova, in-browser) + motore di inpainting condiviso col #23 (invece
  della diffusione semplice, per buchi grandi lasciati da un oggetto
  rimosso, non solo strisce di testo).
- **#74 FABBRICA TEMPLATE AUTONOMA via n8n** (visione di Marco, 16/7):
  Google Trends → LLM si auto-interroga sulle esigenze clienti → naviga
  siti design per ispirazione (MAI file protetti) → prompt auto-costruiti
  → Magic Design genera migliaia di template → POST /api/templates/ingest
  (endpoint da creare, protetto da chiave). ✅ **n8n self-hosted ATTIVO
  su `n8n.primisugoogle.com` (nostro, 21/7)** — l'hosting NON è più un blocco.
  Resta a me: endpoint ingest, prompt di auto-interrogazione, workflow n8n
  esportabile (.json). Stesso n8n utile anche per moderazione/ticket/legale.
- **#23 Motore Gomma Magica** (inpainting: MI-GAN onnx ~30MB MIT oppure
  HF Space Gradio gratuito; LaMa 200MB troppo pesante in-browser). Condivide
  base con #76 V2.
- **#39-42 Business** (cartelle/team/pipeline: servono migrazioni DB —
  pattern collaudato: rotta one-shot con chiave → deploy → chiamata → rimozione).
- **#53 cronologia versioni** (tabella snapshots) · **#36 tema scuro** ·
  **#9 video** (Tappa 3).
- **#20 presentazioni V2**: export PPTX vero (ora si esporta come PDF
  multi-pagina già esistente), più layout di slide, immagine AI di
  copertina, "modalità presentatore". La V1 è FATTA (17/7).
- **Elements decorativi (stile Kanva)**: libreria di decori vettoriali
  nostri (blob, onde, coriandoli, badge, splash) — i loro asset raster non
  sono usabili (no licenza), da ricreare generici.

## Servono le mani di MARCO (non fare da soli)
- `RESEND_API_KEY` su Vercel → attiva le email di recupero password
  (resend.com gratuito; poi verificare dominio per info@immaginia.com).
- **#51 Stripe**: chiavi + webhook (paywall pronto, allowlist owner in
  subscriptions.ts; 16/7 corretto un bug che avrebbe fatto perdere
  l'accesso Pro ai paganti regolari dopo il primo mese — vedi sopra).
- **#52 OAuth Google/GitHub + dominio immaginia.com**: codice 100% pronto
  (verificato 16/7), serve solo creare le credenziali reali (console
  Google, GitHub Developer Settings, DNS).

## Credenziali/ambiente
Env su Vercel: DATABASE_URL, NEXTAUTH_*, HF_TOKEN, OPENROUTER_API_KEY,
UNSPLASH_ACCESS_KEY, UPLOADTHING_*, OWNER_EMAILS. In locale .env parziale
(no chiavi AI → le rotte AI si provano in produzione da loggati).

## Fatto (17/7/2026, settima sessione) — Inventario mancanti + menu tasto destro V1
1. ROADMAP: sezione "INVENTARIO COMPLETO — COSA MANCA" (riconciliazione di
   audit + analisi + richieste chat; pezzi persi marcati 🔴 RECUPERATO).
2. Menu tasto destro sul canvas (Fase 3, V1): editor-context-menu.tsx +
   onContextMenu in editor.tsx (findTarget → setActiveObject → menu fixed).
   Voci: Copia/Incolla/Duplica/Elimina, Porta avanti/indietro, Blocca,
   e per le immagini "Imposta immagine come sfondo"
   (setImageAsBackground in use-editor: cover-fit + moveTo(wsIndex+1)).
   Sul vuoto: solo Incolla. Esc/click-fuori chiude. Test 8/8.
   V2 da fare (in inventario): Copia/Incolla stile, Applica colori alle
   pagine, Allinea alla pagina nel menu, Link, Alt text, Informazioni.

## Correzioni memoria (17/7, da Marco)
- **immaginia.com È GIÀ COMPRATO da Marco** (verificato: il dominio risponde
  ma con certificato self-signed → NON ancora puntato a Vercel). Resta solo
  il collegamento: Vercel Domains + DNS dal registrar + NEXTAUTH_URL. Poi
  aggiornare redirect OAuth e dominio email Resend. NON chiedergli più di
  comprarlo.
- **#9 VIDEO: fonte principale = OpenCut (github.com/OpenCut-app/OpenCut)**,
  licenza MIT VERIFICATA 17/7 → codice riusabile con attribuzione. Stack
  identico al nostro (Next.js+TS+Bun), elaborazione locale. In ROADMAP.

## Fatto (17/7, ottava sessione) — card alla Canva (dettagli)
Card progetti con: badge TIPO dedotto dal formato (projectKind in
projects-view: quadrato→Post, 9:16→Story, 16:9→Presentation, 794×1123→A4,
3:4→Locandina, 1200×628→Cover), badge "N pagine" (contate dal JSON
envelope v2 in projects-section, zero campi DB), nome cartella sulla card.
Test 4/4 + regressioni 5/5 e 11/11. PROSSIMO (in ordine): menu destro V2
(copia/incolla stile, applica colori, allinea, link, alt), cestino+star
(servono colonne deletedAt/starred → rotta one-shot come da pattern),
selezione multipla, pagina Modelli navigabile.

## Bottino di ricerca di Marco (17/7 sera) — LICENZE VERIFICATE, appuntato TUTTO
- **miniPaint** (viliusle/miniPaint) — **MIT ✓** editor foto JS client-side:
  rubare strumenti fotoritocco, filtri, selezioni avanzate (Fase 4).
- **BitMappery** (igorski/bitmappery) — **MIT ✓** editor non-distruttivo
  TS/Vue: rubare MASCHERE di livello, timeline animazioni, pennelli
  custom, filtri WASM (Fase 4/M6). È Vue → portare i concetti nel nostro React.
- **open-design** (nexu-io) — **Apache-2.0 ✓** "agenti che generano design
  (prototipi, dashboard, deck, video)": oro per la fabbrica template #74 e
  per "Immaginia Code" (M6).
- **Graphite** (GraphiteEditor) — Apache-2.0 (riverificare all'uso): editor
  procedurale nodi, Rust/WASM → solo idee per ora.
- **Photopea** — CHIUSO (gratis ma proprietario) → SOLO ispirazione UX del
  fotoritocco, MAI codice.
- **IMG.LY CE.SDK** (imgly/canva-clone-react-cesdk) — ⛔ VIETATO, verificato
  19/7. DOPPIO blocco: (1) il repo demo è **AGPL-3.0** → per regola #1 SOLO
  ispirazione, mai codice (come Upscayl); (2) il MOTORE vero `@cesdk/cesdk-js`
  è **PROPRIETARIO e A PAGAMENTO** (licenza commerciale per MAU, sorgente
  chiuso). Costruirci sopra = ogni utente costa + tutto Immaginia dovrebbe
  aprirsi AGPL → contro la missione "gratis". NON usare, NON installare
  @cesdk. COSA SI PRENDE (legittimo): (a) ispirazione UX — struttura pannello
  Adjustments/Filter/Effect/Blur con "Select →", pannello Grid (Show/Snap/
  Width/Height/Color — noi abbiamo già griglia squares), "Show in Export"
  toggle per pagina/elemento (noi: excludeFromExport per guide/note, da
  esporre come switch), anteprime effetti LIVE sulla miniatura reale;
  (b) gli EFFETTI in sé sono algoritmi NOTI e liberi (nessuno possiede
  "posterize"): Posterize, Halftone, Dot Pattern, Pixelize, Cross Cut,
  Linocut, Outliner, TV Glitch, Liquid, Shifter → RICREABILI da zero con
  canvas 2D/WebGL nostro. Va in ROADMAP come "Effetti immagine V2".
- **PaddleOCR** — Apache-2.0: upgrade dell'OCR. NOTA: l'OCR #26 È GIÀ FATTO
  e live (tesseract.js); PaddleOCR = qualità superiore via HF Space
  gratuito o porting onnx (Fase 4, "OCR V2").
- **"Parte coding" (Canva Code)**: registrata come "Immaginia Code" in M6
  (widget/mini-app da prompt dentro il progetto; fonte: open-design).
- presenton e Kanva: GIÀ SACCHEGGIATI (Presentazioni AI #20; font OFL +
  decori originali). Non richiedere.

## Modalità autonoma — ⛔ SCHEDULED TASK RIMOSSO (19/7)
Lo scheduled task "ogni 8 ore" (trig_01WL1Ko2W9pzXMgg4WYTmZpH, cron
`38 */8 * * *`) è stato CANCELLATO il 19/7: FALLIVA a ogni esecuzione.
CAUSA (diagnosi confermata): creato con environment_id segnaposto e
`persistent_session_id: null` → ogni run ripartiva in una sandbox cloud
NUOVA e VUOTA, senza /root/progetto-canva/immaginia e senza accesso
GitHub abilitato → "GitHub access to this repository is not enabled for
this session". Le 3 run (18/7 16:38, 19/7 00:38, 19/7 08:38) sono tutte
fallite allo stesso modo. Il SITO era sempre online: il difetto era solo
del task, non del deploy.
COME RICREARLO BENE (quando Marco vorrà il presidio autonomo): NON creare
il task da una sandbox effimera. Opzioni: (a) crearlo DA DENTRO la
sessione Cowork dove il repo vive (così ogni fire riatterra nella stessa
sessione persistente con repo+CONTINUA+ROADMAP); (b) crearlo da una
sessione con IL REPO GITHUB COLLEGATO e mettere come primo passo del
prompt `git clone` + lettura CONTINUA.md (la memoria vive nel repo);
(c) task LOCALE sull'app desktop, dove i file ci sono sempre.
Regola di sempre: M2 resta bloccata: SOLO Marco (chiavi/DNS).

## Fatto (18/7, nona sessione) — Preferiti (Fase 2b) + colonna cestino pronta
Migrazione one-shot ESEGUITA in prod (18/7, rotta rimossa): project.starred
(bool default false) + project.deletedAt (timestamp NULL — pronta per il
CESTINO, prossimo task: soft-delete al posto della DELETE, tab/vista
Cestino con ripristino, svuota dopo 30gg). Preferiti live: chip "Preferiti"
nella riga filtri (ambra), stella al hover sulle card (sempre visibile se
attiva), param starred=1 nella lista, patch {starred}. Test 4/4 + 5/5 +
11/11. PROSSIMO: cestino (deletedAt c'è GIÀ), poi selezione multipla,
filtro formato, pagina Modelli, menu destro V2.

## Fatto (18/7, decima sessione) — CESTINO (Fase 2b completata sul grosso)
Soft-delete live: "Elimina" nei tab normali = sposta nel cestino
(POST /:id/trash, deletedAt=now, toast, NIENTE conferma perché reversibile);
tab "Cestino" (terzo tab) con Ripristina (POST /:id/restore) ed "Elimina
per sempre" (DELETE con conferma). Lista: trash=1 → deletedAt NOT NULL;
liste normali escludono i cestinati (isNull). Test 6/6 + cartelle 5/5.
RESTANO della Fase 2: selezione multipla, filtro formato automatico,
pagina Modelli navigabile. Poi menu destro V2 → Fase 3 → Fase 4.
NOTA: svuotamento automatico cestino dopo 30gg = task futuro (cron/rotta).

## Fatto (18/7, undicesima) — Filtro per tipo automatico (Fase 2b)
Select "Tutti i tipi / Post / Storia / Presentazione / A4 / Locandina /
Copertina" accanto all'ordinamento: filtra col projectKind dedotto dal
formato (client-side sulle pagine caricate, come la ricerca). Canva NON
ce l'ha automatico. Test 4/4 + cartelle 5/5. DELLA FASE 2 RESTANO:
selezione multipla con azioni in blocco, pagina Modelli navigabile.
Poi: menu destro V2 → Fase 3 → Fase 4 (Gomma Magica MI-GAN).
Il trigger ogni-8-ore resta come backstop (trig_01WL1Ko2W9pzXMgg4WYTmZpH).

## Richieste di Marco (18/7) — APPUNTATE SUBITO, in ordine suo
1. **Ritaglio shapes + immagini**: il crop IMMAGINI esiste già (utils/crop
   CropController, #59). DA FARE: crop/maschera anche per le SHAPE
   (clipPath rettangolare regolabile) e verificare che il crop immagini
   sia raggiungibile/ovvio in toolbar. → Fase 3.
2. **GRADIENTI per tutto** (testi, shape, simboli): pannello nel
   fill-color sidebar — 12+ preset a 2 colori + colori custom + angolo,
   via fabric.Gradient (attenzione al vecchio fix getActiveFillColor).
   Serializzazione nativa fabric. → PROSSIMO GROSSO, Fase 3.
3. **Ricerca nelle shape** → FATTA 18/7 (vedi sotto).
4. **DB di shape gratuito**: usare react-icons GIÀ INSTALLATO come
   database (migliaia di icone MIT: Tabler tb/, Bootstrap bs/, Feather
   fi/, Heroicons hi2/, Lucide lu/ — SOLO set MIT/Apache, NO Game Icons
   CC-BY senza attribuzione). Libreria ricercabile nel pannello Shapes,
   render col flusso esistente renderToStaticMarkup→addSvgShape. → Fase 3,
   subito dopo i gradienti.
5. **Livelli: spostamento manuale** → FATTO 18/7 frecce ↑↓ (vedi sotto).
   V2: drag & drop vero.

## Fatto (18/7, dodicesima) — Ricerca nelle shape (richiesta 3 di Marco)
Campo ricerca in cima al pannello Shapes: filtra catalogo (per id),
linee (id + parole "linea/freccia"), 48 icone (ICON_LABELS EN+IT nello
stesso ordine di ICONS). Durante la ricerca le forme base si nascondono.
Test 5/5 + raffinamento filtro linee 2/2 + regressione 13/13.
NOTA richiesta 5: le frecce ↑↓ nei Livelli ESISTONO GIÀ (righe 226-236
layers-sidebar) — detto a Marco. RESTANO delle 5 richieste: (1) crop
shapes, (2) GRADIENTI (prossimo grosso), (4) DB shape da react-icons.

## Fatto (18/7, tredicesima) — FIX generatore immagini + rinomina ovunque
1. **FIX "Generation failed" (segnalato da Marco col sito live)**: FLUX.1-
   schnell NON è più su hf-inference (verificato via HF MCP: modello ora
   gated, provider live = nscale/fal-ai/together/replicate/wavespeed).
   Endpoint riscritto con @huggingface/inference (InferenceClient,
   provider "auto", steps 4) + maxDuration=60 sulla route + l'errore VERO
   arriva nel toast ("ai.error — <msg>"). SE FALLISCE ANCORA sul live:
   quasi certamente il token HF di Marco non ha il permesso "Inference
   Providers" (hf.co/settings/tokens → spuntare) o niente crediti — dirgli
   di controllare lì. Il messaggio nel toast ora lo dice.
2. **Rinomina progetti CLICCANDO SUL NOME** dalla card/lista (input inline,
   Invio salva, Esc annulla) — richiesta Marco.
3. **Rinomina cartella**: matita sulla chip attiva → dialog → PATCH
   /api/folders/:id (rotta già esistente, ora con UI + hook
   useRenameFolder). GOTCHA test: la chip attiva ora ha DUE role=button
   (matita+cestino) → nei test usare [aria-label="Delete folder"].
   Test 4/4 + cartelle 5/5. Build ok.

## Fatto (18/7, quattordicesima) — Decori FUSI dentro Shapes (richiesta Marco)
Rail "Decor" rimosso; i 29 decori sono una sezione del pannello Shapes
(data-testid="decor-section", flat grid, ricerca integrata con parole
IT/EN per categoria: onda/wave, coriandoli, nastro/badge, schizzo, angolo).
decor-sidebar.tsx ELIMINATO; "decor" tolto da ActiveTool. Il vecchio
/tmp/test_decor.js è superato dal nuovo test inline (6/6) — se serve
rifarlo, aprire Shapes, non più il rail Decor. Test 6/6. Build ok.

## Fatto (18/7, quindicesima) — GRADIENTI (richiesta 2 di Marco)
applyGradientFill(colors[], angleDeg) in use-editor: fabric.Gradient
lineare, gradientUnits "percentage" (coords da angolo attorno a 0.5,0.5)
→ vale per testi/forme/simboli e si serializza nativa nel JSON.
UI nel pannello Colore (fill-color-sidebar): 12 preset, 2 colori custom,
slider angolo (step 15°), bottone Applica; tinta unita dal picker sopra
riporta a fill stringa. data-testid: gradient-section/-preset-N/-angle/
-apply; toolbar-fill sul chip colore. Test 6/6 + regressione 13/13.
NOTA PPTX: testi con gradiente vengono rasterizzati (già gestito da
isEditableText). RESTANO delle 5 richieste: DB shape react-icons, crop
shape. Poi: selezione multipla, pagina Modelli, menu destro V2.

## Fatto (18/7, sedicesima) — DB DI SHAPE: libreria Tabler (richiesta 4)
Cercando nel pannello Shapes (≥2 lettere) appare la sezione "Libreria":
~4.600 icone Tabler (MIT) via import("react-icons/tb") DINAMICO — chunk
async da 2.7MB caricato solo alla prima ricerca, max 48 risultati, click
= icona sul foglio (flusso addIcon esistente).
GOTCHA BUNDLE IMPORTANTE: toolbar e floating-toolbar importavano
STATICAMENTE TbColorFilter da react-icons/tb → il chunk Tabler finiva
SINCRONO (+300KB sull'editor, 755kB!). Fix: alias lucide
(SlidersHorizontal as TbColorFilter) → editor tornato a 458kB e Tabler
async (verificato in app-build-manifest). REGOLA: mai import statici da
react-icons/tb — solo il dynamic import della libreria.
Test 4/4 + re-check post-swap. RESTA delle 5 richieste: crop shape.

## Fatto (18/7, diciassettesima) — RITAGLIO SHAPE (richiesta 1: TUTTE E 5 FATTE)
Tasto destro su una forma → "Ritaglia forma": overlay tratteggiato viola
regolabile (lockRotation), INVIO applica, ESC annulla. Il clipPath è in
COORDINATE OGGETTO (invertTransform di calcTransformMatrix + transformPoint
→ origine centro) quindi il ritaglio SEGUE la forma quando la sposti/scali.
"Rimuovi ritaglio" nel menu quando clipPath presente. Overlay
excludeFromExport, stato su canvas.__shapeCrop. Serializza nativo.
Test 7/7 + menu contestuale 8/8. LE 5 RICHIESTE DI MARCO (18/7) SONO
TUTTE CONSEGNATE: crop ✓ gradienti ✓ ricerca ✓ DB shape ✓ livelli ✓.
Prossimi: selezione multipla, pagina Modelli, menu destro V2 (copia stile,
applica colori, allinea, link, alt), poi Fase 3/4.

## Fatto (18/7, diciottesima) — Menu destro V2: Copia/Incolla stile + Allinea
copyStyle/pasteStyle in use-editor (clipboard su window.__immStyleClipboard):
fill anche GRADIENTE (round-trip via toObject→new fabric.Gradient), stroke,
strokeWidth, dash, opacity + tipografia completa (solo verso testi).
Menu destro: righe "Copia stile"/"Incolla stile" + blocco "Allinea alla
pagina" con 6 bottoni (alignObjects già esistente #56). Test 3/3 + menu
8/8. DEL MENU V2 RESTANO: Applica colori alle pagine, Link, Alt text,
Informazioni. POI: selezione multipla dashboard, pagina Modelli navigabile.

## Fatto (18/7, diciannovesima) — Generatore immagini: ripiego GRATUITO
Il toast col mio fix ha rivelato la causa vera (screenshot Marco):
"You have depleted your monthly included credits" → crediti Inference
Providers del token HF ESAURITI (non è un bug). Regola "solo AI gratuite"
→ aggiunto fallback: fluxViaSpace() in ai.ts — Space ufficiale
black-forest-labs-flux-1-schnell.hf.space via API Gradio
(/gradio_api/call/infer POST → event_id → SSE → url file → base64),
autenticato col token (quota ZeroGPU gratuita, SEPARATA dai crediti).
Catena: InferenceClient → Space → errore vero nel toast.
NOTA: anonimo dal sandbox = 403 (ZeroGPU vuole auth) → NON testabile qui
senza token; DA VALIDARE SUL LIVE. Se anche lo Space desse quota-finita,
opzioni: aspettare reset mensile crediti, o Marco valuta HF PRO (~9$/mese,
20x crediti) — sua scelta, non nostra spesa di default.

## Fatto (18/7, ventesima) — SELEZIONE MULTIPLA dashboard (Fase 2)
Bottone "Seleziona" nei controlli → modalità selezione: clic sulle card
= spunta (ring viola + badge ✓), barra bulk sotto i chip con azioni per
tab: Attivi = Stella/Archivia/Sposta in cartella(menu)/Cestino ·
Archiviati = Ripristina · Cestino = Ripristina. Tutto DENTRO
projects-view (bulk() itera i callback per-id esistenti: parent e dev
preview INVARIATI). Test 5/5 + cartelle 5/5. DELLA FASE 2 RESTA SOLO:
pagina Modelli navigabile. Poi menu V2 code minori e Fase 3.

## Fatto (18/7, ventunesima) — LIVELLI: trascinamento drag & drop (Marco aveva ragione)
Marco aveva chiesto il TRASCINAMENTO, non solo le frecce. Fatto con HTML5
DnD nativo in layers-sidebar: righe draggable, drop su una riga = il
livello prende il suo posto (canvas.moveTo sull'indice del target — la
matematica funziona simmetrica in su e in giù), feedback visivo (riga
trascinata opaca, target con ring viola), object:modified per lo storico
→ UNDO ripristina l'ordine (testato). Frecce ↑↓ restano come alternativa.
Test 4/4. Build ok.

## Fatto (18/7, ventiduesima) — RAGGRUPPA dal tasto destro (IMPORTANTE di Marco)
1. FIX: il tasto destro su un membro di una selezione multipla la
   SCIOGLIEVA (setActiveObject del singolo) → ora se il target è dentro
   l'activeSelection la selezione resta viva.
2. Menu destro: "Raggruppa" (Ctrl+G) quando la selezione è multipla,
   "Separa gruppo" quando è un gruppo (esclusi styled-line). Usa
   groupSelection/ungroupSelection esistenti (#60). Test 5/5 + menu 8/8.

## Fatto (18/7, ventitreesima) — aa / Aa accanto ad AA (richiesta Marco)
Riga di 3 bottoni nel pannello Testo (properties-panel, sezione tipografia):
AA maiuscolo (toggleUppercase esistente) · aa minuscolo · Aa Iniziali
Maiuscole (changeTextCase("lower"|"title") in use-editor; title = ogni
parola). Test 4/4. Build ok.

## DA FARE PRIORITARIO (richiesta Marco 18/7) — CONTROLLO ORTOGRAFICO
"Dovrebbe segnalare l'errore ortografico" (es. "ocn" → "con").
PIANO TECNICO (prossima sessione, ~mezza giornata fatta bene):
- Dizionari: nspell (MIT) + dictionary-it e dictionary-en (Hunspell,
  licenze libere) caricati LAZY come la libreria Tabler (import dinamico,
  chunk separato ~1-2MB, cache in memoria).
- Rilevazione: alla modifica testo (evento text:changed + uscita editing)
  tokenizza parole (regex unicode \p{L}+), controlla nella lingua della UI
  (+ fallback altra lingua: bilingue IT/EN).
- Segnalazione: per-char styles di fabric Textbox → underline rosso sulle
  parole errate ({underline:true, fill? no: underlineColor non esiste →
  usare textDecoration underline + colore? fabric 5: styles {underline:true}
  è monocolore col testo → alternativa: DISEGNARE la sottolineatura
  ondulata in after:render sopra i bounding box delle parole errate
  (getSelectionStartFromPointer/measureLine per coordinate) — più fedele
  stile Canva/Word e non tocca gli styles).
- UI: toggle "Controllo ortografia" in Impostazioni (default ON) +
  suggerimenti nel menu destro sulla parola (nspell.suggest, top 3).
- Test: parola errata → segno rosso; correzione → segno sparisce;
  suggerimento dal menu destro sostituisce la parola.

## Fatto (18/7, ventiquattresima) — Menu destro: posizionamento intelligente (UX!)
Marco (screenshot): il menu in basso finiva TAGLIATO fuori schermo.
Fix in editor-context-menu: useLayoutEffect misura il menu VERO →
se non entra sotto si APRE VERSO L'ALTO (flip), poi clamp al viewport,
e comunque max-h-[100vh-16px] + overflow-y-auto (scorre se più alto
dello schermo). Test: schermo 700px, clic destro in fondo → menu
interamente visibile (top 8, bottom 468). Menu regression 8/8.

## Fatto (18/7, venticinquesima) — IMMAGINE DENTRO QUALSIASI SHAPE (Marco)
fillShapeWithImage(url) / clearShapeImageFill in use-editor: stesso
pattern cover-fit delle cornici #76 (fabric.Pattern + patternTransform,
serializza nativo) ma su QUALSIASI forma; il colore precedente si
conserva in __prevFill e torna alla rimozione. Menu destro: "Riempi con
immagine…" (file picker nativo) + "Rimuovi immagine di riempimento"
quando il fill è un pattern. Test 5/5 + menu 8/8 + feature 13/13.

## Fatto (18/7, ventiseiesima) — Pan immagine nella shape + paste da Canva + menu XL
1. **Sposta immagine nella forma**: startImageShift/endImageShift — modalità
   pan (drag muove patternTransform tx/ty, CLAMP anti-buchi, forma bloccata
   con lockMovement, Invio/Esc esce). Voce menu "Sposta immagine nella
   forma" quando il fill è pattern. Stato su canvas.__patShift.
2. **Paste da Canva/esterno**: c'era GIÀ un listener paste in editor.tsx
   (immagine/interno/testo) — il mio doppione creava DUE immagini a
   incollata: RIMOSSO il duplicato. AGGIUNTO al listener originale il
   fallback text/html → estrae <img src> (non blob:) e lo aggiunge: è
   il formato con cui Canva mette gli elementi negli appunti. LIMITE
   ONESTO: da Canva arrivano come IMMAGINE (bitmap), non come oggetti
   modificabili — il loro formato interno è proprietario.
3. **Menu destro formato Canva** (screenshot Marco "guarda come sono
   grandi"): 292px, righe h-11 (44px), testo 15px, icone 18px, radius 2xl.
   Test: 3/3 paste + 5/5 pan + metrics 292/44/15px + menu 8/8.

## Fatto (18/7, ventisettesima) — FIX "shapes collegati" (bug segnalato da Marco)
La modalità pan restava VIVA se non premevi Invio → ogni drag successivo
(anche su forme nuove) muoveva ancora l'immagine della prima. Fix:
1. onDown panna SOLO se premi sulla forma in modalità; clic altrove = end().
2. Auto-chiusura su selection:updated/cleared e object:added/removed
   (niente listener fantasma). end() idempotente.
Test 5/5: nuova shape → modalità morta, rettangolo libero, pattern della
stella fermo, lock rilasciato, clic-fuori chiude.

## Fatto (18/7, ventottesima) — Paste multi-riga intelligente + VERITÀ su Canva
Marco ha incollato un PROGETTO INTERO da Canva → arrivava un blob di testo
(Canva non espone il layout negli appunti: formato proprietario, SOLO
text/plain + a volte bitmap — NESSUNO può ricostruirlo, non è un nostro
limite). Migliorie:
1. Paste multi-riga (3-14 righe): OGNI riga → textbox SEPARATO impilato
   (prima riga 54px, resto 34px) → ricomponibile. Riga singola invariata.
2. VIE GIUSTE per migrare da Canva (dette a Marco): (a) selezione →
   "Scarica la selezione" PNG → incolla da noi (arriva nitida);
   (b) progetto intero → Scarica PDF → File → Apri PDF (#28).
Test 4/4. Build ok.

## Nota (18/7) — Livelli Magici: dove sono + cartello nel hub AI
Marco: "ti avevo ordinato i livelli magici, dove sono?" → V1 ESISTE dal
16/7: bottone "Livelli Magici" nel PANNELLO DI DESTRA quando è selezionata
un'IMMAGINE intera (properties-panel ~801, onMagicLayers: OCR → testi in
livelli modificabili + sfondo ricostruito). Discoverability scarsa →
aggiunta voce-cartello nel hub AI (con toast guida se manca l'immagine).
Ricordare: dipende da CDN (tesseract) → funziona sul LIVE, non in sandbox.
V2 (oggetti, SlimSAM) = Fase 4. Test 3/3.

## Fatto (18/7, ventinovesima) — OCR SENZA CDN + "Apri SVG come livelli" + tasto IMPORTA + anti-"Save failed"
Batch d'emergenza su 4 segnalazioni di Marco (Magic Layers "non funziona",
"anche OCR non funziona", "trova la soluzione per copiare i livelli da
canva", screenshot "Failed to save the project" + "ricordati che possiamo
esportare i pdf e gli svg" + "Ci vuole il tasto import").
1. **OCR AUTOSUFFICIENTE, ZERO CDN** (causa radice dei fallimenti: import
   della libreria da jsdelivr + core da CDN → fragile/bloccato):
   - tesseract.js ora è dipendenza npm (v7), chunk LAZY del bundle
     (verificato: NON nel bundle sync dell'editor, rimasto 462kB);
   - worker + core WASM self-hostati in public/tesseract/ (44MB);
   - dizionari ita+eng self-hostati in public/tesseract/lang/ (4.5MB,
     variante best_int dai pacchetti ufficiali @tesseract.js-data/*);
   - nuovo src/lib/ocr-engine.ts: getOcrWorker() singleton RIUSATO tra
     chiamate (niente terminate → seconda OCR molto più veloce), retry
     possibile se il boot fallisce, errori ESPLICITI fino al toast.
   - magic-layers.ts e properties-panel (OCR #26) usano il motore comune.
   - PROVA REGINA in sandbox (che NON ha internet verso CDN): OCR di
     "CIAO MONDO 2026" riuscito OFFLINE in 8.9s. Ora funziona OVUNQUE.
2. **"Apri SVG (come livelli)"** — importSvgAsLayers() in use-editor
   (fabric.loadSVGFromString → ogni elemento = oggetto separato,
   riposizionati sul foglio). È LA via per portare dentro i progetti
   Canva conservando i livelli: Canva → Condividi → Scarica → SVG →
   da noi Importa → "Apri SVG (come livelli)". Testato anche un path
   con ARCHI (trappola segnalata nell'issue LVGL#8426: fabric li regge).
3. **Tasto IMPORTA sempre visibile** in navbar accanto a "Nuovo"
   (richiesta Marco 18/7): menu con SVG-come-livelli / PDF / JSON.
   Le stesse voci restano anche nel menu File. data-testid navbar-import.
4. **Anti-"Save failed"**: le immagini incollate come data:URL giganti
   sforavano il limite ~4.5MB del body su Vercel → salvataggio rotto.
   Ora shrinkDataUrl() in editor.tsx: max lato 1600px, PNG resta PNG
   (trasparenza), JPEG 0.85 se ancora >2MB. Test: 9.71MB → 1.98MB.
   Workaround per progetti GIÀ rotti: cancellare l'immagine gigante
   incollata (o reincollarla dopo questo deploy). Fix definitivo futuro:
   upload su storage (UploadThing/R2) invece di data:URL nel JSON.
Test playwright 11/11 (SVG 4 livelli separati e posizioni distinte, SVG
invalido→0 senza crash, shrink 1600px, piccola intoccata, OCR offline,
tasto Importa + voci menu). Build ok (editor 462kB, tesseract lazy).
Ricerca licenze sui 4 link di Marco: unplugin-svg-transformer MIT (idea:
build-time, non ci serve runtime), oh-vue-icons MIT (i pack icone li
abbiamo già via react-icons → follow-up: aggiungere set Bs/Fa/Md alla
libreria lazy come i Tabler), svg-tweak SENZA licenza (solo ispirazione),
lvgl#8426 = lezione tecnica sugli archi SVG (coperta dal nostro test).

## Fatto (18/7, trentesima) — EMERGENZA "Application error" + progetto avvelenato RISANATO
Marco: screenshot pagina bianca "Application error: a client-side
exception" sul progetto 3f0a07bd. INDAGINE (rotta diagnostica one-shot,
pattern collaudato): nel DB il progetto aveva **width=0, height=0** e
json envelope con UNA pagina VUOTA (senza workspace "clip").
CAUSA RADICE (use-history.ts): `workspace?.width || 0` — se al momento
di un autosave il foglio non è sul canvas (stato transitorio/anomalo),
partiva un PATCH con 0×0 e canvas svuotato → DB avvelenato → al load
`findScaleToFit(undefined)` → eccezione → editor morto per sempre.
DIFESA SU 4 LIVELLI (tutti testati, 5/5):
1. use-history: senza workspace valido il PATCH NON parte (paracadute) —
   blocca sia le dimensioni 0×0 sia la sovrascrittura col canvas vuoto;
2. use-auto-resize: guardie PRIMA di findScaleToFit (workspace mancante/
   0×0, scale non finita) — l'editor non muore mai per lo zoom;
3. ensureWorkspace() in utils/pages: ricrea il foglio se il json caricato
   non ce l'ha — usato da load iniziale, Apri JSON, cambio pagina
   (auto-riparazione anche dei progetti già rotti);
4. API projects: PATCH ignora width/height <10; POST normalizza a 900×1200.
+ Progetto di Marco RISANATO nel DB via ?fix=1 (era 0×0 → 900×1200);
  il CONTENUTO però era già stato sovrascritto dal salvataggio velenoso
  (irrecuperabile — il paste gigante non era mai stato salvato per il
  limite 4.5MB, e questo bug ha poi svuotato anche lo stato precedente).
+ Barriere d'errore globali: src/app/error.tsx + global-error.tsx —
  mai più pagina bianca inglese; ChunkLoadError (scheda vecchia dopo un
  deploy) → auto-ricarica 1 volta/30s; altrimenti pagina di cortesia
  IT/EN con Ricarica/Dashboard + digest.
+ Rotta diagnostica RIMOSSA (one-shot completato, commit B).
LEZIONE TEST: mai page.route con fulfill sulle GET di /demo (destabilizza
il mount e produce falsi crash) — intercettare SOLO i PATCH.
NOTA: Marco ha mandato anche lo screenshot di un fallimento CI su
MarcoDeliaBot/knowledge-os ("agente di prova / pipistrello", 2 annotazioni)
— repo PRIVATO fuori dallo scope GitHub di questa sessione (403, nessun
add_repo disponibile): serve una sessione aperta su quel repo o il log
incollato da Marco.

## Fatto (18/7, trentunesima) — STUDIO VIDEO V1 + categorie Elementi + risposte "dove sta X?"
Marco: "Dove sta la roadmap? / la parte Video (OpenCut)? / il coding
(open-design)? / il sito web? / Dentro elementi metti le categorie".
1. ROADMAP.md consegnata come file in chat (vive nel repo, sempre lì).
2. **STUDIO VIDEO V1 — COSTRUITO E LIVE** (/video, pubblica + card
   "Video" nella hero dashboard): taglio -c copy (istantaneo, zero
   perdita), estrazione audio (m4a per mp4/mov, ogg per webm/mkv —
   l'output segue SEMPRE il contenitore dell'input), cattura fotogramma
   PNG. ffmpeg.wasm self-hostato in /public/ffmpeg (31MB, zero CDN).
   GOTCHA RISOLTO: il worker bundlato da webpack trasforma import(coreURL)
   in require → "Cannot find module" → load() con classWorkerURL che
   punta a /ffmpeg/worker.js NATIVO (worker.js+const.js+errors.js copiati
   da @ffmpeg/ffmpeg/dist/esm accanto al core). Elaborazione 100% locale
   (privacy = punto di forza vs Canva). V2 = timeline OpenCut (MIT).
   GOTCHA TEST: chromium headless NON decodifica H.264/AAC → test con
   webm VP8/Vorbis. ESLint: mai chiamare "useX" una funzione normale.
3. **Categorie negli Elementi**: chip bar Tutte/Forme/Linee/Icone/
   Decori/Grafici/Tabelle (stato cat + show(), sezioni condizionali).
4. open-design VERIFICATO: **Apache 2.0 ✓** ma app Electron+Express →
   porting selettivo (piano in ROADMAP: Code, Siti, HyperFrames).
Test 10/10 (trim 2→5s su webm 6s = 0.10MB, audio.ogg, frame.png, chip
bar + filtri categoria + ritorno a Tutte). Build ok.

## Fatto (18/7, trentaduesima) — ELEMENTI V2 stile Canva + OCR/Magic Layers "se la vedi, la legge"
Marco (screenshot Canva): pannello rinominato ELEMENTI con dentro TUTTO
a gruppi; ordine ricerca → usati di recente → consigliati → categorie;
scritte più grandi (ora regola vincolante #6). Poi di nuovo "OCR non
funziona / Magic layer non funziona" (screenshot live: messaggio generico
VECCHIO senza dettaglio → la sua scheda esegue chunk pre-deploy; il
dettaglio errore c'è dal commit cf1ce30 → serve Ctrl+Shift+R).
1. **Elementi V2** (shape-sidebar riscritta): home = Usati di recente
   (localStorage imm-recent-elements, max 10, tile con anteprima vera) +
   Consigliati per te (5 forme base + 2 badge + 2 adesivi) + 8 card
   categoria colorate (Forme, Linee e frecce, Icone, Decori, ADESIVI,
   CORNICI, Grafici, Tabelle) con vista dentro/Indietro. Adesivi (101 MIT)
   e Cornici ora vivono ANCHE dentro Elementi (rail dedicate intatte).
   Ricerca trasversale: ora include pure gli adesivi. rail.shapes +
   shapes.title → "Elementi"/"Elements". Titoli 14.5px semibold,
   etichette 13px (regola #6 applicata).
2. **OCR + Magic Layers a prova di CORS** (causa live probabile per
   immagini remote utfs.io): nuova rasterizeElement() in ocr-engine —
   i pixel arrivano dall'elemento <img> GIÀ decodificato da fabric
   (caricato crossOrigin anonymous), MAI più fetch di rete dal worker.
   decomposeFlatImage accetta l'elemento (rasterizzato a taglia naturale:
   le coordinate blocchi devono combaciare 1:1 con lo sfondo); fallback
   URL se canvas tainted. Catch OCR ora mostra l'errore VERO come i
   Livelli Magici. testid ocr-action/magic-layers-action/ocr-msg/lm-msg.
3. E2E VERO dai BOTTONI (prima volta): immagine con scritte → click
   "Extract text (OCR)" → casella "BUONGIORNO ROMA VIA VENETO 108" ✓;
   click "Magic Layers" → 1 blocco in livello modificabile + sfondo
   ricostruito ✓. Tutto OFFLINE. Test 12/12, build ok.
NOTA per Marco se dopo Ctrl+Shift+R fallisse ANCORA: ora il messaggio
include il dettaglio vero dopo il trattino — farselo mandare.

## Fatto (18/7, trentatreesima) — CONTROLLO ORTOGRAFICO (la priorità dichiarata) ✅
«Dovrebbe segnalare l'errore ortografico» ("ocn"→"con") — CONSEGNATO:
1. **Motore** (src/lib/spell-engine.ts, chunk lazy — editor 465kB, nspell
   NON nel bundle sync): bilingue IT/EN, dizionari SELF-HOSTATI in
   /public/dict (pattern zero-CDN). COLPO DI SCENA LICENZE: dictionary-it
   è GPL-3.0 → SCARTATO (regola #2). Italiano = an-array-of-italian-words
   (MIT, 123.620 parole ORDINATE PER FREQUENZA) in una Map parola→rango;
   inglese = Hunspell vero via nspell (MIT) + dictionary-en (MIT+BSD).
   LICENSE.md di provenienza in public/dict.
2. **Suggerimenti fatti in casa** (niente hunspell IT): varianti a
   distanza-di-modifica 1 (cancellazioni/scambi/sostituzioni/inserzioni
   con alfabeto accentato) filtrate sulla Map + punteggio: stessa
   iniziale >> frequenza (il rango nella lista!) >> lunghezza vicina.
   Così "Qusto"→"Questo" (batte Quito), "helo"→"hello" (batte elo),
   "ocn"→"con".
3. **Onda rossa stile Canva/Word**: disegnata in after:render sopra i
   char-bounds (mapping offset→riga visiva via get2DCursorLocation,
   grapheme-safe; parole a capo: segnata la prima riga). GOTCHA RISOLTO
   (probe pixel): spessore/ampiezza vanno DIVISI per la scala schermo
   (zoom×scala oggetto), altrimenti a zoom 0.4 l'onda è sub-pixel →
   invisibile. Ora costante su schermo a ogni zoom.
4. **Correzioni nel menu destro**: sezione "Ortografia" (righe rosa
   "parola → suggerimento", max 3, testid ctx-spell-fix) → clic =
   sostituzione con offset precisi + rescan + object:modified (autosave).
5. Scansione: al load, su text:changed/object:added/object:modified
   (debounce 350ms); salta sigle MAIUSCOLE ≤6, parole con cifre, <2
   lettere; max 60 segnalazioni per oggetto.
Test 10/10 (refusi IT trovati, frase pulita zero flag, EN helo/wrld,
PIXEL ROSSI verificati sul canvas, menu con "Qusto → Questo", clic
sostituisce, capitalizzazione conservata). tsc/build ok.
GOTCHA TS: target es5 → niente \p{L} nei regex (classe Latin-1 esplicita)
· nspell senza tipi → src/types/nspell.d.ts.
Follow-up registrati: toggle on/off in Impostazioni · "Ignora parola"
(dizionario utente in localStorage) · lingue extra.

## Fatto (18/7, trentaquattresima) — FASE 3 POLISH + libreria icone 10.000+
Richiesta Marco: "procedi con Fase 3 polish + pack icone extra".
1. **Skeleton di rotta**: src/app/editor/[projectId]/loading.tsx (sagoma
   completa navbar+rail+canvas+pannello, solo CSS) e (dashboard)/dashboard/
   loading.tsx (hero+filtri+griglia pulse) — mai più schermo bianco.
2. **Empty state DISEGNATI** (projects-view): scena per contesto (🔍 ricerca
   / ⭐ preferiti / 📂 cartella / 📦 archivio / 🗑️ cestino / 🎨+✨ nessun
   progetto), testi 16px/13.5px, descrizioni dedicate (ricerca, cestino
   "30 giorni") e CTA "Crea il tuo primo progetto" (scroll all'hero).
   testid dash-empty / dash-empty-cta.
3. **Tooltip con scorciatoie**: Annulla · Ctrl+Z, Ripeti · Ctrl+Y,
   Duplica · Ctrl+C, Ctrl+V, Elimina · Canc (Hint esistenti, label estese).
   NOTA: i bottoni disabled non mostrano tooltip (radix) — nei test va
   prima abilitato l'undo creando un oggetto.
4. **Libreria icone ×3**: Tabler + BOOTSTRAP + MATERIAL (~10.000+ icone
   MIT) via Promise.all di import() — chunk separati, cap 48 risultati.
   Etichetta "Libreria (10.000+ icone)".
🚨 **REGRESSIONE PRESA IN TEMPO**: editor 465→752kB! Causa: react-icons/bs
importato STATICAMENTE (BsCloudCheck/BsPentagonFill/BsBorderWidth) e ora
anche DINAMICAMENTE → webpack fonde il modulo INTERO nel bundle sync.
REGOLA ESTESA: un pacchetto caricato con import() NON deve avere NESSUN
import statico altrove (vale per react-icons/tb, bs, md). Bonifica:
Bs→lucide (Cloud/CloudOff in navbar, Pentagon/Hexagon in Elementi,
AlignJustify in toolbar) → editor di nuovo 464kB. Il check sul manifest
coi NOMI file non basta (nomi hashati): guardare il PESO della route.
Test 6/6 polish (empty 🔍, tooltip Ctrl+Z, 'bootstrap' 5 hit = pack Bs
caricato, 'alarm' 27 hit multi-pack, icona→foglio) + regressione Elementi
12/12 OK. Build ok.

## Fatto (18/7, trentacinquesima) — GOMMA MAGICA VERA + barra personalizzabile + QR in Elementi + SMTP di casa
1. **#23 GOMMA MAGICA VERA (Fase 4)** — da guscio con API esterna mai
   configurata (paywall PRO) a strumento LOCALE funzionante:
   - nuovo src/lib/inpaint.ts: inpainting per diffusione su MASCHERA
     ARBITRARIA (seme per interpolazione riga-per-riga dai bordi sani +
     Gauss-Seidel 96 iterazioni alternate, bbox+padding). Generalizza il
     motore dei Livelli Magici dai rettangoli ai tratti liberi del
     pennello. Gratis, istantaneo, 100% privato (zero upload).
   - sidebar ricablata: via useMagicEraser/paywall/badge PRO (ora badge
     GRATIS), l'immagine viene sostituita SUL POSTO con setSrc (posizione/
     scala intatte) + object:modified → autosave. Tooltip "· Pro" rimosso.
   - V2 registrata: MI-GAN onnx (MIT) per texture complesse, stessa firma
     — NOTA: il modello non è scaricabile dalla sandbox (niente
     curl/python per URL; npm/pip ok ma il modello non è pacchettizzato):
     servirà o runtime-fetch da HF sul live o commit del file da Marco.
   - TEST PIXEL: intruso rosso su sfumatura → pennellato → centro
     ricostruito rgb(228,234,254) ≈ sfumatura, angoli intatti. 
   - GOTCHA: nel nostro lucide `Wand2` renderizza classe
     `lucide-wand-sparkles` (alias) — i selettori nei test devono usarla.
2. **Barra laterale personalizzabile (richiesta Marco)**: hook
   use-rail-prefs (localStorage imm-rail-prefs + evento custom).
   DEFAULT: Adesivi, Cornici e QR NASCOSTI dalla barra (vivono dentro
   ELEMENTI). Impostazioni → sezione "Voci della barra laterale"
   (testid settings-rail) con 3 toggle per riaccenderli.
3. **QR dentro Elementi**: card "QR" in Sfoglia le categorie
   (cat-card-qr) → apre il pannello QR completo. Alla domanda di Marco
   ("è sbagliato spostarlo?"): no — il QR è un elemento da foglio, Canva
   fa lo stesso; la barra resta pulita.
4. **Email: SMTP DI CASA** (Marco: "il mail server lo abbiamo in casa →
   a che serve RESEND?"): send-email.ts riscritto SMTP-first con
   nodemailer (SMTP_HOST/SMTP_PORT/SMTP_USER/SMTP_PASS/EMAIL_FROM su
   Vercel; 465=SSL, 587=STARTTLS; consigliati SPF+DKIM sul dominio).
   Resend resta solo come fallback se mai configurato. RESEND_API_KEY
   NON più necessaria — aggiornare la tabella "mani di Marco".
Test 9/9. Build ok (editor 465kB). NOTA CHIARIMENTO per Marco: OCR e
Livelli Magici NON usano un LLM — è tesseract locale nel browser; la
qualità del modello di chat non c'entra nulla col loro funzionamento.

## Fatto (18/7, trentaseiesima) — LIVELLI MAGICI V2 (MAGIC GRAB) + MAGIC SWITCH (Fase 4)
1. **MAGIC GRAB (#76-V2)** — "Estrai come livello" nel pannello Gomma
   Magica (stessi tratti del pennello, magia opposta):
   - inpaint.ts: grabMasked() = crescita ANCORATA della selezione
     (BFS verso i colori vicini alla media dei tratti) + ritaglio
     trasparente con feather + buco richiuso con la diffusione.
   - DUE BUG DI CRESCITA trovati coi probe pixel: (a) confronto col
     pixel di provenienza → "cammina" sulle sfumature dolci e DILAGA
     (570×400!) → serve l'ÀNCORA globale; (b) media semplice dei semi
     inquinata dalle code del pennello che sbordano sullo sfondo (21% bg
     → àncora a metà → crescita ZERO) → MEDIA TRIMMATA (3 giri a soglia
     90/60/45 → aggancia il colore dominante). Con entrambi: scarabocchio
     su metà cerchio → cerchio intero estratto (146×114), sfondo escluso.
   - Posizionamento del ritaglio via transformPoint della bbox (angolo e
     scala dell'originale rispettati); nuovo livello selezionato e pronto
     da spostare; originale sostituito sul posto col buco ricostruito.
   - V3 registrata: SlimSAM onnx quando avremo il modello.
2. **MAGIC SWITCH (#47+#29)** — nel hub AI: nuovo formato + nuova lingua
   in un gesto. 6 preset formato + lingua facoltativa (IT/EN/ES/FR/DE);
   changeSizeMagic subito, poi ogni testo → /api/ai/translate
   (OpenRouter :free). Degradazione elegante: formato SEMPRE applicato;
   toast dedicati (tradotti n, parziale, non disponibile, nessun testo).
   In sandbox l'API è 401 → validato il percorso di errore; traduzione
   vera da provare sul live.
3. ROADMAP: sezione LINGUE UI (richiesta Marco): motore pronto, ordine
   europeo ES→FR→DE→PT→NL→PL→RO→EL→SV→CS + autodetect browser; un batch
   per lingua fatto bene.
Test 11/11 (grab pixel-proof completo + switch 2 giri). Build ok 466kB.
Hook dev: window.__inpaint (probe motore senza UI).

## Fatto (18/7, trentasettesima) — STILE IMMAGINE (ShadowImageView nostrano) + guida DNS
1. **Stile immagine** (ispirato a yingLanNull/ShadowImageView, Apache-2.0
   → idee riusabili, non codice Android): nuova sezione nel pannello destro
   quando è selezionata un'immagine (testid img-style, testi grandi):
   - **Angoli arrotondati** (slider 0-50%): clipPath Rect con rx/ry in
     spazio-oggetto → segue scala/rotazione e SI SERIALIZZA nativamente.
     Usa lo stesso slot clipPath delle cornici #61 (alternativi).
   - **Ombra**: 4 preset (Nessuna/Morbida/Colorata/Intensa) + slider
     Sfocatura(0-60)/Distanza(0-40) + color picker. La "Colorata" prende
     il COLORE DOMINANTE dell'immagine (media 10×10px, alpha esclusa) —
     è la firma di ShadowImageView. fabric.Shadow si serializza da solo.
   - Metodi use-editor: setImageRound/getImageRound, setImageShadow/
     getImageShadow, getImageDominantColor. AdjSlider ora accetta `max`.
   Test 12/12 (clipPath rx + serializzazione, ombra colorata=rosso dal
   dominante, morbida, custom blu via setter nativo, serializzazione,
   rimozione). Build ok (editor 467kB).
2. **Guida DNS immaginia.com** (docs/DNS-immaginia-com.md, consegnata a
   Marco): la domanda era "cosa metto nei DNS?". Risposta: NON cambiare i
   nameserver (romperebbe la posta Plesk) e NON toccare gli MX; aggiungere
   in Plesk solo A `@`→76.76.21.21 e CNAME `www`→(valore SPECIFICO del
   progetto che mostra Vercel, non più cname.vercel-dns.com). Dopo il
   verde: io aggiorno NEXTAUTH_URL, redirect OAuth, EMAIL_FROM.
3. **PaddleOCR in roadmap** (richiesta Marco): registrato come OCR V2
   (Apache-2.0) — modelli PP-OCRv4 convertiti in ONNX + onnxruntime-web,
   più accurato di tesseract ma più pesante; da valutare come motore
   opzionale "alta precisione" affiancato a quello attuale.

## Nota (18/7) — Analisi Upscayl + timm (richiesta Marco), verdetti licenze
- **Upscayl** (upscayl/upscayl): CODICE **AGPL-3.0** → solo ispirazione
  (regola #2). È un'app desktop Electron con Real-ESRGAN via ncnn/Vulkan
  (GPU nativa, non browser). MA il modello **Real-ESRGAN è BSD-3-Clause**
  (verificato su HF: Comfy-Org/Real-ESRGAN_repackaged, Acly, mlx-community)
  ed esiste in ONNX/TF.js (JoPmt/Real_Esrgan_x2_Onnx_Tflite_Tfjs) → percorso
  browser reale. In ROADMAP come UPSCALE V2 (migliore su foto del nostro
  Swin2SR #64). COLLEGATO: #64 carica ancora transformers.js da CDN jsdelivr
  → self-hostare (fragilità come OCR) — follow-up urgente registrato.
- **timm** (huggingface/pytorch-image-models): **Apache-2.0** ma libreria
  Python/PyTorch server-side per classificazione (100+ architetture). NON
  gira in browser/serverless → fuori runtime, nulla da rubare ora. Se
  servisse classificazione/tagging: inference ospitata su HF (stessi modelli
  già lì), non embedding di timm. Registrato come mattone futuro lato-server.
- Onestà > entusiasmo finto: a Marco ho detto chiaro cosa si può e cosa no,
  senza fingere di "rubare" codice inutilizzabile.

## Fatto (18/7, trentottesima) — LINGUE UI: SPAGNOLO + FRANCESE (partenza europea)
Richiesta Marco: "parti con le prime lingue europee (spagnolo + francese)".
- Creati src/lib/i18n/es.ts e fr.ts: specchi TIPIZZATI di en.ts, 663 chiavi
  ciascuno IDENTICHE (il tipo Record<TranslationKey,string> garantisce zero
  chiavi mancanti — tsc pulito). Tradotti con cura da madrelingua (delega a
  2 subagent paralleli, poi verifica): termini grafici standard
  (capa/calque, sombra/ombre, degradado/dégradé, plantilla/modèle…),
  segnaposto {n}/{max}/{pages} preservati (19 per lingua, combaciano).
- Motore index.ts: Lang ora "en"|"it"|"es"|"fr"; DICTS esteso; AUTODETECT
  migliorato — scorre navigator.languages e adotta la prima lingua nostra
  che il browser preferisce (prima solo it/en).
- Switch in Impostazioni: griglia 2×2 con bandiere 🇬🇧🇮🇹🇪🇸🇫🇷 (testi grandi).
- Test 6/6: switch ES (Elementos/Texto/Plantillas), FR (Éléments/Texte/
  Modèles), persistenza dopo reload, autodetect browser es-ES e fr-FR.
  Build ok (editor 467kB — i dizionari sono nel bundle condiviso, leggeri).
Prossime lingue in ordine roadmap: DE, PT, NL, PL, RO, EL, SV, CS — stesso
pattern (un file specchio a lingua). Nota: per l'arabo servirà anche RTL.

## Fatto (18/7, trentanovesima) — LINGUE UI: +Tedesco +Portoghese +Olandese +Polacco
Marco: "vai — tedesco + portoghese + olandese + polacco".
- Creati de.ts / pt.ts / nl.ts / pl.ts: specchi tipizzati di en.ts, 663
  chiavi ciascuno (tsc pulito, 19 segnaposto per lingua). Tradotti da
  madrelingua (4 subagent paralleli + verifica): terminologia grafica
  standard per lingua (Ebene/camada/laag/warstwa=livello, ecc.), plurali
  polacchi gestiti col count in coda dove serve, pt-PT neutro (leggibile
  anche in Brasile).
- index.ts: Lang ora 8 valori; DICTS + SUPPORTED estesi; autodetect già
  su navigator.languages copre tutte.
- Switch Impostazioni: 8 lingue con bandiere 🇬🇧🇮🇹🇪🇸🇫🇷🇩🇪🇵🇹🇳🇱🇵🇱 (griglia 2×4).
- Test 9/9: switch DE/PT/NL/PL + autodetect de-DE/pt-PT/nl-NL/pl-PL.
  Barre: DE Vorlagen/Bilder/Text/Elemente…, PT Modelos/Imagens…, NL
  Sjablonen/Afbeeldingen…, PL Szablony/Obrazy…. Build ok (editor 467kB).
IMMAGINIA ORA È A 8 LINGUE. Prossime in roadmap: Rumeno, Greco, Svedese,
Ceco — poi extra-UE (arabo: serve layout RTL). Stesso pattern collaudato.

## Fatto (18/7, quarantesima) — 🎉 IMMAGINIA VIVE SU www.immaginia.com
Marco: "registra che Immaginia ora vive su www.immaginia.com". VERIFICATO
live (title "Immaginia · Tutto quello che Canva ti fa pagare. Gratis."). I
DNS su Plesk hanno funzionato (guida docs/DNS-immaginia-com.md). Aggiornato
il CODICE perché tutto punti al dominio vero:
1. users.ts (link reset password): base URL ora domain-aware — priorità
   env NEXTAUTH_URL → ORIGINE REALE della richiesta (host header, sempre il
   dominio da cui l'utente ha chiesto il reset) → fallback
   https://www.immaginia.com (prima ripiegava su immaginia.vercel.app).
2. layout.tsx: aggiunto metadataBase (https://www.immaginia.com o
   NEXT_PUBLIC_APP_URL), canonical "/", OpenGraph + Twitter card → anteprime
   social e SEO corretti quando si condivide il sito.
3. auth.ts ha già trustHost:true → login/sessioni funzionano sul nuovo
   dominio SENZA hardcodare nulla (NextAuth usa l'Host header). Quindi il
   login email/password gira già su www.immaginia.com.
RESTA a Marco (facoltativo/quando attiva le chiavi): settare
NEXTAUTH_URL=https://www.immaginia.com su Vercel (buona pratica, ma
trustHost già copre); quando attiverà OAuth Google/GitHub, i redirect
useranno www.immaginia.com (guida docs/ATTIVA-LOGIN-GOOGLE-GITHUB.md).
Tabella "mani di Marco" e milestone M2 aggiornate (dominio ✅).

## Fatto (18/7, quarantunesima) — LINGUE UI: +14 (22 TOTALI)
Marco: "vai — rumeno, greco, svedese, ceco, albanese, finlandese, russo,
bielorusso, ucraino, ungherese, bulgaro, catalano, basco, danese".
- Creati 14 file specchio (ro el sv cs sq fi ru be uk hu bg ca eu da),
  663 chiavi ciascuno (tsc pulito, tutte a 663), tradotti da madrelingua
  (14 subagent in 2 ondate + verifica): cirillico corretto per ru/be/uk/bg
  (ortografie distinte, non russo per be/uk), plurali slavi col count in
  coda, greco/albanese/ungherese/finlandese/baltici a posto. ca/eu
  distinti (catalano vero, non spagnolo).
- index.ts: Lang a 22 valori; nuovo export LANGUAGES (endonimo+bandiera,
  🌐 per ca/eu che non hanno bandiera emoji); DICTS/SUPPORTED estesi;
  autodetect già copre tutte via navigator.languages.
- settings-sidebar: switch ora legge LANGUAGES (una sola fonte, niente
  array duplicato) → griglia 2 colonne, 22 voci.
- Test 9/9: 22 lingue nello switch, campioni el/ru/uk/ca/da/sq/fi tutti
  corretti, autodetect ru-RU. Build ok.
⚠️ FOLLOW-UP REGISTRATO (bundle): i 22 dizionari sono importati STATICI →
First Load editor salita a ~849kB (gzip molto meno, ma cresce lineare).
Con altre lingue in arrivo, PRIMA fare il LAZY-LOAD dei dizionari:
tenere solo `en` (fallback sync per t()) nel bundle, caricare la lingua
attiva via import() dinamico allo start/switch. Refactor mirato del
motore i18n (attenzione al path sync di t() e all'hydration).
LINGUE EUROPEE ANCORA MANCANTI (detto a Marco): Norvegese (grande
assente!), Croato, Slovacco, Sloveno, Lituano, Lettone, Estone, Islandese,
Irlandese, Maltese, Serbo, Bosniaco, Macedone, + regionali Galiziano/
Gallese/Lussemburghese, + Turco (transcontinentale).

## Fatto (18/7, quarantaduesima) — i18n LAZY: solo la lingua attiva nel bundle
Richiesta Marco: caricare solo la lingua attiva invece di tutte.
- Riscritto src/lib/i18n/index.ts: SOLO `en` resta importato staticamente
  (fallback sincrono per t(), serve già per il tipo). Le altre 21 lingue
  sono LOADERS con import() dinamico → 21 chunk separati (webpack
  code-split), caricati on-demand a init (lingua rilevata) e al cambio.
- Cache `loaded` (parte con {en}); ensureLoaded() carica una volta e a fine
  load fa bump(). translate() ripiega su en finché il dizionario non è
  pronto (fugace lampo in inglese al primissimo accesso per chi non è
  en/lingua-salvata — accettabile, standard per i18n lazy).
- FIX HYDRATION + RE-RENDER: useSyncExternalStore con snapshot
  `currentLang + ":" + version`; il campo lingua tiene sicura l'hydration
  (server = "en:0"), la VERSION forza il re-render quando un dizionario
  finisce di caricarsi (senza, React saltava il re-render perché la lingua
  non cambiava → testo restava in inglese; bug preso col test).
- 🐛 BUG SUBDOLO RISOLTO: la prima stesura aveva per sbaglio un BYTE NULL
  (\x00) come separatore nei template snapshot → SWC lo minificava in \0
  ottale → "Octal escape sequences are not allowed in template strings" →
  BUILD ROTTO (collecting page data /_not-found). Trovato ispezionando il
  chunk server + i byte del sorgente. Fix: concatenazione con ":" (niente
  template literal) + bonifica di ogni NULL. LEZIONE: mai usare template
  literal per gli snapshot qui; il ":" è al sicuro.
RISULTATO: First Load editor 849kB → 654kB (~195kB in meno) e NON cresce
più aggiungendo lingue (ognuna è un chunk a sé, scaricato solo se scelta).
Test 6/6 (default en, switch ES/RU con load async via polling, ritorno
istantaneo da cache, autodetect fr-FR, persistenza). Ora si può arrivare a
30-40 lingue senza appesantire nessuno.

## Fatto (18/7, quarantatreesima) — BATCH UX Marco: dropdown lingue, input manuali, BETA, bug immagine, testi grandi
Lista di Marco (screenshot pannelli), 5 fatti + 4 registrati:
1. **Tendina lingua con bandiere** (settings-sidebar): via i 22 bottoni
   sparsi → un solo controllo LanguageDropdown (bottone = lingua attuale,
   apre pannello scorrevole con spunta, si chiude alla scelta/Esc/click-fuori).
2. **Input numerici MANUALI** (SliderField riutilizzabile in
   properties-panel): curved text, letter spacing, line height ora si
   DIGITANO (stato locale mentre scrivi, virgola→punto, clamp min/max) oltre
   allo slider. testid curve-input/spacing-input/lineheight-input.
3. **BETA** accanto al logo (Wordmark prop `beta`, badge piccolo; attivo
   nell'editor via Logo).
6. **BUG immagine dentro shape RISOLTO**: prima si muoveva solo a sx/dx
   (cover-fit: un asse era esattamente pieno → clamp bloccava l'altro) e non
   si poteva ingrandire. Ora: ZOOM con la rotella (mouse:wheel, scala
   intorno al centro, min = cover, max = 8×) + metodo zoomShapeImage(factor)
   per pulsanti/touch; clamp ricalcolato sulla scala CORRENTE → a immagine
   ingrandita si sposta in OGNI direzione (su/giù/diagonali). Hint aggiornato
   (rotella per zoom) in it/en. Test: scala 1.0→1.56, minY 0→-168 (verticale
   sbloccato), minX -950.
7. **Testi pannello destro ingranditi**: 11 intestazioni mono-mini →
   13px semibold, etichette 11px → 13px (regola #6).
REGISTRATI in ROADMAP (nuovo blocco "Richieste Marco"): feedback online,
AI assistente "come funziona" (scrive+parla+GIF), NOTE, LOG attività.
CHIARITO l'"app": è la PWA (web-app installabile), non nativa iOS/Android.
Test 11/11. Build ok (editor 468kB). tsc pulito.

## Fatto (19/7, quarantaquattresima) — Barra TUTTA personalizzabile + guide di distanza stile Canva
Due richieste di Marco (con screenshot Canva dei badge magenta "0,645"):
1. **Barra laterale: tutte le voci attivabili/disattivabili.**
   use-rail-prefs esteso: RailKey ora copre le 10 voci (templates, images,
   text, shapes, frames, stickers, draw, layers, qr, ai) + export RAIL_KEYS
   nell'ordine della barra. Default: 7 visibili, Adesivi/Cornici/QR nascosti
   (come prima). IMPOSTAZIONI NON è spegnibile: è la via di rientro (senza,
   chi nasconde tutto resta chiuso fuori). settings-sidebar: griglia 2
   colonne di Toggle generati da RAIL_KEYS (icone RAIL_ICONS, etichette =
   chiavi rail.* GIÀ tradotte in 22 lingue → zero chiavi nuove), testid
   rail-toggle-<key>. settings.rail.desc riscritta in TUTTE le 22 lingue
   (via script Python, riga singola per file — nessun byte sporco).
2. **Guide di distanza numeriche (grid-guides.ts, motore #55-#56).**
   Durante object:moving: findNeighbors() trova il vicino più prossimo per
   LATO (sopra/sotto se overlap orizzontale ≥4px, sx/dx se verticale);
   senza vicini su un lato fa fede il MARGINE del foglio (così le distanze
   dai bordi si vedono sempre). Per ogni vicino: linea di misura con
   tacche + badge arrotondato col numero (px interi), disegnati in
   drawOverlay su contextTop (stessa matrice vt, dimensioni /zoom).
   EQUIDISTANZA: se |gapA−gapB|/2 ≤ soglia snap (6px schermo) l'elemento
   scatta al centro esatto e i badge diventano VIOLA (#7C3AED) — "punto
   centrale tra sopra e sotto" chiesto da Marco; magenta (#C026D3) quando
   asimmetrici, come Canva. Lo snap di ALLINEAMENTO (bestX/bestY) ha
   priorità: equidistanza applicata solo se l'asse non è già scattato.
   Misure azzerate su mouse:up/scaling; esposte come canvas.__measures
   (riferimento vivo) per i test.
INSIDIA RISOLTA NEI TEST: i gap vanno verificati sui getBoundingRect REALI
dei vicini (lo stroke di default di addRectangle è 2 → il bounding sborda
di 1px per lato): il primo assert calcolava i bordi "teorici" senza stroke
e accusava il motore di un errore di 2px che non esisteva. La spia
`canvas.on("object:moving")` registrata DOPO il motore fotografa lo stato
post-handler: strumento buono per distinguere "il motore non aggiusta" da
"il test misura male".
Test 15/15 (toggle on/off con verifica barra, niente toggle per Settings,
drag reale col mouse: 2 misure V + 2 H, equidistanza 83/83 con eq=true,
pixel-check magenta+viola sull'overlay via getImageData del contextTop,
misure sparite al rilascio, gap asimmetrici 38/128 ok). Screenshot visivi
verificati (badge leggibili, linee con tacche). Build ok (editor 656kB,
+2kB). Commit 2bbb26e.

## Fatto (19/7, quarantacinquesima) — BATCH Marco: frecce, input manuali, misura guide, bandiere SVG, Video in dashboard
Batch da 8 richieste (3 screenshot: frecce premium Canva, pannello destro,
guide coi righelli). 5 in codice + 3 risposte:
1. **23 FRECCE ORIGINALI** (shape "poverissime"): utils/arrows.ts — pattern
   decor.ts ma tutto parametrico: block(w,h,shaft,headLen), doublePts,
   chevronN (subpath multipli in un solo path!), anglePts+mirrorY, rotPoly
   (diagonali ±45° con ricalcolo bbox), arcArrow (corona circolare +
   punta TANGENTE alla fine dell'arco: convenzione SVG y-down → a1>a0 =
   orario, sweep interno invertito), dashed (segmenti+punta un path),
   notched, pennant, ribbon, cross 4 bracci ruotati. Un path = un oggetto
   fabric ricolorabile (name "decor"). addArrowElement in use-editor +
   categoria negli Elementi (card arancione, sezione griglia 3 col,
   ricerca via ARROW_KEYWORDS multilingua, recenti kind "arrowel").
   w/h dei def servono SOLO al viewBox anteprima (fabric ricalcola da sé).
2. **INPUT MANUALI OVUNQUE**: SliderField estratto in components/
   slider-field.tsx (onCommit ora opzionale, prop suffix "%"/"px");
   AdjSlider = wrapper → 8 regolazioni digitabili gratis; convertiti anche
   opacity pannello (0-100%), opacity-sidebar (interna 0-1 → esposta
   0-100), popover opacity floating-toolbar (w-36→w-48), stroke-width,
   draw pennello, gomma magica pennello. Slider "nudi" rimasti: zero.
3. **MISURA SULLE GUIDE**: grid-guides — refactor del badge rotazione in
   drawPill(label,x,y,fill) riusato dal nuovo guideBadge (attivato in
   onMoving quando isGuide(t): label = px dal bordo foglio come i
   righelli, posizione vicino al cursore via e.pointer). Esposto
   __guideBadge per i test; spento su mouse:up.
4. **BANDIERE SVG (fix Windows)**: le emoji bandiera su Windows appaiono
   come sigle → 22 SVG da flag-icons (MIT, installato/copiato/rimosso,
   LICENSE.txt inclusa) in /public/flags; LANGUAGES ora ha flagSrc;
   FlagImg (22×16.5 arrotondata ring nera 10%) nel bottone e nel menu.
   Catalano/basco: bandiere VERE (es-ct senyera, es-pv ikurriña) al posto
   del globo. Campo flag emoji tenuto come fallback testuale.
5. **STUDIO VIDEO IN DASHBOARD**: voce sidebar "Studio Video" (icona
   Clapperboard, i18n dash.video 22 lingue) → /video. Era la risposta a
   "dove sta il video?": era LIVE ma senza porta d'ingresso. Fix anche
   support: mailto info@immaginia.com (era support@example.com!).
6. i18n: shapes.cat.arrows + dash.video in 22 lingue (script Python,
   inserimento dopo chiave-ancora, zero byte sporchi).
RISPOSTE date (roadmap): la roadmap vive in ROADMAP.md nel repo (+copia
consegnata in chat); Video V2 timeline = prima voce M6 dopo Fase 4;
Immaginia Code e Siti web (open-design Apache 2.0) = dopo Video V2,
ordine M6 Video→Code→Siti, registrato con "QUANDO" esplicito in ROADMAP.
Test 16/16 + screenshot (frecce professionali, menu bandiere pulito).
Build 658kB (+2). Commit b163bf2.

## Fatto (19/7, quarantaseiesima) — Feature-mining VISTACREATE (create.vista.com)
Marco ha portato 9 screenshot di VistaCreate: "rubare idee e impostazione
grafica". Analisi → 2 feature costruite subito + resto in ROADMAP:
1. **Dialog "Crea un nuovo design"** (components/new-design-dialog.tsx,
   condiviso): 28 formati in 4 tab (Social 12 / Stampa 6 / Web 6 /
   Business 4) con anteprima proporzioni (aspect-ratio CSS) + misure px;
   FORMATO PERSONALIZZATO con lucchetto proporzioni (ratio memorizzato
   dall'ultimo valore valido, W→H e H→W). Collegato a: banner dashboard
   ("Nuovo") e navbar editor (File→Nuovo). In /demo il dialog si VEDE
   (vetrina), la creazione manda a /sign-up. Clamp 40..5000 px.
2. **Template → dialog a 3 vie** (template-sidebar): Sostituisci /
   AGGIUNGI COME NUOVA PAGINA / X + "Non mostrare più" (localStorage
   imm-template-choice: replace|page → applica diretto). L'aggiunta come
   pagina usa editor.addPage() (naviga già alla nuova) + loadJson con
   respiro di 200ms per il load asincrono di fabric. Via il vecchio
   useConfirm sì/no.
3. i18n: 41 chiavi × 22 lingue via script Python con COMPOSIZIONE
   brand-parola: PRE_H (de nl sv da fi → "Instagram-Post"), PRE_S (en hu
   eu → "Instagram Post"), POST (romanze+slave+el+sq → "Post Instagram");
   parole-tipo tradotte per lingua (storia, copertina, miniatura,
   biglietto da visita…), inserimento prima della chiusura del dict
   ("} as const;" per en, "};" per i mirror).
LEZIONE TEST: il click via evaluate (b.click() nativo) sulla voce rail
NON sempre attiva React (già visto per selezione oggetti) — usare SEMPRE
il click reale di Playwright (locator.click) per la navigazione UI.
In ROADMAP → "Feature-mining VistaCreate": pannello STILI (palette pronte
+ combinazioni font + stile del progetto), pannello SFONDI (foto/colori),
ricerca formati in home. Già nostri: badge gradi, stato salvataggio,
zoom %, contapagine.
Test 13/13. Build ok. Commit 4a1d1e1.

## Fatto (19/7, quarantasettesima) — Immagine dentro il GRUPPO (collage)
Richiesta Marco: "quando raggruppo elementi devo poter inserire
l'immagine nel gruppo costruito". La voce di menu c'era ma sul gruppo
era MUTA: fabric.Group non disegna geometria propria → set fill sul
gruppo non renderizza nulla.
SOLUZIONE — pattern coordinati stile collage:
- fillShapeWithImage ramo group: cover sul bounding (gw×gh, spazio non
  scalato), base centrata; per ogni figlio non-image:
  patternTransform = [s/sx, 0, 0, s/sy, (baseTx−offX)/sx, (baseTy−offY)/sy]
  con offX = child.left + gw/2 (figli relativi al CENTRO del gruppo,
  pattern ancorato al top-left del box del figlio). Figlio scalato →
  divisione per sx/sy compensa. Figlio ruotato: la fetta ruota con lui
  (limite noto, raro). __prevFill sui figli per il ripristino.
- startImageShift RISCRITTO su astrazione unica: targets[] + base
  {s, tx, ty} nello spazio contenitore, RICOSTRUITA dal primo pattern
  (s = t0[0]·sx0, tx = t0[4]·sx0 + offX0) → zero stato extra da
  serializzare, sopravvive a save/reload. La shape singola è il caso
  con offset 0/scala 1 → comportamento IDENTICO a prima (regressione
  coperta). clampBase su [gw − imgW·s, 0]; applyAll() proietta su tutti.
- zoomShapeImage ora usa state.base/clampBase/applyAll → un solo codice
  per forma e gruppo. clearShapeImageFill ramo group (tutti i figli).
- Context menu: condizione "ha immagine dentro" estesa al gruppo
  (pattern nei FIGLI, non sul gruppo).
Test 13/13 (test_groupimg.js): base identica sui figli (−35 == −35),
prova VISIVA gradiente rosso→blu che attraversa il gruppo (pixel
campionati dal lowerCanvas ×devicePixelRatio), pan reale col mouse
+35/+35, zoom coerente, clear → colori originali, regressione singola.
Screenshot collage (cerchio=cielo, stella=colline, rettangolo=sole).
Build 658kB. Commit a07f893.

## Fatto (19/7, quarantottesima) — Testo nelle forme + angoli arrotondati + pannello STILI
Tre consegne (2 richieste nuove con screenshot + il "prossimo giro"):
1. **TESTO DENTRO LE FORME** (utils/shape-text.ts): doppio click su una
   forma → Textbox agganciato. Meccanica: labelAnchor (id univoco sulla
   forma) ↔ attachedTo (sulla label), labelOffset nello SPAZIO della
   forma (ruotato con l'angolo, scalato con scaleX/Y) → la label segue
   moving/scaling/rotating (syncLabel) e ricorda dove l'hai trascinata
   (onModified ricalcola l'offset con rotazione inversa). Colore auto a
   contrasto (luminanza < 140 → bianco). Vuota all'uscita → autodistrutta
   (text:editing:exited). Rimozione forma → rimozione label. Persistenza:
   labelAnchor/attachedTo/labelOffset in JSON_KEYS.
   INSIDIA TEST: la label sta SOPRA il centro della forma → un drag al
   centro trascina LEI (by design); per muovere la forma afferrarla in
   una fascia libera (test: 12% dall'alto).
2. **ANGOLI ARROTONDATI FORME**: setShapeRound/getShapeRound — rect: rx/ry
   nativi (p% di min(w,h)/2); triangle/polygon: clipPath fabric.Path da
   roundedPolygonPath (utils/round-corners.ts: per ogni vertice i due
   lati si accorciano di r — clampato a metà lato — e il vertice diventa
   controllo di una Q). Il clip con origin center + left/top 0 combacia
   col centro oggetto (stessa convenzione di setImageRound). Slider
   "Angoli" (riusa la chiave props.imgStyle.round — zero i18n nuove) per
   rect/polygon/triangle, testid shape-round-input. shapeRoundPct+rx+ry
   in JSON_KEYS.
3. **PANNELLO STILI** (styles-sidebar.tsx, voce rail "styles" default ON,
   toggle incluso automaticamente): 14 PALETTE curate — applicazione con
   MAPPA PER LUMINANZA: sfondo → colore più chiaro; i fill # in uso
   (ordinati per luminanza) → i restanti per rango; i TESTI con contrasto
   < 60 dallo sfondo nuovo → forzati al colore più scuro. 10 COPPIE FONT
   (display+corpo dai nostri 26): testi ≥ 80% del fontSize max → display.
   Trigger history: canvas.fire("object:modified") dopo l'applicazione.
   "Colori in uso" con swatch. ActiveTool + mount in editor.tsx.
Test 16/16. Build 661kB (+3). Commit c2379e6. PROSSIMO GIRO dichiarato a
Marco: feedback online, NOTE, LOG attività (serve DB/API — turno dedicato).

## Fatto (19/7, quarantanovesima) — Pagine trascinabili + frecce unite
1. **RIORDINO PAGINE COL DRAG** (page-strip): miniature draggable HTML5 —
   dragstart sul bottone (setData + stato dragId), dragover/drop sul
   CONTENITORE di ogni pagina (preventDefault + ring viola di
   destinazione, sorgente opacity-40, cursor grab/grabbing).
   editor.movePageTo(id, toIndex) nuovo (splice + save(true) +
   firePagesChanged), movePage sinistra/destra del menu resta.
   LEZIONE TEST: simulare il drag HTML5 con dispatchEvent SINCRONO non
   funziona con React (lo stato dragId non è ancora committato al
   momento del dragover) → dispatch in DUE page.evaluate separati con
   200ms in mezzo.
2. **FRECCE UNITE** (richiesta "puoi unire gli arrows?"): via la card
   Arrows dalla home Elementi; le 23 frecce stanno DENTRO la vista
   "Linee e frecce" (sezione Frecce sopra, Linee sotto), card unica con
   icona ArrowBigRight. Condizione sezione: qq ? matches : view==="lines".
   ElemView senza "arrows". Ricerca invariata.
Test 7/7. Build 661kB. Commit 4f90f21.

## Fatto (19/7, cinquantesima) — Drag pagine posizionale, leggibilità 50+, FEEDBACK+NOTE+LOG
1. **DRAG PAGINE RIFATTO** (segnalazione Marco "non funziona se non vai
   perfettamente tra le due pagine"): dragover/drop sul CONTENITORE
   della striscia; computeInsert(clientX) conta le miniature col centro
   a sinistra del mouse → metà sx = prima, metà dx = dopo; barre di
   inserimento (w-1) tra le pagine + dopo l'ultima, viola quando attive.
   ⚠️ LEZIONE GROSSA: il DROP deve RICALCOLARE l'indice dall'evento
   (computeInsert(e.clientX)) — in un drop nello stesso tick del
   dragover lo stato React (insertAt) NON è ancora committato → il
   vecchio codice non muoveva nulla. Stato = solo feedback visivo.
   ⚠️ TEST: DragEvent constructor IGNORA clientX in Chromium headless →
   dispatchare MouseEvent("dragover"/"drop") (React ascolta il nome).
2. **ANTEPRIME**: default 80px (raddoppiate), bottone lente cicla
   48/80/116 (localStorage imm-page-thumb-size), etichette 12px.
3. **LEGGIBILITÀ GLOBALE**: html{font-size:17px} in globals.css (scala
   tutto ciò che è in rem) + bonifica 85 classi micro-px in 25 file
   (9→11, 9.5→11, 10→12, 10.5→12.5, 11→13, 12/12.5→13.5). Il test
   "zero testi <11px nelle barre" esclude i testi DENTRO svg (mockup
   grafici tipo SCAN ME del QR).
4. **FEEDBACK ONLINE** (da registrata a FATTA): tabella feedback +
   POST /api/feedback (DB best-effort + email SMTP-first a
   info@immaginia.com — sendEmail generico aggiunto a send-email.ts;
   503 solo se ENTRAMBI i canali falliscono) + FeedbackDialog
   (components/) da File→menu editor e sidebar dashboard.
   ⚠️ L'edit della MenuRow era finito nel menu IMPORT (pattern
   "navbar.open" duplicato nei due dropdown!) → spostato nel menu FILE.
   Verificare SEMPRE in quale dropdown si atterra.
5. **NOTE POST-IT** (zero DB): editor.addNote(text, at?) — Textbox
   giallo #FEF3C7, font Caveat, shadow ambrata, name "note";
   withGuidesHidden ora nasconde guide+note in TUTTI gli export (PNG/
   JPG/SVG/PDF/presentazione) ma la nota resta sul foglio e nel JSON.
   Menu destro sul vuoto → "Aggiungi nota" al punto del click (inversa
   viewport). Test: pixel-check sull'export = bianco dove sta la nota.
6. **LOG ATTIVITÀ**: tabella activity_log + logActivity() best-effort
   (lib/activity.ts, MAI blocca l'azione) in create/rename(name senza
   json!)/duplicate/delete di projects.ts + GET /api/activity (50 righe)
   + ActivitySection collassabile in dashboard (orario locale).
7. **MIGRAZIONE VIA ROTTA**: GET /api/admin/migrate?key=imm-setup-2026 —
   CREATE TABLE IF NOT EXISTS × 2 + indice. Da chiamare via WebFetch
   DOPO il deploy (il DB Neon è raggiungibile da Vercel, non da sandbox).
Test 13/13. Build 663kB. Commit f7d5bf7.

## Fatto (19/7, cinquantunesima) — STUDIO VIDEO V2: timeline con immagini+video
Feedback Marco: "non è affatto uguale a CapCut… devo poter mettere delle
immagini. Obiettivo finale: professionale come CapCut, con plugin,
sottotitoli ecc." → riscrittura completa di src/app/video/page.tsx.
COSTRUITO:
- Clip {kind: video|image, start/end (trim video), imgDur, thumb}.
- Timeline orizzontale: miniature (video: frame a 0.1s con timeout 1.5s
  per codec non decodificabili in headless; immagini: resize canvas),
  riordino ◀▶ on-hover, rimozione, selezione → pannello (durata immagine
  digitabile 0.5-60s; Da/A digitabili per i video; estrai audio).
- MOTORE ANTEPRIMA (rAF): locate(time) → {clip, local}; immagini
  drawImage per la durata, video con elementi <video> nascosti per-clip
  (play dal punto di trim, pausa al cambio clip), scrubber seek con
  drawFrame singolo (seek+onseeked), cattura fotogramma dal canvas.
- EXPORT MP4: per ogni clip un segmento uniforme:
  · immagine: -loop 1 -t N + anullsrc stereo + vf scale/pad/fps30/yuv420p
    + x264 ultrafast + aac -shortest
  · video: 1° tentativo con audio sorgente (-c:a aac); se il segmento
    non esiste (video muto → exec fallisce) retry con anullsrc mappata.
  · poi concat demuxer -c copy → movie.mp4. Progress per-clip.
- 4 formati out: 1280×720, 1920×1080, 1080×1920 (9:16!), 1080×1080.
- PROVATO IN HEADLESS: l'ENCODING x264 wasm funziona anche dove il
  DECODE H.264 manca (è software) → il test esporta un MP4 vero da 2
  PNG e ne valida header ftyp + size. Il playback engine testato coi
  pixel del canvas (rosso→blu al passaggio di clip, riordino verificato).
- ROADMAP: north star CAPCUT + marcia V2.1 (sottotitoli burn-in con
  overlay PNG da canvas — MAI drawtext/font nel wasm; Whisper wasm da
  valutare ~40MB; transizioni xfade; musica amix; filtri eq; split;
  titoli animati da OpenCut MIT).
Test 10/10. Build: /video 124kB. Commit ceb50cd.

## Fatto (19/7, cinquantiduesima) — Pulizia cron + bottino Fase 4 VERIFICATO
Marco (rientrato): "Cancella i cron per ora e sistema i problemi." Una
sessione cron era ripartita in sandbox vuota e aveva mandato un rapporto
di BLOCCO TOTALE (repo assente, GitHub non abilitato).
FATTO:
- Cancellato il trigger trig_01WL1Ko2W9pzXMgg4WYTmZpH (unico schedulato;
  list_triggers ora {data:[]}). Nessun cron LOCALE (CronList vuoto).
  Dettagli e come ricrearlo bene → sezione "Modalità autonoma" sopra.
- BOTTINO FASE 4 verificato ORA su Hugging Face (era nel rapporto cron,
  lo consolido con numeri corretti):
  · **SlimSAM** (Livelli Magici V2 #76, segmentazione oggetti client-side):
    licenza **apache-2.0 ✓** (verificata su model card). Due varianti,
    entrambe transformers/AutoModelForMaskGeneration, task mask-generation,
    architettura sam:
      – Zigeng/SlimSAM-uniform-77 → **9.7M params** (il più LEGGERO e
        popolare: 725K download) ← candidato ideale per il browser.
      – Zigeng/SlimSAM-uniform-50 → 28M params.
    NB: il rapporto cron diceva "5.7M" per il 50 — ERRATO, sono 28M; il
    più piccolo è il 77 a 9.7M. Runtime: onnxruntime-web / transformers.js.
  · **MI-GAN** (Gomma Magica #23, inpainting): repo GitHub
    Picsart-AI-Research/MI-GAN = **MIT ✓** (da rapporto cron; è su GitHub,
    non verificabile col tool HF). Pesi 256/512 (Places2/FFHQ). Esiste
    una pipeline ONNX di MI-GAN-512-Places2 su HF con pre/post-processing
    incorporati → adatta a onnxruntime-web senza backend. ID esatto ONNX
    DA LOCALIZZARE alla prossima ricerca prima di scaricare.
  Entrambi restano NON scaricabili in questa sandbox (modelli HF); il
  download/porting va fatto quando si attacca la Fase 4 vera.
Nessun codice toccato in questa sessione (solo gestione + memoria).

## Fatto (19/7, cinquantatreesima) — Pannello proprietà rispecchia il fill REALE
Marco (screenshot barra con gradiente viola→magenta): "quando evidenzio un
oggetto si devono aprire le opzioni di come è ATTUALMENTE composto". La
sezione "Colore riempimento" mostrava solo 8 swatch fissi: per un gradiente
non evidenziava nulla e il gradiente era INVISIBILE (getActiveFillColor
ritorna il default per i fill non-stringa → oggetti gradient/pattern).
FIX (properties-panel + use-editor):
- Nuovo getActiveFillDisplay() → { kind: solid|gradient|pattern|none,
  css, solid }. Gradiente: ricostruisce linear/radial-gradient CSS dai
  colorStops ordinati + angolo da atan2(coords) +90°. Pattern: kind
  "pattern". Solido: la stringa vera.
- Sezione fill riscritta: CAMPIONE GRANDE del riempimento attuale
  (background = css reale; scacchiera per i pattern) con etichetta tipo
  (fill.solid/gradient/image/none) → toggle del ColorPicker completo
  (ChromePicker react-color, qualsiasi tinta+alpha) inline sotto. Swatch
  rapidi sotto, l'attivo evidenziato confrontando fillDisplay.solid.
- applyFill(c) = changeFillColor + setFillTick(bump) → il campione si
  aggiorna in tempo reale senza cambio selezione. setFillPickerOpen(false)
  nell'useEffect[selected] → picker richiuso al cambio oggetto.
- i18n: fill.solid/image/none/tapToChange × 22 (fill.gradient ESISTEVA
  già → rimosso il duplicato che avevo aggiunto, tsc TS1117).
Testid per i test: fill-section, fill-current[data-kind], fill-picker,
fill-swatch-<hex>. Test 12/12 (solido evidenziato, gradiente ora visibile
kind=gradient con anteprima linear-gradient, custom #123456 col colore
vero, picker apre+applica live, pattern immagine). Build editor 665kB.
Commit 4e038ab.

## Fatto (19/7, cinquantaquattresima) — EFFETTI IMMAGINE V2, prima infornata
Marco: "Parti con gli Effetti immagine V2 ricreati da noi — direi 3-4 per
iniziare (posterize, halftone, dot pattern, glitch) con le anteprime dal
vivo". Ispirazione IMG.LY (VIETATO il codice) → 4 algoritmi scritti DA ZERO.
- **fx-core.ts** (NUOVO): funzioni PURE su ImageData, amount 1..10.
  Posterize = quantizzazione canali (11-a livelli). Halftone = retino da
  stampa, punti neri su bianco in griglia RUOTATA 45° (u/v con SQRT1_2),
  luminanza campionata al centro cella. Dot = puntini COLORATI su bianco
  (r cresce col buio, mai zero). Glitch TV = separazione RGB + fasce fuori
  registro + scanline, PRNG a SEME FISSO → deterministico (al load rende
  identico). cellFor() scala col lato corto/420 → l'anteprima 112px rende
  come la foto grande. Stesse funzioni per filtro E anteprime.
- **fx-filters.ts** (NUOVO): classi fabric ImmPosterize/ImmHalftone/
  ImmDotPattern/ImmGlitch via createClass(BaseFilter) con solo applyTo2d
  (try/catch), toObject/fromObject registrate → i filters serializzati si
  riagganciano da soli. ⚠️ Richiedono backend 2D: in use-editor init ora
  `fabric.filterBackend = new Canvas2dFilterBackend()` (in WebGL un filtro
  senza shader è un NO-OP silenzioso — trappola scoperta leggendo fabric).
- **use-editor**: rebuildImageFilters mette il fx IN CODA (lavora sul
  risultato di preset+regolazioni); setImageFx/getImageFx; prop custom
  `fx` {type, amount} in JSON_KEYS → persistenza doppia (prop + filters).
- **properties-panel**: FxSection = griglia 5 card (none+4) con ANTEPRIME
  LIVE generate da _originalElement (ImageData → FX_APPLY → dataURL jpeg;
  try/catch per immagini tainted), attivo con ring, SliderField Intensità
  1..10 digitabile (testid fx-amount). Montata tra Regolazioni e Cornice.
- i18n: 7 chiavi (props.fx, fx.none/posterize/halftone/dot/glitch/amount)
  × 22 lingue via script (verificato PRIMA che non esistessero: zero
  duplicati stavolta).
Test 19/19: 5 anteprime tutte DIVERSE (confronto dataURL INTERO — i primi
400 char di jpeg coincidono, falso negativo corretto), posterize 226→5
livelli R, halftone 100% B/N, dot 68.9% bianco, glitch deterministico
(riapplicato = dataURL identico), intensità digitata 9, PERSISTENZA
toJSON+loadJson (fx presente, ImmPosterize in catena, pixel ancora
quantizzati livelli=2), regressione Brightness+ImmPosterize convivono.
⚠️ Lezione test: changeImageAdjust vuole chiavi fabric (brightness -1..1),
non le chiavi corte del pannello (b 0..100). Screenshot verificato a occhio
(glitch con scanline visibili sul foglio). Build ok. Prossimi fx: Cross
Cut, Linocut, Outliner, Liquid, Shifter (ROADMAP).

## Fatto (19/7, cinquantacinquesima) — +10 LINGUE EUROPEE (tutta l'UE + EEA)
Marco: "prossimo giro dalla roadmap: le lingue europee mancanti". Da 22 a
**32 lingue**. Aggiunte: Croato (hr), Estone (et), Irlandese (ga), Lettone
(lv), Lituano (lt), Maltese (mt), Slovacco (sk), Sloveno (sl), Norvegese
(no), Islandese (is). Con queste sono coperte TUTTE le 24 lingue ufficiali
UE + i due EEA principali (Norvegia, Islanda).
STRATEGIA — un subagente "madrelingua" per lingua (10 in parallelo): a
ognuno en.ts (fonte, 756 chiavi) + it.ts (riferimento tono), compito =
produrre il file specchio xx.ts con TUTTE le 756 chiavi nello stesso ordine,
tradotte in modo idiomatico (non a macchina), placeholder {..} e sigle
tecniche invariati, "Immaginia" mai tradotto. Tutti e 10 → 756 chiavi esatte
(script di confronto set-chiavi vs en: 0 mancanti/extra/duplicate, ordine
identico). tsc --noEmit EXIT 0 = garanzia forte (Record<TranslationKey>
impone di avere TUTTE e SOLE le 756 chiavi, altrimenti errore).
BANDIERE: le 22 esistenti venivano da flag-icons (MIT). Prese le 10 nuove
ufficiali con `npm pack flag-icons` (niente CDN, niente dipendenza aggiunta
al package.json) → copiate hr/ee/ie/lv/lt/mt/sk/si/no/is.svg in
public/flags. Nota codici: la lingua usa ISO 639-1 ma la bandiera il paese
(et→ee, ga→ie, sl→si, no→no).
index.ts: type Lang esteso, 10 LOADERS (import dinamico = chunk lazy
separati, First Load NON cresce), 10 LANGUAGES (endonimo giusto: Hrvatski,
Eesti, Gaeilge, Latviešu, Lietuvių, Malti, Slovenčina, Slovenščina, Norsk,
Íslenska + emoji + flagSrc), e alias autodetect nb/nn→"no" (i browser danno
nb-NO per il norvegese, il nostro codice è "no").
Test Playwright 15/15: 32 voci nel selettore, 10 nuove presenti con bandiera
servita (200 image/svg+xml — nota: le SVG flag-icons hanno solo viewBox,
quindi naturalWidth=0 anche per le 22 vecchie → criterio giusto = status
200+complete, non naturalWidth), endonimi giusti, cambio lingua con
lazy-load reale del chunk e UI tradotta verificata su 3 lingue (no→
Innstillinger, is→Stillingar, hr→Postavke) + persistenza localStorage.
Screenshot: editor INTERAMENTE in croato. Build ok (chunk per-lingua).
Prossime lingue (ROADMAP): Serbo, Bosniaco, Macedone, Turco, regionali.

## Fatto (19/7, cinquantaseiesima) — TURNO DATABASE: /admin, feedback visibili, log completo
Marco: "vai per feedback online + NOTE + log attività (il turno col
database)". La base c'era (feedback POST, activity GET, note post-it,
tabelle create in prod). Le LACUNE vere trovate e chiuse:
1. **I feedback erano INVISIBILI**: salvati nel DB ma senza rotta di
   lettura, e l'email a info@immaginia.com resta spenta finché Marco non
   configura SMTP_* (mani sue). → admin.ts esteso: GET /api/admin/stats
   (count utenti/progetti/feedback/azioni, ognuno best-effort), GET
   /feedback (ultimi 200), GET /activity (log globale) — tutte protette
   dalla stessa chiave della migrate (?key=imm-setup-2026, nessuna env
   nuova).
2. **PANNELLO /admin** (nuova pagina, non linkata da nessuna parte):
   form chiave (password, salvata in localStorage imm.adminKey), poi 4
   contatori grandi + Ultimi feedback (data/email/utente/pagina/messaggio)
   + Attività recente globale. In italiano puro: stanza privata di Marco,
   non fa parte del sito multilingua. Middleware: nessun authorized
   callback → la pagina passa senza login, la protezione è la chiave
   sulle API.
3. **LOG ATTIVITÀ COMPLETO**: prima solo 4 azioni server (project.*).
   Ora anche gli eventi che nascono nel BROWSER: POST /api/activity
   (verifyAuth + zod, whitelist CLIENT_ACTIONS: export.png/
   png-transparent/jpg/svg/pdf/pptx/json + template.use) + helper
   lib/activity-client.ts (fetch fire-and-forget, keepalive, catch muto:
   un export non deve MAI fallire per colpa del log; in /demo anonimo
   il server risponde 401 e amen). Agganci DENTRO le saveXxx di
   use-editor (7 formati, un punto solo per formato — non nei menu) e
   in template-sidebar (applyReplace→meta "replace", applyAsPage→"page").
   Dashboard: actionLabel() con UNA chiave param ("activity.exportFmt"
   con {fmt}) invece di 7 chiavi; +activity.template. i18n ×32 lingue.
4. **NOTE**: già a posto (name:"note" è in JSON_KEYS → persistono nel
   JSON progetto su DB; escluse dagli export via withGuidesHidden).
   Verificato con test, non toccato.
FALSO ALLARME UTILE: temevo che gli insert fallissero in silenzio (tabelle
SQL con id text PRIMARY KEY senza DEFAULT + catch vuoto) — invece lo
schema drizzle ha $defaultFn(crypto.randomUUID) → id generato lato app.
Test 17/17 con page.route (DB simulato: il contratto delle API): /admin
(chiave sbagliata→errore, giusta→contatori+liste, reload→ricordata),
feedback dal menu File (payload message/email/page verificato, dialog
chiuso), export png+json → POST catturata con action giusta,
template.use con meta "page", nota sopravvive a toJSON+loadJson.
DOPO IL DEPLOY verificare in prod (DB vero): WebFetch
/api/admin/stats?key=imm-setup-2026 → numeri REALI per Marco.
Per Marco: il pannello è su www.immaginia.com/admin, chiave imm-setup-2026.

## Fatto (19/7, cinquantasettesima) — ANALITICA nel pannello /admin
Marco (screenshot pannello): "Cliccando sui numeri permettermi di vedere
l'analitica di questi numeri" — confermato con email visibili.
- **admin.ts → GET /analytics?section=users|projects|feedback|activity**
  (stessa chiave). TUTTO SQL RAW con try/catch indipendenti per blocco:
  se una colonna/tabella manca torna [] e il resto arriva. Sezioni:
  users = lista con email + progetti a testa (LEFT JOIN count) + iscrizioni
  per giorno 30gg; projects = per giorno + formati (group width/height) +
  top creatori + ultimi 15; feedback = per giorno + per pagina;
  activity = per azione + per giorno + utenti più attivi (JOIN email).
- **migrate v2**: ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "createdAt"
  timestamp DEFAULT now(). ⚠️ SCELTA DI SICUREZZA: la colonna NON entra
  nello schema drizzle — se ci fosse, nel gap deploy→migrate ogni SELECT
  su user (=LOGIN) chiederebbe una colonna inesistente e il login si
  romperebbe. La legge solo l'analitica via SQL raw con fallback (query
  senza createdAt se la prima fallisce). I 2 utenti esistenti prendono
  come data la migrazione (approssimazione dichiarata in UI).
- **/admin**: le 4 card ora sono BOTTONI (ring quando aperte, chevron):
  click → sezione analitica sotto (una alla volta, secondo click chiude,
  risposta in cache finché non premi Aggiorna). Grafici NOSTRI zero
  dipendenze: DayBars (30 giorni SEMPRE completi — riempio i buchi del
  GROUP BY con zeri, tooltip per barra, totale+max nel piede) e HBars
  (barre orizzontali proporzionali). Formati con nome umano (mappa
  1080x1080→"Post quadrato" ecc, sconosciuti→"W × H").
Test 16/16: email in tabella, fallback "—" senza data, una sezione alla
volta, nomi formato, totale 30gg calcolato, ripartizioni, toggle chiusura,
CACHE (riaprire non rifà la fetch; una chiamata per sezione in tutto).
IN PROD dopo deploy: chiamare /api/admin/migrate (colonna nuova) e provare
/analytics?section=projects col DB vero.

## Fatto (19/7, cinquantottesima) — RUOLI: Marco superuser, /admin da sessione, cambio ruoli
Marco (screenshot menu utente): "io marco.delia@gmail.com sono super user,
mettimi la possibilità di entrare nella pagina admin da user, dammi la
possibilità di cambiare il ruolo degli user da admin".
- **Ruoli**: colonna "role" su user (migrate v3: ALTER + DEFAULT 'user' +
  seed UPDATE marco.delia@gmail.com='superuser', idempotente). Come
  createdAt: FUORI dallo schema drizzle (login mai a rischio nel gap
  deploy→migrate), letta solo via SQL raw. Gerarchia: user < admin (vede
  il pannello) < superuser (vede + CAMBIA i ruoli). Il superuser è
  INTOCCABILE via API: né degradabile né assegnabile (solo seed migrate)
  → nessuno può spodestare Marco, nemmeno un altro admin.
- **admin.ts**: guard unificato allow() = chiave OPPURE sessione con
  ruolo admin/superuser (getAuthUser di @hono/auth-js — initAuthConfig è
  già su "*"); allowSuper() per set-role. GET /me → {role} senza mai 401
  (la usa il menu). POST /set-role (zod user|admin, 403 su superuser,
  404 se non esiste). Analytics users: +COALESCE(role) e fallback.
- **/admin**: all'apertura prova PRIMA la sessione (GET /me → se admin/
  superuser entra da solo, "Un attimo…" durante il check), poi la chiave
  salvata, altrimenti form (con messaggio "questo account non è
  amministratore" se loggato ma semplice user). canEditRoles = chiave ||
  superuser → select user/admin per riga nella tabella utenti (badge
  SUPER ambra per i superuser), POST + aggiornamento tabella in loco.
- **Menu utente** (user-button.tsx): voce "Pannello di controllo" con
  ShieldCheck PRIMA di Billing, solo se /me → admin/superuser (react-query
  staleTime 5min, enabled solo se autenticato). i18n dash.adminPanel ×32.
Test 13/13: superuser entra senza chiave e senza form, badge SUPER senza
select, cambio ruolo POST {userId,role} + tabella aggiornata, utente
normale → form con chiave-passepartout che può tutto, admin semplice entra
ma ruoli in sola lettura, voce menu presente e naviga su /admin (testata
su /demo con sessione mockata — la dashboard "/" è protetta server-side).
Lezione test: locator generico has-text("M").last() prendeva un bottone
fuori navbar → "nav button".last().
IN PROD: migrate v3 da chiamare, poi Marco fa LOGOUT+LOGIN? No — il ruolo
è letto dal DB a ogni /me, niente da rifare: basta ricaricare la pagina.

## Fatto (19/7, cinquantanovesima) — FIX feedback dialog invisibile in dashboard
Marco (screenshot dashboard): "Non si vede il 'send feedback', fixalo".
Il dialog appariva mozzato: textarea ed email visibili ma titolo coperto
dall'hero e pulsante Invia coperto dalle card. Nell'EDITOR invece
funzionava (stesso componente).
CAUSA (stacking context, non z-index sbagliato): il FeedbackDialog è
montato dentro SidebarRoutes → dentro <aside position:fixed w-300>. Un
elemento `position:fixed` crea SEMPRE un proprio stacking context. La
sidebar sta PRIMA nel DOM del <div> con Navbar+<main> (hero+card), entrambi
z-index auto → l'ordine DOM vince → il main dipinge SOPRA la sidebar. Il
dialog `fixed inset-0 z-[95]` era intrappolato nello stacking context
della sidebar: lo z-95 valeva solo lì dentro, non globalmente → hero e
card lo coprivano. Nell'editor il mount (navbar) non ha questo antenato
fixed che lo schiaccia.
FIX (feedback-dialog.tsx): `createPortal(…, document.body)` → il dialog
esce dallo stacking context della sidebar e si àncora al body (contesto
root) → z-[95] efficace su tutto. Aggiunto anche max-h-[90vh] overflow-y-
auto per schermi bassi. Guard SSR: `typeof document === "undefined"`.
Test 7/7: (A) su /demo il dialog reale è figlio diretto di body (portal
attivo), Send visibile+abilitato dopo aver scritto, elementFromPoint sul
Send = il Send (niente sopra), dentro il viewport. (B) MECCANISMO replicato
in DOM puro (aside fixed prima + main dopo): PRIMA del fix elementFromPoint
sul pulsante = "hero" (coperto, bug confermato), col portal su body =
"bad-btn" (in cima, fix confermato). Lezione test: il Button shadcn disabled
ha pointer-events:none → l'hit test va sotto; scrivere il messaggio prima.
Screenshot editor: dialog "Invia feedback" centrato, pulsante Invia viola
ben visibile. NB per il futuro: qualsiasi overlay custom `fixed inset-0`
montato dentro la sidebar dashboard va in portal (i Radix Dialog lo fanno
già da soli).

## Fatto (19/7, sessantesima) — DOCK del progetto: Note + Cronologia in basso a sx
Marco (screenshot con "Note"/"Timer" in basso): "Aggiungi a singolo progetto
il log visibile in basso a sinistra. Aggiungi le NOTE esempio". Confermato
via AskUserQuestion: (1) log = azioni sul progetto, pannello a scomparsa;
(2) note = pulsante che appiccica un post-it d'esempio.
- **project-dock.tsx** (NUOVO): barretta bianca arrotondata in basso a sx
  dell'area canvas (absolute bottom-4 left-4 z-40, dentro il container
  relative del canvas), stile screenshot: [Note · Cronologia].
  • Note → editor.addNote(t("note.example")) → post-it giallo #FEF3C7
    font Caveat al centro del foglio (le note esistevano SOLO nel menu
    tasto-destro: ora hanno una porta visibile). Escluse dagli export
    (name="note" già gestito da withGuidesHidden), salvate nel progetto
    (name in JSON_KEYS).
  • Cronologia → pannello a scomparsa verso l'alto: GET /api/activity?
    projectId=<id>, righe con data/ora + etichetta azione tradotta
    (riusa ACTION_KEYS + activity.exportFmt). In demo mostra dock.demoHint
    (nessun progetto reale, fetch disabilitato).
- **activity-client.ts**: PROGETTO ATTIVO. `setActiveProject(id)` chiamato
  dall'editor all'apertura (null in demo, cleanup allo smontaggio).
  logClientActivity usa `targetId ?? activeProjectId` → OGNI azione client
  (export/template) eredita il projectId senza toccare ogni call site.
  Così il log del progetto le raccoglie tutte, insieme alle azioni server
  (create/rename/duplicate/delete già con targetId=projectId).
- **activity.ts GET**: +?projectId → and(userId, targetId) (le azioni di
  QUEL progetto). Senza il parametro: le ultime 50 dell'utente (dashboard).
- editor.tsx: useEffect setActiveProject; <ProjectDock> montato nel
  container canvas; stato logOpen.
- i18n: 8 chiavi (dock.notes/history/historyTitle/empty/loading/demoHint/
  noteHint + note.example) × 32 lingue.
Test 13/13: dock in basso a sx (x=114,y=742), Note aggiunge post-it giallo
textbox con testo esempio, pannello cronologia apre/chiude con titolo, in
demo il suggerimento, rotta ?projectId risponde con le azioni del progetto.
NB rendering righe log: stesso pattern di activity-section (già in prod);
il gate demo impedisce di testarlo su /demo → Marco lo vede sui suoi
progetti reali. Screenshot: barretta Note·Cronologia + post-it sul foglio.

## Registrato (19/7, sessantunesima) — BUG import SVG: immagini embedded perse
Marco: "Import SVG non funziona bene. Metti il fix nella roadmap e in
continua che dobbiamo perfezionarla. Nota importante: NON importa le
immagini che sono dentro l'SVG!" → REGISTRATO (non fixato ora, come
richiesto), ma con diagnosi CONFERMATA da test, così quando lo affrontiamo
sappiamo dove mettere le mani.
DOVE: importSvgAsLayers in use-editor.ts (~riga 361) → fabric.loadSVGFromString.
Forme e testi diventano livelli veri; le <image> raster embedded si perdono.
DIAGNOSI (test diag-svg.mjs, fabric 5.3.0-browser): importato un SVG con
un'immagine base64 sia come `href` sia come `xlink:href`:
  • xlink:href (SVG 1.1, Illustrator/Inkscape/Canva classico) → immagine
    importata CON pixel reali (imgHasElement=true). FUNZIONA.
  • href (SVG 2, formato moderno) → oggetto image creato ma SENZA pixel
    (_element vuoto, imgHasElement=false). IMMAGINE PERSA.
  → fabric 5.3.0 riconosce solo `xlink:href`, non il `href` moderno.
CONCAUSE PROBABILI (non ancora testate): immagini con URL ESTERNI (CORS/
rete → falliscono in silenzio → oggetto vuoto aggiunto) e timing async del
callback (risolve prima del load immagini).
PIANO FIX (quando Marco dà l'ok):
  1. Pre-normalizzare l'SVG: DOMParser, per ogni <image> copiare href↔
     xlink:href (mettere entrambi) prima di passarlo a fabric → riconosce
     sempre l'attributo. Fix più semplice e ad alto impatto.
  2. Pre-inline immagini esterne: fetch dell'URL → dataURL base64 nel testo
     SVG prima del parsing (quando CORS lo permette).
  3. Attendere il load reale delle immagini prima di add+save (no oggetti
     vuoti); eventualmente fabric.Image.fromURL manuale per gli <image>.
  4. Se un'immagine non carica: avvisare l'utente (toast) invece di
     perderla muta.
Nessun codice toccato in questa sessione (solo diagnosi + memoria, su
richiesta esplicita di Marco). Test riproducibile: diag-svg.mjs.

## Fatto (19/7, sessantaduesima) — NOTE = TACCUINO del progetto (chiarimento Marco)
Marco: "Aspetta, le note servono per scrivere informazioni importanti
ESTERNE. Es: il cliente ha detto che vuole vederlo quadrato / il cliente
vuole vedere un'altra immagine di sfondo". → Il pulsante Note del dock ora
apre un PANNELLO TACCUINO (non più il post-it diretto): elenco di note
testuali con data, salvate nel DB, esterne al design (mai sul foglio, mai
negli export). Il post-it resta come azione secondaria (icona ambra nel
header del pannello).
- **DB**: tabella project_note (id, projectId, userId, text, createdAt,
  updatedAt) — migrate v4 (IF NOT EXISTS + indice) E nello schema drizzle
  (tabella NUOVA = zero rischio per query esistenti; nel gap deploy→migrate
  GET risponde [] via try/catch, POST 503 pulito).
- **Rotte /api/notes** (montate in route.ts): GET ?projectId (le TUE note
  di quel progetto, max 100, desc), POST {projectId, text ≤2000},
  PATCH /:id {text}, DELETE /:id. Privacy: ogni query filtra userId →
  nessuno legge/tocca note altrui (anche senza check ownership progetto).
- **project-dock.tsx** riscritto: stato interno panel "notes"|"log"|null
  (un pannello alla volta; editor.tsx non passa più open/onToggle).
  Pannello Note: textarea (Ctrl+Enter invia) + Aggiungi, elenco su fondo
  ambra con data, matita→edit inline con salva/annulla, cestino, empty
  state CON GLI ESEMPI DI MARCO ("lo vuole quadrato", "cambiare l'immagine
  di sfondo"), badge conteggio ambra sul pulsante (query attiva anche a
  pannello chiuso), demo→hint. react-query mutations + invalidate.
- i18n: 6 chiavi (dock.notesTitle/notesPlaceholder/notesAdd/notesEmpty/
  notesDemoHint/stickyAdd) × 32.
Test 17/17 — SCOPERTA CHIAVE per i test futuri: /editor/[projectId] è una
pagina CLIENT (useGetProject) senza protezione server → si può montare
l'EDITOR VERO con page.route che mocka GET /api/projects/:id (+ session,
subscriptions, activity) e testare la UI reale in modalità non-demo!
Così il CRUD è stato esercitato sul componente vero: POST col projectId,
badge=1, seconda nota, PATCH inline (id+testo), DELETE mirato, empty con
esempio. In demo: hint, niente textarea, post-it secondario ok, un
pannello alla volta. Screenshot: pannello con nota "quadrato E con logo
grande" + data + badge.
DOPO IL DEPLOY: migrate v4 (crea project_note) + verifica 401 su GET.

## Analisi registrata (19/7, sessantatreesima) — vue-fabric-editor + OpenPencil
Marco: "Studia e dimmi cosa ne pensi" su 2 repo (candidati "miniera").
VERIFICATO su GitHub (non a memoria):
- **vue-fabric-editor** (ikuaitu): MIT ✓, 7.9k★, 764 commit, Vue 3 + TS +
  **Fabric.js** (STESSO NOSTRO MOTORE). Funzioni: PSD/JSON import, PNG/SVG/
  JSON export, livelli, gradienti, undo/redo, guide/righelli, QR/barcode,
  watermark, filtri, i18n, architettura a PLUGIN. Maturità: maturo ma
  RALLENTATO 2025-26 (release archiviate, "no-plugin-core", vue2 dismesso).
  → PUNTO CHIAVE: gli algoritmi girano sull'API Fabric (JS puro), quindi
  sono portabili QUASI diretti in React — solo il wrapping è Vue. Miniera
  IMMEDIATA. Da prendere: PSD import (noi abbiamo solo SVG!), barcode (noi
  solo QR), watermark, pattern snapping/guide/history da confrontare, il
  modello a plugin per organizzare le feature.
- **OpenPencil** (open-pencil/open-pencil): MIT ✓, ~6.6-6.9k★, Vue 3 +
  **Skia/CanvasKit WASM** (NON Fabric) + Yoga + Yjs/WebRTC + Tauri + MCP.
  ⚠️ È un clone di **FIGMA** (apre .fig, design-to-code JSX/Tailwind,
  auto-layout, UI/UX per designer/dev), NON di Canva. Stato dichiarato:
  "Active development, usable today, rough edges" = early-stage, non
  production. → Adottare il suo motore = REWRITE totale (via Fabric): NO.
  Ma l'IDEA ARCHITETTURALE è oro: command layer SERIALIZZABILE + MCP server
  → l'AI invoca operazioni strutturate invece di toccare lo stato UI.
CORREZIONI a Marco: (1) OpenPencil non è "l'alternativa ai cloni React" —
è anch'esso VUE; nessuno dei due dà codice React diretto, il valore è
pattern+algoritmi. (2) Canva-like (noi) vs Figma-like (OpenPencil) sono
prodotti DIVERSI con utenti diversi: non è "più moderno", è "altro".
MIO PARERE (in attesa decisione Marco): tenere Fabric, NON riscrivere.
Prendere da vue-fabric-editor le feature-mancanti (PSD, barcode, watermark)
— alto ROI, stesso motore. Da OpenPencil rubare il CONCETTO: formalizzare
un "command layer" sopra Fabric (noi abbiamo già Editor-object + JSON_KEYS
+ logActivity = a metà strada) + un MCP server → Immaginia pilotabile dagli
agenti. Quello sì sarebbe il differenziante ("non solo Canva con AI, ma
documento manipolabile da agenti"). Nessun codice toccato: solo studio.

## Deciso (19/7, sessantaquattresima) — Marco ACCETTA il piano feature-mining
Marco: "Accetto i tuoi suggerimenti. Inserisci tutto dentro continua.md e
dentro la roadmap. Non voglio che dimentichi nulla." → Il piano dell'analisi
63ª diventa UFFICIALE. Dettaglio completo e in ordine di priorità è in
ROADMAP.md, sezione "FEATURE-MINING vue-fabric-editor + OpenPencil — PIANO
ACCETTATO". Sintesi operativa qui perché nulla vada perso:

DECISIONE FERMA:
- Restare su Fabric.js, NESSUN rewrite del motore.
- Immaginia resta CANVA-like (non Figma-like). Scelta di prodotto.
- Cherry-pick da vue-fabric-editor (stesso motore → port quasi diretto).
- Command-layer + MCP = direzione strategica (da OpenPencil, come concetto).
- Entrambi MIT ok, ma VERIFICARE sempre le dipendenze transitive prima del port.

CODA DI LAVORO (quando Marco dà il "vai" su ognuno):
- **[P1] Import PSD** ← IL PROSSIMO consigliato. Parse PSD → layer → oggetti
  fabric (come importSvgAsLayers). Lib candidate: ag-psd / psd.js (MIT da
  confermare), self-host. Test: PSD multi-layer reale.
- **[P2] Barcode** (jsbarcode MIT) accanto al QR.
- **[P2] Watermark** (testo/logo ripetuto, opacità/angolo, opz. solo export;
  sfrutta excludeFromExport).
- **[P2-strat] Command layer** serializzabile (history-per-comandi + API AI;
  siamo già a metà: Editor-object + JSON_KEYS + logActivity).
- **[P2-strat] MCP server** di Immaginia (agenti pilotano l'editor) — dopo
  il command layer.
- **[P3] Confronto snapping/guide/history** con i loro; **[P3] modello a
  plugin** come riferimento architetturale.

NON FARE: motore Skia/CanvasKit (rewrite), features Figma (.fig, design-to-
code, auto-layout). vue-fabric-editor rallentato 2025-26 → prendere gli
algoritmi, non dipendere dal loro pacchetto.
Nessun codice toccato: solo ROADMAP + CONTINUA (richiesta di Marco).
Prossimo passo naturale: Marco dice "parti con l'import PSD" → si comincia
dalla P1.

## Analisi registrata (19/7, sessantacinquesima) — nutlope/hallmark
Marco: "Studia e dimmi cosa ne pensi" su github.com/nutlope/hallmark.
VERIFICATO: MIT ✓, 12.3k★, luglio 2026 (recentissimo, virale). ⚠️ NON è un
editor né una libreria: è una **SKILL "anti-AI-slop"** per agenti (Claude
Code, Cursor, Codex) — un rule-set che spinge l'AI a generare UI che NON
sembra sfornata dall'AI. 4 verbi: default (build UI), audit, redesign,
study (estrae "design DNA" da un riferimento → file design.md portabile).
22 temi, 65 slop-test gate + self-critique. Stack CSS/HTML/JS (= regole +
esempi, non un'app). Install: `npx skills add nutlope/hallmark` →
~/.claude/skills/hallmark/ (SKILL.md + references/).
RILEVANZA PER IMMAGINIA — due usi distinti:
1. **STRUMENTO DI SVILUPPO (forte, immediato)**: io costruisco la UI di
   Immaginia; hallmark alza la qualità estetica di ciò che genero.
   Installarlo come skill e usarlo per rifinire landing/sito/dashboard →
   meno "generico da AI". Costo ~zero. ⚠️ CAVEAT: l'EDITOR deve restare
   funzionale e FAMILIARE (Canva-like), non "editoriale/artistico": usare
   con giudizio (ottimo per vetrina/marketing e per dettagli spacing/
   tipografia/gerarchia; NON stravolgere la dashboard di lavoro).
2. **ISPIRAZIONE PARZIALE per Magic Design / pannello Stili**: i concetti
   (temi multipli, macrostrutture variate, validation-gate anti-pattern,
   design-DNA extraction) sono rubabili per generare template meno templati.
   ⚠️ MA hallmark è tarato su UI WEB (HTML/CSS, hero/nav/card), non su
   graphic design (poster/social su canvas) → trasferiscono tipografia,
   palette, gerarchia; NON le macrostrutture web. Ispirazione, non trapianto.
NON è codice-prodotto per gli utenti finali.
MIO PARERE (in attesa di Marco): l'uso #1 è la mossa a ROI più alto e
immediato — installarlo come skill di sviluppo e usarlo con giudizio sulle
pagine-vetrina. L'uso #2 = nota d'ispirazione futura per Magic Design.
Nota meta: è una skill per far sì che il lavoro degli AGENTI non sembri
AI-generated — esattamente ciò che serve a me mentre costruisco Immaginia.
Nessun codice toccato: solo studio + memoria.

## Fatto (19/7, sessantaseiesima) — hallmark INSTALLATA come skill
Marco: "sì fallo se non lo hai ancora fatto" (installare hallmark).
INSTALLATA in DUE posti:
1. ~/.claude/skills/hallmark (ambiente corrente) → attiva da subito.
2. **NEL REPO: .claude/skills/hallmark** (SKILL.md 67KB + references/ 28
   file + LICENSE MIT, ~960KB) → VERSIONATA. ⚠️ Il motivo: la sandbox è
   EFFIMERA — l'installazione in home sparisce tra le sessioni; nel repo
   invece ogni sessione futura che clona/apre il progetto se la ritrova.
   PROMEMORIA per le sessioni future: se ~/.claude/skills/hallmark manca,
   `cp -r .claude/skills/hallmark ~/.claude/skills/` e via.
La skill (v1.1.0): regole anti-AI-slop per UI — insiste sulla VARIETÀ
STRUTTURALE (non solo visiva), 22 temi, slop-test, verbi build/audit/
redesign/study. references/: typography, color, layout-and-space,
anti-patterns, macrostructures, motion, microinteractions, genres, themes…
Fuori dalla build Next (niente src/public) → zero impatto sul sito.
USO CONCORDATO (65ª): con GIUDIZIO — per landing/sito/pagine vetrina e
per rifiniture tipografia/gerarchia; l'EDITOR resta Canva-like familiare.
Quando Marco dice "usa hallmark" su un lavoro UI, leggo SKILL.md e applico.

## Analisi registrata (19/7, sessantasettesima) — pbakaus/impeccable
Marco: "Studia e dimmi cosa ne pensi" su github.com/pbakaus/impeccable
(Paul Bakaus, ex-Google, figura frontend di peso; c'è pure un pezzo a16z).
VERIFICATO: **Apache 2.0** ✓, **47.7k★** (4× hallmark!), v3.9.1, 895 commit,
36 contributori → MATURO, production-ready. Stessa CATEGORIA di hallmark
(design skill anti-AI-slop per agenti: Claude Code/Cursor/Copilot/Gemini/
Codex…) MA con un pezzo in più decisivo: un **MOTORE DETERMINISTICO**.
- **CLI senza API key**: `npx impeccable detect src/` (dir/HTML/URL) +
  `--fast --json` → **linter di design che sputa JSON**, ripetibile, CI-able.
  41 detector deterministici: side-tab borders, PURPLE GRADIENTS, bounce
  easing, dark glows (slop) + line length, cramped padding, small touch
  targets, skipped headings, "Inter for everything", gray-on-color.
- 23 comandi /impeccable (craft, audit, polish, critique, animate, typeset,
  layout, colorize, live…). Genera PRODUCT.md/DESIGN.md. Costruisce sulla
  frontend-design skill di Anthropic. Install CC: `/plugin marketplace add
  pbakaus/impeccable` o `cp -r dist/claude-code/.claude your-project/`.
IMPECCABLE vs HALLMARK (appena installata): stessa idea, ma impeccable è
più MATURO (47.7k vs 12.3k, v3.9.1 vs no-release), Apache vs MIT, e ha la
CLI DETERMINISTICA che hallmark non ha. hallmark è più leggero/varietà-
strutturale. SOVRAPPOSTI → rischio rumore/conflitto se attivi insieme.
CAVEAT CONCRETO E ONESTO: impeccable bolla "purple gradients" e "Inter for
everything" come slop — ma il nostro primary è **#7C3AED viola "magia"**
(brand!). → usarlo come CONSIGLIERE, non giudice: il viola è IDENTITÀ, non
slop. E resta tarato su UI WEB, non graphic-design (poster/social).
RILEVANZA IMMAGINIA — due usi (come hallmark ma più forte il #1):
1. **Strumento sviluppo**: la CLI = audit di design OGGETTIVO su pagine
   vetrina/dashboard. Più actionable di hallmark (deterministico, JSON, CI).
2. **Ispirazione**: i 41 detector = spunti per un futuro "controllo qualità
   design" dentro Magic Design (contrasto/tipografia/spacing). Apache 2.0
   permette di ispirarsi/riusare.
MIO PARERE (in attesa Marco): se tenerne UNO oggi → impeccable (maturità +
CLI + Apache). Ma si COMPLETANO: impeccable = audit/linting, hallmark =
generazione con varietà. Vale l'installazione, soprattutto per la CLI.
Nessun codice toccato: solo studio + memoria.

## Analisi registrata (19/7, sessantottesima) — tt-a1i/archify
Marco: "Studia e dimmi cosa ne pensi" su github.com/tt-a1i/archify.
VERIFICATO: MIT ✓, ~18★ su GitHub (nicchia; un aggregatore SEO dice "3K" ma
il dato GitHub è 18), v2.4.0. È una **Claude Skill** (come hallmark/
impeccable per categoria) ma per uno scopo diverso: genera DIAGRAMMI da
testo (architecture, workflow, sequence, data-flow, lifecycle) → output
HTML/SVG single-file, temi dark/light, export PNG/JPEG/WebP(4×)/SVG,
copy-to-clipboard, scorciatoie. Fork di "architecture-diagram-generator".
RILEVANZA IMMAGINIA: BASSA — il meno utile dei 5 repo studiati (19/7).
- FUORI DOMINIO: Immaginia = graphic design Canva-like (poster/social),
  archify = diagrammi TECNICI di software. Utente diverso.
- L'unico angolo IN-TEMA: Canva ha i diagrammi/whiteboard, quindi un giorno
  "DIAGRAMMI DA AI" potrebbe essere una feature legittima di Immaginia
  (parità Canva). MA: (a) archify è architecture-SOFTWARE-specific, non i
  flowchart generici che vuole un utente Canva; (b) produce HTML/SVG
  STANDALONE, non oggetti sul canvas Fabric — motore diverso. Noi lo
  faremmo MEGLIO generando oggetti Fabric NATIVI (abbiamo già 23 frecce +
  forme + testo + connettori): l'IDEA è rubabile, il CODICE no.
- Come strumento meta (documentare l'architettura di Immaginia): io genero
  già Mermaid/SVG nativamente → valore incrementale ~zero.
MIO PARERE ONESTO: carino e con export curati, ma per NOI non sposta l'ago.
Non lo installerei né lo tratterei da miniera. SPUNTO per la roadmap (non
per archify in sé): "diagrammi/flowchart da descrizione AI" come feature
Immaginia, implementata coi NOSTRI oggetti Fabric. Se mai servisse un
motore diagrammi esterno, guardare piuttosto Mermaid o Excalidraw (MIT,
molto più maturi). Nessun codice toccato: solo studio + memoria.

## Fatto (19/7, sessantanovesima) — Diagrammi elevati + CRUSCOTTO stato in roadmap
Marco: "i diagrammi li dovremo usare o trovare alternative, il popolo li
richiede, pensaci. Ora dammi la roadmap aggiornata: evidenzia cosa è da
finire e cosa non è stato fatto."
1. **DIAGRAMMI** promossi da "spunto minore" (nota archify) a FEATURE
   pianificata in ROADMAP (sezione "🔷 DIAGRAMMI / FLOWCHART"). Strada
   consigliata: oggetti Fabric NOSTRI (connettori intelligenti auto-routing
   + diagramma-da-AI con OpenRouter :free → nodi/archi → forme collegate,
   editabili sul foglio). Complementi: Mermaid (import SVG), Excalidraw
   (stile lavagna). archify scartato (motore HTML standalone). Sotto-
   decisione aperta per Marco: partire dai connettori manuali o dal
   diagramma-da-AI.
2. **CRUSCOTTO STATO** aggiunto in CIMA a ROADMAP.md (dopo la legenda,
   prima delle Milestone): tre blocchi — 🟡 DA FINIRE (Fase 2 dashboard,
   Fase 3 onboarding/coach, Fase 4 effetti V2 restanti + da-validare, Video
   V2→CapCut, lingue non-UE+RTL, import SVG immagini, /admin extra),
   ⬜ NON FATTO (feature-mining P1-P3, diagrammi, pannelli VistaCreate, AI
   assistente, magie AI mancanti, dashboard/editor mancanti, Fase 5, M6,
   sorgenti immagini), 🔑 DIPENDE DA MARCO (OAuth, Stripe, SMTP —
   n8n NON più: self-hosted nostro su n8n.primisugoogle.com dal 21/7).
   Legenda estesa con 🟡 "da finire (iniziato)". Data → 19 luglio.
Consegnata la ROADMAP.md aggiornata a Marco (SendUserFile).
Nessun codice toccato: solo roadmap + memoria.

## Fatto (19/7, settantesima) — Sidebar dashboard rifatta + pagina /account
Marco (4 richieste sulla sidebar dashboard): togli billing; rimpicciolisci
e mostra solo icone; feedback+support in basso; aggiungi impostazioni account.
- **sidebar.tsx**: da w-[300px] a **w-[76px]**, border-r, logo = solo Spark
  (il wordmark non ci sta). layout.tsx: lg:pl-[300px] → **lg:pl-[76px]**.
- **sidebar-item.tsx** riscritto SOLO ICONE: quadrato 44px con icona
  centrata (size-5) + TOOLTIP a comparsa a destra (opacity-0→group-hover,
  bg slate-900) + title/aria-label per accessibilità. Prop `accent` per la
  corona gialla.
- **sidebar-routes.tsx** riorganizzato: BILLING TOLTO (resta nel menu avatar
  e ora in /account). Ordine alto: [corona Passa a Pro se free] · Home ·
  Video · **Impostazioni account** (UserCog → /account). Feedback + Support
  spinti IN BASSO con `mt-auto`. Rimosso useBilling (non più usato).
- **NUOVA pagina /account** (dentro (dashboard), eredita la sidebar):
  Profilo (avatar/nome/email da useSession), Abbonamento (= il billing
  traslocato: "Gestisci abbonamento" se Pro via useBilling, "Passa a Pro"
  se free via useCheckout), Lingua (griglia 32 bandiere, setLang live),
  Logout. Testi grandi (regola leggibilità).
- i18n: 9 chiavi (dash.account + account.profile/subscription/language/
  planFree/planPro/manageBilling/freeDesc/proDesc) × 32.
Test Playwright 17/17 — SCOPERTA: /dashboard NON è protetta server-side
(middleware auth senza authorized callback → passa) quindi si TESTA con
sessione mockata! Sidebar 76px, solo icone (label in tooltip opacity-0),
Billing assente, feedback/support in basso (y 238 vs 835), voce account →
/account, main affiancato a 76px. /account: profilo con email, Passa a Pro,
32 lingue, logout, cambio lingua live IT. Screenshot verificati.
Lezione test: /account è rotta NUOVA → prima compilazione dev lenta,
scaldare con curl prima del goto (ERR_ABORTED se navighi durante il build).

## Fatto (19/7, settantunesima) — PROFILO account completo + PIANO SOCIAL approvato
Marco: (1) nella dashboard aggiungere info account: nome e cognome, "per
cosa utilizzi" (foto opzioni Canva), foto avatar; (2) IDEA SOCIAL tipo
FB/Pinterest da sviluppare in roadmap come IMPORTANTE. Ha chiesto la
differenza Pinterest/FB (spiegata: contenuti-vs-persone, segui-vs-amicizia)
e ha scelto il MODELLO IBRIDO: segui libero + amicizia con accettazione
(base per futuri messaggi privati).
PROFILO (LIVE):
- **API /api/users/me**: GET (name/email/image + usage via SQL raw con
  fallback) e PATCH (name, usage enum 6 valori, image = dataURL jpeg/png/
  webp max 160KB validato con regex). Colonna "usage" da migrate v5 —
  FUORI dallo schema drizzle (pattern role/createdAt: il login mai a
  rischio).
- **auth.config.ts**: jwt callback con `trigger === "update"` → rilegge
  name/image dal DB → token.name/picture; session callback propaga → dopo
  il salvataggio la pagina chiama session.update() e NAVBAR AGGIORNATA
  SENZA RE-LOGIN. Modifica additiva, login intatto.
- **/account UI**: avatar 96px cliccabile (input file nascosto, resize
  client 256×256 con CROP QUADRATO CENTRALE → dataURL jpeg 0.85 ~2-40KB,
  overlay camera on hover), campi Nome/Cognome (prefill da GET /me con
  split sul primo spazio; salvati concatenati in user.name), select "Per
  cosa usi Immaginia?" con le 6 OPZIONI DELLO SCREENSHOT CANVA (small-
  business/student/teacher/big-company/nonprofit/personal + "preferisco
  non dirlo"), Salva → PATCH + update() + toast.
- **/admin**: colonna "Uso" nella tabella utenti (usage nella SELECT
  analytics + USAGE_LABELS) → Marco vede CHI sono i suoi utenti.
- i18n: 13 chiavi × 32.
Test 11/11: prefill "Marco Delia"→campi separati, 7 opzioni select, upload
avatar → anteprima dataURL jpeg, PATCH con name="Marco D'Elia" + usage +
image sotto limite, toast. Screenshot ok.
SOCIAL: sezione "⭐ IMMAGINIA SOCIAL — IMPORTANTE" scritta in ROADMAP con
la visione di Marco, il modello ibrido scelto, il perché è una buona idea,
le 4 FASI dettagliate (S1 profili+pubblica+/esplora con snapshot
public_design; S2 like+segui+amicizia pending/accepted+feed; S3 commenti+
report+"USA COME MODELLO" col contatore; S4 notifiche+hashtag+raccolte+
classifica+messaggi privati poi), le regole non negoziabili (privato di
default, moderazione prima dell'apertura, licenza contenuti da scrivere
con Marco, seed della galleria, core editor prima di tutto) e costi zero.
Cruscotto NON-FATTO aggiornato con la voce social. Il profilo di oggi
(avatar+nome+usage) è il MATTONE IDENTITÀ di S1.
DOPO IL DEPLOY: migrate v5 (colonna usage) — FATTO in prod? vedi sotto.

## Fatto (19/7, settantaduesima) — STUDIO campi profilo per il Social
Marco: "manca il gender e l'età, il telefono e l'email pubblica. Fai uno
studio di cosa manca o lo hai già fatto?" → NON era ancora stato fatto (il
piano social copriva le funzioni, non l'anagrafica). FATTO ORA:
**docs/STUDIO-PROFILO-SOCIAL.md** (permanente nel repo). Metodo: inventario
attuale → confronto FB/Instagram/Pinterest/Behance → gap con verdetti.
SCOPERTA: emailVerified ESISTE nello schema NextAuth ma NON è mai stato
attivato → da accendere prima del social (anti-bot; serve SMTP di Marco).
VERDETTI CHIAVE (risposte dirette alle 4 proposte di Marco):
- ETÀ → SÌ come data di nascita per COMPLIANCE (14+ Italia consenso
  digitale), MAI pubblica di default.
- GENDER → SÌ ma FACOLTATIVO e PRIVATO di default ("preferisco non dirlo"
  default; i social di design non lo mostrano mai).
- EMAIL PUBBLICA → SÌ, campo SEPARATO dal login, OPT-IN con avviso.
- TELEFONO → NON ORA (nessuna fase S1-S4 lo usa; GDPR-minimizzazione;
  per la 2FA futura meglio TOTP gratuito che SMS). Rivalutare solo per
  business/marketplace.
+ CAMPI CHE MARCO NON AVEVA CITATO MA SERVONO PRIMA DI TUTTI:
  **username/@handle** (è l'URL del profilo pubblico /u/marco — il più
  importante), bio, paese, sito+link social; Tranche 2: cover profilo
  (disegnabile con Immaginia stessa!), professione, interruttori privacy.
Piano colonne migrate v6 nello studio. ROADMAP sezione social aggiornata
col riferimento allo studio. Nessun codice toccato (solo studio+memoria).
PROSSIMO PASSO NATURALE: Marco dice "implementa la Tranche 1" → migrate
v6 + campi in /account (handle con check unicità, bio, nascita con blocco
<14, gender, email pubblica opt-in, paese, link).

## Fatto (19/7, settantatreesima) — TRANCHE 1 profilo social (LIVE)
Marco: "implementa la Tranche 1". Dallo studio (docs/STUDIO-PROFILO-SOCIAL):
tutti i campi identità che servono PRIMA della Fase S1 del social.
- **migrate v6**: 8 colonne su user (handle, bio, birthdate=date, gender,
  publicEmail, country, website, links=JSON) + INDICE UNIQUE PARZIALE
  `lower(handle) WHERE handle IS NOT NULL` (case-insensitive, i NULL non
  bloccano). Tutte raw, fuori dallo schema drizzle (login mai a rischio).
- **API /api/users/me**: GET esteso (una SELECT raw con tutti i campi,
  birthdate via to_char, links JSON.parse); PATCH esteso con SET DINAMICO
  (sql.join dei soli campi presenti, valori parametrizzati). Validazioni:
  handle formato /^[a-z0-9_]{3,30}$/ + lista RESERVED (admin/api/u/... anti
  conflitto rotte) + UNICITÀ (409 handle-taken); birthdate non futura/anno
  ok; gender enum; publicEmail email; country /^[A-Z]{2}$/; website
  normalizzato (https:// auto); links max 3 puliti→JSON. + **GET
  /handle-available** per il check live.
- **/account UI**: (privati, sezione Profilo) data di nascita con AVVISO
  "almeno 14 anni" se età<14 + gender + nota lucchetto "restano privati";
  (nuova sezione **Profilo pubblico**) @handle con CHECK DISPONIBILITÀ LIVE
  (debounce 450ms, ✓ verde/✗ rosso + anteprima immaginia.com/u/handle),
  bio (300 char + contatore), email pubblica con AVVISO opt-in, paese
  (select con nomi da Intl.DisplayNames localizzati, zero traduzioni),
  sito + 3 link social. Salvataggio manda tutto + session.update().
- i18n: 26 chiavi × 32.
Test 23/23: tutti i campi presenti, paese "Italia" localizzato, handle
'marco' preso→"Già in uso", 'ab'→formato, 'marco_delia'→disponibile,
salvataggio con payload completo (handle/nascita/gender/bio/email/paese/
sito/link), avviso <14. Screenshot ok. migrate v6 in prod: vedi sotto.
DECISIONE registrata: gating social <14 NON applicato ora (il social non
c'è); la data si salva, l'avviso informa. Il blocco vero arriverà con S1.
PROSSIMO: verifica email (emailVerified da attivare, serve SMTP 🔑) prima
del social; poi Fase S1 (profili pubblici + /esplora).

## Fatto (19/7, settantaquattresima) — Lingua in /account: menu a tendina
Marco: "In account la lingua devi mettere in un menu a tendina."
La sezione Lingua era una GRIGLIA di 32 bottoni → ora è un DROPDOWN
(stesso pattern dell'editor): bottone con bandiera+lingua corrente+chevron;
al click lista scrollabile (max-h 320, z-50) con le 32 lingue (bandiera SVG
+ nome + spunta sull'attiva); scelta → setLang + chiude; click-fuori chiude
(mousedown listener su ref). Testid: lang-dropdown, lang-menu, account-lang-
<code> (mantenuto → test esistenti ok). Zero nuove chiavi i18n.
Test 8/8: chiuso a riposo, mostra lingua corrente, aperto=32 con bandiere,
scelta IT cambia+chiude, click-fuori chiude. Screenshot ok. Build+deploy.

## Fatto (19/7, settantacinquesima) — 3 lavori editor + 2 risposte (batch 5 punti di Marco)
Marco (3 screenshot: ricerca "squa", menu Canva, sottomenu ordine livelli):
"parti col social, ma prima sistema questa 3 lavori e 2 domande serie."

**1. Ricerca forme base (shape-sidebar.tsx).** Cercando "square/quadrato"
non compariva il quadrato: la ricerca filtrava SOLO catalogo/icone/decori,
mai le 12 forme BASE (che si vedevano solo a riposo). Aggiunta mappa
BASIC_KEYWORDS IT+EN (quadrato/square, cerchio/circle, rombo/diamond,
stella/star, triangolo, pentagono, esagono, freccia, linea, cuore/heart…)
+ `basicMatches`. In ricerca ora la sezione Forme mostra le base che
combaciano; testid `basic-<id>` (ShapeTool ora inoltra testid+aria-label).

**2. Bordo forme (use-editor.ts + properties-panel.tsx + types.ts).** Due
problemi: (a) le forme nascevano con bordo NERO 2px di default → cambiando
il riempimento restava il contorno nero; (b) nel pannello mancava il
controllo bordo. Fix: le 13 forme piene ora nascono `strokeWidth: 0`
(niente bordo); LINEE e frecce restano intatte (addLine usa Math.max(sw,6),
styled-line/arrow hanno il loro tratto). getActiveStrokeWidth corretto
(0 è valido → niente `|| strokeWidth`, altrimenti "nessun bordo" veniva
scambiato per il default). Nuova sezione **Bordo** nel pannello: spessore
0–40 px digitabile + (se >0) colore con ColorPicker e 8 campioni. Non
compare su testo/immagini. La costante STROKE_WIDTH resta 2 (serve al
pennello Disegna).

**3. Menu ordine livelli stile Canva (editor-context-menu.tsx +
use-editor.ts + types.ts).** C'erano solo "avanti/indietro". Aggiunti
`bringToFront`/`sendToBack` all'editor (il foglio resta SEMPRE in fondo:
getWorkspace().sendToBack() dopo). Menu ora con 4 voci + scorciatoia
mostrata: Primo piano `Ctrl+Alt+]`, Avanti `Ctrl+]`, Indietro `Ctrl+[`,
Secondo piano `Ctrl+Alt+[`, + **Mostra livelli** `Alt+1` (nuovo prop
onShowLayers → onChangeActiveTool("layers")).

**4. Scorciatoie tastiera (use-hotkeys.ts + editor.tsx).** In use-hotkeys
(ha il canvas): ordine livelli Ctrl+]/[ e +Alt per primo/secondo piano
(match su event.code BracketRight/Left → robusto anche su layout non-US) +
Ctrl+D duplica. In editor.tsx un listener leggero per i tasti-strumento a
lettera (V=seleziona, T=testo, R=rettangolo, C=cerchio, L=linea) e Alt+1
livelli, con le difese: mai mentre si digita in un campo o si edita un
testo sul foglio (isEditing), mai con Ctrl/Meta (quelle le fa use-hotkeys).
RISPOSTA a "sono uno standard?": NO, non esiste UNO standard universale.
Photoshop/Adobe è lo standard DE FACTO professionale; Canva/Figma usano un
sottoinsieme più semplice. Le UNICHE davvero universali (già nostre):
Ctrl+C/V/X/Z/Y, Canc, Ctrl+A, Ctrl+G. Sull'ORDINE livelli invece c'è
consenso pieno Canva+Figma+Photoshop: **Ctrl+] / Ctrl+[** (+Alt per gli
estremi) — quelli abbiamo scelto perché sono davvero uno standard condiviso.

**5. RISPOSTA — condividere lo sviluppo con ChatGPT** (doc
docs/CONDIVIDERE-CON-CHATGPT.md). Il repo è PUBBLICO
(github.com/MarcoDeliaBot/immaginia) → lettura libera, nessun permesso da
concedere. MAI condividere i segreti (.env: DATABASE_URL, NEXTAUTH_SECRET,
HF/OpenRouter/Resend key). Prompt-tipo + permessi nel doc.

i18n: +6 chiavi × 32 lingue (ctx.bringToFront/sendToBack/showLayers,
props.border/.color/.width) — 827 chiavi per file, tutte allineate.
Verifica: tsc 0 errori · Playwright 22/22 (bordo, menu 4 voci+scorciatoie,
Ctrl+[ sposta indietro, Alt+1 apre livelli, ricerca square/quadrato/cerchio/
circle/rombo/stella/cuore) · build 17/17 · screenshot 5punti-final.png.
PROSSIMO: **parti col social** (Fase S1: profili pubblici /u/<handle> +
/esplora), richiesta esplicita di Marco dopo questo batch.

## Fatto (20/7, settantaseiesima) — SOCIAL Fase S1: profili pubblici + /esplora + Pubblica
"parti col social" (Marco). Prima infornata del social: la VETRINA.

**Dati.** Nuova tabella `public_design` (schema.ts + migrate v7): SNAPSHOT
pubblico di un progetto (id, projectId UNICO, userId, title, thumbnailUrl,
json, width, height, likeCount/useCount a 0 per S2/S3, publishedAt) + due
indici (recenti, per-autore). Il progetto vero resta PRIVATO: "Pubblica" fa
un upsert dello snapshot (ripubblichi per aggiornare la vetrina). Tabella
NUOVA → sicura nello schema drizzle. Migrate risponde ora anche "public_design".

**API** (nuovo modulo `social.ts`, montato su /api/social):
- GET /explore (pubblico, paginato, recenti) — join autore per nome/@handle/avatar
- GET /profile/:handle (pubblico) — profilo + suoi design. Mostra SOLO campi
  pubblici (mai nascita/gender). Letture in SQL raw (handle/bio sono colonne v6).
- GET /status/:projectId (auth) — è pubblicato?
- POST /publish/:projectId (auth, deve possederlo; serve @handle → altrimenti
  errore "no-handle") — upsert ON CONFLICT(projectId)
- DELETE /publish/:projectId (auth) — ritira
Tutte resilienti: se la tabella non è migrata tornano vuoto, mai 500.

**Pagine pubbliche** (nessun login):
- `/esplora` — griglia masonry stile Pinterest (columns CSS), card con
  anteprima+titolo+autore(chip→profilo)+cuore. Stato vuoto disegnato,
  "carica altri". Vetrina SEO.
- `/u/<handle>` — profilo: avatar, nome, @handle, bio, paese (localizzato
  Intl.DisplayNames), sito/email pubblica/link cliccabili + griglia design.
  Stati: caricamento, 404 "profilo non trovato", vuoto.
Componente condiviso `features/social/design-grid.tsx` (DesignGrid + card).

**Pubblica dalla dashboard.** ProjectsView: nuovi prop opzionali onPublish/
onUnpublish → voci "Pubblica nel profilo" (Globe) e "Ritira" (EyeOff) nel
menu card. Hook use-publish-design.ts (usePublishDesign/useUnpublishDesign):
"no-handle" → toast "scegli prima l'@handle in Impostazioni account". Wire in
projects-section. Anteprima dev (/dev/dashboard-preview) chiama davvero
l'endpoint → bottone testabile end-to-end senza auth.

i18n: +16 chiavi social × 32 lingue (843/ file). Tradotte bene EN+IT+ES+FR+
DE+PT+NL; le altre 25 usano il fallback inglese del runtime (da rifinire).
Verifica: tsc 0 · Playwright 12/12 (esplora con dati+vuota, profilo con
paese localizzato/email, 404, bottone Pubblica che invia il POST) · build
19/19 (nuove /esplora 3kB, /u/[handle] 3.7kB) · screenshot social-esplora /
social-profilo. Deploy + migrate v7 in produzione.
PROSSIMO social: **S2 — interazioni** (mi piace, segui libero, amicizia con
accettazione, feed Seguiti/Scopri).

## Fatto (20/7, settantasettesima) — SOCIAL S1b: Pubblica dall'editor + SEED galleria
Due comodità richieste da Marco dopo S1.

**1. Pubblica dentro l'editor.** Il bottone "Condividi" (navbar) era un semplice
copia-link → ora è un menu a tendina: "Copia link" + (se non è /demo)
"Pubblica nel profilo" e "Ritira dalla pubblicazione". Stessi hook della
dashboard (use-publish-design). Così pubblichi mentre lavori, senza tornare
in dashboard. In /demo le voci Pubblica sono nascoste (nessun progetto vero).
Nuova chiave i18n navbar.copyLink ×32 (844/file).

**2. Galleria seminata.** Nuova rotta admin GET /api/admin/seed-gallery?key=…
(idempotente, ON CONFLICT): crea l'account UFFICIALE @immaginia
(id immaginia-official; "immaginia" è riservato via API) e inserisce un
public_design per ognuno dei 10 template built-in (import dinamico di
builtin-templates → non pesa sul cold-start). Così /esplora e /u/immaginia
non sono più vuoti al primo accesso. Le thumbnail sono i PNG in
public/templates/ (percorsi relativi, serviti dal dominio).

NOTA sandbox: il DB Neon NON è raggiungibile da qui (egress allowlist) → seed
e scritture si verificano solo in produzione (via www.immaginia.com dopo il
deploy), non in locale. Le pagine si testano coi mock.
Verifica: tsc 0 · Playwright 6/6 (menu Condividi con Pubblica/Ritira che invia
il POST; demo senza Pubblica) · build ok · screenshot social-navbar-share.
Deploy + seed-gallery in produzione.

## Fatto (20/7, settantottesima) — SOCIAL S2 (1° pezzo): MI PIACE + slug /gallery
Marco: "procedi con Fase S2" → primo mattone delle interazioni, il "mi piace".
E: "il prodotto è per il mondo, /esplora non va come slug" → rinomino.

**Mi piace.** Nuova tabella `design_like` (id, userId, projectId, UNICO su
userId+projectId) + migrate v8. API social: POST/DELETE /like/:projectId
(login); il conteggio vive su public_design.likeCount ma è RICALCOLATO col
COUNT vero a ogni toggle (funzione recount → zero deriva). explore e profile
ora arricchiscono ogni design con `liked` per l'utente in sessione (auth
OPZIONALE via getAuthUser, query a parte e resiliente: se design_like non è
migrata, niente cuori accesi ma le card restano). Cuore interattivo nel
design-grid: pieno rosso se piaciuto, click = toggle OTTIMISTA (UI subito,
poi riconciliata col conteggio del server); da sloggato l'API dà 401 →
revert + toast "Accedi per mettere mi piace". Helper features/social/like.ts.
i18n +3 chiavi (social.like/.login/.failed) ×32 (847/file).

**Slug /gallery.** La galleria era /esplora (italiano) → rinominata **/gallery**
(neutro/inglese, prodotto mondiale). L'ETICHETTA resta tradotta
("Esplora"/"Explore" via i18n): cambia solo l'URL. `git mv esplora→gallery`,
link aggiornati, "gallery" aggiunto ai riservati, e REDIRECT 308
/esplora→/gallery in next.config (i link già dati a Marco restano validi).

NOTA: DB Neon irraggiungibile da qui → il like scrive solo in produzione;
testato con mock (Playwright 8/8: like/unlike col POST/DELETE giusto,
conteggio, revert su 401). tsc 0, build ok (/gallery 3.5kB). Screenshot
social-likes. Deploy + migrate v8.
PROSSIMO S2: **SEGUI** (tabella follow, contatori, bottone su /u/<handle>),
poi amicizia e feed.

## Fatto (20/7, settantanovesima) — S2 SEGUI + 42 font in più; risposte Stili/Assistente
Marco: 4 punti — segui, tante font, e "se non fatti" l'assistente AI e il pannello Stili.

**SEGUI (S2, alla Instagram, libero).** Tabella `follow` (followerId, followingId,
coppia UNICA) + migrate v9. API social: POST/DELETE /follow/:handle (login;
non puoi seguirti; risolve handle→id). Il profilo /u/<handle> ora restituisce
followerCount, followingCount, isFollowing, isSelf (conteggi COUNT veri,
resilienti). UI profilo: contatori "N follower · N seguiti" + bottone
**Segui / Segui già** (grad viola → outline), nascosto sul PROPRIO profilo,
ottimista, 401→"Accedi per seguire". Helper features/social/follow.ts.
i18n +6 chiavi (853/file). Playwright 11/11.

**42 FONT GOOGLE IN PIÙ (self-hostate, fontsource).** Da 37 a **79 famiglie**:
sans (Roboto, Open Sans, Lato, Raleway, Nunito, Work Sans, Rubik, Manrope,
DM Sans, Quicksand, Josefin Sans, Kanit, Barlow, Outfit, Plus Jakarta Sans),
serif (Merriweather, Lora, PT Serif, Cormorant/EB Garamond, Libre Baskerville,
Crimson Text, Noto Serif), display (Anton, Righteous, Alfa Slab One, Fredoka,
Archivo Black, Staatliches), scrittura (Dancing Script, Great Vibes, Satisfy,
Sacramento, Permanent Marker, Amatic SC, Indie Flower, Shadows Into Light,
Courgette), mono (Roboto Mono, JetBrains Mono, Source Code Pro, Space Mono).
Install @fontsource, @import in fonts.css (400 sempre + 700 dove esiste,
verificato per non rompere il build), nomi nell'array `fonts` (types.ts).
Restano self-hostate (nessuna dipendenza Google, come da regola). Screenshot
fonts-panel (rendono nel loro carattere). Build +~1min (42 pacchetti).

**RISPOSTE ai 2 "se non fatto":**
- Pannello **STILI: GIÀ FATTO** (styles-sidebar.tsx): 14 palette (applicate per
  luminanza) + combinazioni di font titolo/corpo. → avvisato Marco.
- Assistente AI "come funziona" (scrive+parla+GIF): **NON fatto** → task #228,
  prossimo lavoro dedicato (è grosso: Web Speech + GIF + walkthrough).

Verifica: tsc 0 · Playwright 11/11 (follow) + font presenti nel picker · build ok
(/u/[handle] 4.7kB, 79 font). Deploy + migrate v9.
PROSSIMO: assistente AI "come funziona" (task #228), poi S2 amicizia + feed.

## Fatto (20/7, ottantesima) — ASSISTENTE "COME FUNZIONA" (scrive + parla + demo)
Marco (punto 3): l'aiutante AI "come funziona". Costruito da zero.

Pulsante flottante "Come funziona" in basso a destra nell'editor (gemello del
dock Note che sta a sinistra). Apre un pannello che: SCRIVE i passi (11
argomenti: testo, forme, colori, immagine, rimuovi sfondo AI, font, livelli,
template, esporta, pubblica, scorciatoie); mostra una DEMO ANIMATA per ognuno
(micro-animazioni CSS/SVG — le "GIF" ma vettoriali, zero file); LEGGE ad alta
voce (Web Speech, voce nella lingua utente, Ascolta/Ferma); RICERCA per parole.
File: help/assist-content.ts (it+en, ripiego en), help/assist-demo.tsx (scene),
help/help-assistant.tsx (FAB+pannello+voce), montato in editor.tsx. i18n +8
chiavi help.* x32 (861/file).

INFRA: dev server corrotto (404 su main-app.js → pagina bianca, NON il codice) →
risolto con rm -rf .next e test sul server di PRODUZIONE (build+start), stabile.
Playwright 9/9, tsc 0, build 18/18. Screenshot help-list/help-detail. Feature
client (no DB, no migrate).
PROSSIMO: S2 amicizia (richiesta→accetta) + feed Seguiti/Scopri.

## Fatto (20/7, ottantunesima) — S2 AMICIZIA (richiesta → accetta, alla Facebook)
Marco: "procedi con l'amicizia" — il pezzo con accettazione (base per i futuri DM).

Tabella `friendship` (requesterId, addresseeId, status pending|accepted, coppia
UNICA) + migrate v10. API social:
- POST /friend/:handle → invia richiesta, MA se l'altro aveva già chiesto a me
  la ACCETTA (diventa accepted). Idempotente.
- DELETE /friend/:handle → annulla richiesta / rifiuta / rimuovi amico (tutto = via).
- GET /friend/requests → richieste in ARRIVO (join sul richiedente), per l'inbox.
- Profilo /u/<handle> ora ritorna friendStatus (none|pending_out|pending_in|
  friends) + friendCount (COUNT accepted, resiliente).
UI profilo (accanto a Segui → modello IBRIDO segui+amicizia):
- contatore "N amici"; **FriendButton a 4 stati**: Aggiungi → Richiesta inviata →
  (se in arrivo) Accetta → Amici; ottimista, 401→"Accedi per aggiungere amici".
- sul PROPRIO profilo (isSelf): sezione **"Richieste di amicizia (N)"** con
  Accetta/Rifiuta per ognuna (spariscono dalla lista al click).
i18n +8 chiavi social.friend.* (869/file). Helper features/social/friend.ts.

INFRA: continuo a testare sul server di PRODUZIONE (build+start) perché il DB
Neon non è raggiungibile da qui e il dev era instabile. Playwright 13/13
(invia, accetta, rimuovi, inbox accetta+rimozione), tsc 0, build ok. Screenshot
social-friend / social-friend-inbox. Deploy + migrate v10.
PROSSIMO (chiude S2): feed "Seguiti" (novità di chi segui) + "Scopri" (popolari).

## Fatto (20/7, ottantiduesima) — S2 FEED (Seguiti + Scopri): FASE S2 COMPLETA
Marco: "prosegui con S2" → l'ultimo pezzo, i feed. Con questo S2 è CHIUSA.

La galleria /gallery ora è a TRE TAB:
- **Esplora** — i design più recenti (pubblico) → /explore?sort=recent (default)
- **Seguiti** — le novità di CHI SEGUI (login) → nuovo GET /feed/following
  (JOIN public_design × follow su followerId=me); da sloggato l'API dà 401 →
  schermata "Accedi"; loggato ma senza follow → "Non segui ancora nessuno".
- **Scopri** — i più AMATI (pubblico) → /explore?sort=popular (ORDER BY likeCount)
/explore esteso col parametro sort=recent|popular (ORDER BY come frammento sql).
NESSUNA migrate: i feed leggono tabelle già esistenti (public_design, follow).
i18n +8 chiavi gallery.* (877/file).

Verifica: tsc 0, build ok, Playwright 7/7 (3 tab, sort recent/popular giusti,
Seguiti 401→accedi, con-design, vuoto). Screenshot social-feeds. Deploy (no migrate).

═══════════════════════════════════════════════════════════════════════════
FASE S2 — INTERAZIONI: ✅ COMPLETA (mi piace v8 · segui v9 · amicizia v10 · feed).
Il social ora ha: profili pubblici, galleria, pubblica, like, segui, amicizia
(richiesta→accetta), feed Seguiti/Scopri, assistente "come funziona", 79 font.
PROSSIMO: Fase S3 (commenti + "USA COME MODELLO" + coda report in /admin), oppure
le rifiniture S1 (design singolo /d/<id>, badge Pubblico, OpenGraph). Chiedere a Marco.

## Fatto (20/7, ottantatreesima) — S3 (1° pezzo): "USA COME MODELLO" + pagina /d/<id>
Marco: "Fase S3". Parto dal MOLTIPLICATORE (quello che fa girare la community).

**Pagina design /d/<id>** (pubblica, vetrina SEO / link condivisibile):
anteprima GRANDE, autore (chip → profilo), "mi piace", contatore "usato N volte",
dimensioni, e il bottone chiave **"Usa come modello"**. Stati: caricamento,
404, ok. Le card di galleria e profilo ora sono CLICCABILI → aprono /d/<id>
(anteprima+titolo linkati; chip autore e cuore restano fuori dal link).

**"Usa come modello"** (il cuore di S3): POST /api/social/use/:id (login) →
crea un PROGETTO tuo dallo snapshot (json/dimensioni), incrementa
public_design.useCount, ritorna il projectId → il client apre /editor/<id>.
Da sloggato 401 → toast + /sign-in. NESSUNA migrate: la colonna useCount
esisteva già dallo schema S1.
API in più: GET /social/design/:id (dettaglio con liked+useCount).
Helper features/social/use-template.ts (funzione createFromDesign — NON
"useAsTemplate", altrimenti ESLint rules-of-hooks la scambia per un hook e
rompe il build; imparato). i18n +6 chiavi social.use*/design.notFound (883/file).

Verifica: tsc 0, build ok (/d/[id] 3.5kB), Playwright 10/10 (dettaglio, like,
usa-come-modello→editor, 401→sign-in, card→/d, 404). Screenshot social-usemodel.
Deploy (no migrate).
PROSSIMO S3: COMMENTI (design_comment) sotto il design + report/moderazione in /admin.

## Fatto (20/7, ottantaquattresima) — S3 (2° pezzo): COMMENTI + SEGNALA + coda moderazione
Marco: "Procedi". Chiudo S3 col dialogo della community: i COMMENTI sotto ogni
design pubblico, con SEGNALAZIONE e coda di moderazione per l'admin.

**DB (migrate v11):** due tabelle nuove — `design_comment` (id, designId =
id del public_design, userId, text, createdAt; indice su designId,createdAt) e
`comment_report` (id, commentId, userId, createdAt; indice UNICO commentId+userId
così un utente non segnala due volte). Tabelle NUOVE → sicure nello schema
drizzle (nessuna SELECT esistente da rompere). tables[] finisce ora con
…,"friendship","design_comment","comment_report".

**API social (features pubbliche):**
- GET  /social/comments/:designId  (pubblico) — lista con `mine` per l'utente
- POST /social/comments/:designId  (login) — testo 1–500 char, ritorna il commento
- DELETE /social/comment/:commentId (login) — SOLO l'autore; pulisce anche i report
- POST /social/comment/:commentId/report (login) — INSERT ON CONFLICT DO NOTHING
Tutte resilienti (503 se DB giù, mai crash). Helper features/social/comments.ts.

**API admin (moderazione, guardate da allow(c)):**
- GET  /admin/reports — coda: JOIN report×commento×autore×design, GROUP BY,
  reportCount = quante segnalazioni, ordinata per gravità (reportCount DESC).
- POST /admin/reports/:commentId/resolve?action=delete|dismiss — "delete"
  cancella commento+report, "dismiss" archivia solo i report (falso allarme).

**UI:** sezione commenti sotto /d/<id> (features/social/comments-section.tsx):
lista con avatar+@handle+tempo relativo, form (Cmd/Ctrl+Invio invia), OTTIMISTICA
(il commento appare subito, si riconcilia col server); Elimina se è mio, Segnala
se è altrui; 401 → toast + /sign-in. In /admin nuova sezione "Commenti segnalati"
(coda con badge conteggio, bottoni Rimuovi/Ignora, ottimistica) — resta in
italiano perché /admin è la stanza privata di Marco. i18n +10 chiavi
social.comment*/comments.title in tutti i 32 file (it/en/es/fr/de/pt/nl proprie,
EN fallback per gli altri 25).

Verifica: tsc 0, build ok (/d/[id] 5.42kB, /admin 7.12kB), Playwright 19/19
(commenti: lista/aggiungi/elimina-mio/segnala-altrui/vuoto/401→sign-in; coda
admin: mostra/conteggio/delete/dismiss/svuotata). Migrate v11 in produzione.
FASE S3 COMPLETA (usa-come-modello + commenti + moderazione).
PROSSIMO: S4 (notifiche campanella, hashtag/ricerca, raccolte, classifica,
messaggi privati sulla base amicizia) — oppure rifiniture S1 (badge "Pubblico"
sulle card dashboard, OpenGraph SSR per le pagine pubbliche). Roadmap: la PIPETTA
editor resta da fare (segnalata da Marco).

## Fatto (20/7, ottantacinquesima) — S4 (1° pezzo): NOTIFICHE (la campanella)
Marco: "Procedi con la fase 4, poi rifiniture S1 e la pipetta". Parto dalla
CAMPANELLA: è il tessuto connettivo che dà vita a tutto il social già costruito.

**DB (migrate v12):** tabella `notification` (id, userId = DESTINATARIO, type,
actorId = chi ha agito, targetId = dove porta il click, meta = extra tipo titolo/
testo, read, createdAt; indice su userId,createdAt). Tabella NUOVA → sicura nello
schema drizzle. tables[] finisce ora con …,"comment_report","notification".

**Emissione "fire-and-forget":** helper `notify()` in social.ts — MAI a se stessi,
e ogni errore è INGOIATO: se la tabella non è migrata o il DB tossisce, l'azione
vera (like/segui/commento/amicizia) NON si rompe mai. Agganciata a 4 punti:
- like (POST /like) → notifica all'autore del design (tipo "like", link /d/<id>)
- segui (POST /follow) → notifica al seguito (tipo "follow", link /u/<actor>)
- commento (POST /comments) → notifica all'autore (tipo "comment", meta = estratto)
- amicizia: richiesta E accettazione → notifica alla controparte
Helper `publicDesignOwner(by, value)` risolve autore+designId+titolo dal projectId
(like) o dall'id public_design (commento).

**API lettura (login, resilienti):** GET /social/notifications (lista con dati
dell'actor via JOIN + unread), GET /social/notifications/count (badge leggero),
POST /social/notifications/read (segna tutte lette).

**UI:** `NotificationBell` in features/social/ montata nella navbar /dashboard
(sopra la /dashboard che è protetta da login). Badge rosso col numero non letto
(poll leggero ogni 60s); al clic apre un pannello con l'elenco (avatar dell'actor
+ icona per tipo + testo localizzato + tempo relativo), segna tutto letto (badge
via), chiudi cliccando fuori/Esc; ogni riga porta al design o al profilo. Helper
client features/social/notifications.ts (fetch/count/read/link/timeAgo).
i18n +8 chiavi notif.* (con {name}/{title}) in tutti i 32 file (7 lingue proprie).

**TEST — nota importante:** la /dashboard è protetta da protectServer() e il DB
Neon non è raggiungibile in sandbox → impossibile testare la campanella IN SITU.
Creata rotta-arnese `/dev/notif-preview` (client, `notFound()` in produzione come
la già esistente /dev/dashboard-preview) che monta solo la campanella. Test sul
server DEV (non prod: le rotte /dev sono 404 in prod) con endpoint notifiche
mockati.

Verifica: tsc 0, build ok, Playwright 12/12 (badge=3, pannello 4 voci, testi
localizzati per tutti e 4 i tipi, segna-letto→badge via, click→/d/<id>, stato
vuoto). Migrate v12 in produzione (tables contiene "notification").
PROSSIMO (come da sequenza di Marco): rifiniture S1 (badge "Pubblico" sulle card
dashboard, OpenGraph SSR per /d e /u), poi la PIPETTA editor. Restano gli altri
pezzi S4 (hashtag/ricerca, raccolte, classifica, messaggi privati).

## Fatto (20/7, ottantaseiesima) — Rifinitura S1: badge "Pubblico" sulle card
Marco: "poi rifiniture S1". Primo pezzo: sulle card della dashboard si vede a
colpo d'occhio QUALI progetti sono pubblicati (badge verde "Pubblico" in alto a
sinistra sull'anteprima). E il menu contestuale ora mostra SOLO l'azione giusta:
"Pubblica" se privato, "Ritira" se già pubblico (prima mostrava entrambe).

Come: nuovo endpoint GET /api/social/my-published (login, resiliente) → i
projectId che l'utente ha pubblicato. Hook use-my-published (react-query, fetch
grezzo perché le rotte /social nuove non sono nel tipo RPC Hono). In
projects-section ogni progetto prende `isPublic = publishedSet.has(id)`; pubblica/
ritira fanno refetch così il badge si aggiorna subito. ProjectItem +campo isPublic;
badge (data-testid public-badge) nel Thumb; menu condizionato su p.isPublic.
i18n +1 chiave dash.public ("Pubblico"/"Public", 7 lingue proprie) in 32 file.
NESSUNA migrate (legge public_design esistente).

Verifica: tsc 0, build ok, Playwright 7/7 sull'anteprima /dev/dashboard-preview
(badge su pubblicato, assente su privato, menu mostra Ritira per pubblico e
Pubblica per privato, e viceversa nascosti). NOTA test: l'attivazione di una
voce di menu Radix via Playwright è inaffidabile (chiude senza selezionare) →
il toggle reattivo post-clic non è nel test; i 7 controlli coprono la mia logica
(badge + menu condizionale), il percorso reattivo vero usa react-query refetch.
GOTCHA imparato: la /dev/dashboard-preview aveva GIÀ onPublish/onUnpublish
(chiamano l'endpoint vero) → avevo aggiunto un duplicato = build error
"No duplicate props"; rimosso il mio, tenuto l'originale.
PROSSIMO: OpenGraph SSR per /d e /u (anteprime ricche dei link condivisi), poi
la PIPETTA editor.

## Fatto (20/7, ottantasettesima) — Rifinitura S1: OpenGraph SSR per /d e /u
Secondo pezzo delle rifiniture S1: quando qualcuno incolla il link a un design
(/d/<id>) o a un profilo (/u/<handle>) su WhatsApp/Telegram/Facebook/X, ora vede
l'ANTEPRIMA ricca — titolo, autore/nome, descrizione e IMMAGINE (thumbnail del
design / avatar del profilo) — invece del link nudo. Amplifica tutto il social.

Come (pattern Next App Router): le due pagine erano "use client" → non potevano
esporre generateMetadata (che è server-only). Le ho spezzate in:
  • page.tsx = WRAPPER server con `generateMetadata` + `export const dynamic =
    "force-dynamic"`, che rende il figlio client;
  • design-detail-client.tsx / profile-client.tsx = il componente client di prima
    (rinominato, invariato) con tutta l'interazione.
generateMetadata interroga il DB LATO SERVER (query raw su public_design / user) e
costruisce openGraph + twitter (card summary_large_image col thumbnail). RESILIENTE:
try/catch → se il DB non risponde (o in sandbox) torna metadata di default, la
pagina NON si rompe. Verificato in locale: /d/anytest risponde 200 in 0.26s con
<title>Design · Immaginia</title> (ramo di default, DB irraggiungibile in sandbox).

Le anteprime RICCHE si vedranno solo in produzione (DB raggiungibile). Testi OG
in inglese (i crawler non mandano la lingua; l'app è EN-nativa).

Verifica: tsc 0, build ok (/d e /u restano ƒ dynamic, bundle client invariato
5.4/5.6kB), NESSUNA regressione — Playwright test-s3 10/10, test-s3b 19/19,
test-follow 11/11, test-friend 13/13 (le pagine client rendono identiche dentro
il nuovo wrapper). NESSUNA migrate.
VERIFICATO IN PROD (WebFetch su /d/<id> reale): og:title "Untitled project ·
Marco D'Elia · Immaginia", og:description, og:type article, twitter:card
summary_large_image — la query server VERA gira (titolo+autore dal DB). ✅

IMPORTANTE — og:image servita come URL http, non data URL: i thumbnail sono
salvati come data: URL nel DB, e i crawler social (WhatsApp/FB/X) NON scaricano
i data: URL → l'immagine non comparirebbe. Aggiunte due ROUTE che servono
l'immagine coi byte veri: GET /d/<id>/og-image (thumbnail) e /u/<handle>/og-image
(avatar): decodificano il data URL (o redirect se è già http). generateMetadata
punta og:image a queste route (URL relativo → assoluto via metadataBase). Verifica
locale: le route falliscono pulite (500 in 0.02–0.27s, nessun hang) col DB
irraggiungibile in sandbox; in prod servono i byte veri.
PROSSIMO: la PIPETTA editor (eyedropper) — l'ultima cosa della sequenza di Marco.

## Fatto (20/7, ottantottesima) — PIPETTA editor (EyeDropper) — chiude la sequenza
Ultima richiesta della sequenza di Marco ("poi la pipetta"). Nel ColorPicker
(usato da riempimento/bordo/testo) c'è ora un bottone PIPETTA: preleva un colore
da QUALSIASI punto dello schermo — il canvas, un'immagine, altro — e lo applica.

Come: usa `window.EyeDropper` NATIVA (Chromium: Chrome/Edge) — `new EyeDropper().
open()` → `sRGBHex` → onChange. Zero dipendenze. Feature-detect in useEffect (per
non rompere l'idratazione): il bottone compare SOLO dove l'API esiste; su Safari/
Firefox sparisce elegantemente (niente bottone morto). Annullo con Esc = nessun
cambiamento (catch silenzioso). i18n +1 chiave editor.eyedropper (7 lingue) in 32
file. Rotta-arnese /dev/color-preview (404 in prod) per il test.

Verifica: tsc 0, build ok, Playwright 5/5 su /dev/color-preview con EyeDropper
MOCK (l'API vera apre un selettore nativo, non headless): bottone presente +
etichetta it + valore iniziale + clic→colore applicato (#22c55e) + SENZA
EyeDropper il bottone non compare. NESSUNA migrate.
FUTURO opzionale (in roadmap): fallback "pesca dal canvas" (campiona il pixel)
per Safari/Firefox dove EyeDropper non c'è.

── SEQUENZA DI MARCO COMPLETATA ──
"Procedi con la fase 4, poi rifiniture S1 e la pipetta":
✅ S4 avviata (campanella notifiche, LIVE) · ✅ rifiniture S1 (badge Pubblico +
OpenGraph SSR con immagini vere, LIVE) · ✅ pipetta (EyeDropper, LIVE).
PROSSIMO possibile: resto di S4 (hashtag/ricerca, raccolte alla Pinterest,
classifica settimanale, messaggi privati sulla base amicizia).

## Fatto (20/7, ottantanovesima) — S4 (2° pezzo): CLASSIFICA settimanale
Marco: "porta avanti la Fase S4" (dallo spazio Cowork). Scelto il mattone più
sensato: la CLASSIFICA settimanale — riusa tutto (galleria, griglia, like con
createdAt), è in sinergia con le notifiche (ricevi like → sali), e NON serve
migrate.

Nuovo tab **"Classifica"** in /gallery (accanto a Esplora/Seguiti/Scopri): mostra
i design ordinati per **mi piace ricevuti negli ultimi 7 giorni**. I primi 3 hanno
la medaglia 🥇🥈🥉 (gli altri #N), e ogni card "calda" ha un chip **🔥 N** coi like
della settimana. Non si svuota mai: se pochi like recenti, in coda restano i più
amati di sempre; i caldi salgono in cima.

API: GET /api/social/leaderboard (pubblico) — COUNT su design_like con
`createdAt > now() - interval '7 days'`, GROUP BY design, ORDER BY weekLikes DESC,
likeCount DESC, publishedAt DESC; campo `weekLikes` in risposta; markLiked come
/explore; resiliente. UI: design-grid.tsx guadagna `weekLikes` in PublicDesign +
prop `ranked` (passa il rank 1-based) + badge posizione e chip 🔥 nella card;
gallery.tsx tab classifica + urlFor. i18n +4 chiavi gallery.leaderboard* (con {n})
in tutti i 32 file. NESSUNA migrate (design_like.createdAt esiste da v8).

Verifica: tsc 0, build ok (/gallery 4.71kB), Playwright 9/9 (tab, 4 design,
sottotitolo it, 4 badge posizione, oro alla #1, 3 chip 🔥 dove weekLikes>0, la #1
mostra 15, la card a 0 niente chip ma ha il badge).

⚠️ BUG DI PRODUZIONE SCOPERTO E CORRETTO durante la verifica: in prod
/leaderboard (e anche /explore, /feed!) restituivano dati STALE — mancavano
authorHandle, liked, weekLikes. Causa: in Next 14 App Router i **route handler
GET vengono messi in cache statica di default**; il nostro [[...route]] non
dichiarava di essere dinamico, quindi Vercel serviva risposte vecchie (pre-S2).
Non si notava perché i test usano API mockate e la galleria ha pochi design.
FIX: `export const dynamic = "force-dynamic"` in src/app/api/[[...route]]/route.ts
→ tutte le rotte API sempre fresche (giusto: sono dati DB/sessione).

✅ RISOLTO (20/7, con gli screenshot di Marco): era un FALSO ALLARME mio, non un
bug di produzione. Il deploy era SEMPRE andato live regolarmente. La diagnosi
"campi mancanti / cache stantia" era un ARTEFATTO dello strumento di verifica:
le risposte di /explore e /leaderboard pesano MEGABYTE (thumbnail base64 inline)
e WebFetch TRONCA il corpo prima di analizzarlo → i campi dopo il primo
thumbnailUrl gigante (authorHandle, liked, weekLikes) e quelli a fine JSON
(generatedAt) risultavano "assenti" anche se c'erano. LEZIONE PERMANENTE per la
verifica in prod: MAI cercare campi in risposte con base64 inline; usare una
sonda LEGGERA (es. ?page=99 → data:[] vuota, JSON minuscolo) e/o mettere i
marker A INIZIO risposta.
Prove definitive: (1) screenshot di Marco: /api/social/leaderboard risponde coi
dati in prod (l'endpoint esiste SOLO nel codice di oggi → deploy live);
(2) sonda leggera ?page=99: {"data":[],"nextPage":null,"generatedAt":...} col
marker presente e DIVERSO a ogni chiamata (…418415 → …426630) → risposta
dinamica e fresca, niente cache. (3) Il deployment "Ready Stale / 1d ago /
2bbb26e" che Marco vedeva in dashboard era un deployment VECCHIO e superato
("Stale" = non più attivo), non quello corrente.
Il fix force-dynamic RESTA (best practice giusta per API su DB/sessione, zero
costi). CLASSIFICA CONFERMATA LIVE end-to-end. 🎉
SCOPERTA COLLATERALE UTILE (in roadmap): le liste social servono i thumbnail
come base64 INLINE nel JSON → risposte da megabyte per 24 card. Ottimizzazione
futura piccola/alto valore: servirli via URL (la route /d/<id>/og-image esiste
già) e alleggerire /explore//leaderboard//feed.
PROSSIMO in S4: hashtag/ricerca dei design, raccolte alla Pinterest, messaggi
privati (sopra l'amicizia).

## Fatto (20/7, novantesima) — S4 COMPLETA: ricerca+categorie, RACCOLTE, MESSAGGI (+perf)
Marco: "fai tutto porta a conclusione la fase s4". Fatto: gli ultimi 3 mattoni
in un colpo solo + l'ottimizzazione perf scoperta durante la classifica. Una
sola migrate (v13).

**1) RICERCA + CATEGORIE in /gallery (tab Esplora):** barra di ricerca con
debounce 350ms (cerca in titolo, nome e @handle dell'autore — ILIKE con escape
di %_) + chip categorie per FORMATO (Tutti/Post/Storia/Locandina/Presentazione/
Biglietto/A4), dedotte da width×height in SQL (stessa logica di projectKind) →
ZERO migrate. /explore ora accetta `q` e `kind` componibili con sort/page.
NOTA: la voce roadmap "hashtag/categorie+ricerca" è coperta con categorie
automatiche + ricerca; gli hashtag scritti DALL'UTENTE (tag al publish) restano
come rifinitura futura (serve UI publish + colonna tags).

**2) RACCOLTE alla Pinterest (migrate v13):** tabelle `collection` (board
personale) e `collection_item` (designId in raccolta, coppia UNICA). API:
GET/POST/DELETE /social/collections, GET/POST/DELETE items (tutte owner-only,
login). Su /d/<id> bottone **Salva** (segnalibro acceso se già in ≥1 raccolta)
con pannello: le tue raccolte con conteggi (clic = aggiungi/togli, ottimistico)
+ "Nuova raccolta…" (crea e salva subito). In /gallery nuovo tab **Salvati**:
chip per raccolta + griglia della raccolta attiva + cestino (confirm) per
eliminarla. Da sloggato: 401 → invito ad accedere.

**3) MESSAGGI PRIVATI, solo tra AMICI (migrate v13):** tabella `message`
(senderId, recipientId, text, read). API: /social/messages/threads (riduzione
in JS: una conversazione per interlocutore + non letti), /messages/unread-count,
GET /messages/:handle (segna letti all'apertura; se NON amici → friend:false),
POST /messages/:handle (403 not-friends se non amici — il gate è
`areFriends()` su friendship accepted). Pagina **/messages** (client PUBBLICA
senza protectServer, come il tab Seguiti: 401 → accedi → TESTABILE con mock):
colonna conversazioni (avatar, ultimo msg, badge non letti) + chat a bolle
(mie a destra col gradiente) + composer (Invio spedisce, Shift+Invio a capo),
ottimistica, poll 20s. `?to=<handle>` apre la chat diretta. Bottone
**Messaggio** sul profilo di un AMICO (/u/<handle>, solo friendStatus=friends).
Icona BUSTA in navbar dashboard con badge non letti (poll 60s, come campanella).
NOTA UI: /messages è fuori dal gruppo (dashboard) apposta — pagina standalone
con header tipo /gallery.

**4) PERF liste social (dalla scoperta dell'89ª):** helper `lightThumbs()` —
nelle LISTE (explore, leaderboard, feed, profilo, raccolte, dettaglio) i
thumbnail base64 diventano URL `/d/<id>/og-image` (byte veri, cache 1 giorno).
Risposte da MEGABYTE → pochi KB. Bonus: ora le verifiche in prod via sonda
funzionano (niente più body giganti).

i18n: +24 chiavi (gallery.saved*, gallery.cat.all, gallery.search.placeholder,
collections.delete, social.save*, social.message, messages.*) ×32 file, 7
lingue proprie. Riusate dash.preset.* per le etichette categorie.

Verifica: tsc 0, build ok (/gallery 6.56kB, /d 6.45kB, /messages 4.87kB NUOVA).
Playwright NUOVI 32/32: search 8/8 (q+kind componibili, clear, solo su
Esplora), collections 11/11 (salva/togli/crea/tab Salvati/elimina/401),
messages 13/13 (thread, badge, chat, invio con Invio, ?to=, non-amici
composer disabilitato, 401, bottone profilo). REGRESSIONI 62/62: leaderboard
9/9, s3 10/10, s3b 19/19, follow 11/11, friend 13/13. Migrate v13 in prod.
Test in e2e/ (30 file totali).

⭐ **FASE S4 COMPLETA** — il social di Immaginia ora ha: profili, galleria,
pubblica, like, segui, amicizia, feed, usa-come-modello, commenti+moderazione,
notifiche, classifica, ricerca+categorie, raccolte, messaggi privati.
PROSSIMO (idee): hashtag scritti dall'utente al publish; notifica per nuovo
messaggio? (no: la busta basta); rifiniture varie in roadmap (pipetta fallback
canvas, PWA, ecc.).

## Fatto (20/7, novantunesima) — CHIUSURA vera: HASHTAG utente + PIPETTA fallback
Marco (giustamente): "perché non chiudi il lavoro bene?" — avevo liquidato come
"briciole" due cose finibili. Chiuse entrambe, sul serio.

**1) HASHTAG scritti dall'autore (migrate v14):** colonna `tags` su public_design
(stringa JSON; ALTER ADD COLUMN IF NOT EXISTS). L'autore modifica i tag dal
PROPRIO dettaglio /d/<id> (chip con X + campo "aggiungi", Invio o virgola).
Chip cliccabili per tutti → `/gallery?tag=<t>`. In /gallery: legge ?tag e ?q
dall'URL (all'apertura), pill filtro `#tag` removibile, /explore col param `tag`
(match su `tags ILIKE '%"tag"%'`). La ricerca libera `q` ora trova ANCHE nei tag.
API: POST /social/design/:id/tags (owner-only, RETURNING per il check), /design/:id
ritorna `tags`+`mine`. sanitizeTags (minuscolo, no '#', alfanumerico+trattino,
max 10×25char) lato client e server. withTags() enrichment resiliente (usato sul
dettaglio; NON su /explore per non appesantire — lì i tag servono solo nel WHERE).
La colonna è protetta ovunque da try/catch → se non migrata, tag vuoti, mai crash.
NOTA: i tag si mettono DOPO aver pubblicato, dal dettaglio (non ho toccato il
flusso publish/navbar → meno rischio, una sola via di modifica).

**2) PIPETTA fallback canvas (Safari/Firefox):** `editor.pickColorFromCanvas()` —
il prossimo clic sul foglio campiona il PIXEL renderizzato (legge lowerCanvasEl
via getImageData, scala per il ratio backing-store/CSS → robusto con zoom/retina;
skipTargetFind così il clic non seleziona; Esc annulla; canvas "tainted" da
img cross-origin → null gestito). ColorPicker: nuova prop `onPickFromCanvas`; il
bottone compare se c'è la NATIVA **oppure** il fallback; al clic controlla la
nativa AL MOMENTO (niente stato stantio) e usa quella se c'è, altrimenti il
canvas. Cablato in fill/stroke/draw/settings/properties (5 punti). Ora la pipetta
funziona su OGNI browser.
GOTCHA test: il controllo nativa DEVE stare nel click handler (non nello stato
eyeSupported dell'useEffect, che può essere ancora false al primo clic → usava
il fallback per sbaglio). Spostato → risolto.

i18n +1 chiave tags.add ×32. Verifica: tsc 0, build ok (/d 7.03kB, /gallery
6.72kB), Playwright NUOVI 18/18 (hashtag 13/13, pipetta 5/5: nativa vs fallback)
+ regressioni 70/70 (s3, s3b, leaderboard, search, collections, messages).
Migrate v14 (public_design.tags) in prod. e2e/ = 30 file.

⭐⭐ **FASE S4 CHIUSA DAVVERO** (niente briciole): la riga "hashtag/ricerca" è
completa (categorie auto + ricerca libera + hashtag utente), e la pipetta
funziona ovunque. Vedi in ROADMAP l'elenco onesto di cosa resta (backlog EDITOR,
non social — è roba grossa, non briciole).

## Registrato (20/7, novantaduesima) — SISTEMA DI TICKETING in roadmap
Marco: "aggiungi in roadmap/cose da fare un sistema di ticketing per la
risoluzione dei problemi e per rispondere alle segnalazioni". Aggiunto:
- ROADMAP nuova sezione "🎫 SISTEMA DI TICKETING / SUPPORTO" (dopo TURNO
  DATABASE) col design completo: tabelle ticket + ticket_message; ingressi da
  feedback esistenti + comment_report + nuovo form "Contatta il supporto";
  scheda "Ticket" in /admin (coda, thread, risposta, stato/priorità/assegna);
  pagina utente "I miei ticket"; notifica campanella su risposta (tipo
  support_reply); email quando SMTP. Riusa notifiche/ruoli/admin → costo basso.
- Voce anche nella lista "NON ANCORA FATTO" + task #254 nelle cose da fare.
Non ancora costruito: è una registrazione di piano (richiesta esplicita di Marco
"aggiungi in roadmap"). Pronto a costruirlo quando dà l'ok.

## Fatto (20/7, novantatreesima) — AUDIT RIPRESO: sicurezza, build e strategia beta/social
Ripresa l'analisi dopo gli 8 commit che hanno chiuso Social S4. Rivalutazione:
il social è un differenziatore di CORE e il suo ciclo di crescita è stato
registrato in ROADMAP insieme alla decisione di mantenere la beta gratuita e
aperta. Nessuna idea è stata cancellata. Aggiunto anche il piano separato di
collaborazione professionale C1-C4: permessi privati, revisione/approvazione,
versioni e solo infine multiplayer.

Fix applicati durante l'audit:
- SICUREZZA ADMIN: rimossa dal codice la chiave universale pubblica e rimossa
  dalle URL; ora il passe-partout è `ADMIN_SETUP_KEY` nell'ambiente e viaggia
  nell'header `X-Admin-Key`. `SUPERUSER_EMAIL` è configurabile, non hardcoded.
- AUTH: configurazione Edge separata da adapter DB/bcrypt/Credentials Node;
  il middleware non importa più bcrypt o Neon.
- BUILD: Neon riceve una URL locale innocua soltanto quando DATABASE_URL manca
  durante la compilazione; `next build` ora riesce senza collegarsi al DB.
- DIPENDENZE: Next 14.2.4→14.2.35, Hono 4.4→4.12, Drizzle 0.31→0.45,
  Auth.js aggiornato e deduplicato, Nodemailer aggiornato, UploadThing portato
  alla release stabile non colpita dall'advisory, drizzle-kit/postcss aggiornati.
  Audit produzione: da 30 vulnerabilità (2 critiche) a 2 (0 critiche); le 2
  residue appartengono a Next 14/PostCSS interno e richiedono migrazione major.
- IMAGE OPTIMIZER: disattivato su Next 14 per ridurre la superficie degli
  advisory SSRF/cache; le immagini remote vengono servite direttamente.
- QUALITÀ: aggiunti script typecheck/check/E2E Social e workflow GitHub Actions
  per typecheck+lint+build su push/PR; Playwright è ora una dipendenza dichiarata.
- BUG EDITOR: filtro Gamma non cade più per errore nel filtro Saturation;
  rimosso uuidv4 obsoleto usando crypto.randomUUID; corretti i due warning lint.

Verifica in corso: build pulita già confermata dopo auth/DB; seguono lint,
typecheck, audit finale ed E2E Social sulla versione aggiornata.

Completamento verifica/fix dello stesso turno:
- BETA APERTA resa effettiva: `/subscriptions/current` considera attivo ogni
  utente registrato finché `BETA_OPEN_ACCESS` non viene impostata a `false`.
  Nessun pagamento necessario; Stripe e OWNER_EMAILS restano pronti per dopo.
- Anti-spam minimo DB-backed: massimo 8 commenti/minuto e 20 messaggi/minuto
  per utente, risposta 429 con retryAfter.
- Lo schema Drizzle ora dichiara gli indici/unici già presenti in produzione
  per like, follow, amicizie, commenti/report, notifiche, raccolte, messaggi e
  note: meno divergenza fra codice e DB.
- Il workflow Quality esegue anche i 5 E2E Social S4 con Chromium su ogni push/PR.
- Corretto il glob Playwright delle raccolte che non intercettava le rotte
  annidate con le versioni recenti.

RISULTATO FINALE LOCALE: `npm run check` verde (typecheck, lint 0 warning,
build produzione completa); E2E Social S4 **54/54**; audit produzione **2
vulnerabilità, 0 critiche** (prima: 30, di cui 2 critiche). Le residue sono
Next 14 + PostCSS interno e richiedono il futuro turno controllato Next 15+.

Verifica deployment Preview: Vercel ha rilevato che Nodemailer 9 non soddisfa
il peer opzionale `^7.0.7` ancora dichiarato da Auth.js 5 beta. Nodemailer 7 ha
però advisory senza fix: resta quindi Nodemailer 9.0.3 e la sola eccezione è
registrata in `.npmrc` (`legacy-peer-deps=true`), applicata in modo identico da
sviluppo, GitHub Actions e Vercel. La CI usa comunque il comando pulito `npm ci`.

## Fatto (20/7, novantaquattresima) — FIX COLORE LINEE COMPOSTE
Bug segnalato da Marco con screenshot: cambiando da nero ad arancione una linea
con due terminali, diventavano arancioni soltanto parti delle punte mentre il
tratto centrale restava nero. Causa: l'elemento è un Group Fabric composto da
parti che usano `stroke` e parti che usano `fill`; il pannello Colore aggiornava
solo il fill dei figli. Ora `styled-line` è trattato come un unico elemento
cromatico: tratto, punte, barre e marcatori pieni cambiano insieme, mentre i
marcatori outline conservano correttamente l'interno bianco. Anche picker e
serializzazione mantengono il colore reale. Aggiunto E2E dedicato alla CI:
doppia freccia, terminali pieni e terminali outline, **7/7 verifiche**.
Durante la verifica sul build ottimizzato Ã¨ stato corretto anche il menu utente:
se una sessione parziale non contiene il nome, usa email o `?` senza mandare in
errore l'intero editor.

## Fatto (20/7, novantacinquesima) — LIVELLI MAGICI (il "wow" dell'editor)
Un clic e l'immagine si scompone in DUE livelli separati, modificabili
singolarmente: **Soggetto** (scontornato) sopra, **Sfondo** (ricostruito senza
il soggetto) sotto. I due nascono con la stessa posizione, scala e rotazione
dell'originale: si sovrappongono esatti, poi l'utente li sposta/modifica come
vuole (spostare il soggetto, sfocare lo sfondo, cambiare colore, ecc.).

Come funziona, tutto **gratis e nel browser** (nessuna chiave, nessun server):
- Scontorno del soggetto con **MODNet** (transformers.js) — la stessa `removeBackground`
  già usata da "Rimuovi sfondo".
- Sfondo ricostruito con la **Gomma Magica** (`inpaintMasked`, diffusione locale):
  dalla maschera del soggetto si "riempie" l'area lasciata scoperta. Se la
  ricostruzione fallisce, si usa l'originale come sfondo — la scomposizione
  riesce comunque, mai un vicolo cieco.

Aggiunti: `editor.replaceWithLayers(sfondo, soggetto)` (sostituisce l'immagine
attiva con la coppia di livelli, preservandone la geometria e mettendo il
Soggetto sopra e selezionato), il pulsante in toolbar (icona Livelli, appare
con un'immagine selezionata) e il pannello `magic-layers-sidebar` con stati di
avanzamento ("Separo il soggetto…", "Ricostruisco lo sfondo…"). 9 chiavi i18n
× 32 lingue.

Test: E2E dedicato (`test:e2e:magic-layers`, aggiunto alla CI Quality). Poiché
MODNet gira via CDN (bloccata in CI/sandbox), il test verifica DIRETTAMENTE il
cuore dell'operazione — `replaceWithLayers` via `window.__ed` con sfondo+soggetto
finti — e il bottone/pannello in toolbar: **10/10 verifiche**.

RISULTATO: `npm run check` verde (typecheck, lint **0 warning**, build
produzione completa). Suite E2E completa contro il **server di produzione**
(come la CI): editor **10/10 + 7/7**, Social S4 **8+9+11+13+13** — **nessuna
regressione**. Da spedire su main → deploy Vercel automatico.

## Fatto (20/7, novantaseiesima) — PAGINE LEGALI (prerequisito Lancio)
Per aprire Immaginia al pubblico con login Google servono le pagine legali
(Google non approva lo schermo di consenso senza URL Privacy). Create:
- **/privacy** e **/termini**: testo GRANDE e leggibile, corpo AUTORITATIVO in
  italiano + versione inglese per il pubblico internazionale (le altre lingue
  vedono l'inglese: tradurre testi legali in 32 lingue sarebbe impreciso e
  rischioso). Contenuti VERI su misura di Immaginia: account (password solo
  come hash), design salvati, **AI che gira nel browser (immagini mai inviate
  ai nostri server)**, niente vendita di dati, cookie solo tecnici, Vercel
  Analytics anonimo, diritti GDPR, contatto info@immaginia.com.
- Link nel **footer della landing** (colonna "Legale" + riga in fondo) e riga
  di **consenso sul sign-up** ("Registrandoti accetti i nostri Termini · Privacy").
- 3 chiavi i18n (auth.consent, footer.terms, footer.privacy) × 32 lingue.
- E2E dedicato (`test-legal.mjs`, agganciato alla CI dentro test:e2e:social):
  /privacy e /termini rispondono 200, titoli IT/EN corretti, link incrociati e
  navigazione, consenso sul sign-up, link nel footer — tutte le verifiche ✓.

⚠️ Sono una **bozza solida ma da far rivedere a un legale** prima del lancio
ufficiale, e da completare con i dati del Titolare (denominazione/P.IVA: nel
footer c'è ancora il segnaposto `P.IVA IT0000000000`).

RISULTATO: `npm run check` verde (typecheck, lint 0 warning, build); intera
suite E2E di produzione verde — Social **8+9+11+13+13 + legali**, editor
**7/7 + 10/10** — nessuna regressione. Con queste pagine, l'URL Privacy per la
verifica OAuth di Google è pronto (vedi LANCIO.md §4).

## Fatto (20/7, novantasettesima) — RIFINITURE LIVELLI MAGICI
Quattro rifiniture, tre di correttezza + una di scoperta:
1. **Ritaglio supportato**: `replaceWithLayers` ora eredita anche
   width/height/cropX/cropY dell'originale. I due livelli (immagini a
   dimensione naturale piena) mostrano ESATTAMENTE la stessa regione,
   allineati pixel-per-pixel. Prima su un'immagine ritagliata i livelli
   uscivano a dimensione piena, sballati. (Meglio che rifiutare: ora funziona.)
2. **Selezione robusta**: lo scontorno dura secondi; se nel frattempo l'utente
   selezionava un altro oggetto, la vecchia versione sostituiva quello
   sbagliato (o usciva zitta mentre il toast diceva "Fatto"). Ora il bersaglio
   viene CATTURATO al clic e passato esplicitamente; se è stato eliminato,
   errore onesto invece di falso successo.
3. **Undo pulito (1 passo)**: gli autosave intermedi di useCanvasEvents
   (object:added/removed) generavano ~4 voci di storia per una sola
   scomposizione → servivano più Ctrl+Z e si vedevano stati a metà. Ora la
   coppia remove+add+add è racchiusa fra `skipSave`/`pageTransitionRef` (esposto
   `skipSave` da useHistory) e si salva UNA volta: **un solo annulla ripristina
   l'immagine originale unica**.
4. **Coach-mark primo uso**: alla prima immagine selezionata un puntino viola
   pulsa sul bottone Livelli Magici in toolbar per farlo scoprire; sparisce per
   sempre dopo il primo clic (localStorage `immaginia.ml.seen`).

E2E ampliato: da 10 a **21 verifiche** (ritaglio, target esplicito, undo in un
passo, coach-mark). Suite completa verde contro il server di produzione:
editor **7/7 + 21/21**, Social **8+9+11+13+13 + legali** — nessuna regressione.
`npm run check` verde (typecheck, lint 0 warning, build).

## Fatto (20/7, novantottesima) — SCORCIATOIE EDITOR + verifica bug import SVG
**Nudge con le frecce** (mancava del tutto, spigolo UX reale): le frecce spostano
l'oggetto o l'intera selezione attiva di **1px**, con **Shift 10px** (standard
Canva/Figma). Una raffica di frecce è **un solo passo di undo** (salvataggio
debounced 350ms → niente storia intasata). Rispetta gli oggetti **bloccati** e il
testo in modifica (le frecce muovono il cursore, non l'oggetto). Aggiunto anche
**Ctrl+Shift+Z = ripeti** (oltre al già presente Ctrl+Y).

**Bug import SVG (ROADMAP #65): verificato, NON si riproduce.** La diagnosi
storica diceva che le immagini dentro l'SVG si perdevano (fabric vuole
xlink:href, l'SVG 2 usa href). Ho scritto un test che importa un SVG con
`<image href=...>` (SVG 2) E uno con `<image xlink:href=...>` (SVG 1.1):
**entrambi importano l'immagine correttamente** su fabric 5.3-browser. Niente
fix inventato per un non-bug: ho lasciato il test come guardia di regressione
(la migrazione da Canva con immagini funziona) e corretto la nota in ROADMAP.
Se un SVG Canva reale dovesse ancora perdere immagini, serve quel file per
riprodurre.

E2E: nuovo `test-editor-keys` (**9/9**) + `test-svg-import` (**3/3**), agganciati
alla CI in test:e2e:editor-color. Suite completa verde contro il server di
produzione (editor 7/7 + 21/21 + 9/9 + 3/3, Social 8+9+11+13+13 + legali) —
nessuna regressione. `npm run check` verde.

## Fatto (21/7, novantanovesima) — FIX DAL LIVE: motore AI self-hostato
**Bug segnalato da Marco con screenshot**: "Scomponi in livelli" sul live →
toast "Couldn't split the image, try again". Diagnosi: l'outer catch di
onSplit copre di fatto solo `removeBackground` (l'inpaint ha già il fallback
interno) → falliva il MOTORE MODNet. Causa strutturale: transformers.js veniva
importato a runtime dal **CDN jsdelivr** (`webpackIgnore`) — la STESSA
fragilità che aveva già rotto OCR e generatore immagini, e per giunta MAI
verificabile (in sandbox/CI la CDN è irraggiungibile: quel codice non era mai
girato da nessuna parte). Colpiva anche Rimuovi sfondo e Upscale.

Fix (self-host, come già promesso in CONTINUA per l'upscale):
- **Libreria nel bundle**: `@huggingface/transformers@4.2.0` da npm (stessa
  versione della CDN), chunk lazy di webpack — si scarica solo quando serve,
  dal NOSTRO dominio. First Load invariato (demo 91.1kB, editor 747kB).
- **Runtime WASM self-hostato**: `public/ort/ort-wasm-simd-threaded.{wasm,mjs}`
  (13MB, copiati dalla stessa onnxruntime-web dichiarata da transformers),
  `env.wasmPaths="/ort/"`, `numThreads=1`, `proxy=false` (senza COOP/COEP i
  thread sarebbero comunque 1). Solo i PESI del modello (~7MB quantizzato)
  arrivano dall'hub HF alla prima esecuzione, poi cache del browser.
- **Webpack**: alias assoluti al build WEB della lib (l'entry node trascinava
  onnxruntime-node/asyncify irrisolvibili) e al bundle `ort.wasm.bundle.min.mjs`
  (anche per il subpath `onnxruntime-web/webgpu`); regola `parser.url=false`
  SOLO sui file ort (i loro `new URL(…, import.meta.url)` di auto-riferimento
  diventavano asset che Terser non digeriva). Device esplicito `wasm` + `q8`.
- **Override npm**: `onnxruntime-node → empty-npm-package` (postinstall che
  scarica binari nativi da host esterni: inutile nel browser, fragile ovunque).
- **Errore VERO in chiaro** (lezione del generatore immagini) in TUTTI i
  chiamanti: Livelli Magici, Rimuovi sfondo (sidebar + toolbar flottante) ora
  mostrano "messaggio — motivo" e loggano in console. Mai più "non funziona"
  senza sapere perché.

Test nuovo `test-ai-engine` (in CI dentro test:e2e:editor-color): (1) /ort
serve il WASM integro; (2) con l'hub bloccato il toast porta il DETTAGLIO —
e il fallimento arriva dal fetch del MODELLO, prova che la lib bundlata ora si
carica (prima moriva sull'import CDN); (3) **inferenza REALE best-effort**: in
sandbox salta (hub bloccato), in GitHub Actions gira MODNet fino ai 2 livelli
veri — la PRIMA verifica end-to-end del motore mai eseguita. **4/4 in sandbox.**
Suite completa verde (editor 7+21+9+3+4, Social 8+9+11+13+13+legali), lint 0
warning, build ok. Resta su CDN solo pdfjs (pdf-import): follow-up.

⚠️ Per Marco sul live: la PRIMA scomposizione scarica il modello (~7MB) — può
prendere qualche secondo in più; poi resta in cache. Se mai fallisse ancora,
il toast ora dice il MOTIVO: mandamelo.

## Fatto (21/7, centesima) — SECONDO FIX DAL LIVE: "could not be decoded"
Marco ha riprovato dopo il fix del CDN: il toast (ora COL motivo, come voluto)
diceva **"The source image could not be decoded"**. Quindi: libreria bundlata
caricata ✓, ma `RawImage.fromURL` RI-scarica e RI-decodifica l'URL con
`createImageBitmap`, che rifiuta sorgenti che il browser mostra benissimo
(SVG senza width/height intrinseci, blob particolari, URL capricciosi).
Assurdo: l'immagine è GIÀ decodificata sul canvas — la stiamo guardando.

Fix — regola "SE LA VEDI, CE L'HAI" (già usata da Testo-in-livelli):
- `rawImageFromElement(el)` in transformers-runtime.ts: pixel letti
  direttamente dall'elemento già decodificato (drawImage + RawImage.fromCanvas)
  a dimensione naturale — zero rete, zero nuova decodifica, zero CORS.
- `removeBackground(url, sourceEl?)` e `upscaleImage(src, onStatus?, sourceEl?)`
  usano l'elemento quando c'è, con fallback all'URL.
- TUTTI i chiamanti passano l'elemento: Livelli Magici, Rimuovi sfondo
  (sidebar + toolbar flottante), Migliora qualità 2× (properties-panel, che ora
  mostra anche il dettaglio errore).

Test (test-ai-engine, ora **8/8**): riproduzione ESATTA del bug — un SVG senza
dimensioni che `createImageBitmap` rifiuta (premessa verificata) ma che l'<img>
mostra (naturalWidth>0) → col fix il flusso SUPERA la decodifica e arriva al
fetch del modello ("Failed to fetch" con hub bloccato), mai più "could not be
decoded". Suite completa verde (editor 7+21+9+3+8, Social+legali), lint 0
warning, build ok.

## Fatto (21/7, centunesima) — LIVELLI MAGICI COMPLETI (alla Canva)
Feedback di Marco con confronto schermate: sul suo poster (grafica composta:
scritte + icone + foto) la nostra scomposizione soggetto/sfondo produceva due
livelli identici sovrapposti ("è un disastro"), mentre Canva smonta TUTTO —
ogni scritta modificabile, la foto, lo sfondo. Aveva ragione: per una grafica
il valore sta nelle SCRITTE, non solo nel soggetto.

La svolta: i motori c'erano GIÀ tutti, andavano solo orchestrati. Ora un clic
su "Scomponi in livelli" fa TRE cose in sequenza:
1. **SCRITTE → testo modificabile** (OCR tesseract self-hostato — lo stesso
   di "Testo in livelli" — con posizione, dimensione e colore stimato);
2. **SOGGETTO scontornato** (MODNet) — calcolato sull'immagine SENZA scritte,
   così la scritta sovrapposta alla persona non resta incollata al soggetto;
3. **SFONDO ricostruito** senza scritte né soggetto (diffusione + inpaint).

Ingegneria della robustezza:
- **Degradazione elegante**: ogni motore può fallire senza bloccare gli altri
  (niente rete per i modelli? si consegnano comunque le scritte + lo sfondo —
  verificato in e2e). Nessuna scritta E nessun soggetto → errore onesto.
- **Guardia qualità sulla matte**: copertura <0.5% o >92% = soggetto scartato
  (era il "doppione invisibile" del poster di Marco).
- Nuovo `editor.replaceWithDecomposition`: transazione con UN solo undo,
  geometria ereditata (ritaglio compreso — meglio di applyMagicLayers), testi
  mappati con la matrice dell'originale, e alla fine TUTTI i livelli creati
  selezionati (feedback visivo alla Canva). `replaceWithLayers` resta per
  compatibilità.
- Toast finale coi livelli contati: "Fatto! L'immagine ora è in N livelli
  modificabili." 3 chiavi i18n nuove + hint/desc aggiornati × 32 lingue.
- Hook di test `__removeBg` (la guardia del fix decode ora vive a livello
  motore, il flusso UI degrada e non mostra più l'errore grezzo).

Test: e2e Livelli Magici **32/32** — inclusi la composizione completa (sfondo+
soggetto+scritte, selezione multipla, un solo undo) e il **flusso VERO offline**:
immagine sintetica con "CIAO MONDO / IMMAGINIA" → OCR reale estrae le scritte
come textbox, soggetto degradato (hub bloccato), toast "2 editable layers".
Motore AI 8/8. Suite completa verde, lint 0 warning, build ok.

LIMITE ONESTO (per il confronto con Canva): le ICONE/frecce non vengono ancora
staccate come livelli separati (restano nello sfondo). Serve un detector di
oggetti grafici (SlimSAM/connected-components) → è la V3 in roadmap.

## Fatto (21/7, centoduesima) — AVVISO DI USCITA INTELLIGENTE
Domanda di Marco: ricaricando l'editor il browser diceva "le modifiche
apportate potrebbero non essere salvate" — perché? Problema nuovo?
**Diagnosi**: nessun dato a rischio; era l'handler `beforeunload` della base
tutorial, INCONDIZIONATO: chiedeva conferma a OGNI ricarica, anche a lavoro
completamente salvato. Un falso allarme che spaventa (e nasconde l'avviso
VERO quando servirebbe).

Fix — l'avviso ora dice la verità:
- **Sporco a sequenza** in editor.tsx: ogni modifica incrementa `saveSeq`;
  la conferma del server porta `savedSeq` alla sequenza spedita. Avviso SOLO
  se divergono (salvataggio in coda nel debounce 500ms, in volo, o fallito).
- **Flush all'uscita**: il beforeunload fa PARTIRE subito il salvataggio in
  coda (debounce.flush) — se l'utente poi resta, il lavoro è già salvo.
- `useWindowEvents({ isDirty, flush })` spostato da use-editor (che non sa
  nulla dei salvataggi) a editor.tsx, accanto al debounce; senza opzioni
  resta prudente come prima.

Test nuovo `test-save-guard` (in CI dentro test:e2e:editor-color), sonda con
Event("beforeunload") cancelable: lavoro salvato → NIENTE conferma; modifica
in coda → conferma; dopo il PATCH confermato (mock 200) → di nuovo niente; e
il flush fa partire davvero il salvataggio. **4/4**. Suite completa verde
(editor 7+32+9+3+8+4, Social+legali; un flake transitorio del leaderboard in
catena, verde alla riesecuzione singola e in catena), lint 0 warning, build ok.

## Fatto (21/7, centotreesima) — TERZO FIX DAL LIVE: cancello qualità OCR
Marco ha collaudato i Livelli Magici su un poster FOTOGRAFICO difficile
(donna in giacca su montagne innevate + scritte IMMAGINIA sovrapposte):
risultato "un disastro" — sfondo interamente SPALMATO in una sfumatura, un
solo textbox gigante di spazzatura ("a. LY i # PR j l: 5 Ci #", corpo 845!),
nessun soggetto. Catena del disastro ricostruita dallo screenshot:
1. tesseract sulla FOTO ha inventato un blocco spazzatura grande quasi
   quanto l'intera immagine (conf ~45);
2. il vecchio filtro debole (conf>30) l'ha fatto passare;
3. il diffusionFill ha "rammendato" quel box → immagine INTERA distrutta;
4. lo scontorno è girato sulla poltiglia → niente soggetto.
UN blocco cattivo ha avvelenato tutto il flusso.

Fix — `filterOcrBlocks` in magic-layers.ts (vale per i Livelli Magici E per
"Testo in livelli", che aveva lo stesso buco). Regola d'oro: MEGLIO nessuna
scritta che una scritta inventata che danneggia l'immagine. Cancello:
1. confidenza ≥ 60 (testo vero: 70-95);
2. ≥ metà delle parole "vere" (≥2 caratteri alfanumerici, niente "#" "l:");
3. singolo blocco ≤ 50% dell'area e ≤ 60% dell'altezza (i titoli grandi
   delle grafiche social arrivano al 40-50%: LEGITTIMI — tarato col test
   reale, i primi tetti 30/40% bocciavano il flusso OCR genuino);
4. blocchi sommati > 60% dell'immagine → l'OCR delira → niente estrazione.
Il cancello sta PRIMA di ogni modifica ai pixel: un blocco inventato non
tocca mai l'immagine. Hook di test `__mlGate`.

Test: sezione nuova con il caso ESATTO del poster (blocco spazzatura →
scartato; box enorme con testo vero → scartato; 3 blocchi puliti → passano;
parole finte piccole → scartate; "testo ovunque" → nessuna estrazione) +
flusso OCR reale ancora verde. Livelli Magici **37/37**; suite completa verde
(flake transitorio del chain social — collections stavolta — verde da solo e
alla riesecuzione; da tenere d'occhio, forse serve un warm-up nel CI).

Sul poster di Marco ora l'esito atteso: niente più distruzione; soggetto
(donna) scontornato dal MODNet sull'immagine INTEGRA; scritte pulite estratte
solo se lette con fiducia ≥60 (quelle sovrapposte alla persona probabilmente
restano nell'immagine: onesto limite di tesseract sul testo stilizzato →
la strada per la parità piena con Canva è l'OCR V2 PaddleOCR già in roadmap).

## Fatto (21/7, centoquattresima) — "FAI LE PROVE PRIMA": collaudo in prima persona
Marco, giustamente stanco dei giri a vuoto: "Devi fare le prove prima. Entra
nel programma e fa le prove." METODO CAMBIATO: costruita una REPLICA
fotografica del suo poster (montagne rumorose, donna in giacca, cornice,
3 IMMAGINIA) ed eseguito il flusso VERO nell'editor via Playwright, con
SCREENSHOT verificati a occhio prima di riferire qualsiasi cosa.
Nuovo test permanente `test-real-poster` (in CI): motore testo reale,
prova-inpaint coi pixel (sotto il soggetto lo sfondo DEVE cambiare),
flusso completo col soggetto SPOSTATO per mostrare lo sfondo ricostruito.

Cosa hanno rivelato le prove (3 bug reali, tutti risolti):
1. **Tesseract fonde i titoli in UN paragrafo grande come la pagina** (conf
   57 → il cancello lo uccideva → zero scritte). Fix: granularità RIGHE +
   PAROLE (la riga "IMMAGINIA" da sola: conf 92; la parola recupera i titoli
   con simboli intorno). Mai più paragrafi.
2. **Il testo BIANCO sulle foto è invisibile all'OCR** (sull'originale
   leggeva "i"). Fix: PASSATA "INCHIOSTRO BIANCO" — binarizzazione dei pixel
   quasi-bianchi → testo nero su bianco → tesseract lo legge (provato:
   "IMMAGINIA…IMMAGINIA" in 186ms). Fusione delle due passate per
   sovrapposizione (vince la confidenza).
3. **Colore e box sbagliati sui blocchi "inchiostro"**: la stima colore
   sceglieva il GRIGIO delle ombre della neve (visto a occhio nello
   screenshot) e i box portavano code di simboli. Fix: colore campionato dai
   pixel-inchiostro REALI (→ bianco puro) e box stretto per DENSITÀ di
   inchiostro (i granelli di neve non contano); soglia bianco alzata a 246
   (a 238 il campo di neve diventava "inchiostro denso").

RISULTATO VERIFICATO A OCCHIO (screenshot inviati a Marco): 2 IMMAGINIA
estratte come testo BIANCO editabile al posto giusto, soggetto staccato,
sfondo davvero ricostruito sotto (445ms). Suite completa verde (editor
7+37+9+3+8+4+4, Social+legali). Limiti onesti: la scritta SOVRAPPOSTA alla
persona e "studio creativo" (34px) non lette (→ OCR V2 PaddleOCR), cornice/
icone → V3.

PREDISPOSTO il modello LOCALE-PRIMA: public/models/Xenova/modnet/ con le
config (prese via MCP HF); manca solo onnx/model_quantized.onnx (6.6MB,
binario non trasferibile via MCP). Appena Marco lo carica in chat
(https://huggingface.co/Xenova/modnet/resolve/main/onnx/model_quantized.onnx)
lo scontorno diventa self-hostato E collaudabile qui con MODNet vero.

## Fatto (21/7, centocinquesima) — MODNET SELF-HOSTED (modello da Marco) + CI
**Marco ha caricato model_quantized.onnx (6.6MB, byte-identico all'originale
HF)** → installato in public/models/Xenova/modnet/onnx/. Da ora:
- lo scontorno è SELF-HOSTED anche in produzione (niente più download da
  HF per gli utenti: modello dal nostro dominio, prima volta più veloce);
- **l'inferenza REALE gira in sandbox e in CI**: prima verifica assoluta
  dell'intera filiera (lib bundlata + WASM /ort + modello /models). Sul
  cerchio-test MODNet risponde onestamente "nessun soggetto" (matte vuota,
  copertura 0% — corretto: è un matting di ritratti); sul poster replica il
  **flusso completo dal bottone riesce in 9.1s**: "Done! The image is now
  4 editable layers" (Sfondo + Soggetto + 2 IMMAGINIA testo). Screenshot
  poster-4 verificato a occhio.
- test-ai-engine ora esige il modello self-hostato e misura la copertura
  della matte; i casi d'errore bloccano hub E /models (deterministici).

**Gate anti-rumore corto** (dal poster REALE di Marco: livelli spazzatura
"Vi/SA/AL/TY/Li"): testo con ≤3 alfanumerici richiede conf ≥88. Unit test
col caso esatto: Vi(72)/SA(80) muoiono, OK(93) e ROMA(65, 4 lettere) passano.

**CI ROSSA (run #18, screenshot di Marco)**: riprodotta la sequenza esatta
(npm ci pulito + check) → VERDE in locale → il crollo è nella fase e2e sui
runner lenti (stessi flake visti in catena qui: collections/leaderboard,
verdi da soli). Fix strutturale: **e2e/run.mjs** — ogni test della catena ha
UN retry (un flake muore alla seconda corsa, un bug vero resta rosso);
timeout dei punti fragili alzati (collections 15→45s, flusso OCR 180→300s).
Gli script test:e2e:social e test:e2e:editor-color ora passano dal runner
(il workflow non cambia: stessa riga npm run, non serve lo scope workflow).

Suite locale completa VERDE: editor 7+38+9+3+11+4+8, Social+legali. Push →
la CI #19 su questo commit è il banco di prova del fix (Marco: Actions →
run più recente).

## Fatto (21/7, centoseiesima) — OCR V2: PADDLEOCR SELF-HOSTED (il salto vero)
Ordine di Marco: "Procedi con l'upgrade dell'ocr - parti da PaddleOCR". FATTO
e COLLAUDATO. Trucco d'approvvigionamento: il wheel pip `rapidocr-onnxruntime`
(Apache-2.0) CONTIENE i modelli PP-OCRv4 in ONNX → estratti (det 4.7MB + rec
10.9MB) + dizionario 6623 caratteri tirato fuori dai metadata protobuf del
modello → tutto self-hostato in public/models/rapidocr/.

- **src/lib/paddle-ocr.ts**: porting 1:1 del pipeline RapidOCR in TS —
  BGR + mean/std 0.5, det min-side 736 (multipli di 32), DBNet postprocess
  (componenti connesse + box_thresh 0.5 + unclip 1.6), rec 3×48×W con CTC
  greedy decode; fusione parole→righe con spazi in ordine di lettura
  ("studio" + "creativo" = "studio creativo"). Gira su onnxruntime-web GIÀ
  self-hostato (/ort). Sessioni e dizionario cache-ati.
- **magic-layers.ts**: Paddle è il motore PRIMARIO (lazy import); se non legge
  nulla o fallisce → riserva tesseract dual-pass (immutata). Il worker
  tesseract non si carica nemmeno quando Paddle riesce.
- **Colore Otsu** per i box Paddle: due classi di luminanza, il testo è la
  MINORITARIA — la vecchia stima usciva azzurro-cielo/nero sui fondi foto.
- Fix collaterale in next.config: un alias RELITTO (forma relativa, bloccata
  da "exports") sovrascriveva nel ramo client quello assoluto — emerso col
  primo import diretto di onnxruntime-web.

RISULTATO SUL POSTER REPLICA (asticella di Marco): **4/4 scritte in 3.6s** —
"IMMAGINIA" (bianco ✓), "**studio creativo**" (bianco ✓ — IL caso che
mancava), "MMAGINIA" centrale sovrapposta alla donna (perde la I per la
cornice; colore grigio-azzurro: limite noto), "IMMAGINIA" basso (bianco ✓).
Con tesseract erano 2, all'inizio 0. Flusso completo dal bottone: "5 editable
layers" in 7.2s. Asticella nei test permanenti: 'studio creativo' e ≥2
IMMAGINIA OBBLIGATORI (test-real-poster, 10/10). Suite completa verde
(editor 7+38+9+3+11+4+10, Social+legali). "Testo in livelli" (pannello
proprietà) eredita il V2 gratis (stesso decomposeFlatImage).

Nota business (Marco): tutto GRATIS per tutti; per i Pro valutare modelli
commerciali → lista costi/opzioni da preparare (task #278). Prossimo blocco
concordato: LIBRERIA FORME da repo MIT/Apache (task #279).

## Fatto (21/7, centosettesima) — LIBRERIA FORME V2 + runner CI parallelo
**Forme (ordine di Marco, screenshot IMG.LY)**: prima una ricognizione GitHub
onesta — l'ecosistema MIT offre ICONE (Tabler ~6.000, Heroicons…, che la
ricerca di Immaginia carica GIÀ: ~10.000 icone MIT on-demand), NON set di
forme piene da editor: quelle di IMG.LY/Canva sono proprietarie. Quindi
GENERATORI PARAMETRICI nostri (matematica, ricolorabili, zero licenze):
`starPts` (stelle a N punte) e `rosettePts` (lobi morbidi r(θ)=R·(1−a+a·cos kθ)).
**18 forme nuove** nel catalogo: star-4/6/8, sigillo zigzag (24 punte), burst,
sole a raggi, trifoglio, quadrifoglio, badge smerlato, anello, cornice
quadrata (ring), nuvola, goccia, mezzaluna, fulmine, scudo, ovale, quarto di
cerchio — stessa architettura `SHAPE_CATALOG` (anteprima e oggetto fabric da
un'unica definizione). **Ricerca con parole ITALIANE**: campo `keywords`
(it+en) su nuove E vecchie forme ("fulmine", "sigillo", "nuvola"…), filtro
sidebar aggiornato. Verificate A OCCHIO (screenshot pannello: rese pulite,
stile IMG.LY) + e2e `test-shapes` 5/5 (18 forme entrano, vettoriali,
ricolorabili, ricerca it).

**CI ancora rossa (❌ su c2161d9 nello screenshot repo di Marco)**: chiesto a
Marco il log del job (Actions → run rossa → static-checks → ultime righe +
durata). SOSPETTO FORTE: `timeout-minutes: 15` nel workflow — le suite ora
contengono inferenze reali (OCR Paddle, MODNet) e sforano il budget. Non
posso toccare i workflow (token senza scope): il runner e2e ora va in
PARALLELO a coppie quando CI=true (contesti indipendenti, stesso server),
retry seriale dei falliti; in locale resta seriale. Se il log conferma il
timeout, la riga `timeout-minutes: 15 → 30` la cambia Marco.

Suite locale completa verde (editor 7+38+9+3+11+4+10+5, Social+legali).

## DA SISTEMARE (21/7) — FORME V2 FATTE MALE
Marco ha bocciato le 18 forme parametriche appena aggiunte: "fanno schifo,
sei stato un incompetente". Ha ragione — l'estetica non è a livello
IMG.LY/Canva: proporzioni e curve sgraziate, forme legnose (le rosette
generate a 144 lati campionati, i badge, gli archi approssimati). Ho
verificato che ENTRANO e si colorano, ma NON ho giudicato bene la qualità
visiva prima di spedirle. Errore mio.

DA RIFARE (task #280, segnato anche in ROADMAP → "DA SISTEMARE SUBITO"):
- curve Bézier morbide vere, non poligoni a molti lati;
- proporzioni tarate a occhio forma per forma, confronto diretto con IMG.LY;
- valutare l'import di set SVG REALI con licenza MIT/Apache invece di
  generare tutto (le forme "belle" pronte sono spesso proprietarie: cercare
  bene fonti davvero libere prima di reinventarle);
- il test-shapes va esteso a un giudizio estetico (o almeno anteprime da
  rivedere a occhio prima del commit).
Il codice è in src/features/editor/utils/shapes.ts (blocco "LIBRERIA FORME V2")
e nella ricerca keyword del pannello Elementi.

## Fatto (21/7, centottesima) — BASELINE AFFIDABILITÀ + SICUREZZA
Ripresa completa dopo l'audit autonomo, senza cancellare funzioni né backlog.

**CI e collaudi**
- workflow con `AUTH_SECRET`/`AUTH_URL` esclusivamente E2E: Auth.js non manda
  più `/sign-up` in errore in GitHub Actions;
- test legali indipendenti dalla lingua della macchina (`en-US` esplicito);
- test AI non esegue più un intero OCR per verificare un errore modello:
  12/12 in ~4s invece di ~180s, mantenendo l'inferenza MODNet reale;
- runner E2E con output in streaming, nome del file, timeout 6 minuti e retry:
  un processo browser bloccato ora è identificabile e viene terminato;
- **bug PaddleOCR trovato con una prova reale**: `dict.txt` usa CRLF, ma il
  decoder separava solo su `\n`; il `\r` invisibile trasformava `IMMAGINIA`
  in `I M M A G I N I A`, poi il gate qualità la scartava. Fix con splitlines
  Windows/Linux. Livelli Magici 38/38; poster reale 10/10, 4 scritte incluse
  `studio creativo`, ~1.2s OCR e ~2.3s flusso completo.

**Framework e dipendenze**
- Next.js **14.2.35 → 15.5.20** (patch di sicurezza corrente), route dinamiche
  migrate ai `params` asincroni, tracing ristretto alla root del progetto;
- middleware Auth.js sul runtime Node stabile di Next 15.5 e fuori da API,
  asset, modelli e font: spariti i warning Jose/Edge e il costo sugli asset;
- lint migrato da `next lint` deprecato a ESLint CLI;
- Playwright **1.55.0 → 1.61.1**; PostCSS forzato a 8.5.20;
- `npm audit --omit=dev`: **0 vulnerabilità**. Restano 4 moderate soltanto nel
  loader esbuild obsoleto transitivo di Drizzle Kit (strumento sviluppo, mai
  nel runtime; npm propone un downgrade incompatibile, quindi non forzato).

**Hardening account e HTTP**
- il token di recupero usa `AUTH_SECRET` (fallback legacy `NEXTAUTH_SECRET`);
  in produzione senza segreto fallisce chiuso, mai più segreto pubblico;
- password nuove/reset: minimo 8, massimo 72 caratteri; messaggio aggiornato
  in tutte le 32 lingue; gli account vecchi continuano a poter accedere;
- email normalizzate e confrontate case-insensitive (risolto anche il bug
  `Marco@...` registrato ma non più trovabile al login);
- rate limit gratuito in memoria: login, registrazione, recupero e reset;
  `429` con `Retry-After`; risposta recupero non rivela account esistenti;
- indice univoco case-insensitive su email nello schema, nella migrazione
  Drizzle idempotente `0001_security_foundation` e nell'admin migrate;
- header globali: HSTS, nosniff, SAMEORIGIN, referrer restrittivo,
  Permissions-Policy e protezioni legacy;
- `.env.example` completato per Auth URL, SMTP/Resend e provider AI opzionali.

**Verifica finale locale**
- typecheck + ESLint + build Next 15: verdi;
- Social/legali/sicurezza: 8+9+11+13+13+16+9, tutti verdi;
- Editor: 7+38+9+3+12+4+10+5, tutti verdi;
- nuovo `test-security`: 9/9; audit produzione: 0.

Backlog, forme V2 bocciate e nuove idee restano registrati: questo blocco
stabilizza il nucleo, non riduce la superficie del prodotto.

## RICHIESTE MARCO (21/7) — batch registrato
Marco ha mandato un blocco di richieste (dashboard, template, social, studi).
Registrate una per una qui e in ROADMAP → "RICHIESTE MARCO (21/7)".

### #281 — Anteprima multi-pagina al hover (dashboard) — ⬜ da fare
Richiesta testuale: «quando c'è un progetto con più pagine, al passaggio del
mouse elegantemente devo poter vedere tutte le anteprime».
Stato oggi: la card mostra UN solo `thumbnailUrl` (JPEG della pagina attiva,
salvato a ogni autosave — `use-editor.ts`). Il badge "N pagine" c'è già
(`projects-view.tsx` → `pages-badge`, calcolato da `pagesCount`), ma le pagine
oltre la prima non hanno anteprima. Le pagine stanno dentro `project.json` come
envelope `{v:2, activePageId, pages:[{id,name,json}]}` (`utils/pages.ts`) →
per l'anteprima di TUTTE serve un thumbnail per-pagina, che oggi non esiste.
Piano (in ROADMAP): rendere le pagine on-hover a mini-canvas (zero storage,
con cache) e/o generare mini-JPEG per-pagina al salvataggio; UX = striscia di
mini-anteprime che scorre dolce al passaggio del mouse. NON ancora implementato
(solo registrato, come chiesto).

### #282 — Link al Community nella home — ✅ FATTO E LIVE
Aggiunto `<a href="/gallery">Community</a>` nella **nav** e nel **footer** della
landing (`_landing.html`). Verificato con Playwright (chromium reale):
nav 1 link + footer 1 link, clic → `/gallery`, 0 errori JS; `/gallery` risponde
200 anche da ospite. Typecheck verde. Commit su main → deploy Vercel.

### #283 — Come aggiungere i template + verità su `#template` — ✅ RISPOSTO
Guida in `docs/COME-AGGIUNGERE-TEMPLATE.md`. Scoperte chiave:
- `immaginia.com/#template` (landing) = **8 mockup finti** (gradienti CSS
  statici), NON dinamici; "4.000+" è copy, non un conteggio. I template veri e
  dinamici sono in dashboard (DB, `/api/projects/templates`) e nell'editor
  (10 built-in + DB, `template-sidebar.tsx`).
- Oggi si aggiungono SOLO via repo (`BUILTIN_TEMPLATES` + JSON + PNG): l'ho
  verificato, `isTemplate` viene solo LETTO, mai scritto dall'app.
- Proposto (attende ok Marco): bottone admin **"Rendi Template"**
  (`POST /api/projects/:id/make-template`) per pubblicare template dinamici con
  un clic; e rendere **vera** la sezione `#template` della landing.

### #284 — Studio modello social — ✅ CONSEGNATO
`docs/STUDIO-MODELLO-SOCIAL.md`. Tesi: non copiare un social, chiudere il
**ciclo chiuso** (Crea→Pubblica→Scopri→Remixa→Assumi→Impara). Behance (ossatura,
tool-native) + Pinterest (scoperta) + Fiverr (gig) + TikTok (ranking, non
formato). Abbiamo già S1-S4 (~70%): mancano S5 scoperta/ranking, S6 profilo-
portfolio, S7 GIG (delicata: pagamenti/legale/escrow), S8 video, S9 Scuola.

### #285 — Studio critico "curriculum" — ✅ CONSEGNATO
`docs/STUDIO-CURRICULUM.md`. Verdetto critico: **NO** al CV formale multi-persona
in account setting (LinkedIn-lite, data-entry morto, GDPR, fuori missione).
Spacchettato in: (A) profilo-portfolio = vero CV del creativo (= S6); (B)
categoria template **"Disegna il tuo CV" + AI** (quick win, porta studenti);
(C) per professore/scuola/società non un CV ma **Pagine/Badge** verificati.
Ordine consigliato: B → A → C.

**Ancora aperti (non in questo batch):** #280 forme V2 da RIFARE; #278 lista
modelli AI commerciali + costi per il piano Pro.

**Nota per la prossima sessione di CODICE:** il commit remoto `5a9b9bf` ha
aggiornato **Next 14.2.35 → 15.5.20** e **Playwright 1.55 → 1.61.1** (+ route ai
`params` async, sicurezza account, rate-limit, header). Il `node_modules` locale
va reinstallato (`npm install`) prima di ricompilare/rilanciare il server.
## Fatto (21/7, centonovesima) — SUPPORTO, COLLABORAZIONE E GUARDRAIL SOCIAL
Secondo blocco dell'audit autonomo, sempre senza cancellare funzioni o idee.

**Supporto professionale**
- nuove tabelle/migrazione ticket + ticket_message; creazione atomica del
  ticket e primo messaggio; bootstrap idempotente automatico sul primo uso
  (il deploy non dipende da /admin/migrate);
- /support: elenco richieste, apertura, categorie, stati e thread utente;
- /admin/tickets: coda filtrabile, priorità/stato/categoria, thread,
  risposta e presa in carico; notifica support_reply in campanella e email
  opzionale via SMTP;
- feedback e segnalazioni social alimentano la coda mantenendo intatte le
  tabelle/coda precedenti. Rate limit anche sul feedback anonimo.

**Collaborazione asincrona professionale (C1-C3 V1)**
- dall'editor il Condividi crea un link cliente privato con token casuale
  (solo SHA-256 nel DB), ruolo viewer/commenter/approver, scadenza e revoca;
- /review/<token>: anteprima senza account/editor, commenti appuntati con
  coordinate normalizzate, richiesta modifiche e approvazione;
- /collaboration/<projectId>: gestione link, risolvi/riapri commenti,
  stato revisione, versioni automatiche e ripristino; prima di un restore si
  salva lo stato corrente, quindi non si perde mai la versione sostituita;
- migrazioni Drizzle idempotenti 0002/0003 e bootstrap serverless.

**Crescita social con sicurezza**
- rate limit globale su tutte le mutazioni social, oltre ai limiti specifici
  già presenti su commenti/messaggi;
- blocca/sblocca e silenzia/riattiva profili: il blocco tronca follow e
  amicizia, impedisce nuove interazioni; blocchi e silenziamenti filtrano
  esplora, classifica, feed e commenti;
- report professionale su profili e design (motivo + dettagli), deduplicato
  per utente e inoltrato automaticamente ai ticket di moderazione;
- migrazione 0004, tabelle user_safety/social_report, bootstrap
  automatico. Nuovo /api/health con liveness e readiness DB non cacheate.

**API e affidabilità aggiuntive**
- limiti uniformi e dimensioni massime su generazione immagini, rimozione
  sfondo, testo, traduzione, Magic Design/deck e gomma magica;
- recupero password con DB indisponibile: ora 503 controllato, mai eccezione
  grezza né enumerazione account;
- script Drizzle portabili npx (prima richiedevano Bun non installato);
- snapshot creato prima del link review e link creato per ultimo: nessun
  token orfano se un passaggio intermedio fallisce.

**Verifica**
- precedente push 5a9b9bf: CI GitHub
  [29829974980](https://github.com/MarcoDeliaBot/immaginia/actions/runs/29829974980)
  completamente verde (check + suite social/editor);
- nuovo test-support-collaboration: 11/11;
- suite social/legali/sicurezza completa: 92 verifiche verdi;
- suite editor completa: 88 verifiche verdi, incluso bug colore 7/7,
  Livelli Magici 38/38 e poster reale 10/10;
- npm run check: typecheck, ESLint e build Next 15 verdi. Unico warning:
  import.meta interno a Transformers.js, noto e non bloccante.

## Fatto (21/7, centodecima) — FORME V2.1 RIDISEGNATE (#280)
Ripresa la bocciatura estetica senza cancellare nessuna delle 18 forme.

- sostituito il poligono da 144 vertici delle rosette con path Bézier chiusi,
  molto più leggeri e con bordo esterno pulito;
- ridisegnati a vista trifoglio e quadrifoglio fino a ottenere petali leggibili
  anche in miniatura; badge smerlato più regolare;
- stella a quattro punte resa una scintilla curva; stelle 6/8, sigillo e burst
  ritarati; il burst è intenzionalmente irregolare per distinguerlo dal sole;
- sole ricostruito con disco e 16 raggi separati ma in un unico oggetto Fabric;
- anello e cornice quadrata hanno margini e spessori coerenti, la cornice ha
  angoli arrotondati; nuvola, goccia, luna, fulmine, scudo, ovale e quarto di
  cerchio ridisegnati forma per forma;
- nessuna copia proprietaria e nessuna dipendenza/licenza aggiunta.

**Gate qualità aggiunto:** `test-shapes` dispone automaticamente tutto il set
su una griglia 6×3 e salva `immaginia-shapes-v2.png`. La tavola è stata aperta
e controllata a dimensione reale; due iterazioni iniziali di trifoglio e
quadrifoglio sono state scartate proprio grazie al controllo visivo. Test
funzionale 5/5, typecheck ed ESLint verdi. Task #280 chiuso.

**Manutenzione CI collegata:** `actions/checkout` v4 e `actions/setup-node` v4
venivano eseguite forzatamente con un runtime Node 20 deprecato. Aggiornate alle
versioni ufficiali Node 24 (`checkout@v5`, `setup-node@v6`); il progetto resta
testato su Node 20, cambia soltanto il runtime interno delle action.

## Fatto (21/7, centoundicesima) — ANTEPRIME MULTI-PAGINA DASHBOARD (#281)
Implementata la richiesta di Marco registrata nell'ultimo batch remoto.

- i progetti con più pagine mostrano un chip numerico direttamente sulla
  miniatura; hover/focus apre un overlay elegante 2×N, scorrevole, con tutte le
  pagine nell'ordine corretto e numero visibile;
- su touch il chip apre/fissa l'overlay e un secondo tap lo richiude;
- rendering **on-hover** dal JSON già nel progetto: nessuna migrazione, colonna
  o duplicazione di storage. Fabric viene importato in un chunk dinamico solo
  al primo uso, quindi la dashboard iniziale cresce di circa 1 KB, non del peso
  dell'editor;
- rendering in batch da 3 per non bloccare il browser, limite 30 pagine, mini
  PNG da 120 px; cache LRU di 12 progetti invalidata quando cambia
  `updatedAt`/JSON;
- `renderPageThumbnail` ora ha un timeout di 4 secondi: una risorsa remota rotta
  lascia il placeholder della singola pagina, senza appendere tutta la card;
- la pagina preview E2E resta 404 sul deploy normale ed è esposta in produzione
  soltanto nel build CI con `NEXT_PUBLIC_E2E=true`.

**Verifica:** nuovo `test-dashboard-pages` 6/6 (otto miniature Fabric reali,
ordine, hover, apertura/chiusura touch) con screenshot
`immaginia-dashboard-pages.png`; suite social/supporto aggiornata 98/98,
typecheck, ESLint e build Next 15 verdi. Anche il blocco forme/CI precedente è
verde sul runner GitHub
[29835114280](https://github.com/MarcoDeliaBot/immaginia/actions/runs/29835114280),
con `checkout@v5` e `setup-node@v6` e senza il precedente avviso Node 20.

## Fatto (21/7, centododicesima) — RENDI TEMPLATE DINAMICO
Chiuso il pezzo mancante descritto in `docs/COME-AGGIUNGERE-TEMPLATE.md`.

- menu ⋯ della card: **Rendi template / Togli dai template**, visibile solo a
  `admin` e `superuser`; badge Template immediato sulla card;
- endpoint `POST|DELETE /api/admin/templates/:projectId`: controllo ruolo,
  ownership del progetto e miniatura obbligatoria; la chiave setup conserva
  l'accesso operativo globale, gli utenti normali ricevono 401;
- pubblicazione forza `isPro=false`, coerente con la beta gratis per tutti;
- invalidazione automatica di progetti e template: la nuova voce compare in
  dashboard e pannello editor senza refresh manuale né deploy;
- rimozione dal cestino esclusa dal feed template; paginazione validata
  (pagina ≥1, limite 1–100); log attività template.publish/unpublish;
- quattro nuove stringhe UI presenti in tutte le 32 lingue (italiano curato,
  fallback inglese nelle altre).

**Verifica:** typecheck, ESLint e build Next 15 verdi; test dashboard esteso a
11/11: otto preview reali, touch, POST, badge, DELETE e rifiuto non-admin;
suite social/supporto complessiva 103/103.

## Fatto (21/7, centotredicesima) — LANDING TEMPLATE VERA
Eliminato un punto commercialmente pericoloso: la home non mostra più otto
gradienti finti né promette “4.000+ template” inesistenti.

- `#template` mostra otto miniature **reali**: prima i template dinamici DB più
  recenti, poi i 10 built-in come fallback; nomi e dimensioni sono veri;
- conteggio effettivo built-in + DB usato nel titolo e nei claim della home;
  i riferimenti 4.000+ sono rimossi anche da hero e piano gratuito;
- query server cacheata 60s e resiliente: se Neon non risponde la landing resta
  disponibile con i built-in;
- le thumbnail base64 del DB non gonfiano l'HTML: nuovo endpoint pubblico
  `/api/projects/template-previews/:id`, accessibile soltanto se il progetto è
  un template non cestinato, consente PNG/JPEG/WebP/GIF fino a 4 MB, header
  nosniff e cache di un'ora; per URL remoti fa solo redirect, nessun SSRF;
- nomi template sottoposti a escape HTML; CTA a registrazione per gli ospiti e
  dashboard per gli utenti loggati; anchor compensata per la navbar sticky;
- `_landing.html` ha anche un fallback statico onesto con immagini vere, così
  una futura regressione del replace non ripristina marketing falso.

**Verifica:** `test-landing-templates` 9/9 e tavola visiva aperta: otto design
realmente leggibili. Regressione completa dopo l'integrazione: suite
social/supporto/dashboard/landing **112/112** e suite editor **88/88**, tutte
verdi; `npm run check` interamente verde. Documentazione template riscritta sul
comportamento attuale.

## Fatto (21/7, centoquattordicesima) — FASE 2 DASHBOARD CHIUSA DAVVERO
L'audit finale ha confrontato roadmap e implementazione: cartelle, cestino,
preferiti, filtro formato e azioni multiple erano già presenti, ma non avevano
un gate completo e la roadmap li dichiarava ancora mancanti.

- corretto un difetto reale: in vista elenco la modalità selezione apriva il
  progetto invece di selezionarlo; ora griglia e lista hanno lo stesso flusso,
  stato visivo e barra azioni;
- in modalità selezione menu e stella non si sovrappongono più al check;
- cambiando tab, cartella, preferiti o formato si chiude la selezione; ricerca
  e variazioni dei risultati eliminano gli ID non più visibili, evitando azioni
  in blocco involontarie su card nascoste;
- anteprima E2E dashboard resa fedele anche per `folderName` dopo gli
  spostamenti; aggiunti selettori stabili, senza esporre rotte di test nel
  normale build di produzione;
- nuovo `test-dashboard-organization`: 15/15 su crea/rinomina cartella,
  spostamento, filtro, preferiti, tipo automatico, cestino/ripristino,
  archiviazione multipla e selezione in lista;
- roadmap riconciliata senza cancellare idee: Fase 2 ora ✅, social S1-S4,
  ticketing, richieste 18/7 e collaborazione asincrona non risultano più
  falsamente "da fare"; pagina Modelli avanzata e tutte le estensioni restano
  esplicitamente nel backlog.

**Verifica:** typecheck, ESLint e build Next 15 verdi; regressione completa
social/supporto/dashboard/landing **127/127**. Il commit landing
`61edc02` è verde anche sulla CI remota
[29837664920](https://github.com/MarcoDeliaBot/immaginia/actions/runs/29837664920).

## Fatto (21/7, centoquindicesima) — IMPORT PDF SELF-HOSTED
L'audit CDN ha smentito un vecchio allarme roadmap (upscale già self-hosted)
e localizzato il residuo vero: `pdf-import.ts` dipendeva ancora da due URL
jsDelivr e non aveva alcun test di rendering.

- aggiunto `pdfjs-dist` 5.4.624, ramo attuale compatibile col Node 20 della CI,
  licenza Apache-2.0; la libreria è un chunk lazy e non pesa sul caricamento
  iniziale dell'editor;
- worker minificato e licenza serviti da `/public/pdfjs`; script `postinstall`
  li sincronizza automaticamente dalla stessa versione npm, evitando mismatch
  futuri tra libreria e worker;
- rimossi `webpackIgnore`, URL jsDelivr e dipendenza da rete/CDN; documento PDF
  chiuso sempre in `finally`, anche se il rendering fallisce;
- nuovo `test-pdf-import` costruisce un PDF reale di due pagine, lo carica dal
  menu Importa, esige il worker locale integro, verifica PNG >1000 px, oggetto
  Fabric e messaggio "Pagina 1 di 2", e fallisce se parte una richiesta CDN;
- roadmap aggiornata: Apri PDF non è più "da validare sul live"; anche il
  vecchio falso urgente sull'upscale è stato riconciliato senza eliminare il
  progetto Upscale V2 Real-ESRGAN.

**Verifica:** import PDF **8/8**, suite editor completa **96/96**, typecheck,
ESLint e build Next 15 verdi; `npm audit --omit=dev` = **0 vulnerabilità**.

## Fatto (21/7, centosedicesima) — ONBOARDING EDITOR + PDF.JS DEV/PROD
Chiuso il debito più importante della Fase 3 senza togliere alcuna idea dalla
roadmap.

- nuovo tour professionale di circa 30 secondi al primo ingresso nell'editor:
  quattro passi su contenuti, canvas/Magic Layers ed export/condivisione;
  evidenzia fisicamente sidebar, area di lavoro e pulsante Export;
- compare una sola volta e memorizza la scelta nel browser; supporta
  Avanti/Indietro, Salta, Escape e frecce tastiera. È sempre riapribile dalla
  nuova voce **Tour rapido di 30 secondi** dentro Come funziona;
- la pagina `/demo` non lo apre automaticamente, per non coprire il prodotto a
  visitatori e test, ma mantiene la riapertura manuale; testi italiani e
  fallback inglese seguono lo stesso modello intenzionale dell'assistente;
- nuovo `test-editor-onboarding`: accesso reale con progetto mock, avvio una
  tantum, spotlight sui tre componenti veri, navigazione, persistenza, reload,
  riapertura e chiusura da tastiera;
- durante la regressione è emerso un difetto PDF.js preesistente: il modulo ESM
  funzionava nel build ma veniva trasformato male da webpack in `next dev`.
  Ora **libreria e worker** sono entrambi copiati dalla stessa versione npm e
  serviti da `/pdfjs`, caricati lazy senza CDN e senza differenze dev/prod;
- il test PDF non dipende più dal testo italiano del menu: usa un selettore
  stabile e verifica anche integrità/origine della libreria principale. Questo
  chiude anche il fallimento CI del commit precedente, dovuto al runner inglese.

**Verifica dedicata:** onboarding **13/13** (inclusi focus iniziale e ritorno
accessibile), PDF self-hosted **10/10**, typecheck ed ESLint verdi. Il gate
editor completo sale a **111 verifiche**.

## Fatto (21/7, centodiciassettesima) — RECUPERO CRASH PRIVACY-FIRST
Rafforzate e messe finalmente sotto test le barriere d'errore introdotte il
18/7 dopo la pagina bianca segnalata da Marco.

- schermata applicativa ridisegnata e resa operativa: riferimento
  tecnico breve, **Riprova** senza reload forzato e ritorno alla dashboard;
- la persona può inviare volontariamente l'errore al ticketing già esistente.
  Il report riduce la pagina alla sola area principale e rimuove URL, email e
  token; non invia stack, identità browser o contenuti del progetto;
- `global-error` resta autosufficiente per il caso raro in cui a fallire sia il
  layout radice: non dipende da sessione, provider o CSS;
- conservata l'auto-guarigione preesistente dei chunk obsoleti dopo un deploy,
  con guardia di 30 secondi contro i loop di ricarica;
- route controllata `/dev/error-preview`, disponibile solo in sviluppo/build
  E2E e 404 nel normale deploy, permette di riprodurre un crash senza sporcare
  dati reali;
- nuovo `test-error-recovery` copre schermata, dashboard, invio redatto,
  assenza di dati sensibili e recupero completo.

**Verifica:** recupero errori **10/10** (inclusi redazione email/URL/token e
auto-riparazione chunk), typecheck, ESLint e build Next verdi. Il gate
social/supporto sale da **127 a 137 verifiche**.

## Fatto (21/7, centodiciottesima) — FASE 3 POLISH EDITOR CHIUSA
Completato l'ultimo residuo esplicito della Fase 3: scoperta delle magie
prioritarie, senza popup multipli né interruzioni del lavoro.

- coach contestuale ancorato al comando reale quando viene selezionata
  un'immagine: titolo già tradotto, indicatore pulsante e fumetto leggero;
- percorso progressivo **Livelli Magici → Rimuovi sfondo → Gomma Magica**;
  viene proposta una sola novità per sessione e soltanto nel contesto in cui è
  utilizzabile;
- il primo clic registra la scoperta in localStorage e il coach non ricompare;
  mantenuta la chiave storica `immaginia.ml.seen`, quindi nessuna regressione
  per chi aveva già usato Livelli Magici;
- portale fuori dalla toolbar: il fumetto non viene tagliato dallo scroll
  orizzontale e segue il pulsante su resize/scroll;
- esteso `test-magic-layers` con 8 controlli su ordine, ancoraggio, scomparsa e
  persistenza delle altre due magie.

**Verifica:** Livelli Magici **46/46**; gate editor complessivo
**119 verifiche**. Roadmap riconciliata: **Fase 3 ora è chiusa**, mentre tutte
le idee Fase 4/5 restano intatte.

## Fatto (21/7) — BLINDATURA PATCH sui privilegi template (sicurezza)
Contesto: la feature "Rendi Template" (bottone admin, rotte
`/api/admin/templates/:id`) è stata costruita in parallelo da un'altra sessione
ed è già live — bene. Rivedendola ho trovato una **falla rimasta aperta**: la
rotta generica `PATCH /api/projects/:id` accettava ancora `isTemplate`/`isPro`
(erano nel `projectsInsertSchema.partial()` senza controllo ruolo). Cioè
**qualunque utente** poteva promuovere un suo progetto a **template GLOBALE**
(visibile a tutti in `GET /templates`) con una semplice PATCH — un vettore di
spam/abuso, dato che i template caricano il JSON altrui.

Fix (chirurgico, zero costo runtime): i due campi sono ora **omessi dallo
schema del PATCH** → Zod li scarta a monte. Nessun controllo ruolo sull'hot
path dell'autosave (che PATCHa a ogni modifica): i template si impostano SOLO
dalle rotte admin dedicate (che usano `.set()` diretto, non lo schema PATCH).
Scelta migliore del gate runtime che avevo prototipato (evita una query DB a
ogni salvataggio).

Verifica: `e2e/test-patch-guard.ts` (tsx, sullo schema REALE) **5/5** — scarta
isTemplate/isPro, tiene name/starred/json; `test-security.mjs` +2 (le rotte
`/api/admin/templates/:id` rispondono 401 all'anonimo); typecheck + build Next
15 verdi. Script: `npm run test:patch-guard`.

Nota reset: il mio ramo locale (implementazione parallela del bottone) è stato
scartato perché ridondante con quello già in main; ho tenuto SOLO questa
blindatura, che mancava. Le richieste 21/7 (bottone, vetrina `#template` reale,
anteprime multipagina, forme V2) risultano già FATTE in main dall'altra sessione.

## Studio social RISCRITTO v2 (21/7) — monetizzazione-first
Marco ha (giustamente) contestato la v1: lo scroll/engagement NON va escluso —
se è gratis e di massa, **si monetizza con le ads**; e "gratis non batte Fiverr"
si risolve con la **commissione sul marketplace** (lo strumento è gratis, il gig
no). `docs/STUDIO-MODELLO-SOCIAL.md` riscritto con la **cassa al centro**:
6 fonti di ricavo (Pro, ads feed, commissione gig 10–15% vs 20% Fiverr,
marketplace template, print-on-demand, boost); feed coinvolgente col ranking
**RUBATO da Gorse** (Apache-2.0, self-host, Postgres, REST); marketplace su
**Medusa (MIT)+Stripe Connect**; video **OpenCut (MIT)+ffmpeg.wasm**; crescita
via **SEO template** (motore di Canva). Prime leve incassabili SUBITO senza
costruire il social: SEO template + Pro + print affiliato. Solo studio/doc,
nessun codice toccato.

## Fatto (21/7, centoventunesima) — EFFETTI IMMAGINE V2 CHIUSI
Chiuso il residuo autonomo più netto della Fase 4, senza SDK proprietari,
servizi esterni o nuove dipendenze.

- aggiunti sei algoritmi originali su `ImageData`: **Cross Cut** (incisione
  diagonale), **Linocut** (xilografia), **Outliner** (Sobel), **Liquid**
  (distorsione fluida), **Shifter** (fasce a collage) e **Pixelize** con media
  colore per cella; insieme alla prima infornata sono ora 10;
- tutti passano dalla stessa funzione pura usata da filtro Fabric e anteprima:
  la card mostra quindi la resa vera, non una miniatura decorativa;
- Linocut/Outliner precomputano una sola mappa di luminanza e Liquid le onde
  per riga/colonna: niente ricalcoli trigonometrici nel ciclo di ogni pixel;
- registrate le sei classi filtro per load/undo e mantenuta la prop `fx` nel
  JSON; convivono con preset e regolazioni fotografiche;
- aggiunto **Mostra nell'esportazione**, tradotto in 32 lingue: se spento,
  l'elemento resta visibile, selezionabile e salvato, ma viene nascosto durante
  PNG, JPG, SVG, PDF e PPTX; lo stato `visible` precedente viene ripristinato
  senza far riapparire oggetti già nascosti;
- ispezione visiva: eliminate le etichette troncate nelle card, che ora possono
  andare su due righe con testo leggibile;
- `test-fx` riscritto ed entrato nel gate CI: 11 anteprime distinte, algoritmi,
  intensità, determinismo, persistenza, convivenza regolazioni e lettura dei
  pixel del PNG con oggetto escluso/riattivato; prova anche una forma per
  garantire che il controllo non sia limitato alle immagini;
- `test:patch-guard` è ora parte di `npm run check`: la blindatura privilegi
  non può più rimanere un test manuale dimenticato.

**Verifica:** Effetti V2 **35/35**; gate editor completo **154/154**; gate
social/supporto/sicurezza **139/139**; typecheck, ESLint e build Next verdi.
Fase 4 resta aperta per le altre magie registrate; nessuna idea successiva è
stata rimossa.

## Piani operativi + costi AI Pro + esempio landing (21/7)
Marco: trasforma le leve in piano operativo (tutte, partendo da SEO template),
poi Gorse sul feed; prima la lista costi/modelli AI per il Pro; e un esempio di
landing page. Consegnati 3 documenti (solo doc/studio, nessun codice):
- **`docs/COSTI-MODELLI-AI-PRO.md`** (#278): prezzi 2026. Free resta $0
  (self-host). Pro consigliato: **FLUX.2 pro $0.015** default, **Ideogram v3
  $0.03** (testo nei poster), **Recraft v3 $0.04** (loghi), scontorno **PhotoRoom
  $0.02**, upscale Replicate ~$0.01. Margine ~78% a 9,90€ con tetti d'uso equo.
- **`docs/PIANO-OPERATIVO-MONETIZZAZIONE.md`**: 7 leve azionabili + aggancio
  Gorse. Ordine per incassare presto: (1) SEO template landing dinamiche
  `/modelli/[slug]` con sitemap+JSON-LD (Next nativo, zero lib), (2) spinta Pro
  (Stripe già c'è), (3) print-on-demand affiliato (Gelato/Prodigi EU); poi
  marketplace template, ads sul feed, gig (Medusa MIT + Stripe Connect), boost.
  Gorse: consiglio **ranking in-DB pesato ORA** (remix>save>like+freschezza),
  **Gorse dopo** quando i dati bastano.
- **`docs/esempio-landing-seo.html`**: esempio reale renderizzato (volantino
  gratis) in stile brand, con hero+CTA editor, griglia modelli, prosa SEO, FAQ,
  correlati, e box "dietro le quinte SEO" (title/meta/JSON-LD/sitemap).
  Verificato con screenshot. È il template della futura rotta `/modelli/[slug]`.

## Fatto (21/7, centoventiduesima) — IMPORT PSD MULTILIVELLO PRIVACY-FIRST
Completato il P1 del feature-mining senza cancellare o rinviare il backlog P2/P3.

- aggiunto **Apri PSD (come livelli)** sia nel menu File sia nel comando
  Importa sempre visibile; testi completi in tutte le 32 lingue;
- `ag-psd` 31.0.2 verificato MIT e registrato nei third-party notices con le
  dipendenze transitive; import dinamico, quindi nessun peso nel caricamento
  iniziale, nessun CDN e nessun upload del file;
- ogni livello bitmap diventa un'immagine Fabric separata. Restano ordine di
  Photoshop, coordinate, percorso dei gruppi nel nome, livelli nascosti,
  opacità anche dei gruppi e blend mode supportati dal canvas;
- l'intero documento viene adattato e centrato sul foglio corrente senza
  alterarne le proporzioni; tutti i livelli visibili vengono selezionati e un
  solo Annulla/Ripeti rimuove o ripristina l'import completo;
- sicurezza a due passaggi: prima struttura e canali compressi, poi decodifica
  soltanto dopo i limiti. Massimi: file 50 MB, lato 8192 px, documento 40 Mpx,
  300 nodi/livelli, 50 Mpx cumulativi e 256 MB di memoria decodificata. PSB,
  16/32 bit e modalità colore non supportate vengono rifiutati chiaramente;
- `test-psd-import` genera davvero un PSD con sfondo, gruppo semitrasparente in
  Multiply e livello nascosto; lo carica dal file picker e verifica pixel,
  ordine, geometria, JSON, privacy locale, undo/redo e preflight ostile.

**Verifica:** import PSD **19/19**; gate editor completo **173/173**;
typecheck, ESLint, build normale e build E2E verdi; audit runtime **0
vulnerabilità**. Il P2 barcode viene completato nel blocco seguente.

## Leaderboard AI → revisione scelta Pro (21/7)
Marco ha portato le classifiche a voti reali (arena.ai + Design Arena).
Deduzioni recepite in `docs/COSTI-MODELLI-AI-PRO.md` §6:
- **GPT Image 2 (OpenAI)** è il #1 di qualità per NOI (generazione, editing,
  grafica, LOGHI), su entrambe le arene con molti voti. ~$0,03–0,06/img.
- **FLUX non è in top** per il design → resta solo come default economico ($0,015).
- **Ideogram 4.0** confermato per loghi/testo; **Recraft RIMOSSO** (metà classifica).
- Gap open-source enorme (HiDream #65-67) → **giustifica lo split free/Pro**.
- Scelta Pro: interruttore **"Veloce (FLUX.2 pro) / Qualità (GPT Image 2)"**.
- **Deduzione operativa chiave:** le classifiche cambiano ogni mese → NON
  hardcodare un modello, costruire uno **strato AI agnostico** e agganciare il
  #1 del mese (cambio fornitore = una riga). Caveat: i "Preliminary" con pochi
  voti sono instabili; le arene misurano gradimento, non costo.

## Fatto (21/7, centoventitreesima) — BARCODE VETTORIALI NEL PANNELLO QR
Completato anche il P2 immediatamente successivo al PSD, senza togliere
watermark, command-layer o le altre idee dalla roadmap.

- il pannello QR ora ha due tab accessibili, **QR code** e **Codice a barre**;
  il rail non si allarga e la funzione resta anche dentro Elementi;
- sei standard utili a prodotti, logistica ed eventi: Code 128, EAN-13, EAN-8,
  UPC-A, Code 39 e ITF-14. Cambiare formato propone un esempio valido;
- anteprima dal vivo vera, colore delle barre e valore leggibile opzionale;
  EAN/UPC con lunghezza o cifra di controllo errata vengono bloccati con un
  messaggio locale, prima di creare oggetti corrotti;
- output **SVG vettoriale**, non PNG: barre e testo restano nitidi in stampa,
  ricolorabili e persistenti nel JSON. Il livello nasce rinominato col formato;
- `jsbarcode` 3.12.3 verificato MIT, registrato nei third-party notices,
  importato lazy e usato interamente nel browser, senza CDN o upload;
- testi completi in 32 lingue. La verifica visiva ha scoperto e chiuso un
  warning React causato dal riuso dell'input logo QR come input colore;
- `test-barcode` prova anteprima, sei formati esposti, EAN non valido, SVG
  senza immagini raster, colore, testo on/off, formati multipli, JSON,
  undo, riapertura e assenza di richieste esterne.

**Verifica dedicata:** barcode **13/13**; gate editor completo **186/186**;
typecheck, ESLint e audit runtime (0 vulnerabilità) verdi. Il prossimo P2
preservato è Watermark, completato nel blocco seguente; dopo vengono
command-layer e MCP.

## Dati societari pubblicati (21/7)
Marco ha fornito i dati legali della società da pubblicare. Inseriti (typecheck+
build verdi, verificati sul reso HTML di /privacy, /termini e footer):
- **Web Agency S.r.l.s.** — sede legale **Via Roberto Lepetit 19, 00155 Roma (RM)**
  — **P.IVA e C.F. 16018121000** — Cod. Destinatario (SDI) **M5UXCR1** —
  info@immaginia.com. Il telefono inizialmente comunicato era errato ed è
  stato rimosso da sito e documenti legali nel commit successivo.
Dove: `legal-content.tsx` §1 Titolare (privacy, IT+EN) con identità completa
(non più "nel fondo del sito"); §12 Termini "Contatti e dati societari" (IT+EN)
con anche SDI; footer landing `_landing.html` (rimosso il segnaposto
`P.IVA IT0000000000`, ora ragione sociale+P.IVA). Da far validare a un legale
prima del lancio, come da nota nel file.

## Fatto (21/7, centoventiquattresima) — FILIGRANA CREATIVA, MAI IMPOSTA
Completato il P2 Watermark come strumento professionale per bozze cliente e
branding. Non cambia la promessa commerciale: la beta gratuita continua a non
aggiungere alcuna filigrana automatica.

- nuovo pannello nelle **Impostazioni**, senza aggiungere un'altra voce al rail:
  testo o logo locale, singolo/ripetuto, colore, opacità, angolo, dimensione e
  distanza tutti digitabili o regolabili;
- modalità **Nel design**: normale livello visibile, selezionabile e
  modificabile. Modalità **Solo esportazione**: il master resta pulito e il
  livello compare soltanto in PNG, JPG, SVG, PDF e PPTX;
- sostituzione atomica (una filigrana per pagina) e rimozione; un solo
  Annulla/Ripeti gestisce l'intera composizione;
- logo limitato a PNG/JPG/WebP ≤5 MB, letto sul dispositivo senza upload. Il
  motivo ripetuto è una sola texture: nel test reale occupa 8,3 kB nel JSON e
  incorpora l'immagine una volta, non decine;
- copertura dei documenti molto grandi senza superare 96 oggetti testo; clip
  al workspace e normalizzazione dello stack dopo apertura, cambio pagina,
  undo/redo e rendering offscreen;
- testi completi e non duplicati in tutte le 32 lingue. Verifica visiva: pannello
  a 360 px senza overflow, stato attivo chiaro e canvas bianco in export-only;
- `test-watermark` prova nessuna imposizione automatica, UI, testo, logo,
  validazione, privacy, PNG/SVG reali, master pulito, persistenza pattern,
  ordine livelli dopo la riapertura, JSON compatto, undo/redo e warning React.

**Verifica dedicata:** filigrana **23/23**; gate editor completo **209/209**;
suite social/supporto/collaborazione **139/139**; typecheck, ESLint, guardia
privilegi, build normale e build E2E verdi. Prossimo P2 preservato:
command-layer serializzabile, prerequisito del server MCP.

## Fatto (21/7, centoventicinquesima) — COMMAND LAYER SERIALIZZABILE V1

Completata la fondazione strategica sopra Fabric, senza riscrivere il motore e
senza eliminare la history snapshot affidabile.

- aggiunto `objectId` a `JSON_KEYS`: ogni oggetto top-level, workspace incluso,
  riceve un'identità persistente. I progetti vecchi vengono normalizzati al
  load e i duplicati prodotti da clone/copia ricevono automaticamente un nuovo
  id, quindi AI e futuro MCP non dipendono da selezione o indice di livello;
- schema V1 strict e versionato con nove comandi allowlist: select, addText,
  addShape (rettangolo/ellisse/triangolo/stella), set, move, delete, layer,
  setBackground e resize. Nessun nome-metodo arbitrario, `eval` o JSON Fabric
  libero; numeri, colori, proprietà, id e dimensioni sono limitati;
- batch da 1 a massimo 50 comandi, con origine `ui`, `ai`, `replay` o `mcp`.
  Al primo errore viene ricaricato lo snapshot iniziale, incluso ordine e
  selezione; workspace, guide, oggetti bloccati e watermark solo-export sono
  protetti. Un batch riuscito crea un solo undo e un solo autosave;
- journal in memoria limitato a 200 ricevute e restituito in copia. Ogni
  ricevuta contiene batch id, comandi normalizzati, origine, oggetti creati e
  interessati. `source: mcp` è solo metadato: non apre endpoint e non aggira
  auth/ownership; il confine per il futuro server è scritto in
  `docs/COMMAND-LAYER.md`;
- corretta la semantica delle operazioni composite: `skipSave` ora sopprime
  davvero anche i PATCH intermedi, non solo i punti di history. Undo/redo
  persistono esplicitamente lo stato finale senza creare un nuovo punto;
  anche Importa JSON è ora un'unica transazione invece di un autosave per ogni
  oggetto caricato;
- preservata esplicitamente la **V2**: migrare progressivamente le azioni UI
  manuali nel journal e poi adottare history a comandi con checkpoint snapshot.
  La V1 è già l'API comune per AI/MCP, ma non viene dichiarata conclusa una
  migrazione della history che non è ancora avvenuta.

**Verifica dedicata:** command layer **22/22** (id, JSON, batch atomico,
undo/redo, replay, save/load, proprietà, coordinate, selezione, documenti,
rollback byte-per-byte, validazione, limite anti-abuso, protezioni e journal).
Gate editor completo **231/231**: le prime 14 suite e 203 controlli verdi in
sequenza; il server locale è poi rimasto bloccato per il timeout del processo
di avvio, non per un'asserzione. Su server fresco gli ultimi onboarding
**13/13** ed effetti **35/35** sono verdi. Typecheck, ESLint e build produzione
E2E verdi. La CI remota del blocco Watermark precedente è verde
(`29851529314`). Prossimo P2 preservato: server MCP autenticato sul command
layer, senza esporre l'editor direttamente.

## Anteprima multi-pagina → SLIDESHOW automatico al focus (Marco 21/7)
Marco: "il sistema di presentazione multi-pagina fa schifo, voglio uno slide
automatico on focus". Riscritto `src/app/(dashboard)/project-page-preview.tsx`:
prima era una GRIGLIA/pila di mini-card, ora è uno **slideshow** — al hover/
focus parte da solo, mostra UNA pagina intera alla volta, avanza ogni **1,2s**
(`SLIDE_MS`), cicla in loop con crossfade; al mouse-out torna alla copertina;
il chip "N" fissa/apre su touch. Indicatore a **pallini** + numero pagina.
Tecnica: tutte le miniature restano nel DOM impilate (crossfade per opacità) →
i controlli esistenti restano validi. Verificato: slideshow cicla (0→1→3, una
sola pagina visibile), typecheck verde, `test-dashboard-pages` **12/12** (aggiunto
il controllo "una sola pagina visibile alla volta, non la griglia"). Screenshot
di persona OK. Riusa `renderPageThumbnail` (già esistente), nessuna dipendenza
nuova, nessuna chiave i18n nuova.

## Fatto (21/7, centoventiseiesima) — MCP LOCALE AUTENTICATO + BRIDGE EDITOR

Completato il P2 strategico sopra il command layer V1. La scelta iniziale è
deliberatamente privacy-first e compatibile con lo standard: trasporto MCP
`stdio` sul computer dell'utente; il PAT applicativo autentica soltanto le
richieste HTTPS verso Immaginia. L'endpoint remoto resta in backlog finché non
avrà OAuth 2.1 completo e Streamable HTTP.

- server `scripts/immaginia-mcp.mjs` basato sull'SDK TypeScript MCP stabile
  1.29.0, avviabile con `npm run mcp`/bin `immaginia-mcp`; URL HTTPS obbligatorio
  salvo localhost, timeout 20s, redirect negati e risposta massima 2 MB;
- cinque tool strict: lista progetti, ispezione redatta, batch comandi, stato e
  reference. Il server non scrive il token su stdout/stderr e forza sempre
  `source: mcp`; l'API condivide lo stesso schema V1 dell'editor;
- pannello **Account → Accesso MCP** in tutte le 32 lingue: nome, creazione,
  copia una tantum, prefisso sicuro, scadenza e revoca con conferma. Massimo
  cinque token attivi, scadenza 90 giorni, 256 bit casuali; il database conserva
  soltanto SHA-256, mai il segreto grezzo;
- nuove tabelle `api_token` e `project_command_queue`, migrazione Drizzle
  `0005_messy_salo.sql` e bootstrap serverless idempotente. Scope
  `projects:read`/`commands:write`, limiti 120/30 richieste al minuto e limite
  pre-auth per IP contro brute force di token formalmente validi;
- ownership tripla utente/progetto/token. Il token che ha accodato è l'unico
  che può leggere lo stato; revocarlo annulla anche i lotti pending/claimed.
  Body max 1 MB, risultati max 100 kB, coda max 30 minuti, claim stale dopo 2
  minuti e massimo tre tentativi;
- il server non modifica Fabric: l'editor web autenticato reclama fino a cinque
  lotti, un solo tab possiede il claim, esegue `executeCommands()` e invia ACK
  soltanto dopo la conferma reale dell'autosave. Fallimento o timeout restano
  tracciabili, e il rollback atomico del command layer evita mezzi lavori;
- il contesto AI contiene metadati, pagine e massimo 500 oggetti/pagina. Sono
  esclusi JSON Fabric grezzo, immagini, URL/data/blob, background e id anomali;
  pagine/oggetti dichiarano sempre conteggio e troncamento;
- cache disabilitata sulle API sensibili, scope corrotti falliscono chiusi,
  token e comandi scaduti/revocati non vengono riutilizzati; pulizia automatica
  dopo 30 giorni per token inattivi e lotti terminali, senza crescita illimitata;
- documentazione operativa e modello di sicurezza in `docs/MCP.md`; SDK MIT
  registrato in `THIRD-PARTY-NOTICES.md`.

**Verifica:** contratto token/privacy **15/15**; protocollo MCP reale via client
SDK + API HTTP mock **19/19**; account browser **8/8**; bridge editor/canvas/
PATCH/ACK **7/7**. `npm run check` verde: typecheck, ESLint, patch guard 5/5,
test MCP e build Next E2E. Gate editor completo **238/238** e gate social,
dashboard, supporto, collaborazione, legale e sicurezza **147/147**. Migrazione
generata senza diff inattesi. La V2 non è
cancellata: restano pacchetto CLI leggero pubblicabile, MCP remoto OAuth 2.1,
più comandi e migrazione progressiva della history UI a command journal.

## Coach-mark "Scopri una magia" → aggiunta la × per chiuderlo (Marco 21/7)
Marco voleva poter chiudere il tooltip di scoperta ("DISCOVER A MAGIC TOOL /
Remove BG") con una piccola x. Aggiunto in `toolbar-feature-coach.tsx` un prop
`onDismiss` + un bottone **×** (in alto a destra, `pointer-events-auto` sul solo
bottone così il resto resta non invasivo). In `toolbar.tsx` i tre coach
(magic-layers, remove-bg, magic-eraser) passano `onDismiss={() =>
dismissImageCoach(feature)}` → chiude E ricorda (localStorage `*.seen=1`, non
riappare). Verificato di persona: coach visibile → clic × → sparisce e la chiave
è salvata. Typecheck verde. `data-testid="coach-dismiss"`.

## Studio (22/7) — MUSA, Immaginia Quest e algoritmo “per gli amanti del bello”

Marco ha precisato l'obiettivo: non rovinare né svuotare le persone, ma farle
restare il più possibile perché Immaginia diventa un luogo importante per
lavorare, studiare, creare, divertirsi, trovare ispirazione, ricevere critica,
costruire reputazione e guadagnare. Il feed deve premiare bello, originale e
ciò che attrae davvero, con ambizione superiore a TikTok nel dominio creativo.

Creato lo studio autorevole
`docs/STUDIO-MUSA-ALGORITMO-GAMIFICATION.md`. **MUSA** = Motore di Unicità,
Stile e Affinità. Verdetto realistico: non si promette di battere subito TikTok
sull'attenzione generica; possiamo costruire un motore migliore nel collegare
gusto, qualità del canvas, ispirazione, creazione, reputazione e opportunità.
Vantaggio esclusivo: Immaginia vede oggetti, testo, geometrie, colori, font,
pagine e lineage dei remix, non solo pixel e reazioni.

Decisioni registrate:

- sei modalità: Per te, Ispirami, Impara, Lavora, Sorridi, Seguiti;
- ranking multi-obiettivo V0: affinità 24%, qualità artistico-tecnica 18%,
  attrazione significativa 16%, originalità/trasformazione 14%, utilità 12%,
  freschezza 8%, opportunità equa 8%, poi penalità e re-ranking di pagina;
- segnali forti = contatto/gig, remix, salvataggio, critica utile e share;
  il like pesa ma non domina. Tutto normalizzato per impression con smoothing;
- creator nuovi e contenuti sotto-esposti ricevono test controllati; follower
  count non è merito diretto; diversità e serendipità sono vincoli di pagina;
- remix libero: copia pigra/doppione demossa, trasformazione premiata. Hash,
  embedding, grafo canvas e lineage distinguono i casi senza fingere di poter
  certificare originalità assoluta;
- Gorse resta valido per candidati/personalizzazione, ma non è “TikTok pronto”:
  MUSA conserva qualità canvas, originalità, anti-frode, opportunità e decisione
  finale. Aggiunta nota correttiva a `STUDIO-MODELLO-SOCIAL.md` e al piano ricavi;
- Immaginia Quest: XP Crea/Esplora/Contribuisci/Lavora, livelli
  Scintilla→Icona, traguardi personali/sociali/professionali, Sala trofei,
  missioni, ricompense cosmetiche e attestati verificabili; niente XP per spam;
- Scelta MUSA a coppie costruisce gusto e reputazione curatore; coach canvas
  privato migliora il lavoro senza voto pubblico umiliante;
- Studio Sprint, circoli creativi e catene di remix danno compagnia anche senza
  amici, webcam o chat obbligatoria;
- “Chiedo una critica” rende il feedback strutturato, utile e premiabile;
- profilo-portfolio, disponibilità, brief e matching stile↔affidabilità portano
  al marketplace/gig già preservato;
- North Star: **creazioni di valore per utente attivo settimanale**; il tempo
  conta insieme a apertura editor, completamento, remix, apprendimento, critica
  e opportunità, mai da solo;
- durante la beta nessuna pubblicità. Ads/boost restano futuri e separati dal
  merito organico.

Licenza contenuti: direzione consigliata **CC BY 4.0** per i design pubblici
(copia, modifica e uso commerciale con attribuzione/link); CC0 se Marco vorrà
nessuna condizione. MIT è per software, non la scelta naturale per opere.
Richiesti prima dell'attivazione: validazione legale, consenso esplicito al
pubblicare, dichiarazione diritti, licenza sullo snapshot, lineage e regole per
asset di terzi. I Termini live oggi consentono solo visualizzazione e NON sono
stati modificati automaticamente.

Roadmap registrata senza cancellazioni: S5.0 instrumentazione/licenza → S5.1
MUSA DB → S5.2 Quest → S5.3 challenge/Sprint → S5.4 Gorse → S5.5 qualità e
originalità canvas → S5.6 Scelta MUSA → S6 portfolio/critica → S7 gig → S8
mobile/PWA/app. In questo blocco **solo studio e documentazione, nessun codice
prodotto o modifica dei Termini live**.
## 2/8/2026 — MCP remoto per ChatGPT

Implementato `/mcp` come trasporto Streamable HTTP stateless per i 13 strumenti
Immaginia. Il PAT resta nell'header Bearer, non nell'URL; richieste senza token
o con token malformato rispondono 401. Il server locale stdio continua a usare
lo stesso catalogo condiviso. Aggiunto test dell'handshake e di `tools/list`.
