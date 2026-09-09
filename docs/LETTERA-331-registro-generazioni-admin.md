# LETTERA 331 — Registro completo delle generazioni e console Admin

Destinatario: **Gemello 1**, in coda dopo la 304.

## Stato reale — ✅ VERIFICATA da ZCode il 9/9: il registro ESISTE GIÀ in parte

**Misurato da ZCode sui file**: la console esiste — `src/app/admin/generazioni/` (voce 117, tabella `immagine_generata` dalla migrazione v39: chiave, prompt, misure, data, utente). ZCode ci ha lavorato l'8/9 (la lettura è passata alla cache condivisa). **Mancano al registro: modello, costo, esito** — la lettera è ESTENDERLA, non cercarla.

Titolo di backlog puro. **Ipotesi di lavoro del Cervello, NON confermata sul codice**: Immaginia genera immagini via fal-ai (visto in 254/257/258) — questa voce chiede probabilmente un registro completo di ogni generazione (chi, quando, quale modello, quanto costata) più una vista Admin per consultarlo. Da confermare sul codice al passo 1, non da dare per scontato.

## Cosa chiedo

1. **Passo 1, obbligatorio prima di scrivere una riga**: cerca nel codice dove oggi si registra (se si registra) l'esito di una generazione AI — grep «generazione», «generation», nomi tabella tipo «generations»/«generazioni», riferimenti a fal-ai nelle rotte `/api`. Misura: esiste già un log anche parziale? Chi lo consulta oggi (se nessuno: confermi il buco reale, non lo dai per scontato)?
2. Misura cosa esiste già in Admin (rotte `/admin` esistenti, quali sezioni ha oggi).
3. Se un log esiste già parzialmente: la lettera è **estenderlo** (colonne mancanti: modello, costo, utente, esito) e collegarlo a una vista Admin — non ricostruirlo da zero.
4. Se non esiste nulla: dichiara la portata reale (quante generazioni al giorno, quali dati minimi servono) e **fermati per una tua proposta di schema prima di costruire** — non inventare uno schema a tavolino senza numeri reali.

## Nota di territorio

Possibile sovrapposizione con la 332 (gallery dei prompt migliori) e la 338 (voce narrante TTS, altra generazione a crediti) — stesso dominio dati-generazioni. La 332 viene DOPO questa nello stesso Gemello apposta, per evitare rami paralleli sullo stesso schema — verifica comunque sovrapposizione concreta prima di procedere.

## Territorio — tocca SOLO

- La tabella/log delle generazioni (nuova o esistente, secondo cosa trovi al passo 1)
- La vista Admin che la mostra

## Non toccare

- La logica di generazione stessa (le chiamate fal-ai) — solo cosa viene REGISTRATO dopo, non come si genera

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se lo schema minimo richiede una decisione di prodotto (quali dati contare, quanto retention) non deducibile dal codice: fermati, proponi, aspetta conferma prima di costruire.
- Se trovi già un log esteso e collegato ad Admin che il registro non racconta: fermati, dichiara, chiudi la voce con quella prova invece di duplicare.

## Ricevuta attesa

- Cosa hai trovato già esistente (file:riga) vs cosa hai costruito.
- Schema della tabella/log.
- Screenshot della vista Admin.
- Diff completo.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link o riferimento alla Pull Request aperta.
