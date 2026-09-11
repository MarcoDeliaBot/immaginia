# LETTERA 343 — Il cuoricino delle migliori (voce: la gallery dei prompt migliori, da lettera 332)

Destinatario: **Gemello 2**, in coda dopo la 229 (che aspetta il sì di Marco sulle righe).

## Il modello di prodotto deciso da Marco (12/9) — si esegue, non si discute

**«Migliori» = le immagini con il cuoricino, stile Instagram.**

- Chi ha una generazione conservata vede il **cuoricino**: un tocco e
  l'immagine entra in «Le migliori»; un altro tocco e ne esce.
- La raccolta **«Le migliori»** in `/genera-immagini` mostra le immagini con
  il cuore, le più recenti prima.
- Il cuore è **dell'utente e della sua immagine**: nessun giudizio AI, nessun
  punteggio, nessuna classifica tra persone diverse. Il gusto di ognuno è
  privato e la gallery lo rispetta.
- **Il giudizio dell'utente è INSINDACABILE** (parola di Marco): se decide
  che un'immagine è tra le migliori, è tra le migliori. Nessun sistema la
  valuta, nessun controllo la contesta, nessun algoritmo la riordina di
  testa sua. Il cuore è la regola tutta intera.

## Lo stato reale (dalla misura della 332)

- La gallery privata esiste: `/genera-immagini` mostra le proprie generazioni
  conservate (`elencaImmaginiGenerate(userId)`, filtra per utente).
- La tabella è `immagine_generata` (v39): nessuna colonna di valutazione —
  il cuore va aggiunto con una migrazione.

## Cosa costruisci

1. **Migrazione drizzle custom `0013_migliore`**: ALTER TABLE
   `immagine_generata` ADD COLUMN `miglioreIl` timestamp (NULL = non è tra le
   migliori). Numero **0013**: la 0012 è riservata alla T3 del migratore in
   volo con Claude Code — non collidere. Snapshot copia del precedente con id
   nuovi (convenzione custom), journal aggiornato. **Zero admin-migrations.**
2. **Rotta di toggle**: `POST /api/ai/immagini/:id/migliore` — i cancelli
   della casa (verifyAuth → ownership: solo le PROPRIE immagini conservate →
   404 a chi non le ha → toggle del campo `miglioreIl` con
   `now()`/`null`). Nessun paywall nuovo: le immagini conservate esistono
   solo per chi le paga già.
3. **UI**: il cuoricino sulle card delle immagini conservate in
   `/genera-immagini` — pieno/vuoto come Instagram — e il filtro **«Le
   migliori»** che mostra quelle con il cuore, le più recenti prima. Le
   chiavi i18n nuove in 36 dizionari.
4. **Nessun giudizio automatico**: il cuore è l'unica fonte del criterio, e
   va detto così nella pagina (una riga: «Le migliori sono quelle che hai
   scelto tu»).

## Non toccare

- La rotta di elenco esistente (`GET /api/ai/immagini`) salvo il campo nuovo
  in lettura
- Il tetto di conservazione (voce 39/181) e il flusso di salvataggio
- `package.json`, registri, admin-migrations (congelato)

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se la migrazione collide con la 0012 della T3: fermati, dichiara i numeri
  che vedi, non rinumerare di testa tua.
- Se il cuoricino su un'immagine già conservata richiede di toccare il flusso
  di salvataggio: fermati e dichiara.

## Ricevuta attesa

- Diff completo.
- La migrazione 0013 con il suo snapshot (copia del precedente, id nuovi).
- Prove: la rotta 401/404/200 (toggle on e off) con il registro dei consumi
  intatto; l'e2e con un'immagine di fixture: cuore acceso → compare in «Le
  migliori» → spento → esce; screenshot 1440/390 × giorno/notte.
- Gate invariati: tsc 0, lint 0, unit 0 rosse, i18n 0 difetti.
- Link alla Pull Request aperta. La migrazione la applica il Cantiere col
  migratore 194 prima del deploy, come sempre.
