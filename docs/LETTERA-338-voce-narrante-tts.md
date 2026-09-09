# LETTERA 338 — Voce narrante italiana (TTS) a crediti

Destinatario: **Gemello 1**, in coda dopo la 335.

## Stato reale — ben misurata in passato, mai presa da nessuno, poi superseduta

**LETTERA 149** (Gemello 2, giro precedente): rotta `/api/voce` su `fal-ai/kokoro/italian`, prezzo misurato il 4/9 (0,02 $ ogni 1.000 caratteri), voci `if_sara`/`im_nicola`, uscita WAV. **LETTERA 142** (Gemello 1, stesso giro): «Leggi ad alta voce» nel pannello testo dello Studio Video, la traccia audio nasce dal file come una musica caricata.

Entrambe risultano **○ (mai prese)** nello stato Gemelli dell'ultimo giro conosciuto — poi l'intera coda 133-160 fu **SUPERSEDUTA** da ZCode con liste nuove per i due Gemelli. Lo stato reale di 142/149 su quelle nuove liste **non è verificato da questo Cervello** (ponte fermo al momento della scrittura).

## Cosa chiedo

1. **Passo 0, obbligatorio prima di qualunque riga**: cerca sul ponte qualunque ramo/PR che tocchi `/api/voce`, «kokoro», o «leggi ad alta voce»/TTS nel pannello testo — le lettere 142/149 potrebbero essere state riprese sotto la coda nuova di ZCode con nomi diversi. Se trovi lavoro non fuso: **fermati, dichiara, non duplicare**.
2. Se nulla esiste ancora: costruisci la rotta `/api/voce` (`fal-ai/kokoro/italian`, voci `if_sara`/`im_nicola`, output WAV) con misurazione crediti. **Verifica tu il prezzo AL MOMENTO in cui lavori** — 0,02$/1.000 caratteri era il prezzo del 4/9, potrebbe essere cambiato.
3. Aggiungi «Leggi ad alta voce» nel pannello testo dello Studio Video: il testo selezionato genera un file audio che entra in timeline come una musica caricata — riusa lo stesso meccanismo di importazione audio esistente, non duplicarlo.
4. Verifica come si scala oggi il conteggio crediti per altre funzioni AI a consumo (fal-ai immagini) — riusa lo stesso schema, non inventare un secondo sistema di conteggio.

## Nota di territorio

Studio Video (timeline, import audio) — possibile sovrapposizione con la 91 (timeline multi-traccia, non assegnata) — se al passo 0 trovi che la 91 è in lavorazione altrove, dichiaralo anche per questa.

## Territorio — tocca SOLO

- La rotta `/api/voce`
- Il pulsante «Leggi ad alta voce» nel pannello testo
- L'aggancio al meccanismo crediti esistente (solo lettura/riuso, non riscriverlo)

## Non toccare

- Il meccanismo di import audio esistente — solo riusarlo
- La timeline multi-traccia (voce 91, altra lettera)

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati, in attesa della verifica del Cantiere.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se al passo 0 trovi lavoro non raccontato qui su `/api/voce` o sul pannello testo: fermati, dichiara, non duplicare.
- Se il meccanismo crediti esistente non si presta a un riuso diretto: fermati, riporta, non inventarne uno nuovo senza dichiararlo.

## Ricevuta attesa

- Esito del passo 0 (comando usato, risultato).
- Prezzo fal-ai/kokoro verificato al momento del lavoro (non quello del 4/9 per fede).
- Diff completo.
- Audio di prova generato.
- Screenshot del pannello testo con il pulsante «Leggi ad alta voce».
- Gate invariati: tsc 0, lint 0, unit 0 rosse.
- Link o riferimento alla Pull Request aperta.
