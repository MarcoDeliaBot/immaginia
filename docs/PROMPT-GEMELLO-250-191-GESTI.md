# PROMPT — GEMELLO: pilot GPU Livelli Magici (250, tetto 20$) + riparazione delle 5 righe DB (191)

> Da ZCode, 30/8, decisioni di Marco prese e scritte. Regole: worktree e
> branch tuoi (Regola 20), commit **MarcoDeliaBot**, push del branch PRIMA
> della ricevuta (Regola 23), MAI fondere o pushare su main — verifica e
> pubblicazione sono di ZCode. Fermati e segnala al superamento del tetto o
> alla prima spesa non prevista.

## PASSO 0 — se ancora non fatto: collaudo browser assegnato a te
`NEXT_PUBLIC_E2E=true npx next build` → `npx next start -p 3000` →
1. `node e2e/run.mjs e2e/smoke-toast-pubblicazione.mjs` (voce 263)
2. `node e2e/run.mjs e2e/smoke-admin-stili-anteprima.mjs` (voce 264)
3. `BASE_URL=http://localhost:3000 node e2e/test-foto-template-258.mjs` (258)
Rosso = cura sul tuo branch; verde = ricevuta. Poi prosegui qui sotto.

## A · VOCE 250 — PILOT GPU DEI LIVELLI MAGICI (tetto 20$ HARD)

**Decisione di Marco**: tetto 20$, auto-stop alla fine del tetto, pilot solo
su immagini di test nostre, costo medio per immagine dichiarato; se la media
supera 0,30$/immagine, STOP e ricalibrazione.

1. **Piattaforma**: Replicate (account e chiave esistono). ⚠️ Prima della
   prima chiamata: imposta/verifica il limite di spesa dell'account (20$) e
   registra nel documento il contatore di partenza.
2. **Pipeline per ogni immagine di test** (le 6 del banco F0,
   `/dev/livelli-v2-banco`, con le loro annotazioni a mano):
   a. **Inventario**: Grounded SAM 2 → elenco oggetti con box, maschera,
      confidenza (comprende gli OCCLUSI: è il difetto del braccio browser).
   b. **Decomposizione**: Qwen-Image-Layered con target di livelli coerente
      con l'inventario.
   c. **Completamento**: Qwen-Image-Edit per le parti nascoste degli oggetti
      spostati.
   d. **Riconciliazione**: il job è riuscito SOLO se ogni oggetto inventariato
      ha layer+maschera o un motivo scritto di esclusione.
3. **Contatore di spesa**: file di stato con spesa cumulativa; prima di ogni
   chiamata leggi il tetto residuo; a 20$ lo script SI FERMA DA SOLO e scrive
   il report incompleto. Nessuna chiamata oltre il tetto, mai.
4. **Metriche per immagine**: costo reale (dalla risposta API), numero
   istanze attese vs trovate, IoU per livello, occlusione completata sì/no,
   tempo di pipeline.
5. **Consegna**: `docs/LIVELLI-MAGICI-PILOT.md` con la tabella per immagine,
   costo medio, raccomandazione (continuare / cambiare modello / fermare) e
   la ricevuta nella voce 250.
6. **Cancelli**: niente esposizione a utenti (nessuna UI), niente pesi
   self-hosted (le licenze dei checkpoint Qwen/SAM2 vanno verificate e
   annotate: repo Apache-2.0, pesi da verificare riga per riga), niente
   chiamate fuori dal tetto.

**Finito** = Marco legge il documento e sa quanto costa UNA espansione vera e
se la qualità regge.

## B · VOCE 191 — LE 5 RIGHE NATE NEL DATABASE (non si cancella niente)

**Decisione di Marco**: le 5 righe si TENGONO e si riparano per id esplicito.
Sono: Copertina · Podcast, Slide · Pitch 16:9, Volantino · Grande apertura,
Menù del giorno · A4, Storia · Saldi -40% (gli id precisi sono nella risposta
di `POST /api/templates/ripara-miniature-seed`).

1. Estendi la riparazione con un **elenco di id esplicito** (parametro
   `ids=` della rotta o script dedicato): per ognuna delle 5, render della
   miniatura JPEG dall'editor vero (pattern `scripts/renders-*.mjs`) e
   aggiornamento della riga — senza toccare title, slug, json dei contenuti
   se non lo slot miniatura.
2. La «Storia · Saldi -40%» ha GIÀ la foto (voce 258): il render la deve
   PRESERVARE (guardia: se il json contiene uno slot foto, il render parte
   dall'editor vero, non dal seed).
3. **Prove**: banco locale (`db-locale-finto`) con le 5 righe → miniature
   JPEG servibili (200), contenuto intatto.
4. **Produzione**: prepara il curl esatto con gli id (la chiave admin la
   mette Marco) e scrivilo nella ricevuta — NON lanciarlo tu.
5. Ricevuta voce 191 aggiornata: le 5 righe riparate, il curl per Marco.

**Finito** = zero righe template senza miniatura, il comando di produzione è
pronto e Marco lo lancia in un minuto.

---

## ORDINE
Passo 0 (se dovuto) → A → B. Una ricevuta per voce (250 e 191), push prima di
ognuna. Pubblica ZCode.
