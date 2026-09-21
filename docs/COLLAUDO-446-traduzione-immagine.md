# COLLAUDO 446 — VOCE 156: la traduzione delle immagini, dal vivo, in tre alfabeti

**21 settembre 2026** · voce **156** del registro, lettera 446 · collaudo su
`origin/main`@`09b20a3e`, ramo `gemello2/446-collaudo-traduzione-immagine`,
worktree `collaudo-446`.

---

## IN CIMA · IL COSTO: zero, provato riga per riga (nessun arresto)

Il giro completo di «Traduci il testo dell'immagine», misurato sul codice e
contato dal banco:

| passaggio | che cosa parla con chi | rete | costo |
|---|---|---|---|
| 1. rileva le scritte | `decomposeFlatImage` (magic-layers.ts:480) → **PaddleOCR nel browser** (`paddle-ocr.ts`: ONNX locale, l'unico fetch è `/models/rapidocr/dict.txt`), tesseract.js da CDN solo di riserva | zero verso fornitori | **0** |
| 2. traduce il quaderno | **UNA sola** `POST /api/traduzione-immagine` → `openrouterChat` (openrouter.ts:29) | OpenRouter | **0** |
| 3. ricompone e verifica | `ricomponi` + `verificaFedelta` (traduzione-immagine.ts, puro) | zero | **0** |

La catena «gratuita» NON può cadere su un modello a pagamento: i sei slug di
`OPENROUTER_FREE_MODELS` (openrouter.ts:14-21) finiscono **tutti** con
`:free` — gemma-4-31b, nemotron-3-120b, qwen3-next-80b, gpt-oss-20b,
gemma-4-26b, llama-3.3-70b. Se nessuno risponde, `openrouterChat` torna
`null` → la rotta risponde `servizioAssente: true` → l'utente vede le
scritte ORIGINALI (mai una traduzione inventata). Nessun ripiego a pagamento
esiste nel codice.

**Conto delle chiamate per giro**: 1 sola POST alla rotta, qualunque sia il
numero di caselle (fino a 40 nel quaderno, traduzione-immagine rotta
`MAX_CASELLE = 40`) — dentro, UNA `openrouterChat`, che al massimo TENTA sei
HTTP in sequenza (tutti `:free`). Contato dal banco: 3 giri → 3 POST
(`chiamateRotta.count`). Altri fornitori: nessuno.

## I CINQUE IMPORTATORI (la lista della lettera, completata)

`git grep` su main: 1. `ai-sidebar.tsx` (il pannello), 2. la rotta
`api/[[...route]]/traduzione-immagine.ts`, 3. `quota.ts` (il tipo
`OperazioneAi`), 4. `tetto.ts` (il listino a 0 €), **5. `traduci-immagine.ts`
(158 righe) — il ponte** che infila OCR, rotta e `ricomponi` l'uno nell'altro.

## IL GIRO UTENTE, DAL VIVO — con il mock dichiarato

Su questa macchina **non c'è `OPENROUTER_API_KEY`** e la lettera vieta le
chiamate a pagamento: la risposta del traduttore è IN SCATOLA nel browser
(Playwright route, l'idioma dell'e2e-156 di casa). Tutto il resto è VERO:
OCR Paddle nel browser, protocollo della rotta, `verificaFedelta`,
`adattaDimensione`, la transazione fabric (sfondo rammendato + caselle, un
solo annulla). Le TRE scritte italiane: «GRANDE APERTURA», «Solo 9,99 €
oggi», «Non perdere l'offerta» — in inglese una casella riceve di proposito
la traduzione infedele (prezzo sparito).

Comando: `BASE_URL=… node e2e/collaudo-446-tre-lingue.mjs` — **VERDE, 16/16**.

| lingua | tradotto | il layout regge | verificaFedelta |
|---|---|---|---|
| **it → inglese** | SÌ — «GRAND OPENING», «Do not miss the offer» | SÌ — caselle dentro i bordi | respinge l'infedele («Only € today», il 9,99 sparito) e mostra l'ORIGINALE |
| **it → arabo** | SÌ — «افتتاح كبير», «اليوم فقط 9,99 يورو», «لا تفوّت العرض» | SÌ — dentro i bordi (schermata `docs/prove/156/arabo.png`, «3 scritte tradotte, 0 da rivedere») | la negazione «لا» passa; il prezzo resta |
| **it → giapponese** | SÌ — «グランドオープン», 「今日だけ9,99ユーロ」, 「オファーをお見逃しなく」 | SÌ **dopo la cura CJK** — il corpo stringe invece di sporgere | la negazione «なく» passa; il prezzo resta |
| **servizio assente** (rotta VERA senza chiave, quarto giro) | NO, e va detto: tornano le ORIGINALI come caselle modificabili | SÌ | il toast onesto: «Servizio di traduzione offline: le scritte originali restano come caselle modificabili» (schermata `servizio-assente.png`) |

**Il viaggio in CATENA it→en→ar→ja non esiste per disegno**: dopo il primo
giro le scritte sono caselle fabric, non più testo cotto nell'immagine —
ogni lingua riparte da un'immagine fresca (tre giri indipendenti, come
provato).

## LE CURE (quattro, tutte sotto le venti righe, un test ciascuna)

1. **Arabo e giapponese erano IRRAGGIUNGIBILI** — il selettore della voce 156
   (`ai-sidebar.tsx`, `traduci-lingua`) offriva solo it/en/es/fr/de: il giro
   chiesto dalla lettera non si poteva nemmeno cominciare. Due `<option>`
   (العربية, 日本語 — il nome della lingua arriva alla rotta in italiano, come
   già per il gateway). Prova: `tests/traduci-lingue-446.test.ts` 2/2.
2. **La fedeltà era solamente latina** — una negazione tradotta FEDELMENTE in
   arabo («لا») o giapponese («ない/なく/ません») veniva respinta come
   «negazione-persa» e la casella mostrava l'originale. `NEGAZIONI_SENZA_SPAZI`
   cercate nel testo compatto, solo quando l'originale negava.
   Prova: `tests/fedelta-negazioni-446.test.ts` (4 test, controllo positivo
   incluso: la negazione DAVVERO persa resta respinta).
3. **Il nome proprio fantasma** — l'OCR legge «l'offerta» come «I'offerta»:
   la maiuscola di mezzo frase diventa il nome «Iofferta» e OGNI traduzione
   fedele viene bocciata («nome-mancante»). L'articolo apostrofato in
   maiuscolo non è più un nome; i nomi veri restano sorvegliati (test:
   «Vieni da Immaginia» → «Come to Zulily» resta un problema).
4. **I glifi CJK pesano un em intero** — `adattaDimensione` stimava tutti i
   caratteri larghi 0,55 em: la riga prezzo giapponese usciva dallo sfondo di
   19 px dichiarandosi «entra». Fattore 1,0 per i glifi CJK/kana/hangul e,
   nelle lingue senza spazi, l'unità di misura diventa il carattere (una
   «parola» unica lunga quanto il testo sembrava sempre entrare).

## I REPERTI NON CURATI (decisione di Marco)

- **L'errore d'OCR entra nelle caselle e la fedeltà non può accorgersene.**
  Sul banco di questa macchina Paddle legge anche testo pulito con i bordi
  sporchi: «GRANDE APERTURA» → «RANDEAPERTUF», l'€ perso, «l'» → «I'». Le
  caselle nascono con QUEL testo; la cura 3 toglie una classe di falsi
  respinti, ma una «G» persa resta una «G» persa. Non esiste un secondo
  lettore di controllo.
- **Le cifre arabo-indiche (٩٫٩٩) vengono bocciate come «numero mancante»**:
  `numeriDi` riconosce solo le cifre 0-9. La mitigazione è la regola ferrea
  del prompt («i numeri restano identici»): il modello obbediente tiene 9,99.
- **La qualità dei modelli veri non è provabile da qui** (no chiave, divieto
  pagamenti): il collaudo della TRADUZIONE reale it→ar→ja manca all'appello e
  resta l'unico residuo della voce — un giro con la chiave, quando Marco
  vuole, basta a chiuderlo perché tutto il resto della catena è già provato.

## LE PROVE (verbatime)

```
tsx --test tests/fedelta-negazioni-446.test.ts tests/traduci-lingue-446.test.ts tests/traduzione-immagine.test.ts
  ℹ tests 15 · pass 15 · fail 0

BASE_URL=http://localhost:3220 node e2e/collaudo-446-tre-lingue.mjs
  PASS × 16 · VERDE · collaudo-446-tre-lingue
  POST alla rotta /api/traduzione-immagine contati dal banco (tre giri in scatola): 3

BASE_URL=http://localhost:3220 node e2e/e2e-traduzione-immagine-156.mjs
  PASS × 8 · VERDE · e2e-traduzione-immagine-156   (regressione: intoccata)

npm run typecheck → 0 errori
eslint (i 2 file di cura + i 2 test nuovi) → 0
```

Schermate in `docs/prove/156/`: `inglese.png`, `arabo.png`,
`giapponese.png`, `servizio-assente.png` (l'ambiente SVILUPPO col banco
postgres finto è visibile in testa a ogni schermata).
