# Le cose che deve fare Marco — prompt pronti da dare a ChatGPT Cowork

> Scritto l'**8 agosto 2026**, su sua richiesta: «*per le cose mie prepara i
> prompt operativi che le faccio fare a chatgpt cowork*».
>
> ⚠️ **Regola di questo file.** Ogni voce dice **perché** serve, **cosa succede
> se non si fa**, e porta un prompt **autosufficiente**: chi lo esegue non ha
> visto questa conversazione, quindi dentro ci sono gli indirizzi esatti, i nomi
> esatti e il criterio per capire se è andata bene. Un prompt che presuppone il
> contesto è un prompt che fa sbagliare qualcun altro.
>
> ⚠️ **E nessun prompt chiede mai di rimandare indietro un segreto in chat.**
> Password e stringhe di connessione si spostano dal posto dove stanno al posto
> dove servono, senza passare da una conversazione — che resta scritta.

---

## 1 · `CRON_SECRET` su Vercel — **la corsa notturna del cestino è spenta finché manca**

**Perché.** Il cestino si svuota da solo dopo 60 giorni grazie a una corsa
notturna (`/api/cron/cestino`, ogni giorno alle 4). Quella rotta **distrugge
dati ed è raggiungibile da Internet**, quindi rifiuta di lavorare se non c'è una
chiave: senza `CRON_SECRET` risponde `503` e non cancella niente.

**Cosa succede se non si fa.** Niente si rompe e niente si perde: il cestino
resta svuotabile a mano dal pannello `/admin`. Ma l'automatismo — la parte
chiesta — non parte. E il primo progetto scadrà il **6 ottobre 2026**, quindi il
momento in cui la mancanza si vedrà è quello.

**Quanto ci vuole.** Due minuti.

```
Devi aggiungere una variabile d'ambiente al progetto Vercel "immaginia"
(account marcodeliabot, team marcodeliabots-projects).

1. Genera un valore casuale lungo, ad esempio con:
      node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   Non serve che sia leggibile: è una chiave, non una password da ricordare.

2. Aggiungila SOLO all'ambiente Production, con nome esatto:  CRON_SECRET
   Da riga di comando:
      npx vercel env add CRON_SECRET production
   e incolla il valore quando lo chiede.
   Oppure dal sito: https://vercel.com/marcodeliabots-projects/immaginia/settings/environment-variables
   → il pulsante in alto a destra della sezione, poi spunta solo "Production".

3. Fai un nuovo deploy (basta un push, oppure "Redeploy" sull'ultimo):
   le variabili nuove NON entrano nei deploy già fatti.

4. VERIFICA che sia servita a qualcosa, invece di fidarti:
      curl -s -o /dev/null -w "%{http_code}" https://www.immaginia.com/api/cron/cestino
   - prima:  503  (nessuna chiave configurata)
   - dopo:   401  (chiave configurata, e la mia chiamata senza chiave viene
                   giustamente rifiutata)
   Se resta 503, il deploy non ha ancora preso la variabile.

⚠️ NON incollare il valore della chiave nella chat, da nessuna parte. Serve solo
a Vercel, che la passa da sé alla corsa notturna.
```

---

## 2 · La stringa di connessione del ramo `prova-cestino` — **serve per la prova a fuoco**

**Perché.** Il codice che cancella i progetti scaduti **non ha mai cancellato una
riga vera**, e non può farlo prima del 6 ottobre 2026: la regola stessa lo
impedisce. Per vederlo funzionare prima serve un database di prova, e l'ho
creato l'8/8 su Neon — si chiama **`prova-cestino`**, è una copia di
`production`, e **si autodistrugge il 15 agosto 2026**.

Quello che manca è solo la stringa di connessione dentro `C:\immaginia\.env.local`.
È una password, quindi non la tocco io.

**Cosa succede se non si fa.** La voce 79 resta aperta e la prima prova vera
diventa il 6 ottobre, in produzione, sui progetti di persone vere.

**Quanto ci vuole.** Un minuto — e si può fare a mano, senza Cowork.

### A mano (consigliato: il segreto non passa da nessuna parte)

1. Vai su
   https://console.neon.tech/app/projects/rough-wind-63630070/branches/br-gentle-hall-as6nazxv/
2. Nel riquadro della connessione premi **Copy snippet** (l'icona accanto a
   «Show password»).
3. Apri `C:\immaginia\.env.local` e aggiungi una riga:
   `DATABASE_URL=` seguito da quello che hai copiato.

### ⚠️ E NON aggiungere le variabili `STORAGE_*`, ed è la cosa più importante di tutta la pagina

Il **database** è ramificato, il **magazzino dei file no**: quel bucket è uno
solo, condiviso con la produzione. La cancellazione del cestino toglie anche i
file — quindi una prova col database finto **e** lo storage vero
**cancellerebbe file veri di persone vere**, per sempre.

Senza `STORAGE_*`, il codice usa da sé un magazzino finto (`NullStorageProvider`)
il cui `delete()` non fa niente. Oggi `.env.local` contiene solo `AUTH_SECRET`,
`AUTH_TRUST_HOST` e `NEXTAUTH_URL`: va bene così, **non aggiungere altro** oltre
a `DATABASE_URL`.

Conseguenza da sapere: con lo storage finto la prova **non** verifica la
cancellazione delle righe di `user_file` (il codice le tocca solo per i file
davvero rimossi). Quel pezzo resta da provare a parte.

---

## 2b · Il credito OpenRouter — **serve alle bozze automatiche, e potrebbe essere a zero**

**Perché.** Dall'8/8 un modello legge i ticket e propone una bozza di risposta,
che compare in `/admin` e parte **solo** se qualcuno preme «Invia al cliente».
La modalità predefinita è **a pagamento**, scelta apposta: i modelli gratuiti
sono gratis perché il fornitore può conservare quello che gli mandi, e nei
ticket finiscono email, indirizzi e ogni tanto password scritte per sbaglio.

`OPENROUTER_API_KEY` **c'è già** su Vercel (Production e Preview, da 24 giorni).
⚠️ Ma finora serviva solo i modelli **gratuiti**: il credito dell'account
potrebbe essere **zero**, e in quel caso il modello a pagamento risponde `402` e
**nessuna bozza viene scritta**.

**Cosa succede se non si fa.** Niente si rompe: i ticket si rispondono a mano
come sempre. Semplicemente le bozze non compaiono mai, ed è un silenzio che
sembra «non funziona» invece di «manca il credito».

**Come si capisce quale dei due è.** Nei log di Vercel compare la riga
`[assistente] nessun modello ha risposto (ultimo stato 402, cioe' credito
OpenRouter esaurito)`. È scritta apposta: un fallimento muto qui sarebbe lo
stesso difetto che il 6/8 ha tenuto spento il Centro assistenza per quattro
giorni.

**Quanto ci vuole.** Cinque minuti, e la spesa è irrisoria: con 8 ticket in
tutto, il modello scelto costa centesimi.

```
Verifica se l'account OpenRouter collegato a Immaginia ha credito residuo.

1. Entra su https://openrouter.ai/settings/credits con l'account usato per
   generare la chiave del progetto Immaginia.
2. Riporta il credito residuo. NON riportare la chiave.
3. Se è a zero, carica un importo minimo (5-10 dollari bastano per mesi: il
   modello usato è anthropic/claude-3.5-haiku e i ticket sono pochi).

Se preferisci non spendere nulla, l'alternativa è cambiare una variabile su
Vercel invece di caricare credito:
   ASSISTENTE_MODALITA=gratuito
⚠️ Ma sappi cosa comporta: i modelli gratuiti sono gratis PERCHE' il fornitore
puo' conservare e riusare i testi che gli mandi, e in quei testi ci sono i
ticket dei clienti. La terza strada e' ASSISTENTE_MODALITA=locale con Ollama
sulla macchina di Marco, che non manda niente fuori.
```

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
