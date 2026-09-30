# MISURA 464 — i segnaposto delle cornici a richiesta

**30/9/2026** · lettera 464 · ramo `gemello1/464-segnaposto-a-richiesta`
Base: `origin/main` = **`706b8af0`** (30/9, ore 08:20 — contiene la fusione
della 463 + 463-bis, verificata con `git log --format=%s | grep -c
"^Fusione delle LETTERE 463 + 463-BIS"` = **1**, come da correzione 1 del
Cervello; il controllo `merge-base --is-ancestor e75dbb3b` della lettera non
vale più perché la fusione è avvenuta per rebase).

## La base misurata (box Linux, Node v22.22.3, build fresca di `706b8af0`)

| Controllo | base (box) |
| --- | --- |
| Peso totale editor (raw) | **1.702.899** (FAIL, tetto 1.701.500) |
| Peso totale editor (gzip) | 522.662 (verde, tetto 522.722) |
| Moduli client editor (gzip) | **141.935** (FAIL, tetto 141.902) |
| Moduli client editor (raw) | 397.368 |
| JavaScript iniziale VERO editor (raw) | 394.323 |
| JavaScript iniziale dashboard (raw) | 691.269 |

Cancello della base: **136 PASS / 2 FAIL** — esattamente i due FAIL attesi
dalla correzione 2 del Cervello (moduli e raw; il rosso dei moduli è arrivato
con la fusione del ramo 283, non è della 464).

**Scostamento dichiarato**: il raw di base (1.702.899) esce dalla finestra
«1.702.780 ± 60 B» della lettera (massimo 1.702.840) per **+59 B**. La causa
è la stessa che la correzione 2 nomina: la fusione del ramo 283 ha spostato i
conti (moduli gzip da 141.894 a 141.935 sul box). Le correzioni del Cervello
riscoprono il metro («rispetto alla base») e si aspettano il run completo
(correzione 3: alla fine 1 FAIL, i moduli; il raw torna verde): la cura è
partita con questo scostamento dichiarato.

## La cura

`frame-placeholder.ts` (il disegno) esce dal pacchetto principale e viaggia
col modulo pesante delle cornici: `editor-frames.ts` ri-esporta
`mettiSegnapostoFoto`, e `caricaCornici()` lo porta alla prima cornice. La
parte leggera (dieci colori del capitolato 243, il tipo
`CorniceConSegnaposto`, `haSegnaposto`) si sposta in `cornici-leggero.ts`,
che NON importa il pesante; `frame-placeholder` ri-esporta tutto al suo
indirizzo storico. Il caricatore (`creaCaricatore`) dimentica un fallimento:
una promessa rifiutata non resta più in memoria per sempre.

## I letterali del disegno, prima e dopo

- **Prima** (misura del Cervello su `e75dbb3b`): 20 dei 21 letterali di
  `frame-placeholder.ts` stavano nel chunk **`1413.*.js`, che era nel conto**
  del peso totale.
- **Dopo** (build della cura): il letterale del bordo `#8CB8F5` sta nel chunk
  pigro **`1413.5d2c6fb3980ae914.js` sul box** e **`4668.c850a60a647ccbd4.js`
  su Windows** — stesso numero di chunk sul box, ma il modulo ora è raggiunto
  SOLO dall'`import()` di `editor-frames`: è fuori dall'insieme contato della
  rotta editor. Lo prova il conto: **raw −4.725 B** sul box, che è proprio il
  peso di `frame-placeholder` + `frame-fit` (stima della lettera: −4.950).
- **Prova dal vivo** (script su build del box, scheda di rete): aprendo un
  progetto SENZA cornici, nessuna richiesta di chunk carica il modulo del
  motore (cerco `attachFramePan` nei corpi richiesti: zero); al primo
  «aggiungi cornice» il chunk arriva, e la cornice appare col segnaposto
  disegnato. Schermata: `docs/prove/464/prima-cornice-segnaposto.png`.

## I numeri, prima e dopo

| Controllo | base (box) | dopo (box) | dopo (Windows) | tetto dopo |
| --- | --- | --- | --- | --- |
| Peso totale editor (raw) | 1.702.899 | **1.698.174** | 1.698.270 | **1.698.370** (verde) |
| Peso totale editor (gzip) | 522.662 | **521.007** | 521.510 | **521.580** (verde) |
| Moduli client editor (gzip) | 141.935 | **141.935** | 142.057* | 141.902 (fermo, FAIL atteso) |
| Moduli client editor (raw) | 397.368 | **397.368** | 397.402 | 397.764 (fermo, verde) |
| JavaScript iniziale VERO editor (raw) | 394.323 | **394.323** | 394.401 | 394.814 (fermo, verde) |
| JavaScript iniziale dashboard (raw) | 691.269 | **691.269** | 691.362 | 691.638 (fermo, verde) |

\* Il metro «moduli client» ha un'oscillazione nota fra box e Windows di
~115-120 B misurata su build identiche (base 90fff048: box 141.894, Windows
142.052 — readme dei tetti, lettera 463-bis). Il confronto che vale è
macchina-su-macchina: **sul box i moduli NON si muovono di un byte**
(141.935 → 141.935; raw 397.368 → 397.368).

## I tetti nuovi, con i conti (verificati con `node -e`)

- **Peso totale raw**: regola 1 — la più alta delle due misure + il doppio
  dell'oscillazione (50 B): `Math.max(1698174, 1698270) + 100 = 1698370`.
- **Peso totale gzip**: `Math.max(521007, 521510) + 70 = 521580`.
- **La dieta**: `1702899 − 1698174 = 4725` B sul box (soglia della lettera:
  almeno 3.000 — passa).
- **I moduli**: `141935 − 141935 = 0` — non crescono rispetto alla base
  (correzione 2).
- Uscita di `node -e`:

```
raw:  max(1698174,1698270)+100 = 1698370
gzip: max(521007,521510)+70 = 521580
dieta raw box: 1702899-1698174 = 4725
dieta gzip box: 522662-521007 = 1655
moduli: 141935-141935 = 0
```

I due tetti si muovono nello stesso commit, e la prima riga `tetto:` del
messaggio nomina ENTRAMBI (la legge `tests/tetti-regola.test.ts`).
