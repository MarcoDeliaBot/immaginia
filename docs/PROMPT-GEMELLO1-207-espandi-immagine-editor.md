# LETTERA D'INCARICO 207 — Espandi immagine, la parte nell'editor (voce 254, tranche 1; esecutore: Gemello 1)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la riga 254 dice «NON INIZIATA». Falso: la rotta `/api/outpaint` e il pannello
  «Espandi immagine» sono in main dal 3/9 (`c4748b274`). Ma il pannello parla italiano fisso in
  36 lingue, non mostra la quota (tuo criterio del 30/8), non ha ganci di prova, nessuna e2e lo apre.
- **Cosa si fa**: tradurre le 8 stringhe, mostrare la quota che resta, e2e con rotta finta e
  larghezza dell'immagine espansa misurata.
- **Chi**: Gemello 1, ramo `claude/207-espandi-immagine-editor`, 2-3 commit.
- **Fatto quando**: e2e verde a 1440/390 nei due temi; `test:i18n` 0 difetti.
- **Non si tocca**: `outpaint.ts`, `fal-client.ts`, `tetto.ts`, il modello (D2 è tuo).

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Decisioni di
> Marco del 30/8 (ROADMAP:1135): «outpainting della FOTO selezionata; quota = quella del
> generatore immagini; criteri: immagine espansa a formato scelto, entra come oggetto
> modificabile, quota mostrata; prove: e2e su immagine vera, dimensioni misurate». La lettera 216
> (Gemello 2) prevede una rotta NUOVA `POST /api/espandi` (402, «su/giu/tutte», `quota`): la rotta
> ESISTE già come `/api/outpaint` con un altro contratto (403, «alto/basso», `pixel`). Questa
> lettera si aggancia al contratto esistente (D1); il cervello riallinea la 216.
> Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Ramo `chatgpt/fal-ai-250-254` (`dbe195ae7`): **fuso** — `git log origin/main..dbe195ae7` vuoto.
  Lettera: `docs/PROMPT-CHATGPT-FAL-AI.md` §2 (righe 34-39). Nessun ramo `*254*`/`*espandi*` altro.
- Rifai `ls-remote --heads origin | grep -E "216|espandi|207"`: se Gemello 2 ha già spinto
  `/api/espandi`, fermati e scrivi: il contratto è cambiato sotto di te.
- Conferma che `ai-sidebar.tsx` chiami ancora `/api/outpaint` (:412) e che `route.ts` la monti
  UNA volta (:181; il doppio montaggio di `/ingrandisci` è stato tolto in `c0221af0c`).

## 1. Il fatto, misurato sui file

| cosa | dove | misura |
|---|---|---|
| rotta | `src/app/api/[[...route]]/outpaint.ts` | 208 righe; schema :31-35 `{image ≤15M car., direzione: sinistra/destra/alto/basso, pixel 32..2048}`; 403 `premium-required` :136-138; 429 `outpaint-rate-limit` 5/min :140-148; 429 `quota-ai` :150-157; 200 `{url,width,height}` :184-188; 502 `outpaint-failed` :203 |
| montaggio | `route.ts` | import :80, `.route("/outpaint", …)` :181 |
| modello e costo | `src/lib/server/fal-client.ts:3`, `src/features/ai/tetto.ts:43`, `quota.ts:47` | `fal-ai/flux-pro/v1/fill`; 0,05; operazione `outpaint` in quota |
| header quota | `outpaint.ts` (`quotaEsaurita`) | scrive `X-Quota-AI-Restanti` anche sul 200 |
| prove server | `tests/outpaint-route.test.ts`, `tests/outpaint-image.test.ts` | 8 prove: 403 prima di fal, 429 e ZERO chiamate, 200 consumo segnato una volta, 502 non segnato |
| chiamata dall'editor | `src/features/editor/components/ai-sidebar.tsx` | `runExpand` :398-449; `fetch("/api/outpaint")` :412; 403 → `triggerPaywall()` :426-428; `replaceWithExpandedImage` :431-436; **header quota ignorato**; errori in italiano fisso :429-446 |
| pannello | `ai-sidebar.tsx` | `mode === "expand"` :782-832; tile :670-681 (chiama `guard()` :675, **senza testid**; i vicini hanno `ai-entra-traduci`, `ai-entra-schizzo`) |
| stringhe fisse | `ai-sidebar.tsx` | «Direzione» :797, Sinistra/Destra/Alto/Basso :802-805, «Espansione: N px» :810, «Espandi immagine» :829, 2 messaggi d'errore :429-446 — **8**, in 36 lingue |
| chiavi esistenti | `src/lib/i18n/it.ts:564-566` | `ai.expand.title`, `.subtitle`, `.comingSoon` (36 dizionari) — nient'altro sotto `ai.expand.` |
| l'inserimento sul foglio | `utils/editor-decompose.ts:178-197` → `utils/editor-outpaint.ts` (62 righe) | sostituisce l'immagine, stessa scala/angolo, pixel originali fermi, `save()` |
| il paywall | `ai-sidebar.tsx:121` | `usePaywall()` → `shouldBlock`, `triggerPaywall` (`src/features/subscriptions/hooks/use-paywall.ts`, non letto qui) |
| e2e | `e2e/` | **nessuna** apre il pannello Espandi; idioma per fingere una rotta: `pg.route("**/api/…")` in `e2e-cornici-74.mjs:35,54` |
| registro | `ROADMAP.md:1135` | «🔴 NON INIZIATA» — stantio dal 3/9 |

## 2. La cura (in ordine, con i nomi dei file)
1. **i18n** in `ai-sidebar.tsx`: le 8 stringhe → chiavi `ai.expand.direzione`,
   `ai.expand.dir.sinistra|destra|alto|basso`, `ai.expand.pixel` («Espansione: {px} px»),
   `ai.expand.errore`, `ai.expand.erroreCarica`; il pulsante :829 usa `t("ai.expand.title")`.
   Ogni chiave in tutti i 36 dizionari `src/lib/i18n/*.ts`, traduzione vera, tu informale.
   `en.ts` è in CRLF: controlla che la chiave nuova stia su una riga sua.
2. **Ganci**: `data-testid` `ai-entra-espandi` (tile :670), `espandi-direzione` (select),
   `espandi-pixel` (range), `espandi-avvia` (pulsante), `espandi-messaggio` (riga di stato).
3. **Quota mostrata** (criterio di Marco): sul 200 leggi `res.headers.get("X-Quota-AI-Restanti")`
   e scrivi sotto il pulsante `t("ai.expand.restanti", { n })`; su 429 con `error: "quota-ai"`
   il messaggio è `t("ai.expand.quotaEsaurita", { usate, quota })` dentro `erroreElaborazione`,
   non il toast generico; su 429 `outpaint-rate-limit` → `t("ai.expand.aspetta")`. Tre chiavi ×36.
4. Il ramo 403 resta com'è: il tile chiama già `guard()` (:675), il 403 è la seconda rete.

Fuori territorio: direzione «tutte» (la rotta ne accetta una sola, schema :33), il cambio di
modello o fornitore (D2), la rotta e i suoi test, il pannello proprietà (l'ingrandimento vive
in `properties/use-upscale.ts`; l'espansione vive nell'AI sidebar: non si duplica).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/espandi-editor-207.test.ts`, strutturale sul sorgente (idioma:
   `tests/stile-remix-superficie-315.test.ts:23-33`): nel blocco `mode === "expand"` nessuna
   delle 8 stringhe italiane; i 5 testid presenti; `X-Quota-AI-Restanti` letto in `runExpand`.
   **Controllo positivo**: rimetti «Espandi immagine» letterale → rossa.
2. **In browser** `e2e/test-espandi-254.mjs`: apri l'editor con `apriEditorReale`
   (`e2e/test-contrasto-interno.mjs:159-164`, la strada di dodici suite); se `shouldBlock`
   chiude il tile, fingi la risposta dell'abbonamento con `pg.route` come per `/api/brand/**`
   (`e2e-cornici-74.mjs:54`) — dove vive la risposta lo dice `use-paywall.ts`. Poi
   `pg.route("**/api/outpaint", …)` in tre corse: (a) 200 con un PNG generato NELLA prova
   di 512×256 e header `X-Quota-AI-Restanti: 7` su un'immagine di 256 px: l'oggetto attivo ha
   `getScaledWidth()` = 512 px ± 1 (**dimensioni misurate**) e «7» è in `espandi-messaggio`;
   (b) 429 `{error:"quota-ai",usate:40,quota:40,piano:"free"}` → il messaggio porta «40»;
   (c) 403 → il paywall è visibile e le richieste a `/api/outpaint` sono **1** (`pg.on("request")`).
   A 1440 e 390, cookie tema giorno e notte, screenshot. **Controllo positivo**: PNG 256×256 → (a) rossa.
3. **Non regressione**: `tests/outpaint-route.test.ts` 8/8, `e2e/smoke-editor-additions.mjs`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # 11 chiavi nuove ×36
npm run test:budgets     # l'AI sidebar cresce di poche righe: tetti fermi, se un numero si muove lo dichiari
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit per passo (i18n+ganci; quota; e2e) con: righe cambiate, esito delle prove col numero e
i controlli positivi, le 8 schermate ridotte a tabella «tema × schermo × corsa», i cancelli con
l'uscita. **Condizioni di arresto**: `/api/espandi` compare su origin; il blocco `expand` non è
più in `ai-sidebar.tsx`; il 200 non porta `X-Quota-AI-Restanti` (allora scrivilo: la quota si
mostra con la rotta, non si inventa nel client).

**D1 — da confermare da ZCode**: il contratto è `/api/outpaint` (esiste, quota 119, tetto 120,
registro 331, 8 prove); la 216 lo estende, non ne apre uno nuovo.
**D2 — decisione di Marco, non di questa lettera**: il codice usa fal `flux-pro/v1/fill` a 0,05
(`tetto.ts:43`); il 30/8 Marco aveva scelto Replicate FLUX.1 Fill [dev] a $0,04 «SOLO API».
Il cervello glielo mette davanti; Gemello 1 non tocca né modello né prezzo.
