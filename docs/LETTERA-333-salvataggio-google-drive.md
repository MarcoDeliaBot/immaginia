# LETTERA 333 — Salvataggio visibile su Google Drive

Destinatario: **Gemello 2**, in coda dopo la 330.

## Stato reale — voce di puro backlog, MAI misurata, titolo ambiguo

Nessun indizio nel registro su cosa significhi esattamente «visibile». **Ipotesi Cervello, NON confermata**: potrebbe essere un'integrazione OAuth Google Drive completa, oppure semplicemente un export manuale con un pulsante dedicato — il passo 1 lo accerta prima di scegliere quale costruire.

## Cosa chiedo

1. **Passo 1, obbligatorio prima di tutto**: cerca nel codice qualunque riferimento esistente a Google Drive/OAuth Google (grep «drive.google», «googleapis», «google-auth»). **Nota importante**: la voce 123 (calendario Planner) usa già un OAuth-Google-lettura funzionante — verifica se quell'integrazione è riusabile qui invece di crearne una seconda con credenziali proprie.
2. Se un'integrazione OAuth Google esiste già (123): riusa le stesse credenziali/scope invece di richiederne di nuove — dichiara nella ricevuta cosa hai riusato, file:riga.
3. Misura cosa significa «visibile» per Marco: se non è chiarito da nessuna parte nel codice o nei commit, **fermati qui e chiedi a Marco un esempio concreto** (es. «voglio un pulsante Salva su Drive nell'editor» vs «voglio che ogni export vada automaticamente su una cartella Drive») — non indovinare la portata di un'integrazione OAuth a scatola chiusa.

## Nota di territorio

Possibile riuso diretto dell'OAuth Google già visto in 123 (`planner-calendar-settings.tsx`) — verifica prima di duplicare credenziali/scope.

## Territorio — tocca SOLO

- Il punto di export/salvataggio nell'editor
- L'eventuale riuso della connessione OAuth Google esistente (solo lettura del meccanismo, non la sua riscrittura)

## Non toccare

- Il calendario Planner (123) e la sua integrazione OAuth — solo leggerne il meccanismo per riuso, non modificarla

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se «visibile su Google Drive» non è chiarito da nessuna fonte codice/commit: fermati alla scoperta, chiedi a Marco un esempio concreto prima di scegliere quale delle due letture costruire.
- Se l'OAuth esistente in 123 non è riusabile senza modificarlo: fermati, dichiara cosa serve, non toccare il file della 123 senza conferma.

## Ricevuta attesa

- Cosa hai trovato riusabile (file:riga), oppure la domanda esatta fatta a Marco se ti sei fermato lì.
- Se sei andato oltre: diff completo, screenshot del pulsante/flusso di salvataggio.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link o riferimento alla Pull Request aperta.
