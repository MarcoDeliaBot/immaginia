# MISURA 173/183 — URL con prefisso di lingua: dove c'è, dove manca

> Incarico 173 · voci **73** (pagine modello col prefisso di lingua) e **183**
> (URL localizzate per ogni pagina) · misurato su `origin/main`@`a86506fe` del
> 5/9. **Lettera di sola misura: nessun file sotto `src/app/` toccato.**

## 0 · Come il sito risolve la lingua oggi (la misura che decide il rischio)

`src/middleware.ts` (109 righe, runtime nodejs, matcher esclude
`api|_next/static|_next/image|favicon.ico|models|ort|tessdata|assets` —
quel «models» è la cartella dei modelli ML, NON le pagine `/modelli`) fa solo
tre cose:

1. scrive l'header del percorso richiesto per il layout radice
   (`PATHNAME_HEADER`, riga 65-79 circa);
2. **308 permanente** dai 26 percorsi tradotti storici (`/percorso`,
   `/feuille-de-route`, … `/路线图`) verso `/{locale}/roadmap`;
3. **rewrite** `/{locale}/roadmap` → `/roadmap` seminando il cookie
   `immaginia.lang` (riga 82-98).

Fuori dalla roadmap, il middleware NON fa i18n. La lingua delle altre pagine
vive nel segmento `[locale]` di Next, che oggi esiste in un solo punto:

- `/` → `(marketing)/page.tsx`: risolve il locale da cookie
  `immaginia.lang` + `Accept-Language` (`resolveLandingLocale`, riga 29-33) e
  fa `redirect("/"+locale)` — ⚠️ `redirect()` di Next è **307 temporaneo**,
  non 308: la home canonica è la localizzata, ma il ponte non dichiara
  permanenza ai motori (nota per la decisione, non cura in questa lettera).
- `/{locale}` → `(marketing)/[locale]/page.tsx`: `generateStaticParams` sui
  **37 codici** di `LANDING_LOCALES` (`src/lib/landing-locales.ts`, una mappa
  sola, righe 1–268; `dynamicParams = false`), canonical `/{locale}`,
  `alternates.languages` per tutti i 37 (con trattino: `en-US`) + og.
- `sitemap.ts` (133 righe): le 37 home localizzate ci sono tutte, con
  `alternates.languages` (righe 29–35); le altre URL elencate
  (`/modelli`, `/gallery`, `/prezzi`, `/blog`, `/blog/{slug}`,
  `/modelli/{cat}`, `/modelli/{cat}/{slug}` — righe 43–123) sono **una sola,
  senza segmento di lingua**.

## (a) Pagine DENTRO un segmento `[locale]` — 1 sola

| percorso | che cos'è |
|---|---|
| `(marketing)/[locale]/page.tsx` | la home editoriale, 37 varianti statiche |

Nessun `layout.tsx` dentro `[locale]`: il segmento non eredita né propaga
niente a nessun'altra pagina. La roadmap usa il pattern `/{locale}/x` ma vive
FUORI dal segmento: è il middleware a riscriverla — è il modello della
tranche 1 della 183.

## (b) Pagine pubbliche FUORI `[locale]`

**Marketing/strumento monolingua (17 URL):** home-ponte `(marketing)/page.tsx`
(→ redirect al locale: ponte, non buco) · `beta` · `changelog` · `collage` ·
`converti-video-audio` · `diagrammi` · `genera-immagini` ·
`immaginia-vs-canva` · `integrations` **e** `integrazioni` ⚠️ *doppione
en/it per indirizzo, coesistono da subito prima della tranche 1* · `prezzi` ·
`prova` · `rimuovi-sfondo` · `roadmap` (+layout) — *già servita col pattern
`/{locale}/roadmap` via middleware* · `sottotitoli` · `font` · `video` ·
`gallery` (+layout) · `acquista` (billing).

**Pagine-modello — la voce 73, foglie SEO (3 URL):** `modelli` ·
`modelli/[slug]` · `modelli/[slug]/[template]`. Misurato: dichiarano
**solo `canonical`** (righe 33, 43 e 61 dei rispettivi `page.tsx`), nessun
`alternates.languages`; la sitemap le elenca monolingue (righe 43, 105, 123).

**Legali (3):** `privacy` · `termini` · `recesso`.

**Blog (2 URL + og-image):** `blog` · `blog/[slug]` (+ `og-image` rotta).

**Condivise con parametro, pubblico ma non marketing (9):** `u/[handle]`
(+og-image) · `d/[id]` (+og-image) · `review/[token]` · `review/[token]/modifica` ·
`invito/[token]` · `attestato/[token]` · `planner/live/[slug]` · `s/[code]`
(short-link) · `messages`.

**Fuori scope (funzione/infrastruttura, non sono la (b) della lettera):**
`editor/[projectId]` · `(dashboard)/*` (14 pagine) · `(auth)/*` (4) · `admin`
(+tickets) · `demo` · `dev/*` (38) · `mcp` · `oauth/*` · `api/*` · `llms.txt` ·
`.well-known/*` · `contatti` (form con logica client — tra marketing e
funzione: contata qui come marketing, rischio medio).

## (c) Rischio di sposare dentro `[locale]`, voce per voce

**BASSO — pagine statiche di contenuto, nessun parametro, niente logica di
sessione (13):** `privacy` · `termini` · `recesso` · `changelog` · `beta` ·
`font` · `video` · `gallery` · `collage` · `converti-video-audio` ·
`diagrammi` · `sottotitoli` · `rimuovi-sfondo`. Da fare col pattern della
tranche 1 (segmento o rewrite+cookie, una scelta unica per tutte) + hreflang
a 37 + righe di sitemap. Attenzione solo al testo: oggi sono pagine in
italiano con il dizionario già tradotto (i18n × 36 già verde altrove).

**MEDIO — contenuto statico con logica perimetrale (5):** `genera-immagini` ·
`immaginia-vs-canva` · `integrazioni`(+`integrations`: chiudere PRIMA il
doppione, poi localizzare) · `prezzi` (link al billing, nessun dato
personale) · `contatti` (form).

**ALTO — parametri dinamici, logica o URL già indicizzate come foglie (12):**
`modelli` · `modelli/[slug]` · `modelli/[slug]/[template]` — *la voce 73: sono
le foglie SEO, la sitemap le dichiara monolingue; il cambio tocca canonical,
hreflang a 37 e la sitemap, ed è dichiarato «risposta tecnica con il perché e
fermata lì» da Marco* · `blog` · `blog/[slug]` (+ og-image) · `acquista`
(billing) · `u/[handle]` · `d/[id]` · `review/[token]` (+ `/modifica`) ·
`invito/[token]` · `attestato/[token]` · `planner/live/[slug]` · `s/[code]`
(short-link: localizzare un redirectore non ha senso, va escluso a nome
esplicito).

**ESCLUSI dalla localizzazione (funzione/infra, da dichiarare così):**
editor · dashboard/* · auth/* · admin · demo · dev/* · mcp · oauth · api ·
llms.txt · .well-known · `s/[code]` (vedi sopra).

## Conteggi

- (a) dentro `[locale]`: **1 pagina** (37 varianti statiche, la home).
- (b) pubbliche fuori `[locale]`: **36 URL** — 19 marketing/strumento (home
  ponte compresa, roadmap compresa perché già localizzata via middleware) +
  3 pagine-modello + 3 legali + 2 blog (+1 rotta og-image) + 9 parametriche.
- (c) basso **13** · medio **5** · alto **12** · esclusi **60+**
  (funzione/infra).

## Il punto, per la decisione che la 73 chiede a Marco

La tranche 1 della 183 ha scelto un pattern (rewrite + cookie, hreflang a 37)
e lo ha provato su UNA pagina (roadmap). La 73 chiede la stessa risposta per
le foglie SEO (modelli) — dove però la forma conta doppio: prefisso reale
(`/it_it/modelli/…`) con URL nuove da indirizzare in sitemap, oppure URI
unica + hreflang (come fa la roadmap col rewrite). Sono due strade con costi
SEO diversi ed entrambe legittime: la misura qui si ferma dove la lettera
chiede — il perché lo scrive Marco, l'attuazione è un'altra lettera.

---
*Misura consegnata da Gemello 1 (incarico 173). Nessun file sotto `src/app/`
toccato; `middleware.ts`, `sitemap.ts`, `landing-locales.ts` e le pagine
citate sono letti, non modificati.*
