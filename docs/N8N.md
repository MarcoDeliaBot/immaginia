# n8n — la fabbrica dei modelli

> **A che serve.** `POST /api/templates/ingest` è la porta per n8n **dal 22
> luglio**, e per dodici giorni non ci è passato niente: nel repository n8n era
> «solo una parola in due file». Questo documento è il pezzo che mancava — il
> workflow che quella porta la usa davvero.
>
> ⚠️ **È una giuntura, non una fabbrica di grafica bella.** Il workflow fa un
> modello semplice: fondo colorato e due scritte. Dimostra che il giro funziona
> da capo a fondo — n8n chiama, Immaginia riceve, il modello compare in galleria
> — e niente di più. La **qualità** dei modelli è la voce 15, ed è un altro
> lavoro: prometterla qui sarebbe la solita funzione che sembra pronta e non lo è.

## Come si importa

1. Apri `https://n8n.primisugoogle.com/` → **Workflows** → **Import from File**
2. Scegli `n8n/template-factory.json` da questo repository
3. Imposta due variabili d'ambiente su n8n:

| | |
|---|---|
| `IMMAGINIA_ADMIN_KEY` | il valore di `ADMIN_SETUP_KEY` di Vercel |
| `IMMAGINIA_URL` | facoltativa. Senza, punta a `https://www.immaginia.com` |

4. Premi **Execute Workflow**: nascono due modelli di prova

⚠️ **`ADMIN_SETUP_KEY` su Vercel è marcata «Sensitive» e dopo il salvataggio non
è più leggibile, nemmeno dal proprietario.** Se non ce l'hai più, va rigenerata
lì e reimpostata in tutti e due i posti.

## Come è fatto, e perché non si modifica a mano

Il nodo **«Costruisci il corpo»** è **generato**:

```bash
node scripts/build-n8n-workflow.mjs
```

Lo script estrae le funzioni da `src/features/templates/n8n-payload.ts` — che è
un modulo puro, con 14 prove — e le infila nel JSON togliendo i tipi.

⚠️ **Perché generarlo invece di scriverlo.** Il codice dentro un workflow n8n non
lo prova nessuno: vive in un JSON, su una macchina in casa, e si scopre rotto
quando il modello esce storto. Scrivendolo a mano sarebbe stato una **copia** del
modulo, cioè la stessa cosa in due posti — il difetto già pagato coi due
cataloghi di icone il 3/8.

Il gate `npm run test:n8n-workflow` (dentro `npm run check`) verifica che il file
su disco sia ancora quello che nascerebbe adesso. Se modifichi il modulo e non
rigeneri, la consegna si ferma.

E fra le prove ce n'è una che **esegue il codice del workflow** come lo esegue
n8n, con un `$input` finto: se la trasformazione producesse JavaScript rotto,
tutti gli altri unitari resterebbero verdi e la fabbrica non sfornerebbe niente,
in silenzio.

## Da dove arrivano i semi

Il nodo **«I semi»** oggi ha due righe scritte a mano. Si sostituisce con quello
che vuoi — un foglio Google, un database, un nodo AI — purché ogni riga abbia
questi campi:

```json
{
  "nome": "Saldi estivi",
  "larghezza": 1080,
  "altezza": 1080,
  "titolo": "SALDI",
  "sottotitolo": "fino al 50%",
  "sfondo": "#0f1115",
  "testo": "#ffffff"
}
```

Il resto del workflow non cambia.

**Una riga sbagliata non ferma le altre**: viene marcata `scartato: true` con il
motivo scritto (`"larghezza fuori dai limiti (50-8000): 5"`), e le altre
proseguono. Il motivo è per chi guarda n8n, non per i log di Immaginia: un
workflow che fallisce senza dire perché manda a cercare l'errore nel posto
sbagliato.

## Perché `upsertByName` è sempre acceso

n8n riprova da solo quando una chiamata non risponde. Senza `upsertByName`, ogni
ritentativo lascerebbe un doppione in galleria — e i doppioni non li vede chi
guarda i log, li vede chi cerca un modello.

## Che rapporto ha con la voce 33

`/immaginia-vs-canva` dice «Decine, e ne nascono ogni giorno». Marco, il 4/8:
«quando attiveremo n8n saranno decine al giorno, non modifichiamo quella frase».
Questo workflow è il primo pezzo di quella promessa: la porta ora ha una chiave
che gira. Perché la frase diventi vera serve che i semi arrivino davvero, ogni
giorno, e che i modelli siano **buoni** — cioè la voce 15.
