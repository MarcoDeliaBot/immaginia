# PASSAGGIO DI CONSEGNA — 28 agosto 2026, sera

## PUBBLICAZIONE IN CORSO
`/tmp/publish70.log` — emergency publish del commit `1b9233b2` (tasto Home
rimosso + aggiornamento suite e2e). La pubblicazione era ancora in staging
quando questa sessione si è chiusa. Controllare il log: se è terminata con
`PUBBLICATO_ONLINE=`, tutto ok. Se è fallita, leggere il motivo e ripubblicare.

## VOCE 95 — sconto invito: ATTIVA AL COMPLETO
Marco ha eseguito la migrazione v64 in Admin (94 voci applicate). Il flusso
funziona: invito → annuale → coupon 20% → consumo slot → premio invitante.
Ricevuta completa nella voce. Nulla da fare.

## VOCI ONLINE OGGI (28/8)
- **243** — cornici Card Elegant (`0c95f619`)
- **95** — sconto invito completo (`fd5a0a4a`)
- **140/II** — adesivi animati (lavoro gemella ripreso con attribuzione)
- **247** — link personalizzato Pro (`fd5a0a4a`)
- **249** — analisi condivisioni + CSV (`fd5a0a4a`)
- **244** — 117 stili di testo nuovi con ricerca e paginazione (`fd5a0a4a`)

## VOCE CHIUSA SU RAMO NEON
- **97** — integrità linkAccount verificata: A riesce, B rifiutato, 1 riga sola
- **79** — cestino provato a fuoco: cancello 60g ✓, distruzione vera ✓,
  rinvio sicurezza ✓. RESTO: cascata con storage configurato (R2 non
  presente sulla macchina di collaudo — serve l'ambiente Vercel)
- **Ramo `collaudi-95-97`: NON CANCELLATO** — aspetta autorizzazione Marco

## MIGRAZIONI APPLICATE
- **v64** (`premio_sconto`) — eseguita da Marco il 28/8
- **v65** (`link_visita`) — ⚠️ DA ESEGUIRE in Admin (voce 249: analisi
  condivisioni). Finché non è eseguita la pagina analisi mostra conteggi a
  zero e nessun errore (il codice è scritto per degradare in silenzio).

## CODA APERTA (voci registrate, da implementare)
- **242** — note dettagliate da /genera-immagini (½ sessione)
- **244/245** — CRUD Admin degli stili (2 sessioni)
- **144-C/E/F** — cursore, correttore, formati (2 sessioni)
- **238** — musiche libere Openverse (1 sessione)
- **239** — animazioni oggetto/gruppo (1-2 sessioni)
- **240** — export PSD (1-2 sessioni)
- **246** — censimento app completo (ricerca web per categoria)

## CENSOIMENTO APP (docs/RICERCA-APPS.md — già consegnato)
I quick win del bucket 1, in ordine:
1. Iconify (300k icone) — 1 sessione
2. Video Pexels (chiave già nostra) — ½ sessione
3. GIF export (gifenc MIT) — ½ sessione
4. Upscale 2×/4× (UpscalerJS MIT) — ½ sessione
5. Vectorizza (imagetracerjs, pubblico dominio) — ½ sessione
6. Palette da immagine — ¼ sessione
7. Waveform audio (wavesurfer.js BSD) — ½ sessione
8. Emoji sticker (emoji-mart MIT) — ¼ sessione

## TEMPLATES — la strada che Marco vuole
Marco: «generazione con il nostro AI, almeno 20, con immagini non solo testo».
Il generatore a griglia: 12 coppie × 8 palette × layout (post/storia/flyer/
poster) × contenuti tipici → semina via `seed-builtins`. Le immagini AI
arrivano da `/genera-immagini` e si inseriscono nei template. Stima: 1-2
sessioni per il generatore + 1 per la curation manuale dei migliori.

## LIVELLI MAGICI V2 — diagnosi consegnata
Marco ha approvato l'obiettivo (instance segmentation, amodal completion,
occlusion graph, niente limite 8). La diagnosi tecnica e il piano sono nella
conversazione del 28/8. Non è ancora registrata come voce dedicata.

## GOTCHAS PER LA SESSIONE PROSSIMA
- **Il build può cadere per OOM**: Node esaurisce l'heap se la memoria
  disponibile è bassa. Fix: `NODE_OPTIONS='--max-old-space-size=6144'`.
  Non è il codice: è l'app cresciuta oltre il default di Node (~4 GB).
- **I file nuovi vanno aggiunti con `git add <percorso>`**: `git add -u`
  non prende i file non tracciati (l'errore del commit 243).
- **Le chiavi i18n en.ts vs en-editor.ts**: le chiavi navbar.* / frames.*
  dell'editor stanno in `en-editor.ts` (non in `en.ts`). Il tipo TranslationKey
  è un'unione di TUTTI i dizionari — la chiave va aggiunta SOLO al dizionario
  che la contiene già (verificare con grep prima di scrivere).
- **test:i18n rifiuta traduzioni identiche all'inglese in ≤ 10 lingue**:
  sono "sospetti", non difetti — il cancello `test:i18n` fallisce solo sui
  DIFETTI (>10 lingue identiche). Se una parola è davvero uguale (es. "Tip"),
  va nell'elenco `scripts/i18n-identita-legittime.json`.
- **Il ramo Neon `collaudi-95-97` esiste ancora** (compute 0.25 CU con
  autospend dopo 5 min — costo quasi zero). Può essere cancellato quando
  Marco autorizza.
