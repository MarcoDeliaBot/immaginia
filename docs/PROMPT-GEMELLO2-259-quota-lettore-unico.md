# LETTERA D'INCARICO 259 — voce 162, tranche 2: un solo blocco quota per le nove rotte AI, e il muro parla in 36 lingue (esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il blocco della quota è copiato in **8 rotte** (ingrandisci, vettoriale, outpaint,
  livelli, voce, segmenta, schizzo, ricostruisci) e **nessuna copia conosce il tetto del giorno**
  deciso il 17/8: il muro dei 5 al giorno vale solo in `ai.ts`. Il 429 del mese non dice quando
  si sblocca, e quello del giorno nessun pannello lo sa leggere.
- **Cosa si fa**: un solo `bloccoQuota()` (mese + giorno, stessi header, stesso 429) chiamato
  dalle 9 rotte; una prova che vieta le copie; i testi del muro in 36 dizionari.
- **Chi**: Gemello 2, ramo `gemello2/259-quota-lettore-unico`, 3 commit.
- **Fatto quando**: `git grep -c "const quotaEsaurita" -- src/app/api` = 0; le 8 rotte fal
  rispondono 429 `finestra:"giorno"` a un Free con 5 usate oggi; `test:i18n` a 0 difetti.
- **Non si tocca**: i pannelli dell'editor (Gemello 1), `QuotePiano`/Admin, il tetto globale
  (voce 120), i numeri del listino, registri, `package.json`.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. La 217 è fusa
> (26502bf18): tetto giornaliero, `consumo_ai_giorno` (0008), aiMese Ultra 1.200. La sua ricevuta
> ha dichiarato fuori (217:174-178; e5af9e847): «le 8 copie locali del blocco (tranche 2)», «i
> messaggi in 36 lingue (tranche 2: Gemello 1 editor, Gemello 2 video)», «nessun campo aiGiorno:
> QuotePiano non lo ha, consegna a parte». La 218 (fusa) ha già portato `tettoAiDi` nelle 9 rotte.
> ROADMAP:1114 dice ancora «NON INIZIATA»: il registro è indietro, non il codice.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin | grep -E "162|quota|259"`: al 12/9 `gemello2/217-numeri-limiti-ai`,
  `gemello2/218-regalare-quota-ai` (fusi), `claude/119-quota-fal`, `claude/162-lucchetto` (altro).
- `git grep -n "statoQuotaGiorno" -- "src/app/api/[[...route]]/"`: se una rotta fal lo importa
  già, qualcuno è passato prima: fermati e scrivilo.
- **La 269** (`aiGiorno` come override, stesso giro) riscrive `ai.ts:133-150`: passa un terzo
  argomento `await tettoAiGiornoDi(...)` a `statoQuotaGiorno` e ha una prova strutturale che
  cerca quella chiamata **in `ai.ts`**. Se è fusa prima di te, il terzo argomento entra in
  `bloccoQuota` e la sua prova strutturale si sposta su `blocco-quota.ts` nello stesso commit,
  dichiarandolo. Se tu fondi prima, lo scrivi nella ricevuta per la 269.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il blocco vero | `src/app/api/[[...route]]/ai.ts:94-166` | `quotaEsaurita` esportata: interruttore (:100-114), mese (:117-128), **giorno** (:130-152: 429 `quota-ai-giorno`, `finestra:"giorno"`, `sbloccaAlle: giornoDi(mezzanotte)` = solo la data), mese 429 (:157-166) **senza** finestra né sbloccaAlle |
| le 8 copie | `genera-da-schizzo.ts:62`, `ingrandisci.ts:50`, `livelli.ts:76`, `outpaint.ts:66`, `ricostruisci.ts:61`, `segmenta.ts:54`, `vettoriale.ts:52`, `voce.ts:56` | `const quotaEsaurita = async (` ~30 righe: interruttore, piano+mese, `tettoAiDi`, header, 429 `{quota-ai, usate, quota, piano}` |
| il giorno nelle copie | `git grep -c statoQuotaGiorno -- src/app/api` | solo `ai.ts` (2) e `quota-ai.ts` (2): **0 nelle 8** |
| due forme | `livelli.ts:76-99,120-121`, `voce.ts:56-79,100-101` | prendono una `lettura` iniettata (`{piano, usate, override}`); le altre 6 un `conto` (`typeof statoQuota`) |
| le prove che iniettano | `tests/` | `ingrandisci-route-147`, `livelli-rotta-340`, `outpaint-route`, `segmenta-route`, `voce-rotta-149`, `tetto-collegato-120`; e2e `smoke-quota-ai.mjs`, `test-espandi-254` (legge il 429 mese con 40) |
| le pure | `src/features/ai/quota.ts` | `statoQuota` :85; `statoQuotaGiorno` :146-154 (`sbloccaAlle` **sempre null**, :151/:153); `QUOTA_GIORNALIERA` :131-135; `giornoDi` :127 |
| i lettori del 429 | `src/features/editor/components/ai-sidebar.tsx:450-452` | `quota-ai` → `ai.expand.quotaEsaurita` (editor: Gemello 1) |
| | `src/features/video/text-panel.tsx:84-88`, `src/app/video/page.tsx:2422-2423` | `quota-ai` → `video.voce.quota` / `video.subsAutoQuota` («del mese») |
| `quota-ai-giorno` nel client | `git grep -- src ":!src/app/api"` | **0** lettori |
| i dizionari | `src/lib/i18n/` | 36 file portano `ai.expand.quotaEsaurita` (35 nazionali + `en-editor.ts:383`); `en.ts` è CRLF |
| attrezzi | `scripts/` | `i18n-add.mjs`, `i18n-traduci.mjs`, `i18n-controlla.mjs` |
| il tetto globale | `ai.ts:344,443,…` (12) + 1 per rotta | corpo 429 `quota-ai` con `raggiunto.tetto`: voce 120, **non si tocca** |

## 2. La cura (in ordine, con i nomi dei file)
1. **`src/lib/server/blocco-quota.ts`** (nuovo). `letturaQuota(userId)` → `{piano, usate,
   usateOggi, override}` (pianoPerLeQuote, consumoDelMese, consumoDelGiorno, tettoAiDi).
   `bloccoQuota(c, operazione, deps = {})` con `deps.lettura`, `deps.conto` (statoQuota),
   `deps.contoGiorno` (statoQuotaGiorno): interruttore → mese → giorno, come `ai.ts:100-152`,
   stessi header. Il 429 del mese aggiunge `finestra:"mese"` e `sbloccaAlle` (primo del mese
   seguente, UTC); quello del giorno tiene i campi di oggi. **D1 (da confermare da ZCode)**:
   `sbloccaAlle` diventa ISO completo (`toISOString()`) per entrambe le finestre, calcolato da due
   pure nuove in `quota.ts` (`prossimoSbloccoMese(adesso)`, `prossimoSbloccoGiorno(adesso)`);
   nessuno legge oggi quello del giorno (grep 0), il mese non lo aveva.
2. **`ai.ts:94-166`** diventa `export const quotaEsaurita = (c, op) => bloccoQuota(c, op)`: i
   quattro chiamanti (:336, :435, :625, :1145) non cambiano. Le 8 rotte cancellano la copia e
   chiamano `bloccoQuota(c, "<op>", { conto, lettura })` tenendo i nomi delle dipendenze di oggi
   (`dependencies.statoQuota`, `dependencies.lettura`, `dependencies.conto` in vettoriale): le 6
   prove restano verdi senza riscriverle. L'ordine nella rotta non cambia (raffica → quota →
   tetto globale).
3. **Le chiavi** (36 dizionari, `en-editor.ts` accanto a `ai.expand.*` + 35 nazionali, `it` con
   il tu): `ai.muro.mese` «Hai finito la quota AI del mese: {usate} di {quota}. Si sblocca il
   {quando}», `ai.muro.giorno` «Per oggi hai usato le {quota} operazioni AI. Si sblocca il
   {quando}». Pura in `quota.ts`: `messaggioMuro(corpo)` → `{chiave, params} | null` (legge
   `error`, `finestra`, `usate`, `quota`, `sbloccaAlle`; `quando` formattato dal chiamante con
   `Intl.DateTimeFormat(locale)`). **D2 (da confermare)**: i due lettori video
   (`text-panel.tsx:84-88`, `video/page.tsx:2422`) passano da `messaggioMuro` — sono i «Gemello 2
   video» della 217; i pannelli dell'editor restano a Gemello 1 (una riga nella ricevuta).
   Se `test:i18n` dice che la pagina video non vede `ai.muro.*`, le chiavi vanno in `en.ts`
   (CRLF: riga sua, `i18n-add.mjs`).

Fuori territorio: `aiGiorno` in `QuotePiano`/Admin (consegna a parte, e5af9e847); anti-raffica
per utente (#96); il tetto globale (120); i pannelli editor; crediti e pesi (tranche 3); registri.

## 3. Le prove (prima rosse, poi verdi)
1. **`tests/blocco-quota-259.test.ts`** (rotte con db intercettato, idioma `tests/quota-ai.test.ts`
   e `tetto-collegato-120`): per ognuna delle 9 rotte, Free con 5 usate oggi e 5 nel mese → 429
   `finestra:"giorno"`, `sbloccaAlle` ISO valido, **zero** chiamate al generatore (fetcher spia);
   Free 40/40 → 429 `finestra:"mese"`; Ultra 999/999 → passa. **Controllo positivo**: su `main`
   le 8 rotte fal con 5 usate oggi passano (la prova è rossa su main, verde sul ramo).
2. **Strutturale** (idioma 218): `const quotaEsaurita` in `src/app/api` → 0; `bloccoQuota(` in
   9 file; `statoQuotaGiorno` importato solo da `blocco-quota.ts` e `quota-ai.ts`. Controllo
   positivo: rimetti la copia in `segmenta.ts` → rosso.
3. **Pure**: `prossimoSbloccoMese` (31/12 → 1/1, 28/2 → 1/3), `prossimoSbloccoGiorno`,
   `messaggioMuro` (mese, giorno, `rate-limit` → null).
4. **i18n**: `npm run test:i18n` 0 difetti; `git grep -c "ai.muro.mese" -- src/lib/i18n` = 36.
5. Non regressione: le 6 prove che iniettano, `quota-ai.test` (11), `smoke-quota-ai.mjs`,
   `test-espandi-254` 6/6 (il 429 mese porta ancora `usate`/`quota`: campi aggiunti, mai tolti).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # due chiavi nuove
npm run test:budgets     # quota.ts entra nel pacchetto editor: se un numero si muove lo dichiari
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit (blocco + ai.ts; le 8 rotte; chiavi + video) con: le righe cambiate per file, le 8
copie tolte (file:riga di prima), l'esito delle prove col numero e i tre controlli positivi, i
cancelli con l'uscita, e la riga per Gemello 1: «i pannelli editor leggono `messaggioMuro` per
`quota-ai` e `quota-ai-giorno`». Condizioni di arresto: una copia che decide diversamente dalle
altre (elencala, non fonderla); `test:i18n` rosso sulle chiavi della pagina video (vedi §2.3).
L'arresto con la misura è una consegna.
