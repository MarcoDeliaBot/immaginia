# LETTERA 342 — Impostazioni sotto App, penultimo posto (voce 308)

Destinatario: **Gemello 1**, in coda dopo la 341 (stessa colonna, stessa sessione).

## La richiesta di Marco (10/9, registrata come P18)

«Impostazioni deve stare sotto App (penultimo posto).»

## Cosa costruisci

1. **Passo 0**: individua la colonna di sinistra dell'editor (la stessa della
   341), la voce «Impostazioni» e la voce «App»: dove stanno oggi, in che
   ordine, con quale componente le genera. Screenshot prima di toccare.
2. **La cura**: la voce «Impostazioni» scende **sotto «App»** — penultimo
   posto della colonna. L'ordine delle altre voci non cambia: si sposta una
   sola voce, non si riorganizza il menù.
3. **Il comportamento resta identico**: il pannello che Impostazioni apre è
   lo stesso (le sue sezioni interne, compresa la nuova Aspetto della 209,
   non si toccano), i testid dell'entrata restano.

## Non toccare

- Il pannello Impostazioni e le sue sezioni interne (la 209 è appena fusa:
  la sezione Aspetto con il selettore del tema resta com'è)
- Le altre voci della colonna e il loro ordine (tranne lo spostamento di Impostazioni)
- I testid esistenti

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se «Impostazioni» e «App» non sono dove la lettera immagina (per esempio
  vivono in componenti diversi): fermti con gli screenshot e dichiara la
  struttura reale — non forzare lo spostamento.
- Se lo spostamento rompe una smoke esistente sull'ordine: fermati e
  dichiarala, non riscrivere la prova per farla passare.

## Ricevuta attesa

- Diff completo.
- Screenshot della colonna PRIMA e DOPO (giorno e notte, 1440 e 390) con le
  voci nell'ordine nuovo.
- La prova che congela l'ordine delle voci della colonna, aggiornata.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link alla Pull Request aperta.
