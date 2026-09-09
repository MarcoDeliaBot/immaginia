# LETTERA 330 — Catalogo template a categorie di mercato

Destinatario: **Gemello 2**, in coda dopo la 329.

## Stato reale — informale, mai tracciata con una lettera vera (fonte: registro, non riverificata dal Cervello sul ponte in questa sessione)

Il registro dice solo «preso da Gemello 2: ~60 template in ~12 categorie, slot foto in attesa della voce 258» — nessuna lettera formale mai emessa, nessuna misura fresca. La voce 258 (foto dei template dal nostro generatore) è **bloccata su una decisione di Marco** (aspettare la finestra gratuita ZeroGPU o pagare un fornitore deterministico) — non risolta, non è compito tuo scioglierla.

## Cosa chiedo

1. **Passo 0, obbligatorio prima di qualunque riga**: cerca sul ponte un ramo/PR di Gemello 2 che tocchi il catalogo template/categorie di mercato. Se esiste lavoro in corso: misuralo (quanti template, quante categorie, cosa manca) e **continua da lì**, non ripartire da zero.
2. Se non trovi nulla in corso: misura lo stato ATTUALE del catalogo (quanti template esistono oggi, con quali categorie/tag, dove vive il dato — probabile `frames.ts`/`templates.ts` o simile; verifica sovrapposizione con territorio 296/301/302 prima di toccare quei file).
3. Costruisci/completa la struttura a categorie di mercato. Le «~12 categorie» non sono documentate da nessuna parte in questo registro — se non le trovi definite nel codice, **proponi la lista e fermati per conferma di Marco** prima di popolarla tutta; non inventarla a tavolino.
4. **NON toccare gli slot foto**: la voce 258 resta bloccata sulla decisione di Marco. Costruisci la struttura a categorie in modo che i template possano ricevere una foto quando 258 si risolve, senza dipendere dal meccanismo di generazione specifico (placeholder neutro, non un finto slot ZeroGPU).

## Nota di territorio

Stessa area generale (Elementi → Forme/Cornici/Template) delle lettere 296 (filtro Cornici/Collage), 301 (francobollo), 302 (cornici stile Canva) — file probabilmente diversi ma verifica sovrapposizione concreta al passo 1/2 prima di procedere in parallelo su file condivisi.

## Territorio — tocca SOLO

- La struttura dati/categorie del catalogo template
- La UI di navigazione per categoria

## Non toccare

- La generazione/assegnazione delle foto dei template (voce 258, bloccata su decisione di Marco)
- Il meccanismo cornici riempibili (voce 74/302 — altra lettera)

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se al passo 0 trovi lavoro di Gemello 2 non raccontato qui: fermati, dichiara, continua da lì senza duplicare.
- Se le 12 categorie di mercato non sono documentate da nessuna parte: proponi e fermati per conferma prima di costruire tutto il catalogo.
- Se emerge sovrapposizione concreta di file con 296/301/302 non ancora fusi: fermati, dichiara, sequenzia.

## Ricevuta attesa

- Esito del passo 0 (comando usato, cosa hai trovato).
- Elenco categorie reali trovate o proposte, con la risposta di Marco se ti sei fermato per conferma.
- Diff completo.
- Screenshot del catalogo per categoria.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link o riferimento alla Pull Request aperta.
