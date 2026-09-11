# LETTERA 248 — ARRESTO: la voce 6 (Studio Video: ritaglio e keyframe) è già chiusa su `origin/main` dal 16/8; resta solo il copy pubblico e il registro

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. La premessa
> «resta il residuo, probabilmente i keyframe» è falsa sui file. Nessuna lettera a Gemello 1.

## La misura che lo dimostra
| cosa | dove | misura |
|---|---|---|
| L'indice lo sa | ROADMAP.md:133 | «6 — 17/8 — LIBERATA: Studio Video chiuso, fuso e pubblicato con la pila B» |
| Il dettaglio è indietro | ROADMAP.md:959, 761 | «Restano due … ritaglio dell'inquadratura · keyframe. ⚠️ Non le ha chieste Marco … una proposta nostra, non un debito» |
| Il ritaglio | `src/features/video/inquadratura.ts:1-37` | «IL RITAGLIO DELL'INQUADRATURA (15/8, voce 6)», frazioni 0..1, un solo rettangolo per anteprima ed export |
| I keyframe | `src/features/video/keyframe.ts` (285 righe, ultimo commit `579b5f9c0` 16/8) | `EASING` 4 (40), `inquadraturaA` 122, `espressioneFFmpeg` 189 (`null` se < 2 keyframe o se w/h cambiano: 195-200), `inquadraturaResaA` 219, `spostaKeyframe` 251, `soloPanoramica` 276 |
| L'interfaccia | `src/app/video/page.tsx` | `inquadratura-rettangolo` 2623, `keyframe-traccia` 2876, `keyframe-aggiungi` 2885, `keyframe-curva` 2895, `clip-inquadratura` 3486, `keyframe-attiva` 3502; `accendiKeyframe` 1621, `aggiungiKeyframe` 1629, `togliKeyframe` 1636; i keyframe si salvano nel documento (538, 551, 1220) |
| Le unitarie | `tests/video-keyframe.test.ts` (17 `it`, 43-199), `tests/video-inquadratura.test.ts` (14) | fra le 17: «l'espressione vale gli STESSI numeri dell'anteprima agli istanti chiave» (185) |
| In browser, coi pixel, con l'export vero | `e2e/smoke-video-inquadratura.mjs` (369 righe), in `test:e2e:smoke` (`package.json:50`) | controllo positivo rosso/blu senza ritaglio (201-202); sezione 5 keyframe (282-289: traccia nella timeline, punto posato); sezione 6 esporta un MP4 e lo DECODIFICA con `<video>` (301-351): «IL FILE MOSTRA IL RITAGLIO CHE MOSTRAVA L'ANTEPRIMA»; telefono 375 con maniglia ≥ 44 px (355-362) |
| Il limite dichiarato | `keyframe.ts:12-21` | `crop` di ffmpeg valuta w/h una volta sola: si anima DOVE si guarda, non QUANTO; lo zoom animato «vuole `zoompan`, che non è provato» — un lavoro a sé, mai chiesto da Marco |

Le transizioni (`transizioni.ts`, `smoke-video-transizioni.mjs`) erano già chiuse il 3/8
(ROADMAP.md:959). Quattro su quattro sono sui file.

## Cosa resterebbe (nessuna delle tre è per Gemello 1)
1. **Il copy pubblico dice il falso**: `src/app/(marketing)/roadmap/page.tsx:534`, nella lista
   `autonomous` (487), promette ancora «ci piacerebbe aggiungere il ritaglio dell'inquadratura e
   i keyframe»; in `delivered` (46-486) la parola «keyframe» non compare (grep: 0). Il cancello
   `scripts/check-roadmap-consistency.mjs:23` legge questa pagina e alle righe 1178-1200 pretende
   che una cosa consegnata stia in `delivered`: spostare la frase è una riga di pagina + una
   riga di cancello, e il cancello non lo tocca un esecutore. Decide GLM cervello (o una lettera
   di 10 righe che tocchi solo `page.tsx`, se il cancello non protesta: da provare col cancello,
   non da supporre).
2. **Il registro**: ROADMAP.md:761 e 959 vanno allineati alla riga 133 (GLM cervello).
3. **Lo zoom animato** (`zoompan`): proposta nostra, non un debito. Entra in coda solo se Marco
   la vuole; non va scritta come «resta da fare».

Nota sui nomi: su origin esistono `claude/248-disegno` (`508b4a08`, 30/8) e
`claude/248-implementazione` (`54ddb174`, 3/9), entrambi antenati di main: sono la VOCE 248
(condivisione editabile), non questa lettera. Se il numero 248 verrà riassegnato, lo slug del ramo
non deve cominciare per `248-disegno`/`248-implementazione`.
