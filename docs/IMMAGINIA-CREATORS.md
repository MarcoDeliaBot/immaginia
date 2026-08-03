# Immaginia Creators

> ## ⚠️ CORREZIONE DI STATO — 3 agosto 2026
>
> **Questo documento si dichiarava «direzione di prodotto approvata». Non lo
> era.** Marco lo ha letto per la prima volta il 3 agosto, durante l'audit, e
> ha deciso il contrario:
>
> > **Prima la strada gratuita — community e reputazione. Quando ci saranno
> > ricavi, riprenderemo questo discorso.**
>
> Quindi lo stato vero è **studio, non piano approvato**, e il budget di
> 14.000–18.000 euro della sezione 16 **non è stanziato**. Da notare che
> nemmeno l'issue #9 lo dava per approvato: fra i suoi criteri di accettazione
> c'è «Piano Founding Creators con budget, KPI e soglie di apertura
> **approvato**», ed è tuttora una casella vuota.
>
> ### Come ci si è arrivati, perché non ricapiti
>
> L'issue #9 è stata aperta il 2/8 alle 22:05 UTC; i tre commit che hanno
> pubblicato il programma sono arrivati **due minuti dopo** (`56bb1e1`,
> `34e4648`, `bf5746f`). Non hanno toccato ROADMAP.md, CONTINUA.md,
> `docs/STATO.html`, il changelog pubblico né la coda canonica — cioè tutte le
> superfici che questo progetto tiene apposta per non far comparire lavoro dal
> nulla — e non hanno scritto la prova in browser, benché il componente porti
> un `data-testid` pronto per averla. In più hanno lasciato `main` rosso per
> dodici ore su una violazione di contrasto.
>
> **E hanno contraddetto l'issue che dicevano di eseguire.** L'issue #9 scrive:
> «Le percentuali sono decisioni di prodotto da validare prima dell'attivazione
> economica; **non devono essere presentate come già operative**». La pagina
> pubblicata diceva «brief pagati» e «Durante la beta si pagano compensi
> reali». Un criterio di accettazione che dice «Programma presente nella
> roadmap pubblica» non autorizza a pubblicare una promessa di pagamento: è la
> distanza fra registrare una direzione e fare un'offerta.
>
> La sezione pubblica è stata riscritta il 3/8 e non contiene più cifre né
> promesse di compenso. Il resto del documento **resta com'è**, come studio: è
> lavoro serio e servirà il giorno in cui la decisione cambierà.

**Stato:** studio; **non** approvato e **non** finanziato (vedi correzione qui sopra)  
**Data:** 3 agosto 2026  
**Issue di esecuzione:** [#9 — Immaginia Creators: marketplace, brief pagati e royalty trasparenti](https://github.com/MarcoDeliaBot/immaginia/issues/9) — aperta, criteri di accettazione economici non spuntati

## 1. Scopo

Immaginia Creators è il sistema con cui Immaginia seleziona, dirige, remunera e valorizza i creatori di template.

Non è un caricamento libero di file stock e non è un concorso permanente in cui molte persone lavorano gratuitamente sperando di essere scelte.

Il modello combina:

1. **Community**, per pubblicare, imparare, costruire reputazione e far emergere talenti;
2. **Verified Creators**, per produrre template ufficiali revisionati e remunerabili;
3. **Immaginia Studio Briefs**, per commissionare contenuti mancanti con compenso garantito;
4. **Category Experts**, per dirigere qualità, categorie, mercati e lingue.

La formula operativa è:

> Community per scoprire talenti, selezione per garantire qualità, brief pagati per colmare la domanda, royalty trasparenti per trattenere i migliori.

---

## 2. Principi vincolanti

Queste regole non sono suggerimenti di interfaccia. Sono vincoli di prodotto, dati e governance.

1. **Community Design e Verified Template sono distinti.** Un progetto pubblico non diventa automaticamente un prodotto remunerabile.
2. **La popolarità non sostituisce la revisione.** Like, commenti e visualizzazioni possono segnalare interesse, ma non verificano licenze, modificabilità o utilità commerciale.
3. **Nessun pagamento per impression o like.** Sono facili da manipolare e non dimostrano che il contenuto abbia creato valore.
4. **I brief finanziati assegnano slot limitati.** Nessuna chiamata aperta che faccia lavorare decine di creator senza compenso.
5. **Durante la beta gratuita si pagano compensi fissi.** Non si mostrano royalty virtuali basate su ricavi che ancora non esistono.
6. **Dopo il lancio Pro la formula economica è pubblica.** Nessuna modifica retroattiva e nessuna deduzione aziendale arbitraria.
7. **Il creator conserva il copyright.** Immaginia riceve la licenza necessaria a mostrare, distribuire, promuovere e far personalizzare il template.
8. **Nessuna esclusiva lunga standard.** L’esclusiva deve essere breve, esplicita, separata e pagata.
9. **AI training soltanto con opt-in separato.** Il rifiuto non penalizza ranking, accesso ai brief o royalty.
10. **Le royalty derivano da eventi atomici.** I contatori aggregati `likeCount` e `useCount` non sono contabilità.
11. **Ogni rifiuto ha una motivazione codificata.** Il creator può correggere o presentare ricorso.
12. **La crescita non deve concentrare tutto sui primi creator.** Ranking, analytics e KPI misurano anche distribuzione dell’esposizione e dei guadagni.

---

## 3. I quattro programmi

### 3.1 Immaginia Community

Accessibile agli utenti che possono pubblicare nella galleria.

Un Community Design può:

- apparire nel profilo pubblico;
- ricevere like, commenti e salvataggi;
- essere riutilizzato secondo la licenza della community;
- generare analytics non economiche;
- diventare parte del portfolio usato per candidarsi.

Non genera automaticamente royalty.

La community deve comunicare con chiarezza:

> Pubblica, fatti conoscere, osserva come vengono usati i tuoi lavori e candidati al programma Creator.

### 3.2 Immaginia Verified Creators

Programma selettivo per creator verificati.

Il creator viene approvato per una o più categorie:

- social media;
- ristorazione;
- beauty e wellness;
- real estate;
- e-commerce;
- education;
- hospitality e travel;
- eventi e wedding;
- professionisti e servizi locali;
- luxury;
- presentazioni;
- video.

L’approvazione in una categoria non abilita automaticamente tutte le altre.

### 3.3 Immaginia Studio Briefs

Sistema di commissioni per colmare lacune individuate attraverso:

- ricerche senza risultati;
- ricerche con pochi risultati;
- categorie con alta conversione;
- richieste degli utenti;
- stagionalità;
- mercati e lingue in crescita;
- richieste ricevute tramite AI o MCP;
- settori con probabilità elevata di conversione Pro.

Ogni brief dichiara prima dell’accettazione:

- risultato richiesto;
- formati;
- numero di template o pacchetto;
- categoria e pubblico;
- stile e vincoli;
- numero di slot;
- compenso;
- scadenza;
- revisioni incluse;
- diritti;
- eventuale esclusiva;
- motivi oggettivi di rifiuto;
- kill fee in caso di annullamento da parte di Immaginia.

Il creator prenota uno slot prima di iniziare.

### 3.4 Category Experts

Creator senior che possono:

- analizzare la domanda della categoria;
- scrivere brief;
- revisionare template;
- seguire nuovi creator;
- curare collezioni;
- segnalare tendenze locali;
- controllare lingua e correttezza culturale;
- proporre ritiri o aggiornamenti dei contenuti.

Possibili compensi:

- quota mensile;
- pagamento per revisione;
- bonus basato sulla salute della categoria;
- compenso per brief coordinato.

Un Category Expert non riceve una percentuale diretta sulle royalty dei creator che revisiona, per evitare incentivi distorti.

---

## 4. Flusso dei contenuti

```text
Progetto privato
  → Pubblicazione Community
  → Candidatura al marketplace
  → Controlli automatici
  → Revisione umana
  → Versione approvata e congelata
  → Template ufficiale
  → Misurazione Qualified Use
  → Rendicontazione e pagamento
```

### 4.1 Community Design

È una pubblicazione sociale. Può continuare a essere modificata dal proprietario secondo le regole correnti.

### 4.2 Marketplace Template

È un’entità distinta collegata a:

- progetto sorgente;
- creator;
- versione approvata;
- snapshot JSON;
- thumbnail;
- asset manifest;
- rights manifest;
- licenza;
- categoria;
- stato Free/Pro/Premium;
- dichiarazione AI;
- eventuale esclusiva.

Una modifica sostanziale crea una nuova `template_version`. Non deve cambiare in silenzio ciò che gli utenti hanno già scelto o ciò su cui sono state calcolate le royalty.

---

## 5. Selezione dei creator

### 5.1 Candidatura

Richiedere:

- 6–10 lavori;
- almeno tre formati differenti;
- categorie di esperienza;
- lingue conosciute;
- paese di residenza;
- strumenti utilizzati;
- disponibilità mensile;
- dichiarazione sull’uso dell’AI;
- posizione professionale e dati fiscali quando necessari.

Il curriculum tradizionale è facoltativo. Conta soprattutto la capacità di produrre template commercialmente utili e modificabili.

### 5.2 Rubric di valutazione

| Area | Peso |
|---|---:|
| Qualità visiva | 25% |
| Facilità di personalizzazione | 20% |
| Gerarchia e leggibilità | 15% |
| Originalità | 15% |
| Utilità commerciale | 15% |
| Precisione tecnica | 10% |

### 5.3 Prova pagata

La prova deve essere un piccolo brief reale e remunerato.

Fasce iniziali indicative:

- template standard: 30–50 euro;
- template complesso: 70–100 euro;
- pacchetto coordinato: prezzo dichiarato prima dell’assegnazione.

Il compenso è dovuto quando la consegna rispetta il brief, anche se il candidato non viene poi inserito stabilmente.

### 5.4 Periodo iniziale

Primi 60 giorni:

- massimo 10 template;
- revisione preventiva completa;
- accesso limitato ai brief;
- feedback dettagliato;
- nessuna pubblicazione automatica.

---

## 6. Stati

### 6.1 Creator

- `candidate`
- `test_assigned`
- `verified`
- `trusted`
- `expert`
- `paused`
- `suspended`
- `rejected`

### 6.2 Template

- `draft`
- `submitted`
- `automated_review`
- `human_review`
- `changes_requested`
- `approved`
- `published`
- `paused`
- `deprecated`
- `removed`

### 6.3 Brief

- `draft`
- `open`
- `assigned`
- `in_progress`
- `revision`
- `accepted`
- `cancelled`
- `paid`

Ogni transizione sensibile conserva autore, data, motivo e stato precedente.

---

## 7. Modello economico

### 7.1 Beta gratuita

Finché Immaginia non produce ricavi Pro stabili:

- compensi fissi per brief;
- premi dichiarati prima della partecipazione;
- account Pro gratuito ai creator;
- analytics complete;
- nessuna promessa di reddito passivo;
- nessun saldo virtuale presentato come già maturato.

### 7.2 Creator Fund

Proposta iniziale da validare prima del lancio economico:

> Creator Fund mensile = 12% dei ricavi netti eleggibili degli abbonamenti Immaginia Pro.

Per ricavi netti eleggibili si intendono:

- incassi effettivamente ricevuti;
- meno IVA;
- meno rimborsi;
- meno chargeback;
- meno commissioni di pagamento.

Non sono deducibili costi aziendali generici, marketing, personale o infrastruttura.

Ogni variazione peggiorativa richiede:

- almeno 60 giorni di preavviso;
- spiegazione pubblica;
- nessuna applicazione retroattiva;
- mantenimento della formula precedente per il maturato;
- possibilità di ritirare i contenuti futuri.

### 7.3 Formula individuale

> Royalty creator = Qualified Use del creator ÷ Qualified Use totali × Creator Fund.

La prima versione deve evitare moltiplicatori nascosti.

### 7.4 Pacchetti premium futuri

Proposta iniziale:

- 70% al creator;
- 30% a Immaginia;

calcolati sul netto di IVA, rimborsi e commissioni di pagamento.

La vendita singola non appartiene al primo MVP.

### 7.5 Soglia e pagamenti

Proposta:

- rendiconto mensile;
- pagamento sopra 25 euro;
- saldo inferiore riportato al mese successivo;
- periodo di sicurezza iniziale di 30 giorni;
- dati bancari gestiti dal provider di pagamento;
- rettifiche antifrode motivate e tracciate.

---

## 8. Qualified Use

Un utilizzo diventa remunerabile quando:

1. un utente idoneo crea un progetto dal template;
2. personalizza il progetto;
3. entro 14 giorni esporta, pubblica o invia in approvazione il risultato.

Conta una sola volta per:

- utente;
- template;
- finestra di 30 giorni.

Non contano:

- utilizzi del creator sui propri template;
- personale e account tecnici;
- bot;
- duplicazioni senza export;
- aperture accidentali;
- prove annullate;
- account fraudolenti o collegati;
- utilizzi rimborsati o contestati.

La definizione deve essere versionata. Ogni `royalty_period` conserva la versione della formula applicata.

---

## 9. Diritti e licenze

### 9.1 Copyright

Il creator conserva il copyright, salvo accordi separati di cessione espressa.

### 9.2 Licenza a Immaginia

La licenza deve permettere a Immaginia di:

- mostrare il template;
- distribuirlo agli utenti autorizzati;
- consentirne la personalizzazione;
- conservarne versioni e snapshot;
- promuoverlo dentro e fuori la piattaforma;
- garantire continuità ai progetti già creati.

### 9.3 Attribuzione

Dentro Immaginia la scheda mostra:

- nome del creator;
- profilo;
- portfolio;
- altri template;
- categorie;
- lingue;
- badge;
- disponibilità futura per incarichi.

Nessuna attribuzione obbligatoria viene stampata nell’esportazione dell’utente.

### 9.4 Esclusiva

- contenuti spontanei: non esclusivi;
- brief finanziati: esclusiva iniziale indicativa di 90 giorni;
- esclusiva più lunga: accordo separato e compenso maggiore;
- esclusiva permanente: eccezionale e acquistata esplicitamente.

### 9.5 Rights manifest

Ogni asset dichiara:

- origine;
- autore;
- licenza;
- prova o documento di rilascio;
- data;
- hash;
- eventuale scadenza;
- uso di AI;
- limitazioni territoriali o commerciali.

---

## 10. Intelligenza artificiale

### 10.1 Etichette

- `human_made`
- `ai_assisted`
- `contains_generated_assets`

### 10.2 Condizioni di ammissione

Un template con AI può essere monetizzato soltanto se:

- il creator possiede i diritti necessari;
- dichiara lo strumento utilizzato;
- il risultato è realmente modificabile;
- esiste un contributo umano sostanziale;
- non è una variante automatica seriale;
- non imita artisti, brand o personaggi protetti;
- supera gli stessi standard qualitativi degli altri contenuti.

Non sono ammessi:

- caricamenti massivi di varianti quasi identiche;
- immagini generate semplicemente posate su uno sfondo;
- template senza struttura modificabile;
- prompt grezzi venduti come progetto;
- falsa dichiarazione `human_made`;
- contenuti con difetti evidenti non corretti.

### 10.3 Training

Nessun contenuto creator viene usato per addestrare modelli senza:

- opt-in separato;
- accordo dedicato;
- compenso dedicato;
- indicazione dei contenuti interessati;
- revoca per gli utilizzi futuri;
- assenza di penalizzazioni per chi rifiuta.

---

## 11. Controllo qualità

### 11.1 Controlli automatici

- JSON valido;
- dimensioni corrette;
- asset raggiungibili;
- nessun collegamento temporaneo esterno;
- risoluzione minima;
- font disponibili e autorizzati;
- testi modificabili;
- safe area;
- leggibilità;
- contrasto;
- peso complessivo;
- nomi dei livelli;
- similarità con contenuti esistenti;
- watermark e marchi;
- dichiarazione AI;
- rights manifest completo;
- rendering ed export verificati.

### 11.2 Revisione umana

Il revisore deve vedere:

- brief;
- anteprima;
- struttura dei livelli;
- asset e licenze;
- similarità;
- storico del creator;
- checklist;
- versione precedente;
- segnalazioni.

### 11.3 Motivi di rifiuto

- qualità insufficiente;
- modificabilità insufficiente;
- duplicato;
- copyright o licenza;
- asset mancante;
- incoerenza col brief;
- leggibilità;
- uso AI non dichiarato;
- errore tecnico;
- contenuto non commerciabile.

### 11.4 Ricorso

Il creator può chiedere una seconda revisione. Il ricorso viene assegnato, quando possibile, a una persona diversa dal primo revisore.

---

## 12. Ranking

Pesi iniziali:

| Segnale | Peso |
|---|---:|
| Pertinenza con la ricerca | 45% |
| Qualità e completezza | 25% |
| Performance reale | 20% |
| Esplorazione e diversità | 10% |

Regole:

- massimo tre template dello stesso creator nei primi venti risultati;
- esposizione controllata ai nuovi creator verificati;
- rotazione misurabile;
- nessuna vendita occulta di posizioni organiche;
- sponsorizzazioni chiaramente etichettate;
- filtri per lingua, settore, formato e stile;
- penalizzazioni soltanto per segnali verificati;
- nessuna penalizzazione per chi rifiuta il training AI.

---

## 13. Architettura dati

Entità previste:

### `creator_profile`

- `userId`
- stato;
- categorie;
- lingue;
- paese;
- portfolio;
- livello di fiducia;
- provider payout;
- stato fiscale;
- disponibilità ai brief.

### `creator_application`

- portfolio;
- categorie richieste;
- valutazioni;
- revisore;
- prova assegnata;
- decisione e motivazione.

### `marketplace_template`

- creator;
- progetto sorgente;
- stato;
- categoria;
- licenza;
- tipo Free/Pro/Premium;
- versione pubblicata;
- esclusiva;
- dichiarazione AI.

### `template_version`

- snapshot JSON;
- thumbnail;
- asset manifest;
- hash;
- versione;
- data;
- stato revisione.

### `template_event`

Registro append-only per:

- impression;
- open;
- copy;
- qualified_use;
- export;
- publish;
- save;
- report;
- refund_adjustment;
- fraud_adjustment.

Campi minimi:

- template e versione;
- utente pseudonimizzato;
- timestamp;
- sessione;
- paese;
- evento;
- idempotency key;
- eleggibilità;
- motivo di esclusione.

### `royalty_period`

- mese;
- ricavi eleggibili;
- Creator Fund;
- utilizzi totali;
- formula e versione;
- stato;
- data di chiusura.

### `royalty_entry`

- creator;
- periodo;
- utilizzi;
- quota;
- brief;
- bonus;
- rettifiche;
- saldo.

### Altre entità

- `creator_payout`
- `creator_brief`
- `brief_assignment`
- `rights_manifest`

I contatori aggregati sono viste o cache. Il ledger economico è la fonte di verità.

---

## 14. Antifrode

Segnali da escludere o revisionare:

- auto-utilizzo;
- account collegati;
- creazione seriale di account;
- dispositivi e reti con pattern anomali;
- progetti duplicati senza modifiche;
- esportazioni automatizzate;
- concentrazione innaturale in poche ore;
- browser automation;
- referral manipolati;
- abbonamenti rimborsati;
- scambio coordinato di utilizzi tra creator.

Procedura:

1. registrazione evento;
2. classificazione eleggibile o sospetta;
3. maturazione provvisoria;
4. chiusura periodo;
5. revisione anomalie;
6. rettifica tracciata;
7. pagamento.

I criteri generali sono pubblici; le soglie operative dettagliate restano riservate.

---

## 15. Pagamenti e compliance

Preferire un provider marketplace come Stripe Connect o equivalente per:

- onboarding;
- verifica identità;
- KYC;
- payout;
- riconciliazione;
- gestione degli errori;
- riduzione della custodia diretta dei dati bancari.

Prima dell’attivazione economica servono validazioni legali e fiscali su:

- contratto creator;
- licenza utente;
- fatturazione e ritenute;
- DAC7, quando applicabile al modello concreto;
- Digital Services Act;
- procedure notice-and-action;
- tracciabilità degli operatori commerciali;
- privacy e profilazione;
- gestione dei minori.

---

## 16. Founding Creators Pilot

### Dimensione

12 creator, ognuno assegnato principalmente a una verticale:

1. ristorazione, gelaterie e pasticcerie;
2. beauty, barber e centri estetici;
3. real estate e luxury;
4. salute e benessere;
5. professionisti;
6. servizi locali e artigiani;
7. e-commerce;
8. hospitality e travel;
9. eventi e wedding;
10. education;
11. moda e lusso;
12. video social e presentazioni.

Lingue iniziali:

- italiano;
- inglese.

### Produzione

- 8 template approvati al mese per creator;
- durata 3 mesi;
- obiettivo 288 template;
- riunione editoriale mensile;
- revisioni entro tempi concordati.

### Compenso progettuale da validare

- 250 euro al mese per creator;
- fino a 8 template approvati;
- account Pro;
- accesso alle future royalty;
- bonus finale di 100 euro per completamento e qualità.

Stima pilot creator:

- compensi: 9.000 euro;
- bonus massimo: 1.200 euro;
- revisione editoriale: 1.800–2.500 euro;
- impostazione legale e fiscale: 2.000–5.000 euro;
- totale indicativo, escluso sviluppo interno: 14.000–18.000 euro.

Questi importi sono ipotesi di pianificazione, non offerte contrattuali già pubblicate.

---

## 17. Roadmap

### Fase 0 — Fondamenta

- accordi e policy;
- definizione Qualified Use;
- stati e transizioni;
- candidature;
- workflow revisione;
- versioni e rights manifest;
- specifica del ledger;
- policy AI, copyright, esclusiva e ricorso.

### Fase 1 — Founding Creators

- 12 creator;
- brief manuali;
- compensi fissi;
- 288 template;
- revisione umana completa;
- dashboard non economica;
- misurazione degli utilizzi.

### Fase 2 — Marketplace chiuso

- candidature su invito;
- dashboard creator;
- Qualified Use reale;
- ledger;
- provider payout;
- pagamenti di prova;
- antifrode;
- collezioni ufficiali.

### Fase 3 — Royalties Pro

- Creator Fund;
- formula pubblica;
- rendicontazione mensile;
- pagamenti;
- bonus brief;
- analytics di distribuzione.

### Fase 4 — Apertura controllata

L’apertura richiede contemporaneamente:

- 90% delle revisioni concluse entro 72 ore;
- almeno tre mesi di payout verificati;
- coda senza arretrati non sostenibili;
- gestione copyright stabile;
- antifrode operativa;
- importi economici sensati per i creator;
- domanda sufficiente.

### Fase 5 — Marketplace dei servizi

- disponibilità professionale;
- contatti protetti;
- adattamenti personalizzati;
- campagne;
- localizzazione;
- brand kit;
- incarichi diretti.

---

## 18. KPI

### Creator

- candidature;
- percentuale approvata;
- tempo al primo template;
- creator attivi mensili;
- retention;
- reddito medio e mediano;
- concentrazione del fondo;
- completamento brief;
- tempo di revisione.

### Contenuti

- approvati e rifiutati;
- motivi di rifiuto;
- Qualified Use;
- export;
- template mai utilizzati;
- segnalazioni;
- rimozioni copyright;
- copertura linguistica.

### Marketplace

- ricerche senza risultati;
- ricerche con meno di cinque risultati;
- ricerca → apertura;
- apertura → Qualified Use;
- costo per template approvato;
- costo per Qualified Use;
- tempo di riempimento brief.

### Salute economica

- mediana dei guadagni;
- quota del fondo assorbita dal primo 1%, 5% e 10%;
- creator sotto soglia di pagamento;
- distribuzione dell’esposizione;
- dipendenza da singole categorie o mercati.

---

## 19. Non-obiettivi del primo MVP

Non introdurre subito:

- caricamento libero di stock photography;
- vendita di font;
- audio marketplace;
- vendita singola di pacchetti;
- servizi diretti cliente-creator;
- pubblicazione automatica senza revisione;
- royalty basate sui contatori sociali;
- training AI predefinito;
- apertura globale delle candidature.

La prima verticale è una sola:

> Template completamente modificabili creati direttamente dentro Immaginia.

---

## 20. Decisioni ancora da validare

Prima dell’attivazione economica devono essere approvati:

- percentuale definitiva del Creator Fund;
- compensi del pilot;
- soglia payout;
- durata delle esclusive finanziate;
- contratto e fiscalità;
- provider pagamenti;
- paesi inizialmente abilitati;
- SLA di revisione;
- procedura di arbitrato;
- regole per creator minorenni;
- costi e copertura assicurativa per controversie copyright.

La presenza di queste decisioni aperte non blocca la progettazione tecnica delle entità, degli stati, del ledger e del pilot manuale.

---

## 21. Fonti di benchmark

- Canva Contributor Agreement: https://www.canva.com/policies/contributor-agreement/
- Canva Creators: https://www.canva.com/creators/
- Adobe Stock royalty details: https://helpx.adobe.com/stock/contributor/help/royalty-details.html
- Stripe Connect marketplace: https://stripe.com/connect/marketplaces
- Commissione europea, DAC7: https://taxation-customs.ec.europa.eu/taxation/tax-transparency-cooperation/administrative-co-operation-and-mutual-assistance/dac7_en
- Regolamento UE 2022/2065, Digital Services Act: https://eur-lex.europa.eu/eli/reg/2022/2065
