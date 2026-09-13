# MISURA 376 — La home al buio (l'arresto della LETTERA-376, con i numeri)

**Data:** 13 settembre 2026 · **Ramo:** `claude/376-tema-home` (base `f88b7ef8f` = origin/main)
**Esito:** **ARRESTO alla condizione §6.1 della lettera** — con un'agrafia: la home
in scuro non è «rotta», è **fissa chiara PER DECRETO**, decisione di Marco del 3/9.
Consegnare la pillola a tre stati su una pagina che non cambia colore sarebbe un
controllo che mente; rendere scura la home è esattamente il dark mode del
marketing, fuori territorio per questa lettera (§2) e fermamente in quello della
voce 132, che aspetta una direzione visiva di Marco.

Zero righe di codice consegnate: questo documento e le quattro schermate sono il
lavoro della lettera.

---

## 1. Dov'è oggi l'interruttore del tema

**Sulla home non c'è nessun interruttore.** Il tema si sceglie in due posti,
entrambi nell'applicazione (non nel sito pubblico):

- `src/app/(dashboard)/dashboard-header.tsx:44` (import) e `:57` (montaggio di
  `SelettoreTema`, variante a icone);
- `src/features/editor/components/settings-sidebar.tsx:284-292` (sezione
  «Aspetto» delle Impostazioni dell'editor, voce 209).

Il componente esiste ed è già esattamente la semantica chiesta dalla lettera:
`src/components/tema/selettore-tema.tsx` è un `radiogroup` controllato a tre vie
(giorno / notte / sistema) con tabindex mobile, frecce, e una variante `"css"`
che evita il lampo leggendo `:root[data-scelta-tema]`. Non è montato su nessuna
pagina pubblica.

## 2. Quante home esistono e chi rende l'intestazione

**Un posto solo** — non ci sarebbe stato bisogno di duplicare nulla:

- `/` ridirige a `/{locale}` (`src/app/(marketing)/page.tsx:37`);
- `src/app/(marketing)/[locale]/page.tsx` rende `LocalizedLandingPage`
  (`localized-landing.tsx:121`), che legge UN template unico,
  `src/app/(marketing)/_landing.html`, localizza, inietta le sezioni e lo
  restituisce con `dangerouslySetInnerHTML` (`localized-landing.tsx:225`);
- l'intestazione della home sta DENTRO il template (`_landing.html:4-19`,
  `<header class="topnav">`): non è il `SiteHeader` condiviso di
  `src/features/marketing/site-chrome.tsx:22` (quello serve /modelli, /prezzi,
  /gallery — pagine diverse dalla home).

Il punto d'aggancio unico per il controllo sarebbe stato
`localized-landing.tsx` (un segnaposto nel `topnav` del template + una isola
client in portale). Misurato: non è questo il motivo dell'arresto.

## 3. Come è configurato il tema

⚠️ **La lettera assumeva `next-themes`: non è lui il motore del sito.** La
dipendenza è in `package.json` ma l'unico suo uso è il colore dei toast
(`src/components/ui/sonner.tsx:3`). Il tema vero è il motore proprio della
voce 132:

- `src/lib/tema/nucleo.ts:37` — `SCELTE_TEMA = ["giorno", "notte", "sistema"]`;
  `SCELTA_PREDEFINITA = "sistema"` (`nucleo.ts:51`) → **lo stato «Auto»
  esiste già**, con l'ascolto del sistema operativo vivo
  (`src/components/tema/fornitore-tema.tsx`, `useTema`);
- la radice porta `data-tema` + classe `dark` + `data-scelta-tema` +
  `color-scheme` (`nucleo.ts:14-28`), scritti PRIMA del primo disegno dallo
  script d'avvio viaggiante in ogni pagina e dal cookie `immaginia.tema`
  (`nucleo.ts:61`) letto dal layout (`src/app/layout.tsx:20,91-113`): il
  server-rendering nasce già del colore giusto;
- il lampo e gli avvisi d'idratazione sono già curati dal progetto
  (`tema-primo-disegno.test.ts` esercita le sei combinazioni).

## 4. La home è pronta al buio? — LA MISURA CHE DECIDE

Servita la home reale (`/en_us`) con il cookie `immaginia.tema` forzato, build
di produzione del ramo, Playwright su Chromium:

| Tema forzato | `data-tema` sul documento | La pagina cambia? |
|---|---|---|
| `notte` | `notte` (classe `dark` presente) | **NO: identica al giorno** |
| `giorno` | `giorno` | — |

Schermate (in `docs/prove/376/`, copie anche su
`/home/immaginia/prove/376/` nel banco):

- `home-notte-1440.png` · `home-notte-390.png`
- `home-giorno-1440.png` · `home-giorno-390.png`

A 1440 i due PNG differiscono di **5 byte** (rumore di codifica): la pagina è
pixel-identica nei due temi. Stesso esito a 390.

**Il perché, scritto nel foglio di stile della landing:**

- `src/app/(marketing)/immaginia-landing.css:1-18` — «**Il marketing resta
  SEMPRE CHIARO** … STRADA (b), DECISA DA MARCO IL 3/9 … la prima impressione
  non cambia mai — e sopra un fondo fisso l'inchiostro dev'essere fisso
  (precedente voce 53). Misurato (voce 199): di notte i token che seguono il
  tema scendevano a 2,42 di contrasto sulla carta chiara, contro il minimo 4,5.»
- `immaginia-landing.css:73-91` — il blocco `html.dark` RI-DICHIARA la stessa
  palette chiara con specificità maggiore (0,1,1 > 0,1,0): «chi ha il tema
  notte vede le STESSE pagine di chi ha il giorno, per decreto e non per caso».

La misura del 4/9 citata dalla lettera («interruttore presente») era
l'interruttore dell'APPLICAZIONE (dashboard/editor, misura 1): non sulla home.

## Perché ci si ferma (§6.1, agraflata)

La pagina non è «mezza rotta» al buio: è **volutamente insensibile al tema**,
per una decisione di Marco registrata nel codice con il suo perché (contrasto
misurato voce 199). Conseguenze:

1. la pillola a tre stati sulla home oggi sarebbe **un controllo che mente**:
   «Scuro» acceso non cambierebbe niente a schermo — il difetto esatto che la
   lettera non vuole consegnare;
2. renderla sincera richiede di fare scura la landing, cioè **il dark mode del
   marketing**: la direzione contraria alla «strada (b)» del 3/9, che è la
   voce 132 in attesa di una direzione visiva di Marco — e fuori territorio
   per il §2 di questa lettera.

La decisione torna a Marco: o la pillola aspetta che la voce 132 dica come
diventare scuro il marketing, o Marco revoca la strada (b) e la cura della
landing scura diventa lei stessa una lettera.

## Cancelli dello stato arrestato (per fedeltà)

- `tsc` **0** errori · `lint` **0** (l'albero è main intatto più questo documento)
- `e2e/test-contrasto-marketing.mjs`: 8448 elementi su 15 pagine × 2 schermi ×
  2 temi — «Nessun caso nuovo e nessun peggioramento. Debito noto: nessuno»
- `e2e/test-accessibility.mjs`: 52 pagine × 2 temi — audit WCAG e focus da
  tastiera senza fallimenti nuovi
- byte prima/dopo dell'entrata della home: **delta 0** (nessun codice consegnato)
- i18n: **0 chiavi nuove** — le quattro etichette esistono già e sono tradotte
  in **36/36 dizionari** dalla voce 132/209 (`tema.aspetto`, `tema.chiaro`,
  `tema.scuro`, `tema.automatico`): duplicarle era l'unico esito peggiore.
