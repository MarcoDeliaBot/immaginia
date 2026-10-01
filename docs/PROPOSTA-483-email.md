# PROPOSTA 483 — l'email del preavviso (voce 102)

**Stato: proposta, non codice.** La lettera 483 vieta di mandare email: questa
nota consegna a Marco i tre pezzi della decisione — il mittente che esiste
già, chi manda e quando (serve un lavoro programmato), e il testo proposto.

## 1 · Il mittente che esiste già

`src/lib/send-email.ts`: invio transazionale con **nodemailer** sull'SMTP di
casa (`SMTP_HOST` · `SMTP_PORT` · `SMTP_USER` · `SMTP_PASS`), mittente
`EMAIL_FROM` (es. «Immaginia <info@immaginia.com>»), con fallback a Resend se
l'SMTP non è configurato. La configurazione arriva prima dal pannello Admin
(database) e poi dall'ambiente. Oggi il modulo porta già sei email
transazionali (reset, verifica, invito team, palchi, **pagamento fallito** —
l'ultima è la più vicina per materia: nasce da una riga d'abbonamento). Per il
preavviso si aggiungerebbe un `sendPreavvisoEmail(opts)` sullo stesso
schema: destinatario, data, prezzi — niente allegati, niente nuovo
trasporto.

## 2 · Chi manda e quando (il pezzo che manca)

**Serve un lavoro programmato, e oggi il progetto ne ha già la forma**: su
Vercel esiste un cron (`vercel.json` → `crons` → `/api/cron/cestino`, ogni
giorno alle 04:00 UTC). La proposta:

- una rotta nuova `/api/cron/preavvisi` (protetta come quella del cestino),
  agganciata allo stesso cron giornaliero delle 04:00;
- ad ogni corsa: select delle righe `subscriptions` attive; per ognuna il
  calcolo che esiste già — `preavvisoDellaRiga(process.env, riga, oggi,
  primaAttivazionePagata(...))`, la stessa funzione di `/subscriptions/current`
  e delle superfici (una sola regola, zero derivationi nuove);
- **l'email parte una volta sola per aumento**, il giorno in cui
  `preavviso.dovuto` diventa vero (30 giorni prima di `quando`): il cron del
  giorno dopo trova `giorni` minore e non rimanda. Per la memoria «già
  avvisato» servono alternative che Marco sceglie (nessuna migrazione qui):
  (a) una colonna `preavvisoInviatoAlle` su `subscriptions` — **richiede una
  migrazione**, fuori dalla 483; (b) il metadata dell'abbonamento Stripe, se
  il passaggio-fascia non lo sovrascrive; (c) accettare l'idempotenza morbida:
  il cron marca su un archivio di log esistente (registro generazioni) e a
  ogni avvio salta gli indirizzi già presenti per lo stesso `quando`;
- i prezzi nell'email arrivano da `preavviso.attuale`/`preavviso.prossimo`
  (la tavola del listino) — nessuna cifra scritta a mano;
- chi ha l'account: la stessa persona della riga (email del token), nella
  lingua dell'interfaccia se la riga la conserva, altrimenti italiano.

## 3 · Il testo proposto (it; le altre lingue dalla famiglia `account.preavviso.*`)

> **Oggetto**: Il tuo piano Immaginia cambierà prezzo il {data}
>
> Ciao {nome},
>
> ti scriviamo perché il prezzo del tuo piano **{piano}** cambierà.
>
> Dal **{data}** il costo passerà da **{vecchio}** a **{nuovo}** per
> {periodo}. Nessuna azione è richiesta: il piano continua a funzionare
> esattamente come oggi, e continuerai a ricevere quello che il tuo piano
> include.
>
> Se preferisci, puoi cambiare piano o periodicità prima di quella data dal
> tuo [pannello account]({url_account}): il prezzo del tuo periodo corrente
> non cambia finché il rinnovo non scatterà.
>
> Grazie per il lavoro che fai con Immaginia,
> il team Immaginia

Nota di coerenza: è lo stesso messaggio delle due superfici già consegnate
(`/account` e `/prezzi`), con le stesse cifre di `preavviso.ts` — tre superfici,
una sola verità (voce 102). Le cifre non si scrivono mai nella mail a mano.
