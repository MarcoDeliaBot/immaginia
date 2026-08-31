# PROMPT — VOCE 278: Musica — la riga in ascolto si vede, e la barra di progresso comanda il brano

> Chiesta da Marco il 31/8 con screenshot (pannello Musica, ricerca «jazz»):
> «quando parte la musica ci deve essere un effetto visibile che quel bottone
> sta lavorando… magari una luce che gira. Oltre al play, una barra di
> progressione dinamica per andare avanti o indietro nella musica».
> Ramo nuovo da `origin/main`: `gemello/278-musica-player`. Regola 23: commit
> pushati a ogni tranche. MAI fondere su main: la fusione la fa ZCode.

## Il file (l'unico che tocchi per la UI)

`src/features/editor/components/musica-media.tsx` — 150 righe. Com'è fatto:
- **un solo `HTMLAudioElement` condiviso** in `audioRef` (riga 33, creato al
  primo play riga 80);
- **`inAscolto`** = l'`id` della riga in riproduzione (null = nessuna);
- il toggle play/pausa è alla riga 127 (`Pause`/`Play` di lucide);
- le righe dell'elenco: `<li className="rounded-lg border border-border/70 p-2 text-[13px]">`
  (riga 119) — è QUELLA riga che Marco vuole vedere accendersi.

## Le tre cure (nell'ordine)

### 1. La luce che gira sulla riga in ascolto
- Sulla `<li>` quando `inAscolto === riga.id`: un **anello conico in rotazione**
  — `background: conic-gradient(...)` in un pseudo-elemento o in un layer
  assoluto dietro il contenuto, animato con `@keyframes` (rotazione 360°,
  ~1.2s, `animation` GPU-friendly: trasforma un elemento, non il gradiente).
- Colore: la tinta marchio già in casa (`text-marchio-testo` / variabili tema —
  guarda come fa il resto del pannello). Niente colori a mano.
- In **pausa**: l'animazione si ferma ma resta un bordo tenue (così si vede
  DOVE è la traccia in pausa, senza fingere che stia suonando).
- **`prefers-reduced-motion: reduce`** → niente rotazione: bordo acceso statico
  (la legge di casa sull'animazione). Testid: `musica-riga-in-ascolto` sulla
  `<li>` attiva.

### 2. La barra di progresso con seek
- **`timeupdate`** dell'`Audio` → stato `avanzamento` ({ secondi, durata }) —
  SOLO mentre `inAscolto === riga.id` (le altre righe non si ri-renderizzano).
- La barra: `<input type="range">` nativo (accessibile da tastiera e
  trascinabile senza scrivere logica di pointer) con `min=0`, `max=duration`,
  `step=0.1`; `onChange` fa `audio.currentTime = valore` — il seek NON
  scarica nulla di nuovo (il src è già lì).
- Accanto: tempo trascorso / totale in `m:ss` (funzione pura
  `formattaTempo` esportata e provata a parte: 0 → «0:00», 65 → «1:05»,
  NaN/durata sconosciuta → «—»).
- Testid: `musica-progress` sulla barra, `musica-tempo` sull'etichetta.
- La barra sta DENTRO la riga attiva (sotto autore/licenza), non in un
  pannello separato: il brano comanda la sua riga.

### 3. Igiene (mezza riga ciascuna, ma il gate le guarda)
- Cleanup: `timeupdate` rimosso alla smontatura; `audio.pause()` + revoca URL
  se serve — niente suono zombo dopo l'uscita dal pannello.
- Una sola fonte sonora: cambiare riga mette in pausa la precedente (già così:
  non regressione).
- Pausa quando parte una riproduzione altrove nell'editor se il pannello la
  espone già — NON aggiungere orchestrazioni nuove.

## i18n
Etichette nuove (aria-label della barra, «trascorso/totale» se servono) ×37 in
`src/lib/i18n/` — traduzioni vere (il gate caccia l'inglese di ripiego e gli
alfabeti sbagliati). Prefisso `musica.*`.

## Le prove (prima rosse, poi verdi)
1. **Unitarie** su `formattaTempo` (i tre casi sopra) — funzione pura, facile.
2. **e2e** `e2e/test-musica-player-278.mjs` (impianto standard, `BASE_URL`):
   - intercetta la rotta Openverse (`page.route`) e risponde con un risultato
     finto il cui `url` punta a un **file audio corto servito da rotta locale**
     (anche 1 secondo di silenzio generato vale: serve un duration reale);
   - clic play → `musica-riga-in-ascolto` visibile sulla riga giusta e la
     barra appare; attendi ~1,5 s → la barra È avanzata (`input.value` cresce);
   - trascina/imposta la barra a metà → `audio.currentTime` salta (leggi lo
     stato dal page.evaluate se serve);
   - pausa → l'effetto si ferma (la classe dell'animazione sparisce) e il
     bordo tenue resta.
3. **reduced-motion**: emula `prefers-reduced-motion` nel contesto Playwright →
   la rotazione non parte, il bordo statico sì.

## Cancelli finali
```
npm run typecheck && npm run lint && npm run test:i18n
npm run test:unit        # 5351/5351: nessun rosso nuovo
npm run test:budgets     # il pannello è pigro: riporta i numeri, se salta FERMATI
node e2e/run.mjs e2e/test-musica-player-278.mjs
```
Ricevuta a Marco: hash dei commit, gate verbatim, e uno screenshot della riga
accesa con la barra. NON toccare `ROADMAP.md`, STATO, DOVE-SIAMO, lo script di
coerenza, gli 8→0 test altrui, nessun gate.
