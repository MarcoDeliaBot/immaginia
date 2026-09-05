# MISURA 320 — Home davvero per lingua, non solo tradotte (voce 25)

**Misurata**: 5/9/2026, base `origin/main`@`53fb78aa`, esecutore Gemello 2 (glm 5.3).

**Verdetto in una riga**: la home è GIÀ più di «testo tradotto» — nove varianti
per URL, RTL e sistema di scrittura dichiarato, nav che CAMBIA COMPOSIZIONE per
lingua (i link verso pagine solo-italiane vengono tolti), footer ricostruito da
capo — ma il contenuto-che-vende (template in vetrina, foto campagna, esempi,
prova sociale) è identico per tutti i mercati. La voce è APERTA per davvero, ma
più corta di quanto sembri: costruito il primo pezzo (foto campagna per mercato,
fallback dichiarato), il resto è proposta per un giro successivo.

## La misura, con file:riga

### Cosa varia GIÀ per locale (oltre la traduzione del testo)

| cosa | dove | che differenza fa |
| --- | --- | --- |
| NOVE home separate per URL | `src/app/(marketing)/[locale]/page.tsx:22-24` (`generateStaticParams` su `LANDING_LOCALE_CODES`), radice che risolve cookie + `accept-language` (`page.tsx:25-34`, `resolveLandingLocale` in `landing-locales.ts:330`) | la struttura degli URL esiste (territorio voci 73/183, qui solo registrato) |
| titolo/description/market per locale | `landing-locales.ts:1-…` (`LANDING_LOCALES`: title, description, `market: "Italia"/"Global"/"Россия"/"中国大陆"…`) | metadata e Open Graph per mercato; il campo `market` è dichiarato ma NON consumato dal contenuto (verificato: nessun lettore) |
| direzione e SISTEMA DI SCRITTURA | `localized-landing.tsx:201-208`: `dir` RTL per arabo, `data-writing-system` = arabic / cjk / latin | cambia il RENDERING (tipografia, specchio delle direzioni), non solo le parole |
| nav con COMPOSIZIONE diversa | `landing-locales.ts:1102-1116`: i link a `/immaginia-vs-canva` e `/beta` (pagine solo-italiane) vengono RIMOSSI per le altre 8 lingue, e `/integrazioni` per tutte tranne it/en | un giapponese vede un menu con meno voci: è contenuto diverso, non tradotto |
| footer ricostruito | `applicaEditorialeCompleto` (`landing-editorial.ts`): per ogni lingua non-italiana il footer viene ricostruito da capo con contenuti editoriali propri | nove redazioni, come da voce 0a |
| schema.org per lingua | `datiStrutturatiHome(locale, lingua)` (`dati-strutturati.ts:43`) | i dati strutturati parlano la lingua della pagina |

### Cosa NON varia (il residuo vero della voce 25)

1. **La vetrina dei template è la stessa per tutti**: `getLandingTemplates` legge
   il database senza filtro di mercato (`localized-landing.tsx:165-168`) — un
   giapponese e un italiano vedono gli stessi esempi nello stesso ordine.
2. **La foto campagna è UNA per tutto il mondo** (`hero-campaign.png`).
3. **La prova sociale non si adatta**: il claim «Creata in Italia / Created in
   Italy» è identico anche in arabo, giapponese e coreano (`landing-editorial.ts:32`),
   e i numeri citati sono gli stessi.
4. **Gli esempi citati nei testi** (cosa puoi fare: menu, volantini…) non
   riflettono usi locali — cambiano le parole, non gli esempi.
5. **L'ordine delle sezioni** è identico: tutta la landing nasce da un solo
   `_landing.html`.

### La sonda della lettera, riverificata

Geolocalizzazione/valuta vive SOLO in `subscriptions.ts`, `listino.ts`,
`dati-strutturati.ts`: è il perimetro dei PREZZI per mercato (voce 26, bloccata
su decisione di Marco — toccato da nessuno qui). Nient'altro che la sonda non
avesse visto, se non la struttura descritta sopra.

## L'esempio costruito (uno solo, piccolo, dichiarato)

**La foto campagna della hero diventa per mercato** (`localized-landing.tsx`,
blocco «VOCE 25»): il server cerca `public/hero-campaign-<locale>.png` e, solo
se manca, usa la comune `hero-campaign.png`. Comportamento di oggi IDENTICO
(nessuna foto per mercato esiste ancora), rischio zero: è un fallback a due
elementi su un layer che già esisteva. Da domani basta caricare
`hero-campaign-it_it.png` per far vedere all'Italia un'immagine diversa da
quella del Giappone — un'immagine, non una traduzione. Dichiarato nel commento
nel codice.

## Proposta per un giro successivo (non costruito qui)

1. **Vetrina template per mercato**: `getLandingTemplates` filtri/ordina sul
   campo `mercato` già esistente nel catalogo (voce 261) — ristorazione per
   it/es, business-card per en/ja… stesso pannello, vetrine diverse.
2. **Prova sociale per paese**: il claim «Creata in Italia» diventa un campo
   per locale in `LANDING_LOCALES` (per l'Arabia Saudita «usata in 36 paesi»
   batte «creata in Italia»), più i numeri reali per mercato quando la beta li
   avrà.
3. **Esempi citati per mercato** nei testi editoriali (`landing-editorial.ts`):
   le stesse funzioni, gli usi del paese (ricettazione e fiere per l'Italia,
   pitch e resume per en_us).
4. **Ordine delle sezioni**: l'ultimo dei pezzî, e solo con dati che dicano
   quale sezione converte per quale mercato.

Tutto il resto della pagina (routing, prezzi/valuta, voce 26) resta fuori.
