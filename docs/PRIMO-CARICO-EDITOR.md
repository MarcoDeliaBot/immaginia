# PRIMO CARICO DELL'EDITOR — LA MAPPA (voce 42/290, incarico 115)

Data: 4/9 · base: `origin/main` `cc519964` · build: `npm run test:warnings` (exit 0, heap di casa)

## I quattro numeri del tetto (da `npm run test:budgets`)

| misura | valore | tetto | margine |
|---|---|---|---|
| editor raw | 1.688.159 B | 1.690.000 B | +1.841 |
| editor **gzip** | **518.572 B** | 518.000 B | **−572 (FUORI)** |
| dashboard raw | 710.136 B | 725.000 B | +14.864 |
| dashboard gzip | non censita dai tetti | — | — |

⚠️ Il gzip dell'editor è **già fuori tetto prima di questo incarico**: attribuito alla base con build di confronto su `07ea69c2` vergine (518.992, ricevuta 111). Alzarlo è di Marco.

## La mappa — editor (iniziali + differito, 33 chunk, stessi del cancello)

| chunk | raw | gzip | nota |
|---|---|---|---|
| `5723` | 515.409 | 155.912 | **Fabric** — la libreria del canvas |
| `f1ea1b43` | 308.032 | 87.897 | **l'app editor** (components + use-editor) |
| `afecc759` | 173.025 | 54.366 | **React** (runtime) |
| `7702` | 173.640 | 46.505 | **ReactDOM** |
| `5224` | 54.423 | 17.779 | condiviso (senza marcatori riconoscibili) |
| `1176` | 49.658 | 16.806 | **filigrana + correttore + proprietà** (watermark.*, spell.*) |
| `4171` | 48.950 | 16.414 | radix (menu/dropdown) — anche nella dashboard |
| `9412` | 56.640 | 12.877 | condiviso editor |
| `1ce97507` | 33.577 | 11.869 | condiviso editor |
| `6641` | 31.135 | 11.280 | chiavi comuni (common.*) — anche dashboard |
| `5063` | 28.568 | 10.058 | condiviso dashboard |
| `7189` | 29.229 | 8.336 | condiviso dashboard |
| resto (22 chunk) | ~75.000 | ~26.000 | page, webpack runtime, main-app, vari condivisi |
| **totale** | **1.688.159** | **518.572** | — |

## La mappa — dashboard (24 chunk, raw 710.136 / gzip 225.308)

Stessi due giganti React/ReactDOM (100.871 gz) + `4171` radix (16.414) + elenco progetti e chiavi comuni. La rotta della dashboard **passa i suoi tetti**.

## Lettura (perché non si libera facilmente)

1. I due giganti (54+46 = 100 KB gzip) sono **React/ReactDOM**: framework, presenti in ogni rotta, intoccabili.
2. **Fabric** (155.912 gz in `5723`) è il canvas: è il prodotto. È già in caricamento differito dal 29/7 — il totale del tetto lo conta comunque perché il registro `react-loadable-manifest` traccia **anche gli import() semplici** di componenti client: **misurato** — spostando il pannello filigrana dietro `import()` al montaggio, il totale NON è sceso (518.572 → 518.582, +10 B di indiretta), perché il chunk resta tracciato. La via «next/dynamic o import() libera il totale» è **falsa su questa base**: chi ha scritto i tetti conta tutto quello che webpack separa.
3. Il resto (~360 KB raw / ~115 KB gzip) è il codice proprio dell'editor nei file **occupati** (`use-editor`, `properties-panel`, `layers-sidebar`, `floating-toolbar`…) o framework: nessun modulo liberabile ≤15 righe senza toccarli.

## Conclusione

- Il margine gzip dell'editor è **negativo di 572 B su base già rossa**: ogni lettera che aggiunge byte all'editor è rossa finché non si libera spazio *reale* (estrarre biblioteche da Fabric, spezzare `en-editor`, o una decisione di Marco sul tetto).
- La mappa è lo strumento: rilanciabile con `node scripts/mappa-primo-carico.mjs` dopo ogni build.
