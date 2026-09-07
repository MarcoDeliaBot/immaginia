# Immaginia: analisi del prodotto e piano di ingresso nel mercato

**5 settembre 2026 · Analisi indipendente di prodotto, codice e concorrenza**

**Decisione consigliata:** concentrare il prossimo ciclo su affidabilità, qualità dei modelli e tre percorsi completi. Iniziare la conquista del mercato dai freelance che producono materiali per clienti, allargando poi a studenti e grafici. L'offerta può diventare molto ampia; l'esperienza iniziale deve restare semplice.

Immaginia ha già una base concreta: un editor utilizzabile nel browser, una demo senza account, modelli modificabili, diversi formati di esportazione nel codice, strumenti AI, progetti, versioni e strumenti di analisi. Questo giustifica un programma di consolidamento e sperimentazione commerciale. La leadership, invece, richiede ancora prove di preferenza, ritorno degli utenti e sostenibilità economica.

## Perimetro e attendibilità

Ho esaminato pagine pubbliche e una vista autenticata del prodotto, documentazione interna, parti del codice, incidenti Vercel e fonti ufficiali dei concorrenti. Ho congelato la lettura del codice sul commit **5a204c0029dfc505faacc95ed843f3755622ebc3**. Il sito è cambiato durante l'analisi: le osservazioni dell'interfaccia descrivono il campione visto il 5 settembre, senza presumere che tutte le pagine corrispondessero già a quel commit.

Distinguo quattro tipi di evidenza: osservazione sul sito, comportamento verificato nel sorgente o con controlli locali, dichiarazione della documentazione interna, proposta da validare. Non ho misurato utenti attivi, ricavi, ritorno degli utenti o fatture effettive. Non ho svolto un collaudo completo di salvataggio, esportazione, pagamento o dispositivi mobili. La presenza di una funzione nel codice non certifica il suo funzionamento completo per l'utente.

In questo audit non ho modificato il prodotto o interrogato Neon. Le tempistiche seguenti sono una proposta di sequenza: budget e disponibilità delle persone devono ancora essere definiti.

## 1. Che cosa spiegano i fallimenti

### Pubblicazioni: separare gli incidenti e riparare i controlli

L'email su `f7c9bad`, ramo `cervello/scheda-cantiere`, riguardava una **preview**. Il log mostrava un export non consentito nella pagina Next.js: `RIGHE_MASSIME` era esportato da `page.tsx`. È un errore di compilazione, non una prova che tutte le funzioni del sito o il database fossero guasti. [Deployment fallito](https://vercel.com/marcodeliabots-projects/immaginia/CCMyHNqwdthpAp6vwgWETJd4Wqfd).

Un tentativo successivo ha incontrato un problema diverso: l'identità email del commit non era riconosciuta dal collegamento GitHub/Vercel. La preview successiva è risultata pronta. Questo problema si previene mantenendo un'identità di pubblicazione verificata e coerente. [Preview riuscita](https://vercel.com/marcodeliabots-projects/immaginia/7vANTohUHqrxft25zLxHY46iGhbE); [documentazione Vercel](https://vercel.com/docs/deployments/troubleshoot-project-collaboration).

**Aggiornamento verificato:** il commit principale `5a204c00` ha ora stato Vercel `success`, con pubblicazione completata. Comprende la correzione dell'export della pagina e l'integrazione delle prime tranche del migratore. Non va presentato come ancora bloccato dal vecchio errore. [Pubblicazione riuscita di main](https://vercel.com/marcodeliabots-projects/immaginia/GHs4CwsQXUxbeNv2TjSAdtSvMQeT).

Resta un difetto riprodotto durante questo audit: il controllo dei budget segnala una lettura troppo pesante nell'elenco progetti, ma include erroneamente anche una rotta successiva. Analizza le righe 661–899; la funzione dell'elenco termina prima della rotta che inizia a 765. La selezione completa appartiene alla lettura di una singola versione, mentre l'elenco usa già campi espliciti. È un **falso positivo del controllo**, non una regressione dimostrata del traffico dati della dashboard. [Controllo](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/scripts/check-quality-budgets.mjs#L1005); [elenco progetti](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/src/app/api/%5B%5B...route%5D%5D/projects.ts#L661).

Il controllo locale ha inoltre segnalato due manifest mancanti perché questa copia non contiene una build. Sono limiti della verifica locale, non due difetti di produzione. Non ho rilanciato l'intera suite: i 5.816 test indicati nel messaggio del commit sono un risultato dichiarato dall'autore del rilascio.

**Intervento:** correggere il confine della rotta nel controllo, provandolo sia sull'elenco leggero sia su una sua variante deliberatamente pesante. Rendere obbligatoria una ricevuta di rilascio con commit esatto, controlli, preview, prova del percorso essenziale e versione pubblicata. Il workflow Quality presente nel repository parte manualmente: da solo non garantisce verifiche automatiche su ogni modifica. [Workflow](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/.github/workflows/quality.yml#L1).

Le preview ripetute di modifiche documentali consumano risorse senza necessariamente cambiare il prodotto. Verificare le impostazioni Vercel e introdurre un'esclusione prudente per i soli documenti che non influenzano la build. Conservare i controlli di coerenza documentale. Non escludere automaticamente schemi, generatori, script o documenti da cui viene generato codice.

### Database: un miglioramento già arrivato, una convergenza da completare

La mappa del migratore riporta 97 tabelle, 756 colonne e 234 colonne con più origini DDL; circa il 79,6% delle istruzioni DDL è fuori dalle migrazioni Drizzle. Sono misure della ricostruzione del codice, **non una fotografia verificata del catalogo di produzione**. Le tranche T0/T1, il comando `db:migra` e il controllo dello schema nel percorso di pubblicazione sono già entrati in main. [Commit di integrazione](https://github.com/MarcoDeliaBot/immaginia/commit/5a204c0029dfc505faacc95ed843f3755622ebc3).

Restano i percorsi storici di creazione dello schema, incluso quello amministrativo autenticato. La decisione interna prevede T2/T3 dopo la fotografia del catalogo e stabilisce che i default divergenti debbano allinearsi alla realtà di produzione. [Decisioni registrate](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/docs/migratore-194/DECISO-ZCODE.md).

**Intervento:** acquisire la fotografia di sola lettura con lo script predisposto, verificare un ripristino su ambiente separato, poi eseguire le tranche concordate con prove di compatibilità. Ogni nuova modifica allo schema deve avere un solo percorso canonico. La riuscita della compilazione non prova la compatibilità con ogni database esistente.

### Stato del progetto: documenti e realtà devono tornare insieme

Le schede interne consultate descrivono talvolta come ancora mancanti correzioni già integrate. Le date, i contatori e gli stati delle attività non sono sempre sincronizzati. Non è corretto ricavarne una percentuale attendibile di completamento.

**Intervento:** una sola scheda per ogni risultato utente, con responsabile, dipendenze, commit, prova e stato distinto fra «scritto», «verificato» e «pubblicato». Generare il riepilogo da queste schede. Una funzionalità è completata quando il percorso promesso riesce sul prodotto pubblicato.

## 2. Dove oggi si perde valore per l'utente

| Osservazione del 5 settembre | Implicazione | Intervento consigliato |
| --- | --- | --- |
| La home ha una gerarchia leggibile e un'identità visiva riconoscibile. | Esiste una base presentabile da valorizzare. | Mostrare lavori eccellenti realmente creati nell'editor e collegati al modello utilizzabile. |
| La home dichiara 64 modelli; nel campione compaiono «Progetto senza titolo» e nomi da lavorazione interna. | La selezione pubblica non comunica ancora una cura uniforme. | Revisione editoriale dei modelli in evidenza: titolo, testo, miniatura, categoria, qualità e provenienza degli elementi. |
| Il catalogo presenta «tutto gratis» insieme a etichette PRO. | L'utente può dubitare della promessa prima ancora di provare. Non ho verificato un blocco a pagamento. | Unificare regole e messaggi di beta, gratuito permanente e Pro in home, catalogo, editor e prezzi. |
| Alcuni post social 1080×1350 compaiono fra poster e volantini. | Le proporzioni non descrivono lo scopo del documento. | Classificare per impiego, settore e formato; consentire più categorie corrette. |
| La demo si apre senza account ma parte con un foglio vuoto e molte opzioni. | Il primo risultato richiede più orientamento. | Offrire tre esempi belli già aperti e modificabili; rendere evidente «Prova senza registrarti». |
| La dashboard affianca progetti, creazione e componenti di community/gamificazione. | Le attività ricorrenti competono con elementi secondari. | Dare priorità a riprendere un lavoro e crearne uno; mostrare progressivamente il resto. |

Fonti osservate: [home](https://www.immaginia.com/), [catalogo](https://www.immaginia.com/modelli), [demo](https://www.immaginia.com/demo), [registrazione](https://www.immaginia.com/sign-up). Le pagine possono essere aggiornate dopo l'audit.

La bellezza deve entrare nel documento finale: composizione, tipografia, spaziature, immagini coerenti e testo leggibile. Il colore della home contribuisce al marchio; la qualità del lavoro esportato decide se il prodotto viene raccomandato.

Per la stampa c'è una questione concreta da risolvere: il preset A4 usa 2480×3508 pixel, mentre la conversione generale in centimetri assume 96 pixel per pollice. Applicando quella conversione si ottengono circa 65,62×92,82 cm. È una divergenza verificabile fra convenzioni nel codice; il suo effetto in tutti gli export non è stato collaudato qui. Occorre definire dimensione fisica e risoluzione del documento, poi verificarle nel PDF prodotto. [Preset](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/src/features/editor/components/resize-formati.tsx#L38); [conversione](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/src/lib/unita-misura.ts#L23).

## 3. Come competere con Canva e gli altri

Il mercato gratuito è già forte. Canva dichiara un catalogo molto ampio nel piano Free; Adobe Express propone un piano gratuito; Affinity offre gratuitamente strumenti professionali di grafica, foto e impaginazione per gli individui; Photopea offre editing avanzato nel browser e supporto PSD. I prezzi stranieri non sono stati usati come confronto diretto con il listino italiano.

| Concorrente | Forza verificata nelle fonti ufficiali | Conseguenza per Immaginia |
| --- | --- | --- |
| [Canva](https://www.canva.com/pricing/) | Ampiezza del catalogo, formati, strumenti e distribuzione; il gratuito include già numerose risorse. | Scegliere un lavoro specifico e misurare se Immaginia lo rende più rapido e soddisfacente. |
| [Adobe Express](https://www.adobe.com/express/pricing) | Creazione di contenuti, risorse e piano gratuito. | Dimostrare facilità e qualità con esempi confrontabili. |
| [Affinity](https://www.affinity.studio/) | Strumenti professionali pixel, vettoriali e di impaginazione gratuiti per individui; AI Canva opzionale. | Per attrarre grafici servono precisione, formati affidabili e vantaggi nel lavoro con i clienti. |
| [Photopea](https://www.photopea.com/) | Editor nel browser con livelli, maschere e PSD. | La sola presenza di strumenti avanzati nel browser non costituisce un vantaggio distintivo. |

Canva dichiarava 260 milioni di utenti mensili nel riepilogo del 2025. È una misura storica della sua distribuzione, non una stima aggiornata a settembre 2026. [Fonte Canva](https://www.canva.com/newsroom/news/canva-2025-wrap/).

**Posizionamento da sperimentare:** «Da un'idea a un kit di comunicazione bello, modificabile e pronto da consegnare, con strumenti gratuiti utili ogni giorno».

È una proposta di valore da provare, non un'esclusiva tecnologica già dimostrata. La prima nicchia consigliata è il freelance che realizza contenuti per piccole attività: ha lavori ricorrenti, risultati confrontabili e una ragione concreta per pagare tempo risparmiato. Gli studenti possono ampliare l'adozione con presentazioni e materiali di studio; i grafici più avanzati richiedono una compatibilità dei file da verificare con particolare attenzione.

La leadership iniziale va definita su quel lavoro specifico: quale parte delle consegne mensili gli utenti trasferiscono davvero a Immaginia? Avere un account aggiuntivo non equivale a sottrarre utilizzo a un concorrente.

## 4. Che cosa significa «completarla»

| Percorso | Risultato che deve essere possibile ottenere | Prova di completamento |
| --- | --- | --- |
| Freelance e piccola agenzia | Dal materiale del cliente a post, storia e volantino coordinati; revisione e consegna. | Un nuovo utente cambia marchio, testi e foto, ottiene tre formati, salva e riapre il progetto, consegna file utilizzabili. |
| Studente | Presentazione, infografica o poster con testo modificabile e immagini pertinenti. | Si modifica il contenuto, si aggiungono le fonti dove servono e si aprono correttamente PDF o presentazione nell'applicazione destinataria. |
| Grafico | Modifica precisa, risorse riutilizzabili e scambio di file con il cliente. | Un insieme dichiarato di file SVG/PSD e PDF conserva le proprietà supportate; le limitazioni sono visibili prima della consegna. |

La prima consegna editoriale proposta è **20 kit coordinati, ognuno con tre formati: 60 documenti controllati**. È un obiettivo futuro; non si somma ai conteggi eterogenei dei modelli esistenti. Scegliere cinque ambiti iniziali, per esempio ristorazione, servizi locali, bellezza, fitness ed eventi. Ogni kit deve avere anteprima fedele, contenuti credibili, testo modificabile, immagini utilizzabili, proporzioni corrette e prova di apertura, salvataggio ed export.

Per l'AI il risultato utile è una composizione che si possa correggere: cambiare una data, accorciare un titolo, sostituire una foto, adattare il formato. Le immagini generate sono una parte del lavoro. I testi importanti devono restare modificabili dove il prodotto lo promette.

L'interfaccia iniziale può offrire tre ingressi — «Per un cliente», «Per studiare», «Progetto libero» — mantenendo accessibili gli strumenti avanzati. Applicare gli stessi criteri a tastiera, contrasto, schermi piccoli e dispositivi meno potenti. L'audit attuale non ne certifica la copertura.

Rinviare nuove espansioni di marketplace, royalties, feed, gamificazione e generazione video costosa finché il percorso principale non produce ritorno degli utenti. Le funzioni già presenti possono rimanere disponibili; non devono assorbire tutte le risorse del lancio.

## 5. Gratuito sostenibile e monetizzazione

Il codice contiene già piani e quote: 500 MB e 40 operazioni AI mensili per il piano gratuito; quote maggiori nei piani superiori. Ultra risulta non acquistabile nel flag esaminato. Questi sono valori del sorgente, non la verifica delle condizioni effettive di tutti gli account durante la beta. [Listino e limiti](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/src/features/prezzi/listino.ts#L111).

**Proposta commerciale:** mantenere un nucleo gratuito completo per creare e consegnare lavori comuni; far pagare maggiore capacità, qualità dei servizi AI, gestione di più clienti, cronologia estesa, lavoro condiviso e automazioni quando sono affidabili. Presentare inizialmente due offerte comprensibili, Gratis e Pro. Prima di aprire Ultra, misurare costi e domanda delle funzioni più onerose.

Le risorse AI gratuite di un fornitore hanno capacità limitata. Hugging Face chiarisce che le chiamate ZeroGPU autenticate con il proprio token consumano la quota di quell'account: non diventano una quota indipendente per ogni utente Immaginia. [Documentazione ufficiale](https://huggingface.co/docs/hub/spaces-api-endpoints).

Per comprendere l'ordine di grandezza, fal indica per FLUX Schnell **0,003 dollari per megapixel fatturato**, con arrotondamento per immagine. Centomila immagini da un megapixel fatturato costerebbero quindi 300 dollari di sola generazione. È uno scenario aritmetico su quel servizio: non rappresenta il costo medio delle diverse funzioni AI di Immaginia, né include infrastruttura, spazio, traffico e assistenza. [Prezzo ufficiale fal](https://fal.ai/models/fal-ai/flux/schnell).

Il dato da costruire è il costo per lavoro riuscito: tutti i tentativi e i relativi addebiti, inclusi quelli falliti o ripetuti, divisi per i risultati utili. Aggiungere costi di conservazione, trasferimento, pagamenti e assistenza per stimare il margine operativo del servizio. Il ricavo degli abbonati deve sostenere anche una quota del consumo gratuito. Il prezzo finale va deciso dopo aver misurato questi valori e la disponibilità a pagare dei primi clienti.

Il registro delle immagini conservate oggi riguarda gli utenti paganti ed è soggetto a potatura: non è un registro completo di generazioni, fallimenti e costi. Serve un registro operativo separato con identificativo della richiesta, fornitore, modello, esito, durata, unità fatturate e costo stimato/riconciliato. [Implementazione attuale](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/src/lib/server/immagini-generate.ts).

Esistono già controlli delle quote. Nel componente esaminato, un errore di lettura della quota individuale permette comunque il motore premium, con un freno globale dichiarato a monte. Verificare quindi le richieste concorrenti e il funzionamento del freno globale: non basta contare i soli successi. [Controllo AI](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/src/lib/server/tetto-ai.ts#L74).

## 6. Piano proposto per i prossimi 90 giorni

Le finestre sono indicative e dipendono dalla squadra. Se una condizione di passaggio non è soddisfatta, si corregge il problema prima di aumentare acquisizione e spesa.

| Periodo | Consegna | Responsabile di funzione | Condizione per avanzare |
| --- | --- | --- | --- |
| Giorni 1–14 | Correggere il falso positivo; rendere verificabile il rilascio; allineare promessa gratuita e catalogo; predisporre fotografia schema e collaudi del percorso essenziale. | Responsabile tecnico e Marco per priorità/offerta. | Versione pubblicata identificata, controlli attendibili, recupero del lavoro verificato nei casi di prova, nessun messaggio commerciale contraddittorio nel percorso scelto. |
| Giorni 15–45 | Completare il percorso freelance, pubblicare i 20 kit, semplificare la demo, misurare attivazione e costi; avviare un gruppo di 50 persone. | Prodotto, design editoriale e QA. | Le persone completano il lavoro senza essere guidate; problemi e costi sono osservabili; compare utilizzo ripetuto. |
| Giorni 46–90 | Estendere studio e consegne professionali secondo i risultati; verificare acquisto/rinnovo/cancellazione in ambiente di prova; aprire Pro quando pronto; ampliare gradualmente l'acquisizione. | Prodotto, tecnico e crescita. | Ritorno degli utenti e costi giustificano l'espansione; acquisto e assistenza sono verificati. |

Il gruppo iniziale proposto comprende 30 freelance, 10 studenti e 10 grafici. Assegnare lavori concreti e raccogliere osservazioni su tempi, blocchi e qualità. Non considerare amici, sviluppatori o operatori interni come prova sufficiente di facilità d'uso.

Per l'acquisizione: scegliere dieci esigenze cercate dagli utenti, collegare gli strumenti gratuiti a un risultato nell'editor, pubblicare dimostrazioni brevi e costruire tre casi d'uso reali. Per esempio, la rimozione dello sfondo può proseguire direttamente verso una scheda prodotto o un post coordinato. Valutare collaborazioni con corsi e comunità pertinenti dopo aver verificato il primo percorso. Aumentare la pubblicità a pagamento quando i nuovi utenti completano il lavoro e ritornano.

Per confrontarsi seriamente con Canva: dieci brief identici, ordine di utilizzo alternato, persone con esperienza dichiarata e valutazione dei risultati senza mostrare il nome dello strumento. Misurare tempo, correzioni e qualità percepita. È un esperimento iniziale, non una prova statistica di superiorità generale.

## 7. Cruscotto minimo e criteri di lancio

Gli eventi di prodotto esistono già, inclusi creazione, esportazione, errori client e prestazioni. Vanno completati e collegati al percorso reale. L'evento di esportazione, nel codice esaminato, segue l'avvio del download: non dimostra da solo che il file sia stato ricevuto e aperto correttamente. [Registro eventi](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/src/lib/product-events-shared.ts#L11); [export](https://github.com/MarcoDeliaBot/immaginia/blob/5a204c0029dfc505faacc95ed843f3755622ebc3/src/features/editor/utils/editor-exporters.ts).

La misura principale consigliata è **persone che completano almeno un lavoro utile alla settimana**, con una definizione esplicita di lavoro utile. Affiancare acquisizione → primo lavoro → primo export → ritorno → pagamento; distinguere gli utenti reali dagli operatori e dai test.

| Indicatore | Soglia iniziale proposta, non risultato attuale né benchmark di mercato |
| --- | --- |
| Facilità del percorso principale | Almeno 80% di completamento senza assistenza nel primo gruppo di 20 prove; registrare anche numero e causa dei fallimenti. |
| Tempo al primo risultato | Mediana entro cinque minuti sul brief breve scelto per il lancio. |
| Catalogo di lancio | Tutti i 60 documenti superano apertura, modifica, salvataggio, riapertura ed export dei formati promessi. |
| Affidabilità tecnica | Nessuna perdita nei casi di recupero e concorrenza definiti; monitoraggio continuo dei fallimenti reali. Questo non implica rischio nullo in produzione. |
| Ritorno a sette giorni | Obiettivo iniziale 25% fra utenti attivati, definendo il ritorno come nuova modifica o nuovo export; leggere il dato per segmento e numerosità della coorte. |
| Economia | Costo per lavoro riuscito e contributo dei paganti disponibili prima di aumentare le quote o la spesa pubblicitaria. |
| Adozione competitiva | Numero di lavori che gli utenti dichiarano e dimostrano di aver spostato dal loro strumento abituale a Immaginia. |

Le soglie vanno ricalibrate dopo il primo campione. Percentuali su piccoli numeri servono a orientare gli interventi, non a dichiarare raggiunta la competitività.

## 8. Le prime dieci attività da assegnare

| Ordine | Attività | Fatto quando… |
| --- | --- | --- |
| 1 | Riparare il controllo della lista progetti. | Il caso attuale passa e una regressione deliberata nella lista viene rilevata. |
| 2 | Rendere unica la ricevuta di rilascio. | Commit, prove e deployment corrispondono; la documentazione mostra la versione effettiva. |
| 3 | Chiudere la verifica preliminare dello schema. | Fotografia e ripristino su ambiente separato consentono di pianificare T2/T3 sui dati reali. |
| 4 | Collaudare il percorso che protegge il lavoro. | Creazione, salvataggio, riapertura, disconnessione e concorrenza hanno esiti verificati. |
| 5 | Uniformare Gratis/Beta/Pro. | Le stesse condizioni sono comprensibili prima di iniziare e prima di esportare. |
| 6 | Ripulire e coordinare il catalogo. | I primi 20 kit soddisfano lo standard editoriale e tecnico. |
| 7 | Rendere immediata la demo. | Una persona nuova modifica un esempio bello e arriva al risultato senza spiegazione. |
| 8 | Rendere coerente la stampa. | Il PDF A4 ha le dimensioni fisiche dichiarate e supera le prove dei casi supportati. |
| 9 | Misurare percorso utente e costi AI. | Fallimenti, successi e addebiti sono distinguibili e riconciliabili. |
| 10 | Eseguire il gruppo pilota e il confronto sui brief. | Esistono risultati osservati, motivi di ritorno e una decisione motivata sull'espansione. |

La decisione di prodotto più utile ora è scegliere il primo lavoro per cui Immaginia deve diventare la scelta preferita. La proposta è la consegna di un kit coordinato per un cliente. Bellezza, praticità e gratuità restano il centro dell'offerta; affidabilità, qualità editoriale e facilità di consegna le trasformano in un motivo per usare il prodotto ogni settimana.
