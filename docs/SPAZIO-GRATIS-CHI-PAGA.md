# Chi paga lo spazio gratuito — indagine dell'8 agosto 2026

> Nata da una domanda di Marco: «*cerchiamo di capire come Canva riesce a dare
> questo spazio gratuito. Anche altri danno spazio gratuito, ma **nessuno ti
> regala niente nella vita**, quindi indaga*».
>
> ⚠️ **Regola di questo documento**: ogni numero dice se è **documentato** (una
> fonte lo pubblica) o **dedotto** (l'ho calcolato io). Nasce dopo che un numero
> inventato con sicurezza — i 5 GB del Pro — è rimasto in produzione otto giorni
> senza che nessuno se ne accorgesse.

---

## La risposta in una riga

**Il regalo non è lo spazio.** Lo spazio costa così poco che regalarlo non è un
sacrificio: quello che regalano è **il contatore che a un certo punto ti mette
davanti al pulsante «abbonati»**. Il prezzo vero lo paghi in altre quattro
monete, elencate in fondo.

---

## 1 · Quanto costa a noi — e la scoperta che cambia il quadro

Prezzo verificato sulla documentazione Cloudflare l'8/8: **0,015 $ per GB al
mese**, traffico in uscita **gratis**, operazioni di scrittura 4,50 $/milione,
di lettura 0,36 $/milione, e **10 GB al mese inclusi gratis**.

| | costo |
|---|---|
| 500 MB **riempiti al 100%** | 0,0075 $ per utente al mese (0,09 $ l'anno) |
| 1.000 utenti gratuiti **pieni fino all'orlo** | 7,50 $ al mese |
| gli stessi 1.000 a riempimento realistico (15%) | 1,13 $ al mese |
| 100 GB Ultra pieni | 1,50 $ contro 14,99 € incassati |

**Un solo abbonato Pro paga lo spazio di circa mille utenti gratuiti col
serbatoio pieno**, o settemila a riempimento realistico. E i 10 GB inclusi
coprono già un centinaio di utenti: **finché non arriviamo a qualche centinaio
di iscritti, lo spazio ci costa letteralmente zero.**

⚠️ **Conseguenza da tenere a mente quando si rivedrà la quota**: il tetto
gratuito **non va dimensionato sul costo**, va dimensionato sulla conversione e
sull'abuso. I byte non sono il regalo: sono il contatore.

---

## 2 · Come fa Canva — tre meccanismi

### (a) Paga circa metà di noi al GB, ma **non** per gli sconti a volume

**Documentato**: Canva sta su AWS, affitta, non possiede (caso studio AWS 2023 e
blog di ingegneria: S3, ECS, RDS, DynamoDB). Oltre **230 petabyte** in S3, oltre
300 miliardi di oggetti, 50 milioni di caricamenti al giorno.

⚠️ **Gli sconti a volume sono un mito**: il listino S3 scende da 0,023 a 0,021
$/GB passando da 50 TB a oltre 500 TB. Comprando petabyte invece di terabyte si
risparmia il **9%**. Gli accordi riservati esistono ma valgono percentuali, non
ordini di grandezza.

**Dedotto, con tre controlli indipendenti che tornano**: il risparmio dichiarato
da Canva (300.000 $/mese) diviso per la differenza di listino fra le due classi
dà 34 petabyte spostati; quei 34 PB divisi per 80 miliardi di oggetti danno
441 KB di dimensione media — ed è **esattamente** la soglia dei «400 KB o più»
che Canva dice di aver usato come criterio. E il costo della migrazione torna al
centesimo. Tre conti tornano usando il **listino pubblico**: Canva paga a
listino, il vantaggio non viene dal volume.

### (b) Il vantaggio vero: **la roba vecchia costa un sesto**

Canva ha misurato che un file caricato viene riletto tantissimo nei primi giorni
e poi quasi mai — «*il tasso di recupero cala drasticamente dopo i primi 15
giorni*». Quindi **non cancella niente: degrada**. Il file scivola da 0,023 a
0,0125 e poi a 0,004 $/GB, restando scaricabile all'istante.

**Da copiare**: su R2 esiste «Infrequent Access» a 0,01 $/GB invece di 0,015
(−33%), con 0,01 $/GB di costo di recupero e minimo 30 giorni. Non è il −83% di
Canva, ma su un archivio che invecchia è un terzo di bolletta in meno **senza
cancellare niente all'utente**.

### (c) Il materiale di libreria **non conta**

Un progetto Canva **contiene riferimenti, non copie**: il servizio media
conserva «*un riferimento ai file e a dove sono conservati*», 25 miliardi di
righe. Se dieci milioni di persone usano lo stesso modello, quella foto sta su
disco **una volta**. La maggior parte di ciò che l'utente «crea» non occupa
spazio nuovo.

✅ **Verificato l'8/8: da noi funziona già così.** In `user_file` scrivono solo
due punti — il caricamento (`api/upload/route.ts`) e le immagini generate
(`immagini-generate.ts`). I modelli di libreria non vengono addebitati a
nessuno. Era la cosa più importante da controllare, ed era già a posto.

---

## 3 · Quanto riempie davvero un utente

⚠️ **Nessuna azienda al mondo pubblica questo dato.** Cercato con tutti i
termini: non esiste un «consumo mediano dell'utente gratuito» pubblicato da
Canva, Figma, Adobe, Dropbox o Apple. Quello che gira in rete su questo sono
articoli senza fonte, scartati.

Esistono però quattro misurazioni vere, fatte da chi aveva accesso ai numeri:

| fonte | cosa dice |
|---|---|
| **Ubuntu One**, 1,29 M utenti, quota 5 GB (2014) | l'**85,82%** in un mese intero ha trasferito **meno di 10 KB**. L'**1%** genera il **65,6%** del traffico |
| **Dropbox**, traffico reale di 4 reti europee, 42 giorni (2012) | il **30-32%** ha abbandonato il client: meno di 10 KB in sei settimane |
| **Google Foto** (2020) | con 15 GB gratuiti, «*più dell'80% di voi ha ancora circa tre anni*» di autonomia |
| **MIT**, Dropbox istituzionale, quota 200 GB | «*oltre il 90% non si avvicina a questa quota*» |

**Il disegno è sempre lo stesso**: quasi nessuno usa niente, e una manciata usa
quasi tutto. La quota non serve a contenere la media — serve a tappare la coda.

⚠️ **La nostra ipotesi del 15% resta un'ipotesi.** Il primo numero vero lo
avremo misurando i byte medi per account, che è la cosa da fare appena ci sono
utenti.

---

## 4 · A che punto il piano gratuito si ripaga

| | conversione | fonte |
|---|---|---|
| Dropbox 2017 | **2,2%** su utenti *registrati* | deposito S-1 alla SEC — firmato sotto responsabilità penale |
| Dropbox 2025 | ~2,6% su registrati | bilancio 10-K |
| Canva | **11,7%** su utenti *attivi al mese* | dichiarato dal cofondatore, **mai certificato**: è una società privata |

⚠️ **Non sono la stessa misura e non vanno confrontate**: Dropbox divide per gli
account registrati (inclusi quelli morti da dieci anni), Canva per gli attivi
del mese. Chi le mette nella stessa tabella confronta pere e mele.

**Il conto per noi**: il piano gratuito a 500 MB si ripaga con lo **0,089%** di
conversione. Cioè: basta che **una persona su mille** si abboni, e gli altri 999
sono gratis.

🔴 **Ma oggi la conversione non è bassa: è strutturalmente ZERO**, perché le
chiavi Stripe non sono configurate e nessuno può pagare nemmeno volendo. Finché
è così, ogni utente gratuito è costo puro **per costruzione**. È l'unica voce
urgente di tutta l'indagine.

---

## 5 · Dove sta la fregatura — cosa prendono in cambio

Tutte **documentate**, lette nei termini veri e non nei riassunti.

### 🔴 La licenza perpetua sul condiviso — Canva

Termini in vigore dal 20 luglio 2026, §4a. Dopo la parte normale («*tu possiedi
i tuoi contenuti*») arriva questa: appena includi qualcosa in un progetto **che
hai condiviso**, concedi a Canva una licenza «**perpetua**» per mostrarlo,
ospitarlo, copiarlo e conservarlo. Confermata dal §15c: i contenuti in un
progetto condiviso «*restano disponibili anche dopo la scadenza
dell'abbonamento*». Non puoi più ritirarla.

### 🔴 Zero giorni per scaricare dopo la chiusura — Canva

§15c: alla cessazione «*perdi l'accesso ai tuoi progetti e ai tuoi contenuti, e
possiamo cancellarli*». L'unico salvagente è esportare **prima**. Il confronto è
impietoso: **Figma** dà 30 giorni di recupero (§8.2b), **Adobe** promette 30
giorni di preavviso con le istruzioni (§11.2), **Canva zero**.

### 🔴 Nessuna garanzia sui dati — Canva

§11: «*Canva non garantisce che conserverà i tuoi dati senza perdite*».

### 🟡 L'addestramento dei modelli

Chi lo dichiara e chi lo esclude cambia da fornitore a fornitore, e cambia nel
tempo: Adobe ha dovuto scriverlo in chiaro **dopo una rivolta dei suoi utenti**.

---

## 6 · Cosa faremmo noi, e cosa no

### ⛔ Da non fare mai — sono le tre che ci farebbero passare per furbi

1. **La licenza perpetua.** No. A noi basta una licenza limitata «per fornirti
   il servizio», che si estingue quando cancelli. Se un giorno servisse tenere
   in piedi un link condiviso, si risolve **tecnicamente** (il link muore col
   contenuto), non **legalmente**. Copiamo Figma, non Canva.
2. **Addestrare modelli sui file degli utenti.** No — e conviene anche
   commercialmente: noi non abbiamo modelli da addestrare, quindi quella
   clausola non frutterebbe un euro, ma costerebbe la fiducia. ⭐ **Anzi,
   trasformiamola in argomento di vendita**: una riga in home, «*i tuoi file non
   addestrano nessun modello, né nostro né di terzi — e non c'è un interruttore
   nascosto da spegnere*». Adobe ha dovuto scriverlo dopo; noi possiamo
   scriverlo prima. Se un giorno servisse: **opt-in esplicito, mai opt-out**.
3. **Zero giorni per scaricare.** No. Diamo **30 giorni di sola lettura** per
   esportare, come Figma. Costa 0,015 $/GB per un mese e ci toglie di dosso
   l'accusa di tenere i file in ostaggio.

### ✅ Da fare, in ordine di resa

1. 🔴 **Accendere Stripe.** Tutto il resto è aritmetica finché nessuno può
   pagare.
2. **Contare le scritture, non i gigabyte.** Col salvataggio automatico le
   operazioni di Classe A possono costare **più dello spazio**. Accorpare i
   salvataggi è l'intervento col miglior rapporto fatica/risultato dell'intera
   indagine.
3. **Misurare i byte medi per account**, ogni mese, più un allarme su chi supera
   il 90% della quota. È l'unico numero che governa davvero l'economia del piano
   gratuito, e nessuno al mondo ce lo regala.
4. **Retrocessione automatica** dei file vecchi alla classe «Infrequent Access»
   di R2: un terzo di bolletta in meno senza cancellare niente.
5. **Quando i pagamenti saranno accesi**, rivedere il tetto gratuito con i
   *nostri* numeri. Oggi è 500 MB per prudenza — decisione di Marco dell'8/8 —
   e l'indagine dice che il costo non è il vincolo.

---

## Fonti

- [Termini d'uso Canva](https://www.canva.com/policies/terms-of-use/) — §4a, §11, §15c
- [Termini Figma](https://www.figma.com/legal/tos/) — §8.2(b)
- [Caso studio AWS su Canva](https://aws.amazon.com/solutions/case-studies/canva-case-study/)
- [Prezzi Cloudflare R2](https://developers.cloudflare.com/r2/pricing/)
- [Dropbox, deposito S-1 alla SEC (2017)](https://www.sec.gov/Archives/edgar/data/1467623/000119312518055809/d451946ds1.htm)
- Ubuntu One, analisi del traffico su 1,29 M utenti (Canonical, 2014)
- Google Foto, annuncio del novembre 2020 sui 15 GB
