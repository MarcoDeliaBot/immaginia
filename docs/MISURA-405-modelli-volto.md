# MISURA 405 — Modelli per ritocco volto / effetto cartone

**Tranche 0 · solo misura · nessun codice.** Scritta il 17/9/2026 su
`origin/main` @ `2deb813c`. Nessun modello è stato aggiunto, nessuna query
eseguita, `verified-models.ts` e `tetto.ts` intoccati.

**La premessa regge** (criterio `voce-112` rilanciato oggi): rosso —
`verified-models.ts:12` elenca 1 modello (`studioludens/birefnet-lite-512`),
nessuno è un modello volto/cartone.

**Verifica della soglia (condizione d'arresto)**: dei tre candidati misurati,
**due** stanno sotto 0,08 € a chiamata (0,04 €), uno sopra (0,10 €). La
condizione «nessuno sotto 0,08» NON scatta; il terzo è segnalato perché
supererebbe l'operazione più cara di oggi.

---

## 1. Com'è fatto `verified-models.ts`

**Forma di una voce** (`src/lib/verified-models.ts:2-9`): la chiave è l'id del
repo HuggingFace; il valore è `{ revision: string, assets: readonly ModelAsset[] }`
dove `ModelAsset = { file: string, bytes: number, sha256: string }`. La voce
unica sta alla **riga 12** (`studioludens/birefnet-lite-512`, revisione pinata,
3 asset verificati — l'ultimo è l'ONNX fp16 da ~98,5 MB).

**Come funziona** (`verified-models.ts:38-91`): `ensureVerifiedModel(modelId,
cacheKey)` scarica ogni asset da
`https://huggingface.co/<id>/resolve/<revision>/<file>`, ne verifica **bytes e
SHA-256** contro la voce, e lo mette nella Cache API del browser. Pronto =
pesi identici al byte a quelli pinati. È la strada **locale**: i pesi stanno
nel browser, zero rete a ogni uso, e zero fornitori.

**Chi lo legge**:

| file:riga | cosa fa |
|---|---|
| `src/lib/remove-bg.ts:20` | importa `ensureVerifiedModel` e `VERIFIED_MODELS`; a riga 22 pinna `MODEL_ID = "studioludens/birefnet-lite-512"`, a riga 28 chiama `ensureVerifiedModel(MODEL_ID, "transformers-cache")` |
| `src/app/(marketing)/rimuovi-sfondo/page.tsx:6` | importa `VERIFIED_MODELS` per la pagina pubblica di rimozione sfondo |
| `src/lib/livelli-v2/banco-browser.ts:13` | NON usa il registro: pina le revisioni detection/SAM nel proprio file («Le revisioni sono PINNATE qui (e non in verified-models.ts) perché è un…») — precedenza dichiarata |

⚠️ Nota onesta per la scelta: il registro serve ai pesi **scaricati nel
browser**. I candidati del §2 sono inferenza **remota** su fal — nessun peso
entra nel repo, quindi il problema «licenza dei pesi compatibile» cambia natura
(restano i termini di servizio del fornitore, da verificare prima della
tranche di codice).

**Il fornitore già collegato** (per il §2): fal — client in
`src/lib/server/fal-client.ts` (`FAL_API_BASE = "https://fal.run"`, riga 1;
modelli in uso: `fal-ai/flux-pro/v1/fill`, `fal-ai/sam2/*`), chiave `FAL_KEY`
dichiarata in `src/lib/ambiente.ts:319`.

## 2. I tre candidati (prezzi dichiarati dal fornitore, misurati 17/9/2026)

| # | modello (nome esatto) | cosa fa | prezzo dichiarato | fonte |
|---|---|---|---|---|
| 1 | `fal-ai/image-editing/face-enhancement` | ritocco professionale del volto (migliora i lineamenti preservando l'identità) | **$0,04 a immagine** («Your request will cost $0.04 per image») | https://fal.ai/models/fal-ai/image-editing/face-enhancement |
| 2 | `fal-ai/image-editing/style-transfer` | trasferimento di stile immagine→immagine (cartone, anime, stili artistici) | **$0,04 a immagine** (stessa frase sulla pagina) | https://fal.ai/models/fal-ai/image-editing/style-transfer |
| 3 | `fal-ai/cartoonify` | trasforma la foto in artwork cartone 3D | **$0,10 a immagine** («Your request will cost $0.10 per image») | https://fal.ai/models/fal-ai/cartoonify |

Conversione: il listino di casa (`tetto.ts`) tratta i dollari dei fornitori
come euro 1:1 — qui idem, dichiarato. Soglia della lettera (0,08 €): i
candidati 1 e 2 passano (metà del tetto attuale), il 3 no.

## 3. Cosa cambierebbe in `COSTI_STIMATI_EURO` e quanto pesa sul Pro

Oggi il tetto ha 13 voci; la più cara è `vettoriale` = 0,08 €; la quota Pro è
**400 operazioni AI/mese** (`aiMese`, `listino.ts:112`). L'aggiunta è **una
riga per voce** in `COSTI_STIMATI_EURO` (e la voce nuova entra anche in
`OPERAZIONI_CARE` in `quota.ts` per essere contata — è codice della tranche 1,
non di questa misura):

| voce nuova | prezzo stimato | peggior caso Pro (tutta la quota su quella voce) | confronto con oggi |
|---|---|---|---|
| `ritocco-volto` (candidato 1) | 0,04 € | 400 × 0,04 = **16 €/mese** | metà del peggior caso attuale (`vettoriale`: 32 €/mese) |
| `cartone` (candidato 2, style-transfer) | 0,04 € | **16 €/mese** | idem |
| `cartone` (candidato 3, cartoonify) | 0,10 € | **40 €/mese** | supererebbe `vettoriale` e diventerebbe la voce più cara del listino |

Utente gratis (quota 40/mese, `listino.ts:111`), peggior caso: 40 × 0,04 =
**1,60 €/mese** (candidati 1-2) o 40 × 0,10 = **4,00 €/mese** (cartoonify).

## 4. Raccomandazione

**Ritocco volto → `fal-ai/image-editing/face-enhancement`; effetto cartone →
`fal-ai/image-editing/style-transfer`, entrambi a 0,04 €: metà del tetto
attuale, stessa famiglia e stesso endpoint già parlato da `fal-client.ts`
(zero lavoro di integrazione nuovo), mentre `cartoonify` è scartato perché a
0,10 € diventerebbe l'operazione più cara del listino.**

---

*Misura scritta, non eseguita: nessun prezzo è stato inventato — dove la
pagina del fornitore non fosse più raggiungibile alla lettura, il numero va
rimisurato prima della tranche di codice (stessa regola di
`fal-client.ts:5-10`).*
