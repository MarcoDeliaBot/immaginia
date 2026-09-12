// Chiavi di serializzazione del canvas (toJSON/toObject), estratte da
// editor/types.ts perche sono l UNICO pezzo runtime dei tipi che serve EAGER
// all apertura: use-editor, pages, history, clipboard e gli exporter le usano
// subito. Tenerle in un modulo PURO (nessun import) le lascia nel chunk contato
// editor-open senza trascinarci dietro i cataloghi dei pannelli (fonts/filters/
// colors), che invece viaggiano coi loro pannelli differiti.
//
// Ordine e valori IDENTICI a prima: la chiave viaggia dentro ogni progetto
// salvato, cambiarne uno significherebbe perdere pezzi al reload.

export const JSON_KEYS = [
  // Identità stabile per command layer, AI e futuro MCP. Viene assegnata
  // automaticamente anche ai vecchi progetti al primo caricamento.
  "objectId",
  "campaignBinding",
  "workflowData",
  "immaginiaPro", // voce 293: il contenuto Pro resta Pro (tranche 0)
  "name",
  // VOCE 311 (incarico 239): da quale forma del catalogo nasce l'oggetto.
  // Il francobollo dentellato se lo rilegge a fine gesto per ricomporsi
  // (denti legati al lato corto): senza questa chiave, riaperto il progetto
  // l'allungato tornerebbe stirato.
  "catalogId",
  "gradientAngle",
  "selectable",
  "hasControls",
  "linkData",
  "linkPageId",
  "altText",
  "editable",
  "extensionType",
  "extension",
  "locked",
  "filterName",
  "adjust",
  "textEffect",
  "effectBaseFill",
  "curve",
  // La FORMA della deformazione (voce 62, 8/8). `curve` da sola dice solo
  // «quanto»: senza questa chiave un testo a onda riaperto domani tornerebbe
  // un arco, cioè il lavoro cambiato senza un errore che lo dica. Assente
  // vale «arco», che è come si comportava il #57.
  "textShape",
  // Il motivo dentro le lettere (voce 62, 8/8). Si salva il NOME, non
  // l'immagine: un `Pattern` serializzato porterebbe la texture in chiaro
  // dentro ogni progetto. Si ridisegna all'apertura.
  "textTexture",
  // La deformazione del disegno (mesh, voce 62). Come le altre due: si salva
  // il NOME, e la deformazione si rifà al rendering.
  "textMesh",
  // La larghezza del riquadro PRIMA che la forma lo allargasse (voce 189).
  // ⚠️ Senza questa chiave il ritorno indietro funzionerebbe solo finché non
  // si salva: riaperto il progetto, la memoria sarebbe persa e togliere la
  // forma lascerebbe il riquadro largo — cioè il difetto tornerebbe, ma solo
  // il giorno dopo, che è il modo peggiore in cui può tornare.
  "textWidthBeforeShape",
  "label",
  // Abbinamenti tipografici #138: i due testi restano indipendenti, ma la
  // provenienza permette di riconoscere titolo e corpo dopo riapertura/undo.
  "fontPairingId",
  "fontPairingRole",
  // Grafici #139: conservare la fonte evita di trasformare i dati in soli
  // rettangoli/tracciati impossibili da ricostruire dopo salvataggio e undo.
  "chartType",
  "chartData",
  // Come si VEDE il grafico (#139, 2ª tranche): assi, legenda, etichette,
  // titoli e colori. Senza questa chiave un grafico riaperto tornerebbe alla
  // vista predefinita — legenda riaccesa, colori del Brand Kit persi — e
  // nessun errore lo direbbe. Assente vale «tutto acceso», cioè come si
  // comportavano i grafici prima che questa chiave esistesse.
  "chartOptions",
  "frameName",
  // Tabelle (voce 154, 25/8): il MODELLO — colonne, righe, celle, unioni.
  // I rettangoli e i testi li serializza Fabric da solo; senza questa chiave
  // la tabella riaperta si VEDE uguale ma smette di essere un dato: niente
  // più celle, unioni o import CSV, e nessun errore a dirlo. Misurato il 25/8
  // sulla prova e2e: al primo undo il modello spariva in silenzio.
  "tabella",
  // Connettori dei diagrammi (25/7): senza questa chiave, dopo un salvataggio
  // il legame fra le due caselle si perderebbe e la linea tornerebbe un
  // disegno qualunque, che non segue più nulla.
  "connector",
  // Barcode artistico (2/8): senza questa chiave, dopo un salvataggio il codice
  // resterebbe un disegno qualunque — riaprendo il progetto non si potrebbe piu'
  // modificare il valore, ne' il formato, ne' la sagoma. E' la differenza fra
  // «un barcode» e «l'immagine di un barcode».
  "barcodeConfig",
  // Cornici porta-immagine (#76)
  "isFrame",
  "frameId",
  "frameImageSrc",
  // Voce 187: la cornice vuota mostra il segnaposto — il flag viaggia col
  // progetto cosi' al ridimensionamento si rigenera alla misura giusta.
  "framePlaceholder",
  // Dove sta la foto dentro la cornice (26/7): ingrandimento e punto a fuoco.
  // Senza questa chiave, al ricaricamento ogni foto tornerebbe centrata e chi
  // aveva inquadrato un viso ritroverebbe il centro della fotografia — cioè il
  // lavoro perso senza un errore che lo dica.
  "framePlacement",
  // Le misure naturali della foto: servono a rifare i conti dopo un
  // ridimensionamento, e rileggerle dall'immagine costerebbe un caricamento.
  "frameImageSize",
  // Livello di ritocco del timbro clone (26/7): senza questa chiave, riaperto
  // il progetto il ritocco non saprebbe più a quale foto appartiene e
  // smetterebbe di seguirla.
  "retouchOf",
  // Animazioni (27/7, A1): senza questa chiave, riaperto il progetto ogni
  // entrata e ogni uscita sarebbero perse — e non ci sarebbe nessun errore a
  // dirlo, solo un filmato tornato immobile.
  "anim",
  // Maschere sui livelli (26/7, B1). `clipPath` lo serializza Fabric da solo,
  // ma NON `absolutePositioned`: senza, alla riapertura la maschera tornerebbe
  // relativa al centro del livello e si ritroverebbe da tutt'altra parte.
  "absolutePositioned",
  "inverted",
  "maskEditing",
  "maskInverted",
  "isMaskShape",
  "maskOwnerId",
  // Testo dentro le forme (Marco 19/7)
  "labelAnchor",
  "attachedTo",
  "labelOffset",
  // Il corpo a cui la scritta TORNA quando la casella si riallarga (voce 43,
  // 13/8). Senza questa chiave, un progetto riaperto avrebbe come punto di
  // partenza il corpo rimpicciolito: la scritta non tornerebbe mai grande
  // com'era, e nessun errore lo direbbe.
  "baseFontSize",
  // Il corpo che l'adattamento ha TROVATO (voce 43, 15/8). Non è lo stesso di
  // `baseFontSize`: quello è il tetto che l'utente ha scelto, questo è dove la
  // ricerca si è fermata perché più grande non ci stava. Senza questa chiave un
  // progetto riaperto confonde i due in uno solo, e la prima modifica dopo la
  // riapertura riscrive la scelta dell'utente.
  "fitFontSize",
  // Quale forma del catalogo è (voce 43): decide quanta parte della forma è
  // scrivibile. Senza, un rombo riaperto tornerebbe a comportarsi come un
  // rettangolo e il testo uscirebbe dagli spigoli.
  "diagramShape",
  // Angoli arrotondati delle forme (Marco 19/7)
  "shapeRoundPct",
  "rx",
  "ry",
  // Effetti immagine V2 (Marco 19/7)
  "fx",
  // Foto-sfondo pagina ([A5]): marca l'immagine di sfondo così una nuova
  // scelta sostituisce la precedente e sopravvive al salvataggio.
  "isPageBackground",
  // L'oggetto resta modificabile ma può essere escluso dagli export finali.
  "showInExport",
  // Filigrana creativa volontaria: normale nel design oppure visibile soltanto
  // durante l'export. Non è mai la filigrana commerciale del piano gratuito.
  "isWatermark",
  "watermarkMode",
  "watermarkKind",
];
