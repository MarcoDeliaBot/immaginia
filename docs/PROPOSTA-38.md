# PROPOSTA — VOCE 38: UN FEED CHE NON PREMI SOLO LA POPOLARITÀ
*Tranche 0 (incarico 12, 15/9): misura e proposta. Zero codice.*

---

## 1. Cosa mostra oggi il feed, e con quale ordinamento esatto

«Il feed» non è uno: su main (`f76ee005`) la **Galleria** (`/gallery`) ha
**cinque tab con ordinamenti diversi** (`gallery/page.tsx:53`, default
`esplora` a `:68`):

| Tab | Endpoint / ordinamento | Riferimento |
|---|---|---|
| **Esplora** (default) | `/api/social?sort=recent` → `publishedAt DESC` (keyset) | `social.ts:209`, `gallery/page.tsx:5` |
| **Scopri** | `/api/social?sort=quality` → **MUSA**, ranking multi-obiettivo | `gallery/page.tsx:7`, `feed-esplora.ts:24` |
| **Classifica** | `/leaderboard` → **`weekLikes DESC, likeCount DESC, publishedAt DESC`** | `social.ts:164` |
| **Seguiti** | solo autori seguiti | `gallery/page.tsx:53` |
| **Salvati** | i salvati dell'utente | `gallery/page.tsx:53` |

**Più il feed della community Planner** (`planner-community-db.ts:187`):
ordina solo per **recenza**, keyset `(publishedAt, id)`.

## 2. La popolarità: dove è e quali segnali usa

L'unico ordinamento per popolarità è la **Classifica** (`social.ts:164`), ed è
una tab esplicita e opt-in («i design più amati negli ultimi 7 giorni»),
non il feed di default. I segnali:

- `weekLikes` = COUNT di `design_like` degli ultimi 7 giorni (`social.ts:153-159`);
- `likeCount` = i like totali storici (`social.ts:154`);
- `publishedAt` come terzo criterio di spareggio.

Il feed **Scopri** fino al 27/7 chiedeva `sort=popular`; da MUSA V2 chiede
`sort=quality` (`gallery/page.tsx:8-9`) — ranking multi-obiettivo con
**slot d'autore (−0,35) e di formato (−0,18)**, serendipità pseudonima per
chi guarda, novità pesata, e **regole versionate e congelate**:
`REGOLE_FEED` = `musa-v3.0` e `musa-v3.0-conservativa` (`regole-feed.ts:273-276`),
assegnazione per hash dell'identità (`feed-esplora.ts:157-166`), rollback via
variabile d'ambiente senza deploy. Il punteggio (`punteggio-feed.ts`) è tutto
**tassi per impression**, con aperture **corrette per la posizione** e
opportunità che scende con l'esposizione già ottenuta dall'autore: i tre
meccanismi che impediscono alla popolarità di autoalimentarsi sono scritti.

## 3. Quanti autori diversi nelle prime venti posizioni

**Da qui non è misurabile**: la distribuzione reale sta nel database di
produzione (Neon), che questo ambiente non ha — e non deve averlo senza il tuo
OK. Il metodo, pronto da girare:

- **Classifica** (deterministica, un solo ordinamento): eseguire la query di
  `social.ts:150-164` con `LIMIT 20` e leggere
  `COUNT(DISTINCT "ownerId")` — un numero, 10 secondi.
- **Scopri** (MUSA): la pagina è **composta per chi guarda** (seme
  pseudonimo dall'identità), quindi «il top 20» non è uno solo. La misura
  onesta è campionaria: N identità fittizie → comporre il top 20 per ognuna →
  riportare **autori distinti medi per vista** e **copertura totale**
  (quanti autori diversi compaiono almeno una volta su N viste). Il metodo è
  già la forma di `musa-simulazione.ts` (catalogo simulato con confondente di
  popolarità, generatore deterministico) — manca solo girarlo sui dati veri.

## 4. Le strade possibili da qui, con costo ed effetto

**Strada 1 — Misurare e pubblicare il numero (consigliata).**
Girare le due misure sopra sui dati veri e scrivere il numero nella voce.
Costo: una query + un piccolo script di campionamento (una sessione).
Effetto su chi pubblica: nessuno subito; per i nuovi e i piccoli la prova che
la rotazione esiste (o che non esiste).

**Strada 2 — Portare la diversità garantita anche nel Planner.**
La galleria planner ordina solo per recenza: stessa forma dello slot-autore
già provata in MUSA, senza migrazioni (calcolo al volo).
Costo: una sessione + prove. Effetto su chi pubblica: nel Planner chi pubblica
spesso non affolla più chi pubblica poco.

**Strada 3 — Cambiare i pesi o i default delle tab** (es. Scopri come tab
default al posto di Esplora, o alzare lo slot-autore).
Costo: minimo sul codice (il rollout è già a intestazione variabile), ma è
decisione di prodotto con un rischio vero: **la qualità percepita della home
del feed cambia per tutti**, e senza la misura della Strada 1 non si saprebbe
se è migliorata.

## 5. Raccomandazione

**Strada 1, poi decidere sulla 2 e sulla 3 col numero in mano.** La voce
chiedeva «regole versionate e confrontabili»: le regole lo sono già — manca
la misura che le confronti. Il rischio della Strada 1 è nullo (si misura, non
si cambia); il rischio di toccare pesi o default PRIMA di misurare è quello
stesso che la voce 38 nomina: spostare il circolo vizioso senza spegnerlo.

---

*Tranche 0 — nessuna riga di prodotto toccata.*
