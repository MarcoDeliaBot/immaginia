# LETTERA 343 — «Le migliori»: la selezione del creatore (voce: la gallery dei prompt migliori, da lettera 332)

Destinatario: **Gemello 2**.

## Il modello deciso da Marco (12/9) — è la cura del CREATORE, non un voto

**Marco D'Elia è l'amministratore e il creatore di Immaginia. È LUI che decide
quali immagini sono migliori di altre.** Il suo giudizio è insindacabile: non
è un voto degli utenti, non è un punteggio automatico, non è un cuore. È la
selezione del curatore — come un direttore di museo sceglie cosa appendere.

- **Marco segna** le immagini migliori dal pannello Admin (console delle
  generazioni, voce 117/181).
- **La gallery «Le migliori»** in `/genera-immagini` mostra la sua selezione a
  tutti, con il **prompt che ha generato ogni immagine**: chi arriva può
  leggere i prompt migliori e imparare.
- Gli utenti non votano, non mettono cuori, non segnalano nulla: guardano.

## Cosa costruisci

1. **Migrazione drizzle custom `0013_migliore`**: su `immagine_generata` due
   colonne additive — `miglioreIl` timestamp (NULL = non è nella selezione) e
   `miglioreDa` text (chi l'ha segnata: sempre il superuser). Numero **0013**:
   la 0012 è riservata alla T3 del migratore in volo con Claude Code — non
   collidere. Snapshot copia del precedente con id nuovi (convenzione custom),
   journal aggiornato. **Zero admin-migrations.**
2. **Il segno dell'amministratore**: nella console Admin delle generazioni
   (`src/app/admin/generazioni/`, voce 117/181 — è già la vista di tutte le
   generazioni) il pulsante per il superuser che segna/togli la selezione.
   Rotta `POST /api/admin/generazioni/:id/migliore` con il cancello
   superuser (l'idioma di `admin.ts`: chi non è superuser → 401
   `not-superuser`), consumo e registro come da famiglia 331. Ogni segna
   scrive `miglioreDa` = l'id di chi l'ha segnata.
3. **La gallery «Le migliori»**: in `/genera-immagini` una sezione o un
   filtro «Le migliori» che mostra le immagini segnate, con il loro **prompt**
   accanto (è la lezione pubblica: i prompt che hanno fatto le opere migliori).
   Ordine: le più recenti segnate prima. Chi non ha nessuna immagine segnata
   vede la sezione vuota con una frase onesta.
4. **Chiavi i18n nuove in 36 dizionari** (il titolo della sezione, la frase
   della selezione vuota, l'etichetta del segno Admin).

## Non toccare

- Il tetto di conservazione (voce 39/181), il flusso di salvataggio, le
  rotte di generazione
- `package.json`, registri, admin-migrations (congelato)
- La privacy degli utenti: la gallery mostra SOLO le immagini che Marco ha
  segnato — nessuna altra immagine privata finisce visibile

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se la console Admin delle generazioni non ha una vista elenco dove mettere
  il segno: fermti, porta gli screenshot di quello che trovi e proponi dove.
- Se il cancello superuser esistente non è riutilizzabile per la rotta nuova:
  fermti e dichiara il disallineamento, non duplicare la logica dei piani.

## Ricevuta attesa

- Diff completo.
- La migrazione 0013 con il suo snapshot (copia del precedente, id nuovi).
- Prove: la rotta di segna 401/403 (non-superuser)/200 con `miglioreDa`
  scritto; la gallery che mostra solo le segnate; screenshot 1440/390 ×
  giorno/notte.
- Gate invariati: tsc 0, lint 0, unit 0 rosse, i18n 0 difetti.
- Link alla Pull Request aperta. La migrazione la applica il Cantiere col
  migratore 194 prima del deploy, come sempre.
