# La Bacheca, e cosa si prende davvero da Task Cloud (30/7)

> Marco ha guardato `/board` e l'ha definita «estremamente deludente». Ha
> ragione. Ha chiesto se si può riprendere il codice da **Task Cloud**, un suo
> progetto precedente che pensa più maturo. Ho clonato Task Cloud e letto sia
> quello sia la nostra bacheca. Questo documento è la risposta.

---

## Il verdetto in due righe

**Il codice no, il progetto sì.** Task Cloud è **Flutter/Dart + Firebase** — 105
file `.dart`, Firestore, Cloud Functions. Immaginia è Next.js + React +
TypeScript + Postgres. Non è «difficile» portarlo: è strutturalmente
impossibile, un widget Flutter non gira in React e uno stream Firestore non è
una query Drizzle.

**Ma dentro Task Cloud c'è qualcosa che vale più del codice**, ed è quello che
alla nostra bacheca manca: **il pensiero**. Tre documenti, 1.676 righe in tutto,
scritti prima di programmare.

---

## Cosa c'è in Task Cloud che ci serve

| File | Righe | Cosa contiene |
|---|---|---|
| `trello-wiki-completa.md` | 881 | Lo studio completo di Trello: anatomia della scheda, liste, board, automazioni. |
| `boards-suggerimenti-migliorativi.md` | 461 | Cosa fare **meglio** di Trello: dipendenze fra schede, sotto-schede, modelli di scheda, stime, commenti a filo. |
| `02_KANBAN_CORE.md` | 334 | La specifica operativa: com'è fatta una scheda, come si trascina, cosa mostra una colonna. |
| `FIRESTORE_SCHEMA.md` | — | Il modello dati: etichette, scadenza, copertina, lista di controllo, allegati, commenti, attività. |

**L'anatomia della scheda secondo quella specifica** — e vale la pena leggerla
accanto alla nostra, che mostra il titolo e basta:

> copertina colorata · titolo su due righe · etichette a pastiglia · icone per
> allegati, avanzamento della lista di controllo, commenti · data di scadenza
> (rossa se scaduta, arancione se oggi) · avatar di chi ci lavora, massimo tre
> e poi «+X» · priorità come bordo colorato a sinistra

E la colonna: **titolo, contatore, limite di lavoro in corso** (in rosso se
superato), aggiunta rapida in fondo, colore d'accento a sinistra.

---

## Cosa ho trovato nella nostra bacheca

### 1. Un commento che mente

In testa a `board-client.tsx` c'è scritto:

> «niente trascinamento come unica via. **Il drag c'è**, ma ogni spostamento ha
> anche un pulsante»

**Il drag non c'è.** Zero `draggable`, zero gestori `onDrag*`, nessuna libreria.
Solo pulsanti. È la stessa famiglia di difetti che questo progetto insegue da
giorni: una riga che dice al futuro che una cosa esiste, e non esiste. Va
cancellata nello stesso commit in cui il drag viene costruito — o subito, se il
drag arriva dopo.

### 2. La scheda non mostra il disegno

La query della bacheca seleziona **cinque campi**: `id`, `name`, `stage`,
`updatedAt`, `role`. Niente miniatura.

Siamo un prodotto **di grafica**, e la scheda di un progetto grafico non mostra
la grafica. La specifica di Task Cloud mette una «copertina» in cima alla
scheda; da noi la copertina **esiste già** (`thumbnailUrl`, usata in Dashboard
dal 22/7) e semplicemente non viene chiesta. È una riga di SQL, ed è la
differenza fra un elenco di titoli grigi e una bacheca che si guarda.

### 3. Il difetto vero non è l'aspetto: è il modello

Questa è la cosa che conta più di tutte le altre messe insieme.

La nostra «bacheca» prende **tutti** i progetti di cui sei proprietario o
membro — fino a duecento — e li mette in quattro colonne fisse. Con 44 bozze,
«Bozza» diventa un muro e le altre tre colonne sono vuote. È esattamente quello
che si vede nella schermata.

**Una bacheca Trello funziona perché è un perimetro che scegli tu**: contiene
solo le schede che ci metti. La nostra è *l'elenco di tutto*, vestito da Kanban.
Finché resta così, ogni miglioria — trascinamento, copertine, etichette — è
decorazione su un muro di 44 schede.

---

## Cosa farei, in quest'ordine

1. **Dare un perimetro alla bacheca.** O si creano bacheche vere (ne scegli il
   contenuto), oppure — versione minima e onesta — la bacheca mostra **solo il
   lavoro attivo**, con ricerca e filtro, e non tutto quello che possiedi.
   Senza questo passo, i successivi non si vedono.
2. **La copertina.** Una riga di SQL e la miniatura in cima alla scheda.
   Rapporto fra costo ed effetto: il migliore di tutta la lista.
3. **Il trascinamento, davvero.** Con `@dnd-kit` (licenza MIT, va bene per noi),
   aggiornamento ottimistico e i pulsanti che **restano** — da tastiera e da
   telefono il trascinamento da solo rende la bacheca inagibile. E si cancella
   il commento che mente.
4. **Il resto dell'anatomia**, nell'ordine in cui si sente: contatore e limite
   di lavoro in corso, data di scadenza colorata, avatar di chi ci lavora,
   etichette, dettaglio della scheda.

Le prime tre sono lavoro mio e non richiedono decisioni. La prima ne richiede
una sola, ed è di prodotto: **bacheche che si creano, o una bacheca sola che
mostra il lavoro attivo?**

---

## 🔴 Una cosa fuori tema, trovata mentre guardavo

Nella radice di `taskcloud` c'è un file
`client_secret_…apps.googleusercontent.com.json`, **tracciato da git**, e
contiene un `client_secret` di Google vero.

Il repository è privato, quindi non è un incidente: è però una credenziale
finita nella cronologia, e la cronologia non si dimentica. Chiunque abbia
accesso al repository — adesso o in futuro, per esempio se venisse reso
pubblico o clonato da un collaboratore — ce l'ha.

**Cosa farei:** revocare quel client su Google Cloud e generarne uno nuovo,
tenendolo fuori dal repository. Toglierlo dai file adesso **non basta**: resta
nei commit precedenti. La revoca è l'unica cosa che chiude davvero la porta.
