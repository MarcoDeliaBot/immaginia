# LETTERA 329 — Il pulsante di fatturazione dà 404 (bug, storia 121/151 mai chiusa)

Destinatario: **Gemello 2**, in coda dopo la 302 (apre il nuovo giro).

## Stato reale — doppia storia già misurata, mai chiusa (fonte: registro, non riverificata dal Cervello sul ponte in questa sessione)

**LETTERA 121** (Gemello 2, giro precedente): misurò `subscriptions.ts` → `POST /billing` risponde 404 «No subscription found» quando manca la riga di abbonamento. Cura proposta: un 409 «piano-assegnato» senza chiamare Stripe, più un testo dedicato al posto dell'errore grezzo. Il ramo `claude/121-fatturazione-assegnato` fu creato a `a5f226d0` con **ZERO commit** — mai chiarito se fu un arresto deciso o un abbandono, ricevuta mancante.

**LETTERA 151** (Gemello 2, «121-bis»): rimisurò su `ba1cf00e` — confermato che `subscriptions.ts:56` risponde ancora 404; confermato che `assegna-piano.ts` **esiste già** (riga ~110, `assegnazioniCorrenti`). La cura resta la stessa indicazione (409 dedicato + testo), non ancora costruita.

Riguarda **solo** gli utenti con un piano assegnato e non pagato — segmento specifico, non tutti gli utenti.

## Cosa chiedo

1. **Passo 0, obbligatorio prima di qualunque riga**: cerca sul ponte il ramo `claude/121-fatturazione-assegnato` (o un suo erede con altro nome) — conferma che è ancora vuoto/abbandonato come misurato dalla 151, o se qualcosa è cambiato da allora. Se trovi commit non raccontati qui: **fermati e dichiara**, non sovrascrivere.
2. Misura tu stesso, da codice fresco, `subscriptions.ts` alla riga corrente (non fidarti della riga 56 scritta qui, potrebbe essere spostata) — conferma il 404 «No subscription found» e il punto esatto in cui la chiamata Stripe lo precede.
3. Misura `assegna-piano.ts` (riga ~110, `assegnazioniCorrenti`) — conferma cosa espone davvero, per capire se la cura può appoggiarsi lì senza duplicare logica.
4. Costruisci la cura indicata da due misure precedenti: utente con piano assegnato e non pagato → risposta 409 «piano-assegnato» **senza chiamare Stripe**, e un testo dedicato in Account al posto dell'errore grezzo.
5. Verifica che il fix non cambi il comportamento per gli utenti con piano pagato regolarmente — nessuna regressione sul percorso normale di fatturazione.

## Nota di territorio

Dominio fatturazione/Stripe (`subscriptions.ts`, `assegna-piano.ts`) — nessuna sovrapposizione nota con le altre lettere di questo giro o del precedente.

## Territorio — tocca SOLO

- `subscriptions.ts`: la risposta 404→409 nel percorso descritto
- Un componente Account per il testo dedicato
- `assegna-piano.ts` solo in lettura, salvo che il passo 3 dimostri necessario estenderlo — in tal caso dichiaralo prima di farlo

## Non toccare

- La logica Stripe reale (creazione/gestione abbonamenti) — questa cura è un cortocircuito PRIMA di chiamare Stripe, non una modifica alla fatturazione vera
- Il percorso di un utente con piano pagato regolarmente

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se al passo 0 trovi lavoro recente sul ramo 121 non raccontato qui: fermati, dichiara, non sovrascrivere.
- Se `assegna-piano.ts` non espone quanto serve per il 409: fermati, riporta cosa manca, non inventare un percorso diverso senza dichiararlo.

## Ricevuta attesa

- Esito del passo 0 (comando usato, risultato esatto).
- File:riga di entrambi i punti misurati (subscriptions.ts, assegna-piano.ts).
- Diff completo.
- Una prova/test che riproduce il 404 prima e il 409 dopo.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link o riferimento alla Pull Request aperta.
