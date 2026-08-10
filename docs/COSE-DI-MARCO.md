# Le cose che deve fare Marco — prompt pronti da dare a ChatGPT Cowork

> Scritto l'**8 agosto 2026** su sua richiesta: «*per le cose mie prepara i
> prompt operativi che le faccio fare a chatgpt cowork*».
> **Riletto e riordinato l'8/8 in serata**, dopo che la prima voce è stata fatta.
>
> ⚠️ **Le tre regole di questo file.**
> 1. Ogni voce dice **perché** serve, **cosa succede se non si fa**, quanto
>    tempo prende, e porta un prompt **autosufficiente**: chi lo esegue non ha
>    visto la conversazione, quindi dentro ci sono indirizzi e nomi esatti.
> 2. Ogni prompt porta **il modo di verificare da soli** che sia servito a
>    qualcosa. Un'istruzione senza verifica produce un «fatto» che nessuno ha
>    misurato.
> 3. **Nessun prompt chiede di rimandare un segreto in chat.** Password e
>    stringhe di connessione si spostano da dove stanno a dove servono, senza
>    passare da una conversazione — che resta scritta.
>
> ⚠️ E una regola per chi aggiorna questo file: **quando una voce è fatta, si
> sposta in fondo con la data e la misura**. Un documento che continua a
> chiedere una cosa già fatta smette di essere letto.

---

## 1 · La stringa di connessione del ramo `prova-cestino` — ⛔ **NON BASTA PIÙ**

> ⛔ **Aggiornato il 10 agosto 2026: questo passo da solo NON sblocca più
> niente.** La stringa di connessione serviva a far girare la prova a fuoco del
> cestino, e quella prova — nella forma descritta più sotto — è stata **ritirata
> perché pericolosa** (il perché è nel riquadro in fondo a questa sezione).
> Serve prima un **bucket o un prefisso R2 isolato**, che non esiste ancora ed è
> lavoro mio, non tuo. **Non fare niente per questa sezione**: te la ripropongo
> quando l'isolamento c'è. La lascio scritta perché ne parliamo da giorni e
> sparire senza spiegazione sarebbe peggio.

**Perché.** Il codice che cancella i progetti scaduti **non ha mai cancellato
una riga vera**, e non può farlo prima del 6 ottobre 2026: la regola stessa lo
impedisce. Per vederlo funzionare prima serve un database di prova, creato l'8/8
su Neon: si chiama **`prova-cestino`**, è una copia di `production`, e **si
autodistrugge il 15 agosto 2026**.

Manca solo la stringa di connessione dentro `C:\immaginia\.env.local`. È una
password, quindi non la tocco io.

**Cosa succede se non si fa.** Il ramo scade il 15/8 e la prima prova vera
diventa il **6 ottobre**, in produzione, sui progetti di persone vere. Non è
drammatico — il codice è provato in ogni altro modo possibile — ma è la
differenza fra «l'ho visto funzionare» e «dovrebbe funzionare».

**Quanto ci vuole.** Un minuto, e conviene farlo **a mano**: così il segreto non
passa da nessuna conversazione.

1. Vai su
   https://console.neon.tech/app/projects/rough-wind-63630070/branches/br-gentle-hall-as6nazxv/
2. Nel riquadro della connessione premi **Copy snippet** (l'icona accanto a
   «Show password»).
3. Apri `C:\immaginia\.env.local` e aggiungi una riga: `DATABASE_URL=` seguito
   da quello che hai copiato.

### ⛔ La vecchia procedura è stata RITIRATA il 10 agosto 2026. Non rimetterla.

**Cosa diceva.** «Fai la prova **senza** le variabili `STORAGE_*`: senza, il
codice usa da sé un magazzino finto il cui `delete()` non fa niente, quindi non
può toccare i file veri.»

**Perché era pericolosa.** Quel `delete()` non faceva niente, ma **riusciva**.
La potatura ne concludeva che il file era stato tolto e proseguiva: cancellava
le righe di `user_file`, faceva scendere i contatori dello spazio e portava via
la riga del progetto — mentre l'oggetto era ancora nel bucket, ormai **pagato e
senza più nessuna traccia**. Cioè la prova avrebbe toccato i dati sul serio,
esattamente al contrario di quello che questa pagina prometteva.

Dal 10/8 il codice si difende da solo: un magazzino non configurato **ferma** le
operazioni distruttive invece di lasciarle passare in silenzio. Ma la procedura
qui sopra resta sbagliata, e va detto perché sta scritta in vecchie
conversazioni.

> ⛔ **REGOLA, DA OGGI: nessuna prova distruttiva senza un bucket R2 — o almeno
> un prefisso — davvero isolato dalla produzione.**
> Il **database** si ramifica in un clic, il **magazzino dei file no**: quel
> bucket è uno solo ed è condiviso con il sito vivo. «Togliere una variabile
> d'ambiente» non è isolamento: è una scommessa su come si comporta il codice
> quando quella variabile manca — e quella scommessa l'abbiamo già persa una
> volta.

**Quindi la prova a fuoco del cestino resta aperta**, e non è più una riga da
aggiungere a `.env.local`: serve un bucket o un prefisso di prova. È un lavoro
nuovo, non ancora fatto.

---

## 2 · Il consumo di Neon e la carta — **dal 30 agosto 2026, non prima**

**Perché.** C'è una carta collegata a Neon. Marco ha chiesto di ricontrollare il
consumo e, se è crollato, tornare al piano gratuito e togliere la carta. La
migrazione su ServerPlan è stata scartata: lì c'è solo MySQL.

**Misurato l'8/8**, così il confronto dopo ha un punto di partenza:

| | dal 1 agosto 2026 |
|---|---|
| Calcolo | **37,89 CU-ore** |
| Spazio | 0,07 GB (92,27 MB sul progetto) |
| Trasferimento | 0,05 GB |
| Rami | 3 — `production`, `staging`, `prova-cestino` (quest'ultimo sparisce il 15/8) |

**Da fare il 30 agosto**, non adesso:

```
Apri https://console.neon.tech/app/org-restless-queen-65289255/billing
e leggi il consumo del mese.

Confronta con il rilevamento dell'8 agosto 2026: 37,89 CU-ore di calcolo,
0,07 GB di spazio, 0,05 GB di trasferimento (dal 1 agosto, quindi otto giorni).

Domanda a cui rispondere: il consumo sta dentro i limiti del piano gratuito di
Neon? Se sì, riporta il progetto al piano gratuito e togli la carta.
Se no, di' di quanto si sfora e su quale voce — e NON toccare niente.
```

---

## 3 · Rami, pull request e issue — **una decisione, non un lavoro**

**Perché.** Sono sul profilo GitHub di Marco, e chiuderli è un gesto pubblico:
non lo faccio io. Misurati uno per uno il 4/8, così la decisione parte dai dati.

| Cosa | Stato misurato | Cosa direi io |
|---|---|---|
| ramo `fix-styled-line-color` | 7 file, 224 righe, del **20 luglio**, **444 commit indietro** | non si unisce più: chiudere |
| ramo `stabilize-beta-security` | 21 file, 2.451 righe, **445 commit indietro** | è di sicurezza, quasi certamente superato dalle correzioni del 29/7 e 3/8 — ma prima di buttarlo vale un'occhiata |
| altri due rami `agent/*` | un commit ciascuno, mai uniti | chiudere |
| PR **#7** | un solo documento, 462 righe, **nessun codice** | unirla non rischia niente: decidere se il documento vale |
| PR **#8** | un template + 117 righe, 88 commit indietro ma tocca **solo file di template** | la più recuperabile: sarebbe l'undicesimo modello |
| issue **#3** (MCP remoto) | **completata il 7/8** | si chiude e basta |
| issue **#4, #5, #6, #9** | aperte davvero | restano |

**Cosa succede se non si fa.** Niente, tecnicamente. Ma sono nove cose aperte
sul profilo pubblico del progetto, e chi ci arriva le legge come lavoro
abbandonato.

---

## 4 · Gli otto prezzi su Stripe — **l'ultima cosa che manca per incassare**

**Perché.** Il codice del checkout è finito e provato (blocco L4, 8/8): sceglie
fra otto prezzi, riconosce la fascia dal prezzo davvero pagato, non elabora due
volte lo stesso evento e assegna i 500 posti uno per uno. Quello che non esiste
sono **i prezzi veri su Stripe**: senza, il checkout rifiuta con «Prezzo non
configurato» invece di far pagare la cifra sbagliata — è la scelta giusta, ed è
anche il motivo per cui oggi non incassa nessuno.

**Cosa succede se non si fa.** Niente si rompe: Pro e Ultra restano marcati «in
arrivo» e nessuno può comprare. È l'unico punto fra tutti quelli aperti che
separa il prodotto dal primo euro.

**Quanto ci vuole.** Mezz'ora, quasi tutta di copia-incolla.

**Che cosa NON deve fare chi esegue:** non toccare il codice, non attivare i
piani. La riga che li accende (`PIANI_A_PAGAMENTO_ATTIVI`) sta nel codice e la
giro io **in un commit**, dopo che i prezzi esistono — girarla prima farebbe
indicizzare a Google «0 €» mentre il checkout ne chiede 5,90.

### Il prompt, da dare così com'è

```
Devi creare, dentro Stripe, due prodotti e otto prezzi ricorrenti in EURO per
immaginia.com; poi copiare i loro identificativi su Vercel e registrare un
webhook. Non toccare nient'altro. Non cancellare prodotti o prezzi esistenti.

── 0. ENTRARE, E CONTROLLARE DOVE SEI ──
Apri il browser e vai su https://dashboard.stripe.com

⚠️ L'ACCESSO NON LO FAI TU. Se compare una richiesta di email, password, codice
a due fattori o un'app di autenticazione: FERMATI e chiedi a Marco di entrare
lui. Non inserire credenziali, non chiederle, non salvarle da nessuna parte.

Prima di creare qualunque cosa, verifica due cose e scrivile nel resoconto:
  a) di essere nell'account di **Immaginia / immaginia.com** — il nome
     dell'account si legge in alto a sinistra. Se ce n'è più di uno, scegli
     quello di Immaginia; se non è chiaro quale sia, FERMATI e chiedi.
  b) di essere in modalità **LIVE, non Test**. Stripe tiene due mondi separati:
     un prezzo creato in Test non esiste per il sito vero, sembra fatto e non
     funziona. C'è un interruttore Test/Live in alto a destra (in italiano di
     solito «Modalità test»): deve risultare SPENTO.
⚠️ Se non riesci a stabilire con certezza in quale delle due modalità ti trovi,
fermati e chiedi: creare gli otto prezzi nel mondo sbagliato costa mezz'ora e
non dà nessun errore.

── 1. I DUE PRODOTTI ──
https://dashboard.stripe.com/products
Crea, se non esistono già:
  · «Immaginia Pro»
  · «Immaginia Ultra»

── 2. GLI OTTO PREZZI ──
Tutti: valuta EURO, ricorrenti (subscription), IVA INCLUSA nell'importo.
Se il modulo offre una scelta tipo «il prezzo include le tasse» / «tax
behavior», scegli INCLUSIVA. Se quell'opzione non compare, lasciala com'è e
scrivilo nel resoconto finale: è una cosa che va saputa, non indovinata.

Sul prodotto «Immaginia Pro», SEI prezzi:
  1. 5,90 €  · ogni mese  · descrizione interna: "Pro promo primi 500 mensile"
  2. 59,00 € · ogni anno  · descrizione interna: "Pro promo primi 500 annuale"
  3. 7,90 €  · ogni mese  · descrizione interna: "Pro primo anno mensile"
  4. 79,00 € · ogni anno  · descrizione interna: "Pro primo anno annuale"
  5. 8,90 €  · ogni mese  · descrizione interna: "Pro rinnovo mensile"
  6. 89,00 € · ogni anno  · descrizione interna: "Pro rinnovo annuale"

Sul prodotto «Immaginia Ultra», DUE prezzi:
  7. 14,99 €  · ogni mese · descrizione interna: "Ultra mensile"
  8. 149,00 € · ogni anno · descrizione interna: "Ultra annuale"

⚠️ Gli importi sono esatti e non si arrotondano: 5,90 e non 5,99; 59,00 e non
58,80. Sono la sorgente canonica del sito (features/prezzi/listino.ts) e la
pagina pubblica /prezzi mostra già quelle cifre.
⚠️ Tre prezzi mensili diversi per lo stesso piano NON sono un errore: il Pro
costa 5,90 ai primi 500 iscritti, 7,90 il primo anno a tutti gli altri, e 8,90
dai rinnovi in poi. È scritto sulla pagina dei prezzi.

Di ognuno copia l'identificativo, che comincia per `price_`.

── 3. LE VARIABILI SU VERCEL ──
Apri https://vercel.com/dashboard e vai al progetto **immaginia** → Settings →
Environment Variables. Vale la stessa regola del passo 0: se chiede l'accesso,
FERMATI e chiedi a Marco — non inserire credenziali.
Ambiente: Production. Crea queste dieci variabili:

  STRIPE_PRICE_PRO_MESE_PROMO   = price_… (il prezzo n.1, 5,90 mensile)
  STRIPE_PRICE_PRO_ANNO_PROMO   = price_… (n.2, 59 annuale)
  STRIPE_PRICE_PRO_MESE_ANNO1   = price_… (n.3, 7,90 mensile)
  STRIPE_PRICE_PRO_ANNO_ANNO1   = price_… (n.4, 79 annuale)
  STRIPE_PRICE_PRO_MESE         = price_… (n.5, 8,90 mensile)
  STRIPE_PRICE_PRO_ANNO         = price_… (n.6, 89 annuale)
  STRIPE_PRICE_ULTRA_MESE       = price_… (n.7, 14,99 mensile)
  STRIPE_PRICE_ULTRA_ANNO       = price_… (n.8, 149 annuale)
  STRIPE_SECRET_KEY             = la chiave segreta LIVE (comincia per sk_live_)
  STRIPE_WEBHOOK_SECRET         = si ottiene al passo 4, torna qui dopo

⚠️ I nomi vanno copiati LETTERA PER LETTERA: il codice li cerca esattamente
così, e uno sbagliato non dà nessun errore visibile — dà un checkout che
rifiuta. Attenzione alla differenza fra `STRIPE_PRICE_PRO_MESE` (rinnovo) e
`STRIPE_PRICE_PRO_MESE_ANNO1` (primo anno).
⚠️ Marca «Sensitive» SOLO `STRIPE_SECRET_KEY` e `STRIPE_WEBHOOK_SECRET`. Gli
otto `price_…` NON sono segreti: marcarli sensibili li renderebbe illeggibili
anche al proprietario, ed è già successo con un'altra chiave.

── 4. IL WEBHOOK ──
https://dashboard.stripe.com/webhooks → aggiungi un endpoint.
  Indirizzo: https://www.immaginia.com/api/subscriptions/webhook
  Eventi da iscrivere, questi SETTE e solo questi:
    checkout.session.completed
    invoice.payment_succeeded
    invoice.payment_failed
    customer.subscription.updated
    customer.subscription.deleted
    charge.refunded
    charge.dispute.created
Poi copia il «signing secret» dell'endpoint (comincia per whsec_) e mettilo su
Vercel come STRIPE_WEBHOOK_SECRET.
⚠️ `charge.refunded` e `charge.dispute.created` servono a togliere i mesi di Pro
regalati a chi ha invitato qualcuno che poi si è fatto rimborsare. Il codice c'è
già; senza l'iscrizione Stripe non manda l'evento e quel ramo resta muto.

── 5. IL RIDISPIEGAMENTO ──
Le variabili nuove valgono dal primo deploy successivo:
https://vercel.com → progetto immaginia → Deployments → l'ultimo → «Redeploy».

── COME VERIFICARE DA SOLI CHE SIA SERVITO ──
1. https://dashboard.stripe.com/products deve mostrare due prodotti e OTTO
   prezzi in tutto, con esattamente questi importi: 5,90 · 59 · 7,90 · 79 ·
   8,90 · 89 · 14,99 · 149.
2. Su Vercel le dieci variabili devono esserci tutte, in Production.
3. L'endpoint del webhook deve risultare «attivo» con sette eventi iscritti.

── COSA RIPORTARE ──
· In quale account eri e che la modalità era Live (passo 0).
· Se l'opzione «prezzo IVA inclusa» c'era e come l'hai impostata.
· Se qualche etichetta dello schermo era diversa da quelle scritte qui.
· NON riportare in chat né la chiave segreta né il signing secret: si copiano da
  Stripe a Vercel e basta. Gli identificativi `price_…` invece si possono
  scrivere: non sono segreti.
```

⚠️ **Due variabili vecchie** (`STRIPE_PRICE_ID` e `STRIPE_PRICE_ID_ULTRA`)
esistono ancora nel codice e non compaiono nel prompt: le riconcilio io con un
commit. Non aggiungerle a mano.

⚠️ **Prima del primo incasso vero** restano tre cose scritte nella roadmap che
non dipendono da Stripe: i dati societari completi nei Termini (Registro
Imprese e capitale sociale), il contratto che non nomina ancora messaggi
diretti, team, attestati e programma premi, e la lettura di un avvocato.

## ✅ Fatto — resta scritto perché il confronto serva

### Il credito OpenRouter — **c'era gia', misurato l'8 agosto 2026**

Serviva alle bozze automatiche: senza credito il modello a pagamento risponde
`402` e nessuna bozza viene scritta. Marco ha aperto la pagina: **10,58 dollari
disponibili**, quindi la modalità predefinita funziona senza toccare niente.

⚠️ **E controllando ho trovato un difetto che il credito nascondeva.** L'elenco
dei modelli **gratuiti** — quelli che servono se un giorno si vuole spegnere la
spesa — era stato verificato il 15 luglio, e **due dei cinque erano gia'
spariti** dal listino di OpenRouter. Uno slug morto non da' errore: il codice li
prova tutti, fallisce tutti, e non esce nessuna bozza. Elenco rifatto l'8/8 sui
quattordici gratuiti vivi, con il comando per ricontrollarlo scritto accanto.

**Come si passa ai gratuiti**, se un domani serve: su Vercel basta la variabile
`ASSISTENTE_MODALITA=gratuito`. La terza posizione è `locale` (Ollama), che non
manda niente fuori ma vuole una macchina accesa e raggiungibile dal sito.

### `CRON_SECRET` su Vercel — **fatto l'8 agosto 2026**

Serviva ad accendere la corsa notturna che svuota il cestino
(`/api/cron/cestino`, ogni giorno alle 4). La rotta distrugge dati ed è
raggiungibile da Internet, quindi rifiuta di lavorare senza chiave.

**Verificato con la misura scritta nel prompt**, e rimisurato da me l'8/8 in
serata:

```
curl -s -o /dev/null -w "%{http_code}" https://www.immaginia.com/api/cron/cestino
prima: 503   (nessuna chiave configurata)
adesso: 401  (chiave presente, e la chiamata senza chiave rifiutata)
```

La chiave è stata generata senza esporne il valore, messa come *Sensitive* solo
in Production, e il deploy l'ha presa. ⚠️ Da sapere: fino al **6 ottobre 2026**
quella corsa troverà **zero** progetti scaduti — per costruzione, non per
guasto — e lo registrerà comunque ogni notte.
