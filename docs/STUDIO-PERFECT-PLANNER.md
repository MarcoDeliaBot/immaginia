# Studio — «Perfect Planner»

> **Stato verificato il 12/8/2026.** Il motore, l'anteprima PDF navigabile, le
> famiglie grafiche, l'Atelier e il Classico restano. In aggiunta sono pronti:
> documenti Planner salvabili e correggibili, compositore, catalogo, calendario
> per paese/durata/festività, font Unicode incorporati, preflight, quote per
> piano, temi premium, export autenticato, Pagina viva/QR, proposta AI e bundle
> Etsy **in bozza**. Le migrazioni Admin v55/v56/v57/v58 e la prova con due account
> reali non sono ancora state eseguite: il codice non equivale alla funzione
> online finché quel collaudo non passa.
>
> **Limiti dichiarati, non nascosti.** Il compositore ordina gruppi, ricette e
> anche ogni singola pagina fisica senza trasformarla in una tela pesante. Non
> è però un canvas libero per trascinare ogni elemento interno alla pagina. Il
> pacchetto Etsy non concede ancora una licenza commerciale. Il futuro prodotto
> Planner separato non ha ancora nome, listino, SKU, checkout o SSO. L'export
> server rafforza firma e premium, ma non è DRM contro una variante quasi
> identica ricostruita a mano. I 7 font statici pesano circa 52 MiB e l'export
> Unicode da 456 pagine va misurato su anteprima Vercel prima della produzione.

> **Aggiornamento 12 agosto 2026 — grafica originale e Fonti calendario Pro.**
> La copertina ufficiale si chiama **Studio originale** e riprende la grafica
> approvata: una grande forma ovale chiara tagliata dal bordo superiore destro,
> una capsula verde verticale tagliata dal bordo inferiore sinistro, linea corta,
> titolo centrato e linguette a pillola. Non sono cerchi decorativi. **Classico
> originale — grafica iniziale** è visibile direttamente tra i Temi Immaginia:
> la compatibilità tecnica resta automatica, ma non è più nascosta in una sezione
> da aprire.
>
> Il vecchio collegamento Google resta una funzione Gratis e crea **un singolo
> evento**. La nuova area **Fonti calendario Pro** è un'altra cosa: collega in
> sola lettura i calendari che Google espone davvero, importa file `.ics` e feed
> ICS, permette di mostrare i titoli oppure soltanto «Occupato» e stampa gli
> eventi sulle pagine mese, settimana e giorno. Pro può usare 5 fonti e 2 account
> Google; Ultra 20 fonti e 5 account. Token, URL privati e identificatori del
> fornitore non entrano nel Planner: viene salvato soltanto uno snapshot degli
> eventi scelti.
>
> Calendari sportivi, feste locali e calendari lunari entrano quando Google li
> espone come calendari selezionabili o quando esiste un feed ICS affidabile. Una
> semplice modalità visiva «calendario alternativo» di Google non viene promessa
> come sincronizzazione. Per attivare questa funzione online servono ancora la
> migrazione Admin v58, le credenziali e la schermata consenso Google Calendar,
> un'anteprima privata e la prova con due account reali.

> **Aggiornamento 12 agosto 2026 — ingresso dalla Dashboard, firma Gratis e
> percorso prodotto.** Planner Studio non è più un comando dell'editor: è uno
> dei quattro percorsi di creazione del Creative Cockpit nella Dashboard e si
> apre senza generare un falso progetto quadrato. Il motore e il sistema dei
> temi restano la base completata della voce 86; le evoluzioni sono ora dieci
> voci autonome della roadmap (119–128), nell'ordine concordato con Marco.
>
> Il PDF del piano **Gratis** porta «Made with Immaginia» soltanto sulla prima
> e sull'ultima pagina, dentro l'area sicura. L'anteprima usa la stessa regola
> e lo stesso renderer del PDF, quindi non promette un risultato diverso.
> Pro e Ultra non mostrano la firma. Durante la beta si guarda il piano
> realmente pagato, non l'accesso Ultra temporaneo: un account Gratis in beta
> resta correttamente Gratis. La regola di piano non entra nella specifica del
> Planner né nello snapshot di un tema, perciò un file salvato non può
> conservare per errore un diritto commerciale o un'esenzione dal marchio.
>
> **Scelta di prodotto aggiornata:** le dieci famiglie già consegnate restano
> Gratis e non vengono sottratte retroattivamente. Il catalogo aggiunge quattro
> temi premium nuovi, con badge e blocco coerenti col piano. Gratis crea un
> risultato bello e utile; Pro conserva e lavora con quote più ampie; Ultra
> mostra in anteprima le funzioni future, ma non finge un acquisto finché il
> piano non è acquistabile. L'eventuale prodotto Planner autonomo con funzioni
> da seller condividerà motore, renderer, formato dei dati, temi e Community:
> non sarà un fork tecnico destinato a divergere.

> **Aggiornamento 12 agosto 2026 — libreria temi privata e Community.** Il
> tema ufficiale **Studio originale** resta sempre presente, protetto e
> duplicabile. La libreria distingue ora Tema ufficiale, Temi Immaginia,
> I miei temi e Community; **Classico originale** è mostrato direttamente nei
> Temi Immaginia. Un tema creato o duplicato nasce
> **privato**; chi ha un account lo ritrova sugli altri dispositivi, mentre in
> assenza di sessione o rete continua a funzionare la copia locale del browser.
> La pubblicazione nella Community avviene soltanto con il comando esplicito
> «Pubblica» e crea una fotografia indipendente: le modifiche successive non
> cambiano ciò che gli altri vedono finché l'autore non sceglie «Aggiorna».
> «Ritira» nasconde la pubblicazione senza cancellare il tema privato. Un tema
> ancora pubblico non può essere eliminato per errore.
>
> Usare un tema della Community salva una **copia personale con un nuovo
> identificatore**: nessuno può modificare l'originale dell'autore. Ogni
> Planner conserva inoltre lo snapshot completo del tema in uso, quindi
> rinominare, aggiornare, ritirare o eliminare una voce della libreria non
> altera la specifica corrente incorporata nel PDF. Salvare, riaprire e
> correggere l'intero Planner è ora implementato; l'attivazione cloud aspetta
> v56 e la prova con due account. Il server applica proprietà dalla
> sessione, revisioni anti-sovrascrittura, limite di 24 temi e 256 KiB, e
> separa le righe private dagli snapshot pubblici. Il tema Classico originale
> conserva le quattro palette storiche e la geometria della copertina, senza
> rinunciare alle correzioni del nuovo renderer.
>
> **Confine di questa tranche:** restano fuori preferiti, segnalazioni e
> moderazione editoriale della Community, collegamenti pubblici diretti,
> import/export dalla schermata, caricamento di font arbitrari e modifica
> libera di ogni singolo elemento della pagina. Le due nuove tabelle sono una
> migrazione additiva: finché non viene applicata dal pannello Admin, il
> Planner degrada onestamente alla libreria locale e non dichiara un falso
> salvataggio cloud.

> **Aggiornamento 12 agosto 2026 — dieci famiglie reali e Atelier personale
> consegnati.** Planner Studio offre **Studio originale** come base
> predefinita, otto famiglie strutturali — Minimal, Elegant, Botanical,
> Professional, Modern, Creative, Playful e Dark Digital — e **Legacy** per
> conservare il renderer precedente come scelta. Non sono variazioni di solo
> colore: lo stesso motore PDF cambia copertina, caratteri, sfondo,
> intestazione, piè di pagina, linguette, bordi, spaziatura e composizione di
> anno, mese, settimana, giorno, moduli e note. Dark Digital è disponibile
> soltanto per il profilo digitale.
>
> La galleria mostra per ogni famiglia **tre pagine PDF vere** (copertina e
> pagine interne), generate in batch dal worker. Anche le miniature del
> navigatore sono raster reali, non icone dimostrative. «Crea il mio stile»
> modifica in tempo reale colori, Helvetica/Times/Courier, scale tipografiche,
> copertina, fondi e decorazioni vettoriali, bordi e angoli, spessori, margini,
> ritmo, header/footer, linguette, impaginazioni interne, area sicura e
> abbondanza. I temi personali possono essere nominati, salvati, riaperti,
> duplicati ed eliminati e si riutilizzano in altri Planner nello stesso
> browser. L'aggiornamento successivo dello stesso giorno aggiunge la libreria
> account e la pubblicazione volontaria in Community, mantenendo il browser
> come ripiego offline.
>
> **Parità e prove misurate:** 18 confronti fra PDF completo e anteprima
> (Studio, Modern e uno stile personale; copertina, anno, mese, modulo,
> settimana e note) rasterizzati da Poppler a 144 dpi hanno dato **zero pixel
> e zero canali differenti**. Il profilo compatto espone 91 pagine; quello
> giornaliero 456 ed esporta tutte le 456 pagine in circa 1,16 s, 2.118.136
> byte, con link e segnalibri. Le prove correnti coprono motore, temi,
> account/Community, 91/456 pagine e il percorso browser desktop/mobile,
> accessibilità senza violazioni gravi, typecheck,
> lint, build e budget di qualità.
>
> **Limiti reali al momento di quella consegna:** l'Atelier combina strutture curate, ma non è ancora un
> canvas libero per spostare ogni elemento di una singola pagina. I font
> disponibili sono i tre incorporabili e coerenti con il PDF; non si caricano
> ancora caratteri arbitrari. La libreria era locale al browser (massimo 24
> stili e 256 KiB); l'aggiornamento successivo aggiunge la sincronizzazione
> account e la Community, ma non l'import/export nell'interfaccia. Restano fuori feste nazionali,
> marketplace/pacchetto Etsy, licenza commerciale e master Fabric → SVG
> liberamente disegnabile.

> **Aggiornamento 11 agosto 2026 - anteprima navigabile consegnata.** Planner
> Studio non mostra più una sola copertina ricostruita a mano. La pagina
> selezionata viene generata in un worker dallo **stesso renderer del PDF
> esportato** e rasterizzata con il PDF.js già ospitato da Immaginia. Si può
> sfogliare con frecce, selettore, miniature, tastiera (`←`, `→`, Home, Fine,
> Pagina su/giù); titolo, tipo, indice e numero totale restano sincronizzati.
> La selezione sopravvive ai cambi di tema e formato; se una pagina viene
> rimossa, il ritorno preferisce il mese o lo stesso tipo invece di lasciare un
> foglio vuoto. Debounce, annullamento delle richieste obsolete e una cache di
> sei pagine mantengono fluido anche un planner da 500 fogli.
>
> L'anteprima ora esiste anche sotto 1024 px: il dialogo diventa a schermo
> intero con le schede **Configura / Anteprima**, controlli touch da 44 px e
> nessuno scorrimento orizzontale a 390 px. Il tavolo di lavoro usa i token di
> Immaginia, mentre il tema scelto colora solo il foglio. Durante questa
> verifica è stato corretto anche un difetto di stampa: gli spessori dei bordi
> non ereditano più lo stato della pagina precedente; inoltre la pagina Note
> non sovrappone più numero e titolo.
>
> **Prova di parità:** gennaio 2027, 91 pagine, 379.598 byte. La pagina mensile
> 3 del PDF completo e la pagina 3 prodotta per l'anteprima, renderizzate da
> Poppler a 120 dpi, hanno lo **stesso SHA-256**. Copertina, mese, settimana e
> ultima pagina Note sono state ispezionate come immagini; l'errore della Note
> è stato trovato così e poi ricontrollato. Verdi: 5 test del motore, percorso
> browser desktop/mobile, typecheck, lint, build, gate warning e budget.
>
> **Confine storico dell'11 agosto:** in quella consegna i quattro “stili” erano
> palette sopra un solo sistema di impaginazione e non esistevano miniature
> PDF reali o temi personali. L'aggiornamento del 12 agosto documenta ciò che
> ha superato quel confine; restano validi i limiti sul canvas libero per
> singola pagina, sincronizzazione, marketplace, feste, pacchetto Etsy e
> licenza commerciale.
>
> **Aggiornamento 8 agosto 2026 - prima versione implementata.** La nota
> storica più sotto non descrive più lo stato del prodotto. Nell'editor esiste
> ora **Planner Studio**, caricato solo quando viene aperto. Genera PDF
> vettoriali fino a 500 pagine da una specifica compatta, senza materializzare
> centinaia di tele e senza dipendere dal limite di 30 pagine dell'editor.
> Include profili separati digitale/stampa/KDP; A4, A5, Letter, iPad,
> reMarkable e due tagli KDP; 4 sistemi e 4 stili; anno, mesi, settimane,
> giornate opzionali, tracker e note; linguette, link profondi, segnalibri e il
> link per creare un singolo evento in Google Calendar; margini KDP alternati,
> abbondanza e avvisi; generazione in
> worker con progresso e annullamento. Anche il PDF normale dell'editor ora
> esporta tutte le pagine, usa la dimensione fisica corretta, comprime e
> conserva link web e link interni.
>
> **Correzioni alla ricerca originale.** Planify lascia entrare gratuitamente
> nell'editor ma blocca il PDF dietro il pagamento; Business include anche KDP,
> immagini per inserzioni e bundle, non soltanto la licenza. Le loro pagine non
> sono coerenti fra 7.000 risorse e 3.000 modelli + 4.000 adesivi. I progetti
> open source sono stati riferimenti di architettura/licenza: nessun codice
> GPL/AGPL è entrato in Immaginia. La strada Fabric -> SVG -> svg2pdf resta una
> futura opzione per master completamente disegnabili; questa versione usa
> forme e testo PDF nativi, già vettoriali e prevedibili su 400 pagine.

> Scritto il **7 agosto 2026** su richiesta di Marco («*dobbiamo aggiungere la
> funzione Perfect Planner… prendere il meglio dai concorrenti e vedere quello
> che riusciamo a fare*»).
>
> **Nota storica:** dal capitolo 0 in poi resta la fotografia del 7 agosto,
> precedente all'implementazione. Serve a conservare fonti, misure e decisioni,
> ma per lo stato corrente prevalgono gli aggiornamenti datati qui sopra.
>
> **Metodo**: i numeri di questo documento sono **misurati**, non stimati. Dove
> ho stimato, c'è scritto «stima». Dove non ho misurato, c'è scritto «non
> misurato». Le misure sono state fatte il 7/8 su questo computer.

---

## 0 · Il verdetto in cinque righe

**Possiamo farlo, e più in fretta di quanto sembri.** La funzione che Planify
Pro pubblicizza come «*nessun'altra piattaforma lo fa*» — il planner datato in un
clic e i collegamenti automatici per GoodNotes — poggia su due meccanismi che
**esistono già dentro Immaginia**: il motore dei segnaposto `{{...}}` con lettura
del foglio di calcolo, e la libreria PDF `jspdf`, che ho provato oggi e che sa
già fare pagine multiple, link interni e segnalibri.

**Quello che ci manca non è l'idea: è il contenitore.** Un progetto Immaginia sta
in **un solo campo di testo** del database e ha un tetto di **30 pagine**. Un
planner ne vuole da 60 a 400. È l'unico lavoro architetturale vero di tutta la
faccenda, e va fatto per primo.

---

## 1 · Che cos'è Planify Pro, misurato

Letto il 7/8 con il browser sul sito vivo (`planifypro.com`, versione italiana) e
sulla cattura di schermo dell'area riservata che mi ha dato Marco.

### 1.1 · Che cosa vende

Non vende un editor grafico. Vende **un mestiere**: «progetta un planner, mettilo
su Etsy, vendilo per sempre». La pagina è costruita tutta intorno a due persone
diverse, dichiarate a chiare lettere:

| Chi | Che cosa gli promettono |
|---|---|
| **Chi si fa il planner da sé** | «Un planner che sia *veramente tuo*» — stampalo e rilegalo a casa |
| **Chi vende su Etsy** | «Progetta una volta, vendi per sempre» — licenza commerciale inclusa |

⚠️ **Il secondo è quello che paga.** Il piano caro (Business) si distingue dal
piano economico (Personal) per **una cosa sola**: la licenza commerciale. Non per
funzioni, non per limiti — le altre voci sono identiche. Lo dicono loro nel
listino: entrambi i piani hanno «tutti i 7000+ template», «esportazioni PDF
illimitate», «planner datati con un clic». La differenza è il **permesso di
vendere**.

### 1.2 · Le quattro cose che dicono di essere gli unici a fare

Le elencano loro, numerate, sotto il titolo «*Quattro cose che nessun altro
strumento di planner può fare*»:

1. **7000+ modelli pronti**, in 50+ collezioni, con 2-4 collezioni nuove al mese.
2. **Widget da trascinare** — adesivi, tracciatori, schede divisorie, «centinaia
   di adesivi», coordinati con ogni collezione.
3. **Planner datati con un clic.** «*Seleziona il mese di inizio, scegli una data
   di fine, fai clic su un pulsante… Nessun'altra piattaforma lo fa.*» E dicono
   perché conta: «*In Canva o InDesign, datare un planner di 12 mesi significa
   digitare ogni singola data a mano — sono 4+ ore di lavoro.*»
4. **Collegamento ipertestuale automatico.** «*Un planner digitale di 50 pagine
   potrebbe significare 200+ link da configurare. Planify Pro lo fa tutto
   automaticamente all'esportazione.*»

⚠️ **La 3 e la 4 sono il prodotto.** La 1 e la 2 sono quantità di lavoro: si
comprano col tempo, non con l'ingegneria. La 3 e la 4 sono le uniche due che
*qualcuno deve programmare*, ed è lì che si vince o si perde.

### 1.3 · I prezzi

| Piano | Prezzo pieno | Prezzo mostrato | Che cosa cambia |
|---|---|---|---|
| **Business** | $28,00/mese | **$19,99/mese** | licenza commerciale + «vendi così com'è» |
| **Personal** | $14,00/mese | **$9,99/mese** | tutto il resto, uguale |

Sconti dichiarati: −10% trimestrale, −25% annuale. C'è un cartello «*promozione
speciale a vita per i primi utenti, solo per chi si iscrive prima del 30 aprile
2026*» — cioè una data **già passata** il giorno in cui l'ho letto. È un residuo,
non un'offerta.

⚠️ **Il titolo del listino dice «Inizia gratuitamente», e un piano gratuito nel
listino non c'è.** Ci sono due piani, entrambi a pagamento. Il pulsante «Inizia»
porta a `/signin`. È la crepa più larga della loro pagina, e sta esattamente dove
noi siamo forti.

### 1.4 · Che cosa c'è dentro l'area riservata

Dalla cattura di schermo che mi ha dato Marco (il suo «Hub»), il prodotto vero è
molto più largo dell'editor:

- **Menu laterale**: Hub · Raccolte curate · Esplora · Creator · Blog · Impara ·
  poi le aree di lavoro: Crea · Make Patterns · Le mie raccolte · Centro
  espansione · Bundle Vault · Scarica di nuovo.
- **Un Marketplace appena aperto** («*Il Marketplace Planify Pro è ora
  disponibile*»): si comprano ed elencano pacchetti di planner.
- **Collezioni a tema**, con copertine disegnate: Cozy Kitchen, Happy Doodle,
  Minimal Collection 2027.
- **«Più recenti condivisi pubblicamente»** — una galleria della comunità.
- **Un corso** («Planify Pro 101», 15 lezioni) e **un gruppo di comunità** dato
  per **7.000+** iscritti.
- **«I drop gratuiti di questo mese»** e **«Il planner fai-da-te di questa
  settimana»** con video: due ganci di ritorno, uno mensile e uno settimanale.

⚠️ **Questa è la parte da studiare più dell'editor.** L'editor è il pretesto; il
prodotto è l'abitudine — qualcosa di nuovo e gratuito ogni settimana, una
comunità dove mostrare quello che hai fatto, un corso che ti insegna il mestiere.

### 1.5 · Le crepe, misurate

Non sono opinioni: sono cose che ho letto sulla loro pagina.

1. **Nessun piano gratuito**, mentre il titolo del listino promette di iniziare
   gratis.
2. **210 partner pubblicitari.** Il loro avviso sui dati personali dice
   testualmente che i dati «*verranno trattati da 210 partner*». Duecentodieci
   società di pubblicità addosso a un prodotto che costa venti dollari al mese.
3. **La promozione scaduta ancora in pagina** (30 aprile 2026): la pagina non è
   curata.
4. **Fanno solo planner.** Chi vende su Etsy ha bisogno anche della copertina,
   delle immagini della scheda prodotto, dei pin per Pinterest, dei post per i
   social. Planify Pro non ne fa nessuno: quella gente **deve** aprire anche
   Canva.
5. **2.000 creator dichiarati** in un mercato dove Canva ne ha milioni. Sono
   piccoli, e il Marketplace l'hanno aperto adesso.

---

## 2 · Che cosa aggiunge Agendio (l'altro riferimento di Marco)

Agendio è un prodotto **diverso**, e per noi è il più interessante dei due — non
perché sia migliore, ma perché la sua idea è più forte.

**Non vende un file: vende un oggetto stampato e spedito.** Planner con spirale o
copertina rigida, ricambi per raccoglitori (Filofax, Franklin, Day-Timer),
quaderni. Tre misure per i planner, sei per i ricambi, tre spessori di carta.

La frase con cui aprono è la lezione: «*La maggior parte dei planner ti obbliga
ad adattarti al planner. È il contrario di come dovrebbe essere.*»

Hanno **due costruttori**, e li tengono separati apposta:

| | Che cos'è | Per chi |
|---|---|---|
| **Agendio Classic** | scegli una configurazione, poi personalizzi dentro schemi già fatti | chi vuole finire in venti minuti |
| **Agendio Pro** | tela bianca, pagine costruite una per una e messe in sequenza | chi vuole controllo totale |

E lo dicono senza vergogna nella loro tabella di confronto: Classic ha «*una
curva d'apprendimento piccola*», Pro «*richiede più tempo di Classic*».

⚠️ **Questa è la cosa da rubare.** Non la tela bianca — quella ce l'abbiamo già,
è il nostro editor. È **l'idea che le due strade convivano dichiarate**: il
principiante non deve nemmeno vedere la tela bianca, e a chi vuole tutto non si
può dare un modulo con sei caselle. Planify Pro ha solo la strada facile; Canva
ha solo la tela bianca. Chi le tiene entrambe, e lo dice, vince tutti e due i
pubblici.

Il prezzo dipende «*dal numero di pagine, dai tipi di pagina, dalle opzioni*»:
paghi il planner, non l'abbonamento.

---

## 3 · Che cosa abbiamo già — misurato nel codice

Questa è la parte che cambia il piano. **Metà del lavoro è già scritto**, e non
ce ne stiamo accorgendo.

### 3.1 · Il motore dei segnaposto: è già un generatore di planner

`src/features/editor/utils/csv-bulk.ts` e `editor-bulk.ts` (26 luglio) fanno
esattamente il meccanismo che serve a un planner datato:

- si scrive `{{giorno}}`, `{{mese}}`, `{{settimana}}` dentro il disegno;
- `placeholdersOf()` li trova, anche **dentro i gruppi, le tabelle e i
  diagrammi** (la sostituzione è ricorsiva);
- `matchColumns()` li abbina alle colonne «alla buona», senza accenti e senza
  maiuscole, e **dice quali sono rimasti scoperti prima di partire**;
- `bulkPages()` crea una pagina per riga; `bulkZip()` ne fa fino a **200**
  immagini dentro un file zip.

**Un planner datato di 12 mesi è questo, con le date al posto dei prodotti.**
Quello che manca non è il motore: è **chi genera le righe**. Oggi le righe
arrivano da un file dell'utente; per un planner devono nascere da «*primo
gennaio → trentuno dicembre*». È una funzione di poche decine di righe.
⚠️ **Aggiornato l'8/8 (voce 82): `date-fns` NON è più fra le dipendenze.** Era
rimasto in una riga sola — le date relative della Dashboard — e quella riga ora
la fa `Intl`, che sta nel browser e conosce tutte e trentadue le lingue invece
di una. Se il planner lo vuole davvero (le settimane ISO e il primo giorno
della settimana per paese sono il caso in cui serve sul serio) si rimette con
`npm i date-fns`: la decisione va presa **guardando il peso**, perché quel
pacchetto viaggerebbe in una pagina di prodotto.

### 3.2 · Le pagine multiple: ci sono, con un tetto

`src/features/editor/utils/pages.ts` — le pagine esistono dal 16 luglio, con
miniature, riordino, nomi automatici tradotti. Ma:

```
MAX_PAGES = 30        (pages.ts, riga 32)
```

E il motivo è scritto nel commento di `editor-bulk.ts`, ed è onesto:

> *«Un progetto Immaginia sta in un solo campo del database: ogni pagina è un
> disegno completo, e trenta è il tetto che quel campo regge senza diventare un
> problema di salvataggio.»*

Verificato nello schema: `src/db/schema.ts` riga 113 — `json: text("json")`. Un
campo di testo, uno per progetto.

### 3.3 · Quanto pesa davvero una pagina (misurato oggi)

Ho pesato i dieci modelli veri del progetto (`src/features/editor/data/templates/`):

| | |
|---|---|
| più leggero | 4.899 byte (`davronov-coming-soon`) |
| più pesante | 19.837 byte (`mega-sale`) |
| **media** | **10.859 byte** |

Che vuol dire:

| Pagine | Peso nel campo `json` |
|---|---|
| 30 (il tetto di oggi) | ~318 KB |
| 100 | ~1,04 MB |
| 200 | **~2,07 MB** |
| 400 | **~4,14 MB** |

⚠️ Sono modelli di grafica ricca; una pagina di planner (griglia + qualche
scritta) peserà meno — **stima**, non misura: 3-6 KB. Ma anche a 4 KB, 300 pagine
fanno 1,2 MB **riletti e riscritti a ogni salvataggio automatico**. E il progetto
ha già un controllo che boccia proprio questo: `scripts/db-egress-audit.mjs`, il
cui commento dice «*sono sei megabyte che non si vedono da nessuna parte*».

**Questo è il lavoro vero. Non è l'editor: è dove si mettono le pagine.**

### 3.4 · Il PDF: metà fatto, e la metà mancante l'ho provata oggi

Stato di `src/features/editor/utils/editor-exporters.ts`:

| | |
|---|---|
| `savePdf` (riga 230) | ⛔ **una pagina sola** — prende il canvas corrente, lo mette in un PDF di una pagina |
| `savePptx` (riga 263) | ✅ **tutte le pagine** — cicla su `pagesRef.current` |

Cioè: **il giro su tutte le pagine esiste già ed è scritto dodici righe più
sotto**, solo che porta a PowerPoint invece che al PDF.

E la libreria PDF sa fare molto più di quello che le chiediamo. **Provato oggi,
non dedotto**: ho generato un PDF con il `jspdf` installato in questo progetto e
ho **letto i byte del file prodotto**, non l'interfaccia che l'ha scritto.

```
jspdf versione:      4.2.1
--- misurato NEL FILE PDF ---
pagine:              4
annotazioni /Link:   6      (3 dall'indice ai mesi, 3 di ritorno)
destinazioni /Dest: 10
/Type /Outlines:     1
voci di segnalibro:  4
peso file:        5.889 byte
```

**Traduzione: il «collegamento ipertestuale automatico» che Planify Pro
pubblicizza come esclusiva mondiale si fa con una libreria che è già installata
nel nostro `package.json`.** Le linguette che portano ai mesi, il ritorno
all'indice, i segnalibri nella barra laterale di GoodNotes: tutto dentro le
capacità di quello che abbiamo. Manca solo chi le chiama.

### 3.5 · Il resto dell'inventario

| Ce l'abbiamo | Dettaglio misurato |
|---|---|
| ✅ **Caratteri** | ~140 pacchetti `@fontsource` ospitati da noi (nessuna chiamata a Google) |
| ✅ **Adesivi** | `data/stickers.ts`, 13,8 KB |
| ✅ **Pagine multiple** | con miniature e riordino, tetto 30 |
| ✅ **Esportazioni** | PNG, PNG trasparente, JPG, WebP, SVG, PDF (1 pagina), PDF stampa ×3, PPTX (tutte le pagine) |
| ✅ **Foglio di calcolo → grafiche** | 200 righe, con zip |
| ✅ **Strato sociale** | profili pubblici, galleria, pubblica/usa-come-modello, cuori, segui, amicizie, commenti, notifiche, reputazione |
| ✅ **AI** | otto funzioni + un motore a comandi (`api/mcp.ts`) con conferma umana |
| ✅ **32 lingue** | e la home in nove versioni editoriali |
| ✅ **Fabbrica modelli via n8n** | la porta `POST /api/templates/ingest` esiste dal 22 luglio |

| **NON ce l'abbiamo** | Misura |
|---|---|
| ⛔ **PDF di più pagine** | `savePdf` fa una pagina sola |
| ⛔ **Collegamenti nel PDF** | zero chiamate a `link`/`outline` nel progetto |
| ⛔ **Più di 30 pagine** | tetto dichiarato, per un motivo vero |
| ⛔ **Abbondanza e crocini di taglio** | **0 occorrenze** di `bleed`/`abbondanza`/`crocini` in tutto `src/` |
| ⛔ **Quadricromia (CMYK)** | **0 occorrenze** in tutto `src/` |
| ⛔ **Licenza commerciale** | nessun concetto del genere in `features/prezzi/prezzi.ts` |
| ⛔ **Una libreria di modelli seria** | 10 incorporati + 22 di semina + 15 voci di catalogo. **Loro ne dichiarano 7.000** |
| ⛔ **Incassi** | `PIANI_A_PAGAMENTO_ATTIVI = false` — oggi non si può comprare niente |

---

## 4 · Il piano — che cosa si può costruire, in che ordine

L'ordine non è per difficoltà: è per **quanto ognuno sblocca di quello che
viene dopo**. Per ognuno c'è scritto **il confine**, cioè la cosa che se non
succede il lavoro non è finito — perché è il modo in cui in questo progetto si
è già finto «fatto» tre volte.

### Passo 1 — Il PDF esce con tutte le pagine
*Il più piccolo di tutti, e senza di lui nessun planner esiste.*

`savePdf` cicla su `pagesRef.current` come fa già `savePptx`, e per ogni pagina
disegna su un canvas fuori schermo (la tecnica esiste già in
`pages.ts → renderPageThumbnail`). `jsPDF.addPage()` fa il resto.

**Confine**: un PDF di dieci pagine che si apre in Acrobat con dieci pagine
vere — e le misure in millimetri **misurate sul file**, non guardate
nell'anteprima.

### Passo 2 — Le date si generano da sole
*È il «planner datato in un clic», e il motore c'è già.*

Una funzione pura: `generaDate({dal, al, passo: giorno|settimana|mese})` →
restituisce una `CsvTable` con le colonne che i segnaposto già sanno leggere
(`{{giorno}}`, `{{giorno_settimana}}`, `{{mese}}`, `{{settimana_iso}}`,
`{{anno}}`). Poi si dà in pasto a `bulkPages()`, che esiste dal 26 luglio.

⚡ **Qui possiamo essere subito migliori di loro, e non di poco.** Un planner
datato è **il posto del prodotto dove si vede la lingua**. Loro sono un prodotto
americano tradotto: settimana che comincia di domenica, feste americane. Noi
abbiamo trentadue lingue, e l'inizio della settimana di ogni paese più le
settimane ISO li sa una libreria di calendario (vedi la nota sopra: `date-fns`
è stato tolto dalle dipendenze l'8/8, si rimette se serve). Un planner italiano con il 4 luglio segnato e
la settimana che parte di domenica **non lo compra nessuno in Europa** — e oggi
è l'unica cosa che si trova in giro.

**Confine**: si sceglie «Italia, 2027, settimanale» e le pagine nascono con
lunedì per primo, i nomi dei mesi in italiano e le feste italiane. Verificato su
un anno bisestile e sul cambio d'anno, che è dove questi generatori sbagliano.

### Passo 3 — I collegamenti si scrivono da soli
*È l'altra esclusiva che dichiarano, ed è già nelle nostre dipendenze.*

Ogni oggetto del disegno può portare un dato «vai a questa pagina» (il campo
`link` sugli oggetti esiste già: c'è una prova, `e2e/test-link-alt.mjs`).
All'esportazione si trasforma in una annotazione `/Link` con la pagina di
destinazione, più i segnalibri con `outline.add()`. Provato oggi: funziona.

⚡ **E qui si va oltre**: il PDF di Planify Pro è un file morto. Noi abbiamo
pagine pubbliche vere (`/d/[id]`). Un planner nostro può avere, sull'ultima
pagina, un codice QR che porta alla sua pagina viva — dove chi l'ha comprato
trova gli aggiornamenti, e chi l'ha fatto trova le statistiche. Loro non possono
farlo: non hanno né profili né pagine pubbliche.

**Confine**: un PDF esportato, aperto in GoodNotes su un iPad **vero**, in cui si
tocca «Marzo» e si va a marzo. Non «l'annotazione è presente nel file».

### Passo 4 — Il contenitore: dove stanno duecento pagine
*Il lavoro vero, e va deciso prima di promettere qualsiasi numero.*

Oggi tutto sta in `project.json`. Per un planner servono due cose:

- **le pagine si salvano una per una**, non tutte insieme a ogni battuta di
  tasto (altrimenti ogni salvataggio automatico scrive megabyte);
- **il grosso esce dal database.** Lo spazio su S3/R2 **è acceso e verificato**
  (`/api/storage-status`: sei variabili su sei, prova reale scrive-rilegge-
  cancella in 456 ms). Il database tiene l'indice delle pagine; il disegno di
  ogni pagina sta nello spazio file.

⚠️ **Non è un lavoro da fare di corsa dentro la funzione planner**: è il modello
del documento, e tocca il salvataggio, l'annulla, le miniature e il gemello di
prova. Se si sceglie di rimandarlo, allora **il planner nasce con un tetto
dichiarato** (per esempio 60 pagine: un mensile + un settimanale di un anno ci
stanno) e il tetto si scrive nella pagina, invece di scoprirlo quando un
progetto non si salva più.

**Confine**: un planner di 200 pagine si apre, si modifica e si salva senza che
il salvataggio automatico rilegga tutto — misurato con il controllo che c'è già
(`db-egress-audit`), non a occhio.

### Passo 5 — La carta sotto il planner
*Già in coda: è la voce 56, posizione 17.*

I 77 generatori di carta stampabile (quadretti, puntinata, Cornell, pentagrammi)
sono **pubblico dominio (CC0)** e — come già misurato in roadmap — producono una
lista di sette primitive che una sola funzione traduce. Sono **esattamente il
fondo di ogni pagina di planner**: puntinato per il bullet journal, righe per il
diario, Cornell per gli appunti.

⚡ **Questa voce e il planner si pagano l'un l'altro**: da sola è uno strumento in
più, insieme al planner è il motivo per cui uno sceglie noi per fare un bullet
journal.

### Passo 6 — I modelli, che sono il vero divario
*10 contro 7.000. Questa è la battaglia che non si vince a mano.*

⚠️ **Va detto chiaro: non arriveremo a 7.000 modelli disegnandoli.** Ci sono due
strade oneste, e sono cumulabili:

1. **La fabbrica.** La porta per n8n esiste (`/api/templates/ingest`), il modulo
   che costruisce il corpo della richiesta esiste (`n8n-payload.ts`), e la voce 9
   della roadmap è già salita di priorità proprio per questo. Le pagine di un
   planner sono **il tipo di grafica più generabile che esista**: una griglia,
   sette caselle, delle intestazioni. Non è come generare un poster bello.
2. **La comunità.** Ce l'abbiamo già e loro l'hanno appena aperta: profili,
   pubblicazione, «usa come modello», cuori, reputazione. Loro hanno duemila
   creator e un marketplace nuovo di zecca; noi abbiamo l'impianto sociale
   completo e nessuno dentro. **Il divario è di contenuto, non di codice.**

**Confine**: un numero vero nella pagina pubblica. ⛔ **Mai scrivere «migliaia» se
sono cinquanta** — è già successo con la voce 33, e la correzione è agli atti.

### Passo 7 — La licenza commerciale
*Senza questa, il pubblico che paga non ci guarda.*

⛔ **Non è codice, ed è la decisione di Marco.** Rileggendo il listino di Planify
Pro: la sola differenza fra dieci e venti dollari al mese è il permesso di
vendere. Chi vende su Etsy compra **quello**. Oggi in `prezzi.ts` non esiste il
concetto.

Servono, e sono cose diverse fra loro: (a) che cosa può vendere chi usa i nostri
modelli; (b) che cosa succede ai modelli fatti da altri utenti (il nostro strato
sociale rende la domanda più difficile della loro, non più facile); (c) i
caratteri — ~140 pacchetti `@fontsource`, quasi tutti con licenza aperta, ma
**«quasi» non basta se qualcuno ci vende sopra**: va verificato uno per uno prima
di scriverlo in un contratto.

---

## 5 · Dove possiamo essere meglio di loro

Non «anche noi»: **meglio**. In ordine di quanto è difendibile.

### 1. Il planner giusto per l'Europa
Sono un prodotto americano tradotto in italiano. Un planner datato è il punto in
cui questo si vede: inizio settimana, nomi dei mesi, feste nazionali, settimane
ISO. Noi partiamo da trentadue lingue. **È l'unico vantaggio che il tempo non
erode**, perché non è una funzione: è da dove veniamo.

### 2. Il planner non è un file: è anche una pagina viva
Loro esportano un PDF e finisce lì. Noi abbiamo pagine pubbliche, profili,
statistiche. Un planner nostro può avere una casa su internet: il compratore
trova gli aggiornamenti, l'autore trova quanti l'hanno aperto. **Loro
strutturalmente non possono**.

### 3. Il negozio intero, non solo il prodotto
Chi vende un planner su Etsy ha bisogno della copertina, delle immagini della
scheda, dei pin di Pinterest, dei post di annuncio. Planify Pro fa **solo** il
planner: quella gente deve aprire anche Canva. Noi facciamo tutto, e abbiamo già
il motore per farlo in blocco (`bulkZip`) e gli inserimenti nei prodotti
(`product-mockups.ts`). ⚡ **«Dal planner alla vetrina in un colpo solo» è una
frase che loro non possono dire.**

### 4. Gratis sul serio
Il loro listino promette di iniziare gratis e non ha un piano gratuito. La nostra
identità è il contrario. Chi si fa il planner per sé — che è il pubblico più
largo dei due — da noi non paga niente. Si paga per vendere.

### 5. Nessuna pubblicità addosso
Duecentodieci partner pubblicitari su un prodotto da venti dollari al mese. È una
frase che si può scrivere in una pagina di confronto **citando la loro**.

### 6. L'AI, che loro non hanno
Zero funzioni AI sul loro sito. Noi ne abbiamo otto più un motore a comandi con
la conferma umana. «Descrivi il planner che vuoi» → esce la struttura, e uno la
approva prima che tocchi il progetto.

### 7. Le due strade dichiarate, come Agendio
Un percorso guidato («che anno, che ritmo, che carta, che stile» → esce il
planner) **accanto** alla tela bianca, con scritto quale scegliere. Planify Pro
ha solo la strada facile, Canva solo quella difficile, Agendio ha capito che
servono entrambe — ma le sue sono due prodotti separati. Noi possiamo tenerle
nella stessa porta.

---

## 6 · Che cosa serve da Marco

| Che cosa | Perché è tua |
|---|---|
| **Il tetto delle pagine** | Sistemare il contenitore (passo 4) o partire con un limite dichiarato. Cambia il calendario di tutto |
| **La licenza commerciale** | È un contratto, e riguarda anche il lavoro degli altri utenti. Serve una validazione legale, come per la licenza di remix già in coda |
| **Fisico o solo digitale** | Agendio stampa e spedisce. È un mestiere diverso: fornitori, resi, spedizioni. Io direi **no per ora** e sì al «PDF che qualsiasi tipografia accetta» — che è il passo 4 della voce 72 (fustella) |
| **Dove sta nella coda** | Oggi ci sono 47 voci aperte, e la 32 (spezzare `en.ts`) è dichiarata «il tappo» con 91 byte di margine. Un lavoro sull'editor prima di quella sfonda il budget |

---

## 7 · Che cosa esiste già là fuori (ricerca del 7/8)

Marco ha chiesto di cercare prima di costruire. **Ho cercato, e c'è parecchio.**
Le licenze sotto **non sono dedotte dalla descrizione**: le ho lette una per una
con l'interfaccia di GitHub.

### 7.1 · I progetti veri

| Progetto | Stelle | Licenza | Lingua | Ultimo lavoro | Che cosa ci serve |
|---|---|---|---|---|---|
| **`kudrykv/latex-yearly-planner`** | **1.522** | ✅ **MIT** | Go + LaTeX | 3/5/2026 | ⚡ **Il riferimento del settore.** 235 progetti derivati |
| `mohanrex/digital-planner-generator` | 3 | ✅ **MIT** | **TypeScript** | 30/12/2025 | ⚡ **La specifica scritta**, e il nostro stesso linguaggio |
| `alexgorbatchev/remarkable-daily-planner-generator` | 6 | ✅ MIT | Typst | 30/12/2025 | impaginazioni |
| `leandrooricchio/eink-planner` | 0 | ✅ MIT | Python | 3/6/2026 | planner annuale collegato |
| `brian-l-johnson/remarkable-planner` | 0 | ✅ BSD-2 | Python | — | planner giornaliero |
| `innocenat/supernote-planner` | 69 | ⛔ **AGPL-3.0** | PHP | 4/8/2024 | **solo da guardare, mai copiare** (regola 7) |
| `georgiastuart/planner-generator-python` | 9 | ⛔ **GPL-3.0** | Python | 5/2/2023 | **solo da guardare** |

### 7.2 · Che cosa si prende da `latex-yearly-planner` (MIT)

Non il codice — è Go che sputa LaTeX, non c'entra niente col nostro editor. Si
prende **la mappa del prodotto**, che è la cosa che costa mesi da scoprire da
soli. Ha **dieci tipi di pagina**, e sono esattamente quelli che serve avere:

> annuale · trimestrale · mensile · settimanale (con le varianti *a righe* e *a
> puntini*) · giornaliera · giornaliera-riflessione · giornaliera-appunti ·
> indice degli appunti · appunti

E ha **due modelli di navigazione** tenuti separati, che è la scelta di progetto
più importante di tutto il file:

- **`breadcrumb`** — la briciola di pane in cima: *2027 › marzo › settimana 14*.
- **`months_on_side`** — le linguette dei mesi lungo il bordo, come le orecchie
  di un'agenda vera.

⚡ **E qui c'è il regalo**: le sue traduzioni sono **cinque** — portoghese
brasiliano, ceco, tedesco, spagnolo, turco. **Niente italiano, niente francese.**
Il progetto migliore del mondo in questo campo, con 1.522 stelle, non parla
italiano. Noi abbiamo trentadue lingue già in casa. *La tesi del capitolo 5 non è
un'opinione: è misurata sul concorrente più forte.*

### 7.3 · Che cosa si prende da `mohanrex/digital-planner-generator` (MIT)

Tre stelle, nessun fork, e vale più delle 1.522 dell'altro **per noi**: è
TypeScript, gira nel browser senza server, e ha una `spec.md` che descrive il
modello dei collegamenti in modo completo. Letta, dice:

- ~400 pagine: copertina, indice, panoramica annuale, 12 mesi, 52 settimane, 365
  giorni;
- **chi punta a chi**: dall'anno ai mesi e ai giorni; dal mese ai giorni e alle
  settimane; dalla settimana ai giorni e ritorno al mese; dal giorno «torna alla
  settimana». Più **linguette globali su ogni pagina tranne la copertina**;
- disegna con **`pdf-lib`**, e usa i **Web Worker** perché la generazione dura
  10-30 secondi;
- obiettivo dichiarato: **file sotto i 50 MB**.

⛔ **Quest'ultimo numero è la cosa più utile di tutto il documento**, perché è il
vincolo che decide l'architettura — e mi ha fatto rifare una misura sbagliata.

### 7.4 · Le librerie, con le licenze lette

| | Stelle | Licenza | Ultimo lavoro | Nota |
|---|---|---|---|---|
| **`jspdf`** | 31.261 | ✅ MIT | 5/8/2026 | **già nostra** |
| **`svg2pdf.js`** | 833 | ✅ MIT | **5/8/2026** | da `yWorks`; converte SVG in pagina PDF *vettoriale* |
| `pdf-lib` | 8.570 | ✅ MIT | ⚠️ **17/7/2024** | ottima, ma **ferma da due anni** |
| `fabric.js` | 31.369 | ✅ MIT | 4/8/2026 | già nostra, e **sa già fare SVG** |
| `date-holidays` | 1.087 | ⚠️ **doppia** | 2/8/2026 | codice ISC ✅, **ma i dati sono CC BY-SA 3.0** |
| `Nager.Date` | 1.396 | ✅ MIT | 6/8/2026 | 200+ paesi, ma è C# — si usa la sua interfaccia pubblica |

⚠️ **Su `date-holidays` serve attenzione, ed è esattamente il caso della regola
7.** Il codice è ISC, permissivo. Ma il file dei giorni festivi
(`holidays.yaml`) è **CC BY-SA 3.0**: obbliga all'attribuzione **e** impone la
stessa licenza alle opere derivate. Se le feste italiane finiscono stampate nel
planner che un utente poi vende su Etsy, «opera derivata» è una domanda vera, e
non è mia da rispondere. Le due vie pulite: (a) usare `Nager.Date`, che è MIT,
attraverso la sua interfaccia pubblica; (b) scrivere noi la tabella delle feste
dei paesi che ci servono — sono una dozzina di date per paese, è un pomeriggio,
ed è nostra per sempre.

---

## 8 · Le misure che cambiano il progetto (fatte in browser il 7/8)

Il capitolo 3 diceva che il PDF di più pagine è «il passo più piccolo». **È vero
che è piccolo, ma farlo nel modo in cui lo facciamo oggi produrrebbe un file
inutilizzabile.** L'ho misurato: 52 pagine di planner, **ognuna con la propria
data** (quindi nessuna immagine riusabile), foglio 900×1200, in un browser vero.

| Come si scrive la pagina | Peso per pagina | Un anno (52 pag.) | **400 pagine** |
|---|---|---|---|
| **vettoriale, senza puntinato** | **0,9 KB** | 0,05 MB | **~0,4 MB** |
| **vettoriale, con puntinato** | 16,6 KB | 0,84 MB | ~6 MB |
| immagine PNG **come fa `savePdf` oggi** | **3.164 KB** | **160,7 MB** | **~1.236 MB** |
| immagine PNG con la compressione accesa | 30,8 KB | 1,56 MB | ~12 MB |
| immagine JPG qualità 0,9 | 60,5 KB | 3,07 MB | ~24 MB |
| immagine JPG doppia risoluzione | 138,3 KB | 7,02 MB | ~54 MB |

**Tre cose escono da questa tabella, e sono tutte azioni.**

### ⚠️ 8.1 · Un difetto che esiste GIÀ, e non c'entra col planner

`savePdf` costruisce il PDF **senza chiedere la compressione**
(`editor-exporters.ts`, riga 245: `new jsPDF({ orientation, unit, format })` —
manca `compress: true`). Sulla pagina che ho misurato la differenza è **3.164 KB
contro 30,8 KB: cento volte**.

⛔ **Non l'ho corretto**: è la regola 8 — un difetto si indaga e si scrive, la
correzione la autorizza Marco. Quello che si può dire con sicurezza: **ogni PDF
che Immaginia ha esportato finora è più pesante del necessario**, e la
correzione è una parola. Quanto più pesante dipende dal disegno — su una foto il
guadagno è piccolo, su una grafica a tinte piatte è quello misurato qui. ⚠️ Il
numero sopra è misurato su **una pagina di planner**, non su un disegno
qualsiasi.

### 8.2 · Un planner si scrive in vettoriale, non in immagine

Contro la migliore delle immagini (JPG a doppia risoluzione) il vettoriale è
**148 volte più leggero**, e per giunta il testo resta testo: si cerca, si copia,
e stampato è nitido a qualsiasi ingrandimento. Un planner fatto di fotografie di
pagine è pesante **e** sfocato.

La catena c'è già tutta e non manca nessun pezzo:
`pagina Fabric → SVG` (**`saveSvg` esiste già** in `editor-exporters.ts`)
`→ pagina PDF vettoriale` (**`svg2pdf.js`**, MIT, aggiornato il 5/8/2026).

### ⛔ 8.3 · Il puntinato disegnato a pallini costa diciotto volte tutto il resto

Una pagina intera di planner senza il fondo puntinato pesa **0,9 KB**. Con 364
pallini disegnati uno per uno ne pesa **16,6**. **Il fondo costa diciotto volte
il contenuto.**

Non è un dettaglio da ottimizzare dopo: è **un vincolo di progetto da conoscere
prima**, e si lega direttamente alla voce 56 (carta e griglie stampabili). Il
fondo — puntinato, quadretti, righe — va disegnato **una volta sola** e ripetuto
come oggetto, non ridisegnato a ogni pagina. Se questo si sbaglia, un planner
puntinato di 400 pagine pesa 6 MB invece di 0,4.

⚠️ **E c'è una misura che ho sbagliato, la dico perché serve.** Al primo giro
avevo usato la *stessa* immagine per tutte e 52 le pagine: jsPDF se ne accorge e
la salva una volta sola, quindi il risultato diceva «61 KB a pagina» — un numero
falso che faceva sembrare la strada dell'immagine ragionevole. Un planner ha 52
pagine **diverse**, ed è per quello che il numero vero è cinquanta volte più
alto. *Una verifica che passa per il motivo sbagliato è peggio di una che manca.*

---

## 9 · Che cosa NON ho fatto, per onestà

- **Non ho provato l'editor di Planify Pro**: sta dietro l'accesso, e non entro
  in un conto con la password di Marco. Quello che so del loro editor viene dalla
  loro pagina e dalla cattura di schermo del suo Hub.
- **Non ho misurato se davvero hanno 7.000 modelli**: è un numero che dichiarano
  loro.
- **Non ho letto tutto `CONTINUA.md`** (921 KB): ho letto l'architettura
  dell'editor, delle pagine, dell'esportazione, del database, e le voci di
  roadmap vicine (33, 56, 60, 62, 72).
- **La stima «3-6 KB per una pagina di planner» è una stima**, non una misura:
  una pagina di planner vera non esiste ancora da pesare.
- **Il PDF di prova l'ho aperto contando i byte, non in GoodNotes**: che un iPad
  vero navighi quei link resta da verificare, ed è il confine del passo 3.
- **Le misure del capitolo 8 sono su una pagina di planner che ho disegnato
  io**, non su una pagina uscita dall'editor di Immaginia: la geometria è
  credibile (cornice, sette giorni, righe, puntinato) ma non è il nostro
  `saveSvg`. La misura vera si fa quando esiste una pagina vera.
- **Non ho provato `svg2pdf.js` sull'SVG che produce Fabric**: l'ho provato su un
  SVG scritto a mano. Fabric produce SVG più ricco (gruppi, trasformazioni,
  ritagli) e lì può inciampare. ⚠️ **È il primo rischio da smontare** se si
  decide di fare questo lavoro, e costa mezza giornata.
- **`svg2pdf.js` non l'ho fatto girare in Node**: `jsdom` non ha il canvas e si
  ferma. Gira in browser, che è dove sta l'editor — ma un'eventuale generazione
  sul server vorrebbe un'altra strada.
- **Non ho aperto il codice dei progetti AGPL/GPL** (`supernote-planner`,
  `planner-generator-python`): la regola 7 dice ispirazione, non codice, e
  guardare com'è fatto dentro è già il primo passo per copiarlo senza volerlo.
  Di quelli ho letto solo la descrizione pubblica.
