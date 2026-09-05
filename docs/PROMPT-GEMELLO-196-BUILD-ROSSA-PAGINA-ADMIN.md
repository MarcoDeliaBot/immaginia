# LETTERA D'INCARICO 196 — la build di produzione è ROSSA dalle 14:10: un `export` di troppo nella pagina della 181, e il cancello che mancava (Gemello 1, hotfix)

> Scritta dal cervello di cantiere il 5/9/2026 alle 14:40 su `origin/main` a
> `262a200c`, dalla mail di Vercel e dal log della build `5hakpydSE`. Passa
> davanti a tutto, anche alla 195: **ogni push su main da b6e46311 (14:06)
> costruisce rosso** — tredici commit finora — e il sito vivo è fermo
> all'ultima build buona. Ramo `claude/196-build-rossa-pagina-admin` da
> `origin/main`. Ricevuta = commit spinto. Mai su main: la fusione è di ZCode,
> che oggi la fa **subito**. Registri e `package.json` non si toccano.

## 1. Il fatto, misurato

Il log di Vercel (14:10:49):

```
Type error: Page "src/app/admin/generazioni/page.tsx" does not match the required types of a Next.js Page.
  "RIGHE_MASSIME" is not a valid Page export field.
```

Sul main di oggi la pagina esporta tre cose (`git grep -n "^export" -- src/app/admin/generazioni/page.tsx`):

| riga | export | ammesso da Next |
|---|---|---|
| 28 | `export const metadata = …` | sì |
| **30** | **`export const RIGHE_MASSIME = 100;`** | **no** |
| 64 | `export default async function PaginaGenerazioni()` | sì |

Un file `page.tsx` può esportare solo `default`, `metadata`, `generateMetadata`,
`viewport`, `generateViewport`, `dynamic`, `dynamicParams`, `revalidate`,
`fetchCache`, `runtime`, `preferredRegion`, `maxDuration`,
`generateStaticParams`. Ogni altro nome esportato è un errore di tipo che
**solo `next build`** vede (lo genera in `.next/types`): `npm run typecheck`
e `eslint` passano — è per questo che la 181 ha consegnato con tsc 0 e lint 0
e la build è rossa lo stesso.

`RIGHE_MASSIME` è usata una volta sola, alla riga 52 (`LIMIT ${RIGHE_MASSIME}`),
dentro lo stesso file. La prova `tests/admin-generazioni-181.test.ts:109-110`
legge il **testo** della pagina e cerca `RIGHE_MASSIME = 100` e
`LIMIT ${RIGHE_MASSIME}`: togliendo la parola `export` resta verde senza
toccarla. È l'**unico** caso su tutto `src/app/**/page.tsx` e `layout.tsx`
(misurato: zero altri export fuori dalla lista).

## 2. La cura (due commit, in quest'ordine)

**Commit 1 — l'hotfix, una parola.** Riga 30: `const RIGHE_MASSIME = 100;`
(senza `export`). Nient'altro nel file. Se ZCode l'ha già fatto su main
mentre leggi — è la rotta «rottura-produzione», l'ha già usata per il
lucchetto 162 — parti da lì e fai solo il commit 2.

**Commit 2 — il cancello che avrebbe visto questo prima di Vercel.**
`tests/pagine-export-next-196.test.ts`: scandisce `src/app/**/page.tsx` e
`src/app/**/layout.tsx` (idioma di casa: le prove che leggono `src/` intero,
come `tests/storage-tre-difetti.test.ts`) e pretende che ogni `export`
nominato stia nella lista sopra (per `layout.tsx` la lista è la stessa meno
`generateStaticParams`, più niente). Deve **passare** sul main curato e
**controllo positivo**: su una fixture con `export const X = 1` diventa
rossa nominando file e riga. Va nella suite `test:unit` (è un `.test.ts` in
`tests/`: entra da solo, non toccare `package.json`).

Fuori territorio: la vista, la query, la guardia della pagina (sono giusti e
verificati sul ponte), ogni altro file di `src/`, i registri.

## 3. Cancelli prima della consegna

```
npm run typecheck        # 0 — ma non basta, vedi sotto
npm run lint             # 0
npm run test:unit        # nessun «not ok»; la prova nuova 2/2 col controllo positivo
npm run build:tetto      # QUESTA VOLTA la build si fa: è l'unico cancello che vede l'errore di Vercel
```

Se `build:tetto` non parte sulla macchina (heap, swap sopra l'80 %), lo
dichiari in ricevuta con la misura, e la prova del commit 2 vale come
surrogato: dice per costruzione che non c'è più nessun export fuori lista.

Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …` —
per il worktree e per il push.

## 4. La ricevuta

Due sha, la riga cambiata, l'esito della prova nuova (verde su main curato,
rossa sulla fixture), l'uscita di `build:tetto` o il perché non è girata.
Poi si aspetta la build di Vercel: la voce si chiude solo quando la
distribuzione dice **Ready**, non quando il commit è spinto.

## 5. La lezione, per il cervello (scritta qui perché resti)

La verifica sul ponte guardava sha, file, scarti e fusione in memoria; non
guardava che una pagina di `src/app` esporti solo ciò che Next ammette. Da
oggi lo guarda: ogni ramo che tocca `page.tsx`/`layout.tsx`/`route.ts` passa
dal `grep` degli export prima di essere dichiarato pulito.
