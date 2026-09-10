# LETTERA D'INCARICO 236 — le tre pagine-strumento prendono `/{locale}/…` come la roadmap (voce 183, tranche 2; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: una sola pagina, la roadmap, si raggiunge in 37 lingue col suo percorso. Le altre 12
  pagine marketing sono in italiano cablato (`lang="it"`), con una URL e nessun hreflang di lingua.
- **Cosa si fa**: `/collage`, `/diagrammi`, `/sottotitoli` (un involucro solo, `ToolLanding`)
  prendono `/{locale}/…` con il meccanismo intero della roadmap: testi per lingua con bozze,
  hreflang a 37 + x-default, sitemap coerente. Il middleware smette di conoscere «roadmap» per nome.
- **Chi**: Gemello 2, ramo `gemello2/236-url-localizzate-t2`, 3 commit. Parte DOPO la 233.
- **Fatto quando**: `/de_de/collage` risponde 200 con `<html lang="de-DE"`, 38 hreflang e l'avviso
  di bozza; la sitemap elenca 37 URL per ciascuna delle tre pagine (e per la roadmap).
- **Non si tocca**: `/modelli` (voce 73, solo proposta), `prezzi`, `immaginia-vs-canva`, registri.

> Scritta dalla squadra di riserva del cervello di cantiere il 10/9/2026 su `origin/main` a
> `05fcc4ce`. Voce 183 (ROADMAP riga 1119): Marco 19/8 «Immaginia non è un prodotto italiano»;
> criteri: «ogni lingua raggiunge ogni pagina col suo percorso; hreflang sempre coerenti; nessun
> redirect che perda la lingua»; «una tranche per area». `docs/MISURA-173-183-routing-lingua.md`
> (ramo `claude/173-routing-lingua`, 5/9, non fuso) classifica le tre pagine scelte «BASSO».
> ⚠️ Il numero 236 è già usato (`docs/PROMPT-CLAUDE-CODE-236-SICUREZZA.md`, ramo `claude/236-pubb`
> fuso il 30/8): il cervello decide se rinumerare. Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- La 233 (`gemello2/233-lingue-promesse`) crea `src/lib/percorso-lingua.ts` e sposta lì
  `REDIRECT_PERCORSI`: se è fusa, ribasa; se non lo è, includi il suo commit nel tuo ramo.
- Rami: `claude/173-routing-lingua` (33a0940db, NON fuso, un solo `.md` di 132 righe: leggilo, non
  fonderlo); `gemello2/198-roadmap-26-lingue` (fuso il 10/9). Nessun ramo `*183-t2*`. Se il
  middleware riscrive già `/{locale}/collage` o `ToolLanding` legge già la lingua: fermati, scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| tranche 1 | `src/middleware.ts:83-96` | rewrite solo se `parti[1] === "roadmap"` (:84); 26 redirect 308 (:32-59); matcher :106-108 |
| hreflang roadmap | `src/app/(marketing)/roadmap/page.tsx:27-33` | `ALTERNATE_ROADMAP`: 37 codici col trattino + `x-default` → `/en_us/roadmap` |
| canonical roadmap | `roadmap/page.tsx:733-741` | fisso `/roadmap` per tutte le locale |
| lingua servita | `roadmap/page.tsx:759-766` | `linguaRichiesta()` = `htmlLangDaCookie(PATHNAME_HEADER, cookie)`; regola in `request-locale.ts:55-74`: percorso, poi cookie, poi `en` |
| testi per lingua | `roadmap/contenuti.ts` (3499 righe) | `CONTENUTI` 36 lingue, `BOZZE_NON_VERIFICATE` 34, `LINGUA_BASE = "en"`, `contenutiPerLingua` ripiega su `en` |
| avviso bozza | `roadmap/page.tsx:774-793` | `data-bozza`, `data-testid="roadmap-avviso-bozza"` |
| lo strumento | `scripts/traduci-roadmap.mjs` | `estrai / applica / verifica`; percorso di `contenuti.ts` cablato nella `const CONTENUTI`; forma piatta (stringhe e liste); nessuna chiamata a servizi esterni |
| sitemap | `src/app/sitemap.ts` (133 righe) | home: 37 voci con `alternates` (:29-42); `/roadmap` UNA voce senza alternates (:51); strumenti una voce ciascuno (:71-77) |
| le 12 candidate | `ls-tree src/app/(marketing)`, 21 `page.tsx` | nessuna importa `request-locale` o `@/lib/i18n`; `ToolLanding` (`src/features/marketing/tool-landing.tsx`) ha `<main lang="it">` e testi via props; `collage` 83 righe, `diagrammi` 94, `sottotitoli` 80, tutte con `pagina=` |
| prove esistenti | `e2e/test-roadmap.mjs:116-125,161-170,202-208`; `scripts/assaggio.mjs:100-109,125-142,154-161,174-191`; `e2e/test-tool-pages.mjs` (`test:e2e:tool-pages`, fissa `immaginia.lang=it` via localStorage a :35 e segue il CTA fin dentro l'editor) |
| voce 73 | ROADMAP riga 1005 | Marco 17/8: «MERCATO: il mondo, non l'Italia. La risposta tecnica va proposta con il perché e fermata lì» → `/modelli` fuori da questa lettera |
| radice | `MISURA-173`, §0 | `/` → `/{locale}` con `redirect()` = 307, non 308 (nota, non cura) |

Una URL localizzata con testo italiano è un hreflang che mente: la tranche 2 porta i testi, non
solo il percorso. Tre pagine, un involucro: si scrive una volta, si prova tre volte.

## 2. La cura (in ordine, tre commit)
**Commit 1 — il meccanismo, nessun cambiamento visibile.**
1. `src/lib/percorso-lingua.ts` (dalla 233): `PAGINE_LOCALIZZATE = ["roadmap","collage","diagrammi","sottotitoli"] as const`;
   `decisionePercorso` riscrive `/{locale}/{slug}` → `/{slug}` + lingua per ogni slug dell'elenco
   (oggi solo roadmap). Aggiungi `alternativePerPagina(slug)`: la mappa di `roadmap/page.tsx:27-33`
   generalizzata (37 + `x-default` → `/en_us/{slug}`). `roadmap/page.tsx` la usa al posto di
   `ALTERNATE_ROADMAP`: uscita identica, provata.
2. `src/app/sitemap.ts`: la riga :51 (`/roadmap`) e le :73-75 diventano 37 voci ciascuna con
   `alternates.languages`, nella forma della home (:29-42). Dati da `LANDING_LOCALE_CODES`.
**Commit 2 — l'involucro parla la lingua del percorso.**
3. `src/features/marketing/tool-landing-contenuti.ts`, stessa forma di `roadmap/contenuti.ts`:
   `CONTENUTI: Record<string, ContenutiStrumenti>`, `BOZZE_NON_VERIFICATE`, `LINGUA_BASE = "en"`,
   `contenutiPerLingua`. Forma **piatta** (chiavi `collage.h1`, `collage.lead`, `collage.cta.label`,
   `collage.features` lista di `{title,text}`, `collage.limits` lista, `meta.title`, `nav.*` sei
   etichette, `avvisoBozza`), così `estrai/applica` funzionano senza riscrivere il generatore.
   `it` = i testi di oggi spostati parola per parola; `en` lo scrivi tu, vero.
4. `ToolLanding`: legge `linguaRichiesta()` come `roadmap/page.tsx:759-766`, mette `lang` sul
   `<main>` (via `LANDING_LOCALES[..].language` sul percorso, il codice corto sul cookie), prende i
   testi da `contenutiPerLingua`, rende `data-bozza` e l'avviso con `data-testid="strumento-avviso-bozza"`.
   `pagina`, `BlocchiPagina` e `contenutoPubblicatoDiPagina` non cambiano (voce 90 intatta).
5. Le tre `page.tsx`: `export const metadata` → `export async function generateMetadata()` con
   title/description per lingua e `alternates: { canonical: "/<slug>", languages: alternativePerPagina("<slug>") }`
   (la stessa forma della roadmap). Solo export di Next nei file di pagina.
6. `scripts/traduci-roadmap.mjs`: argomento `--modulo <percorso>` (default: la roadmap) che punta al
   file del punto 3; niente altro cambia nel generatore.
**Commit 3 — le 34 bozze.** `estrai` + `applica` per ogni lingua di `CODICI_LINGUA` tranne en/it,
tutte in `BOZZE_NON_VERIFICATE`; nessuna `verifica`. Segnaposto e liste lunghe quanto l'originale.

Fuori territorio: `/modelli` (voce 73: proposta in ricevuta, fermata lì); `prezzi` (1081 righe),
`immaginia-vs-canva` (693), `rimuovi-sfondo`, `genera-immagini`, `converti-video-audio` (layout
propri), `integrazioni`/`integrations` (prima il doppione); il 307 della radice. Niente chiavi
i18n: i testi vivono nel file dei contenuti. Nessun redirect da `/collage`: resta valida.

D1 (da confermare da ZCode): `canonical` fisso sul percorso senza prefisso, come la roadmap (:739).
È in tensione con hreflang (ogni alternativa dovrebbe essere canonica di sé): si decide una volta
per roadmap e strumenti insieme, non qui.
D2 (da confermare da ZCode): `/collage` senza cookie parla **inglese** come `/roadmap` (stop di
Marco 19/8, `assaggio.mjs:100-109`); oggi è indicizzata in italiano e gli italiani arriveranno a
`/it_it/collage` via hreflang. Alternativa: italiano di ripiego finché Google reindicizza.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/pagine-localizzate-236.test.ts`: `alternativePerPagina("roadmap")` uguale
   alla mappa di oggi (38 voci, trattino, `x-default`); `decisionePercorso("/de_de/collage")` →
   rewrite `/collage` + `de`; `/de_de/prezzi` e `/collage` → `null`; `contenutiPerLingua("xx")` → `en`;
   ogni lingua di `CONTENUTI` ha tutte le chiavi, nessuna vuota, liste lunghe quanto `en` (idioma:
   `tests/roadmap-traduzioni-326.test.ts`). **Controllo positivo**: una chiave `en_us` → rosso.
2. **Strutturale** (AST, idioma `tests/pagine-collegate.test.ts`): le tre pagine chiamano
   `alternativePerPagina` col PROPRIO slug e passano `pagina` a `ToolLanding`; `sitemap.ts` elenca
   i tre slug e `roadmap` × 37. Controllo positivo: slug scambiato → rosso.
3. **In browser** in `e2e/test-tool-pages.mjs` (già registrato): `/de_de/<slug>` → 200, `lang`
   inizia con `de`, 38 `link[rel=alternate][hreflang]`, `data-bozza="true"`; `/it_it/<slug>` e
   `/en_us/<slug>` senza bozza e con `h1` diversi; il CTA → editor di oggi resta verde. **Guarda
   attributi e testid, non parole** (`scripts/check-prove-tradotte.mjs`).
4. **Sonda veloce** `scripts/assaggio.mjs`: blocco hreflang (:125-142) e percorsi (:100-109) sui
   quattro slug. **Non regressione**: `npm run test:e2e:roadmap`; `tests/request-locale.test.ts`;
   `tests/pagine-collegate.test.ts` 11/11 verdi (la voce 90 non si tocca); 26/26 redirect a 308.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
npm run test:e2e:tool-pages && npm run test:e2e:roadmap && npm run test:e2e:contrasto  # voce 199
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Tre commit leggibili. Nella ricevuta: file toccati; prove col numero e i controlli positivi;
`curl -sI` di `/de_de/collage`, `/collage`, `/percorso` (stato, `lang`, conteggio hreflang); URL in
sitemap prima/dopo (+148 attese: 4 × 37); la proposta per `/modelli` in cinque righe (prefisso
reale vs URI unica + hreflang, costi SEO); i cancelli con l'uscita. Arresto se: la 233 non è fusa
e il suo ramo è sparito; `ToolLanding` ha una quarta pagina; `traduci-roadmap.mjs` non regge la
forma piatta senza riscritture profonde. L'arresto con la misura è una consegna.
