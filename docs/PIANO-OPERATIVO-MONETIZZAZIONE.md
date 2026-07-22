# Piano operativo — tutte le leve di monetizzazione

> **Aggiornamento 22/7/2026:** per feed, ranking, gamification, originalità,
> critica e opportunità professionali fa fede
> [`STUDIO-MUSA-ALGORITMO-GAMIFICATION.md`](./STUDIO-MUSA-ALGORITMO-GAMIFICATION.md).
> Il DB-score descritto più avanti resta soltanto la baseline V0; Gorse produce
> candidati personalizzati ma il ranking finale appartiene a MUSA. La beta
> resta senza pubblicità finché il ciclo creativo non è misurato e affidabile.

> Da Marco: trasforma le leve in un **piano operativo concreto**, non una ma
> **tutte**. Si parte da **SEO template** (traffico gratis, incasso vicino),
> poi **Gorse sul feed**. Qui ogni leva ha: *cosa*, *passi concreti*, *cosa
> rubare*, *sforzo*, *ricavo*. Ordine = da ciò che incassa prima.

**Legenda sforzo:** 🟢 giorni · 🟡 1–2 settimane · 🔴 mese+.

---

## LEVA 1 — SEO dei template (il motore, si parte da qui) 🟡 — ✅ BASE FATTA (22/7)

> **Fatto (commit LEVA1):** `/modelli` indice (categorie + ricerca), `/modelli/[slug]`
> categoria, `/modelli/[slug]/[template]` landing per singolo modello con H1
> keyword, anteprima reale, CTA «Modifica gratis», FAQ, correlati. `app/sitemap.ts`
> + `app/robots.ts` nativi. JSON-LD CreativeWork+FAQPage+BreadcrumbList+CollectionPage.
> Dati da built-in + DB (`isTemplate`), categorie dedotte dal formato, ISR.
> `POST /api/projects/from-template` apre l'editor col template. Test
> `e2e/test-modelli.mjs` 20/20. ⬜ Prossimo: più categorie tematiche (menu, CV,
> biglietti…) via tag; scala programmatica dei contenuti; submit sitemap a GSC.


**Perché prima:** è così che Canva è cresciuta. Traffico organico **gratuito e
infinito**: chi cerca "volantino gratis da modificare" su Google deve atterrare
su una **nostra** pagina. Zero costo per clic, incasso vicino (traffico → Pro).

**Cosa costruire:** una **landing indicizzabile per ogni template e per ogni
categoria/formato/uso**. Da ~20 template oggi a **centinaia/migliaia** di pagine
generate dai dati (una per template × categoria × caso d'uso).

**Passi concreti:**
1. **Rotta dinamica** `app/modelli/[slug]/page.tsx` (Server Component, **SSG/ISR**):
   - `generateStaticParams()` legge i template (DB `isTemplate=true` + built-in)
     e le categorie (post, storia, volantino, menu, locandina, biglietto da
     visita, CV, copertina…). Una pagina per slug.
   - `generateMetadata()` → `<title>`/description con la **keyword** ("Volantino
     gratis da personalizzare · Immaginia"), canonical, OpenGraph con l'anteprima.
2. **Contenuto della pagina** (vedi l'esempio HTML allegato): H1 con keyword,
   **anteprima reale** del template, CTA grande **"Modifica gratis"** →
   `/editor/new?template=<id>` (apre l'editor con quel template), descrizione
   ricca di parole chiave, **griglia di varianti**, **template correlati**
   (link interni), blocco "perché Immaginia" (gratis, senza filigrana), **FAQ**.
3. **SEO tecnico:**
   - `app/sitemap.ts` (Next nativo) genera **sitemap.xml** da tutti gli slug;
     `app/robots.ts` per robots.txt. *(niente dipendenze nuove)*
   - **JSON-LD** in ogni pagina: `CreativeWork` (il template) + `FAQPage` (le
     FAQ) + `BreadcrumbList`. *(schema statico, zero lib o `schema-dts` MIT)*
   - **Link interni** categoria ↔ template ↔ correlati (Google ama la rete).
4. **Scala dei contenuti (programmatica):** genera pagine per combinazioni
   keyword ad alto volume: "{formato} gratis", "modello {uso} editabile",
   "{template} da stampare". Parti dalle categorie che hai, poi allarga.
5. **Misura:** Google Search Console + una `sitemap` sempre fresca (ISR).

**Cosa rubare:** SEO nativo di Next (sitemap/robots/metadata: **zero lib**);
`schema-dts` (MIT) se vuoi i typings JSON-LD. Nessun costo.

**Ricavo:** traffico → sign-up → **imbuto Pro** (le landing mostrano anche CTA
Pro). È la benzina gratis di tutte le altre leve.

---

## LEVA 2 — Spinta Pro (incasso diretto, subito) 🟢

**Cosa:** convertire il traffico in abbonati Pro. Il paywall **esiste già**
(`subscription-modal`, Stripe integrato).

**Passi concreti:**
1. **CTA Pro nei momenti di alto intento** (non a caso): export ad alta
   risoluzione, brand kit (logo/font/colori tuoi), **AI premium** (i modelli del
   doc costi), cartelle team, più spazio. Mostra il valore *quando serve*.
2. **Prova + prezzo:** trial 14 giorni, **annuale scontato** (79€/anno), e la
   leva **early-adopter 4,90€ a vita (primi 500)** — già in pagina prezzi:
   crea urgenza reale (contatore "ne restano N").
3. **Paywall gentile:** mai bloccare il *creare*; far pagare l'*extra* (AI
   premium, brand, team). Coerente con "il Canva gratis".
4. **Dunning:** recupero pagamenti falliti via Stripe (email automatiche).

**Cosa rubare:** Stripe Billing (già integrato) — checkout, trial, coupon,
customer portal pronti.

**Ricavo:** ricorrente, il più sicuro. È la base che paga i token oggi.

---

## LEVA 3 — Print-on-demand affiliato (ricavo passivo, rapido) 🟢

**Cosa:** bottone **"Stampa questo design"** nell'editor/export → un partner
stampa e spedisce, noi prendiamo **markup/commissione**. Zero magazzino.

**Passi concreti:**
1. Partner con **API + focus Europa/Italia**: **Gelato** o **Prodigi** (spediscono
   dall'Italia/EU, importante per i costi e i tempi). Printful come alternativa.
2. Nel dialog Export aggiungi **"Ordina la stampa"** → mostra prodotti
   (poster, biglietti, adesivi, magliette) con **mockup** del design → checkout
   del partner (o white-label via loro API).
3. **Margine:** ricarico nostro sul prezzo base del partner (es. +20–30%).
4. MVP: 3–4 prodotti (poster A3, biglietti da visita, adesivi).

**Cosa rubare:** SDK/API di **Gelato/Prodigi/Printful** (mockup + ordini pronti).

**Ricavo:** passivo, per ordine. Attivabile **presto** e senza costruire il
social.

---

## LEVA 4 — Feed coinvolgente + Ads (lo scroll che paga) 🔴 (dopo il feed)

**Cosa:** il feed algoritmico (LEVA "Gorse" sotto) con **ads native** ogni N
schede per gli utenti **Free**; **Pro le toglie**.

**Passi concreti:**
1. Prima serve il **feed** (Gorse, sezione dedicata sotto).
2. **Slot ad nativo** ogni ~8 schede nel feed, marcato "Sponsorizzato",
   nello stesso formato dei design (non intrusivo).
3. **Fonte ads, in ordine:** (a) **house ads** subito — promuovi Pro,
   print-on-demand, i gig; (b) poi **ad network** (Google Ad Manager/AdSense) o
   diretti con inserzionisti di settore (stampatori, corsi, stock).
4. **Pro = zero ads** (incentivo all'upgrade).

**Cosa rubare:** l'SDK dell'ad network scelto. Il feed lo alimenta Gorse.

**Ricavo:** CPM sull'attenzione — scala con gli utenti. Il secondo rubinetto.

---

## LEVA 5 — Marketplace gig (commissione 10–15%) 🔴 (fase avanzata)

**Cosa:** i creator vendono servizi ("logo a 15€"); noi prendiamo **10–15%**
(sotto il 20% di Fiverr). Lo strumento gratis, la **transazione** no.

**Passi concreti:**
1. **Pagamenti/escrow:** **Stripe Connect** (già abbiamo Stripe) — split
   automatico creator/piattaforma, payout, trattenuta commissione, escrow.
2. **Backbone ordini:** adatta **Medusa (MIT)** per gig-come-prodotto, ordini,
   stati, recensioni — invece di scriverlo da zero.
3. **Flusso:** il creator pubblica pacchetti-gig dal profilo → il compratore
   ordina/paga (escrow) → il creator consegna **lavorando nel nostro editor** →
   rilascio pagamento + recensione.
4. **Fiducia/antifrode:** verifica profilo, dispute, rimborsi. **Un mercato/
   lingua alla volta (Italia prima).**

**Cosa rubare:** **Medusa (MIT)** + **Stripe Connect**.

**Ricavo:** commissione sulle transazioni — il **rubinetto grosso** a lungo
termine. Va aperto **solo** quando il feed porta domanda+offerta.

---

## LEVA 6 — Marketplace template (modello Canva Creators) 🟡 (dopo i profili)

**Cosa:** i creator vendono **template premium**; noi tratteniamo una %.

**Passi concreti:**
1. Estendi il sistema template esistente con un flag **"a pagamento"** + prezzo.
2. Acquisto one-shot via **Stripe** (split come i gig).
3. Il template comprato entra nei progetti del compratore (editabile).

**Cosa rubare:** il **bottone "Rendi template"** già esiste; aggiungi prezzo +
Stripe. Modello concettuale = Canva Creators.

**Ricavo:** % su ogni vendita, ricorrente col catalogo.

---

## LEVA 7 — Boost / In evidenza (micro-ads) 🟢 (dopo feed+gig)

**Cosa:** i creator **pagano per spingere** gig/profilo/design nel feed.

**Passi concreti:** un bottone "Metti in evidenza" → pagamento Stripe →
Gorse/feed dà priorità temporanea a quell'elemento, marcato "In evidenza".

**Ricavo:** micro-pagamenti ad alto margine. Piccolo ma costante.

---

## AGGANCIO GORSE AL FEED (il cervello del feed) 🟡

**Cosa:** dare al feed un **ranking personalizzato** rubando un recommender
pronto — **Gorse** (Apache-2.0, self-host, API REST, parla Postgres).

**Passi concreti:**
1. **Deploy:** Gorse come **container Docker** a fianco dell'app (una piccola VM
   o un servizio container). Storage: Postgres (come Neon) o il suo store +
   Redis per la cache. *(È un servizio Go separato — è l'unico costo infra
   nuovo; vedi nota sotto.)*
2. **Ingestione item:** quando un design/video diventa pubblico → `POST` a Gorse
   `/api/item` (id, categorie/tag, timestamp, "labels" = formato, colori…).
3. **Ingestione feedback:** ogni interazione → `POST` a Gorse `/api/feedback`:
   `view`, `like`, **`save`**, **`remix`**, **`gig_contact`**. **Pesi:**
   remix/save/gig ≫ like ≫ view (si configura in Gorse) — così il feed premia
   ciò che **porta soldi**, non lo scroll a vuoto.
4. **Serving:** `/gallery` (Esplora/Scopri) chiama `GET /api/recommend/:userId`
   (personalizzato se loggato) o `/api/popular` (anonimi) → lista ordinata di id
   → carichiamo i design. Slot ad nativo inserito lato nostro (LEVA 4).
5. **Fallback robusto:** se Gorse è giù → torna all'ordinamento attuale
   (recency/popolarità). Il feed non muore mai.

**Alternativa "parti leggero":** prima di introdurre un servizio nuovo, si può
**iniziare con un ranking in-DB** (punteggio pesato: `0.5·remix + 0.3·save +
0.1·like + freschezza`) — copre l'80% del valore a costo zero — e **passare a
Gorse quando la scala lo giustifica** (dati sufficienti per la
personalizzazione). Consigliato: **DB-score ora, Gorse dopo.**

**Cosa rubare:** **Gorse** (Apache-2.0) + il suo client REST.

**Ricavo (indiretto ma enorme):** un feed che aggancia = più tempo, più ad
impression, più remix→gig, più Pro. È il moltiplicatore delle LEVE 4–7.

---

## Sequenza consigliata (per vedere soldi presto)

1. **Adesso 🟢🟡:** LEVA 1 (SEO template) + LEVA 2 (Pro) + LEVA 3 (print
   affiliato). *Incasso vicino, zero social da costruire.*
2. **Poi 🟡:** LEVA 6 (marketplace template) + **feed con DB-score** (base della 4).
3. **Poi 🔴:** LEVA 4 (ads) quando il feed è vivo; **Gorse** quando i dati bastano.
4. **Infine 🔴:** LEVA 5 (gig, Medusa+Stripe Connect) + LEVA 7 (boost).

Prima le leve che **incassano senza dipendere dal social**; le grosse (ads, gig)
maturano mentre la community cresce. Ogni passo ruba codice pronto e permissivo.
</content>
