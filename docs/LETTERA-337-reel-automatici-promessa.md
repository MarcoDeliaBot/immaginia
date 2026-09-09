# LETTERA 337 — «Reel automatici» (promessa pubblica da verificare)

Destinatario: **Gemello 2**, in coda dopo la 336.

## Stato reale — promessa di marketing da verificare, CON UN INDIZIO CHE LA LETTERA NON CITA

Il registro dice solo «promessa pubblica» — nessuna misura se la funzione esiste anche parzialmente. Stessa famiglia della 336 e della 254. ⚠️ **ZCode, 9/9: la voce 4 del registro si chiama proprio «Reel automatici»** (aggiunta il 30/7, mai entrata in coda) e il montaggio ffmpeg.wasm esiste già in `src/features/video/` (clip, transizioni, documenti) — parti dalla verifica lì, non da zero.

## Cosa chiedo

1. **Passo 1, obbligatorio**: trova il testo esatto della promessa «reel automatici» nell'area marketing.
2. Misura se esiste QUALUNQUE codice che genera un reel/video automaticamente da un progetto/foto (grep «reel», codice del Studio Video). Le voci 91 (timeline multi-traccia, non assegnata) e 22 («anima una foto») sono aree vicine — verifica se una di queste produce già qualcosa assimilabile a un «reel», anche se non chiamato così.
3. **Se non esiste nulla**: dichiara la portata reale di costruire un generatore di reel automatico da zero (probabilmente giorni, non ore) e **fermati** — non iniziare a costruire una feature multi-giorno senza conferma esplicita della portata.
4. **Se esiste qualcosa di parziale/assimilabile**: dichiara cosa e quanto è lontano dalla promessa testuale.

## Nota di territorio

Area Studio Video — verifica sovrapposizione con qualunque lavoro esistente su timeline/anima-foto (voci 91/22) prima di procedere oltre la misura.

## Territorio — tocca SOLO

- La misura. Nessuna scrittura di codice prevista in questa lettera.

## Non toccare

- Qualunque componente Studio Video già in lavorazione altrove (verifica al passo 2 prima di assumere che sia libero)

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Si ferma dopo la misura, come la 336 — costruire un «reel automatico» è una decisione di portata, non un fix incrementale, e non è compito tuo deciderla da solo.

## Ricevuta attesa

- Testo esatto della promessa (file:riga).
- Cosa esiste già (se c'è, file:riga), altrimenti dichiarazione esplicita che non esiste nulla.
- Stima onesta della distanza dalla promessa.
- Nessun diff di codice prodotto atteso in questa lettera.
