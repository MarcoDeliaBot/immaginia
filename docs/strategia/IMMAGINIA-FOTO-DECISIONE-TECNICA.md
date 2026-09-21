# Immaginia Foto: decisione tecnica P25

20 settembre 2026. Decisione del Cervello su delega di Marco. **Analisi conclusa; applicazione non ancora realizzata.**

## La scelta, in poche righe

**Flutter/Dart per l'interfaccia, C++ con Skia per il motore, Compositor come riferimento per aspetto e strumenti.** Recuperare selettivamente il suo codice C e i comportamenti utili. Il programma sarà installabile e lavorerà sui file locali senza rete. Prima Windows, macOS e Linux; poi interfaccia mobile, verificando presto i collegamenti tecnici di iOS e Android.

L'obiettivo è un solo documento che possa contenere fotografie, forme e testo modificabile. Il primo prodotto sarà centrato sulle foto. Aggiungere vettori e impaginazione richiederà strumenti e prove proprie: scegliere Skia non consegna automaticamente Illustrator o Affinity.

Il primo investimento è una prova piccola del percorso **penna → motore → schermo → file riaperto**. Se fallisce, si corregge la base prima di costruire gli altri strumenti. Nessuna promessa di prestazioni viene dalle sole descrizioni delle librerie.

## Perché questa scelta

| Soluzione | Cosa offre | Limite decisivo | Decisione |
|---|---|---|---|
| Compositor originale, Swift e tecnologie Apple | App coerente e strumenti già visibili | Dipendenze Apple diffuse; non basta ricompilarlo per Windows/Linux | Riferimento e riuso selettivo |
| Flutter + C++/Skia | UI comune desktop/mobile; rendering nativo separato; primitive per foto, curve e testo | Ponti grafici per sistema e una nuova catena di compilazione | Scelta iniziale |
| Tauri + lo stesso motore nativo | Riuso di parte della UI TypeScript di Immaginia | Va comunque collegato il motore al webview o a una superficie nativa | Alternativa mirata se fallisce il ponte Flutter |
| Rust + wgpu | Controllo della memoria applicativa e accesso alla GPU | Servono ancora componenti per disegno 2D, testo e politiche colore | Non aggiungere questo lavoro adesso |
| Qt | Base desktop matura e strumenti nativi | Ulteriore stack; obblighi di licenza diversi per modulo | Non scelto per questa prima prova |

La proposta provvisoria P21 dava precedenza a Tauri per il riuso TypeScript. La aggiorno: per il programma autonomo richiesto da Marco pesa di più un motore comune per raster, vettori e testo, con un collegamento diretto allo schermo. **Tauri può usare codice nativo**: il confronto non è «nativo contro JavaScript», ma costo e qualità dell'integrazione completa. [Tauri: chiamare Rust](https://v2.tauri.app/develop/calling-rust/), [Flutter Texture](https://api.flutter.dev/flutter/widgets/Texture-class.html), [Skia](https://skia.org/docs/), [wgpu](https://github.com/gfx-rs/wgpu).

Flutter disegna l'interfaccia; il motore separato disegna il documento. Impeller non diventa per questo un motore fotografico completo. Skia offre primitive utili, ma livelli, maschere, cronologia, memoria e strumenti sono lavoro nostro. Separare il motore costa API, gestione degli errori e adattatori: ha senso per questo prodotto e queste piattaforme, non è una regola senza eccezioni.

## Cosa sappiamo davvero di Compositor

Revisione esaminata: [`a19db9011282399785dc18efcfded904627bdcc2`](https://github.com/robbietilton/Compositor/tree/a19db9011282399785dc18efcfded904627bdcc2). Nell'analisi P21: 141 file Swift, circa 24.000 righe comprese le prove; otto file C, 778 righe. Originale rivolto a macOS, flusso prevalentemente sRGB a 8 bit, formato proprio e limiti cumulativi alle immagini salvate.

Gli otto C hanno compilato senza modifiche con GNU C11 su Linux. C11 rigoroso: sette su otto, per l'uso di M_PI. Nove casi sintetici su 2/12/24 megapixel hanno superato le verifiche. Sul portatile Linux i5-1135G7, a 24 MP: bacchetta circa 108 ms, cura su area 64×64 circa 19 ms, riempimento 64×64 circa 659 ms. Sono mediane di quel banco sintetico: **non qualità fotografica, latenza del pennello o prestazioni della futura app**. Windows, Mac e WASM non sono stati collaudati in quel banco.

Il riempimento richiede circa 16 byte ausiliari per pixel dell'immagine: 384 MB a 24 MP, oltre agli altri dati. Il nome di un file non equivale a uno strumento completo: per esempio livelli tonali non significa gestione del documento a livelli. Risultati e sorgenti riproducibili sono negli artefatti P21 locali, indicati nel registro richieste; non vengono presentati come nuove prove P25.

Recuperare algoritmi utili, attribuzioni MIT e casi di prova. Adattare esplicitamente dimensioni, stride, proprietà dei buffer e precisione. Un algoritmo a 8 bit non deve abbassare di nascosto la precisione di un documento a 16 bit. [Sorgenti e licenza Compositor](https://github.com/robbietilton/Compositor/tree/a19db9011282399785dc18efcfded904627bdcc2).

## Contratto del motore

- **C++/Skia dietro una piccola API C versionata.** Identificativi opachi, funzioni di rilascio esplicite, errori definiti; nessuna eccezione C++ attraversa il confine. Il motore non importa Dart o componenti UI.
- **Documento posseduto dal motore:** pagina, gruppo, raster, tracciato, testo, regolazione; ID stabili per oggetti, maschere e risorse. La UI invia comandi e legge metadati. Rendering e documento hanno responsabilità distinte.
- **Lavori fuori dal thread UI:** importazione, filtri ed export cancellabili; ogni risultato porta revisione e ID del lavoro. Scartare risultati superati. La FFI da sola non rende asincrono un ciclo lungo.
- **Tessere iniziali 256×256**, originali immutabili, copie delle sole tessere cambiate, cache a più risoluzioni. Dichiarare regione invalidata e margini dei filtri. Budget separati per CPU, GPU, cronologia e temporanei; registrare anche il totale fisico.
- **Undo per gesto:** un tratto è una transazione; una trasformazione conserva parametri, non una nuova foto completa. Il recupero dopo crash è un requisito diverso dalla cronologia in RAM.
- **Schermo aggiornato tramite texture o superfici native.** Niente PNG/base64 né copia dell'intera foto per ogni evento della penna. RGBA8 a 24 MP occupa 96 MB: copiarla 60 volte al secondo muove 5,76 GB/s per singola copia. È aritmetica, non un benchmark.

La [FFI Flutter](https://docs.flutter.dev/platform-integration/bind-native-code/) collega le funzioni native. Il collegamento grafico richiede anche adattatori specifici: Windows offre percorsi DXGI/D3D11, Linux OpenGL, Apple CVPixelBuffer, Android SurfaceProducer. Non assumere compatibilità immediata tra il backend Skia scelto e la texture Flutter, né promettere «zero copie». Misurare upload, copie, sincronizzazione e ripristino dopo perdita del dispositivo. [Windows](https://raw.githubusercontent.com/flutter/flutter/stable/engine/src/flutter/shell/platform/common/public/flutter_texture_registrar.h), [Linux](https://api.flutter.dev/linux-embedder/fl__texture__gl_8h_source.html), [Apple](https://api.flutter.dev/macos-embedder/protocol_flutter_texture-p.html), [Android](https://docs.flutter.dev/release/breaking-changes/android-surface-plugins).

Il motore separato lascia aperto un futuro uso web. Una compilazione WASM, i limiti di memoria del browser e un renderer web restano da realizzare e provare; non sono gratuiti.

## File, colore e testo: evitarne la perdita

**Scelgo SQLite come primo contenitore locale da misurare:** manifest versionato, risorse originali, tessere e revisioni transazionali. Non richiede un server né il database di produzione di Immaginia. Scrittura incrementale e recupero dopo interruzioni fanno parte del primo percorso completo. Dimensioni dei blocchi, crescita del file e tempi reali vanno misurati prima di stabilizzare il formato.

Con WAL, non copiare solo il file principale mentre è aperto. Per condivisione usare un'istantanea coerente con la backup API, chiuderla e verificarla. La garanzia dell'app dipende anche da configurazione, filesystem e gestione degli errori: la parola SQLite non basta. [Commit atomico](https://www.sqlite.org/atomiccommit.html), [backup](https://www.sqlite.org/backup.html), [WAL](https://www.sqlite.org/wal.html).

Conservare originali, profili ICC, Unicode, stili e riferimenti ai font. Salvare curve e testo modificabili, non soltanto una loro immagine. Iniziare con PNG 8/16 bit e JPEG, specificando le conversioni. Per dati autorevoli a 16 bit interi, non confondere una cache GPU half-float con la conservazione esatta dei valori originali. Dichiarare alfa, spazio delle fusioni, conversione verso monitor ed export. Skia offre tipi e conversioni; le politiche dell'editor vanno definite. [Tipi pixel](https://api.skia.org/SkColorType_8h.html), [colore](https://skia.org/docs/user/color/).

Testo composto con i moduli Skia necessari e dipendenze dichiarate, senza trasformarlo automaticamente in contorni. Font incorporati soltanto quando redistribuibili. LittleCMS è un candidato per le trasformazioni ICC che richiederanno un percorso dedicato. RAW, PSD, CMYK, prova colore e PDF per stampa avranno una matrice separata di compatibilità. Il backend PDF di Skia non fornisce da solo impaginazione professionale. [Composizione del testo](https://skia.org/docs/dev/design/text_shaper/), [limiti PDF](https://skia.org/docs/user/sample/pdf/).

## Account, lavori e funzioni magiche

| Richiesta di Marco | Scelta | Lavoro ancora necessario |
|---|---|---|
| Stesso account | Riutilizzare identità Immaginia, login nel browser di sistema, OAuth/PKCE; token nel deposito sicuro del sistema | Adeguare redirect, permessi e API per il client desktop; niente segreto del client dentro l'app |
| Lavori condivisi | Anteprima più sorgente modificabile, risorse incluse, istantanea coerente | Versioni, conflitti e conversioni tra il nuovo documento e Fabric; non promettere ogni livello modificabile in entrambi subito |
| Parti magiche | Algoritmi locali offline; AI remota tramite account e quote di Immaginia | Riutilizzare servizi esistenti dove possibile; verificare licenze dei pesi e costi prima di distribuirli |

Queste sono decisioni di integrazione, **non funzioni già collegate**. Nel codice Immaginia `09b20a3e` esistono parti OAuth, strumenti raster e AI da riusare; le API di progetto non costituiscono già una sincronizzazione completa per il desktop. Le 36 lingue sono dati recuperabili, ma componenti React e flussi server non diventano automaticamente widget Dart offline.

Aprire, modificare e salvare file locali non deve richiedere login. Account serve per servizi condivisi; rete e consumo AI devono essere riconoscibili. Prima distribuzione: una finestra con schede, non pannelli staccabili e finestre multiple. Aspetto sobrio secondo [brief di casa](../07-brief-design.md): angoli 10–14 px, gerarchie chiare, pochi elementi insistenti.

## Correzioni all'analisi iniziale di Claude

- Il lavoro locale evita il costo cloud per ogni pennellata, **non** i costi di sviluppo, assistenza, distribuzione e aggiornamento. Firma, store e manutenzione non sono tutti gesti una tantum.
- Flutter non garantisce automaticamente assenza di copie, precisione del colore o penna completa. Nei percorsi Windows/Linux esaminati, pressione e rotazione compaiono; l'inclinazione richiede una verifica concreta. La proprietà nell'API Dart non prova che il sistema la alimenti.
- Le prestazioni non si decidono dal nome della scocca. Tauri può eseguire il motore nativo. Un confronto serio misura lo stesso gesto, documento e hardware.
- La somma «20 livelli da 24 MP entro 100 ms» non sostituisce una misura dell'interazione: contano area visibile, invalidazioni, memoria e latenza fino alla presentazione.
- La versione Flutter locale rilevata è 3.41.2, mentre la documentazione consultata riporta 3.47.2. Congelare l'SDK del progetto e provarlo; niente aggiornamento globale implicito.

## Licenze e costo di mantenimento

Compositor è MIT; Skia usa BSD a tre clausole; Flutter usa BSD a tre clausole. Queste licenze consentono impiego commerciale rispettandone le condizioni. Il controllo sul prodotto finale deve comprendere moduli, codec, font, icone, pesi AI e relative attribuzioni: non abbiamo ancora un pacchetto finale da certificare. Qt non vieta il commercio, ma richiede scegliere e rispettare le condizioni dei moduli effettivi. [Licenza Skia](https://skia.googlesource.com/skia/+/refs/heads/main/LICENSE), [Flutter](https://github.com/flutter/flutter/blob/master/LICENSE), [Qt](https://doc.qt.io/qt-6/licensing.html).

Il costo architetturale accettato è una seconda catena di sviluppo Dart/C++, più adattatori di piattaforma. La si tiene sostenibile con un nucleo condiviso, pochi moduli, incarichi piccoli e verifiche indipendenti. Non fissiamo mesi o costo in token senza misurare almeno le prime consegne. Il PC Windows rilevato, Ryzen 9 e circa 128 GB di RAM, non è un portatile medio: i suoi risultati non diventano la promessa agli utenti.

## Ordine esecutivo

1. **FOTO-000:** inventario, banco, versioni, prove e lacune. Nessun editor da costruire in questa lettera.
2. **FOTO-001:** foto 24 MP, livello pennello, pan/zoom, vero collegamento grafico e input su Windows/Linux; quindi Mac. Sonda mobile minima prima di ampliare l'interfaccia.
3. **FOTO-002:** maschera, curva, testo, undo, salvataggio/riapertura offline, PNG16 e prove di interruzione.
4. Solo dopo accettazione: strumenti fotografici completi, integrazioni account/AI, distribuzione; vettori e impaginazione per tranche distinte.

Una piattaforma senza prova resta **non verificata**. Se fallisce FOTO-001, separare causa nel motore, ponte o driver. Provare un presenter Tauri minimo soltanto se il problema è nel collegamento Flutter; non costruire due app intere. Non attendere un motore enorme «finito» prima di provare lo schermo.

Esecuzione: [incarico FOTO-000](IMMAGINIA-FOTO-INCARICO-000.md). Controllo e risparmio token: [protocollo degli esecutori](IMMAGINIA-FOTO-PROTOCOLLO-ESECUTORI.md). Questa decisione non modifica prezzi o posizionamento approvato; il [filtro commerciale](PRINCIPIO-COMMERCIALE-MARCO.md) resta il riferimento.

**Aggiornamento P26, 20 settembre sera:** Marco assegna al Cervello anche la [grafica](IMMAGINIA-FOTO-DIREZIONE-GRAFICA.md). Attivato il [monitor Compositor](IMMAGINIA-FOTO-UPSTREAM.md): trovate v1.1–v1.1.3, con testo modificabile, effetti e altre novità. La misura P21 qui sopra resta storica, fissata ad a19db901; il nuovo triage è separato e non cambia la scelta tecnica.
