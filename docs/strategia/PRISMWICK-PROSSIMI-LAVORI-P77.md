# PrismWick: prossimi lavori — P77

26 settembre 2026. P76 era il confronto con la concorrenza; P77 rende leggibile la scaletta già presente nel cantiere. Non cambia gli incarichi in corso e non assegna numeri P futuri.

Fonti: [cantiere verificato](https://github.com/MarcoDeliaBot/immaginia-foto/blob/fd34cd0079c51c06a6778715e103604534bf45d7/CANTIERE.md), [roadmap](https://github.com/MarcoDeliaBot/immaginia-foto/blob/fd34cd0079c51c06a6778715e103604534bf45d7/ROADMAP.md). Le novità upstream del 26/9 sono anche nella roadmap locale, ancora non pubblicate: non cambiano la priorità della prima alpha.

```mermaid
flowchart TD
    A["1 · ORA: Apri foto e zoom<br/>GLM: pagina P75 · Cervello: verifica"]
    B["2 · Esporta PNG e riapri il file<br/>Da collegare e verificare"]
    C["3 · Pacchetto Windows e prova completa<br/>Cervello: collaudo reale"]
    D["PRIMA ALPHA DA PROVARE"]
    E["4 · Pennello e Annulla<br/>Poi livelli e progetto salvabile"]
    F["5 · Beta con strumenti utili<br/>Ritocco, testo, forme e più formati"]
    A --> B --> C --> D --> E --> F
```

## Responsabili e condizioni

- GLM è il produttore principale. Ora ha ALPHA-APRI-P75: riunire i componenti già qualificati. Una lettera assegnata non dimostra che la consegna sia pronta.
- Claude e Cervello curano in parallelo i temi e la grafica (ALPHA-TEMA-P70). Claude interviene sui nodi tecnici soltanto quando GLM non li risolve.
- Il Cervello revisiona, integra, chiude i residui FOTO-001-C/D04 pertinenti e verifica il percorso reale Apri → pan/zoom → esporta → riapri. Prima della confezione vanno risolti i prerequisiti Windows del plugin.
- La prima alpha ha perimetro ristretto: ingresso PNG RGBA8 supportato; JPEG e altri PNG richiedono ampliamento esplicito. Esportare deve conservare il master: l'anteprima non sostituisce l'originale.
- Dopo l'alpha: completare FOTO-001 (pennello/annulla e misure), poi FOTO-002 (documento, livelli, maschere, testo, salvataggio e riapertura). La riga beta sintetizza queste tranche; i criteri e gli incarichi dettagliati restano da fissare sulle consegne reali.
- Account, lavori condivisi, parti magiche e macOS/Linux/mobile sono in roadmap. L'ordine interno successivo alla prima alpha non è un calendario già garantito; ogni piattaforma e integrazione richiede prove proprie.
- Nessuna data o percentuale inventata. Il primo traguardo è una alpha Windows utilizzabile da Marco; una beta più completa viene dopo. In P77 nessuna build, collaudo prodotto o nuova funzione implementata.
