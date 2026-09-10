# LETTERA 338 — «Leggi ad alta voce»: la sola UI nel pannello testo (voce 257)

Destinatario: **Gemello 1**. (Versione RIDOTTA il 10/9: la premessa originale —
costruire la rotta — è superata, vedi sotto.)

## Stato reale — la rotta c'è GIÀ, in main da oggi

**`/api/voce` è in main dal 10/9** (fusione della catena 147 → 149 → 150,
commit `7730f5a8a`, verifica del Cantiere): `src/app/api/[[...route]]/voce.ts`
con la catena completa dei cancelli (interruttore → piano Pro → limite a
raffica → quota del mese → tetto globale → chiamata → consumo segnato solo se
la chiamata è andata bene), WAV scaricato dal server e restituito nel corpo
(niente URL di terzi, oltre 8 MB → 502 `audio-troppo-grande`), massimo 2.000
caratteri, voci `if_sara`/`im_nicola`, quota `voce` e tetto 0,04 € già in
`quota.ts`/`tetto.ts`, e la prova `tests/voce-rotta-149.test.ts` (6/6).
**Quello che manca è SOLO la UI**: nessuna superficie chiama la rotta.

## Cosa chiedo — una cosa sola

**«Leggi ad alta voce» nel pannello testo dello Studio Video**
(`src/features/video/text-panel.tsx`, 261 righe):

1. Un comando nel pannello che prende il testo lì presente e lo manda a
   `POST /api/voce` col corpo che la rotta già valida (`testo`, `voce`).
2. La scelta della voce (`if_sara`/`im_nicola`) se ci sta in due clic; se il
   pannello non ha posto per un selettore, una voce sola di default va bene —
   dichiaralo in ricevuta.
3. Il WAV restituito entra nel progetto **riusando il meccanismo esistente**
   delle tracce audio (`src/features/durata/audio.ts`, `TracciaAudio` — la
   stessa via di una musica caricata): **zero nuove pipeline audio**.
4. Attesa onesta e errore onesto: i pattern di attesa/errore già del pannello;
   il 502 `audio-troppo-grande` e i rifiuti dei cancelli non diventano
   «errore generico».

## Nota di territorio

Il pannello testo è tuo; `durata/audio.ts` e l'inserimento traccia sono in
sola lettura/riuso (se l'inserimento richiede di toccare il motore della
timeline oltre il punto documentato: **fermati e dichiara**, non aprire il
motore). La voce 91 (timeline multi-traccia) non è aperta e non deve partire
per errore.

## Non toccare

- La rotta `/api/voce`, `quota.ts`, `tetto.ts`, `fal-client.ts`: sono
  verificati e appena fusi — se vedi un bug VERO, fermati e riportalo, non
  correggere di tua iniziativa.
- Le aree 147 (ingrandisci) e 150 (vettoriale), fuse nella stessa giornata.
- Lo schema del database: **zero migrazioni**.
- I test esistenti della rotta (`voce-rotta-149`).

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se il meccanismo `TracciaAudio` non basta per far entrare il WAV come una
  musica caricata: fermati, dichiara cosa manca, non costruirne uno secondo.
- Se la rotta risponde in modo diverso dal contratto scritto qui: fermati e
  riporta l'esito reale (è appena fusa, un difetto suo è un difetto del
  Cantiere, non tuo).
- Se il testo del pannello supera i 2.000 caratteri: il comando deve dirlo
  PRIMA di chiamare, con il numero; non troncare di nascosto.

## Ricevuta attesa

- Diff completo.
- Uno screen recording o screenshot: il comando nel pannello, l'attesa, la
  traccia audio dentro il progetto.
- Il WAV generato da un testo vero (50-200 caratteri), con la voce scelta.
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link alla Pull Request aperta.
