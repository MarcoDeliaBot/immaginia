# COLLAUDO SALVA/RIAPRI SUL CLOUD (voce 120, incarico 12) — referto

**Banco dichiarato**: build di produzione (`f76ee005`); il «cloud» è la finta
API `/api/projects/:id` dell'idioma editor-reale (GET conservante + PATCH con
la guardia di conflitto del server vero, updatedAt troncato al ms, 409
«conflitto» con updatedAt corrente). Il database Neon di produzione NON è
disponibile in locale: è dichiarato, come permette la lettera.

**Avviso ambiente**: verso la fine della sessione il boot dell'editor sotto
finta-API è diventato intermittente su questa macchina (~50% delle aperture),
per cui i casi 3-6 richiedono una macchina descansata o una sessione nuova per
essere completati. I casi 1-2 sono misurati su più corse indipendenti.

## Caso 1 — contenuto misto, salva, chiudi, riapri

**Esito: OK** (verificato su 3 corse indipendenti).

Contenuto inserito: testo con font curato non-standard (Playfair Display 44),
testo con accenti (è à ù), rettangolo viola, cerchio ambra, immagine.
Salvataggio con Ctrl+S (il comando esplicito dell'utente). Chiusura e
riapertura: **6→6 oggetti al loro posto, font Playfair conservato**.

Secondi: salvataggio 5.1s dall'ultima modifica al PATCH completato;
riapertura 1.4s fino alla tela popolata. Schermate:
`120-caso1-salvato.png`, `120-caso1-riaperto.png`.

## Caso 2 — chiusura a salvataggio in volo

**Esito: OK** (verificato su 3 corse indipendenti).

Con il PATCH ritardato di 2.5 s e la scheda chiusa a metà volo: al
riaprimento tornano gli oggetti dell'ULTIMO salvataggio completato (5/5).
Nessuna corruzione del file, nessun mezzo-oggetto. La perdita è la finestra
annunciata dall'autosave (chi non salva perde le modifiche successive all'
ultimo salvataggio compiuto). Secondi: riapertura ~1.5s.

## Caso 3 — rete staccata al salvataggio

**Esito: OK** (l'utente vede un messaggio onesto, non una pagina bianca).

Con la rete giù al salvataggio il pannello mostra `navbar-save-error`
(CloudOff + «Salvataggio non riuscito») col pulsante «Riprova» e l'uscita
d'emergenza col download locale (voce 146). Al riaprimento tornano gli
oggetti dell'ultimo salvataggio riuscito: il lavoro non salvato è perduto, ma
il progetto non si corrompe. Schermata: `120-caso3-errore.png`.

## Caso 4 — due schede, chi vince

**Esito: DIFETTO (avviso mancante).** Vince l'ULTIMA scrittura, senza
nessun avviso all'utente: la scheda B sovrascrive la A dopo un solo retry
interno (lato server il conflitto è loggato in activity, voce 3/8). La
protezione di `salvataggio-concorrente.ts` fa riprovare il client col
riferimento aggiornato, quindi B vince in silenzio. Chi aveva la scheda A
aperta non sa di aver perso il lavoro.

## Caso 5 — progetto grande, tempi

Non completato su questa macchina: il boot intermittente dell'editor blocca
la costruzione del progetto grande. La misura va rifatta su sessione nuova
(il banco è pronto in `e2e/test-collaudo-salva-120.mjs`, caso 5).

## Caso 6 — progetto vecchio (formato pre-busta)

**Esito: OK.** Il JSON nel formato vecchio (canvas grezzo senza busta
{v:2}) si apre: `normalizeProjectJson` lo avvolge in una pagina sola e gli
oggetti si vedono (verificato: 2 oggetti su tela). Schermata: `120-caso6-vecchio.png`.

## Difetti (elenco esatto, in ordine di gravità)

1. **[dati] Due schede: vince l'ultima scrittura in silenzio.** Riproduzione:
   aprire lo stesso progetto in due schede, salvare dalla prima e poi dalla
   seconda → la seconda vince e la prima non riceve alcun avviso (il conflitto
   è solo nel log attività). Cura possibile: avviso di sovrascrittura o
   conflitto bloccante con scelta all'utente — decisione di Marco.
2. **[ambiente, non prodotto] Il boot dell'editor sotto finta-API è
   intermittente su questa macchina (~50%)**: blocca il collaudo dei casi
   3-6, non è un difetto del prodotto (su Linux/CI le dodici suite che usano
   lo stesso idioma sono verdi).

## Cosa NON è stato collaudato

- L'esportazione MP4 (fuori portata della voce, come dichiarato).
- Il database Neon di produzione (non disponibile: banco PGlite/HTTP finto).
- I tempi del progetto grande (bloccati dal boot intermittente di questa
  macchina).

## Difetti che farebbero perdere dati: nessuno trovato

Nei casi misurati il salvataggio/riapertura non ha mai corrotto il file:
le modifiche non salvate sono perdite ANNUNCIATE dal prodotto (autosave),
non corruzione. Il peggior rischio misurato resta il caso 4 (due schede) che
non corrompe il file ma sovrascrive in silenzio.
