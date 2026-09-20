# PROPOSTA 191 — Gallery dei prompt migliori, privata per default (voce 129)

**Misurata**: 5/9/2026, base `origin/main`@`b6e46311`, esecutore Gemello 2 (glm 5.3). **Zero file toccati.**

## Nessun allarme di privacy — verificato, non dato per scontato

La condizione d'arresto chiedeva di controllare se le generazioni di un utente
siano oggi raggiungibili da un altro utente. **Non lo sono, misurato**: le
uniche rotte che toccano il registro sono

- `GET /api/ai/immagini` (`ai.ts:794-797`): `verifyAuth()`, il `userId` arriva
  dalla SESSIONE e il filtro SQL è `WHERE "userId" = ${userId}` — ciascuno vede
  solo le proprie;
- `DELETE /api/ai/immagini/:chiave` (`ai.ts:798+`): stesso prelievo dalla
  sessione + verifica di proprietà nello store con tre esiti («non-e-tua» →
  l'immagine di un altro NON è raggiungibile nemmeno indovinando la chiave);
- nessuna rotta Admin legge la tabella (misurato anche dal TABELLONE voce 117:
  «nessuna rotta Admin la legge — 0 file in src/app/admin+api»).

Il registro è oggi implicitamente e interamente privato. Nessun incidente,
nessun allarme: la proposta sotto parte da uno stato pulito.

## 1 · Misura: lo schema esatto del registro generazioni

`src/lib/server/immagini-generate.ts` (317 righe) + tabella **`immagine_generata`**
(creata dalle migrazioni admin, `admin-migrations.ts`). Colonne misurate:

| colonna | c'è | note |
| --- | --- | --- |
| `chiave` | sì | indirizzo NOSTRO, non del bucket (`indirizzo(chiave)`); derivata da `chiaveGenerata(userId, rid, estensione)` |
| `userId` | sì | il proprietario |
| `prompt` | sì | **troncato a 500 caratteri** all'inserimento (`immagini-generate.ts:186`) |
| `width`, `height` | sì | |
| `createdAt` | sì | |
| **campo di visibilità (`isPublic`/`privato`/candidata)** | **NO** | **nessun campo: la privacy è implicita, non dichiarata** |

Due sole strade di scrittura, entrambe per l'utente autenticato: il salvataggio
della generazione (`ai.ts:181`) e «conserva-immagine» (`ai.ts:372`, il browser
registra un'immagine generata col suo prompt, max 10 MB, 20 richieste a finestra).
La potatura (`potaImmagini`) cancella le più vecchie oltre il tetto del piano.

**Difetto di Nascosto-Nessuno, ma da dire**: la privacy oggi NON è una scelta
tracciata, è l'assenza di qualunque altra opzione. Il log conservato a fini di
registro (voce 117) e la visibilità pubblica (voce 129) sono due domande diverse
che oggi coincidono per assenza. La proposta separa proprio questo.

## 2 · Proposta: la candidatura, un gesto esplicito, privata per costruzione

### Il minimo schema (una migrazione, due colonne)

Su `immagine_generata` (ALTER protetto nelle migrazioni admin, stesso rito
`IF NOT EXISTS`/`DO $$` delle altre):

- `gallery_candidata boolean NOT NULL DEFAULT false` — **il default È la
  privacy**: nessuna generazione diventa visibile per nascita, per errore di
  colonna mancante o per dimenticanza;
- `gallery_candidata_at timestamptz NULL` — quando l'autore l'ha chiesto (serve
  alla coda di revisione, e dimostra il gesto esplicito se mai servisse).

### La rotta (una sola, specchiata sulla cancellazione)

`POST /api/ai/immagini/:chiave/candidata` con body `{ candidata: boolean }` —
doppio uso: mette e toglie (il ritiro deve essere facile quanto il mettere).
Stessa disciplina della DELETE esistente: `verifyAuth()`, verifica di
proprietà con gli stessi esiti («non-e-tua» → 404), rate limit AI già in uso
nel file. NIENTE rotte di lettura nuove in questa tranche: la candidatura
popola una CODA, non pubblica niente.

### Cosa NON fa questa tranche (dichiarato)

- **Nessuna gallery pubblica qui.** La vetrina vera deve essere una tabella
  CURATA separata (`gallery_prompt`: immagine scelta, prompt finale, autore
  handle o anonimo, esito di moderazione, data di approvazione) alimentata SOLO
  da un revisore a partire dai candidati. Motivo strutturale: rendere pubblica
  la tabella del registro privato significa dare per pubblico un archivio che
  è privato per costruzione — si separa il registro dalla vetrina, non si
  allarga il primo.
- La gallery pubblica richiede prima la voce 117 (il registro completo: senza
  modello/esito/costi la selezione dei candidati è cieca) e l'estensione della
  moderazione (`social-segnalazioni.ts` oggi accetta solo `profile|design` —
  una galleria pubblica è nuovo materiale segnalabile).

### I rischi, nominati

1. **Il prompt è contenuto dell'utente**: può contenere dati personali. La
   candidatura va mostrata con la frase chiara «il testo del prompt sarà ciò
   che si vede», e il consenso è per-immagine e revocabile (il toggle).
2. **La potatura può cancellare una candidata** (`potaImmagini` segue il tetto
   del piano senza guardare il nuovo campo): la tranche di costruzione deve
   decidere — o i candidati sono esenti dalla potatura, o la coda li mostra
   come «immagine scaduta». Da decidere PRIMA di costruire, non dopo.
3. **La chiave incorpora il `userId`** (`chiaveGenerata(userId, …)`): se un
   giorno le immagini candidate vengono servite pubblicamente, la URL non deve
   essere quella interna (fuga dell'identità); servirà una rotta di servizio
   della vetrina con i suoi indirizzi.
4. **Moderazione**: la coda dei candidati è anche superficie di abuso (prompt
   illeciti auto-candidati). La revisione umana prima della vetrina è il
   minimo; la segnalabilità estende quanto già proposto nell'assegno 187.
