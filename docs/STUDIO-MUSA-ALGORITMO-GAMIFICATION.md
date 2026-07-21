# MUSA — algoritmo creativo, gamification e opportunità

> Studio di prodotto approvato da Marco il 22 luglio 2026. Questo documento
> registra la direzione completa; **non dichiara funzioni già implementate**.
> MUSA significa **Motore di Unicità, Stile e Affinità**.
>
> Obiettivo: far restare e tornare le persone su Immaginia perché qui creano,
> lavorano, imparano, ridono, ricevono riconoscimento, incontrano collaboratori
> e possono trasformare il proprio talento in reddito.

---

## 1. Decisione di prodotto

Immaginia non deve diventare un social generalista con un editor appeso di lato.
Deve diventare il luogo in cui il ciclo creativo si chiude:

> **Scopri → ti ispiri → crei → pubblichi → ricevi una reazione o una critica
> → migliori → costruisci reputazione → trovi un'opportunità → crei ancora.**

Il tempo trascorso è importante, ma non è sufficiente. MUSA deve aumentare il
**tempo creativo e produttivo**, non soltanto il numero di minuti di scroll.
Una buona sessione può contenere ispirazione, lavoro, divertimento e relazioni;
deve però lasciare almeno una traccia di valore: una creazione, un salvataggio,
un remix, un apprendimento, una critica utile o un contatto professionale.

### Promessa precisa rispetto a TikTok

Non è credibile promettere di battere immediatamente TikTok nel prevedere
l'attenzione generica: TikTok dispone di anni di dati, utenti e infrastruttura.
La promessa realistica e più forte è un'altra:

> **MUSA deve diventare migliore di un algoritmo d'intrattenimento nel trovare
> il lavoro creativo giusto per la persona giusta e nel trasformare
> l'attenzione in creazione, competenza, reputazione e lavoro.**

Immaginia possiede un vantaggio che TikTok, Instagram e Pinterest normalmente
non hanno: conosce il progetto come **canvas strutturato**. Vede oggetti, testo,
allineamenti, font, colori, gerarchia, pagine, trasformazioni e parentela dei
remix; non osserva soltanto un'immagine piatta e le reazioni degli utenti.

---

## 2. Cosa significa “premiare il bello”

La bellezza non può essere ridotta a un voto universale. Per MUSA è la
combinazione di quattro dimensioni diverse:

1. **Qualità tecnica** — leggibilità, risoluzione, contrasto, assenza di tagli,
   testi fuori area, sovrapposizioni involontarie o errori evidenti.
2. **Qualità compositiva** — gerarchia, equilibrio, spaziatura, coerenza di
   palette e tipografia, uso intenzionale del ritmo visivo.
3. **Affinità estetica personale** — un brutalista, un minimalista e un amante
   del kitsch non devono ricevere lo stesso feed.
4. **Risposta umana significativa** — il lavoro viene salvato, osservato,
   remixato, condiviso, usato come modello o porta a seguire/contattare
   l'autore.

Un modello automatico di estetica può essere un segnale, mai il giudice unico.
I modelli possono confondere “simile ai dati di addestramento” con “bello” e
appiattire la creatività. MUSA deve quindi unire struttura del canvas, risposta
umana, gusto personale e novità.

### Niente voto pubblico umiliante

Il sistema non deve mostrare sul profilo “bellezza 4,2/10”. Un voto pubblico
basso fa abbandonare il principiante e incentiva l'ossessione per la formula.
Il **coach privato** può invece suggerire:

- “Questo testo ha poco contrasto”;
- “Ci sono quattro famiglie di font: prova a ridurle”;
- “L'elemento principale è troppo vicino al bordo”;
- “La gerarchia tra titolo e sottotitolo non è chiara”;
- “La foto potrebbe risultare sgranata nell'export”.

Il ranking usa questi segnali internamente; l'utente riceve indicazioni
concrete per migliorare, non una sentenza sul proprio gusto.

---

## 3. Le sei modalità del feed

Un solo algoritmo non può soddisfare contemporaneamente chi vuole lavorare,
ridere, studiare o cercare ispirazione. MUSA mantiene un profilo di gusto
comune, ma cambia obiettivo in base alla modalità scelta:

| Modalità | Cosa mostra | Segnali più importanti |
|---|---|---|
| **Per te** | miscela personale completa | affinità, qualità, azioni significative, diversità |
| **Ispirami** | lavori visivamente forti e sorprendenti | salvataggi, aperture, novità, qualità compositiva |
| **Impara** | tutorial, prima/dopo, breakdown e critiche utili | completamento, salvataggio, “mi è stato utile”, nuova creazione successiva |
| **Lavora** | portfolio, brief, creator disponibili e futuri gig | stile compatibile, competenze, affidabilità, contatti e lavori conclusi |
| **Sorridi** | meme, sfide leggere, errori creativi divertenti | condivisioni, reazioni, varietà, pertinenza culturale/linguistica |
| **Seguiti** | persone e circoli scelti dall'utente | relazione esplicita e freschezza, con poco ranking invasivo |

La modalità corrente è un segnale esplicito molto più affidabile del tentativo
di indovinare sempre l'intenzione. “Per te” resta la porta principale; le altre
modalità rendono il prodotto comprensibile e danno controllo alla persona.

---

## 4. Impronta di gusto

Ogni utente costruisce una **Impronta di gusto** dinamica, non un'etichetta
rigida. Parte con un onboarding visuale: scegliere i lavori preferiti fra una
serie varia di coppie o moodboard. Poi si aggiorna con:

- salvataggi in raccolta;
- “Mi ispira” (segnale distinto dal like sociale);
- aperture, zoom e tempo di osservazione intenzionale;
- remix e uso come modello;
- colori, font, formati e stili dei lavori creati;
- profili, categorie e hashtag seguiti;
- “Non mi interessa”, nascondi autore e nascondi stile;
- modalità del feed utilizzata in quel momento.

L'impronta deve avere interessi **stabili** e interessi **di sessione**. Se una
persona normalmente ama il minimalismo ma oggi cerca una locandina barocca, le
azioni degli ultimi minuti devono correggere subito il feed senza riscrivere
per sempre il suo gusto.

---

## 5. Architettura di MUSA

MUSA è una pipeline, non una query `ORDER BY likeCount` e non un singolo
modello di AI.

```text
Contenuti idonei
      ↓
Raccolta candidati da più sorgenti
      ↓
Personalizzazione Gorse + segnali Immaginia
      ↓
Punteggio multi-obiettivo MUSA
      ↓
Riordino per diversità, freschezza e opportunità
      ↓
Feed + registrazione impression
      ↓
Azioni reali → apprendimento e nuovi candidati
```

### 5.1 Idoneità prima del ranking

Un contenuto entra nei candidati soltanto se:

- è pubblico e non ritirato;
- non è nascosto/bloccato per quell'utente;
- supera i controlli di formato e sicurezza;
- non è un duplicato esatto già visto;
- non appartiene a un account sospeso;
- non supera una soglia di report affidabili;
- possiede le informazioni minime per essere mostrato correttamente.

La moderazione non deve essere confusa col gusto: prima si decide se il
contenuto può essere raccomandato, poi quanto è interessante.

### 5.2 Sorgenti dei candidati

MUSA mescola più piscine, affinché il feed non diventi monotono:

- persone seguite e amici;
- contenuti vicini all'Impronta di gusto;
- contenuti simili ai salvataggi recenti;
- lavori nuovi con buona qualità tecnica;
- creator emergenti con poca esposizione;
- challenge, Studio Sprint e raccolte curate;
- contenuti popolari nella categoria, lingua o area;
- contenuti utili per il lavoro/profilo dell'utente;
- una quota deliberata di sorpresa e stili lontani.

Ipotesi iniziale da sperimentare, non percentuale eterna:

| Sorgente | Quota iniziale |
|---|---:|
| Affinità di gusto e azioni recenti | 35% |
| Seguiti/circoli | 15% |
| Vicini visuali o di canvas | 15% |
| Creator nuovi o sotto-esposti | 15% |
| Challenge, raccolte e curatela | 10% |
| Serendipità fuori bolla | 10% |

### 5.3 Gorse: motore, non prodotto finito

Gorse resta una scelta valida perché offre feedback pesati, collaborative
filtering, similarità item-to-item/user-to-user, fallback per cold-start e
ranking tramite factorization machines. Ma il suo compito è:

- apprendere affinità da utenti, item e feedback;
- produrre candidati personalizzati;
- restituire un primo ordine predittivo.

Il livello MUSA, scritto per Immaginia, deve invece possedere:

- qualità e struttura del canvas;
- originalità e albero dei remix;
- obiettivi professionali e di apprendimento;
- correzione per numero di impression;
- opportunità per creator nuovi;
- diversificazione dell'intera pagina;
- regole anti-abuso e decisione finale.

Dire “installiamo Gorse e abbiamo TikTok” sarebbe falso. Gorse è un ottimo
mattone; MUSA è l'architettura che lo rende specifico per la creatività.

---

## 6. Punteggio multi-obiettivo

Prima versione esplicita e verificabile:

```text
MUSA(u, design, contesto) =
    0,24 × affinità personale
  + 0,18 × qualità artistico-tecnica
  + 0,16 × attrazione significativa
  + 0,14 × originalità/trasformazione
  + 0,12 × utilità creativa o professionale
  + 0,08 × freschezza
  + 0,08 × opportunità equa
  − penalità
```

I pesi sono una **ipotesi V0**. Verranno configurati per modalità e modificati
soltanto con esperimenti misurati. Nessun numero deve essere nascosto nel codice
senza versione e motivazione.

### 6.1 Affinità personale — 24%

Probabilità che quello specifico utente apprezzi il lavoro, ricavata da:

- Impronta di gusto lunga e interessi della sessione;
- similarità con salvataggi, remix e creazioni;
- categorie, temi, lingua e formati;
- relazione col creator;
- modalità selezionata.

### 6.2 Qualità artistico-tecnica — 18%

Due famiglie di segnali:

**Dal canvas strutturato**

- testi tagliati o fuori pagina;
- contrasto testo/sfondo;
- risoluzione effettiva delle immagini;
- margini, allineamenti e distribuzione;
- gerarchia delle dimensioni testuali;
- palette e numero di font;
- sovrapposizioni anomale;
- equilibrio degli spazi e presenza di un punto focale;
- coerenza fra pagine di uno stesso progetto.

**Dall'anteprima raster**

- nitidezza, rumore, compressione e artefatti;
- stima estetica visuale;
- leggibilità a dimensione feed;
- confronto con preferenze umane raccolte in Immaginia.

La qualità tecnica costituisce un pavimento; non deve eliminare lavori
volutamente grezzi, eccentrici o ironici se il pubblico li considera riusciti.

### 6.3 Attrazione significativa — 16%

Non si usano conteggi grezzi, ma probabilità **per impression** con correzione
statistica. Un design visto dieci volte non può essere confrontato direttamente
con uno visto centomila volte.

Pesi evento iniziali:

| Evento unico/valido | Forza indicativa |
|---|---:|
| contatto professionale / richiesta lavoro | +10 |
| remix o “usa come modello” completato | +8 |
| salvataggio in raccolta | +5 |
| condivisione esterna confermata | +4 |
| critica segnata come utile | +4 |
| follow nato dopo la visualizzazione | +4 |
| commento sostanziale | +3 |
| “Mi ispira” | +3 |
| like | +2 |
| apertura, zoom o osservazione qualificata | +1 |
| “Non mi interessa” | −5 |
| nascondi | −8 |
| report confermato | −20 |

Il like resta importante socialmente, ma pesa meno di un salvataggio, remix o
contatto: costa un istante e può essere scambiato fra amici.

### 6.4 Originalità e trasformazione — 14%

Pubblico significa copiabile; MUSA non punisce il remix. Distingue:

- **duplicato**: copia quasi identica senza valore aggiunto;
- **adattamento**: cambio di formato/testo/brand con utilità concreta;
- **remix trasformativo**: nuova composizione, messaggio o uso;
- **partito da zero**: nessun antenato interno, senza affermare che non esista
  nulla di simile nel resto del mondo.

Segnali:

- hash esatto e percettivo dell'anteprima;
- distanza fra embedding visuali;
- differenza del grafo del canvas (oggetti, geometrie, ordine, stili);
- differenza di testo, palette, font e asset;
- albero dichiarato da “Usa come modello”;
- distanza dal corpus recente della stessa categoria.

L'originalità da sola non basta: rumore casuale e cambi minimi non ricevono un
premio. Serve anche un pavimento di qualità o risposta umana.

### 6.5 Utilità creativa/professionale — 12%

Misura se il contenuto produce qualcosa oltre alla reazione:

- viene usato come modello e completato;
- porta ad aprire l'editor;
- fa iniziare una nuova creazione entro la sessione o 24 ore;
- viene aggiunto a una raccolta di lavoro;
- insegna un procedimento e riceve “Mi è stato utile”;
- corrisponde a un brief o a una ricerca di professionisti;
- porta a contatto, proposta, approvazione o futuro gig concluso.

### 6.6 Freschezza — 8%

Un decadimento diverso per tipo di contenuto:

- meme, challenge e trend decadono rapidamente;
- template stagionali seguono la data utile;
- tutorial e portfolio possono restare evergreen;
- un buon lavoro vecchio può riemergere quando torna pertinente.

### 6.7 Opportunità equa — 8%

Non è beneficenza: serve a scoprire qualità che non possiede ancora dati.

- piccolo boost ai creator nuovi con qualità minima;
- correzione per esposizione già ricevuta;
- test iniziale su un campione pertinente;
- follower count non usato come merito diretto;
- contenuti validi con poche impression ricevono un'altra prova;
- crescita fermata se il campione risponde male.

Questo evita che i primi grandi account occupino per sempre il feed e aumenta
la probabilità di scoprire il prossimo autore importante.

---

## 7. Riordino della pagina: il bello ha bisogno di varietà

Il punteggio individuale non basta. Venti poster viola bellissimi consecutivi
producono un feed peggiore di una selezione varia.

Vincoli iniziali per una finestra di 20 contenuti:

- mai due lavori consecutivi dello stesso autore;
- massimo due dello stesso autore;
- massimo tre della stessa famiglia/template;
- almeno 20–25% fuori dal cluster estetico abituale;
- almeno 15% creator emergenti o sotto-esposti;
- almeno 10% contenuti nuovi con poche impression e qualità minima;
- niente duplicati o contenuti già visti di recente;
- alternanza ragionevole di formati, temi e intensità visiva;
- una challenge o raccolta soltanto se pertinente, non come interruzione fissa.

Le percentuali sono controlli configurabili e vanno sperimentate. Pinterest ha
osservato che togliere la diversità può migliorare le azioni immediate il primo
giorno ma peggiorare soddisfazione e ritorno nelle settimane successive: MUSA
deve ottimizzare la relazione lunga, non il singolo clic.

---

## 8. Scelta MUSA: il gioco che insegna il gusto all'algoritmo

Una funzione volontaria presenta due lavori comparabili e domanda:

> “Quale ti ispira di più per questo obiettivo?”

Possibili motivi rapidi:

- composizione;
- colori;
- tipografia;
- originalità;
- chiarezza;
- divertimento;
- utilità.

### Perché è potente

- produce confronti più informativi di un like isolato;
- costruisce l'Impronta di gusto del votante;
- crea dati proprietari per addestrare la qualità estetica di MUSA;
- è un piccolo gioco anche per chi oggi non vuole creare;
- permette di trovare “curatori” bravi a riconoscere lavori che in seguito
  vengono salvati, remixati o assunti.

I risultati del singolo duello non vengono mostrati come sconfitta pubblica.
Il dato alimenta ranking, raccolte e badge; il valore è scegliere e scoprire,
non umiliare chi ha perso un confronto casuale.

### Reputazione del curatore

Un voto pesa gradualmente di più se:

- non appartiene a reti di scambio sospette;
- è coerente ma non automatico;
- anticipa salvataggi/remix di utenti reali;
- include motivazioni utili;
- copre più stili senza votare sempre lo stesso autore.

La reputazione non rende nessuno padrone del gusto: serve soltanto a ridurre
spam e dare fiducia a raccolte curate.

---

## 9. Immaginia Quest — progressione che funziona anche da soli

La gamification non deve dipendere subito da follower. Il sistema comprende
quattro percorsi XP separati:

1. **Crea** — progetti, export, tecniche e formati provati.
2. **Esplora** — raccolte, Scelta MUSA, stili e tutorial.
3. **Contribuisci** — critiche utili, remix, challenge e aiuto.
4. **Lavora** — portfolio, brief, approvazioni e futuri incarichi.

### Livelli proposti

- **Scintilla**
- **Esploratore**
- **Creatore**
- **Artigiano**
- **Autore**
- **Maestro**
- **Icona**

Il livello generale sintetizza i quattro percorsi, ma il profilo mostra la
specializzazione: una persona può essere Maestro di tipografia e nuovo nel
video senza perdere dignità o progressi.

### Traguardi personali

- prima creazione, export e pubblicazione;
- 5, 10, 20, 50, 100, 500 e 1.000 creazioni valide;
- primo progetto partito da zero;
- primo progetto multi-pagina, video, presentazione e CV;
- primo uso di griglia, contrasto corretto, template e magia AI;
- prima settimana con tre creazioni;
- cinque stili o categorie esplorati;
- ritorno creativo settimanale.

Una “creazione valida” richiede modifiche sostanziali o un export/pubblicazione;
duplicare cento volte lo stesso progetto non conta.

### Traguardi sociali

- primo like, commento, follower, salvataggio e remix ricevuto;
- 10/100/1.000 like da utenti unici;
- 10/100 utilizzi come modello;
- prima critica ricevuta e applicata;
- primo lavoro entrato in una raccolta curata;
- creator emergente o più apprezzato della settimana nella propria divisione;
- prima collaborazione conclusa.

### Traguardi professionali

- portfolio completato;
- disponibilità al lavoro attivata;
- primo contatto qualificato;
- primo brief accettato;
- prima approvazione cliente;
- primo gig concluso, poi 5/20/100;
- affidabilità: consegna, risposta e revisioni completate.

### Ricompense in beta

Le funzioni fondamentali restano gratis. Le ricompense sono:

- titoli e cornici profilo;
- badge da esporre nella Sala dei trofei;
- sticker e decorazioni celebrative;
- raccolte e temi profilo;
- accesso a missioni speciali;
- possibilità di curare una raccolta;
- candidatura a Creator della settimana;
- attestati verificabili e condivisibili.

### Attestati

Dopo traguardi importanti viene generato un **Attestato di traguardo creativo
Immaginia** con URL e QR verificabile. Non dichiara una qualifica professionale
non verificata; certifica un fatto reale della piattaforma, per esempio:

- 100 creazioni completate;
- 1.000 utilizzi dei propri modelli;
- 20 critiche segnate come utili;
- 10 lavori cliente approvati.

L'attestato condiviso fuori da Immaginia è anche un loop di acquisizione.

### Ritmo, non punizione

Esistono obiettivi quotidiani e settimanali, ma la continuità principale è
settimanale. Un giorno saltato non distrugge mesi di percorso. Si possono usare
“giorni jolly” guadagnati creando, perché la paura di perdere una streak produce
accessi brevi e vuoti; noi vogliamo sessioni che portano a un risultato.

---

## 10. Studio Sprint e compagnia creativa

Per chi è solo o non vuole parlare con sconosciuti:

### Studio Sprint

- sessione di 10, 15 o 30 minuti;
- tema e vincolo semplice (“tre colori”, “solo forme”, “manifesto ironico”);
- mostra quante persone stanno creando nello stesso momento;
- nessuna webcam e nessuna chat obbligatoria;
- alla fine apre una mostra temporanea dei lavori;
- si può pubblicare, tenere privato, votare o remixare.

### Circoli creativi

Piccoli gruppi per livello/interesse, rinnovati periodicamente:

- studenti;
- freelance;
- social media manager;
- fotografi;
- creator di meme;
- presentazioni e business;
- stili specifici.

Il circolo offre una missione settimanale, una raccolta comune e uno spazio per
chiedere feedback. Non serve avere già amici o follower.

### Catena di remix

Un design passa fra più persone, ognuna aggiunge o trasforma qualcosa. L'albero
resta navigabile e può diventare una storia visuale o una challenge. La licenza
pubblica consente il gioco; MUSA premia la trasformazione, non la copia minima.

---

## 11. Critica costruttiva come prodotto

Un autore può pubblicare con l'etichetta **“Chiedo una critica”** e indicare:

- composizione;
- colori;
- tipografia;
- chiarezza del messaggio;
- originalità;
- efficacia commerciale;
- accessibilità.

La risposta usa una struttura semplice:

1. cosa funziona;
2. cosa cambierei;
3. suggerimento concreto;
4. eventuale esempio/remix.

L'autore può segnare “utile”, “applicata” oppure ringraziare. Questi eventi
costruiscono la reputazione del critico. Commenti generici ripetuti non danno
XP; una critica utile può diventare un contenuto della modalità **Impara**.

Questo trasforma il commento da rumore sociale in formazione e relazione
professionale.

---

## 12. Dal profilo al lavoro

MUSA deve collegare gusto e competenza a opportunità concrete.

### Profilo-portfolio vivo

- migliori lavori scelti manualmente e suggeriti da MUSA;
- stili e categorie ricavati dal lavoro reale, modificabili dall'utente;
- badge e traguardi verificati;
- disponibilità: non disponibile / collaborazioni / freelance / assunzione;
- servizi offerti e lingue;
- revisioni cliente e approvazioni, quando pubblicabili;
- pulsante “Contattami” e futuro “Assumimi”.

### Matching professionale

Un committente carica un brief o sceglie esempi visivi. MUSA confronta:

- stile richiesto e portfolio;
- formato e settore;
- lingua/fuso orario se rilevante;
- disponibilità e fascia di prezzo futura;
- affidabilità su lavori reali;
- compatibilità con gli esempi salvati dal cliente.

Il follower count non deve sostituire la competenza. Un piccolo freelancer con
il portfolio giusto deve poter superare un influencer non pertinente.

### Ciclo economico futuro

> feed → scoperta creator → portfolio → brief/contatto → collaborazione privata
> → approvazione → pagamento/gig → recensione verificata → ranking migliore.

Durante la beta il focus è utilizzo e dati reali, senza pubblicità. Marketplace,
commissioni e boost restano fasi successive già registrate. Un contenuto
promosso dovrà essere etichettato e separato dal punteggio organico MUSA: pagare
compra distribuzione dichiarata, non un falso certificato di bellezza.

---

## 13. Sessione ideale

MUSA non presenta soltanto una cascata infinita. Costruisce un arco:

1. **Scopri** lavori pertinenti e sorprendenti.
2. **Raccogli** ciò che ti interessa.
3. Dopo un blocco di contenuti appare una proposta contestuale, non un popup:
   “Hai salvato tre copertine tipografiche: vuoi crearne una?”
4. **Crea/remixa** con il canvas già impostato.
5. **Pubblica** o conserva privato.
6. Ricevi un primo traguardo, suggerimenti tecnici e un pubblico campione.
7. Torni per vedere reazioni, critiche, risultati della challenge o opportunità.

Il feed deve avere sempre una porta verso l'editor. Se aumenta lo scroll ma
diminuisce la creazione, l'algoritmo sta fallendo anche se il tempo sale.

---

## 14. Libertà di remix e licenza pubblica

Decisione di prodotto proposta da Marco:

> **Un progetto privato resta privato. Un progetto pubblicato è dichiaratamente
> copiabile, modificabile e riutilizzabile dagli altri.**

Licenza consigliata per i design pubblici: **CC BY 4.0**, perché consente copia,
modifica e uso commerciale mantenendo un collegamento all'autore, utile anche
alla crescita. Se si volesse eliminare perfino l'attribuzione, l'alternativa è
CC0. MIT è adatta al software, non è la scelta naturale per opere creative.

Flusso da implementare e far validare legalmente:

1. dialog di pubblicazione con spiegazione non ambigua;
2. conferma di possedere o controllare i diritti necessari;
3. licenza registrata sullo snapshot pubblico;
4. badge/link licenza nella pagina del design;
5. “Usa come modello” conserva parentela e profilo sorgente;
6. ritiro blocca nuove visualizzazioni/coperture, ma non revoca copie già
   ottenute sotto una licenza irrevocabile;
7. asset di terzi restano soggetti alla loro licenza e possono dover essere
   esclusi o sostituiti nel remix.

**Non modificare automaticamente i Termini live senza revisione legale.** Oggi
i Termini consentono solo la visualizzazione pubblica: prima del lancio della
licenza di remix vanno aggiornati Termini, dialog e modello dati insieme.

---

## 15. Anti-spam, anti-frode e qualità del dato

Un algoritmo “del bello” è inutile se comprare cento like lo inganna.

### Regole minime

- self-like e self-remix non aumentano ranking/XP;
- una persona conta una volta per evento forte;
- account appena creati o reti sospette hanno fiducia progressiva;
- velocità, reciprocità e cluster anomali generano revisione/demotion;
- cancellare e ripubblicare non azzera la storia negativa né crea freschezza;
- duplicati e cambi minimi non contano come nuove creazioni;
- XP ripetitivo ha un limite giornaliero;
- commenti copiati o vuoti non danno reputazione;
- report falsi seriali riducono il peso del segnalatore;
- milestone e attestati derivano da eventi verificabili, non da contatori
  modificabili dal client.

### Correzione statistica

- punteggi calcolati per impression, non su totali grezzi;
- smoothing bayesiano/Wilson per campioni piccoli;
- confronto per categoria, formato e maturità del contenuto;
- posizione nel feed registrata: il primo elemento riceve più attenzione per
  ragioni di posizione, non necessariamente per merito;
- test esplorativi casuali controllati per scoprire contenuti senza storico.

---

## 16. Dati da registrare

### Eventi feed

- impression, posizione, sorgente candidato, versione algoritmo;
- apertura dettaglio, tempo visibile qualificato, zoom;
- like, Mi ispira, salva, share, commento, critica utile;
- profilo aperto, follow, messaggio, contatto professionale;
- usa come modello, remix iniziato e remix completato;
- editor aperto dopo il feed e progetto completato;
- non interessato, nascondi, blocco, report;
- modalità feed e sessione.

### Caratteristiche del design

- formato, categoria, lingua e data;
- embedding visuale e testuale;
- impronta palette/font/layout;
- segnali tecnici del canvas;
- hash esatto/percettivo;
- antenato, profondità remix e misura di trasformazione;
- challenge, tutorial, richiesta critica o disponibilità come modello;
- impression e risultati aggregati per finestra temporale.

### Entità future previste

- `feed_impression`, `feed_event`, `feed_experiment`;
- `design_feature`, `design_embedding`, `design_lineage`;
- `taste_profile` e interessi di sessione;
- `achievement_definition`, `user_achievement`, `user_progress`;
- `challenge`, `challenge_entry`, `sprint_session`;
- `critique_request`, `critique_feedback`;
- `creator_skill`, `work_availability`, futuro `brief`/`gig`.

Prima di creare tabelle definitive, definire schema eventi, idempotenza,
retention e aggregati. Gli eventi grezzi non devono diventare query sincrone
pesanti nel feed.

---

## 17. Metriche: come sapere se MUSA è davvero più forte

### North Star

**Creazioni di valore per utente attivo settimanale (CV/WAU).** Una creazione
di valore è completata e produce almeno uno fra export, pubblicazione,
salvataggio altrui, remix, critica utile, approvazione o contatto professionale.

### Metriche primarie

- tasso **ispirazione → apertura editor**;
- tasso **apertura editor → creazione completata**;
- salvataggi, remix e contatti per 1.000 impression;
- creazioni settimanali per utente;
- ritorno D1/D7/D30 e ritorno dopo 8–12 settimane;
- tempo creativo/produttivo e rapporto creazione/scroll;
- critiche utili per richiesta;
- percentuale di nuovi creator che riceve una prima reazione significativa;
- conversione portfolio → contatto → futuro lavoro pagato.

### Metriche di qualità del sistema

- hide/report per 1.000 impression;
- ripetitività visuale e semantica della pagina;
- quota di creator e categorie raggiunti;
- concentrazione delle impression (Gini/top 1%);
- prestazioni per lingua, formato e livello utente;
- latenza p95 e fallback riusciti;
- frodi/engagement ring rilevati.

### Regola di esperimento

Nessuna modifica è “migliore” perché aumenta soltanto session time o CTR. Deve
migliorare almeno una metrica di valore senza danneggiare in modo sostanziale
creazione, diversità, ritorno lungo, hide/report o opportunità ai nuovi creator.

---

## 18. Roadmap tecnica e di prodotto

### S5.0 — Fondazione e licenza

- specifica eventi e impression;
- versione algoritmo in ogni risposta;
- decisione/validazione CC BY 4.0 e aggiornamento futuro dei Termini;
- lineage certo per “Usa come modello”;
- “Non mi interessa” e “Mi ispira”;
- dashboard interna delle metriche beta.

### S5.1 — MUSA V0 trasparente, solo database

- punteggio per impression con smoothing;
- segnali esistenti: like, save, commento, follow, useCount, freschezza;
- quote creator emergenti e serendipità;
- riordino anti-ripetizione;
- confronto controllato col ranking `likeCount` attuale;
- nessuna infrastruttura esterna obbligatoria.

### S5.2 — Immaginia Quest V1

- ledger eventi e progressi idempotenti;
- primi 30–40 traguardi personali/sociali;
- widget “prossimo obiettivo”;
- Sala dei trofei nel profilo;
- notifiche e attestato verificabile per i traguardi maggiori;
- anti-farming e test.

### S5.3 — Challenge e Studio Sprint

- missioni giornaliere/settimanali;
- sessioni temporizzate e mostra finale;
- divisioni settimanali per livello;
- creator/raccolte della settimana;
- missioni “Chiedo una critica”.

### S5.4 — Personalizzazione Gorse

- outbox/eventi verso Gorse;
- feedback pesati e fallback;
- candidati collaborative/item/user-to-user;
- interessi lunghi e di sessione;
- MUSA mantiene scoring finale e re-ranking;
- fallback DB completo quando Gorse non è disponibile.

### S5.5 — Qualità e originalità dal canvas

- analisi tecnica strutturata;
- hash/embedding e duplicati;
- delta di trasformazione dei remix;
- coach privato;
- qualità per categoria/formato, mai voto universale pubblico.

### S5.6 — Scelta MUSA e curatori

- confronti volontari a coppie;
- motivazioni rapide;
- reputazione curatore;
- raccolte curate;
- uso dei confronti come dato proprietario di addestramento/valutazione.

### S6 — Portfolio, apprendimento e critica

- modalità feed complete;
- profilo-portfolio e disponibilità al lavoro;
- breakdown/prima-dopo;
- critica strutturata e reputazione;
- matching iniziale fra brief e stile.

### S7 — Opportunità e gig

- brief, offerte, contratto, consegna e revisione;
- Stripe Connect/marketplace come già studiato;
- recensioni solo da incarichi verificati;
- ranking professionale distinto dalla popolarità social.

### S8 — Mobile/PWA/app

- feed MUSA, Quest, notifiche e creazione rapida touch come cuore mobile;
- PWA completa prima del wrapper store;
- Capacitor solo dopo UX mobile e funzioni native reali;
- editor completo inizialmente migliore su tablet/desktop, lite su telefono.

---

## 19. Cose da non fare

- non lanciare uno scroll infinito prima di registrare impression e risultati;
- non usare `likeCount` grezzo come sinonimo di bellezza;
- non affidare il gusto a un solo modello estetico;
- non mostrare una classifica mondiale permanente dominata dai veterani;
- non premiare quantità, spam o duplicazione;
- non confondere contenuto promosso e merito organico;
- non punire remix e citazioni dichiarate: premiare la trasformazione;
- non certificare “originalità assoluta” che il sistema non può conoscere;
- non costruire marketplace prima di portfolio, reputazione e moderazione;
- non pubblicare una semplice WebView negli store prima dell'esperienza touch;
- non considerare Gorse l'intero prodotto di ranking;
- non ottimizzare una sola metrica senza esperimento e metriche di controllo.

---

## 20. Perché questa strategia può creare un vantaggio reale

TikTok conosce molto bene ciò che una persona guarda. Pinterest conosce molto
bene ciò che salva. Behance conosce i portfolio. Fiverr conosce le transazioni.
Canva conosce i progetti creati, ma la sua community non è il centro pubblico
del prodotto.

Immaginia può collegare tutte queste informazioni nello stesso ciclo:

- cosa ispira;
- come è costruito il design;
- cosa viene creato dopo l'ispirazione;
- come un lavoro viene remixato e migliorato;
- chi sa fornire una critica utile;
- quale stile corrisponde a un brief;
- chi conclude davvero un lavoro.

Questo dataset e questo ciclo sono il fossato competitivo. Le funzioni si
possono copiare; la relazione fra gusto, canvas, crescita e risultati
professionali diventa progressivamente più difficile da replicare.

---

## 21. Fonti tecniche principali

- TikTok Newsroom, **How TikTok recommends videos #ForYou** — interazioni,
  segnali forti/deboli, cold-start, duplicati e diversità:
  https://newsroom.tiktok.com/how-tiktok-recommends-videos-for-you
- Meta Engineering, **Scaling Instagram Explore recommendations** — retrieval,
  ranking multi-stage, embedding e value model multi-obiettivo:
  https://engineering.fb.com/2023/08/09/ml-applications/scaling-instagram-explore-recommendations-system/
- Pinterest Engineering, **Evolution of Multi-Objective Optimization at
  Pinterest Home Feed** — ranking a cascata e valore della diversificazione:
  https://medium.com/pinterest-engineering/evolution-of-multi-objective-optimization-at-pinterest-home-feed-06657e33cd10
- Pinterest Engineering, **Pixie** — raccomandazione visuale/graph-based e
  scoperta di contenuti precedentemente invisibili:
  https://medium.com/pinterest-engineering/introducing-pixie-an-advanced-graph-based-recommendation-system-e7b4229b664b
- Gorse, **Data Source** e **Ranking** — feedback con valore, negativi,
  collaborative/item/user recommenders e factorization-machine ranker:
  https://gorse.io/docs/concepts/data-source
  https://gorse.io/docs/concepts/ranking
- Google Research, **NIMA** — distinzione fra qualità tecnica e stima estetica,
  con limiti del proxy automatico:
  https://www.research.google/blog/introducing-nima-neural-image-assessment/
- Google Research, **Surrogate for Long-Term User Experience** — segnali brevi
  collegati al ritorno nel lungo periodo:
  https://research.google/pubs/surrogate-for-long-term-user-experience-in-recommender-systems/
- Creative Commons, **About CC Licenses** — CC BY e CC0 per opere creative:
  https://creativecommons.org/share-your-work/cclicenses/
