# LETTERA D'INCARICO 229 — voce 294, tranche 1: la pagina dell'onestà, `/onesta` per lingua con testi en+it (esecutore: Gemello 2)

## IN BREVE (per Marco)
- **Problema**: la tua idea del 10/9: due sezioni pubbliche — «Cosa non faremo MAI» e «Cosa non
  abbiamo (ancora), e perché» — ogni riga una promessa pubblica che approvi tu. La pagina non
  esiste; la roadmap pubblica la annuncia già in «prossimi» (34 lingue).
- **Cosa si fa**: `src/app/(marketing)/onesta/` (page + contenuti + css) col sistema visivo
  condiviso e il telaio `site-chrome`; contenuti `en` + `it` dalle frasi della riga 294;
  le altre 34 lingue appoggiano l'inglese come la roadmap; `/{locale}/onesta` via middleware
  come `/roadmap`; link nel piede; sitemap; contrasto e accessibilità.
- **Chi**: Gemello 2, ramo `gemello2/229-pagina-onesta`, 2 commit.
- **Fatto quando**: `/onesta`, `/it_it/onesta`, `/en_us/onesta` rispondono 200 con i testi
  giusti; `test:e2e:contrasto` e `a11y` verdi con la pagina dentro; le righe en/it stanno in
  ricevuta, in tabella, per il tuo sì prima della fusione.
- **Non si tocca**: `ROADMAP.md`, `package.json`, `src/lib/i18n/*.ts` (contenuti editoriali,
  non chiavi dell'interfaccia: la regola della roadmap), le 34 traduzioni (tranche 2, dopo il sì).

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Voce 294
> (`ROADMAP.md:1154`, indice `:938` 🔴, ordinale 91): «Ogni riga è una PROMESSA PUBBLICA:
> entra nel registro e si tiene — le righe esatte le approva Marco prima della pubblicazione.
> Stile: minimale come la pagina Pi, una sezione «perché» per riga». Il modello dei contenuti
> per lingua è la roadmap pubblica (voce 186, lettere 326/198). Il marketing resta chiaro
> (voce 199). Ricevuta = commit spinto. Mai su main. ZCode fonde solo dopo il sì di Marco.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Nessun ramo su origin con «294», «onest»; nessun file in `docs/` o `src/app` con quel nome.
  Ricontrolla: `ls-remote --heads origin | grep -E "229|294|onest"`,
  `ls-tree -r --name-only origin/main "src/app/(marketing)" | grep -i onest`.
- Leggi la voce en/it di «prossimi» in `roadmap/contenuti.ts` che annuncia questa pagina (in
  `ga` è la prima: «An leathanach ionracais»; `ro:2243`, `ca:3243`): il titolo della pagina
  deve coincidere con quella promessa, non inventarne un altro.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| la voce | `ROADMAP.md:1154` | MAI: «niente pubblicità; non vendiamo i tuoi dati e non ci addestriamo con i tuoi progetti; nessun ostacolo all'uscita — esporti tutto, sempre; le funzioni essenziali restano gratis». ANCORA: «l'export PSD lato server (il cancello oggi è nel browser, te lo diciamo), la condivisione modificabile (in attesa dei nostri controlli)». Prova: «la pagina esiste, è raggiungibile da home/footer, i testi coincidono con le righe approvate» |
| il modello dei contenuti | `src/app/(marketing)/roadmap/contenuti.ts:1-30, 3475-3499` | `CONTENUTI = { en, it, … }` (34 lingue), `BOZZE_NON_VERIFICATE` (32), `contenutiPerLingua(lingua)` con ripiego `en` («MAI su it»), `LINGUE_TRADOTTE` |
| la lingua servita | `roadmap/page.tsx:733-776` | `linguaRichiesta()` = `htmlLangDaCookie(PATHNAME_HEADER, cookie immaginia.lang)`; `generateMetadata` per lingua; `<main lang={lingua}>`; avviso bozza |
| il percorso per lingua | `src/middleware.ts:24-49, 84-98` | `/{locale}/roadmap` → `rewrite("/roadmap")` + cookie `immaginia.lang`; `REDIRECT_PERCORSI` per gli slug tradotti; `config.matcher` esclude `api|_next|…` |
| la home | `(marketing)/[locale]/page.tsx` | `generateStaticParams` sui 36 `LANDING_LOCALE_CODES`: solo la home è statica per locale |
| il modello di pagina | `immaginia-vs-canva/page.tsx:31-32, 47-50` + `page.css:1-12` | `import "../immaginia-landing.css"` + `page.css` SOLO per ciò che manca; «Tailwind grezzo = un altro sito» (Marco, 2/8) |
| il telaio | `src/features/marketing/site-chrome.tsx:27-71`, `prezzi/page.tsx:9` | `SiteHeader`/`SiteFooter`; il piede ha Modelli, Prezzi, Community, Editor, Privacy, Termini (etichette fisse in italiano) |
| il piede della home | `_landing.html:321` | colonna «Azienda»: Blog, Roadmap, Novità e versioni, Contatti, `<a href="#">Chi siamo</a>`; `localized-landing.tsx:166, 185` → `applicaEditorialeCompleto` (`src/lib/landing-editorial.ts`) ricostruisce il piede per lingua; `replaceAll('href="/roadmap"', …/${locale}/roadmap)` |
| le sonde | `e2e/test-contrasto-marketing.mjs:84-100` (PAGINE, due temi), `e2e/test-accessibility.mjs:66-90`, `src/app/sitemap.ts:50-52` | elenchi scritti a mano: ciò che non c'è non viene mai controllato |
| la regola delle bozze | `docs/PROMPT-GEMELLO-198-ROADMAP-26-LINGUE.md`, `scripts/traduci-roadmap.mjs` | bozze dichiarate + avviso a schermo; lo script è cucito sulla roadmap |

## 2. La cura (in ordine, con i nomi dei file)
1. **`src/app/(marketing)/onesta/contenuti.ts`**: `type ContenutiOnesta = { metaTitle,
   metaDescription, titolo, sottotitolo, maiTitolo, maiIntro, mai: {title, why}[], ancoraTitolo,
   ancoraIntro, ancora: {title, why, link?}[], notaPromessa }`. `en` e `it` scritti dalle frasi
   della riga 294, una riga per promessa, il «perché» in una frase: MAI = 4 righe (pubblicità;
   dati e addestramento; uscita/export; funzioni essenziali gratis); ANCORA = 2 righe (export
   PSD lato server; condivisione modificabile), con `link: "/roadmap"`. Italiano informale (tu).
   `CONTENUTI = { en, it }`, `contenutiPerLingua` con ripiego `en` (copia della roadmap),
   `BOZZE_NON_VERIFICATE = []`, `LINGUE_TRADOTTE`. Nessuna chiave in `src/lib/i18n`.
2. **`onesta/page.tsx`**: `generateMetadata` per lingua (canonical `/onesta`, `alternates.languages`
   con `/${code}/onesta` sui 36 + `x-default`, forma di `ALTERNATE_ROADMAP` in `roadmap/page.tsx:26-33`);
   `linguaRichiesta()` copiata da `roadmap/page.tsx:760-766`; `SiteHeader`/`SiteFooter`;
   `<main lang={lingua} data-testid="pagina-onesta">`, due `<section>` con `data-testid`
   `onesta-mai` e `onesta-ancora`, una `<ol>` per sezione: riga = `<h3>` + `<p class="perche">`.
   Solo classi del sistema visivo (`.sec`, `.container`, card) + `onesta/page.css` per l'elenco.
   Niente `export const` che non sia di Next. Nessuna lettura del database. Marketing chiaro
   (voce 199): solo token, nessun colore nuovo.
3. **`src/middleware.ts:84-98`**: `parti[1] === "roadmap"` diventa
   `PAGINE_PER_LINGUA.has(parti[1])` con `new Set(["roadmap", "onesta"])`, rewrite su
   `/${parti[1]}`. Niente slug tradotti in questa tranche.
4. **Il piede**: `site-chrome.tsx:70`: `<Link href="/onesta">Cosa non faremo mai</Link>` dopo
   Editor. `_landing.html:321`: accanto a Roadmap, `<a href="/onesta">Cosa non faremo mai</a>`
   («Chi siamo» resta com'è: non è questa voce); `localized-landing.tsx:185`: la stessa
   `replaceAll` per `/onesta`; l'etichetta per lingua passa da dove passano «Roadmap» e
   «Novità e versioni» in `src/lib/landing-editorial.ts` (leggi come le traduce e fai lo
   stesso, 36 etichette corte, traduzione vera). Se il piede è ricostruito da una tabella per
   lingua, la nuova voce entra lì.
5. **`src/app/sitemap.ts:51`**: `{ url: \`${SITE}/onesta\`, changeFrequency: "monthly", priority: 0.5 }`.
6. **Sonde**: `"/onesta"` in `e2e/test-contrasto-marketing.mjs:84-100` e in
   `e2e/test-accessibility.mjs:66-90`.

Fuori territorio: le 34 traduzioni e l'avviso di bozza (tranche 2, dopo il sì di Marco, col
meccanismo di `traduci-roadmap.mjs` generalizzato); gli slug tradotti (`REDIRECT_PERCORSI`);
il registro delle promesse in `ROADMAP.md` (lo scrive il cervello alla fusione); «Chi siamo».

## 3. Le prove (prima rosse, poi verdi)
1. **`tests/onesta-294.test.ts`**: `en` e `it` hanno le stesse chiavi; `mai.length === 4`,
   `ancora.length === 2` in entrambe; ogni riga con `title` e `why` non vuoti; le 4 righe MAI
   contengono le parole della riga 294 (`pubblicit|ads`, `dati|data`, `esport|export`,
   `gratis|free`); `contenutiPerLingua("pl") === CONTENUTI.en`, `("it-IT") === CONTENUTI.it`.
   Strutturale: `onesta/page.tsx` senza `export const` fuori da `metadata|dynamic|revalidate|runtime`.
   **Controllo positivo**: togli una riga da `mai.it` → rossa.
2. **Percorsi** (server locale acceso, `NEXT_DIST_DIR` proprio se un'altra sessione occupa
   `.next`): `/onesta` → 200, `lang="en"`, testo `CONTENUTI.en.titolo`; `/it_it/onesta` → 200,
   `lang="it"`, titolo italiano, cookie `immaginia.lang=it`; `/en_us/onesta` → en;
   `/de_de/onesta` → 200 con il testo en (ripiego); `/xx_yy/onesta` → 404. Si legge con
   `textContent`, non `innerText`. Le misure in ricevuta con i codici.
3. **Pixel**: `npm run test:e2e:contrasto` e `npm run test:e2e:a11y` con la pagina dentro;
   schermate 1440 e 390 px, tema chiaro e scuro, in ricevuta. La home mostra il link nel piede
   in `/it_it` e `/en_us` (contenuto letto, non dedotto).
4. Non regressione: `e2e/test-roadmap.mjs` (il middleware), `npm run test:e2e:ricevuta`.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
npm run test:e2e:contrasto && npm run test:e2e:a11y
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Commit 1: pagina, contenuti, css, middleware, sitemap, prova unitaria. Commit 2: piede (home +
telaio), sonde e2e, schermate. In ricevuta, in cima, la **tabella delle righe en/it** (titolo +
perché, testuale): è quella che Marco approva; ZCode fonde solo dopo il sì. Poi: i percorsi con
i codici, i controlli positivi rossi, i cancelli con l'uscita, i tetti se un numero si muove.
Condizioni di arresto: `applicaEditorialeCompleto` non accetta una voce nuova senza toccare un
file generato; `/onesta` collide con una rotta esistente; il matcher del middleware non copre
il percorso. L'arresto con la misura è una consegna.
