# LETTERA D'INCARICO 199 — voce 25, tranche 1: la foto della campagna per lingua non cambia niente (Gemello 1, bug dichiarato dalla 320-BIS)

> Scritta dal cervello di cantiere il 7/9/2026 su `origin/main` a `2cc6093b`.
> La 320-BIS (PR #30, fusa) ha consegnato la misura della voce 25 e ha
> **dichiarato un difetto senza curarlo**, perché fuori dal suo mandato: la
> foto della campagna «per lingua» viene scelta e poi ignorata. Questa lettera
> cura solo quello. È un bug: per la regola di Marco passa davanti al lavoro di
> costruzione. Ramo `claude/199-home-foto-per-lingua` da `origin/main`.
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 1. Il fatto, misurato sui file

`src/app/(marketing)/localized-landing.tsx`:

| riga | cosa fa |
|---|---|
| 187-191 | il commento promette: «`hero-campaign-it_it.png` ora basta a rendere la hero italiana diversa» |
| 193-196 | `fotoCampagna` sceglie il primo file esistente fra `public/hero-campaign-<locale>.png` e `public/hero-campaign.png` |
| 197 | `const hasCampaign = Boolean(fotoCampagna)` — **il nome del file scelto muore qui**: se ne usa solo il booleano |

`src/app/(marketing)/immaginia-landing.css`:

| riga | cosa fa |
|---|---|
| 483-486 | «la foto si attiva SOLO se `public/hero-campaign.png` esiste (classe messa dal server)» |
| **488** | `.has-campaign .ec-photo { background-image: url('/hero-campaign.png'); }` — **URL fisso**: qualunque locale, sempre la stessa foto |

Prova della 320-BIS, da ripetere: con un `public/hero-campaign-it_it.png` vero,
l'HTML di `/it_it` resta **byte-identico** a quello senza. Il commento alla
riga 191 dice il falso. Non è una regressione: non ha mai funzionato.

## 2. La cura (una variabile CSS, niente altro)

1. In `localized-landing.tsx`, dal file scelto ricava l'**URL pubblico**
   (`/hero-campaign-it_it.png` o `/hero-campaign.png`) e mettilo sul contenitore
   della hero come variabile CSS inline: `style={{ "--foto-campagna": "url('/hero-campaign-it_it.png')" }}`
   (tipizzata come `CSSProperties` con la chiave custom, idioma già in casa:
   cerca `as CSSProperties` in `src/app/(marketing)`). `hasCampaign` resta.
2. In `immaginia-landing.css:488`:
   `background-image: var(--foto-campagna, url('/hero-campaign.png'));` — il
   ripiego è l'URL di oggi, così **senza la variabile non cambia un pixel**.
3. Il commento alle righe 187-191 diventa vero: riscrivilo in una riga che
   dica il meccanismo (variabile CSS dal server), non la promessa.

Fuori territorio: la vetrina per mercato, la prova sociale per paese, l'ordine
delle sezioni — sono la tranche 2 della voce 25 e aspettano il disegno di
Marco (proposta nella misura 320, `docs/MISURA-320-home-per-lingua.md`).
Nessun file nuovo in `public/`: la foto per l'Italia la sceglie Marco, la
lettera cura il meccanismo. Niente chiavi i18n. Il marketing resta chiaro di
giorno e di notte (voce 199): la variabile porta un'immagine, non un colore.

## 3. Le prove (prima rosse, poi verdi)

1. **Unitaria** `tests/home-foto-per-lingua-199.test.ts`: la funzione che
   sceglie la foto (estraila se è inline: pura, `(locale, esiste) => url`)
   restituisce `/hero-campaign-it_it.png` quando il file per locale esiste e
   `/hero-campaign.png` altrimenti; e la pagina scrive la variabile
   `--foto-campagna` con quell'URL (prova strutturale sul sorgente, come la 181).
   **Controllo positivo**: senza la variabile nel sorgente la prova arrossisce.
2. **La prova della 320-BIS rovesciata**: build di `main` e del ramo, con un
   `public/hero-campaign-it_it.png` di prova presente **solo durante la prova**
   (creato e rimosso dalla prova stessa, mai committato): su main l'HTML di
   `/it_it` è identico a `/en_us`; sul ramo `/it_it` porta
   `--foto-campagna:url('/hero-campaign-it_it.png')` e `/en_us` il ripiego.
   Senza il file di prova, ramo e main producono HTML identico a meno dei
   fingerprint di build (la normalizzazione della 320-BIS).
3. Cancelli: `npm run typecheck`, `npm run lint`, `npm run test:unit`,
   `npm run test:budgets` (il CSS cresce di una riga: tetti fermi, se un
   numero si muove lo dichiari), `npm run test:e2e:contrasto` sul marketing.

Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 4. La ricevuta

Un commit con: le righe cambiate (tre file), l'esito delle prove col numero,
le due coppie di HTML (main/ramo × it_it/en_us) ridotte a «identico / diverso
per la variabile», i cancelli con l'uscita. Se scopri che la hero si disegna
altrove (un secondo `.ec-photo`, un'immagine `<img>` invece del fondo),
fermati e scrivilo: l'arresto con la misura è una consegna.
