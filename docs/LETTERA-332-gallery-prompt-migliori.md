# LETTERA 332 — Gallery dei prompt migliori, privata per impostazione predefinita

Destinatario: **Gemello 1**, in coda dopo la 331 (stesso Gemello apposta, non in parallelo — vedi nota territorio).

## Stato reale — voce di puro backlog, MAI misurata

Titolo di backlog puro, nessuna misura precedente. **Ipotesi di lavoro del Cervello, NON confermata**: una galleria che raccoglie i prompt/risultati «migliori» generati, visibile SOLO al proprietario per default (non pubblica automaticamente). Il criterio di «migliore» non è definito da nessuna parte in questo registro — passo 2 lo accerta, non lo assume.

## Cosa chiedo

1. **Passo 1, obbligatorio prima di scrivere una riga**: verifica se esiste già un meccanismo di «preferiti»/«salvati» su una generazione (grep «preferit», «favorite», «salvat» vicino a generazioni/progetti). Se esiste: questa voce è probabilmente «esporlo in una vista gallery», non costruire il salvataggio da zero.
2. Misura il criterio «migliori»: c'è già un punteggio/voto da qualche parte (es. dalla voce 149/Style e Remix, o dai crediti spesi)? **Se non c'è nessun criterio misurabile nel codice: dichiaralo, proponi il criterio più semplice disponibile (es. i più recenti salvati manualmente) e fermati per conferma** prima di costruire un ranking a tavolino.
3. Costruisci la vista gallery con la privacy di default: privata (visibile solo all'autore) finché non esiste già un interruttore di visibilità riusabile altrove — verifica prima di inventarne uno nuovo (altri domini come premi/social potrebbero già averne uno; stesso principio già applicato alla lettera 36).

## Nota di territorio

Dipende concettualmente dalla 331 (registro generazioni) — stesso Gemello, in coda dopo, apposta per evitare rami paralleli sullo stesso schema dati. Verifica comunque sovrapposizione file reale (non solo concettuale) prima di scrivere.

## Territorio — tocca SOLO

- La vista gallery
- Il flag di visibilità privata/pubblica sulla singola generazione salvata, riusando un interruttore esistente se lo trovi

## Non toccare

- Il meccanismo di generazione stesso
- Il registro/log Admin (voce 331 — stessa mano, lettera separata, non mescolare i commit)

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se «migliori» non ha alcun criterio misurabile nel codice: fermati, proponi, non inventare un punteggio arbitrario.
- Se il salvataggio/preferiti non esiste affatto (nemmeno altrove da riusare): fermati, dichiara la portata reale (costruire anche quello è più di questa lettera), non improvvisare.

## Ricevuta attesa

- Criterio «migliori» trovato o proposto (con la risposta di Marco se ti sei fermato per conferma).
- Meccanismo di visibilità riusato o nuovo — dichiara quale.
- Diff completo.
- Screenshot della gallery.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link o riferimento alla Pull Request aperta.
