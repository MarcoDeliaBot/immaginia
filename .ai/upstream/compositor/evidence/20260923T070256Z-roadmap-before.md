# Roadmap di PrismWick

23 settembre 2026 · P41/P42/P44/P46 · decisioni e grafica: Cervello; implementazione: incarichi limitati a GLM/ZCode o Fable.

**PrismWick** è il nome confermato da Marco. La repository e la cartella tecnica restano `immaginia-foto`.
Un programma installabile, offline, nell'ecosistema Immaginia: foto, forme e testo, account/lavori condivisi e funzioni magiche attraverso contratti propri. Architettura nel [contratto prodotto](docs/CONTRATTO-PRODOTTO.md).

## Ordine del lavoro

| Voce | Risultato | Stato e condizione per avanzare |
|---|---|---|
| FOTO-000 | Fixture e prove indipendenti | Accettato, PR1 integrata |
| FOTO-001-A | Finestra Flutter e sonda C++ | Accettato, PR2 integrata |
| FOTO-001-B | Skia CPU e ritagli 24 MP | Accettato, PR3 integrata con cure del Cervello |
| FOTO-001-C | Ritagli del motore nella finestra, worker e risorse | R1 verificata P44: cure valide conservate, residui pagina/pacchetto/comandi/prove; [R2-DIAGNOSI breve P46](docs/incarichi/FOTO-001-C-R2-DIAGNOSI.md): sola lettura/piano, 30 minuti, zero build/test/GUI; PR4 in bozza, nessun D |
| FOTO-001 restante | Pan/zoom, pennello, memoria e misure di presentazione | Dopo accettazione del ponte C; prossima lettera decisa dal Cervello, non avvio automatico |
| FOTO-002 | Documento comune: maschera, curva, testo, undo e file riaperto | Dopo verifica della prova verticale FOTO-001; originali e precisione preservati |
| Integrazione Immaginia | Account, condivisione dei lavori, magia locale e servizi AI | Contratti/API e limiti espliciti; il lavoro locale continua senza account |
| Piattaforme | Windows, macOS/Linux, poi mobile | Ogni piattaforma vuole build, interazione e prove proprie; nessuna equivalenza presunta |

## Novità esterne che devono diventare decisioni concrete

Una novità importante va studiata nel codice e collegata qui a una voce, anche se rinviata. Ogni voce mantiene fonte/revisione, utilità, priorità, limiti, prove e condizione di ripresa. Una segnalazione non chiude il lavoro. Integrazione = nostro SHA e verifica indipendente, non annuncio upstream.

Compositor: lettura fino a [609dbeae](https://github.com/robbietilton/Compositor/commit/609dbeae2ef68ef4fc82d67e4981a49852eb6e13), release1.2.2, il22/9. Nell'ultimo intervallo:49commit letti, 74decisioni cumulative nel monitor. **Nessun modulo integrato in PrismWick da questi aggiornamenti.** Nessuna nuova build o prova runtime di Compositor durante il monitor.

Priorità: P1 = prima di consegnare l'area interessata; P2 = dopo le dipendenze indicate; P3 = progetto successivo. Non cambiano l'incarico in corso.

| ID | Novità e origine | Decisione/priorità | Prossimo passo e prova necessaria |
|---|---|---|---|
| PW-U01 | [Persistenza effetti6230e41](https://github.com/robbietilton/Compositor/commit/6230e417cdddf05bb6df698055efcf968429fdb4), [opacità gruppid9b3f9e](https://github.com/robbietilton/Compositor/commit/d9b3f9edc265dca1bb361818126e9fca1c85d417), duplicazione gruppi9f49d67 | Da adattare, P1 del formato/livelli | FOTO-002: sessione→file→nuova sessione, effetti/visibilità/ID/maschere intatti; distinguere gruppi isolati e pass-through. Nel codice upstream le cure sono presenti, non collaudate qui |
| PW-U02 | [Dodge/Burn sRGB121a15f](https://github.com/robbietilton/Compositor/commit/121a15f08b2d0dedd143512cda079f8846d08339), [alfa Levels f6a74c9](https://github.com/robbietilton/Compositor/commit/f6a74c974a2fc054cb501c6b075be99ccecea74c) | Da adattare, P1 degli adattatori colore | Un solo responsabile della premoltiplicazione; golden sRGB indipendenti con alfa0/64/128/255. Nessuna conversione silenziosa del master16bit |
| PW-U03 | [Black & White e Color Balance0d31ccb](https://github.com/robbietilton/Compositor/commit/0d31ccb7fc1bf5e1e4055fdc9528ccc6fc18e7da), Invert live | Da valutare, P2 dopo ponte e contratto regolazioni | Due nuove funzioni C candidate. Banco con stride/padding, estremi/NaN, alfa e luminosità: il clipping può alterarla nonostante l'opzione. Portare anche le guardie del chiamante Swift; non copiare solo C |
| PW-U04 | [Import Photoshopac5aa88](https://github.com/robbietilton/Compositor/commit/ac5aa881ced3711acca2becfa3cdb0108c0884f2), guardiefeedc26/f833288 e UI | Da adattare come riferimento, P2 dopo documento comune | Prima corpus PSD indipendente: ICC, livelli/composito, maschere spostate, gruppi e overflow. Il donatore è RGB8/raw+PackBits; non è export PSD né compatibilità Photoshop completa. Import incompleto e colori alterati da prevenire |
| PW-U05 | [Sviluppo RAW0555d62](https://github.com/robbietilton/Compositor/commit/0555d62f7670717fd448852f4292e4c8c1dece96) | Rinviato, P3 | Riprendere con backend multipiattaforma e contratto master+ricetta+precisione. Il percorso Apple esce RGBA8 sRGB e non conserva il RAW modificabile nel progetto: non soddisfa da solo PrismWick |
| PW-U06 | [Outer Glowf11017a](https://github.com/robbietilton/Compositor/commit/f11017aa5e30dbadef8be82bf020be8c89986239), cache effetti dbe82b0 | Rinviato, P2 del motore effetti | Raggio coerente tra anteprima/export, margini e memoria a tessere. La preview upstream non scala outerGlow.size; servono roundtrip completo e backend realmente distinti nelle prove |
| PW-U07 | [Dieci fusioni09a65db](https://github.com/robbietilton/Compositor/commit/09a65dbff5a9b3da666da467bea187537fbb1b9a), Soft Light e521ca0 | Rinviato, P2 del compositing livelli | Golden per tutti i modi, spazio/alfa/ordine operandi e politica di errore. Evitare fallback Normal nascosto; CoreImage va adattato a Skia, non diventa portabile con il nome del filtro |
| PW-U08 | Testo modificabile/reattivo e linee: [cdd8eb6](https://github.com/robbietilton/Compositor/commit/cdd8eb6a075e0c746cce551365d1e8a03ef7e9a0),827847c | Da adattare, P2 in FOTO-002 | Preservare Unicode/font/testo sorgente e riaprire modificabile; misurare digitazione e apertura font. Menu e grafica decisi dal Cervello |
| PW-U09 | Selezioni morbide2e8ebd7, Object e5dbbca/8ccfcf0/3c322c7/8c5fade | Da adattare, P2 dopo maschere | Semantica selezione/feather/annulla e contorni provati. Apple Vision non copre Windows/Linux: scegliere backend quando entra in incarico, dichiarando locale o remoto |
| PW-U10 | Guide/righelli/grigliae3a474a e preferenze392b34f | Da adattare, P2 dopo pan/zoom | Uno stato Snap coerente per movimento/guide/crop; upstream ne ha due. Coordinate documento, persistenza e DPR provati; controlli disegnati dal Cervello |
| PW-U11 | [Stabilizzazione pennello8b0215e](https://github.com/robbietilton/Compositor/commit/8b0215e52150453d790c31ecb87e88f50037612a), scorrimento centrale30a8694, AutoSelect691bfd4 | Da adattare, P2 nel restante FOTO-001 | Provare penna/mouse/zoom, segmento finale e latenza reale; stack/gruppi/trasparenza per AutoSelect. Nessuna promessa di prestazioni basata sul solo codice |
| PW-U12 | Test riallineatia642165/7c4512a/5a34538/7111885, focus SelectAll90ee29f | Da adattare, P1 della funzione interessata | Test sul comando reale; positivi, negativi e focus osservato. Un'asserzione aggiornata o una release pubblicata non certificano l'esecuzione. I riferimenti Swift errati sono corretti nel codice upstream |

Le modifiche soltanto a feed, versioni, marchio o merge duplicati restano registrate nel monitor come escluse con motivo. La grafica di Compositor è un riferimento: l'identità di PrismWick e l'accettazione visiva restano al Cervello.

## Registro delle fonti e monitor

| Repository | Ruolo | Stato |
|---|---|---|
| robbietilton/Compositor | Donatore selettivo e riferimento esperienza | Monitor quotidiano esistente, una sola automazione; aggiornamenti significativi collegati a PW-Uxx |
| Altre repo indicate da Marco | Da valutare per utilità e licenza | Aggiungere qui URL, ruolo e revisione alla prima analisi; non inventare sorgenti o attivare esecutori |

Stato operativo locale: `C:/Users/Marco/ZCodeProject/immaginia/.ai/upstream/compositor/state.json`. Distingue SHA osservato, valutato e integrazioni; contiene i dettagli statici e la coda conservata. Ogni futura voce integrata vuole link al nostro commit, prove e limiti. Le voci rinviate vengono riprese quando la dipendenza è pronta o arrivano prove nuove.
