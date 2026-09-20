# FOTO-000 — preparare un banco che dica la verità

20 settembre 2026 · P25 · Cervello: Codex · esecutore previsto: GLM in ZCode.

**Pronto da assegnare; non ancora inviato a un esecutore collegato.** Fable 5.1 può ricevere un dubbio specifico dal Cervello. Questa lettera autorizza preparazione e misure del banco, non l'editor completo.

## Scopo e territorio

Consegnare un rapporto riproducibile per iniziare FOTO-001 senza scoprire dopo che manca un Mac, la penna o il compilatore. Leggere la [decisione](IMMAGINIA-FOTO-DECISIONE-TECNICA.md) e il [protocollo](IMMAGINIA-FOTO-PROTOCOLLO-ESECUTORI.md).

Base del prodotto web studiato: `09b20a3e78867f893186432c41bf585f28cb40e9`. È un riferimento storico, non l'ordine di sovrascrivere un checkout più recente. All'avvio registrare branch, HEAD e stato effettivi. Il nuovo prodotto avrà un repository separato; nome e posizione operativa vengono fissati nel contratto di FOTO-001 dal Cervello.

Per FOTO-000 scrivere soltanto in `work/immaginia-foto/FOTO-000/` nel checkout di lavoro assegnato e nel proprio checkpoint `.ai/handoff/`. Sorgenti, manifest delle dipendenze e configurazione produttiva di Immaginia sono fuori territorio. Nessuna installazione globale, accesso a segreti o servizio AI a pagamento.

## Consegna richiesta

1. `ambiente.json`: OS, CPU/GPU/RAM, driver, risoluzione e frequenza display; versioni e percorsi di Flutter/Dart, compilatore C++, CMake/Ninja e strumenti di piattaforma realmente disponibili. Distinguere installato, eseguibile, assente. Annotare Flutter locale 3.41.2 se confermato; la documentazione 3.47.2 non lo aggiorna da sola.
2. `piattaforme.md`: Windows, Linux, Mac, Android, iOS; per ciascuno macchina/dispositivo raggiungibile, prova possibile, lacuna. Penna reale: modello, driver e canali misurabili. Non inferire inclinazione dalla sola presenza della proprietà Dart.
3. `fixture-manifest.json`: foto 6000×4000 con riuso consentito, gradiente PNG16 con ICC, font redistribuibile e documento atteso. Percorsi, licenze e hash SHA-256. Per il primo banco bastano anche fixture sintetiche, chiaramente etichettate: non dimostrano qualità di ritocco fotografico.
4. `piano-banco.md`: comandi proposti, strumenti di misura, acquisizione dei log e punti osservabili. Specificare come distinguere evento input, lavoro motore, submit GPU e fotogramma presentato. Se manca una misura della presentazione, scrivere «manca», senza sostituirla con il tempo di submit.
5. `RICEVUTA.md`, entro 200 parole, con base/head quando esiste un commit, comandi eseguiti, esiti, file prodotti e lacune. Dati grezzi separati; nessun risultato futuro scritto al passato.

Il Cervello verifica l'inventario e congela versioni e banco prima di FOTO-001. Hardware mancante non impedisce di consegnare un inventario onesto; impedisce di certificare quella piattaforma.

## Criteri già fissati per la prova successiva

Sono **obiettivi di accettazione**, non misure ottenute. Il riferimento deve essere un portatile rappresentativo; il desktop di Marco può servire allo sviluppo, non da sola base delle promesse. Congelare macchina, driver, build release, viewport del documento 1920×1080 pixel fisici e display 60 Hz. Registrare dimensioni logiche, DPR e scalatura OS: un Mac Retina non deve renderizzare quattro volte i pixel del confronto. Tre corse calde e una fredda, risultati separati.

| Area | FOTO-001: criterio |
|---|---|
| Percorso reale | Aprire foto 24 MP, aggiungere livello trasparente, dipingere, pan/zoom. Documento e buffer nel motore C++/Skia, UI Flutter. Nessuna foto completa in PNG/base64 per ogni evento. |
| Interazione, 30 secondi | p95 lavoro motore per aggiornamento ≤8 ms; p95 intervallo tra fotogrammi presentati ≤20 ms; p95 input software→presentazione ≤50 ms. Riportare anche p99 e fotogrammi persi. Ogni corsa deve rispettare i limiti. |
| Penna | Su hardware vero, pressione realmente variabile al cambiare della forza e coordinate coerenti attraverso zoom/pan. Registrare timestamp e inclinazione; un canale assente o costante per default non conta come sensore funzionante. Inclinazione non verificata/assente resta una lacuna dichiarata, non «penna completa». Nessun salto o perdita dell'ultimo campione del tratto. Coalescenza deliberata dichiarata. La misura fisica penna→schermo richiede acquisizione esterna adeguata; non coincide con la latenza software. |
| Trasferimenti | Con pennello 64 px a zoom100%, log di tessere e byte trasferiti. Nessun upload dell'intera foto o di livelli invariati per ogni evento. Ricomporre il viewport con texture già residenti è diverso da ricaricare il documento. |
| Memoria | Cache tessere CPU256 MiB/GPU256 MiB per la fixture; decode, cronologia e temporanei conteggiati a parte. Forzare espulsione/rilettura: risultato invariato. Dieci cicli apertura/chiusura: zero handle di documento/texture residui dopo chiusura e plateau dei consumi dopo riscaldamento. Registrare RSS e GPU, non chiamare 512 MiB il totale. |
| Sistemi | Stesso core e caso su Windows, Linux e Mac. Se ne manca uno, risultato parziale dichiarato. Prima di strumenti estesi, sonda minima texture/input e sospensione su Android e iOS. |

Le misure con penna e quelle riproducibili con input registrato sono complementari. Indicare errori e granularità del cronometro. Una baseline instabile viene diagnosticata dal Cervello: l'esecutore non allarga la tolleranza da solo.

FOTO-002 avrà un contratto separato: un gruppo, fusione normale, maschera, curva Bézier, testo modificabile; 100 operazioni miste con undo/redo verificato sui dati; salvataggio e riapertura offline; almeno 20 interruzioni mirate del salvataggio, con revisione vecchia confermata o nuova intera, mai mista. PNG16 di identità senza trasformazioni deve conservare esattamente valori e profilo previsti. I confronti di rendering antialias e colore avranno fixture e tolleranze fissate prima dell'implementazione.

Test nativi appropriati: sanitizzatori per memoria/comportamento indefinito, dimensioni errate, overflow e file danneggiati. Nessuna nuova funzione viene accettata soltanto perché compila.

## Arresti e seguito

Fermare il pezzo dipendente e riportare fatti se la premessa è falsa, servono file vietati, una capacità dichiarata manca o non si riesce a misurare un criterio. Non inventare un passaggio riuscito per completare la tabella. Dopo una correzione che ripete lo stesso errore interviene il Cervello.

FOTO-000 passa con inventario verificabile, fixture riproducibili e lacune esplicite. **Non può attestare prestazioni della futura applicazione.** Il Cervello emette FOTO-001 con repository, base SHA, territorio, versioni e fixture congelati. Il presente incarico non avvia automaticamente altri agenti o strumenti esterni.
