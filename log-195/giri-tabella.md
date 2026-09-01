# INCARICO 48 — la tabella dei giri (voce 195)

Macchina: Windows, 125,6 GB RAM, pagefile 34,5 GB — NON la macchina dell'indagine
(marco-Inspiron-7700-AIO, Linux, 14 GiB RAM + 4 GiB swap): i valori di swap sono
il pagefile Windows misurato con tmp/memoria.ps1 (equivalente locale di `free -m`,
dichiarato in ricevuta). Campionamento ogni 5 s durante ogni build.

| giro | esito | swap/pagefile al momento | heap dichiarato | firma dell'errore |
|---|---|---|---|---|
| A1 | CROLLATO, exit 134 | 8.956/34.490 MB (26%), commit 78%, 65,5 GB RAM libere | 512 MB (forzato: NODE_OPTIONS) | «Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory» |
| A2 | CROLLATO, exit 134 | 26%, commit 79%, 64,2 GB RAM libere | 768 MB (forzato) | stessa firma, identica |
| E1 (controprova 1) | CROLLATO, exit 134, MESSAGGIO ONESTO stampato 2 volte (prima del retry e dopo il secondo crollo) | ~26% | 256 MB nel cancello (TETTO_HEAP_BUILD_MB) | firma OOM + «NON è un errore del codice» |
| E2 (controprova 2) | VERDE, exit 0, warning 2/2 | ~26% | 8192 nel cancello | — |
| naturale (pre-cura) | VERDE, exit 0 | ~26% | default di node | — |

Separazione delle cause: OGNI crollo osservato ha il pagefile al 26% e 64+ GB di
RAM libere → causa = TETTO DELL'HEAP (incarico 34), non la swap. La firma è
diversa da quella dell'indagine (SIGSEGV nei thread GC a swap ≥99,5%): qui è
l'abort OOM con exit 134. La causa swap non è riproducibile su questa macchina
senza attraversare il 90% di swap (condizione di arresto 4) e il suo rimedio è
di sistema (Marco, root).
