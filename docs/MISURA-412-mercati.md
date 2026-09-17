# MISURA 412 — QUANTO COSTA VENDERE FUORI DALL'ITALIA
*Tranche 0 (lettera 412, 16/9). Zero codice. Ramo `gemello2/412-misura-mercati`, main `2deb813c`.*

---

## 1. DOVE È INCASTRATO L'EURO-ITALIA — ogni punto, con riga

**Il sorgente dei prezzi è una pagina italiana.** `listino.ts:220` documenta che
le cifre del listino vengono da `https://www.canva.com/it_it/prezzi/`, e che la
pagina di Canva «si autodichiara mercato italiano nel proprio payload
(`"u":"IT"`, `"currency":"EUR"`)». Il confronto è nato in euro, su un mercato
italiano, e il listino ne conserva la forma.

| File:riga | Cosa presuppone |
|---|---|
| `listino.ts:56` | «Prezzi in **centesimi di euro**, IVA inclusa. Mai in virgola mobile.» — la valuta e il regime fiscale sono nel commento che fa da contratto |
| `listino.ts:61-66` | gli importi (590/5.900, 890/8.900, 1.500…): cifre del mercato italiano, senza campo valuta |
| `listino.ts:176-182` | `euroDaCentesimi`: formatta **all'italiana** («5,90», virgola decimale, niente `,00`) — nessun simbolo di valuta, nessuna localizzazione del numero |
| `listino.ts:220` | il payload di origine dichiarato: `"u":"IT"`, `"currency":"EUR"` |
| `prezzi/page.tsx:996` | «Prezzi IVA inclusa.» — il regime fiscale italiano scritto nell'interfaccia |
| `prezzi/page.tsx:1070-1074` | FAQ: «I prezzi sono IVA inclusa?» / «Serve la partita IVA per la fattura?» — presuppone il regime italiano |
| `immaginia-vs-canva/page.tsx:558` | «Prezzi di listino italiani, IVA inclusa, verificati il 30 luglio» — il confronto col concorrente è ancorato al mercato italiano |
| `subscriptions.ts:702-703` | il collaudo del checkout legge `tax_behavior` («inclusive» = l'IVA è dentro il prezzo) e `valuta: session.currency` — la valuta la decide il Price di Stripe, non il codice |
| `ambiente.ts:294-299` | gli **otto** `STRIPE_PRICE_*` dell'offerta definitiva — tutti Price di Stripe creati in EUR per il mercato italiano (v. §2) |

## 2. LE VARIABILI D'AMBIENTE — quante ce ne sono oggi, quante servirebbero

`ambiente.ts` dichiara **83 variabili** totali. L'area «pagamenti» conta
**9 variabili** a servizio del mercato italiano:

- `STRIPE_SECRET_KEY` (`:263`);
- `STRIPE_PRICE_ID` storica, non più letta (`:272`);
- gli **otto** `STRIPE_PRICE*` dell'offerta definitiva (`:281`, `:294-299`):
  Ultra, Pro mese/anno ordinari, Pro mese/anno anno-1, Pro mese/anno primi-500.

Tutte legano un prezzo **in euro, IVA inclusa, per il mercato italiano** a un
Price di Stripe. Per un secondo mercato servirebbero, per mercato nuovo:

1. gli stessi Price di Stripe **creati nella valuta e con il regime fiscale di
   quel mercato** (oggetto Stripe, non variabile);
2. le variabili che li leggono — un set `STRIPE_PRICE_*` per mercato, o una
   convenzione suffissata (la forma esatta è della cura, qui solo il numero);
3. il paese/valuta dichiarati (oggi impliciti: non esiste **nessuna** variabile
   tipo `MERCATO`, `VALUTA`, `PAESE` in `ambiente.ts` — verificato: 83
   dichiarazioni, nessuna di questo tipo).

## 3. L'IVA — con fonte, o «non verificato»

**Trovata fonte ufficiale.** Portale dell'Unione europea «Your Europe»,
pagina *«Imposte transfrontaliere»* (europa.eu/youreurope/business/taxation/
vat/cross-border-vat/index_it.htm), letta il 16/9:

> «Alle vendite a distanza nell'Unione europea si applica una soglia IVA di
> 10 000 euro. […] Al di sotto di tale importo, i servizi di telecomunicazione,
> di teleradiodiffusione e elettronici, nonché le vendite a distanza di beni
> nell'Unione europea, possono essere soggetti all'IVA nel paese dell'UE dove
> è stabilito il soggetto passivo.»

**Risposta in una riga: sopra la soglia annua di 10.000 € di vendite
intra-UE a privati, si applica l'IVA del paese del CLIENTE; sotto soglia, può
valere quella del paese del VENDITORE** (fonte: europa.eu, citata sopra).

**Cosa comporta per un listino «IVA inclusa» a prezzo unico**: finché le
vendite intra-UE restano sotto soglia, il prezzo unico con IVA italiana regge;
superata la soglia, lo stesso prezzo IVA-inclusa non è più corretto per un
cliente in un altro paese (l'aliquota dentro il prezzo sarebbe sbagliata per
lui) — serve o un prezzo per mercato o la registrazione allo sportello unico
(OSS), che la stessa pagina descrive come la via per «dichiarare e pagare
l'IVA su tutte le vendite a distanza […] in un solo paese dell'UE».

**Confini di questa verifica**: la regola è quella generale per vendite a
distanza e servizi elettronici (TBE) dell'abbonamento; la **situazione
specifica** di Immaginia (obblighi, soglia conteggiata su quale perimetro,
eventuali regimi particolari) va confermata da un commercialista — questo
documento non la sostituisce. Le aliquote per paese non sono elencate: ogni
numero fiscale porta la sua fonte, e qui non ce n'è una da citare.

## 4. IL LAVORO MINIMO PER UN SECONDO MERCATO — i file, in ordine

1. **`ambiente.ts`** — le variabili del nuovo mercato: gli `STRIPE_PRICE_*`
   creati nella valuta/locale di quel mercato + paese e valuta dichiarati
   (oggi inesistenti come concetto).
2. **`listino.ts`** — il listino diventa **per mercato**: o un `LISTINO`
   per mercato, o un campo mercato nelle righe. Il formato del file tema
   (`versione` in testa) è il precedente di come si versiona un dato che
   esce dal prodotto; i prezzi entrano, non escono — stessa disciplina.
3. **`subscriptions.ts`** — il checkout sceglie il set di Price del mercato
   (il codice già legge il Price da ambiente e già legge `currency` e
   `locale` dalla sessione di risposta: `subscriptions.ts:699,703` — il
   ritorno lo sa, la scelta no).
4. **`euroDaCentesimi`** (`listino.ts:176`) e le superfici che lo usano —
   la formattazione del numero segue la valuta/locale del mercato.
5. **Le superfici legali e di contesto** — `prezzi/page.tsx` (FAQ IVA),
   `immaginia-vs-canva/page.tsx` (il confronto resta ancorato al mercato
   italiano: va dichiarato), Termini se nominano il paese.

Ordine non casuale: **1-2-3 bastano a farsi pagare; 4-5 bastano a farsi
pagare bene.**

## 5. COSA NON VA FATTO — costerebbe più di quanto rende

- **Localizzare i 37 mercati serviti dalle lingue.** La lingua segue
  l'utente, il denaro segue il mercato: sono due griglie diverse, e la seconda
  senza pagamenti reali in quelle nazioni è solo lavoro morto.
- **Multi-valuta con conversioni dinamiche.** Un Price di Stripe per valuta,
  creato a mano, copre il bisogno; un motore di conversione con tassi vivi è
  un prodotto a sé.
- **Automatizzare l'IVA multi-paese** (Stripe Tax o simili) e l'OSS prima che
  la soglia da 10.000 € sia anche solo avvicinata: la beta incassa meno di un
  euro da sempre (`2deb813c`). Automatizzare un adempimento che non scatta è
  puro costo.
- **Fatturazione elettronica per-paese**: stessa ragione — quando c'è un
  cliente che la chiede, si costruisce per quello.
- **Cambiare i prezzi italiani** per uniformarli ad altri mercati: l'ancora
  `listino.ts:220` (fonte Canva it_it, verificata con cancello) è il valore
  che impedisce conversioni a occhio — non si tocca per simmetria.

---

*Tranche 0 — zero righe di prodotto toccate. Il ramo porta solo questo
documento.*
