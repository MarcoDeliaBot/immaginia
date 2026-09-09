# LETTERA 334 — La sezione App entra nel registro

Destinatario: **Gemello 1**, in coda dopo la 332.

## Stato reale — voce di puro backlog, MAI misurata, titolo ambiguo con due letture possibili

Nessuna misura precedente. Due letture, **nessuna confermata**:
- **(a)** il prodotto ha una sezione «App»/Hub di terze parti (vedi voci 246 «censimento delle app» e 269 «app dell'Hub», territorio probabilmente altrui) che non compare in qualche indice/menu/sitemap del prodotto e va collegata;
- **(b)** «registro» qui significa il registro del Cantiere, e la voce chiede solo di tracciare meglio lo stato della sezione App — in tal caso NON è una lettera per un esecutore, è lavoro del Cervello.

Il passo 1 decide quale delle due è quella giusta, prima di scrivere qualunque riga.

## Cosa chiedo

1. **Passo 1, obbligatorio, prima di scrivere codice**: cerca nel codice una sezione/rotta «App» o «Hub» (grep «app-hub», «/app», componenti con «App» nel nome). Verifica se è raggiungibile da qualche menu/navigazione o è orfana (esiste ma non è linkata da nessuna parte).
2. **Se orfana** (esiste ma non raggiungibile): quella è la lettura (a) — procedi al punto 3.
3. **Se non trovi NESSUNA sezione App nel codice del prodotto**: fermati, la voce è probabilmente la lettura (b) e non è compito tuo — dichiaralo e basta, non costruire una sezione da zero, non inventare un collegamento verso il nulla.
4. Se lettura (a) confermata: aggiungi SOLO il collegamento mancante (menu/navigazione/sitemap) verso la sezione App esistente — non costruire una nuova sezione, non modificarne il contenuto.

## Nota di territorio

Possibile parentela con le voci 246 (censimento app) e 269 (roadmap Hub) — territorio probabilmente diverso/non assegnato a te. Verifica sovrapposizione concreta prima di toccare qualunque file di quell'area.

## Territorio — tocca SOLO

- Il punto di navigazione/collegamento verso la sezione App, SOLO se il passo 1 confirma che esiste già

## Non toccare

- Il contenuto/funzionalità della sezione App stessa — questa lettera è solo sulla sua raggiungibilità, non sul suo contenuto
- Qualunque file di territorio 246/269 oltre al punto di collegamento

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se al passo 1 risulta la lettura (b) (nessuna sezione App reale nel prodotto): fermati subito, dichiara, non costruire nulla — riporta al Cervello.
- Se emerge sovrapposizione concreta con territorio 246/269 non fuso: fermati, dichiara, non procedere in parallelo.

## Ricevuta attesa

- Quale lettura hai confermato e come (comando + risultato esatto).
- Se lettura (a): diff completo, screenshot del nuovo collegamento.
- Se lettura (b): solo la dichiarazione, nessun codice.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link o riferimento alla Pull Request aperta (se applicabile).
