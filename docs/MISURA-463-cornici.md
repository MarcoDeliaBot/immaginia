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

## Cosa resta nel pacchetto principale (per l'arresto dei due raw)

La cura ha tolto dal conto il motore delle cornici (~7,4 KB raw / ~3,3 KB gzip misurati).
Il residuo +1.087 B raw sul tetto è tenuto dall'ecosistema restante: `frame-placeholder.ts`
e le collule di riempimento (`frame-fill-run.ts`, `gruppo-cornici-riempimento.ts`) usate
anche da `editor-drop.ts`, `editor-shape-factories.ts` ed `editor-exporters.ts` — file
fuori dal territorio di questa lettera. Servirebbe un'altra lettera per diffelarli.
