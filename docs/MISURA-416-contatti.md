# MISURA 416 — CHI CERCA E CHI CREA: LA SUPERFICIE CHE LA LETTERA NON HA VISTO
*Tranche 0 (lettera 416, 16/9). Zero codice. Ramo `gemello2/416-misura-contatti`, main `2deb813c`.*

---

## ⚠️ LA PREMESSA DELLA LETTERA È CADUTA — LA SUPERFICIE ESISTE, È FUSA E LA PRIVACY LA COPRE

La lettera dice: «non esiste nessuna superficie che permetta a chi cerca un
creatore di mettersi in contatto con lui». La misura su `2deb813c` dice il
contrario, e non di un frammento: **il sistema dei contatti è costruito,
versionato nella privacy, scritto nei Termini al §20, e arriva fino ai
messaggi privati fra amici accettati.** I punti 4 e 5 della lettera cambiano
natura: non si propone una cura, si dichiara ciò che c'è e ciò che resta
(collaudo dal vivo).

---

## 1. COSA ESISTE GIÀ CHE ASSOMIGLIA — e invece È

| Superficie | File | Cosa mostra di un autore | Identificabile? |
|---|---|---|---|
| **Profilo pubblico** `/u/<handle>` | `u/[handle]/page.tsx:17-20` (query: name, image, handle, bio), `profile-client.tsx` | nome, @handle, bio, **paese, sito e link social**, griglia dei design pubblicati, follower/following | **Sì** — è una carta da visita pubblica; mai data di nascita/gender (dichiarato a :6) |
| **Galleria** `/gallery` (5 tab) | `design-grid.tsx:207-209` | la card linka l'autore: `href={/u/${authorHandle}}` con nome e avatar | **Sì** — dal design si arriva alla persona |
| **Porta dei contatti** sul profilo | `profile-client.tsx:56-66, 460-480` | `contatti: {aperti, puoi, inAttesa, accettata}` + bottone «Richiedi contatto» / «in attesa» | Stato esplicito, richiedente non esposto finché non è accettato |
| **Messaggi privati** `/messages` | `social-messages.ts`, `social/messages.ts`, pagina `app/messages/page.tsx` | chat in-app fra contatti accettati (amici) | Solo fra le due persone |
| **Notifiche** | `social/notifications.ts:89-91` | «richiesta di contatto» → `/contatti`; messaggio → `/messages?to=handle` | Sì, in-app |

## 2. COSA MANCA PERCHÉ DUE PERSONE SI PARLINO — elenco secco

**Niente di strutturale.** Il percorso esiste: galleria → profilo → «Richiedi
contatto» (con motivo da `MOTIVI_CONTATTO`, `lib/contatti.ts:30`) → accettazione
→ messaggi privati (max 1.000 caratteri, 20 al minuto — Termini §20). Mancano
solo: **il collaudo dal vivo** del percorso completo (mai fatto con le mani) e,
se un giorno servisse, un elenco-creatori come scoperta aggiuntiva (oggi si
scopre dai design in galleria, che è la strada più onesta).

## 3. I TRE MODI — dal più protettivo al meno (e cosa è già costruito)

**1. Il più protettivo — richiesta accettata, messaggi in-app, zero recapiti**
— **È QUELLO COSTRUITO.** L'autore sceglie chi può chiedere il contatto
(`CHI_PUO_CONTATTARE = ["tutti","seguo","nessuno"]`, `contatti.ts:67`, default
**«nessuno"** a `:98`): chi vuole manda una richiesta col motivo, l'autore
accetta, e solo allora si apre la chat **interna**. L'altra persona vede: il
bottone «Richiedi contatto», poi «in attesa», poi la chat. Mai un'email, mai un
recapito. E se dice di no (o blocca), il bottone si spegne **senza dire il
motivo** — porta chiusa, «solo chi seguo» e blocco sono indistinguibili per
costruzione (`profile-client.tsx:56-61`): non si può scoprire chi ti ha bloccato.

**2. Il medio — il profilo come carta da visita.** Il profilo pubblico mostra
solo i campi pensati per essere pubblici: nome, @handle, bio, paese, sito e
link social **scelti dall'autore**, più la griglia dei design. L'altra persona
vede chi sei e cosa fai, e può seguire (con richiesta approvabile); il contatto
reale resta dietro la porta del modo 1.

**3. Il meno protettivo — porta aperta a tutti** (`chi_puo_contattare: "tutti"`,
scelta esplicita dell'autore): chiunque può chiedere il contatto senza
passaggi. Anche qui: il recapito non esiste — si parla in app. Nessuna
configurazione mostra un'email, in nessuna variante (divieto della lettera
rispettato dal sistema stesso).

## 4. COSA DICE IL PRODOTTO OGGI — le righe di privacy e Termini

**Privacy** (`features/legal/legal-testi.ts:77`): «Per far arrivare le
richieste di contatto fra chi cerca e chi crea, e per tenerle libere da spam:
limiti di invio, riconoscimento dei messaggi ripetuti, blocco e segnalazione
(esecuzione del contratto e legittimo interesse).» — **il caso esatto della
voce è coperto, con la base giuridica scritta.**

**Privacy** (`:57`): «Dati dell'account: email, nome visualizzato e password…»
— l'email resta un dato dell'account, mai un dato del profilo.

**Termini, §20 «I messaggi diretti»** (`legal-testi.ts:415-423`): «Puoi
scrivere in privato **solo alle persone con cui hai un'amicizia accettata da
entrambe le parti**: seguire qualcuno non basta.» Più: 1.000 caratteri, 20 al
minuto; «Non leggiamo i tuoi messaggi» (lettura solo su segnalazione, ordine
dell'autorità o reato); registro di mittente/destinatario/data **senza testo**;
i messaggi «non si cancellano» — detto come limite vero, non nascosto; scala
dei provvedimenti e canale di segnalazione.

**Arresto della lettera: non scatta.** Le pagine coprono il caso punto per
punto.

## 5. LA PROPOSTA DI LAVORO CHIUSO — per il modo più protettivo

**Non c'è niente da costruire: la modalità più protettiva è quella
implementata** (default «nessuno», richiesta+accettazione, chat interna, mai
recapiti). La sessione che resta doveva essere il **collaudo dal vivo del
percorso completo** — due account: richiesta col motivo → accettazione →
messaggio → conferma di lettura → il «non si cancellano» — che è il residuo
dichiarato della voce 36 (la prova in browser mai fatta). Nessun file nuovo:
se il collaudo trovasse difetti, quelli diventano la lista per la cura.

---

*Tranche 0 — zero righe di prodotto toccate. Il ramo porta solo questo
documento.*
