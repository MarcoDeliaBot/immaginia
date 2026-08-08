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

## 1 · Il credito OpenRouter — **la cosa più urgente: la funzione è viva e muta**

**Perché.** Dall'8/8 un modello legge i ticket e propone una **bozza** di
risposta, che compare in `/admin` e parte solo se premi «Invia al cliente». La
modalità predefinita è **a pagamento**, scelta apposta: i modelli gratuiti sono
gratis *perché* il fornitore può conservare quello che gli mandi, e nei ticket
finiscono email, indirizzi e ogni tanto password scritte per sbaglio.

`OPENROUTER_API_KEY` **c'è già** su Vercel (Production e Preview, dal 15 luglio).
⚠️ Ma finora serviva solo i modelli **gratuiti**: il credito potrebbe essere
**zero**, e allora il modello a pagamento risponde `402` e **nessuna bozza viene
mai scritta**.

**Cosa succede se non si fa.** Niente si rompe: i ticket si rispondono a mano
come sempre. Ma le bozze non compaiono, e il silenzio somiglia a «non funziona».

**Che la funzione funzioni è già stato misurato**, l'8/8 contro Ollama in locale:
sul report vero di un cliente ha prodotto una risposta corretta; sul ticket
provocatorio e sulla domanda «quando esce l'app e quanto costa» si è astenuta,
che era la cosa giusta. Manca solo il credito per farla girare in produzione.

**Quanto ci vuole.** Cinque minuti. La spesa è irrisoria: 8 ticket in tutto.

```
Verifica se l'account OpenRouter collegato al progetto Immaginia ha credito.

1. Entra su https://openrouter.ai/settings/credits con l'account usato per
   generare la chiave del progetto.
2. Riporta il credito residuo. NON riportare la chiave.
3. Se è a zero, carica un importo minimo: 5-10 dollari bastano per mesi. Il
   modello in uso è anthropic/claude-3.5-haiku e i ticket sono pochissimi.

COME SI VERIFICA CHE SIA SERVITO, invece di fidarsi: al prossimo ticket aperto
da un cliente deve comparire in /admin un riquadro tratteggiato arancione
«Bozza · NON inviata». Se non compare, nei log di Vercel c'è scritto il perché:
   [assistente] nessun modello ha risposto (ultimo stato 402, cioe' credito
   OpenRouter esaurito)
oppure
   [assistente] risposta vuota <modello> motivo: <motivo>

SE NON VUOI SPENDERE NULLA ci sono due alternative, ma sappi cosa comportano.
Su Vercel puoi mettere:
   ASSISTENTE_MODALITA=gratuito
⚠️ I modelli gratuiti sono gratis PERCHE' il fornitore puo' conservare e riusare
i testi che gli mandi, e in quei testi ci sono i ticket dei clienti.
Oppure:
   ASSISTENTE_MODALITA=locale
che usa Ollama sulla macchina di Marco e non manda niente fuori — ma funziona
solo se quella macchina e' accesa e raggiungibile dal sito, cosa che oggi NON e'.
```

---

## 2 · La stringa di connessione del ramo `prova-cestino` — **scade il 15 agosto**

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

### ⚠️ E NON aggiungere le variabili `STORAGE_*` — è la cosa più importante di questa pagina

Il **database** si ramifica, il **magazzino dei file no**: quel bucket è uno
solo, condiviso con la produzione. La cancellazione del cestino toglie anche i
file, quindi una prova col database finto **e** lo storage vero
**cancellerebbe file veri di persone vere, per sempre**.

Senza `STORAGE_*` il codice usa da sé un magazzino finto il cui `delete()` non
fa niente — verificato nel codice, non supposto. Oggi `.env.local` contiene solo
`AUTH_SECRET`, `AUTH_TRUST_HOST` e `NEXTAUTH_URL`: va bene così, **non
aggiungere altro** oltre a `DATABASE_URL`.

Conseguenza dichiarata: con lo storage finto la prova **non** verifica la
cancellazione delle righe di `user_file`. Quel pezzo resta da provare a parte.

---

## 3 · Il consumo di Neon e la carta — **dal 30 agosto 2026, non prima**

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

## 4 · Rami, pull request e issue — **una decisione, non un lavoro**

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

## ✅ Fatto — resta scritto perché il confronto serva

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
