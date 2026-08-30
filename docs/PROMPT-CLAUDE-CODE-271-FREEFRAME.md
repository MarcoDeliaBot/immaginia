# PROMPT PER CLAUDE CODE — VOCE 271: deploy di FreeFrame come servizio separato (decisione di Marco, 30/8)

> Marco ha deciso: FreeFrame si installa ORA. **Tu fai il deployment e ripari
> gli errori trovati** — è il tuo mestiere, e ce ne sarà da fare: è un
> progetto giovane. Regole: NON tocchi una riga del codice Immaginia (Regola
> 7/20 — FreeFrame è un servizio a sé, se si rompe rompe solo se stesso);
> commit **MarcoDeliaBot** sul branch tuo; push prima della ricevuta
> (Regola 23); la chiave amministrativa di FreeFrame non si stampa mai in
> chat.

## COSA È FREEFRAME (in una frase)
Un Frame.io gratuito e self-hosted (MIT): carichi video/immagini/audio, i
client commentano attaccati al minuto esatto, approvano. È un'APPLICAZIONE
INTERA: database (PostgreSQL), coda (Redis), magazzino file (S3-compatibile),
convertitore video (FFmpeg). **Non gira su Vercel** — serve un piccolo server
sempre acceso.

## PASSO 1 — VALUTA PRIMA DI INSTALLARE (mezza giornata)
1. Leggi la repo di FreeFrame: requisiti esatti, versione, Stato di salute
   (issue aperte, release recenti, comunità viva).
2. **Verifica le licenze di TUTTO ciò che installi**: il codice è MIT, ma
   controlla dipendenze e asset uno per uno (la lista di ciò che è VIETATO
   per noi: tldraw, AGPL, pesi non commerciali — la stessa dei giorni scorsi).
3. Scegli l'hosting CON AUTO-STOP (decisione di Marco: «metti in pausa il
   server se non viene chiamato»): Fly.io con `auto_stop_machines = "stop"` o
   Railway serverless — la macchina SI SPEGNE da sola quando nessuno la usa e
   si riaccende alla prima richiesta. Si paga solo il tempo acceso: con poco
   uso il costo tende a zero. ⚠️ Documenta il COSTO A FREDDO: la prima
   richiesta dopo la pausa aspetta il riavvio (10-60 secondi) — va bene per
   uno strumento di revisione, ma va scritto.
4. ⚠️ I BACKUP con la macchina ferma: programma un risveglio pianificato
   (una volta al giorno) per il backup del database e dei file, verificato
   con un ripristino vero. Un backup che non parte perché la macchina dorme
   non è un backup.
5. Consegna parziale: `docs/FREEFRAME-DEPLOY-PIANO.md` (requisiti, hosting
   scelto, costi acceso/spento, piano di deploy) — poi procedi.

## PASSO 2 — DEPLOY (il giorno dopo)
1. Installa FreeFrame sul server scelto: PostgreSQL + Redis + storage (lo
   storage in produzione sarà il NOSTRO — in fase pilot va bene lo storage
   locale del servizio) + FFmpeg.
2. HTTPS con dominio nostro (es. `review.immaginia.com`) e marchio Immaginia
   (white-label: nome, logo, colori — FreeFrame lo supporta).
3. Crea il primo utente e due utenti di prova. Backup: configuralo IL PRIMO
   GIORNO (database + file caricati), verificato con un ripristino vero.
4. **Prove**: carica un video, commenta attaccato al minuto 00:42, apri da
   telefono, approva, scarica. Carica un'immagine e disegna sopra. Riavvia il
   server: niente perso.

## PASSO 3 — RIPARA GLI ERRORI: presenti, futuri e ipotizzati (mandato di Marco)
Gli errori che trovi in FreeFrame: li ripari TU (patch locali documentate in
`docs/FREEFRAME-PATCHES.md` — ogni patch con il perché e l'upstream dove
proporla). Marco aggiunge: **anche i problemi FUTURI e IPOTIZZATI**. Quindi:
1. Fai la **revisione dei rischi** del deployment: cosa rompe un riavvio, un
   aggiornamento di FreeFrame, un disco pieno, un video da 2 GB, dieci utenti
   contemporanei, un attacco alla pagina di login.
2. Per ogni rischio: o lo RIPARI ORA (script di guardia, limiti, aggiornamenti
   bloccati a versione nota) o lo DOCUMENTI in `docs/FREEFRAME-RISCHI.md` con
   la contromisura pronta.
3. **Timebox**: la revisione dei rischi è 1 giornata. I rischi che restano
   aperti vanno in lista con il costo stimato — decide Marco, non si allarga
   il perimetro da solo.

## PASSO 4 — RICEVUTA
`docs/FREEFRAME-DEPLOY.md` con: URL, versione installata, hash, licenze
verificate (codice E modelli/asset), costo hosting mensile, utenti di prova,
backup verificato, difetti trovati e patch. Voce 271 aggiornata in ROADMAP.
Poi push del branch e report — la verifica finale è di ZCode.

## CANCELLI
- Zero righe di Immaginia toccate.
- Nessuna spesa oltre il costo di hosting concordato (15€/mese).
- Nessuna chiave/segreto stampato in chat o commit.
- Se il deployment non è raggiungibile in HTTPS dopo 2 giorni di tentativi:
  STOP, report, decisione di Marco.
