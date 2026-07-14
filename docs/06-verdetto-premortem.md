# Verdetto: sorpassiamo Canva? + Pre-mortem del progetto

*Documento 6 · 14/07/2026 · La risposta onesta, i numeri veri, e l'autopsia anticipata*

## 1. Il verdetto onesto

**Oggi siamo sotto. Molto sotto.** Canva ha 1,6 milioni di template gratuiti, 5GB di storage per utente free, app mobile mature, 13 anni di rifinitura e la fiducia di 200+ milioni di utenti. Nessun progetto al mondo — nemmeno con fondi illimitati — la sorpassa "in generale" al lancio. Chi te lo promette, mente.

**MA la domanda giusta non è "siamo sopra o sotto Canva". È: "siamo sopra o sotto Canva FREE, per l'utente che ci prova?"** E qui il gioco cambia, perché Canva Free è deliberatamente mutilato per spingerti al Pro da 15$/mese. Dati verificati oggi (fonte: analisi prezzi 2026):

| Cosa | Canva FREE | Immaginia FREE (piano) |
|---|---|---|
| Rimozione sfondo | ❌ solo Pro | ✅ **GRATIS** (a quota) |
| Export PNG trasparente | ❌ solo Pro | ✅ **GRATIS** |
| Magic Resize (ridimensiona in tutti i formati) | ❌ solo Pro | ✅ **GRATIS** |
| Strumenti fotoritocco pro (livelli, curve, clone stamp) | ❌ non esistono nemmeno nel Pro a questo livello | ✅ **GRATIS** (girano nel browser: costo zero per noi) |
| Import file Photoshop (PSD) | ❌ limitato | ✅ (Tappa 2) |
| Brand kit | ❌ solo Pro | ✅ 1 gratis |
| Watermark/branding | il loro marchio può apparire | ✅ mai |
| Template | 1.600.000 | poche migliaia (vedi §3) |
| Foto/asset premium | 140M (Pro) | librerie libere (Unsplash/Openverse/Pexels) |
| Storage | 5 GB | 2 GB (sostenibile) |

**La strategia del sorpasso:** non superiamo Canva in larghezza (impossibile), la superiamo in **generosità e profondità**: tutto ciò che a loro costa zero ma fanno pagare (elaborazione nel browser dell'utente!), noi lo regaliamo. Il messaggio di lancio si scrive da solo: *"Tutto quello che Canva ti fa pagare 15$/mese. Gratis."* Per l'utente singolo che apre entrambi, Immaginia Free deve VINCERE il confronto sulle funzioni. Perderà sul catalogo template per anni — ed è il nostro tallone d'Achille, vedi sotto.

## 2. Cosa ci manca davvero (in ordine di gravità)

1. **Contenuti**: 1,6M template contro i nostri ~0. È il fossato vero di Canva — non il codice, il CONTENUTO. Risposta: §3.
2. **Asset**: le loro foto/font/elementi sono licenziati in massa. Noi partiamo con librerie libere (Unsplash, Pexels, Openverse, Google Fonts, Iconify, unDraw) — buone ma meno profonde.
3. **Fiducia**: nessuno conosce Immaginia. Risposta: quick actions SEO + Education + nicchia italiana.
4. **Mobile**: loro app native mature; noi PWA all'inizio.
5. **Collaborazione realtime**: loro sì, noi Tappa 3+.
6. **Infrastruttura a scala**: irrilevante finché non abbiamo il problema (bel problema).

## 3. La fabbrica di template — sì, si può fare a migliaia

Un template è un file JSON (oggetti Fabric.js: posizioni, testi, colori, font). I JSON si generano programmaticamente. La fabbrica ha 4 stadi:

1. **Seed umani (qualità)**: 50–100 template "madre" disegnati bene, uno per caso d'uso (post promo, locandina evento, menu, CV, copertina...). Questi si fanno a mano — o meglio: li faccio io con te, in queste sessioni.
2. **Permutazione programmatica**: ogni madre × 20 palette armoniche × 10 coppie font × N formati (post, storia, A4...) = **100 madri → 20.000+ varianti** generate da uno script in ore. Tutte coerenti perché derivate da seed curati.
3. **Generazione LLM**: un modello linguistico che scrive JSON Fabric.js da un brief ("locandina pizzeria, rustico, caldo") — riempie le nicchie che le permutazioni non coprono. Con revisione umana a campione.
4. **Controllo qualità automatico**: script che scarta contrasti illeggibili, testi fuori area, sovrapposizioni (le regole WCAG sono codificabili).

**Avvertenza legale seria:** MAI copiare i template di Canva né i loro derivati — i layout specifici sono opera protetta. I seed devono essere originali. Le permutazioni di seed nostri sono nostre.

**Bonus mercato:** template verticali ITALIANI (menu trattoria, listino parrucchiere, locandina sagra, volantino parrocchia) — Canva li ha generici e tradotti, noi li facciamo nativi. Su questa nicchia li sorpassiamo dal giorno uno anche nel catalogo.

## 4. Prezzo del Pro — l'obolo giusto (i conti, come chiedi tu)

Costo vivo di un utente Pro *attivo* per noi: AI illimitata fair-use ~1–3 €/mese (utente pesante), storage/infra ~0,5 €, commissioni Stripe ~0,35 € + 2,9% a transazione. **Pavimento di sostenibilità: ~5 €/mese. Sotto, si perde denaro a ogni abbonato.**

Consiglio: **9,90 €/mese, oppure 79 €/anno** (≈6,60/mese) — un terzo di Canva Pro (15$ ≈ 14 €), margine sano, percepito come onesto. "Piccolo obolo" sì, ma MAI sotto i 5: il prezzo troppo basso non solo brucia cassa, comunica anche scarso valore. Leva psicologica in più: **early adopter a 4,90 €/mese bloccato a vita per i primi 500** — crea urgenza e i primi fan pagano il rodaggio.

## 5. PRE-MORTEM — È il 2028. Immaginia è morta. Perché?

*(le cause in ordine di probabilità, ognuna con l'antidoto da applicare ORA)*

**1. È morta di larghezza (prob. altissima).** Marco voleva "tutto per le immagini": editor + video + docs + fogli + siti + stampa. Dopo 14 mesi nulla era finito, nulla era eccellente, l'entusiasmo si è spento. *Antidoto: la roadmap è legge. Si spedisce la Tappa 1 con POCHE cose PERFETTE. Ogni "aggiungiamo anche..." si scrive in fondo alla lista, non si fa.*

**2. È morta di silenzio (prob. alta).** Il prodotto era buono ma nessuno l'ha mai saputo: zero budget marketing, zero distribuzione. I 100 utenti del lancio erano amici. *Antidoto: le quick actions SEO non sono una funzione, sono LA strategia di distribuzione — vanno online prima ancora dell'editor completo. Più: build in public su TikTok/YouTube ("costruisco il Canva italiano"), che in Italia non l'ha mai fatto nessuno.*

**3. È morta di catalogo vuoto (prob. alta).** Gli utenti arrivavano, vedevano 40 template, tornavano su Canva. *Antidoto: la fabbrica di template (§3) parte SUBITO, non dopo l'editor. Al lancio servono minimo 3.000 template veri, e i 20 verticali italiani più richiesti coperti meglio di Canva.*

**4. È morta dissanguata dall'AI (prob. media).** Il free regalava troppa GPU; ogni utente free costava più di quanto i Pro portavano. *Antidoto: quote severe sul free (20 op/mese), rate limiting, cache aggressiva dei risultati, e il pavimento dei 5€ sul Pro. Il pannello dei costi AI si guarda OGNI settimana.*

**5. È morta di solitudine (prob. media).** Un solo fondatore, un lavoro da pagare le bollette, 18 mesi di nottate: burnout. *Antidoto: obiettivi mensili piccoli e vinti; ogni sessione con l'AI produce qualcosa di finito; primi ricavi il prima possibile (anche 50€/mese cambiano la psicologia); e cercare presto un compagno di viaggio o i primi contributor open source.*

**6. È morta copiata (prob. bassa ma reale).** Canva ha lanciato gratis proprio le funzioni che ci differenziavano. *Antidoto: la velocità è l'unico vantaggio del piccolo. E la nicchia italiana + il rapporto diretto con gli utenti sono cose che un colosso non replica.*

**7. È morta legale (prob. bassa, evitabile al 100%).** Template copiati, font senza licenza, foto rubate, nome in conflitto. *Antidoto: solo asset con licenza verificata (già prassi nostra), seed template originali, ricerca marchio EUIPO prima del lancio pubblico, P.IVA/società prima di incassare.*

## 6. Perché invece può riuscire

1. **Il momento tecnologico è unico**: un fondatore solo con l'AI che scrive codice vale un piccolo team del 2020. I mattoni open (7.900★ di vue-fabric-editor, i modelli AI, Yjs...) esistono TUTTI, oggi, con licenze giuste.
2. **Canva free è strutturalmente avara** — il loro modello di business IMPONE di castrare il free. Noi non abbiamo azionisti da sfamare: la generosità è la nostra arma e loro non possono copiarla senza cannibalizzarsi.
3. **La nicchia italiana è scoperta**: template nativi, supporto in italiano, prezzo in euro onesto, verticali locali. Meglio primi in Italia che decimi nel mondo — e da lì si esporta il metodo paese per paese.
4. **Il buco Education** lasciato da Canva nel GitHub Student Pack: milioni di studenti orfani.
5. **Distribuzione gratuita già progettata**: quick actions SEO (il modello remove.bg) + build in public.
6. **Il piano esiste** — sei documenti, basi di codice verificate, dominio registrato. Il 90% dei progetti muore prima di arrivare dove siamo già.

## 7. La misura del "sorpasso" — obiettivi verificabili

Il sorpasso non si dichiara, si misura. Al lancio della v1.0: (1) un utente che prova ENTRAMBI i free deve poter fare con Immaginia almeno 3 cose che Canva Free gli nega (sfondo, PNG trasparente, resize multiformato); (2) nei 20 verticali italiani scelti, catalogo migliore di Canva; (3) tempo "arrivo → prima grafica esportata" sotto i 60 secondi, meglio di Canva. Su queste tre metriche, sì: **lo sorpassiamo. Sul resto, si combatte un anno alla volta.**
