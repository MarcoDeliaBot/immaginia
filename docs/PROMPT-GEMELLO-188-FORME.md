# PROMPT — VOCE 188: La libreria delle forme, da 8 a molte (Gemello, a rotazione)

> Ordinata da Marco il 19/8. Il registro ha già la misura: il catalogo cornici
> è di **44 pezzi** — 8 forme base (`BASE_FRAMES`: cerchio, arrotondato, blob,
> pennellata, arco, stella, cuore, esagono) più 36 lettere e cifre generate.
> L'obiettivo: una libreria forme DIGNITOSA per chi arriva da Illustrator.
> Ramo nuovo da `origin/main`: `gemello/188-forme`. Regola 23: commit pushati.
> MAI fondere su main.

## ⚠️ La legge prima del contenuto: le licenze

La direzione di Marco per le librerie esterne (voci 141/154/155) è una sola:
**«si prendono gli algoritmi, non i template» e le licenze si verificano PRIMA
di prendere**. Quindi:
- Vietato importare pacchetti di SVG senza licenza verificata e dichiarata.
- Due strade legittime, in quest'ordine: **(a) generazione procedurale** —
  le forme sono matematica (poligoni, stelle a N punte, archi, spirali,
  chevron, onde, incastri, frecce) e si scrivono come funzioni pure che
  producono tracciati; **(b) cataloghi con licenza chiara** (MIT/CC0) con
  provenienza scritta nel file di catalogo, una riga per famiglia.

## L'architettura (decisa: dati puri, come casa nostra)

- Un catalogo dato puro (`forme-catalogo.ts` o estensione di quello esistente):
  ogni forma = id, categoria, funzione generatrice o path, testid, categoria
  di ricerca. Le categorie minime: base, frecce, stelle e poligoni, onde e
  archi, cornici decorative, separatrici.
- Il render legge il catalogo (il modello è `sottocategorie-elementi.ts` della
  144-B: mappa vista→sottocategorie con testid, niente componenti fuori dalle
  condizioni).
- Ricerca: ogni forma cercabile per nome, anche senza accenti («freccia» la
  trova scrivendo «freccia» e «frece no — solo forme vere, la ricerca esiste
  già).

## La taglia

- Da 8 forme a **almeno 60**, con ≥8 per categoria e nessuna categoria
  riempita con varianti di colore della stessa forma (una forma = un tracciato;
  il colore lo dà l'utente).
- Le 8 esistenti NON cambiano id né geometria: chi le ha usate deve continuare
  ad aprirle identiche (prova di non-regressione sui progetti salvati).

## Le prove (prima rosse, poi verdi)

1. Unitarie sul catalogo: ogni forma ha id unico, categoria valida, testid
   unico, e la sua generatrice produce un tracciato valido (bounding box
   sensato, nessun punto NaN).
2. e2e: pannello Elementi → forme → le categorie ci sono, ≥60 forme in tutto,
   clic su una forma la mette in tela selezionabile e ricolorabile, ricerca
   trova per nome.
3. Non-regressione: un progetto con le 8 forme vecchie si apre identico.
4. Peso: le generatrici sono funzioni, i path sono testi — misura con
   `npm run test:budgets`; il catalogo è dati, il bundle non deve gonfiarsi
   (se il catalogo supera le ~40 KB, si differisce come gli altri motori pigri).

## Cancelli finali
```
npm run typecheck && npm run lint && npm run test:i18n
npm run test:unit && npm run test:budgets
node e2e/run.mjs <la tua prova nuova>
```
Ricevuta a Marco: hash dei commit, il conteggio finale per categoria, la
provenienza/licenza di ogni famiglia presa da fuori. NON toccare
ROADMAP/STATO/DOVE-SIAMO, gli 8 rossi, i gate.
