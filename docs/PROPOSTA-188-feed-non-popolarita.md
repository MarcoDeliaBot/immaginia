# PROPOSTA 188 — Un feed che non premia solo la popolarità (voce 38)

**Misurata**: 5/9/2026, base `origin/main`@`1f3daf37`, esecutore Gemello 2 (glm 5.3). **Zero codice toccato**.

**Verdetto in una riga**: ci sono DUE feed, e sono in stati opposti — il feed
design ha GIÀ il ranking anti-popolarità richiesto (MUSA / MUSA V2:
novità dell'autore pesata, ricaduta di freschezza, serendipità deterministica,
slot per autore e per formato, tutto versionato), e la voce 38 nel registro è
stantia su quel punto; la galleria Community del Planner ordina SOLO per
data (`publishedAt DESC, id DESC`) — lì i due criteri proposti hanno oggetto.
Il costo di calcolo è la differenza vera: al volo per richiesta (MUSA, ~6
LATERAL + 2 finestre) contro un punteggio ricalcolato una volta al giorno e
letto a costo zero per richiesta.

## 1 · Misura (dal codice, non assunta)

### Feed design — `src/lib/server/social-explore.ts` (getExploreRows)

Tre ordinamenti reali, scelti dal parametro `sort`:

| sort | criterio misurato | dove |
| --- | --- | --- |
| `recent` | `publishedAt DESC` | riga ~249 |
| `popular` | `likeCount DESC, publishedAt DESC` — sì, è la popolarità grezza | riga ~248 |
| `quality` | **MUSA / MUSA V2** — il nucleo della voce 38 | righe 44-80 |

La UI della galleria usa `quality` nella scheda «Scopri» e `recent` altrove
(`src/features/social/scorsa-galleria.ts:105`: `sort=${scopri ? "quality" : "recent"}`).
Il sort di popolarità esiste come opzione, non come default del feed di scoperta.

**Cosa pesa già MUSA** (misurato riga per riga, `social-explore.ts:44-80,96-107,209-232`):

- **Interesse vero, non like grezzi**: like validi (i self-like valgono 0; i
  like da account < 24h valgono 0,25 — antifrode), remix ×8, commenti ×3, tasso
  di apertura `opens/(impressions+8)`;
- **novità dell'autore GIÀ pesata** — il primo esempio della lettera è già
  implementato: bonus per autori con ≤ 3 design (`CASE WHEN "creatorDesigns"
  <= 3 THEN 0.3`) e smorzamento per autori saturi
  (`0.7/sqrt(1+"authorImpressions"/25)`);
- **ricaduta di freschezza**: `exp(-ageDays/45) × 0.8`;
- **rotazione/serendipità**: `mod(abs(hashtext(identity || id)),100)/100 × 0.45`
  — mescolamento deterministico per visitatore (stesso vedente, stesso ordine);
- **diversità con vincolo**: `authorSlot` (penalità −0,35 per ogni design in più
  dello stesso autore nella finestra) e, in V2, `formatSlot` (−0,18 × fino a 4
  per proporzione ripetuta) — «un feed ottimizzato bene diventa venti post
  quadrati identici», cit. dal commento;
- **V2**: cura del canvas (`craft`, calcolata alla pubblicazione) e affinità
  personale (follow 0,6 + like-history 0,4; proporzione 0,2/graduazione), ENTRAMBE
  con tetto `LEAST(1, …)` — «nessuna profilazione: se viewerId è NULL
  l'affinità è zero»;
- **versionata e confrontabile**: `RANKING_VERSION` / `MUSA_RANKING_VERSION` /
  `MUSA_V2_RANKING_VERSION` (`product-events-shared`), come la voce 38 chiedeva.

**Costo di calcolo attuale**: `quality` è calcolato AL VOLO su ogni richiesta —
una CTE con ~6 `LEFT JOIN LATERAL` (like validi, remix, commenti, impressions,
impressions dell'autore, affinità) + 2 funzioni finestra, sulla tabella
candidata intera (paginazione a offset). È il costo più caro del progetto feed,
pagato solo sulla scheda «Scopri». La calibrazione delle soglie è BLOCCATA a
 sua volta dalla voce X09: «solo dopo dati reali sufficienti, non a intuito».

### Galleria Community del Planner — `src/lib/server/planner-community-db.ts:188-197`

**`ORDER BY p."publishedAt" DESC, p."id" DESC`** con paginazione a chiave
composita (24/48 per pagina, refill cap 4 su finestre corrotte, ricerca
accentata e jolly schermati). NON è popolarità: è SOLO recenza. Nessun segnale
di qualità (`copyCount`/`favoriteCount` esistono nella tabella e non entrano
nell'ordine), nessuna garanzia di visibilità minima per un autore nuovo: chi
pubblica in un giorno affollato scende sotto le pagine successive appena
arriva chiunque altro.

**Il registro (voce 38) è stantio sul design feed** — «manca la dimensione
qualità e un vincolo di diversità» descrive il mondo PRIMA di MUSA. Il residuo
reale è la galleria Planner + la calibrazione (X09).

## 2 · Proposta: due criteri per la galleria Planner (con costi)

### Criterio 1 — «Novità dell'autore + qualità», ricalcolato UNA volta al giorno

Un punteggio materializzato in colonna (`feedScore`), ricalcolato da un cron
giornaliero (stesso schema dei cron esistenti), con la STESSA forma dei termini
di MUSA adattati ai segnali già in `planner_style_publication`:

- novità autore: bonus se l'autore ha ≤ 3 pubblicazioni, smorzamento su
  impressioni/copie totali dell'autore (query aggregata sui contatori già
  presenti: `copyCount`, `favoriteCount`);
- qualità: `LEAST(1, favoriteCount/k)` + `LEAST(1, copyCount/k)` (saturazione,
  niente vincitore prende tutto);
- freschezza: `exp(-età giorni / 45)`;
- (facoltativo) serendipità giornaliera: `hashtext(id || current_date)`, così
  pari-merito ruotano giorno per giorno senza fingere qualità.

**Costo di calcolo**: 1 query aggregata AL GIORNO (più o meno i LATERAL di
MUSA, su una tabella più piccola) + un indice su `(feedScore DESC, id DESC)`;
a richiesta, il costo è IDENTICO a oggi (keyset sull'indice, O(righe pagina)).
Costo fisso e prevedibile, indipendente dal traffico. Contro: serve una
migrazione (pattern v61) e le posizioni durante la giornata non reagiscono a
copie fatte oggi — accettabile per una galleria, fatale per un feed live.

### Criterio 2 — Rotazione garantita, calcolata al volo (zero migrazioni)

Sulla finestra candidata (keyset su `publishedAt` per ~k×limit righe):

- `row_number() OVER (PARTITION BY authorId ORDER BY publishedAt DESC)` →
  penalità per i ripetuti (l'`authorSlot` di MUSA, −0,35 a slot): garanzia
  misurabile — ogni autore compare entro i primi N slot della pagina;
- secondo ordinamento tra pari: `hashtext(${visitatore} || id || current_date)`
  — mescolamento stabile per chi guarda, che RUOTA ogni giorno (visibilità
  minima garantita dalla finestra, varietà dal seme del giorno).

**Costo di calcolo**: 1 funzione finestra + hash sulle righe della finestra,
PER OGNI RICHIESTA — la stessa natura del costo che MUSA già paga sul feed
design (e lì è già pagato e funziona). Niente migrazioni, niente colonna;
il costo cresce col traffico, ma resta limitato dalla finestra candidata.

### Confronto e raccomandazione

| | Criterio 1 (giornaliero) | Criterio 2 (al volo) |
| --- | --- | --- |
| costo per richiesta | zero in più (indice) | finestra + finestra hash |
| costo fisso | 1 ricalcolo/giorno | cresce col traffico |
| migrazione | sì (1 colonna + 1 indice) | no |
| reagisce a oggi | no (dati di stanotte) | sì |
| garanzia di visibilità | via punteggio novità | via slot autore, misurabile |

**Raccomandazione**: Criterio 2 subito per la galleria Planner (la forma è
già provata in `social-explore.ts` e non tocca lo schema), Criterio 1 se e
quando la galleria cresce abbastanza che il costo per richiesta si sente. In
entrambi i casi: **versionare il criterio** (costante tipo `RANKING_VERSION`,
la lezione già scritta in voce 38) e non toccare le soglie di MUSA V2 senza i
dati della X09.
