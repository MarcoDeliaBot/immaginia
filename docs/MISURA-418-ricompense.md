# MISURA 418 — LE RICOMPENSE: COSA IL PRODOTTO SÀ GIÀ DI TE
*Tranche 0 (lettera 418, 16/9). Zero codice. Ramo `gemello2/418-misura-ricompense`, main `2deb813c`.*

---

## 0. LA PREMESSA DELLA LETTERA È STANTIA — E L'ARRESTO NON SCATTA

La lettera dice «mai iniziata, stima 2-3 giorni». La misura trova **voce 35
tranche 1 già in main** (incarico 230): l'XP c'è, il livello c'è, il gate del
premio c'è (`use-quest-xp.ts:5` — «VOCE 35, tranche 1 (incarico 230): l'XP
serve nel browser al gate del premio»). E sotto c'è un **magazzino di
contatori persistenti** più ricco di quanto serva per «N cose». Il lavoro che
resta non è costruire il sistema: è scegliere cosa premiare.

---

## 1. COSA IL PRODOTTO SÀ GIÀ — i contatori persistenti

| Contatore | Dove vive | Forma | Persistente? |
|---|---|---|---|
| **12 metriche di attività** (progetti, export, pubblicati, like dati/ricevuti, aperture, remix dati/ricevuti, commenti dati/ricevuti, follower, following) | `lib/server/quest-metrics.ts` (`QuestMetrics`, riga :10-22) | contatori per persona, finestra carriera + settimana (`weekProjects`, `weekExports`… :17-25) | **Sì** (tabella product analytics) |
| **XP e livello Quest** | `lib/quest.ts` — `QUEST_LEVELS`:64 (spark 0, explorer 100, creator 250, artisan 500, author 900, master 1.400…) | XP = somma pesata delle metriche; livello = soglia | **Sì** (via `/api/quest`, `getQuestLevelIndex`:123) |
| **Operazioni AI per tipo** (mese) | `consumo_ai` (userId, mese, operazione, n) — `consumo-ai.ts` | contatore n per tipo | **Sì** |
| **Operazioni AI per tipo** (giorno) | `consumo_ai_giorno` (voce 162) | come sopra, finestra giorno | **Sì** |
| **Progetti creati** | tabella `project` (userId) | righe contabili | **Sì** |
| **Ultimo accesso** | `lib/server/last-seen.ts` (voce 29/7) | un timestamp, scritto al massimo ogni 6 ore | **Sì** — ma **solo l'ultimo**: niente giorni distinti |
| **Traguardi** | `lib/server/traguardi-store.ts` + pagine `/traguardi` | store di traguardi raggiunti | **Sì** |
| **Premi e codici personali** | `lib/server/premi.ts` (`premio_evento`, `codicePersonale`:59) | eventi + codice personale per utente | **Sì** |
| **Reputazione** | `/reputazione` — il livello Quest è una voce del punteggio (`quest-metrics.ts:9-11`) | derivato | **Sì** (dalle stesse metriche) |
| **Template usati** | pannello Elementi, «Usati di recente» | **localStorage del browser** | **No** — per dispositivo, non per persona |

## 2. COSA MANCA PER DIRE «HAI FATTO N COSE» — elenco secco

1. **Giorni distinti di accesso**: `last-seen` tiene solo l'ultimo timestamp —
   una serie «7 giorni su 7» non si ricostruisce retroattivamente (si inizia a
   contarla, e conta da quando si inizia).
2. **Template usati per persona**: l'uso resta nel browser; il backend non sa
   quali modelli una persona ha usato.
3. **Un totale «N cose»**: le 12 metriche ci sono ma il «totale attività» non è
   mai stato dichiarato come numero (l'XP lo riassume già in forma pesata —
   forse basta quello, ed è una scelta di Marco).

## 3. LE DUE STRADE — il conto in euro (COSTI_STIMATI_EURO, `tetto.ts:36-66`)

### Strada A — regalare QUOTA AI (costa denaro vero, per operazione)

| Cosa regalata | Costo per noi | Confronto con l'incasso |
|---|---|---|
| **+10 operazioni** (tutte generate-image, 0,015 €) | **0,15 €** | Pro mensile 5,90 € → 2,5% |
| **+10 operazioni** (tutte vettoriale, 0,08 €) | **0,80 €** | Pro mensile 5,90 € → 13,6% |
| **+40 operazioni** = «un mese gratis» (generate-image) | **0,60 €** | Pro mensile 5,90 € → 10% |
| **+40 operazioni** (remove-bg 0,02 €) | **0,80 €** | Pro mensile → 13,6% |
| **+400 operazioni** = «un mese Pro di quota» (generate-image) | **6,00 €** | **Pro mensile 5,90 € → il regalo costa più dell'incasso del mese** |
| **+400 operazioni** (remove-bg 0,02 €) | **8,00 €** | **più del Pro mensile (5,90/7,90)** e più del promo-annuale al mese (4,92 €) |
| **+400 operazioni** (vettoriale 0,08 €) | **32,00 €** | **5,4 volte il Pro mensile** |
| **+1.200 operazioni** = «un mese Ultra di quota» (generate-image) | **18,00 €** | **Ultra mensile 14,99 € → perdita anche nel mix più economico** |

### ⚠️ SCRITTO GROSSO — come chiede la lettera

**Regalare «un mese di quota Pro» costa da noi 6,00 € nel mix migliore e
fino a 32,00 € nel mix peggiore (vettoriale): il Pro mensile incassa 5,90 €
(4,92 € al mese col promo-annuale) — il regalo costa PIÙ di quello che il
piano incassa, in ogni miscela realistica. E un «mese Ultra» regalato
(18,00 € soltanto di generate-image) supera sempre l'incasso Ultra di
14,99 €.** La ricompensa in quota non può essere misurata in «mesi»: va
misurata in euro e puntata (dieci operazioni, non cento).

### Strada B — regalare RICONOSCIMENTO (costa ~zero)

Traguardi, livelli, etichette e codici personali esistono già e vivono su dati
già persistenti: il costo marginale è **0,00 €** (le righe si scrivono comunque;
l'unico costo reale è il buono-sconto, che tocca l'incasso e non il costo AI —
e il suo tasso è una decisione commerciale, non questa misura).

## 4. TRE RICOMPENSE CONCRETE — requisito, costo, contatore

1. **Traguardo «Settimana piena»** — requisito: un export in ognuna di 7 giorni
   distinti. Contatore: `consumo_ai_giorno` (già conta gli export per giorno,
   persistente) + il nuovo contatore dei giorni distinti (§2.1). **Costo: 0 €**
   (riconoscimento: badge ed etichetta sul profilo).
2. **Buono «+10 operazioni AI» al passaggio di livello Quest** — requisito:
   salire di livello (contatore: XP/`QUEST_LEVELS`, già persistente). **Costo:
   0,15 € tipico, 0,80 € il massimo teorico** (dieci vettoriali) — una volta
   per livello, non ripetibile.
3. **Codice personale sconto** al traguardo «5 progetti pubblicati» —
   requisito: contatore `published` (già in `QuestMetrics`, persistente).
   **Costo: 0 € di AI**; il costo vero è lo sconto sull'abbonamento di chi lo
   usa — tasso deciso da Marco, fuori da questa misura. (Il meccanismo
   `codicePersonale` è già in `premi.ts:59`.)

## 5. COSA NON FARE — e perché

- **Non regalare «mesi» di quota**: la matematica di sopra (6,00-32,00 € contro
  4,92-8,90 € di incasso mensile). Le ricompense in quota si misurano in euro
  e si danno in operazioni puntuali (dieci, non cento).
- **Non dare XP per consumare AI**: chi spende di più riceve di più e spende
  ancora — il ciclo autoalimentato che la voce 38 combatte nel feed, qui con
  il denaro dentro.
- **Nessuna classifica pubblica con i nomi**: espone le persone e umilia chi sta
  in fondo. Se un giorno serve una classifica, anonima con @handle scelto
  dall'utente (il prodotto ha già l'handle pubblico volontario).
- **Niente premi farmabili**: ogni ricompensa legata a un contatore richiede
  che il contatore sia anti-abuso (il «7 giorni distinti» va costruito con un
  conteggio reale, non con accessi ripetuti lo stesso giorno — il difetto che
  `last-seen` conosce bene: la finestra delle sei ore).
- **Non premiare il solo accesso**: premiare il login senza fare nulla insegna
  a venire e non fare.

---

*Tranche 0 — zero righe di prodotto toccate. Il ramo porta solo questo
documento.*
