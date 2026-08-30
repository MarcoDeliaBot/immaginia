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
3. Scegli l'hosting: un mini-server (VPS ~5€/mese) o Railway/Fly. Marco ha
   approvato UNA spesa piccola di hosting: **documenta il costo esatto prima
   di installare** — se supera 15€/mese, fermati e segnala.
4. Consegna parziale: `docs/FREEFRAME-DEPLOY-PIANO.md` (requisiti, hosting
   scelto, costo, piano di deploy) — poi procedi.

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

## PASSO 3 — RIPARA GLI ERRORI (come concordato con Marco)
Gli errori che trovi in FreeFrame: li ripari TU (patch locali documentate in
`docs/FREEFRAME-PATCHES.md` — ogni patch con il perché e l'upstream dove
proporla). Se un difetto è troppo grosso (settimane di lavoro), STOP e
segnala: non diventare manutentore perpetuo di un progetto altrui.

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
