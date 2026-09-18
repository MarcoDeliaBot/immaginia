# LETTERA 419 — LE PAGINE MODELLO IN CINQUE LINGUE, COL BIGLIETTO DI TRASLOCO (voce 73)
**Superfici · ramo `gemello1/419-modelli-cinque-lingue` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
L'ARRESTO 73 (`docs/ARRESTO-73-MODELLI.md`, 14/9) misurò: l'albero `/modelli` è **senza prefisso di lingua** — indice (1) + categorie (4) + template (28 a build, ~82 in produzione col banco, tetto 500) e ogni URL che nasce oggi nascerà due volte. Bloccava su tre decisioni. **Marco ha deciso il 18/9**:
- **5 lingue**: italiano + inglese + spagnolo + francese + tedesco.
- **Biglietto di trasloco: SÌ** — le URL vecchie (senza prefisso) rispondono **301** verso la nuova casa, per sempre. Chi arriva da Google non tocca un 404.
- **Catalogo UNITO**: un solo albero di modelli; le 5 lingue sono superfici dello stesso catalogo, NON cinque cataloghi da riempire.

## COSA C'È OGGI
Misurato nell'ARRESTO 73: i tre strati dell'albero con le loro generazioni; 310 URL in sitemap oggi, 33 dell'albero modelli. Il routing di lingua del sito ha già la sua strada (`docs/MISURA-173-183-routing-lingua.md` e le superfici che già prendono il prefisso): **PASSO 0** — leggi come le pagine già-prefissate risolvono la lingua e segui ESATTAMENTE quel modello (niente macchino nuovo).

## COSA DEVI FARE
1. **Le cinque superfici**: l'albero `/modelli` diventa raggiunto sotto i cinque prefissi (it compreso o escluso secondo ciò che già fa il routing di casa — misura e segui). Il contenuto del catalogo è UNO: titolo/nome modello restano quelli del catalogo (i nomi piani non si traducevano nemmeno prima); si traducono le SCHELETTRE dell'interfaccia (etichette, titoli di sezione, CTA, descrizioni di categoria) con chiavi i18n ×5 sole lingue in questa lettera.
2. **Il biglietto di trasloco**: ogni URL vecchia dell'albero risponde **301** alla sua nuova forma (verso la lingua del negozatore, o it di ripiego — dichiara la scelta). Redirect a livello di rotta/middleware di casa, non lista a mano di 500 URL: la regola è strutturale.
3. **Sitemap**: solo le URL nuove (canoniche), con `hreflang` fra le 5 dove il pattern di casa lo prevede (PASSO 0 lo dice); le vecchie escono dalla sitemap.
4. **Prove**: 301 di un indice, di una categoria e di un template vecchi; 200 delle cinque forme nuove; il conteggio sitemap cresce ×5 solo per l'albero (le altre pagine intatte); l'inglese di una pagina categoria non è l'italiano riciclato (chiave per chiave).
5. **Conto della spesa statico**: quante pagine statiche in più a build (l'ARRESTO 73 temeva il build: misuralo PRIMA, dichiaralo in ricevuta; se il tempo di build esplode, è l'arresto).

## TERRITORIO — puoi toccare SOLO
L'albero `/modelli` e i suoi componenti · il redirect strutturale · `sitemap.ts` (solo la parte modelli) · le chiavi i18n nuove per le 5 lingue · le prove.

## DIVIETI SPECIFICI
- **Il catalogo dati non si tocca**: niente colonne di traduzione nel database, niente per-lingua nel deposito. Le traduzioni vivono nelle chiavi i18n come in casa.
- Non toccare le altre sezioni del sito: il prefisso lingua per tutte le pagine è un altro cantiere (voce 173/183).
- Le 36 lingue del resto del sito NON si toccano.

## CONDIZIONI DI ARRESTO
- Se il build statico ×5 supera i tetti del budget build (il cancellino `test:budgets`/build dice il numero) → fermati col numero in mano: si passerà a ISR selettivo, decisione di Marco.

## RICEVUTA
PASSO 0 (il modello di routing seguito, file:riga), la mappa vecchio→nuovo con i codici 301 provati, il conto build prima/dopo, il conto chiavi ×5, l'esito sitemap.
