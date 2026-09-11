# LETTERA 341 — Il «?» della colonna di sinistra si veste come le altre icone (voce 307)

Destinatario: **Gemello 1**, in coda dopo la 231 (la tua UI voce è in produzione).

## La richiesta di Marco (10/9, registrata come P17)

«Il punto interrogativo nella colonna di sinistra è differente (graficamente) a tutte le altre icone.»

È un effetto collaterale della P11: l'aiuto è entrato nella colonna di sinistra
dell'editor con un'icona che sta fuori coro — tratto, peso o corpo diversi dalle
icone sorelle che le stanno accanto. Un dettaglio solo, ma è la prima colonna
che chi apre l'editor guarda.

## Cosa costruisci

1. **Passo 0**: individua la voce «?» nella colonna di sinistra dell'editor
   (il componente della rail, l'entrata aiuto della P11) e le icone vicine;
   misura la differenza (famiglia dell'icona, peso del tratto, corpo, colore).
   Screenshot a confronto prima di toccare.
2. **La cura**: l'icona dell'aiuto prende lo STESSO stile delle icone vicine —
   stessa famiglia (lucide), stesso corpo, stesso trattamento del bottone. Se
   il «?» usa un componente o una classe sua, uniforma l'uso, non inventare
   uno stile terzo.
3. **Zero cambi di comportamento**: il clic apre l'aiuto esattamente come
   oggi (la P11 non si tocca), i testid dell'entrata restano (le smoke che li
   leggono non devono rompersi).

## Non toccare

- La logica dell'aiuto (pannello, tour, scorciatoie) — solo l'ICONA
- Le altre icone della colonna (se una ti sembra sbagliata: fermati e dichiara)
- I testid esistenti

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se l'icona diversa non è risolvibile con lo stile delle vicine (per esempio
  serve una libreria nuova): fermati, porta lo screenshot e la proposta.
- Se la cura tocca il comportamento dell'aiuto e non solo la grafica: fermati
  e dichiara.

## Ricevuta attesa

- Diff completo.
- Screenshot a confronto: le icone della colonna PRIMA e DOPO, giorno e notte,
  1440 e 390.
- Gate invariati: tsc 0, lint 0, unit 0 rosse, le smoke dell'aiuto verdi.
- Link alla Pull Request aperta.
