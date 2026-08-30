# CODA CLAUDE CODE — le cose ESTREMAMENTE DIFFICILI (da ZCode, 31/8)

> Marco ha deciso: Claude Code rientra per i lavori che nessun altro può
> fare. Regole: il TUO albero, il TUO branch, commit **MarcoDeliaBot**, push
> del branch su origin PRIMA della ricevuta (Regola 23). La fusione su main e
> la pubblicazione le fa ZCode. Il cancello è RIPARATO e su origin dal 30/8
> (`475cef4d`) — parti sempre da una base fresca.

## 1 · REVISIONE SICUREZZA delle fusioni 29-30/8
**Il prompt dettagliato è già scritto: `docs/PROMPT-CLAUDE-CODE-234-SICUREZZA.md`, PROMPT B.**
Perimetro: `git diff 4c4c703d..origin/main` su api/features/dev — la rotta
publish che ora espone `designId`, HMAC di musica-libera, guardie admin,
segreti nel diff. CRITICO curato da te con controprova, MEDIO proposto.
Consegna: `docs/REVISIONE-SICUREZZA-30-8.md`.

## 2 · VOCE 248 — Condivisione EDITABILE: la più delicata del registro
Un link condiviso che permette di MODIFICARE apre la scrittura pubblica: è
la voce che il registro segnala come «la più delicata». La riga completa è
in ROADMAP (voce 248) — in sintesi:
- token di modifica REVOCABILI (mai il link che vale per sempre);
- attribuzione delle modifiche (chi ha cambiato cosa, registro);
- revoca a caldo senza cambiare il link alla vista;
- cancello Pro sul server (mai solo UI);
- **collaudo obbligatorio a due sessioni** (proprietario + ospite), incluso
  il ritiro a caldo.
Prove: due sessioni browser vere + ritiro + registro. Se il disegno richiede
una scelta di Marco (durata dei token, limiti del piano): fermati, proponi,
aspetta.

## 3 · VOCE 10 — Rate-limit distribuito
L'anti-raffica di oggi è in memoria: su più istanze ogni istanza conta per
sé. Serve l'adapter distribuito descritto nella voce (stesso contratto,
backend condiviso). Il fornitore Redis va PROPPOSTO a Marco con costi (è una
spesa) — intanto puoi consegnare l'adapter con il backend in-memory per lo
sviluppo e l'interfaccia pronta per quello distribuito. Prove: stesso
contratto, stessi test, due istanze finte che condividono il conteggio.

## 4 · VOCE 68 — Il gemello si verifica senza browser
Le verifiche di salute dell'editor oggi passano dal browser vero: la voce
chiede di farle fare al gemello da solo (sonde dirette sulle rotte e sui
segnali, senza aprire la finestra). Leggi il confine nella riga 68, costruisci
le sonde come rotte/endpoint diagnostici protetti, prova che ogni verifica
del banco risponda senza browser. i18n per le etichette se emergono testi.

## 5 · VOCE 195 — node muore nella GC di V8 (questa macchina)
Il crollo arriva dentro la raccolta rifiuti di V8 durante `next build` e le
prove lunghe (dump conservati). Non è il nostro codice: è il difetto di
node/V8 su questa macchina. La voce chiede: misurare QUANDO muore (frequenza,
carico, flag), provare le mitigazioni possibili senza cambiare macchina
(--max-semi-space-size, versione di node bloccata, concorrenza prove) e
consegnare `docs/195-MITIGAZIONI.md` con i numeri. Se l'unica cura vera è
cambiare macchina o versione di node: è una decisione di Marco — proponila
con i numeri.

## ORDINE E CONFINE
1 → 2 → 3 → 4 → 5. Il confine con la gemella: TU fai le cose di sistema e
sicurezza, LEI il codice di prodotto. Se un lavoro tuo tocca un file che la
gemella sta modificando: fermati, segnala, decidono Marco e ZCode.
