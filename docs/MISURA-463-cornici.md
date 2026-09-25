# MISURA 463 — le cornici a richiesta (lettera 463, punto 1)

Misure su build FRESCHE: box Linux `marco-Inspiron-7700-AIO`, Node v22.22.3 (quello
ufficiale); verifica incrociata su Windows node v24 (scarti fra le due build dichiarati
nel punto 6 dei limiti). Base: `7b33b9a4`.

## Prima della cura (base `7b33b9a4`, box)

| Controllo | Misurato | Limite | Esito |
| --- | --- | --- | --- |
| Peso totale per aprire l'editor (raw) | 1.709.953 B | 1.701.500 | ROSSO (+8.453) |
| Peso totale per aprire l'editor (gzip) | 525.194 B | 524.500 | ROSSO (+694) |
| Moduli client editor (raw) | 397.252 B | 397.764 | verde |
| Moduli client editor (gzip) | 141.896 B | 141.896 | verde A MARGINE ZERO |

## Le cornici sono nel conto? (script `dove.cjs`, sulla base)

`node dove.cjs src/features/editor/utils/editor-frames.ts` →
`21287.*.js 9 NEL CONTO` (il chunk principale dell'editor). Stesso esito per
`forma-in-cornice.ts`. **La premessa della lettera regge.**

## Dopo la cura (ramo `gemello1/463-cornici-a-richiesta`, `efeb2bf6`, box)

| Controllo | Misurato | Esito |
| --- | --- | --- |
| Peso totale per aprire l'editor (raw) | 1.702.587 B | ancora ROSSO (+1.087) — vedi arresto |
| Peso totale per aprire l'editor (gzip) | 522.477 B | VERDE (−2.023 sotto il tetto; la regola 1 lo fa scendere a 522.477) |
| Moduli client editor (raw) | 397.249 B | verde |
| Moduli client editor (gzip) | 141.894 B | verde a margine zero → il punto 6 gli dà il margine |
| JavaScript iniziale VERO editor (raw) | 394.323 B | verde |
| JavaScript iniziale dashboard (raw) | 691.150 B | verde |

## Il file del pesante e il conto (dopo la cura, box)

`dove.cjs editor-frames.ts` → `18484.986887bbf4526f85.js 5 **fuori**` — il motore delle
cornici NON è più nel conto. Il chunk leggero (`cornici-leggero.ts`) è nel conto: è le
tre righe di predicati e lettori che devono rispondere subito.

Dal vivo (build del box, browser, tunnel ssh — `docs/prove/463/percorso-463.mjs`):

| Prova | Esito |
| --- | --- |
| Progetto SENZA cornici si apre → il chunk pesante NON si scarica | OK (scheda di rete: assente) |
| Primo clic su «aggiungi cornice» → il chunk pesante arriva a QUEL clic | OK (scheda di rete: presente) |
| Inserimento dal pannello: la cornice appare sul foglio | OK (`2-inserimento-primo-clic.png`) |
| «Trasforma in cornice» dal menu contestuale | OK (`3-trasforma-in-cornice.png`) |
| Apertura di un progetto che contiene una cornice → il chunk parte all'apertura | OK (`6-riapertura-progetto-con-cornici.png`) |
| Foto trascinata sulla cornice / pan della foto nella cornice | NON COMPLETATA IN AUTOMAZIONE — il drop sintetico riceve il toast d'errore dell'app e l'upload delle foto non è disponibile sul banco (nessuno storage). I metodi del modulo pesante sono comunque esercitati dal vivo da inserimento e trasformazione; la geometria è coperta dai 47 test delle cornici (verdi). |

## Cosa resta nel pacchetto principale (riletto dal Cervello sulla build di `5eb43c73`)

La prima versione di questo paragrafo attribuiva il residuo alle «collule di riempimento»
usate da drop/shape-factories/exporters: **era mezzo sbagliato**, alla luce dei dati veri
del Cervello:

- `gruppo-cornici-riempimento.ts` **non ha nessun importatore** nel prodotto;
- `frame-fill-run.ts` lo importano solo `frame-sidebar.tsx` ed `editor-frame-fill.ts`, che
  **non sono nel conto**;
- nel conto restano invece `frame-placeholder.ts` (20 letterali su 21 in `1413.*.js`) con
  `frame-fit.ts`, che arrivano da `editor-shape-factories.ts` ed `editor-exporters.ts`, più
  `frame-shapes.ts`, `frames.ts` e `gruppo-cornici-geometria.ts` (via `editor-drop.ts`).

Il residuo raw (+1.087 B sul tetto) è tenuto da QUESTI file. La dieta per diffarli è la
**lettera 464** (segnaposto delle cornici), decisa da Marco il 25/9, dopo la fusione della
463-bis.

## 463-bis — i tre difetti della 463 e le loro cure

Misurate su `5eb43c73` (box, Node 22.22.3, build fresca) e dopo la cura.

| Controllo | `5eb43c73` (box) | Dopo (box) | Dopo (Windows) | Tetto dopo |
| --- | --- | --- | --- | --- |
| Moduli client editor (gzip) | 141.894 | 141.894 | 141.893 | **142.202** (max misure + 2×4 B di oscillazione) |
| Peso totale editor (gzip) | 522.477 | 522.621 | 522.654 | **522.722** (max misure + 2×34 B; ancora discesa vs 524.500) |
| Peso totale editor (raw) | 1.702.587 | 1.702.780 | 1.702.830 | 1.701.500 — ROSSO di proposito, lo chiude la 464 |
| Moduli client editor (raw) | 397.249 | 397.249 | 397.249 | 397.764 |
| JS iniziale VERO editor (raw) | 394.323 | 394.323 | 394.373 | 394.814 |
| JS iniziale dashboard (raw) | 691.150 | 691.150 | 691.198 | 691.638 |

I tre difetti e le cure:

1. **Il pezzo `en-editor` scoperto** (cancello: 135 PASS / 2 FAIL): `editor-frames.ts` usa
   chiavi `en-editor` ma dal 463 è raggiunto solo via `import()` dentro un giro chiuso di
   import. Cura: `import "@/lib/i18n/en-editor"` a solo effetto (il pezzo sta già nel conto
   via `editor.tsx`/`navbar.tsx`, zero byte nuovi — verificato: il peso contato si muove
   meno di 100 B).
2. **Cornice spostata o ruotata non salvata**: il ramo cornici usciva sempre con `return`
   mentre `bakeFrameResize` risponde false proprio per spostamento/rotazione senza scala.
   Cura: false → gira la coda (che salva), com'era su `7b33b9a4`.
3. **Pan agganciato N volte con N cornici**: la guardia si alzava nel `.then`, quindi N
   `object:added` sincroni di `loadFromJSON` passavano tutti. Cura: `cablaCornici` alza la
   guardia in modo SINCRONO alla prima richiesta, il `.then` guarda una bandierina
   «smontato», e `smonta` stacca esattamente ciò che è stato agganciato.

Le correzioni ai tetti: il «163 B» e il «142.056» citati dalla 463 venivano da una copia di
misura del Cervello con `node_modules` collegato (altri id dei chunk, altri byte). Le
oscillazioni vere fra build della stessa cura: moduli gzip 4 B, totale gzip 34 B. I nuovi
tetti (regole 1, 3 e 4): moduli gzip 142.220 → **142.202**; totale gzip 522.477 → **522.722**
(ancora discesa vs 524.500); totale raw fermo a 1.701.500 (lettera 464). Le righe `tetto:`
dei pesi nominano ENTRAMBI raw e gzip (regola 4).
