# LETTERA D'INCARICO 266 — `/prezzi`, `/rimuovi-sfondo`, `/beta` prendono `/{locale}/…` come le pagine-strumento (voce 183, tranche 3; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: quattro pagine si raggiungono in 37 lingue col loro percorso (roadmap + tre strumenti,
  tranche 1-2). Le altre marketing sono in italiano cablato o senza `lang`, una URL, zero hreflang.
  `/prezzi` è la pagina che la voce 183 nomina per prima e la sitemap la tiene a priorità 0,9.
- **Cosa si fa**: `prezzi`, `rimuovi-sfondo`, `beta` entrano in `PAGINE_LOCALIZZATE` col meccanismo
  intero della 236: contenuti per lingua in un modulo piatto, 34 bozze, hreflang 37 + x-default,
  sitemap. Più la prova in browser che alla 236 manca.
- **Chi**: Gemello 2, ramo `gemello2/266-url-localizzate-t3`, 3 commit.
- **Fatto quando**: `/de_de/prezzi` risponde 200 con `lang="de-DE"`, 38 hreflang e l'avviso di bozza;
  la sitemap porta 37 voci per ciascuna delle tre (7 × 37 = 259 URL localizzate in tutto).
- **Non si tocca**: `/modelli` (voce 73), `genera-immagini` e `converti-video-audio` (lettera 267),
  `integrazioni` (prima il doppione), `blog`/`changelog` (contenuti-dati), `prova` (noindex), registri.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Voce 183 (ROADMAP
> :1122): Marco 19/8 «Immaginia non è un prodotto italiano»; criteri «ogni lingua raggiunge ogni
> pagina col suo percorso; hreflang sempre coerenti; nessun redirect che perda la lingua»; «una
> tranche per area». Voce 73 (:1008), Marco 17/8: `/modelli` si propone e si ferma lì. La 236 è fusa
> in `73ac9ebd0` (11/9, PR #61, 233 inglobata). Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `git log origin/main --since=2026-09-11 --grep=183`: 236 fusa (`73ac9ebd0`, tre commit + il 233),
  arresto intermedio `c94ddc1f3` superato. Rami: `gemello2/236-url-localizzate-t2` (fuso). Nessun
  `*266*`, `*t3*`. Ricontrolla: `ls-remote --heads origin | grep -E "266|183|localizz"`.
- Se `PAGINE_LOCALIZZATE` contiene già `prezzi` o `decisionePercorso("/de_de/prezzi")` non è `null`:
  fermati e scrivilo. Il ramo della 267 tocca `genera-immagini`, `converti-video-audio`,
  `integrazioni`: **non toccare quei tre file**, la fusione litigherebbe.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il meccanismo | `src/lib/percorso-lingua.ts:61-66, 72-80, 88-107` | `PAGINE_LOCALIZZATE = [roadmap, collage, diagrammi, sottotitoli]`; `alternativePerPagina(slug)` 37 + x-default → `/en_us/{slug}`; `decisionePercorso`: `/{locale}/{slug}` → rewrite `/{slug}` + lingua |
| chi lo esegue | `src/middleware.ts:7, 39-40` | il middleware non conosce più nomi: aggiungere uno slug all'elenco basta per il rewrite |
| sitemap | `src/app/sitemap.ts:14, 53-67` | `PAGINE_LOCALIZZATE × LANDING_LOCALE_CODES` con `alternates.languages`; priorità 0,5 roadmap / 0,6 altri. Voci SINGOLE ancora lì: `/beta` :49, `/immaginia-vs-canva` :51, `/prezzi` :52 (0,9) |
| il modello | `src/app/(marketing)/collage/page.tsx` (57 righe) | `linguaRichiesta()` :10-17 = `htmlLangDaCookie(PATHNAME_HEADER, cookie)`; `generateMetadata` :28-47 con `canonical "/collage"` e `languages: alternativePerPagina("collage")` |
| la regola della lingua | `src/lib/request-locale.ts:62-73` | percorso con prefisso → lingua del percorso; altrimenti cookie; altrimenti il default (inglese) |
| l'involucro | `src/features/marketing/tool-landing.tsx:98-118, 121-126, 146-152` | `èBozza = BOZZE_NON_VERIFICATE.includes(corta)`; `<main lang data-bozza>`; avviso `data-testid="strumento-avviso-bozza"` |
| i contenuti | `src/features/marketing/tool-landing-contenuti.ts` (5105 righe) | tipo piatto `ContenutiStrumenti` :19-53; `CONTENUTI` 36 lingue, `BOZZE_NON_VERIFICATE` 34, `LINGUA_BASE = "en"`, `contenutiPerLingua`, `LINGUE_TRADOTTE` (coda del file) |
| il generatore | `scripts/traduci-roadmap.mjs:31-41, 43, 52-56, 65-67, 121-135` | `--modulo <file> --tipo <Tipo>`; `estrai|applica|verifica <locale> [json]` in `roadmap-bozze/`; stringhe e liste dalla base `en`; `applica` rifiuta blocchi esistenti e liste di lunghezza diversa |
| le bozze | commit `bdafe6bb0` (236 3/3) | «valori segnaposto = en»: le 34 lingue sono copie inglesi marcate bozza, nessun servizio esterno |
| `prezzi` | `(marketing)/prezzi/page.tsx` (1081 righe) | nessun `lang`; `export const metadata` :136-140, canonical assoluto; `searchParams.periodo` :155-164; `contenutoPubblicatoDiPagina("prezzi")` :170; 8 `<h2>`, 2 `<details>`; ~47 stringhe ≥ 25 caratteri + prosa JSX; `euro(PREZZO_MESE)` nel testo |
| `rimuovi-sfondo` | `rimuovi-sfondo/page.tsx` (267 righe) | canonical `/rimuovi-sfondo` :39; `DOMANDE` :55-76 (FAQ + JSON-LD, con `${MODELLO_MB}`); `contenutoPubblicatoDiPagina` :79; `<main id="content">` :110 **senza `lang`**; `BlocchiPagina` :245; layout proprio `qa-nav` |
| `beta` | `beta/page.tsx` (213 righe) | canonical assoluto :49; `contenutoPubblicatoDiPagina("beta")` :53; `<main>` :55 senza `lang`; `SCALA_BETA[..]` interpolato nella description |
| escluse, e perché | `prova/page.tsx:49` `robots: {index: false}`; `blog/page.tsx:54` e `blog/[slug]:83` lingua per articolo; `changelog:74` voci-dati; `integrazioni:16-18` già `{it, en}` con doppione; `immaginia-vs-canva` 693 righe, 4 tabelle di prove (tranche 4) | |
| la prova in browser che manca | `e2e/test-tool-pages.mjs` | `de_de|hreflang|data-bozza`: **0 occorrenze**. La 236 ha provato solo unità (`pagine-localizzate-236` 8/8) e `assaggio.mjs:125-142` sulla roadmap |
| ganci esistenti | `e2e/smoke-prezzi-invito.mjs` (`pagina-prezzi`), `e2e/smoke-rimuovi-sfondo.mjs` (`rs-*`), `e2e/test-contrasto-marketing.mjs` (voce 199), `tests/pagine-collegate.test.ts` (voce 90: forma diretta delle tre pagine) | non cambiano forma |

Una URL localizzata con testo italiano è un hreflang che mente: i testi si spostano nel modulo dei
contenuti, come la 236. Le riscritture del pannello (`riscrittura`, `BlocchiPagina`) restano in una
lingua sola: è il residuo dichiarato dall'arresto 235 §4, non di questa tranche.

## 2. La cura (tre commit, con i nomi dei file)
**Commit 1 — il meccanismo, nessun cambiamento visibile.**
1. `percorso-lingua.ts:61-66`: `PAGINE_LOCALIZZATE` += `"prezzi", "rimuovi-sfondo", "beta"`.
2. `sitemap.ts`: via le voci singole :49 (`/beta`) e :52 (`/prezzi`); il `flatMap` :53-67 prende una
   mappa `PRIORITA` per slug (prezzi 0,9; beta 0,6; rimuovi-sfondo 0,6; roadmap 0,5; strumenti 0,6).
3. `src/features/marketing/avviso-bozza.tsx`: il `<p data-testid="strumento-avviso-bozza">` di
   `tool-landing.tsx:146-152` estratto in un componente con colori a token (le tre pagine nuove sono
   chiare: voce 199); `ToolLanding` lo usa — uscita identica, provata.
**Commit 2 — i testi per lingua e le tre pagine.**
4. `src/features/marketing/landing-contenuti.ts`: tipo piatto `ContenutiLanding` (`avvisoBozza`,
   `prezzi.meta.title|description`, `prezzi.h1`, `prezzi.<sezione>.*`, `prezzi.faq` lista di
   `{d, r}`, idem `rimuovi-sfondo.*` con `faq`, `beta.*`), `CONTENUTI`, `BOZZE_NON_VERIFICATE`,
   `LINGUA_BASE`, `contenutiPerLingua`, `LINGUE_TRADOTTE`. Zero import da Next. `it` = i testi di
   oggi parola per parola; `en` scritto a mano, vero. I valori calcolati (`euro(PREZZO_MESE)`,
   `MODELLO_MB`, `SCALA_BETA`) diventano segnaposto `{prezzoMese}`… riempiti al render con la stessa
   sostituzione di `i18n/index.ts:251-254` (`replaceAll("{k}")`): il generatore li copia intatti.
5. Le tre `page.tsx`: `linguaRichiesta()` come `collage:10-17`; `export const metadata` →
   `generateMetadata` (per `prezzi` con `searchParams`) con `alternates: { canonical: <quello di oggi>,
   languages: alternativePerPagina("<slug>") }`; `<main lang={lingua} data-bozza>`; `<AvvisoBozza>`;
   testi da `contenutiPerLingua`. `contenutoPubblicatoDiPagina`, `riscrittura`, `BlocchiPagina`,
   JSON-LD, `searchParams`, `postiPromo` **non cambiano**. Solo export di Next nei file di pagina.
**Commit 3 — le 34 bozze.** `npx tsx scripts/traduci-roadmap.mjs estrai <l> --modulo src/features/
marketing/landing-contenuti.ts --tipo ContenutiLanding` + `applica` per ogni lingua di `CODICI_LINGUA`
tranne en/it; tutte in `BOZZE_NON_VERIFICATE`; nessuna `verifica`. Prima controlla che `estrai` non
riscriva un JSON di `roadmap-bozze/` che qualcuno legge ancora (i moduli sono la verità, i JSON un
passaggio): se lo fa, cartella a parte e lo scrivi.

D1 (da confermare da ZCode): tre pagine e non quattro — `immaginia-vs-canva` (693 righe, 60 stringhe
lunghe, tabelle di prove con esiti) va in tranche 4 insieme a `integrazioni` sciolto dal doppione.
D2 (da confermare da ZCode): `/prezzi` senza cookie parla **inglese**, come `/collage` dall'11/9
(`request-locale.ts:62-73`, stop di Marco 19/8 sulla roadmap). L'italiano lo raggiunge `/it_it/prezzi`
via hreflang + cookie del middleware. Alternativa: italiano di ripiego per `/prezzi` finché Google
reindicizza — la si decide una volta per tutte le pagine localizzate, non qui.

Fuori territorio: `/modelli` (proposta in ricevuta, cinque righe, fermata lì: voce 73); i tre file
della 267; `immaginia-vs-canva`, `integrazioni`, `blog`, `changelog`, `prova`; le riscritture del
pannello in lingua (235 §4); il 307 della radice; nessuna chiave i18n (i testi vivono nel modulo).

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/pagine-localizzate-266.test.ts` (idioma `pagine-localizzate-236.test.ts`):
   `decisionePercorso("/de_de/prezzi")` → rewrite `/prezzi` + `de`; `/de_de/immaginia-vs-canva` → `null`;
   `alternativePerPagina("prezzi")` 38 voci col trattino; ogni lingua di `CONTENUTI` ha tutte le
   chiavi, nessuna vuota, liste lunghe quanto `en`, **stesso insieme di segnaposto `{…}` di `en`**.
   Controlli positivi: una chiave mancante in una bozza → rosso; un segnaposto tolto → rosso.
2. **Strutturale** (AST, idioma `tests/pagine-collegate.test.ts`): le tre pagine chiamano
   `alternativePerPagina` col PROPRIO slug; `sitemap.ts` non ha voci singole per slug localizzati.
   Controllo positivo: slug scambiato → rosso. `tests/pagine-collegate.test.ts` resta 11/11 (le tre
   pagine restano «forma diretta»: `contenutoPubblicatoDiPagina("<slug>")` + `BlocchiPagina`).
3. **In browser**, in `e2e/test-tool-pages.mjs` (già registrato, `test:e2e:tool-pages`): per i
   SETTE slug di `PAGINE_LOCALIZZATE` (i quattro vecchi compresi: la 236 non l'ha fatto) `/de_de/<slug>`
   → 200, `lang` che inizia con `de`, 38 `link[rel=alternate][hreflang]`, `data-bozza="true"`;
   `/it_it/<slug>` e `/en_us/<slug>` senza bozza e con `h1` diversi. Attributi e testid, non parole
   (`scripts/check-prove-tradotte.mjs`). Nessun file e2e nuovo: `check-e2e-orphans` lo vieta senza
   riga npm.
4. `scripts/assaggio.mjs:125-142`: il blocco hreflang gira su tutti gli slug di `PAGINE_LOCALIZZATE`.
5. Non regressione: `npm run test:e2e:roadmap`, `npm run test:e2e:contrasto` (voce 199: l'avviso di
   bozza sulle pagine chiare, nei due temi, a 1440 e 390 px), `smoke-prezzi-invito`,
   `smoke-rimuovi-sfondo`; 26/26 redirect a 308 (`tests/percorso-lingua-233.test.ts`).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
npm run test:e2e:tool-pages && npm run test:e2e:roadmap && npm run test:e2e:contrasto
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit leggibili con: file toccati; prove col numero e i controlli positivi; `curl -sI` di
`/de_de/prezzi`, `/prezzi`, `/it_it/beta` (stato, `lang`, conteggio hreflang); URL in sitemap
prima/dopo (+111 localizzate, −2 singole); le schermate di `/de_de/prezzi` a 1440 e 390 nei due temi;
la proposta per `/modelli` in cinque righe; i cancelli con l'uscita. Arresto con la misura e spingi
se: `estrai` non regge i segnaposto o riscrive JSON altrui; `prezzi` porta più di 120 stringhe (allora
consegni `rimuovi-sfondo` + `beta` e la misura di `prezzi`); `PAGINE_LOCALIZZATE` ha già uno dei
tre slug. L'arresto con la misura è una consegna.
