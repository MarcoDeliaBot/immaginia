# Audit HyCanvas, Presenton e Immaginia — divario reale dell'editor

Aggiornato: **14 agosto 2026**

## Risposta breve

Sì, ci sono molti lavori da registrare e realizzare. Però non è vero che
Immaginia sia priva di tutto ciò che compare negli screenshot: una parte
consistente esiste già e oggi è semplicemente difficile da scoprire.

La strategia corretta ha due binari:

1. **far emergere bene ciò che possediamo**, senza duplicare motori e cataloghi;
2. **costruire i vuoti reali**, con qualità, provenienza e prove.

## Fonti e limiti

- HyCanvas: sito e guide ufficiali dell'editor e della dashboard.
- Presenton: sito, libreria pubblica, Community, documentazione e repository
  ufficiale.
- Immaginia: sito vivo `/demo`, repository canonico Linux e roadmap corrente.

HyCanvas è pubblicato con **Elastic License 2.0**: viene usato soltanto come
benchmark funzionale. Non vengono copiati codice, asset, template o aspetto.
Presenton è Apache-2.0, ma anche in quel caso il default è implementare una
grammatica Immaginia indipendente; qualunque eventuale riuso futuro deve avere
attribuzione, inventario e prova di compatibilità.

## Matrice del divario

| Famiglia | HyCanvas / Presenton | Immaginia oggi | Verdetto | Lavoro canonico |
|---|---|---|---|---|
| Ingresso e scoperta | Dashboard e pannelli molto visuali, categorie, ricerca e anteprime | Molte funzioni sono sparse; cornici, mosaici, QR e creazione in blocco possono essere nascoste; il foglio vuoto non guida | **Divario alto di UX**, non di motore | **138** |
| Mosaici e cornici | Frame, 2/3/4/6/9 foto e layout editoriali | 8 mosaici, 4 rapporti, spazio regolabile, riempimento multiplo, cornici base/lettere/numeri, pan/zoom/crop | Motore già valido; catalogo e scoperta da ampliare | **138**, poi catalogo 141 |
| Dati e codici | Tabelle; 9 grafici; QR | Tabelle, statistiche, QR, barcode ricco; grafici solo barre/torta/linea | **Mancano 6 grafici** e import/modifica dati migliore | **139** |
| Icone | Catalogo visuale e ricercabile | **12.294 icone** da Tabler, Bootstrap e Material, colorabili e caricate pigramente; la home ne mostra poche e non comunica la quantità | Catalogo presente; UX da rendere evidente | **138** |
| Icone/adesivi animati | Sticker ed elementi animati | 100 sticker statici; animazione degli oggetti esiste, ma non un catalogo di elementi animati | **Mancanza reale** | **140** |
| Testo | Preset, font pairing, anteprime, upload font | Titolo/sottotitolo/corpo, 10 preset, coppie nei temi, ricerca/preferiti/recenti e 155 famiglie curate | Ampliare pairing e aggiungere upload con licenza/storage | estensione **37** + esperienza **138** |
| Template | Catalogo ampio per categorie | 14 incorporati + remoti, tutti modificabili | **Divario molto alto di quantità, qualità e ricerca** | **15**, **33**, **141** |
| Presentazioni | Presenton: 7 stili pubblici, 134 layout, AI e Community | AI→pagine Fabric modificabili, 3 stili, 7 tipi di slide, Brand Kit, PPTX | Base forte; manca un sistema di layout ricco e collaudato | **141**, import **115** |
| Community | Ricerca, Latest/Popular, autori, like, viste, riuso | Gallery/Community e backend social esistono; client perde ricerca, paginazione e autore | Funzione parziale già registrata | **125** |
| Collaborazione | Presenza e modifica condivisa | Link, ruoli, commenti, approvazioni e versioni; niente editing simultaneo | Funzione parziale già registrata | **134** |
| Brand | Kit, temi, controlli e applicazione ai design | Brand Kit, palette e font esistono | Raffinare, non creare un secondo sistema | **141** e lavori Brand esistenti |

## Ordine di esecuzione

1. **138 — Rendere l'editor leggibile e desiderabile.** Accesso in massimo due
   gesti alle capacità già presenti; prima tranche: mosaici e quantità dentro
   Elementi.
2. **139 — Completare dati e grafici.** Sei grafici, CSV/JSON ed editing
   accessibile.
3. **140 — Elementi animati.** Catalogo con provenienza, controlli e export.
4. **141 — Template Studio.** Layout riutilizzabili, catalogo ricco e
   presentazioni robuste.
5. Portare avanti senza duplicarli i lavori **15, 33, 37, 115, 125 e 134**.

## Criteri di qualità non negoziabili

- niente funzione consegnata ma irraggiungibile;
- niente asset senza licenza e provenienza;
- niente template che sia una sola immagine non modificabile;
- niente quantità scritte a mano se possono essere derivate;
- caricamento differito: ampliare il catalogo non gonfia l'apertura editor;
- telefono, tastiera, lettore di schermo e “riduci movimento” sono parte del
  comportamento normale;
- il risultato salvato, riaperto ed esportato deve corrispondere all'anteprima;
- i benchmark servono a fissare una qualità, non a clonare un concorrente.

## Fonti ufficiali

- HyCanvas editor: <https://docs.hycanvas.com/guides/editor/>
- HyCanvas dashboard: <https://docs.hycanvas.com/guides/dashboard/>
- Presenton template library: <https://presenton.ai/explore>
- Presenton Community: <https://presenton.ai/community/presentations>
- Presenton repository: <https://github.com/presenton/presenton>
- Presenton template guide: <https://docs.presenton.ai/help/create-a-template-in-standard-mode>
