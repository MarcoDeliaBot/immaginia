# Immaginia — Master Plan e memoria viva

Aggiornato al 10 agosto 2026
Scopo: tenere in un solo posto ciò che è fatto, ciò che manca, i costi realistici e la strada verso un prodotto semplice come Canva ma capace di arrivare alla produzione professionale.

---

## 0. Risposta lampo

### Le sei verità da ricordare

1. **Immaginia non è un prototipo vuoto.** L'editor, molti strumenti avanzati, export, Planner Studio, dashboard, brand kit, funzioni AI e mockup prodotto esistono davvero e la suite di verifica è passata.
2. **Planner Studio è stato realizzato.** Il planner digitale/stampa/KDP funziona. Mancano però due cose diverse: un builder completamente visuale del master e un Content Planner per programmare i social.
3. **Il NAS è utile, ma non deve essere il cuore pubblico di Immaginia.** È ottimo come backup, archivio e worker locale. Per un milione di utenti serve storage a oggetti distribuito, più nodi applicativi e code di lavoro.
4. **La vera nicchia non è “un altro Canva”.** È: creare, adattare, verificare e mandare in produzione social, stampa, packaging e prodotti personalizzati senza uscire da Immaginia.
5. **La quota gratuita reale è 500 MB, non 5 GB.** Con 35.000 account, conversione del 3,6% e uso medio del 15% delle quote, stimiamo 1.260 paganti e circa 8,7 TB occupati.
6. **Claude Code è disponibile nel terminale.** Codex può assegnargli un blocco alla volta, controllare le modifiche e respingere ciò che non supera i test.

### Decisioni già prese

- Login email, Google e GitHub: **testati e funzionanti**.
- Creator: **non spendere ora i €14–18 mila**. Prima misuriamo attivazione, ritorno e conversione.
- ServerPlan: usarlo per la beta è sensato, dopo inventario, isolamento e prova di carico.
- NAS: acquisto consigliato **solo quando serve davvero** per backup/archivio o quando la spesa cloud supera stabilmente circa €70–100 al mese.
- Dischi: **5 HDD NAS da 8 TB**, non cinque SSD consumer; eventuali SSD M.2 si aggiungono dopo come cache misurata.
- Storage: cloud a oggetti come deposito pubblico per tutti; NAS come seconda copia e archivio. I paganti ricevono versioni, restore e protezione maggiore.
- POD, cioè stampa di magliette, borse e poster: **sì, buona idea**, iniziando con un partner via API e senza magazzino.
- 3D: **sì, ma a strati**. Prima anteprima 3D, poi packaging/fustelle, soltanto dopo modellazione solida parametrica.
- Beta tester: prima coorte da **30 persone**, con 90 giorni Pro in cambio di un progetto, un export e feedback.

---

## 1. Cosa è stato realmente implementato

### Stato generale verificato

La versione locale corrisponde al ramo principale del repository. L'installazione e la verifica completa sono andate a buon fine: controlli statici verdi, **14 gruppi di test**, nessun errore e **97 pagine statiche** prodotte. Anche la verifica del Planner Studio passa: **4 test su 4**.

Questo significa che il cuore del prodotto esiste. Non significa ancora che ogni integrazione esterna sia pronta per il pubblico: pagamenti live, storage reale, monitoraggio e carico richiedono prove operative separate.

### Planner Builder: risposta precisa

Il nome ha creato confusione perché contiene in realtà tre prodotti differenti.

| Prodotto | Stato | Cosa significa |
|---|---|---|
| **Perfect Planner / Planner Studio** | **Fatto, v1** | Planner digitale, stampa e KDP; profili, formati, temi, sistemi annuali/mensili/settimanali/giornalieri, tracker, note, PDF vettoriale, link interni, bookmark e collegamento Google Calendar. |
| **Visual Planner Builder** | **Non completo** | Manca un master totalmente visuale e liberamente ridisegnabile, simile a InDesign/Illustrator, con componenti collegati. È da inserire chiaramente nella roadmap come Planner Studio v2. |
| **Content Planner social** | **Non fatto** | Calendario editoriale, programmazione, approvazione e pubblicazione sui social. È un'altra funzione e va mantenuta in roadmap. |

La risposta quindi è: **sì, il planner richiesto nella prima versione è stato fatto; no, non è ancora il builder visuale definitivo né il pianificatore social**.

### Login

Correzione importante rispetto alle valutazioni precedenti:

- login classico: **funziona**;
- collegamento Google: **testato e funzionante**;
- collegamento GitHub: **testato e funzionante**.

Non va più elencato tra le incognite. Rimangono comunque da mantenere test periodici, perché i provider OAuth possono cambiare regole o configurazioni.

### Funzioni già presenti nell'editor

Sono già disponibili, in misura diversa:

- testo, forme, immagini, sfondi, cornici, sticker e livelli;
- selezione, allineamento, distribuzione, griglia e righelli;
- penna Bézier, disegno, maschere e metodi di fusione;
- filtri, rimozione sfondo, gomma magica, bacchetta, clone stamp;
- QR, grafici, diagrammi, effetti testo e modifica in serie da CSV;
- animazioni e strumenti per contenuti social;
- import/export SVG, PSD, PDF e PPTX, con alcuni limiti di fedeltà;
- PDF vettoriali e multipagina;
- mockup 2D per maglietta, borsa, poster, telefono e scatola;
- Brand Kit, dashboard, template e funzioni AI.

### Cosa è pronto nel codice ma non è ancora “business pronto”

- **Stripe:** struttura pronta, ma i piani a pagamento sono disattivati. Servono prezzi live, chiavi live, webhook, rimborsi e prove complete.
- **Storage:** codice e test presenti; va provato sul servizio reale con backup e ripristino.
- **Collaborazione:** parziale; la collaborazione realtime completa non è ancora chiusa.
- **Template Factory n8n:** non implementata.
- **Monitoraggio:** incompleto.
- **Plugin:** esiste un sistema interno di manifest, non ancora un vero SDK e marketplace per terze parti.
- **Documentazione:** contiene parti vecchie o contraddittorie. Esempio: una pagina parla ancora di 5 GB per Pro, mentre il codice canonico prevede 25 GB; il vecchio piano PostgreSQL sul VPS è superato dal piano che mantiene Neon.

### Cose che richiedono intervento umano o account esterni

- configurare Stripe live e verificare gli otto prezzi;
- accettare termini e configurazioni dei provider;
- inventariare la macchina ServerPlan reale;
- fare prove di pagamento, rimborso, email, storage e ripristino;
- stipulare l'accordo con il fornitore di stampa;
- verificare fiscalità, privacy, copyright e resi dei prodotti personalizzati;
- controllare campioni fisici di stampa prima di vendere.

---

## 2. ServerPlan: cosa risparmiamo davvero

### La risposta breve

Se il server ServerPlan è già pagato e ha capacità libera, il costo incrementale per ospitare la beta può essere quasi zero. Il risparmio di cassa immediato realistico è circa:

- **€60–105 al mese**;
- **€720–1.260 all'anno**.

Questa stima comprende il possibile risparmio su hosting applicativo, runner di automazione e parte degli upload. Non comprende database gestito, backup esterno, AI, monitoraggio e supporto.

### Dove nasce il risparmio

- evitare o rimandare un piano Vercel a pagamento;
- eseguire internamente i lavori automatici più pesanti;
- spostare gradualmente gli upload su storage S3 compatibile;
- usare l'email già inclusa in ServerPlan;
- sfruttare capacità che oggi esiste già.

### Quanto vale quella capacità

I prezzi pubblici ServerPlan, esclusa IVA, partono indicativamente da:

| Piano | Risorse principali | Prezzo mensile | Costo annuo con IVA |
|---|---:|---:|---:|
| Standard | 6 core, 16 GB RAM, 300 GB NVMe | €65 | circa €952 |
| Professional | 8 core, 32 GB RAM, 500 GB | €109 | circa €1.596 |
| Business | 10 core, 64 GB RAM, 800 GB | €160 | circa €2.342 |

Fonte: [ServerPlan VPS](https://www.serverplan.com/vps-hosting/).

Questa non è una nuova spesa se il server è già pagato: è il **valore della capacità utilizzata**. Non dobbiamo però fingere che sia infinita, perché ospita già 70–80 siti.

### Prima di spostare Immaginia sul server

Servono cinque controlli, senza eccezioni:

1. CPU, RAM, disco, banda e tipo esatto di VPS;
2. picchi reali dei 70–80 siti, non solo la media del 20%;
3. limiti rigidi di CPU, RAM e disco per Immaginia;
4. prova di carico su staging e procedura di ritorno alla versione precedente;
5. prova reale di ripristino del backup.

Il piano corretto mantiene **Neon PostgreSQL**: Plesk offre MySQL e il vecchio documento che proponeva di migrare PostgreSQL sul VPS è superato.

---

## 3. NAS: la macchina che sceglierei

### Scelta consigliata

**QNAP TS-664-8G**, sei vani, con **5 dischi Seagate IronWolf da 8 TB**, configurati in **RAID 6**.

Perché:

- offre sei vani: cinque occupati e uno libero per espansione o ricambio;
- CPU Intel, 8 GB RAM, rete 2,5 GbE, slot M.2 e PCIe;
- è un buon equilibrio tra prezzo, maturità e possibilità di crescita;
- il sesto vano evita di comprare una macchina già piena il primo giorno.

Prezzi di riferimento: [QNAP TS-664-8G](https://eustore.qnap.com/ts-664-8g.html?___store=it_it), [Seagate IronWolf 8 TB](https://www.idealo.it/confronta-prezzi/202261370/seagate-ironwolf-8tb-st8000vn002.html).

### Il conto d'acquisto

| Voce | Stima |
|---|---:|
| QNAP TS-664-8G | €891 |
| 5 × IronWolf 8 TB | €1.752 |
| UPS | €200 |
| cavi/configurazione iniziale | €50 |
| **Totale iniziale** | **circa €2.893** |

La configurazione offre:

- 40 TB grezzi;
- circa 24 TB dopo RAID 6;
- circa **20 TB realmente destinabili al servizio**, lasciando margine per filesystem, snapshot e sicurezza.

I cinque dischi devono essere **interni, CMR e adatti a NAS**. Cinque normali dischi USB esterni non sono la soluzione giusta.

### Possiamo usare normali SSD?

**Tecnicamente sì. Economicamente, per 20 TB, oggi non conviene.** Il QNAP accetta sia dischi meccanici SATA da 3,5 pollici sia SSD SATA da 2,5 pollici e possiede due slot M.2 NVMe. La documentazione ufficiale suggerisce gli M.2 soprattutto come cache quando ci sono moltissimi file piccoli: [specifiche QNAP TS-664](https://www.qnap.com/en-us/product/ts-664).

Spiegato semplicemente:

- l'**HDD** è un grande magazzino: più lento, ma costa poco per ogni terabyte;
- l'**SSD** è un piccolo magazzino velocissimo: silenzioso e rapido, ma molto più caro;
- Immaginia ha prima di tutto bisogno di **spazio e affidabilità**, non di velocità estrema dentro il NAS;
- la connessione internet e la rete del NAS diventano il collo di bottiglia prima dei dischi.

Cinque SSD normali da 8 TB darebbero la stessa capacità grezza, ma ai prezzi italiani correnti potrebbero costare da circa **€6.000 a oltre €10.000 soltanto per i dischi**. Inoltre gli SSD consumer non sono progettati tutti per scritture continue, RAID acceso 24 ore e recupero prevedibile dopo un errore. Gli IronWolf sono costruiti per uso NAS 24×7 e ambienti multi-disco: [Seagate IronWolf](https://www.seagate.com/products/nas-drives/ironwolf-hard-drive/).

Il compromesso corretto è **ibrido**:

- 5×8 TB IronWolf per conservare i dati;
- i due slot M.2 restano liberi all'inizio;
- se le misurazioni mostrano lentezza su miniature, indici o molti file piccoli, aggiungiamo due SSD NVMe NAS da 1 TB in mirroring/cache;
- non compriamo la cache “perché sembra più veloce”: la aggiungiamo solo se il NAS dimostra di averne bisogno.

Un singolo SSD consumer può essere ragionevole per cache di sola lettura o laboratorio. Non lo userei come unico posto in cui vivono i progetti dei clienti.

### Alternative

| Macchina | Pregio | Difetto | Giudizio |
|---|---|---|---|
| Synology DS1525+ | software molto maturo, facile da gestire | cinque vani subito pieni, costo un po' maggiore | ottima se si preferisce semplicità amministrativa |
| UGREEN DXP6800 Pro | CPU molto potente, doppia rete 10 GbE | ecosistema più giovane e potenza inutile per solo storage | interessante come laboratorio/worker, non necessaria qui |
| QNAP TS-664-8G | buon prezzo, sei vani, espandibile | richiede configurazione e aggiornamenti disciplinati | **miglior compromesso** |

Fonti: [Synology DS1525+](https://www.synology.com/it-it/products/DS1525%2B), [UGREEN DXP6800 Pro](https://nas-eu.ugreen.com/it-it/products/ugreen-nasync-dxp6800-pro-nas-storage).

### Quanto costa ogni anno

- elettricità, ipotizzando 60 W medi e €0,30/kWh: circa **€158/anno**;
- quota prudente per sostituzione dischi/UPS e ammortamento: porta il costo economico totale a circa **€750–950/anno** su cinque anni;
- backup esterno: da aggiungere.

**RAID non è backup.** Se la macchina si rompe, viene rubata, cifrata o brucia, il RAID non basta. I 5 TB Google Drive esistenti possono proteggere una parte dei dati importanti, ma non 20 TB completi.

### La mia raccomandazione netta

Il NAS è una buona idea come:

- backup e archivio;
- copia di sicurezza dei progetti importanti;
- worker locale per export pesanti, video o anteprime;
- deposito di asset freddi.

Non è una buona idea come:

- unico storage pubblico;
- unico server di produzione;
- base tecnica per un milione di utenti.

Lo comprerei quando accade almeno una di queste cose:

- superiamo 4–5 TB reali;
- la fattura cloud supera €70–100 al mese per tre mesi;
- ci serve subito una seconda copia indipendente o un worker locale.

---

## 4. NAS contro cloud: costi chiari

### 15 TB online per un anno

| Servizio | Stima mensile | Stima annua | Nota |
|---|---:|---:|---|
| Backblaze B2 | $104 | $1.251 | egress gratuito entro il limite previsto, poi a consumo |
| Cloudflare R2 | $225 | $2.700 | egress internet gratuito; richieste a consumo |
| AWS S3 Standard | $345–390 | $4.140–4.680 | varia per regione; richieste ed egress possono aggiungersi |

### 20 TB online per un anno

| Servizio | Stima mensile | Stima annua |
|---|---:|---:|
| Backblaze B2 | $139 | $1.668 |
| Cloudflare R2 | $300 | $3.600 |
| AWS S3 Standard | $460–520 | $5.520–6.240 |

Fonti ufficiali: [Backblaze B2](https://www.backblaze.com/cloud-storage/pricing), [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/), [AWS S3](https://aws.amazon.com/s3/pricing/).

### Quando si ripaga il NAS

Con circa €2.893 iniziali e €158/anno di elettricità, il pareggio teorico per 15 TB è:

- contro Backblaze B2: circa **2,7 anni**;
- contro Cloudflare R2: circa **1,1 anni**;
- contro AWS: meno di un anno.

Attenzione: è un confronto solo sullo spazio. Il cloud comprende disponibilità geografica e accesso internet che il NAS di casa non offre. Se manteniamo una copia completa su Backblaze, il NAS non sostituisce il cloud: aggiunge sicurezza e capacità locale.

---

## 5. Quanti utenti entrano davvero in 20 TB

### Prima togliamo una confusione: MB, GB e megabit

Il codice attuale promette:

- Free: **500 MB**, cioè circa mezzo GB;
- Pro: **25 GB**;
- Ultra: **100 GB**.

Il Free **non è mai stato portato a 5 GB**. I 5 GB erano il vecchio valore Pro, poi corretto a 25 GB. Le tre fonti canoniche — limite applicato, listino e pagina prezzi — oggi concordano su 500 MB · 25 GB · 100 GB.

Per lo spazio si parla di **megabyte e gigabyte**, non di megabit. Un byte contiene otto bit: 500 MB sono circa 4.000 megabit. Per decidere quanti utenti entrano, però, basta ricordare che **1.000 MB sono circa 1 GB e 1.000 GB sono circa 1 TB**.

### Il conto da bambino: ventimila bottiglie

Immaginiamo che 20 TB siano **20.000 bottiglie da un GB**.

- un Free può prendere al massimo mezza bottiglia;
- un Pro può prenderne 25;
- un Ultra può prenderne 100.

Se tutti i Free riempiono davvero la loro mezza bottiglia:

> 20.000 GB ÷ 0,5 GB = **40.000 Free**.

Quel 40.000 non era la stima naturale. Era il caso peggiore: tutti riempiono tutto.

### Quanto useranno naturalmente?

Non esiste ancora un dato reale Immaginia, perché non abbiamo abbastanza utenti da misurare. La ricerca disponibile mostra però lo stesso comportamento nei servizi cloud: moltissimi account usano quasi nulla e pochi utenti usano molto. Per il piano base useremo quindi un'ipotesi trasparente del **15% della quota**:

| Piano | Quota promessa | Uso medio base ipotizzato |
|---|---:|---:|
| Free | 500 MB | **75 MB** |
| Pro | 25 GB | **3,75 GB** |
| Ultra | 100 GB | **15 GB** |

Non sono dati osservati: sono il numero di partenza da sostituire con il consumo reale dopo 30, 60 e 90 giorni.

### 35.000 utenti totali: il caso richiesto

Usiamo tre conversioni:

- prudente: 2,5%;
- obiettivo di pareggio: 3,6%;
- buona: 5%.

Ipotizziamo che il 90% dei paganti scelga Pro e il 10% Ultra.

| Scenario | Free | Pro | Ultra | Paganti totali | Spazio base stimato |
|---|---:|---:|---:|---:|---:|
| Prudente 2,5% | 34.125 | 788 | 87 | 875 | **6,8 TB** |
| Obiettivo 3,6% | 33.740 | 1.134 | 126 | 1.260 | **8,7 TB** |
| Buono 5% | 33.250 | 1.575 | 175 | 1.750 | **11,0 TB** |

Quindi, nello scenario centrale:

> **35.000 utenti totali occupano circa 8,7 TB. Un NAS da 20 TB basta con ampio margine.**

Se l'uso fosse il doppio della nostra ipotesi, servirebbero circa **17,3 TB**: entrerebbero ancora, ma saremmo vicini al limite. Se tutti riempissero tutta la quota, servirebbero **57,8 TB** e non entrerebbero.

### Capacità del NAS, detta senza fingere precisione

Con 3,6% di paganti:

| Comportamento degli utenti | Capacità teorica di 20 TB |
|---|---:|
| Uso leggero | circa 200.000 account |
| Uso base, 15% delle quote | circa **80.000 account** |
| Uso pesante, 30% delle quote | circa 40.000 account |
| Tutti al massimo | circa 12.000 account misti |

Per non riempire una macchina fino all'ultimo centimetro, l'obiettivo operativo prudente è **60.000–70.000 account misti**. A 35.000 siamo comodi nello scenario base.

### Free sul NAS e paganti sul cloud: idea corretta?

**L'idea non è assurda, ma la divisione per piano non è la migliore.** Nel caso centrale da 35.000 account:

- i 33.740 Free userebbero soltanto circa **2,5 TB**;
- i 1.260 paganti userebbero circa **6,1 TB**;
- pur essendo pochi, i paganti occuperebbero più spazio perché hanno quote maggiori.

Tenere i Free soltanto sul NAS farebbe risparmiare circa:

- $18/mese usando Backblaze;
- $38/mese usando Cloudflare R2.

È un risparmio troppo piccolo per introdurre due sistemi, migrazioni complicate quando una persona si abbona, collegamenti diversi e un rischio maggiore per i Free.

### Architettura raccomandata

1. **ServerPlan già pagato:** applicazione, API e lavori controllati.
2. **Storage cloud a oggetti per tutti:** i file pubblici devono rimanere raggiungibili anche se il NAS o la connessione locale si fermano.
3. **Free:** niente cronologia lunga, cestino limitato, compressione obbligatoria e file inattivi spostati nella classe più economica.
4. **Pro/Ultra:** versioni, seconda copia, recupero più lungo e controllo di ripristino.
5. **NAS:** copia di sicurezza, archivio dei file vecchi e worker; non viene esposto direttamente a internet.

L'assicurazione del pagante non deriva dalla scritta “Amazon” o “Google”. Deriva da **versioni, almeno due copie indipendenti, controllo degli errori e prove di ripristino**.

Con 35.000 utenti nello scenario base, mettere tutti su R2 costerebbe circa **$130/mese**; su Backblaze circa **$60/mese**, richieste e traffico extra esclusi. Il NAS può conservare la seconda copia. È molto più semplice e affidabile che servire direttamente 34.000 account gratuiti dalla connessione locale.

### E se portassimo davvero il Free a 5 GB?

La quota diventerebbe dieci volte più grande. Con 35.000 account e lo stesso uso medio del 15%, i soli Free passerebbero da 2,5 TB a circa **25,3 TB**; aggiungendo Pro e Ultra arriveremmo a circa **31,4 TB**. Un NAS da 20 TB non basterebbe più.

Decisione prudente: **Free resta 500 MB** finché Stripe non è acceso e non abbiamo almeno 90 giorni di consumi reali. Possiamo aumentarlo più avanti con i numeri in mano, oppure offrire spazio bonus per azioni che generano valore invece di regalarlo indistintamente.

### Un milione di account

Con lo stesso modello del 15% servirebbero circa **248 TB**, non 197 TB come nella prima ipotesi più leggera. Servirebbero circa dodici gruppi da 20 TB; a quella scala non si comprano dodici NAS separati per il servizio pubblico: si negozia storage distribuito e si usa il NAS soltanto per copie selezionate e archivio.

---

## 6. Economia: 1.000 utenti, conversione e pareggio

### Ipotesi del modello

- ricavo medio lordo per pagante: **€6,52/mese**;
- netto dopo IVA e commissioni: **€5,06**;
- AI media di un pagante: **€0,51**;
- margine di contribuzione per pagante: **€4,55/mese**;
- costi fissi prudenti nella fase da 1.000 utenti: **€163/mese**.

### Pareggio

Servono circa:

- **36 paganti ogni 1.000 registrati**;
- cioè una conversione del **3,6%**.

### Scenari per 1.000 utenti

| Conversione | Paganti | Margine mensile prima dei costi fissi | Risultato dopo €163 |
|---:|---:|---:|---:|
| 1% | 10 | €45 | **–€118** |
| 2,2% | 22 | €100 | **–€63** |
| 2,6% | 26 | €118 | **–€45** |
| 3,6% | 36 | €164 | **circa €0** |
| 5% | 50 | €227 | **+€64** |
| 8% | 80 | €364 | **+€201** |

### Traduzione per 35.000 utenti totali

| Conversione | Paganti | Pro stimati | Ultra stimati | Contribuzione mensile prima dell'infrastruttura grande |
|---:|---:|---:|---:|---:|
| 2,5% | 875 | 788 | 87 | circa **€3.978** |
| 3,6% | 1.260 | 1.134 | 126 | circa **€5.729** |
| 5% | 1.750 | 1.575 | 175 | circa **€7.956** |

La percentuale del 3,6% non significa che su 40.000 persone 40.000 paghino. Significa che, ogni mille persone, circa 36 pagano e 964 restano Free. Su 35.000 persone: **1.260 pagano e 33.740 no**.

Questa contribuzione non è profitto finale: deve ancora pagare infrastruttura cresciuta, assistenza, tasse e sviluppo. Serve per capire l'ordine di grandezza.

### Quanti pagheranno davvero?

La stima pessimista sensata è **20–30 paganti ogni 1.000 registrati**. La stima-obiettivo è **36–50 ogni 1.000**.

Dropbox è stato intorno al 2,2–2,6% dei registrati paganti in dati pubblici storici. I benchmark SaaS freemium moderni possono essere più alti, ma spesso misurano utenti molto più qualificati e prodotti con ricavo medio superiore. Fonti: [Dropbox S-1 2017](https://www.sec.gov/Archives/edgar/data/1467623/000119312518055809/d451946ds1.htm), [Dropbox 2025](https://www.sec.gov/Archives/edgar/data/1467623/000146762326000008/dbx-20251231.htm), [ChartMogul SaaS Conversion Report](https://chartmogul.com/reports/saas-conversion-report/).

La metrica decisiva non deve essere “registrati → paganti”, ma:

> utenti che creano il primo progetto e fanno il primo export → paganti.

Questo ci dice se il prodotto dà valore prima di spendere in marketing.

### Perché non spendere ancora €14–18 mila sui creator

Siamo d'accordo: sarebbe prematuro.

Prima servono queste prove:

1. almeno 30–40% dei nuovi utenti apre o crea un progetto;
2. almeno 20–25% arriva al primo export;
3. una quota misurabile torna nella seconda settimana;
4. conversione degli utenti attivati almeno 5–8%;
5. costo di acquisizione pagante recuperabile in 6–9 mesi.

Poi si parte con micro-test da €300–1.000, link e codici separati, non con un'unica campagna da €18.000.

---

## 7. Un milione di utenti: è possibile, ma non con un solo server

### Scenario economico semplice

Margine di contribuzione mensile prima dell'infrastruttura grande, supporto e tasse:

| Conversione | Paganti su 1 milione | Margine mensile |
|---:|---:|---:|
| 1% | 10.000 | circa €45.465 |
| 2,2% | 22.000 | circa €100.023 |
| 2,6% | 26.000 | circa €118.209 |
| 3,6% | 36.000 | circa €163.674 |
| 5% | 50.000 | circa €227.325 |
| 8% | 80.000 | circa €363.720 |

Quindi sì: **con un milione di registrati si può costruire un business importante anche con conversioni modeste**, purché l'uso AI e storage sia sotto controllo.

### Architettura minima per circa 1 milione di registrati / 100.000 attivi mensili

- Cloudflare CDN, WAF e protezione;
- almeno due nodi applicativi dietro un bilanciatore;
- worker separati per immagini, video, PDF e AI;
- Neon PostgreSQL con pooling e crescita gestita;
- cache e rate limit distribuiti;
- coda affidabile per i lavori lunghi;
- storage S3 compatibile come primario;
- NAS come backup, archivio e worker;
- monitoraggio, allarmi, restore e disaster recovery.

Ordine di grandezza, prima di AI e supporto:

- carico moderato: **€2.000–6.000/mese**;
- uso pesante di export/video: **€8.000–15.000/mese**.

È una fascia di pianificazione, non un preventivo. La cifra vera arriverà solo dai dati di CPU, minuti di export, GB memorizzati e banda per utente attivo.

### Il costo nascosto più pericoloso non è lo storage: è l'AI

Le quote attuali permettono fino a:

- 40 operazioni/mese Free;
- 400 Pro;
- 1.500 Ultra.

Con costo medio di €0,005 per operazione:

- 100.000 attivi × 5 operazioni = circa €2.500/mese;
- 100.000 × 20 = circa €10.000/mese;
- un milione di Free che usano tutte le 40 = circa €200.000/mese.

Il tetto globale attuale protegge la beta ma, a grande scala, renderebbe l'AI indisponibile. Servono:

- crediti iniziali piccoli;
- budget collegato al ricavo;
- modelli economici/locali per i lavori semplici;
- cache e deduplicazione;
- operazioni costose riservate ai piani paganti.

---

## 8. Photoshop + Illustrator + AutoCAD: cosa serve davvero

### Regola strategica

Non dobbiamo clonare tre programmi completi. Sarebbe un progetto pluriennale per un team grande.

Dobbiamo prendere il **20% di funzioni che permette l'80% dei lavori** del nostro segmento, nascondendolo dietro tre livelli:

- **Semplice:** esperienza Canva;
- **Pro:** controlli precisi;
- **Produzione:** stampa, packaging, POD e 3D.

### Decisione: le funzioni approvate vanno implementate tutte

“Tutto” non significa costruire contemporaneamente tre programmi enormi. Significa che **ogni funzione approvata qui diventa un lavoro vero**, con pulsante, comportamento, test e documentazione. Verrà realizzata un blocco alla volta, in ordine di utilità e dipendenze. Non sarà più una lista di idee decorative.

### Modulo Raster Pro, ispirato a Photoshop

| Funzione | Spiegazione senza gergo | Esempio |
|---|---|---|
| Livello di regolazione | Applica una correzione senza rovinare la foto originale. Si può cambiare o spegnere dopo. | Aumenti la luminosità oggi e domani la riduci senza ricominciare. |
| Curve e Livelli | Due controlli precisi per schiarire ombre, scurire luci e aumentare il contrasto. | Recuperare un volto troppo scuro senza bruciare il cielo. |
| Istogramma | Un grafico che mostra quanta parte della foto è scura, media o chiara. | Capire se una foto è troppo buia anche prima di stamparla. |
| Canali | Separano rosso, verde, blu o altri dati dell'immagine. | Selezionare meglio capelli e cieli. |
| Maschere avanzate | Decidono dove una modifica si vede e dove no, senza cancellare davvero. | Sfocare lo sfondo ma lasciare nitido il soggetto. |
| Healing e Patch | Copiano automaticamente la consistenza vicina per togliere difetti. | Eliminare una macchia dalla pelle o un filo dal muro. |
| Riempimento intelligente | Togli un oggetto e il programma ricostruisce ciò che dovrebbe esserci dietro. | Rimuovere un turista dalla spiaggia. |
| Smart object | Conserva l'originale dentro un contenitore protetto. | Rimpicciolire e ingrandire un logo senza degradarlo ogni volta. |
| Warp prospettico | Deforma seguendo la prospettiva. | Applicare un manifesto fotografato di lato su una parete. |
| Liquify | Spinge e tira i pixel come fossero morbidi. | Correggere una piega di un vestito. |
| Motore pennelli | Pennelli con pressione, consistenza, dispersione e comportamento personalizzato. | Disegnare capelli, fumo o acquerello. |
| RAW e 16 bit | Mantiene più informazioni provenienti dalla fotocamera. | Recuperare luci e ombre di una fotografia professionale. |

Stima del primo Raster Pro utile: **12–24 settimane sviluppatore**.

### Modulo Vector Pro, ispirato a Illustrator

| Funzione | Spiegazione senza gergo | Esempio |
|---|---|---|
| Modifica dei nodi | Ogni forma vettoriale è costruita con punti e maniglie. Possiamo afferrarli e cambiare la curva. | Trasformare un cerchio in una goccia. |
| Pathfinder | È una calcolatrice per forme: unisce, sottrae, tiene solo l'incrocio o elimina l'incrocio. | Mettere un cerchio sopra un quadrato e usarlo per scavare un buco. |
| Tracciato composto | Una sola forma può contenere dei buchi veri. | La lettera O o una ciambella. |
| Tracciato di ritaglio | Una forma diventa una finestra che mostra soltanto ciò che sta dentro. | Inserire una foto dentro una stella. |
| Offset path | Crea automaticamente una copia più grande o più piccola del bordo. | Aggiungere il bordo bianco attorno a uno sticker. |
| Contorno del tratto | Trasforma una linea spessa in una forma vera modificabile. | Preparare un logo per il taglio del vinile. |
| Testo su tracciato | Le lettere seguono una linea, un arco o un cerchio. | Scritta circolare intorno a un logo. |
| Artboard | Più fogli separati nello stesso progetto. | Fronte e retro di un biglietto, più post e storia social. |
| Simboli e componenti | Un elemento principale con copie collegate. Modifichi l'originale e cambiano tutte. | Logo presente su venti formati diversi. |
| Larghezza variabile | Una linea può essere sottile in un punto e larga in un altro. | Disegnare una pennellata calligrafica. |
| Kerning | Regola lo spazio fra due lettere specifiche. | Evitare che A e V sembrino troppo lontane. |
| Legature | Unisce graficamente alcune coppie di lettere. | “fi” disegnata come un segno unico. |
| Testo trasformato in tracciato | Le lettere diventano forme, quindi la tipografia non ha bisogno del font originale. | Mandare un logo in stampa senza rischiare font sostituiti. |
| Andata e ritorno SVG/PDF | Aprire, modificare e riesportare senza trasformare tutto in una foto piatta. | Correggere il colore di un logo ricevuto in PDF. |

Stima del primo Vector Pro utile: **8–14 settimane**.

### Modulo CAD/Packaging, ispirato ad AutoCAD

| Funzione | Spiegazione senza gergo | Esempio |
|---|---|---|
| Unità e scala | Il documento sa che una linea misura davvero 10 cm, non soltanto 100 pixel. | Disegnare una scatola che deve entrare in uno scaffale. |
| Coordinate | Si scrive la posizione numerica esatta. | Mettere un foro esattamente a 25 mm dal bordo. |
| Snap | Il cursore si aggancia con precisione a estremi, centri e incroci. | Collegare due linee senza lasciare un piccolo spazio invisibile. |
| Orto e polare | Aiutano a disegnare linee dritte o con angoli prestabiliti. | Linea perfettamente orizzontale o a 45 gradi. |
| Linee, polilinee, archi e cerchi | Forme geometriche misurabili. | Disegnare il profilo di una confezione. |
| Trim ed Extend | Taglia una linea dove incontra un'altra oppure la allunga fino all'incontro. | Pulire rapidamente gli angoli di una fustella. |
| Offset | Crea una linea parallela a distanza esatta. | Aggiungere 3 mm di abbondanza. |
| Fillet | Arrotonda un angolo con un raggio preciso. | Angolo di scatola da 5 mm. |
| Chamfer | Taglia l'angolo in diagonale. | Smussare il bordo di un'etichetta. |
| Quote | Mostra le misure sul disegno. | Scrivere automaticamente “120 mm”. |
| Blocchi | Gruppi riutilizzabili con misure precise. | Simbolo di foro o linguetta ripetuto. |
| Tratteggio | Riempimento tecnico che identifica un materiale o una zona. | Separare area di taglio e area di incollaggio. |
| DXF | Formato di scambio leggibile da molti programmi CAD e macchine. | Passare la fustella alla tipografia. |

Non partiremo da DWG: è proprietario e complica licenze e compatibilità. Il primo ponte sarà DXF.

Stima per CAD/Packaging mirato: **8–16 settimane**.

### Modulo Print Production

| Funzione | Spiegazione senza gergo | Esempio |
|---|---|---|
| CMYK | I quattro inchiostri normalmente usati in tipografia. | Evitare che un blu brillante a schermo diventi viola in stampa. |
| Profilo ICC | La “carta d'identità” del modo in cui monitor, stampante e carta mostrano il colore. | Anteprima più realistica della stampa. |
| Tinta piatta/Pantone | Un inchiostro specifico già miscelato. | Rosso esatto di un marchio o inchiostro metallizzato. |
| Abbondanza | Il colore continua qualche millimetro oltre il taglio. | Nessun filetto bianco se la lama si sposta leggermente. |
| Crocini | Piccoli segni che dicono alla tipografia dove tagliare. | Rifilare un volantino A4. |
| Sovrastampa e trapping | Regole che evitano fessure bianche tra due colori stampati. | Testo nero pulito sopra un fondo colorato. |
| PDF/X | PDF con regole precise per la stampa professionale. | File accettato dal flusso automatico della tipografia. |
| Font incorporati | Le lettere viaggiano dentro il PDF. | La tipografia vede esattamente lo stesso carattere. |
| Preflight | Controllo automatico prima dell'invio. | Segnala foto a bassa qualità, font mancanti o abbondanza assente. |
| Imposizione | Dispone più pagine sul foglio grande della macchina da stampa. | Otto biglietti da visita su un unico foglio. |
| Taglio, piega e stampa separati | Ogni lavorazione ha il suo livello e colore tecnico. | Scatola con grafica, linea di taglio e linea di piega. |
| Dati variabili e barcode | Cambia automaticamente nomi, codici o numeri tra una copia e l'altra. | Mille badge tutti diversi. |

Stima del primo modulo Print Production: **10–20 settimane**. È una delle aree che può differenziarci più di cento piccoli effetti grafici.

---

## 9. Magliette, borse e oggetti: sì, facciamolo

### Perché è strategico

I mockup 2D di maglietta, tote bag e poster sono già presenti. Il passo naturale è trasformarli da semplici anteprime a un flusso ordinabile.

L'utente potrebbe:

1. scegliere il prodotto;
2. disegnare nell'area sicura;
3. ricevere controllo DPI e preflight;
4. vedere il mockup;
5. vedere prezzo e spedizione;
6. pagare;
7. ricevere tracking senza uscire da Immaginia.

### Come partire senza rischiare capitale

Usare un partner print-on-demand via API:

- **Printful:** API completa, mockup, ordini, tracking e molte tecniche di stampa; magliette da circa €7,95 prima di extra/spedizione. [API Printful](https://developers.printful.com/docs/), [prezzi magliette](https://www.printful.com/de/print-on-demand-t-shirts).
- **Gelato:** interessante per produzione locale, anche in Italia, e rete internazionale. [Rete produttiva Gelato](https://support.gelato.com/en/articles/8996105-where-is-my-apparel-clothing-order-printed).
- **Prodigi:** catalogo molto ampio, rete locale, API e white label. [Prodigi](https://www.prodigi.com/).

### MVP consigliato

Partire soltanto con:

- maglietta;
- tote bag;
- poster.

Prima ordiniamo campioni fisici da Printful e Gelato. Poi scegliamo in base a qualità italiana, costo totale, tempi, API e gestione dei difetti.

Fasi commerciali:

1. collegamento/affiliazione per validare la domanda;
2. rivendita white label con margine lordo indicativo 15–30%;
3. accordi diretti con tipografie locali quando il volume lo giustifica.

Non comprerei macchine di stampa e non terrei magazzino nella prima fase.

### Cose legali e operative da non dimenticare

- garanzia che l'utente possieda i diritti dell'immagine;
- contenuti vietati;
- IVA e fatturazione;
- regole sui resi di prodotti personalizzati;
- indirizzi e privacy;
- prodotti danneggiati o stampati male;
- SLA e tracciamento del fornitore.

---

## 10. 3D: utile, ma con tre gradini

### Gradino 1 — Anteprima 3D prodotto

Usare [three.js](https://github.com/mrdoob/three.js/) per applicare il design creato in Immaginia a modelli GLB/glTF di scatole, tazze, oggetti e packaging.

- gira nel browser;
- può essere caricato soltanto quando serve;
- permette rotazione, luci e anteprima;
- stima: **4–8 settimane**.

Per magliette e borse questo è più utile di un modellatore 3D completo.

### Gradino 2 — Packaging e fustelle

Questa funzione è già ricordata nella roadmap come voce “la fustella 3D si progetta e si stampa”, ma non è implementata.

Serve:

- editor 2D parametrico della fustella;
- linee di taglio e piega distinte;
- misure reali e abbondanza;
- anteprima di piegatura in 3D;
- export PDF/SVG/DXF per la tipografia;
- preflight prima della produzione.

Stima: **8–16 settimane** per un primo set limitato di scatole.

### Gradino 3 — Modellatore solido limitato

Per semplici oggetti stampabili in 3D:

- primitive e misure;
- unione, sottrazione e intersezione;
- controllo di solidità della mesh;
- export STL, 3MF e GLB.

Tecnologie open source adatte:

- [JSCAD](https://github.com/jscad/OpenJSCAD.org) per modellazione parametrica browser/CLI;
- [Manifold](https://github.com/elalish/manifold) per operazioni booleane robuste via WebAssembly;
- three.js per la visualizzazione.

Stima: **4–8 mesi** per un prodotto limitato ma utile. Non dobbiamo costruire Blender dentro Immaginia.

---

## 11. Beta tester senza amici o rete personale

### Sì: offrire accesso gratuito è una buona idea

Non avere amici da coinvolgere non blocca il test. Anzi, persone che non conoscono Marco possono dare giudizi più sinceri. Il problema non è trovare “chiunque”: è trovare persone che abbiano davvero un lavoro grafico da completare.

### Prima coorte: 30 persone, non mille

- 10 principianti, attività locali o piccoli ecommerce;
- 10 freelance, social media manager o grafici;
- 10 persone interessate a Etsy, print-on-demand, magliette, poster o tipografia.

Offerta consigliata:

> **90 giorni di Immaginia Pro gratuiti in cambio di un progetto reale, un export e un feedback breve.**

Non darei Ultra gratuito a vita. Attira collezionisti di offerte, crea un costo permanente e non verifica la disponibilità futura a pagare. Possiamo dare altri 90 giorni a chi completa due sessioni di feedback.

### Dove cercarli

1. **BetaList:** accetta prodotti in beta con dominio proprio e permette di misurare il traffico con parametri UTM. [Regole BetaList](https://betalist.com/criteria).
2. **Indie Hackers:** comunità di persone che costruiscono prodotti e scambiano feedback. [Gruppi Indie Hackers](https://www.indiehackers.com/groups).
3. **Reddit:** comunità come `r/alphaandbetausers`, `r/SideProject` e gruppi legati a grafica, piccole attività e stampa; prima si leggono le regole e si chiede il permesso ai moderatori.
4. **Facebook:** gruppi italiani di Canva, social media manager, commercianti, Etsy, plotter, stampa e sublimazione; niente messaggio copiato ovunque. Prima si chiede all'amministratore.
5. **Product Hunt:** utile quando il prodotto è già presentabile e abbiamo corretto ciò che emerge dai primi tester. Permette anche di indicare che il prodotto è in beta e offrire una promozione. [Guida Product Hunt](https://www.producthunt.com/launch).
6. **Tipografie e negozi locali:** anche una sola tipografia può portarci cinque clienti veri con file veri e problemi veri.

### Il messaggio deve chiedere un compito, non un favore

Esempio:

> Sto costruendo Immaginia: semplice come Canva, preciso quando serve, capace di arrivare fino a stampa, packaging e prodotto fisico. Cerco 30 persone che debbano creare davvero un post, un volantino o una grafica per maglietta. Offro 90 giorni Pro gratuiti. In cambio chiedo di completare un progetto, esportarlo e dirmi dove vi siete bloccati. Non serve essere esperti.

### Numeri della prima prova

- 100 candidature o visite qualificate;
- 30 tester accettati;
- 20 primi progetti;
- 15 primi export;
- 10 conversazioni di feedback;
- almeno 3 persone che chiedono spontaneamente di continuare.

Se otteniamo soltanto iscrizioni e nessun progetto, non abbiamo trovato beta tester: abbiamo trovato persone che raccolgono accessi gratuiti.

---

## 12. Direzione operativa di Claude Code

### Verifica dell'ambiente

Claude Code è installato, autenticato con l'abbonamento Max e utilizzabile direttamente dal terminale della repository. Anche l'applicazione Claude è aperta, ma non serve prendere il controllo della finestra grafica: il terminale consente incarichi separati, ripetibili e controllabili.

### Ruoli

- **Marco:** proprietario, decide priorità, costi, servizi esterni e cambi radicali.
- **Codex:** direttore tecnico; prepara l'ordine, controlla il lavoro, legge le differenze e accetta o respinge.
- **Claude Code:** esecutore principale; indaga, implementa, prova e documenta un blocco alla volta.

### Protocollo severo

1. **Un solo obiettivo:** niente incarichi come “implementa Illustrator”. L'ordine sarà, per esempio, “Pathfinder: unisci e sottrai due forme, con cronologia e test browser”.
2. **Confini scritti:** risultato visibile, cose da non toccare, file probabili, test obbligatori e condizione di completamento.
3. **Lettura prima del codice:** Claude legge `CLAUDE.md`, la parte pertinente di `CONTINUA.md`, `ROADMAP.md` e il codice esistente.
4. **Ambiente isolato:** quando possibile usa un ramo/worktree separato, così non collide con altre sessioni già aperte.
5. **Nessun permesso pericoloso:** non si usa il bypass totale dei controlli.
6. **Prova visibile:** il pulsante deve produrre un cambiamento reale nel browser; non basta che il codice compili.
7. **Controlli completi:** tipi, build, test pertinente e gruppo browser coinvolto.
8. **Revisione indipendente:** Codex legge ogni file cambiato, cerca regressioni, controlla i test e verifica che non siano stati resi più deboli.
9. **Respinto significa rifatto:** una consegna incompleta torna a Claude con errori precisi. Codex interviene sul codice soltanto quando Claude fallisce ripetutamente o la correzione è troppo delicata.
10. **Piccoli blocchi pubblicabili:** si conserva una versione funzionante prima di iniziare la funzione successiva.

Il terminale supporta incarichi non interattivi, sessioni nominate, continuazione e limiti di spesa. Useremo sessioni nuove e nominate per non confonderle con le conversazioni Claude già aperte da Marco.

### Cosa significa “implementare tutto”

Tutte le funzioni approvate entrano nella coda di produzione. Non verranno dichiarate fatte perché esiste un pulsante o una libreria. Ogni voce deve avere:

- effetto visibile;
- annulla/ripeti quando applicabile;
- salvataggio e riapertura;
- traduzioni;
- accessibilità;
- prova nel browser;
- aggiornamento della roadmap e del diario.

È un programma di sviluppo di molti mesi, non un unico prompt. L'ordine resta P0 → P1 → P2 → P3, così non costruiamo il tetto prima di avere una casa vendibile.

---

## 13. Roadmap aggiornata e ordinata

### P0 — Rendere vendibile ciò che già esiste

1. Stripe live: otto prezzi, webhook, rimborsi e test completi.
2. Documentazione unica: rimuovere dati vecchi e contraddizioni.
3. Inventario ServerPlan, isolamento, prova di carico e ripristino.
4. Monitoraggio, allarmi e limiti di spesa.
5. Otto template “eroe” e Template Factory n8n.
6. Telemetria: primo progetto, primo export, ritorno e conversione.
7. Pagina beta, inviti a coorti e misurazione del consumo medio per piano.

### P1 — Costruire la differenza

8. Vector Pro: nodi, Pathfinder, compound/offset, testo su tracciato, artboard.
9. Print Production: bleed, crocini, CMYK/ICC, tinte piatte, PDF/X, preflight.
10. Raster Pro: regolazioni modificabili, Curve/Livelli, healing, riempimento intelligente e smart object.
11. Revisione cliente: commenti, confronto versioni e approvazione.
12. Master Design: un progetto collegato a molti formati social/stampa.
13. Vector Trace e pulizia automatica del tracciato.

### P2 — Portare il file alla produzione

14. POD MVP con Printful/Gelato: maglietta, tote bag, poster.
15. Visualizzatore mockup 3D.
16. Packaging/Dieline Studio, estendendo la voce roadmap già esistente.
17. Import/export DXF.
18. Planner Studio v2: master visuale, componenti e marketplace.
19. Content Planner: calendario, approvazione e pubblicazione social.

### P3 — Ecosistema

20. Modellatore solido parametrico limitato e export STL/3MF.
21. Video multitraccia.
22. SDK plugin e marketplace di terze parti.
23. Programma creator, solo dopo prove di prodotto e conversione.

### Ordine che consiglierei nei prossimi 90 giorni

**Mese 1**

- chiudere Stripe e monitoraggio;
- misurare attivazione/export;
- ripulire documentazione e roadmap;
- inventariare ServerPlan.

**Mese 2**

- otto template eroe;
- Pathfinder + modifica nodi;
- bleed, crocini e preflight base;
- prova campioni POD.

**Mese 3**

- pilot POD con tre prodotti;
- master design multiformato;
- primo mockup 3D;
- test con 30–100 utenti reali.

---

## 14. Posizionamento: lo spazio contro Canva

Canva dichiara oltre 260 milioni di utenti mensili e continua a crescere. Cercare la parità generale sarebbe una battaglia costosissima. Fonti: [Canva 2025 Wrap](https://www.canva.com/newsroom/news/canva-2025-wrap/), [Affinity gratuito](https://www.canva.com/newsroom/news/affinity-free/).

### Segmento consigliato

- freelance e micro-agenzie;
- attività locali;
- piccoli ecommerce e creator;
- venditori di prodotti personalizzati;
- tipografie e clienti che devono approvare file.

### Promessa di prodotto

> **Immaginia trasforma un brief in una campagna social e stampa pronta, modificabile e verificata: semplice all'inizio, precisa quando serve.**

Il vantaggio non deve essere “abbiamo più tasti”. Deve essere:

- progetto unico;
- adattamento social;
- controllo professionale;
- approvazione cliente;
- stampa/POD/packaging;
- tracking della produzione.

### Interfaccia consigliata

I moduli avanzati restano nascosti finché non servono:

- Raster Pro;
- Vector Pro;
- CAD/Packaging;
- Print Production;
- Product/POD;
- 3D Preview;
- Planner Studio;
- Social Publish.

Così il principiante non si spaventa e il professionista non si sente bloccato.

---

## 15. KPI: quando possiamo dire che il sogno sta diventando un'azienda

### North Star

**Progetti completati, esportati o ordinati per utente attivo.**

### Funnel minimo

1. visita;
2. registrazione;
3. primo progetto;
4. primo export;
5. ritorno entro 7/14 giorni;
6. pagamento;
7. secondo pagamento o ordine.

### Soglie prima di investire forte

- attivazione primo progetto: almeno 30–40%;
- primo export: almeno 20–25%;
- ritorno a 14 giorni: almeno 15–20%;
- conversione su utenti attivati: almeno 5–8%;
- costo variabile Free sotto controllo;
- restore, pagamenti ed export affidabili.

---

## 16. Registro delle decisioni

| Decisione | Stato |
|---|---|
| Planner Studio v1 | fatto |
| Planner Builder visuale | roadmap, P2 |
| Content Planner social | roadmap, P2 |
| Login Google/GitHub | testato e funzionante |
| €14–18 mila creator | non spendere ora |
| ServerPlan per beta | sì, dopo inventario e prove |
| NAS | backup/archivio/worker, non server unico |
| NAS consigliato | QNAP TS-664-8G + 5×8 TB RAID 6 |
| SSD normali al posto degli HDD | tecnicamente possibili, economicamente sconsigliati per 20 TB |
| SSD M.2 | soltanto cache futura, se le misurazioni mostrano bisogno |
| Quota Free attuale nel prodotto | 500 MB; non è più considerata definitiva: testare 1 GB e 2 GB in beta, 2,5 GB solo come test successivo |
| 35.000 utenti, scenario 3,6% | 33.740 Free, 1.134 Pro, 126 Ultra, circa 8,7 TB |
| Free NAS / paganti cloud | non dividere il deposito primario per piano; differenziare backup e versioni |
| POD | sì, pilot con Printful/Gelato |
| prodotti iniziali | maglietta, tote bag, poster |
| 3D | viewer → fustelle → solidi limitati |
| clone completo Adobe/AutoCAD | no; moduli mirati |
| funzioni professionali approvate | tutte in coda di implementazione, una alla volta con test |
| beta tester | 30 persone, 90 giorni Pro, progetto reale + export + feedback |
| Claude Code | esecutore da terminale; Codex dirige, controlla e respinge se incompleto |
| nicchia | social-to-print/POD/packaging per piccoli professionisti |

---

## 17. Numeri da verificare prima di firmare o comprare

- configurazione reale e banda del server ServerPlan;
- condizioni reali del backup ServerPlan;
- prezzo energia e luogo fisico del NAS;
- connettività, UPS e sicurezza del luogo;
- spazio medio per Free/Pro/Ultra dopo 90 giorni;
- minuti CPU/GPU per export e AI;
- costi e qualità dei campioni Printful/Gelato;
- prezzi Stripe live e margine netto per piano;
- percentuale reale di primo export e conversione.

---

## 18. Conclusione

Immaginia può avere uno spazio reale, ma non come copia generica di Canva, Photoshop, Illustrator, AutoCAD e Blender tutti insieme.

La strada più forte è questa:

> **Canva nella semplicità, Illustrator nella precisione necessaria, tipografia nel controllo e Shopify/POD nella produzione.**

Il prossimo salto non richiede cento funzioni nuove. Richiede:

1. rendere vendibile e misurabile ciò che già funziona;
2. completare Vector Pro e Print Production;
3. collegare tre prodotti POD;
4. provare il flusso con utenti veri;
5. usare i dati per scegliere cosa costruire dopo.

Questa memoria viva va aggiornata ogni volta che una decisione cambia o una funzione viene completata.

---

## 19. Aggiornamento 9 agosto 2026 — calcolatore spazio, quota Free e NAS

### Google Sheet operativo

È stato creato un calcolatore nativo e modificabile su Google Drive:

- [Immaginia — Calcolatore spazio utenti e NAS](https://docs.google.com/spreadsheets/d/1NPJqg7tfcX7R4ny03dEEdgDkiADV58T7iyspV_kzDbo/edit)
- le celle gialle sono modificabili;
- include scenari da 1.000 a 40.000 utenti;
- confronta quota Free da 0,5, 1, 2, 2,5 e 5 GB;
- calcola lo spazio totale, il costo annuale R2/B2/AWS e il confronto con un NAS da 20 TB;
- contiene una scheda con quattro NAS e una spiegazione semplice di HDD, SSD e cache NVMe;
- contiene due grafici nativi e formule verificate senza errori.

### Ipotesi base del calcolatore

- uso medio: 15% della quota promessa;
- conversione a pagamento: 3,6%;
- distribuzione paganti: 90% Pro e 10% Ultra;
- quote: Free 0,5 GB, Pro 25 GB, Ultra 100 GB;
- NAS: 20 TB realmente utilizzabili;
- costo economico annuo del NAS: €850, comprendendo ammortamento, energia e riserva manutenzione;
- cambio modificabile: 1 USD = €0,92;
- tariffe di spazio modificabili: R2 $15/TB/mese, B2 $6,95/TB/mese, AWS S3 Standard $23–26/TB/mese.

Questi costi cloud coprono soprattutto lo spazio. Operazioni, richieste, eventuale trasferimento dati, calcolo CPU/GPU e assistenza vanno misurati separatamente.

### 35.000 utenti: conto base corretto

Con 35.000 utenti totali e conversione del 3,6%:

- 33.740 Free;
- 1.260 paganti;
- 1.134 Pro;
- 126 Ultra.

Con quota Free da 500 MB e uso medio del 15%:

- Free: 2,53 TB;
- Pro: 4,25 TB;
- Ultra: 1,89 TB;
- totale: 8,67 TB.

### Cosa succede cambiando soltanto la quota Free

| Quota Free promessa | Uso medio Free al 15% | Spazio totale a 35.000 utenti | Entra in 20 TB? |
|---:|---:|---:|---|
| 0,5 GB | 0,075 GB | 8,67 TB | sì |
| 1 GB | 0,15 GB | 11,20 TB | sì |
| 2 GB | 0,30 GB | 16,26 TB | sì |
| 2,5 GB | 0,375 GB | 18,80 TB | sì, ma con poco margine |
| 5 GB | 0,75 GB | 31,45 TB | no |

Decisione aggiornata: 500 MB possono essere pochi per un utente creativo attivo, ma non abbiamo ancora dati reali. In beta testare prima 1 GB e 2 GB. Provare 2,5 GB soltanto dopo aver misurato occupazione, ritorno e abuso. Non promettere subito 5 GB.

### Costi annuali dello spazio per numero di utenti

| Utenti totali | Spazio totale | R2 / anno | B2 / anno | Free sul NAS + paganti su R2 | Risparmio del mix rispetto a tutto R2 |
|---:|---:|---:|---:|---:|---:|
| 1.000 | 0,25 TB | €42 | €19 | €880 | −€838 |
| 5.000 | 1,24 TB | €205 | €95 | €995 | −€790 |
| 10.000 | 2,48 TB | €410 | €190 | €1.141 | −€730 |
| 15.000 | 3,72 TB | €616 | €285 | €1.286 | −€670 |
| 20.000 | 4,96 TB | €821 | €380 | €1.431 | −€611 |
| 30.000 | 7,43 TB | €1.231 | €570 | €1.722 | −€491 |
| 35.000 | 8,67 TB | €1.436 | €665 | €1.867 | −€431 |
| 40.000 | 9,91 TB | €1.641 | €761 | €2.013 | −€371 |

Lettura semplice: con le ipotesi attuali, mettere i Free sul NAS e i paganti su R2 **non fa risparmiare entro 40.000 utenti**, se contiamo correttamente circa €850/anno per ammortamento, corrente e manutenzione del NAS. A 35.000 utenti il mix costerebbe circa €431/anno in più di tutto su R2, oltre a proteggere peggio i file Free se non esiste una seconda copia.

Mettere tutto sul NAS diventerebbe teoricamente più economico di R2 intorno a 20.000–30.000 utenti, ma non è una soluzione prudente: corrente, linea, guasto, furto o incendio possono rendere Immaginia indisponibile o far perdere file. La soluzione raccomandata resta cloud pubblico come deposito principale e NAS come backup, archivio ed eventuale worker.

ServerPlan è già pagato ogni mese: per la beta il suo costo incrementale è €0. Il vantaggio è evitare di comprare subito un altro server, non cancellare il canone che esiste già.

### NAS: lista aggiornata

| Modello | Vani | Punti forti | Solo chassis, stima | Configurazione completa indicativa |
|---|---:|---|---:|---:|
| QNAP TS-664-8G | 6 | 2×2,5 GbE, 2 M.2, un vano libero | circa €870–900 | circa €2.850–2.900 |
| ASUSTOR Lockerstor 6 Gen2 AS6706T | 6 | 2×2,5 GbE, 4 M.2 | circa €900 | circa €2.900 |
| Synology DS1525+ | 5 | software maturo, 2×2,5 GbE, 2 M.2 | circa €800–1.000 | circa €2.800–3.000 |
| UGREEN DXP6800 Pro | 6 | CPU potente, 2×10 GbE, 2 M.2 | circa €1.100 | circa €3.100 |

La scelta consigliata resta **QNAP TS-664-8G + 5× IronWolf 8 TB + UPS**, circa €2.900. Con cinque dischi da 8 TB si hanno 40 TB grezzi; RAID 6, formattazione e margine operativo portano la pianificazione prudente a circa 20 TB utilizzabili.

### SSD normali: risposta aggiornata

Il QNAP TS-664 supporta anche SSD SATA da 2,5 pollici e due SSD M.2. Quindi la risposta tecnica è sì: gli SSD normali possono funzionare se presenti nella lista di compatibilità.

La risposta economica, ad agosto 2026, è no:

- cinque IronWolf 8 TB: circa €1.752;
- cinque SSD SATA consumer 8 TB: circa €10.000 ai prezzi italiani trovati;
- cinque SSD da 8 TB più adatti a carichi NAS/enterprise: fino a circa €12.500 o più.

Il compromesso corretto è:

1. HDD CMR specifici per NAS per i file;
2. eventualmente due NVMe piccoli come cache soltanto se i test mostrano lentezza con miniature e molti file piccoli;
3. UPS obbligatorio;
4. almeno una copia esterna o nel cloud: RAID non significa backup.

### Decisioni aggiunte al registro

| Decisione | Stato aggiornato |
|---|---|
| Quota Free | 500 MB è la configurazione attuale, non la decisione finale |
| Test quota Free | 1 GB e 2 GB in beta; 2,5 GB dopo i primi dati; 5 GB no per ora |
| Free sul NAS / paganti cloud | calcolato: non conviene economicamente fino a 40.000 utenti con le ipotesi base |
| Acquisto NAS immediato | non necessario per partire; comprare quando serve davvero per backup/archivio o quando i dati reali lo giustificano |
| NAS preferito | QNAP TS-664-8G, ma ricontrollare prezzi e compatibilità prima dell'ordine |
| SSD consumer 8 TB | tecnicamente possibili, economicamente da escludere oggi |
| Architettura prudente | ServerPlan per app + cloud object storage primario + NAS di backup/archivio |

---

## 20. Aggiornamento 9 agosto 2026 — incassi, costi e migrazione Free → Pro/Ultra

### Google Sheet aggiornato

Lo stesso file Google contiene ora due nuove schede:

- **Incassi e costi**: scenari da 1.000 a 40.000 utenti, con incasso lordo, IVA da accantonare, Stripe, AI, storage, spesa operativa e risultato tecnico;
- **Migrazione Free-Pro**: spiega il trasferimento automatico dei file dal NAS al cloud quando un cliente passa a Pro o Ultra.

Le celle gialle sono modificabili. Per simulare il modello Free sul NAS e Pro/Ultra nel cloud si impostano:

- `B16 = 850` euro/anno di costo economico NAS;
- `B26 = 0%` di spazio Free pagato nel cloud;
- `B27 = 100%` di spazio Pro/Ultra pagato nel cloud.

### Risposta semplice: 1.000 utenti totali

Con conversione a pagamento del 3,6% e mix paganti 90% Pro / 10% Ultra:

- 964 Free;
- 32 Pro;
- 4 Ultra;
- 36 clienti paganti in totale.

Scenario base con tutto lo storage nel cloud:

| Voce mensile | Importo |
|---|---:|
| Incasso lordo dei clienti | €238,32 |
| IVA da tenere da parte | €42,98 |
| Spesa operativa vera | €167,66 |
| Denaro totale che esce o va accantonato | €210,64 |
| Risultato tecnico provvisorio | **€27,68** |

Su dodici mesi: circa €2.859,84 incassati e €332,18 di risultato tecnico.

**Importante:** oggi i piani a pagamento sono disattivati durante la beta, quindi l'incasso reale attuale è €0. Questi numeri sono una previsione per quando verrà attivato Stripe. Non comprendono stipendio, marketing, assistenza umana, commercialista, imposte sul reddito, rimborsi e costi di stampa. Il risultato tecnico non è utile netto personale.

### Scenari da 1.000 a 40.000 utenti

| Utenti totali | Incasso lordo/mese | Spesa operativa/mese | IVA da accantonare | Uscite + IVA | Risultato tecnico/mese |
|---:|---:|---:|---:|---:|---:|
| 1.000 | €238,32 | €167,66 | €42,98 | €210,64 | €27,68 |
| 5.000 | €1.174,22 | €495,42 | €211,74 | €707,16 | €467,05 |
| 10.000 | €2.348,43 | €905,84 | €423,49 | €1.329,32 | €1.019,11 |
| 15.000 | €3.522,65 | €1.316,26 | €635,23 | €1.951,49 | €1.571,16 |
| 20.000 | €4.980,53 | €1.732,91 | €898,13 | €2.631,04 | €2.349,48 |
| 30.000 | €7.949,96 | €2.567,41 | €1.433,60 | €4.001,01 | €3.948,94 |
| 35.000 | €9.434,67 | €2.984,66 | €1.701,33 | €4.686,00 | €4.748,67 |
| 40.000 | €10.919,39 | €3.401,91 | €1.969,07 | €5.370,98 | €5.548,40 |

Questa tabella mantiene costi base minimi pari a €85/mese. Oltre i primi utenti dovremo sostituire questa ipotesi con costi reali misurati di database, supporto, elaborazione, sicurezza e personale: i risultati alti non sono una promessa di profitto.

### Ipotesi economiche usate

- prezzi Immaginia: Pro promo €5,90/mese o €59/anno per i primi 500 Pro; poi €7,90/mese o €79/anno nel primo anno; Ultra €14,99/mese o €149/anno;
- 75% degli abbonati paga mensilmente e 25% annualmente;
- IVA 22%;
- Stripe Payments: 1,5% + €0,25 per addebito;
- Stripe Billing: 0,7% del fatturato ricorrente;
- AI: €0,005 per operazione; Free usa mediamente il 25% della quota, Pro/Ultra il 20%;
- costi base minimi: €85/mese;
- ServerPlan aggiuntivo: €0 perché il server è già pagato;
- storage cloud calcolato dalle quote e dall'uso medio presenti nella scheda Calcolatore.

### Free sul NAS e paganti nel cloud: si può fare?

**Sì, tecnicamente è possibile. Oggi però non è implementato.**

Il codice attuale espone un solo provider S3 compatibile alla volta tramite `getStorage()`. Non esistono ancora due depositi contemporanei scelti in base al piano, né uno stato di migrazione per ogni file.

Flusso da implementare:

1. Stripe conferma realmente il pagamento;
2. l'account diventa Pro/Ultra e passa allo stato `migrazione in corso`;
3. tutti i nuovi file vengono scritti subito nel cloud;
4. un lavoro automatico copia a piccoli lotti i file vecchi dal NAS al cloud;
5. ogni copia viene controllata con dimensione e checksum;
6. durante il trasloco, l'app legge dal cloud se il file è già arrivato, altrimenti dal NAS;
7. il cloud diventa deposito principale solo dopo che tutti i file sono stati verificati;
8. la copia sul NAS resta 7–30 giorni come sicurezza e poi segue la politica di backup.

Cose da costruire nel codice:

- due provider configurabili insieme, `nas` e `cloud`;
- per ogni file: provider, chiave, peso, checksum, versione e stato della migrazione;
- coda di lavori idempotente, ripetibile senza duplicare o perdere file;
- lettura doppia temporanea e nuovi upload diretti nel cloud;
- registro errori, allarme amministratore, tentativi automatici e pulsante di ripresa;
- test reali di backup e ripristino.

Se la migrazione fallisce, il cliente deve restare Pro/Ultra e continuare a leggere i file dal NAS. La copia NAS non va cancellata finché il cloud non ha superato tutti i controlli.

In caso di ritorno al Free, non fare subito il percorso inverso. Dare un periodo di grazia, mostrare l'eventuale superamento quota, permettere download o cancellazione e soltanto dopo archiviare o migrare in modo controllato.

### Il cliente pagante riceve davvero un servizio migliore

Possiamo offrire a Pro/Ultra:

- cloud come deposito principale;
- più copie e ripristino prioritario;
- cronologia/versioni più lunghe;
- priorità nelle code di export;
- file originali più grandi e quote più alte.

Non promettere ancora percentuali di disponibilità o garanzie assolute finché backup e ripristino non vengono testati e misurati.

### Convenienza a 1.000 utenti

Con tutto su R2, lo storage dei 1.000 utenti costa circa €3,48/mese nello scenario base.

Con Free sul NAS e paganti nel cloud:

- cloud dei soli paganti: circa €2,48/mese;
- costo economico NAS: circa €70,83/mese, cioè €850/anno;
- risultato tecnico: circa **−€42,15/mese** invece di +€27,68/mese.

Quindi a 1.000 utenti il NAS non si compra per risparmiare: costa molto più dello spazio cloud risparmiato. Ha senso prima come backup, archivio e protezione aggiuntiva. Il modello ibrido può diventare una Fase 2 dopo utenti reali, misure vere e necessità operative concrete.

---

## 21. Aggiornamento 9 agosto 2026 — dischi compatibili con QNAP TS-664-8G

### Chiarimento sul nome

`TS-664-8G` non significa 8 TB di spazio. `8G` indica gli **8 GB di RAM** installati nel NAS. Il QNAP viene venduto senza dischi e i dischi vanno acquistati separatamente.

### Quanti dischi entrano

- 6 vani frontali SATA;
- ogni vano ospita un HDD SATA da 3,5 pollici oppure un SSD SATA da 2,5 pollici compatibile;
- 2 slot interni M.2 2280 NVMe aggiuntivi, usabili per cache o pool SSD; non sostituiscono i sei vani e non sono hot-swap;
- quindi: massimo 6 dischi principali più 2 SSD M.2 interni.

Non accetta dischi SAS nei sei vani. I dischi USB esterni possono essere collegati per backup, ma non fanno parte del RAID principale.

### Capacità documentata da QNAP

QNAP pubblicizza il TS-664 con sei HDD da 24 TB. Sono 144 TB grezzi; in RAID 5 rimangono 120 TB nominali. Il riferimento ufficialmente documentato è quindi **fino a 24 TB per ciascuno dei sei vani**. Prima dell'acquisto va sempre controllato il codice esatto del disco nella lista di compatibilità QNAP, perché modello e firmware contano.

| Configurazione completa | Spazio grezzo | RAID 5 nominale | RAID 6 nominale |
|---|---:|---:|---:|
| 6×8 TB | 48 TB | 40 TB | 32 TB |
| 6×12 TB | 72 TB | 60 TB | 48 TB |
| 6×16 TB | 96 TB | 80 TB | 64 TB |
| 6×20 TB | 120 TB | 100 TB | 80 TB |
| 6×24 TB | 144 TB | 120 TB | 96 TB |

Lo spazio mostrato dal NAS sarà inferiore per differenza TB/TiB, formattazione, sistema, snapshot e margine libero.

### Configurazione Immaginia raccomandata per circa 20 TB

**5× HDD NAS da 8 TB CMR in RAID 6.**

- 40 TB grezzi;
- 24 TB nominali dopo i due dischi equivalenti di protezione RAID 6;
- circa 21,8 TiB prima degli altri consumi;
- pianificazione prudente: circa 18–20 TB realmente disponibili;
- sesto vano libero per espansione futura.

Se si usano 6×8 TB in RAID 6 si ottengono 32 TB nominali, ma si occupano tutti i vani.

### Dischi consigliati

Usare HDD SATA da 3,5 pollici, tecnologia **CMR**, progettati per NAS e funzionamento continuo. Famiglie adatte: Seagate IronWolf/IronWolf Pro, WD Red Plus/Red Pro e Toshiba N300, scegliendo sempre un codice presente nella lista QNAP.

Evitare:

- dischi SAS;
- HDD SMR dentro il RAID;
- dischi desktop economici non progettati per vibrazioni e uso continuo;
- sei modelli o capacità differenti.

Dischi di capacità differenti possono funzionare, ma in un RAID lo spazio viene calcolato sulla capacità del disco più piccolo. Esempio: un disco da 16 TB insieme a dischi da 8 TB viene trattato come se fosse da 8 TB finché il resto dell'array non viene aggiornato.

### SSD

Gli SSD SATA consumer da 2,5 pollici possono entrare fisicamente nei sei vani se compatibili, ma per grandi capacità costano molto più degli HDD NAS e possono avere resistenza alle scritture inferiore. Per Immaginia il compromesso resta HDD NAS CMR per i file; i due M.2 NVMe si aggiungono soltanto se test reali dimostrano che serve cache per molti file piccoli.

---

## 22. Aggiornamento 9 agosto 2026 — prezzi dischi e crescita graduale del RAID

### Correzione della lettura a 40.000 utenti

Con conversione del 3,6%, 40.000 utenti totali significano:

- 38.560 Free;
- 1.296 Pro;
- 144 Ultra;
- 1.440 paganti totali.

Non sono 13.000 Pro: il numero corretto è **1.296 Pro**.

### Spazio richiesto a 40.000 utenti

Con quota Free attuale da 500 MB e uso medio del 15%:

- Free: circa 2,89 TB;
- Pro: circa 4,86 TB;
- Ultra: circa 2,16 TB;
- tutti insieme: circa 9,91 TB.

Se soltanto i Free fossero sul NAS, servirebbero circa 2,89 TB. Portando la quota Free a 2 GB, i Free occuperebbero circa 11,57 TB. Quindi due dischi da 24 TB in RAID 1, con 24 TB nominali disponibili, coprirebbero già lo scenario da 40.000 utenti nelle ipotesi attuali.

### Prezzi verificati ad agosto 2026

| Disco | Prezzo indicativo per unità | Quantità | Totale dischi |
|---|---:|---:|---:|
| Seagate IronWolf 8 TB CMR | circa €300–340 | 5 | circa €1.500–1.700 |
| Seagate IronWolf 8 TB CMR | circa €300–340 | 6 | circa €1.800–2.040 |
| Seagate IronWolf Pro 24 TB | circa €895–1.000 | 2 | circa €1.790–2.000 |
| Seagate IronWolf Pro 24 TB | circa €895–1.000 | 6 | circa €5.370–6.000 |

Il solo NAS TS-664-8G è stimato intorno a €890. UPS, cavi e backup esterno restano separati.

### Confronto delle scelte

| Configurazione | RAID | Spazio nominale | Protezione | Giudizio |
|---|---|---:|---|---|
| 5×8 TB | RAID 6 | 24 TB | sopporta 2 guasti | più economica e prudente, un vano libero |
| 6×8 TB | RAID 6 | 32 TB | sopporta 2 guasti | più spazio, ma tutti i vani occupati |
| 2×24 TB | RAID 1 | 24 TB | sopporta 1 guasto | migliore per comprare i dischi a rate |
| 6×24 TB | RAID 6 | 96 TB | sopporta 2 guasti | non comprare oggi: troppo costosa e sovradimensionata |

### Possiamo iniziare con due dischi da 24 TB?

**Sì.** Configurare QTS con 2×24 TB in RAID 1. I due dischi contengono la stessa copia e lo spazio disponibile nominale è 24 TB.

Percorso approvato:

1. 2×24 TB, RAID 1: 24 TB nominali;
2. aggiungere il terzo 24 TB e migrare a RAID 5: 48 TB nominali;
3. aggiungere il quarto 24 TB e migrare a RAID 6: restano 48 TB, ma si passa dalla protezione contro un guasto alla protezione contro due guasti;
4. aggiungere il quinto 24 TB: 72 TB nominali in RAID 6;
5. aggiungere il sesto 24 TB: 96 TB nominali in RAID 6.

QNAP QTS supporta ufficialmente migrazione RAID online e aggiunta di dischi mantenendo il pool accessibile. I nuovi dischi devono essere HDD come gli esistenti e avere capacità almeno pari al disco più piccolo. Il disco aggiunto viene cancellato; i dati esistenti restano.

### Precauzioni obbligatorie

- scegliere QTS e pianificare il RAID fin dal primo avvio;
- usare dischi uguali o almeno stesso tipo e capacità;
- fare un backup cloud/esterno prima di ogni migrazione;
- collegare il NAS a un UPS;
- non spegnere o rimuovere dischi durante la ricostruzione;
- aspettarsi molte ore o giorni di ricostruzione e prestazioni inferiori;
- ricordare che RAID non è backup.

### Decisione aggiornata

Non acquistare sei dischi da 24 TB oggi. Se il NAS viene comprato e Marco vuole diluire la spesa, **2×24 TB in RAID 1 è il percorso più espandibile**. Costo iniziale indicativo: circa €1.800–2.000 di dischi, circa €2.700–2.900 includendo il QNAP, prima di UPS e backup.

Economicamente, il NAS continua a non essere necessario per lanciare la beta: il cloud costa meno ai volumi iniziali. L'acquisto va fatto per backup, controllo operativo o crescita reale, non perché 40.000 utenti lo richiedano già oggi.

---

## 23. Aggiornamento 9 agosto 2026 — obiettivo 500.000–10 milioni e azienda automatizzata

### La direzione strategica

40.000 utenti non sono il traguardo: sono una tappa utile per verificare che Immaginia sappia acquisire, attivare, convertire e assistere utenti senza bruciare cassa.

La scala-obiettivo diventa:

1. 500.000 utenti;
2. 1 milione di utenti;
3. 5 milioni di utenti;
4. 10 milioni di utenti come obiettivo molto ambizioso.

La missione economica è costruire un'azienda profittevole e di valore, aumentando quanto più possibile le probabilità che Marco ne ricavi ricchezza. Non è possibile promettere che Marco diventerà ricco: il risultato dipenderà da prodotto, distribuzione, conversione, margini, concorrenza ed esecuzione.

### Modello di scala con l'ipotesi attuale

Il foglio usa per ora una conversione complessiva del 3,6%: il 90% dei paganti è Pro e il 10% Ultra. La quota Free è 500 MB e l'utilizzo medio ipotizzato è il 15% della quota. Sono ipotesi modificabili, non dati reali.

| Utenti totali | Free | Paganti | Pro | Ultra | Spazio stimato totale |
|---:|---:|---:|---:|---:|---:|
| 40.000 | 38.560 | 1.440 | 1.296 | 144 | 9,91 TB |
| 500.000 | 482.000 | 18.000 | 16.200 | 1.800 | 123,9 TB |
| 1.000.000 | 964.000 | 36.000 | 32.400 | 3.600 | 247,8 TB |
| 5.000.000 | 4.820.000 | 180.000 | 162.000 | 18.000 | 1.239 TB |
| 10.000.000 | 9.640.000 | 360.000 | 324.000 | 36.000 | 2.478 TB |

Questi numeri mostrano anche il limite del NAS: può essere utile come backup, laboratorio o primo livello per una parte degli utenti, ma non è l'architettura primaria adatta a milioni di persone. A quella scala servono object storage, database e servizi distribuiti, code di lavoro, ridondanza, monitoraggio e procedure operative professionali.

### Obiettivo di automazione

L'obiettivo realistico è automatizzare il 90–98% delle attività ripetitive, non eliminare ogni responsabilità umana.

Automatizzabili:

- checkout, rinnovi, upgrade/downgrade e recupero dei pagamenti falliti;
- creazione dei documenti di pagamento e riconciliazione;
- apertura, classificazione e risposta ai ticket semplici tramite knowledge base e AI;
- monitoraggio, allarmi, restart e rollback entro regole prestabilite;
- backup, checksum, report e prove programmate di ripristino;
- conteggio quote, costi AI/cloud, previsioni e avvisi di budget;
- instradamento futuro degli ordini Print-on-Demand e notifiche al cliente;
- report operativi giornalieri e settimanali.

Devono restare sotto approvazione di Marco o di professionisti responsabili:

- conto bancario, KYC, firme e contratti;
- dichiarazioni fiscali, regime IVA ed e-fatture ufficiali;
- cambi di prezzo, aumenti di budget e impegni economici importanti;
- chargeback, rimborsi elevati e controversie;
- incidenti di sicurezza, perdita dati, comunicazioni legali e data breach;
- assunzioni, licenziamenti, ban definitivi e scelte strategiche.

### Divisione dei ruoli

- **Marco:** proprietario, decisioni strategiche e approvazioni finanziarie, fiscali, legali e irreversibili.
- **Codex:** direttore operativo e tecnico; prepara il piano, assegna istruzioni precise, verifica il lavoro, controlla test, costi, rischi e criteri di accettazione.
- **Claude Code:** esecutore principale dei task di sviluppo, seguendo istruzioni, checklist e verifiche. Codex interviene direttamente quando Claude non arriva al risultato o quando serve una revisione indipendente.

Nessun agente deve avere accesso bancario, fiscale o amministrativo illimitato. Le chiavi devono usare il minimo privilegio, i limiti di spesa, i log e approvazioni esplicite per le azioni ad alto rischio.

### Come decidere quando spendere di più

Non si comprano più token o server “a sensazione”. Codex deve segnalare un aumento di budget soltanto quando una metrica mostra che la spesa aggiuntiva può migliorare un risultato o ridurre un rischio misurabile, per esempio:

- utenti bloccati o tempi di risposta oltre la soglia;
- ticket arretrati o risposte AI con bassa confidenza;
- job di generazione in coda;
- costo per utente superiore al budget;
- conversione o retention che giustificano maggiore capacità;
- rischio concreto su backup, sicurezza o disponibilità;
- ore umane risparmiate superiori al costo dell'automazione.

Ogni aumento deve avere: motivo, importo, risultato atteso, durata della prova e criterio per continuare o fermarsi. A milioni di utenti i token non saranno necessariamente il costo principale: peseranno anche AI inference, storage e traffico, database, sicurezza, frodi, supporto, personale, imposte e acquisizione utenti.

### Fasi operative

| Fase | Obiettivo | Automazioni indispensabili |
|---|---|---|
| 0–1.000 | provare attivazione, ritorno e conversione | analytics, onboarding, ticket, costi per utente |
| 1.000–40.000 | rendere ripetibile il motore | billing, fatture, dunning, supporto di primo livello, backup verificati |
| 40.000–500.000 | togliere i colli di bottiglia | code, job asincroni, antifrode, FinOps, ridondanza, helpdesk strutturato |
| 500.000–1 milione | affidabilità da piattaforma | SRE, sicurezza, procedure finanziarie, supporto per eccezioni e incidenti |
| 1–10 milioni | operazione internazionale | multi-regione, fiscalità internazionale, moderazione/abusi, supporto 24/7 e compliance |

### Foglio Google aggiornato

Nel calcolatore sono state aggiunte due schede:

- **Scala 500K-10M:** utenti Free/Pro/Ultra, spazio, incassi lordi, IVA, costi variabili e contributo tecnico;
- **Automazione:** cosa può essere automatizzato, cosa richiede una persona, priorità e regole di sicurezza.

Il “contributo” del foglio non è utile netto: esclude personale, infrastruttura applicativa e database, assistenza, sicurezza, frodi/rimborsi, marketing, consulenze, imposte sul reddito e altri costi di scala.

---

## 24. Aggiornamento 10 agosto 2026 — società estera, costi completi e marketing

### Società estera: obiettivo legittimo, non automatismo

Marco vuole valutare il passaggio a una società estera quando gli incassi di Immaginia saranno importanti. Ha nominato una **LP** o una forma dettata come “LPD”, probabilmente **LTD** o **LLP**. Queste sigle indicano strutture giuridiche differenti e non sono intercambiabili. La forma e il paese non vengono decisi adesso.

Nel modello viene inserito un **segnale per aprire lo studio**, non per trasferire automaticamente l'azienda:

- almeno €20.000 di fatturato lordo mensile;
- per almeno tre mesi consecutivi;
- margini e cassa sufficienti a pagare una consulenza fiscale internazionale scritta.

La regola italiana è sostanziale: l'articolo 73 del TUIR considera residenti in Italia le società che, per la maggior parte del periodo d'imposta, hanno in Italia la sede legale, la sede di direzione effettiva oppure la gestione ordinaria principale. La direzione effettiva comprende l'assunzione continua e coordinata delle decisioni strategiche. Fonte ufficiale: https://www.normattiva.it/uri-res/N2Ls?urn:nir:presidente.repubblica:decreto:1986-12-22;917~art73=

Quindi costituire una società all'estero mentre Marco continua a dirigere realmente tutto dall'Italia **potrebbe non spostare la residenza fiscale** e potrebbe produrre doppia burocrazia, contestazioni o doppia residenza. Non useremo società fittizie e non costruiremo sistemi per nascondere redditi.

Prima di qualsiasi trasferimento servono:

1. parere scritto di un commercialista italiano esperto di fiscalità internazionale;
2. parere scritto di un professionista del paese candidato;
3. confronto fra SRL italiana, LTD/LLP/LP e altre forme realmente applicabili;
4. calcolo a cinque anni di imposte, contributi, contabilità, banca, amministratori, ufficio, personale e costi di sostanza;
5. analisi della residenza personale di Marco, della stabile organizzazione e dei trattati contro la doppia imposizione;
6. analisi IVA per servizi digitali e futura vendita di prodotti fisici.

Una società estera non elimina l'IVA europea. Per molte vendite B2C transfrontaliere l'OSS consente una registrazione, una dichiarazione e un pagamento tramite un unico portale, applicando l'IVA del paese del cliente. Fonte ufficiale UE: https://vat-one-stop-shop.ec.europa.eu/index_en

### Costi iniziali ora inseriti

| Costo una tantum | Budget |
|---|---:|
| QNAP TS-664-8G | €890 |
| 2× HDD NAS da 24 TB | €1.900 |
| UPS | €250 |
| cavi e prima configurazione | €100 |
| studio società estera e consulenza fiscale | €0, preventivo mancante |
| marchio, privacy, contratti e pratiche | €0, preventivo mancante |
| **cassa iniziale conosciuta** | **€3.140** |

I due zeri non significano che quelle attività siano gratuite: sono segnaposto visibili. Il totale reale sarà superiore quando arriveranno i preventivi.

### Costi mensili correnti

| Costo mensile | Budget |
|---|---:|
| tecnologia base: database, upload e controlli | €85,00 |
| Claude Max / Claude Code | €244,00 |
| ChatGPT Pro / piano alto | €200,00 |
| fibra dedicata Immaginia | €30,00 |
| corrente NAS, router e UPS | circa €12,25 |
| pubblicità social, fase beta | €300,00 |
| influencer, fase beta | €0 |
| **cassa ricorrente mensile** | **circa €871,25** |

Per Claude viene usata l'indicazione di Marco di €200 più IVA al 22%. Anthropic pubblica un piano Max da 200 dollari al mese; l'importo in euro del foglio resta un budget prudente da sostituire con la fattura reale: https://support.anthropic.com/en/articles/11049762-choosing-a-claude-ai-plan

OpenAI pubblica ChatGPT Pro a 200 dollari al mese. Il foglio usa €200 come budget indicato da Marco e segnala di verificare IVA e cambio sulla fattura: https://openai.com/index/introducing-chatgpt-pro/

QNAP dichiara per il TS-664 circa 44,02 W in funzionamento tipico con i vani pieni. Il foglio usa 60 W medi per includere router, perdite UPS e margine. Con €0,2797/kWh la stima è circa €12,25 al mese. Fonti: https://www.qnap.com/en/product/ts-664/specs/hardware/TS-664-8G.pdf e https://www.arera.it/comunicati-stampa/dettaglio/elettricita-maggior-tutela-27-i-trimestre-2026-clienti-vulnerabili-calo-principali-voci-della-bolletta

Il NAS e gli accessori costano inoltre circa **€87,22 al mese** se il costo iniziale di €3.140 viene distribuito su 36 mesi. Questo è un costo economico, non una nuova bolletta.

Risultati:

- cassa ricorrente in un anno: circa **€10.455**;
- cassa del primo anno comprendendo l'hardware: circa **€13.595**;
- costo economico mensile comprendendo l'ammortamento del NAS: circa **€958,47**.

Non sono ancora inclusi stipendio di Marco, assistenza umana, commercialista ordinario, imposte sul reddito, assicurazioni, frodi/rimborsi, stampa e produzione, viaggi o spese di una struttura estera reale.

### Marketing: benzina, ma a fasi

La decisione non è più “niente pubblicità”. La decisione corretta è **pubblicità misurata e progressiva**.

| Fase | Social | Influencer | Condizione |
|---|---:|---:|---|
| beta, 0–1.000 utenti | €300/mese | €0 | contenuti e video prodotti internamente |
| validazione, 1.000–10.000 | €1.000/mese | €500/mese | solo con attivazione, ritorno e conversione dimostrati |
| crescita, oltre 10.000 | 15–25% dei ricavi | dentro lo stesso budget | aumentare soltanto quando il margine generato supera la spesa |

Studieremo hook, formati, offerte e montaggio dei competitor e li reinterpreteremo con idee nostre. Non copieremo video, marchi, testi o creatività protette.

Con il budget beta attuale, il modello tecnico passa da negativo a positivo fra 5.000 e 10.000 utenti e a 10.000 mostra circa €146 al mese. Se si imposta il budget di validazione da €1.500 al mese, a 10.000 utenti il risultato tecnico diventa circa **−€1.054**, a 15.000 circa **−€502** e a 20.000 circa **+€276**. Il pareggio realistico si sposta quindi fra 15.000 e 20.000 utenti, prima di stipendio, imposte e assistenza.

### Foglio Google

È stata aggiunta la scheda **Costi reali**. Le celle modificabili permettono di cambiare prezzi di NAS, dischi, abbonamenti, fibra, potenza elettrica, pubblicità e influencer. La scheda **Incassi e costi** ora usa automaticamente questi valori.

---

## 25. Aggiornamento 11 agosto 2026 — costo reale della demo pubblica

### Risposta breve

La demo pubblica **non è oggi un rubinetto AI aperto a chiunque**. Un visitatore veramente anonimo può creare e scaricare un post nell'editor e può rimuovere lo sfondo, ma la generazione di immagini AI richiede il login. La richiesta anonima alla rotta reale `/api/ai/generate-image` è stata provata sul sito di produzione e ha risposto **401 — non autorizzato**.

Il verdetto è quindi: **tenere la demo**, mantenere la generazione AI anonima bloccata e togliere le richieste inutili che oggi partono mentre una persona prova l'editor.

### Le tre funzioni, separate

| Funzione | Che cosa succede davvero | Costo diretto Immaginia |
|---|---|---:|
| creare un post nell'editor | il disegno vive nel browser; nella demo non esiste un progetto persistente e non dovrebbe salvarsi | quasi zero, oltre al traffico del sito |
| rimuovere lo sfondo | BiRefNet Lite gira sul computer del visitatore; la foto non viene caricata sui nostri server | nessuna API a pagamento |
| generare un'immagine AI | l'API server richiede un account; usa FLUX.1 schnell tramite Hugging Face solo dopo il login | **€0 per visitatori anonimi** |

La pagina pubblica `/genera-immagini` è raggiungibile senza account per motivi SEO, ma al visitatore anonimo mostra “Crea un account gratuito per generare” e non il pulsante che chiama il modello.

### Misure fatte sul sito reale

Le misure seguenti sono state eseguite l'11 agosto 2026 su `https://www.immaginia.com`, in un browser nuovo senza cookie né cache:

- caricamento iniziale di `/demo`: **1.853.607 byte**, circa **1,85 MB** trasferiti dal nostro dominio;
- rimozione sfondo reale: riuscita;
- pacchetti e runtime aggiuntivi serviti da Immaginia al primo scontorno: circa **3,64 MB**;
- modello BiRefNet scaricato direttamente da Hugging Face: **98.484.532 byte**, circa **98,5 MB**;
- richieste API all'apertura della demo: **7**;
- di queste, **6 rispondono 401** perché il browser anonimo chiede Brand Kit, preferenze e abbonamento che non può avere; una registra l'evento analytics;
- ogni raffica di modifiche del disegno tenta inoltre un `PATCH /api/projects/demo`, che il server rifiuta correttamente con 401.

Il file da 98,5 MB viene scaricato dal CDN di Hugging Face direttamente sul dispositivo. È un peso importante per la connessione e l'attesa della persona, ma **non attraversa Vercel e non compare nella nostra fattura di traffico**. Il browser lo conserva nella Cache API: dopo la prima volta non dovrebbe riscaricarlo a ogni scontorno.

### Conto semplice per 100, 1.000 e 10.000 visitatori

Ipotesi prudente per l'AI, se un giorno la aprissimo: **€0,005 per immagine**. Il prezzo pubblico di FLUX.1 schnell è nell'ordine di circa **$0,003 per immagine/megapixel** presso provider come Replicate, fal e Together; il mezzo centesimo conserva un margine per cambio e differenze di instradamento.

| Visitatori | solo editor: traffico nostro | editor + scontorno per tutti: traffico nostro | modello HF sui dispositivi, non fatturato a noi | costo AI oggi | se dessimo 1 immagine a tutti | se dessimo 3 immagini a tutti | se 40 immagini a tutti |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 100 | 0,19 GB | 0,55 GB | 9,85 GB | €0 | €0,50 | €1,50 | €20 |
| 1.000 | 1,85 GB | 5,49 GB | 98,48 GB | €0 | €5 | €15 | €200 |
| 10.000 | 18,54 GB | 54,90 GB | 984,85 GB | €0 | €50 | €150 | €2.000 |

La colonna “40 immagini” non descrive la demo anonima: è il caso massimo mensile oggi assegnato a un account Free registrato. Serve a vedere il tetto economico pessimista.

### Vercel: quando compare una vera bolletta

Il sito di produzione gira oggi su **Vercel Hobby**. Il piano pubblica **100 GB di Fast Data Transfer**, 1 milione di invocazioni funzione e altri limiti inclusi; se Hobby supera il tetto, non compra automaticamente altra capacità e alcune funzioni possono fermarsi fino al rinnovo della finestra. Inoltre Vercel dichiara Hobby per uso personale e non commerciale: un SaaS che comincia a incassare deve pianificare **Pro**, oggi pubblicato a **$20/mese** con **1 TB** di traffico incluso e consumo ulteriore a partire da circa **$0,15/GB**. Fonti: https://vercel.com/pricing e https://vercel.com/docs/plans/hobby

Se tutta la capacità fosse riservata solo alla demo:

- 100 GB coprono circa **53.949** visite nuove che aprono soltanto l'editor;
- 100 GB coprono circa **18.216** visite nuove se ognuna usa anche lo scontorno;
- con l'ipotesi più naturale del 25% di persone che usa lo scontorno, coprono circa **36.200** visite nuove.

Queste soglie non sono promesse: home, dashboard, API e tutto il resto del sito condividono le stesse quote. La cache aiuta chi torna con lo stesso browser, mentre bot e visitatori sempre nuovi rappresentano il caso peggiore.

Le sette chiamate iniziali e i tentativi di salvataggio contano anche come richieste/invocazioni. Con dieci raffiche di modifiche per visitatore, 10.000 prove producono circa **170.000 chiamate API**, oltre alle richieste di pagina e file statici. Non è ancora una grande fattura, ma è lavoro inutile e rende il limite da un milione molto più vicino.

### Altri costi e limiti nascosti

1. **Database analytics:** ogni visita anonima inserisce almeno un evento. Diecimila visite significano almeno diecimila righe. Serve una politica di aggregazione e cancellazione, altrimenti il costo cresce lentamente anche se l'editor non salva i post.
2. **Dizionari caricati troppo presto:** i dizionari italiano e inglese valgono insieme circa **1,08 MB**, cioè oltre metà del traffico iniziale misurato. Va caricato soltanto quello necessario e soltanto quando serve il controllo ortografico.
3. **Foto stock:** oggi il live usa Unsplash e i file immagine arrivano direttamente dal suo CDN, quindi non paghiamo il peso delle foto. La nostra API però consuma la quota Unsplash: 50 richieste/ora in demo mode e 1.000/ora dopo l'approvazione production. Fonte: https://unsplash.com/documentation
4. **Vecchia rotta server di scontorno:** esiste ancora una rotta autenticata che può usare Replicate, ma l'editor e la pagina pubblica usano il motore locale gratuito. Va confermato che nessuna superficie viva chiami più la rotta costosa; poi va ritirata o tenuta esplicitamente come solo fallback amministrato.
5. **Quota AI che fallisce aperta:** se il database non riesce a contare le operazioni, oggi il codice lascia passare la generazione. Per gli account Free è più sicuro bloccare temporaneamente le operazioni costose quando il contatore non è affidabile.

Hugging Face assegna soltanto **$0,10 di crediti mensili** agli account gratuiti e poi richiede crediti pay-as-you-go; il fallback ZeroGPU può essere gratuito ma non offre la disponibilità di un servizio pagato. Fonte: https://huggingface.co/docs/inference-providers/pricing

### Decisione e roadmap

**Da non fare:** eliminare tutta la demo. Ci toglierebbe il modo più semplice di far capire Immaginia prima di chiedere un account.

**P0 — fare prima di mandare traffico pubblicitario:**

1. in modalità demo non interrogare Brand Kit, preferenze o abbonamento;
2. in modalità demo non avviare l'autosalvataggio e non chiamare mai `/api/projects/demo`;
3. mantenere `/api/ai/generate-image` dietro autenticazione;
4. aggiungere un tetto di spesa globale automatico sul provider e allarmi al 50%, 75%, 90% e 100%;
5. per l'AI costosa degli account Free, non generare se il contatore mensile non è disponibile.

**P1 — ottimizzazione utile:**

1. caricare un solo dizionario e soltanto su richiesta;
2. raggruppare le richieste duplicate di abbonamento in una sola query condivisa;
3. mettere una retention agli eventi analytics anonimi e conservare aggregati, non dati grezzi per sempre;
4. scrivere chiaramente nella demo: “puoi creare e scaricare; per salvare il progetto serve l'account gratuito”;
5. monitorare separatamente visite demo, apertura editor, primo oggetto aggiunto, export, registrazione e ritorno dopo sette giorni.

**Solo come esperimento futuro:** offrire una singola immagine AI anonima a bassa risoluzione, protetta da Turnstile, limite per dispositivo/IP, tetto giornaliero e interruttore globale. Prima si misura se aumenta davvero la registrazione. Non si apre mai una generazione anonima illimitata.

### Foglio Google

Nel calcolatore online è stata aggiunta la scheda **Costo demo**. Le celle gialle permettono di cambiare visite, percentuale di persone che usa lo scontorno, immagini AI per visita, costi e quote Vercel. La tabella confronta 100, 1.000 e 10.000 visitatori e separa il traffico Immaginia dal download Hugging Face che non viene fatturato a noi.
