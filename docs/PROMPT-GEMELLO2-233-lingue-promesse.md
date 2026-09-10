# LETTERA D'INCARICO 233 — la home promette una lingua, l'app la dimentica sulla porta (voce 40, tranche 3; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: le 37 home (`/ja_jp`, `/ar_sa`…) parlano la loro lingua, ma non la passano
  all'applicazione: solo `/{locale}/roadmap` semina il cookie della lingua. Chi apre `/ja_jp` con
  un browser non giapponese entra ed è servito nella lingua del browser, non in quella promessa.
- **Cosa si fa**: il middleware semina `immaginia.lang` anche sulle 37 home, con la stessa riga
  che già usa per la roadmap. Niente traduzioni: quelle sono chiuse, misurato.
- **Chi**: Gemello 2, ramo `gemello2/233-lingue-promesse`, 1 commit.
- **Fatto quando**: `GET /ja_jp` risponde con `Set-Cookie: immaginia.lang=ja` e il successivo
  `GET /sign-in` con quel cookie esce `<html lang="ja"`. Oggi su main il primo non porta cookie.
- **Non si tocca**: dizionari, `zh_tw` (decisione aperta), registri, `package.json`.

> Scritta dalla squadra di riserva del cervello di cantiere il 10/9/2026 su `origin/main` a
> `05fcc4ce`. La voce 40 (ROADMAP riga 996) è «metà chiusa il 12/8»: le quattro lingue sono nel
> prodotto (`c4cfa2344`, `adecf5907`) e il residuo dichiarato («2176 messaggi in inglese») oggi
> non c'è più. Resta il ponte fra home e applicazione, che la 183 tranche 1 (19/8) ha costruito
> per una pagina sola. È un bug, passa davanti alla costruzione (regola di Marco). Ricevuta =
> commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami su origin che toccano la zona (tutti FUSI, misurato con `merge-base`): `claude/169-i18n-conteggio`
  (5/9, misura), `claude/183-residui-144`, `gemello2/198-roadmap-26-lingue` (10/9),
  `gemello2/320-home-per-lingua`. Nessun ramo `*233*`, nessuna lettera 233 in `docs/`.
- Ricontrolla: `git grep -n "immaginia.lang" origin/main -- src` deve dare ancora 5 righe
  (page.tsx:30, roadmap/page.tsx:764, layout.tsx:87, i18n/index.ts:43, middleware.ts:90). Se
  `src/middleware.ts` semina già il cookie per `parti.length === 1`, fermati: è fatto.
- La 234 (stessa zona, `src/middleware.ts`) parte DOPO questa: se la trovi già fusa, ribasa.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| home promesse | `src/lib/landing-locales.ts:1-268` | 37 locale; `zh_cn` (:37) e `zh_tw` (:44) |
| lingue parlate | `src/lib/i18n/lingue.ts:22-28`; `ls-tree src/lib/i18n` | 36 codici, 36 dizionari a due lettere |
| dizionari nuovi | conteggio grezzo per riga `"chiave": "valore"` | ar 3218, zh 3219, ja 3219, ko 3219 chiavi; valori solo-ASCII: ar 0, zh 0, ja 1, ko 1 (it 0, de 0) |
| 148 chiavi mancanti del 5/9 | `373538bf7` (verdetto) vs oggi | `stickers.licenze` in 36/36 file; righe `a11y.video.*` incollate: 0 file. Chiuse |
| cancello | `package.json:29` | `check` include `test:i18n` e `test:i18n-registro`; il commento di `scripts/i18n-controlla.mjs:31-36` («sta fuori da check») è stantio |
| il ponte | `src/middleware.ts:83-96` | cookie seminato SOLO se `parti.length === 2 && parti[1] === "roadmap"` (:84); opzioni a :90-94 |
| le home | `src/app/(marketing)/[locale]/page.tsx` | statiche (`generateStaticParams`, `dynamicParams = false`); non seminano nulla |
| l'app sceglie | `src/lib/i18n/index.ts`, `detectInitial` | localStorage → cookie `immaginia.lang` → `navigator.languages` → `en`; il commento («IL PERCORSO PARLA, voce 183») cita solo `/percorso, /feuille-de-route…` |
| il server | `src/app/layout.tsx:82-87`; `src/lib/request-locale.ts:63-74` | `<html lang>` = percorso se localizzato, altrimenti cookie, altrimenti `en` |
| `/` | `src/app/(marketing)/page.tsx:30` | sceglie la home dal cookie + `Accept-Language` |
| `zh_tw` | `landing-locales.ts:44,489`; `index.ts` LANGUAGES `zh` = «简体中文»; `LANGUAGE_TO_LOCALE.zh → zh_cn` (:288) | home tradizionale, interfaccia semplificata: «decisione aperta» (ROADMAP riga 996) |

Marco, 6/8: «*non vedo la traduzione in coreano, cinese, giapponese, arabo*». Confine scritto nella
voce: «aprire l'applicazione con la lingua del browser impostata su arabo e non vedere una parola
d'inglese» — oggi regge (dizionario `ar` pieno). Non regge il caso «home in una lingua, browser in
un'altra»: link condiviso, risultato di ricerca, URL cambiato a mano. Sulla roadmap regge perché
il middleware semina il cookie (:90); sulle 37 home no. Stesso principio, applicato a una pagina.

## 2. La cura (una regola in più nel middleware, niente altro)
1. Nuovo modulo puro `src/lib/percorso-lingua.ts` (zero import da Next): sposta qui, identica,
   `REDIRECT_PERCORSI` (`middleware.ts:32-59`, 26 voci) e scrivi
   `decisionePercorso(pathname): {tipo:"redirect",a} | {tipo:"rewrite",a:"/roadmap",lingua} |
   {tipo:"cookie",lingua} | null`. Le prime due regole sono quelle di oggi (:69-96). La terza è
   nuova: `parti.length === 1 && isLandingLocale(parti[0])` → `lingua = parti[0].split("_")[0]`
   (stesso taglio di :86, quindi `zh_tw` → `zh`, come già fa `/zh_tw/roadmap`).
2. `src/middleware.ts`: chiama la funzione. Per `cookie` → `NextResponse.next({ request: { headers } })`
   e `risposta.cookies.set("immaginia.lang", lingua, { path: "/", maxAge: 60*60*24*365, sameSite: "lax" })`,
   le stesse opzioni di :90-94. Redirect e rewrite non cambiano comportamento.
3. Nessun'altra riga: `detectInitial` legge già il cookie, `layout.tsx:87` pure, e `page.tsx:30`
   farà sì che dopo `/ja_jp` la radice `/` porti a `/ja_jp` (voluto: la scelta esplicita vince,
   come per la roadmap; il localStorage dell'app resta più forte del cookie).

Fuori territorio: `zh_tw` (D1), i dizionari (chiusi), un selettore di lingua sulla home (non
esiste: `LANDING_LOCALE_CODES` è usato solo da `[locale]/page.tsx`, `roadmap/page.tsx`,
`sitemap.ts`, `briciole.ts`), le pagine marketing (lettera 234). Niente chiavi i18n.

D1 (da confermare da ZCode): `/zh_tw` semina `zh` (semplificato), perché è l'unico cinese
dell'interfaccia; un dizionario `zh-TW` sono 3219 chiavi nuove e lo decide Marco.
D2 (da confermare da ZCode): il `Set-Cookie` sulle home. `layout.tsx:82-87` legge `headers()` e
`cookies()` su ogni pagina, quindi le home sono già dinamiche e non c'è cache CDN da perdere:
verificalo su preview leggendo `x-vercel-cache` di `/it_it` prima e dopo, e scrivilo in ricevuta.

## 3. Le prove (prima rosse, poi verdi)
1. **Unitaria** `tests/percorso-lingua-233.test.ts`: `/ja_jp` → cookie `ja`; `/zh_tw` → `zh`;
   `/ar_sa` → `ar`; `/it_it/roadmap` → rewrite + `it`; `/percorso` → redirect `/it_it/roadmap`;
   `/路线图` (codificato e in chiaro) → redirect `/zh_cn/roadmap`; `/prezzi`, `/xx_yy`,
   `/it_it/prezzi` → `null`; `Object.keys(REDIRECT_PERCORSI).length === 26`.
   **Controllo positivo**: senza la terza regola la prova su `/ja_jp` arrossisce.
2. **Sonda veloce** in `scripts/assaggio.mjs` (idioma del 19/8, fetch senza browser), blocco nuovo
   «la home semina la lingua»: `fetch(BASE+"/ja_jp", {redirect:"manual"})` → `set-cookie` contiene
   `immaginia.lang=ja`; `fetch(BASE+"/sign-in", {headers:{cookie:"immaginia.lang=ja"}})` → il testo
   contiene `<html lang="ja"`. **Controllo positivo**: `/prezzi` non porta `set-cookie` di lingua.
3. **Non regressione**: `npm run test:e2e:roadmap` (`e2e/test-roadmap.mjs:116-125` percorsi,
   `:161-170` i 308, `:202-208` hreflang), `tests/request-locale.test.ts`, `tests/lingue-home.test.ts`,
   e il blocco redirect di `assaggio.mjs:154-161` (26/26 a 308).
Nelle prove e2e non agganciarti a parole tradotte (`scripts/check-prove-tradotte.mjs`): guarda
l'attributo `lang` e l'intestazione, non il testo.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
npm run test:e2e:roadmap
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Un commit con: i tre file (`percorso-lingua.ts` nuovo, `middleware.ts`, `assaggio.mjs`) più la
prova; l'esito delle prove col numero e il controllo positivo; i due `Set-Cookie` (home/ramo,
`/prezzi`) copiati dall'intestazione; `x-vercel-cache` prima/dopo per D2; i cancelli con l'uscita.
Condizioni di arresto: il middleware semina già per `parti.length === 1`; `layout.tsx` non legge
più il cookie per `<html lang>`; la 234 è fusa e ha già spostato `REDIRECT_PERCORSI` (allora
ribasa e aggiungi solo la terza regola). L'arresto con la misura è una consegna.
