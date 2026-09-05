# MISURA 183 — I residui della voce 144: ricostruzione e verdetto

> Incarico 183 · voce **144** del registro («sei difetti di navigazione e
> scrittura nell'editor», segnalati da Marco il 16/8) · misurato su
> `origin/main`@`1f3daf37` del 5/9. **Zero codice toccato.**
>
> **VERDETTO: la voce 144 è CHIUSA PER INTERO. Non esiste nessun residuo
> aperto, quindi nessuna correzione da consegnare.** La premessa della
> lettera («restano 5») era la lettura di un registro non aggiornato dopo le
> fusioni tardive; la ricostruzione qui sotto è tutta verificata con
> `git merge-base --is-ancestor` su `origin/main`.

## 1 · I sei difetti originali (ricostruiti con certezza)

Fonti: riga 1091 di `ROADMAP.md` (voce 144, aggiornata al 17/8), riga 15428
(archivio, diagnosi completa del 16/8), i commit nel git log.

| | difetto | descrizione originale |
|---|---|---|
| **A** | categoria Blocchi | i Blocchi di contenuto restano in Elementi per scelta esplicita; la soluzione è una categoria «Blocchi», non un trasloco cieco |
| **B** | persistenza sottocategorie | il componente era fuori da ogni condizione `view` e compariva in coda a Forme, Frecce e altre viste; rendere esplicita l'appartenenza alla vista e provarne presenza/assenza |
| **C** | cursore | difetto visivo del caret; causa poi provata: `charWidthsCache` riempita col font di ripiego e mai ripulita (`clearFabricFontCache` mai chiamata) |
| **D** | anteprime template | il pannello non gestiva `onError`: distinguere asset mancante, URL guasto e caricamento, con fallback dignitoso |
| **E** | correttore italiano | `public/dict/it.txt` non conteneva «elettricista»; serviva un corpus da fonti con licenza commerciale, precisione e falsi positivi misurati, «Aggiungi al dizionario» mantenuto |
| **F** | tutti i formati | introdurre `all` come VISTA (non sesta copia dei dati) nel selettore formati, mantenendo categorie, formato personalizzato, accessibilità e 36 lingue |

## 2 · Le consegne, una per una (tutte dentro `origin/main`, verificate)

| | consegna | commit | prova che lo copre |
|---|---|---|---|
| **D** | 17/8 | `8333252a` | `tests/difetto-144-anteprime.test.ts` |
| **A + B + D** | 18/8 | `7019477c` («144 A/B/D consegnati») | — |
| **B** (dettaglio) | 18/8 | `16caaeed` — mappa vista→sottocategorie PURA (`sottocategorie-elementi.ts`), showSection e ternari sparsi eliminati, testid nuovi, DIECI viste provate una per una con prova di assenza | `tests/sottocategorie-144b.test.ts` + e2e `smoke-subcategorie-144b` |
| **C** | 29/8 prima stesura `e86deab0` → **rifiutata** (prova ballerina, 4 giri con rossi diversi — rifiuto scritto in tavola) → ri-consegna dal ramo `claude/144c-cursore` (`9e56c56c`) → **fusa il 4/9 come `e1dab420`** (incarico 28: «un solo segnale per i due lati del confronto») | `e1dab420` | la prova del cursore con segnale unico |
| **E** | 29/8 | `456f057e` — correttore italiano: `src/features/editor/utils/correttore.ts` (tokenizzazione con posizioni, suggerimenti a distanza di edit, parole personali in localStorage), pulsante Correggi nella toolbar flottante, sottolineature come stili per carattere transitori | `tests/correttore-ortografico.test.ts` |
| **F** | 29/8 | `456f057e` — «vista Tutti in cima alle categorie del selettore formati: all è una vista e non una sesta copia dei dati»; `pannello-scarica.tsx` riga 6: «Si apre da UNA voce del menu Esporta e contiene tutti i formati» | i18n 9 chiavi × 36 lingue; +19 test nella consegna |

Verifica d'ancoraggio eseguita oggi: `456f057e`, `e1dab420`, `8333252a`,
`16caaeed`, `7019477c` sono tutti **antenati di `origin/main`** (merge-base
verificata, cinque su cinque DENTRO). E i manufatti fisici: «elettricista»
è presente in `public/dict/it.txt` (1 occorrenza su 126.144 righe),
`src/features/editor/utils/correttore.ts` e la sua prova esistono su main,
`pannello-scarica.tsx` dichiara il pannello unico dei formati.

## 3 · Perché sembrava aperto (da non ripetere)

La tavola PRESE dell'31/8 registrava «144 (residuo C): CONSEGNATA MA NON
FUSA» e «144 (residuo E): PRESA» — righe vere **alla loro data**, sopravvissute
alle fusioni successive: C è stata fusa il 4/9 (`e1dab420`, incarico 28) e
C+E+F erano già consegnati il 29/8 (`456f057e`). La riga di coda della voce
(1091) si ferma al 17/8. I registri sono territorio di ZCode: **segnalo lo
scarto, non lo correggo** — la voce 144 può essere chiusa nel registro alla
prossima passata del Cervello.

## 4 · Correzioni consegnate con questa lettera

**Nessuna.** Non c'è nessun residuo da correggere: i sei difetti hanno tutti
una consegna fusa e una prova. La condizione «correggi solo se piccolo e
isolato» non trova materiale.

---
*Misura consegnata da Gemello 1 (incarico 183). Nessun file sotto `src/`
toccato; tutti i commit citati verificati con `git merge-base --is-ancestor`
contro `origin/main`@`1f3daf37`.*
