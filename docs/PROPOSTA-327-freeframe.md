# PROPOSTA 327 — FreeFrame: la revisione video self-hosted (voce 271)

**Misurata**: 5/9/2026, base `origin/main`@`53fb78aa`. **Zero file di produzione toccati** — un solo documento.

**Verdetto in una riga**: la voce 271 NON è una funzione da costruire dentro
Immaginia — è il **deploy di FreeFrame (MIT), strumento esistente, come
servizio ISOLATO** su un mini-server, deciso da Marco il 30/8 («si installa
ora, lo fa Claude Code»). L'unica spesa è il mini-server (~5-15 €/mese, da
confermare); zero servizi SaaS a pagamento. La fase 2 (collegare gli utenti di
Immaginia) parte SOLO se il pilot è davvero usato. Nel repository non entra
niente: l'isolamento È il progetto («se si rompe, Immaginia non sa nemmeno chi
è»).

## 1 · Cosa dice la voce, con la citazione esatta

`docs/DOVE-SIAMO.md:1264-1271` — §109 · 271 · «FreeFrame: revisione video
self-hosted, servizio separato» · 🟡 PARZIALE · 🤖 Io, *decisione di Marco del
30/8: si installa ora, lo fa Claude Code*:

> «Stato: 🔴 NON INIZIATA. Tipi: ✨ nuova implementazione · 🎬 video · 🤝
> collaborazione. Deploy self-hosted di FreeFrame (MIT) come servizio ISOLATO
> (niente dentro il monolite: se si rompe, Immaginia non sa nemmeno chi è),
> white-label con il nostro dominio, utenti di prova, HTTPS e backup. Claude
> Code fa il deployment e ripara gli errori trovati. ⚠️ L'hosting richiede un
> mini-server (il convertitore video non gira su Vercel): ~5-15€/mese, spesa
> da confermare. Fase 2: integrazione utenti con Immaginia SOLO se il pilot è
> usato. Prove: deploy in HTTPS, video caricato e commentato al minuto, backup
> verificato.»

Conferma della lettura della lettera, con una precisazione: **il lavoro è un
deployment**, non uno sviluppo. «Fa Claude Code» è già scritto — il Gemello
propone la sequenza e i cancelli, non esegue installazioni su server.

## 2 · Cosa esiste già nell'app (misurato) — e perché NON serve costruire

- **Commenti di revisione a PIN**: `reviewComments` (`src/db/schema.ts:254`)
  ha coordinate normalizzate x/y (0..10000), autore o ospite (`guestName`),
  legame con link protetti (`shareId`) e stati di revisione
  (`projectReviewStates`) — rotte in `collaboration.ts` con ruoli
  viewer/commenter/approver/editor. **È l'ancoraggio a POSIZIONE per i design,
  e non ha nessun concetto di timestamp**: copre la grafica, non il video.
- **Studio Video**: esiste un editor video completo nel browser
  (`src/features/video/`: documento, clip-edit, clip-speed, catena-filtri,
  history…) con timeline, testo, musica, filtri ed export — produce file video
  che finiscono nello storage dell'utente.
- **Storage video**: i file dei progetti vivono già nello storage dell'app con
  quote per piano; il formato esportato dallo studio è video standard (mp4/webm).

**Conclusione onesta**: chi vuole farsi recensire un video ha già il file; gli
manca un POSTO dove il cliente lo guarda, commenta «al minuto 0:42» e vede le
versioni. Costruire quella stanza dentro il monolite significherebbe un
player+commenti+versioni+convertitore (il convertitore NON gira su Vercel) —
esattamente ciò che la voce esclude: si installa FreeFrame fuori, e si valuta
l'integrazione solo dopo.

## 3 · La proposta (deployment-first, zero SaaS)

### Fase 0 — il pilot (questa voce)

1. **Marco conferma la spesa**: mini-server da 5-15 €/mese (il convertitore
   video esclude Vercel per costruzione).
2. **Deploy isolato di FreeFrame (MIT)** sul mini-server, in Docker: applicazione
   + convertitore; nulla tocca il database o lo storage di Immaginia.
3. **White-label**: dominio dedicato (es. `review.immaginia.com`), HTTPS con
   certificati automatici, logo e colori.
4. **Utenti di prova**: 2-3 account (Marco + due collaboratori), niente legame
   con gli account Immaginia in questa fase.
5. **Backup**: dump giornaliero del volume dati con verifica di ripristino —
   il commit dei commenti di un cliente non deve dipendere da un disco unico.

**Cancelli di collaudo (dal confine della voce)**: HTTPS raggiungibile · video
caricato e commentato AL MINUTO · backup verificato ripristinandolo.

**Stima**: 2-4 giorni lavorativi di deployment/verifica per Claude Code, dopo
la conferma di spesa di Marco. Zero giorni di codice nel repo Immaginia.

### Fase 2 — integrazione con Immaginia (SOLO se il pilot è usato)

- Dal menu «Condividi» di un progetto video: voce «Invia a revisione» che crea
  il progetto FreeFrame e restituisce il link ai revisori — un ponte di UNA
  chiamata, non una fusione: gli account restano separati finché il pilot non
  dimostra il valore.
- Residuo dichiarato: i commenti con timestamp vivranno in FreeFrame, NON in
  `reviewComments` (che resta l'ancoraggio a posizione per i design). Se un
  giorno si volesse l'ancoraggio al tempo dentro l'app, servirebbe una colonna
  nuova → migrazione → lettera con il Cantiere.

## 4 · «Self-hosted», valutato esplicitamente

- **Nessun servizio a pagamento centrale**: FreeFrame è MIT, gira sul
  mini-server di Marco; l'unico costo è il server stesso (già stimato nella
  voce: 5-15 €/mese).
- **Nessun dato in mano a terzi**: i video dei clienti restano su
  infrastruttura di Marco — coerente col «privacy-first» scritto nel BRAND.md.
- **Il fallimento è contenuto**: servizio separato vuol dire che se FreeFrame
  muore, l'editor, i planner e la community non se ne accorgono — e la
  revisione torna a farsi col file scaricato, come oggi.
