# Studio: modello social per Immaginia — **v2, monetizzazione-first**

> **Aggiornamento v3 del 22/7/2026:** la progettazione autorevole del feed,
> della gamification e del percorso professionale è ora in
> [`STUDIO-MUSA-ALGORITMO-GAMIFICATION.md`](./STUDIO-MUSA-ALGORITMO-GAMIFICATION.md).
> Questo studio v2 resta valido come ossatura economica, ma due scorciatoie
> linguistiche sono superate: **Gorse non è da solo “l'algoritmo di TikTok”** e
> il feed non è “una UI da mezza giornata”. Gorse fornisce personalizzazione e
> candidati; **MUSA** aggiunge qualità del canvas, gusto, originalità/remix,
> utilità, opportunità ai nuovi creator, anti-frode e re-ranking multi-obiettivo.
> Durante la beta aperta non si attivano ads: prima vengono uso reale, qualità
> del feed, progressione, moderazione e misurazione.

> Revisione richiesta da Marco (21/7) dopo la v1. Obiezioni sue, tutte
> corrette, che ribaltano l'impostazione:
> 1. **Non escludere lo scroll/engagement**: se va gratis a tutti, un feed
>    fatto bene per chi ama scrollare **fa soldi** (pubblicità).
> 2. **Behance affascina, ma essendo gratis non batto Fiverr** — o mi sbaglio?
>    Serve un **sistema per monetizzare**, sul serio.
> 3. **La monetizzazione è esistenziale**: i token costano, la vita in Italia
>    costa, servono ricavi per pagare più Claude Max (moderazione, ticket,
>    implementazione, legale) e per sopravvivere.
> 4. **Trovare gente che usa la web-app** (crescita).
> 5. **Rubare codice maturo da GitHub** (MIT/Apache), non reinventare.
>
> Quindi questa v2 mette la **monetizzazione come spina dorsale**, tiene lo
> scroll come **motore di ricavo** (non come trappola), risponde alla domanda
> Fiverr, e chiude con la **lista di repo da clonare**. Critico, ma col futuro
> in testa. Fonti in fondo.

---

## 0. Mea culpa sulla v1 (dove Marco ha ragione)

Nella v1 ho scritto "non diventare TikTok, l'engagement è una trappola". **È un
errore**, e Marco l'ha colto: per un prodotto **gratis e di massa**, l'attenzione
**è l'inventario che si vende**. Lo scroll non è il nemico del nostro strumento:
è il **rubinetto in cima all'imbuto** che porta traffico, dati per l'algoritmo,
spazi pubblicitari e utenti che poi creano, comprano Pro e assumono nel
marketplace. Correggo: **lo scroll lo teniamo, e lo facciamo pagare.** La
disciplina che resta è una sola — l'engagement deve **alimentare** creazione,
gig e Pro, non essere fine a sé stesso.

---

## 1. La spina dorsale: **6 fonti di ricavo** (non una)

La sopravvivenza non dipende da un'idea sola: dipende da **più rubinetti** che,
sommati, pagano i token e la famiglia. In ordine di velocità-di-incasso:

| # | Fonte | Come fa soldi | Quando parte | Potenziale |
|---|---|---|---|---|
| 1 | **Pro** (9,90€/mese) | abbonamento: niente ads, brand kit, AI illimitata, team | **già pronto** | ricorrente, base sicura |
| 2 | **Ads sul feed** | pubblicità native tra i contenuti agli utenti FREE; Pro le toglie | dopo il feed (S5) | scala con gli utenti |
| 3 | **Commissione gig** | lo strumento è gratis, il **marketplace prende il 10–15%** su ogni lavoro pagato | dopo la community (S7) | il ricavo grosso a lungo termine |
| 4 | **Marketplace template/asset** | i creator vendono template premium, noi tratteniamo una % (modello Canva Creators) | dopo i profili (S6) | medio, ricorrente |
| 5 | **Print-on-demand** (affiliato) | "stampa questo" → partner (Printful/Prodigi) → commissione | rapido, è integrazione | passivo |
| 6 | **Boost / in evidenza** | i creator pagano per spingere gig o profilo nel feed | col feed + gig | micro-ads, alto margine |

**Regola d'oro della monetizzazione:** *free generoso per l'utente, a pagamento
sul valore aggiunto*. Non facciamo pagare **creare** (è il nostro amo contro
Canva). Facciamo pagare **togliere le ads (Pro)**, **transare (gig)** e
**distinguersi (boost/marketplace)**. Così restiamo "il Canva gratis" **e**
incassiamo.

---

## 2. Il feed coinvolgente **che paga** (lo scroll, fatto bene)

Marco ha ragione: costruiamo un **feed algoritmico** che dà dipendenza sana —
immagini **e** video (reel di design, timelapse "come l'ho fatto", campioni di
gig). Ma con due mosse che lo rendono **profittevole** e **difendibile**:

- **Ads native tra i contenuti** per gli utenti Free (1 ogni N schede),
  **Pro le rimuove**. È esattamente il modello di TikTok/Instagram, ma sul
  nostro pubblico di gente che vuole *fare grafica* — inventario pubblicitario
  di qualità (marchi che vendono a creativi, stampatori, corsi).
- **Il motore di ranking lo RUBIAMO** (vedi §5): non serve inventare
  l'algoritmo di TikTok, esiste **open-source e Apache-2.0** (*Gorse*). Impara
  dai segnali giusti — e qui la finezza: pesiamo **salvataggi, remix e contatti
  per gig**, non solo il tempo di visione. Così lo scroll non è vuoto: **porta
  a creare e a comprare**.

Perché è meglio di "solo ads alla TikTok": il nostro scroll ha un **secondo
piano di monetizzazione sotto** (gig, Pro, marketplace). TikTok monetizza solo
l'attenzione; noi l'attenzione **e** la transazione. Doppio rubinetto sullo
stesso utente.

---

## 3. "Ma gratis non batto Fiverr" — la risposta

Domanda giusta, e la risposta ribalta la paura: **non compiti con Fiverr sul
prezzo, ci mangi sopra con una commissione.**

I numeri veri del 2026 (fonti in fondo):
- **Fiverr trattiene il 20%** dai venditori **+ ~5,5% + 3,50€** dai compratori.
- **99designs** (proprio il design) trattiene il **15%** ai designer.
- Upwork ~10%, Freelancer ~10%.

Cioè: **queste piattaforme sono già gratis da iscrivere** — non guadagnano
sull'iscrizione, guadagnano **tagliando ogni transazione**. Quindi:

- **Il nostro strumento resta gratis. Il marketplace no**: prendiamo una
  **commissione del 10–15%** su ogni gig pagato. Sotto il 20% di Fiverr →
  **attiriamo i venditori** *ed* incassiamo comunque (con Stripe che costa ~2,9%
  a noi, il margine c'è).
- **Il vantaggio che Fiverr non ha**: il lavoro si **crea dentro Immaginia**, e
  il compratore riceve un **file vivo e modificabile** (non un PNG morto), che
  può remixare da noi. Lock-in gentile: il creator lavora da noi, il cliente
  torna da noi. Fiverr è freddo e sconnesso; noi chiudiamo il cerchio
  **crea → scopri → assumi → consegna**, tutto sotto lo stesso tetto.
- **La scoperta alimenta il marketplace**: chi scrolla trova un creator →
  contatto → gig. Fiverr deve comprarsi il traffico; a noi lo dà il feed.

Quindi Behance ti affascina perché è la parte giusta (portfolio + "assumimi"),
ma **la monetizzazione è di Fiverr** (commissione) — noi prendiamo **il meglio
dei due** e ci aggiungiamo lo strumento. Non siamo "il Fiverr gratis": siamo
"lo strumento dove nasci creator e vieni pagato, e noi prendiamo una fetta
onesta della torta che aiutiamo a cuocere".

---

## 4. **Trovare utenti** (crescita — la premessa primaria di Marco)

Senza gente, zero ricavi. Le leve, dalla più potente:

1. **SEO dei template = il motore n°1** (è *così* che Canva è esplosa): migliaia
   di pagine "template X gratis" che si posizionano su Google → **traffico
   gratuito e infinito**. Ora che la vetrina `#template` è reale/dinamica, va
   trasformata in **una landing per ogni template/categoria/formato**,
   indicizzabile. Questa singola leva può valere più di tutto il resto.
2. **La galleria pubblica è indicizzabile**: ogni design pubblico = una pagina
   che porta ricerche. Più creano, più Google ci manda gente. (Abbiamo già
   OpenGraph e /u/handle.)
3. **Gratis e SENZA filigrana** come cuneo dichiarato contro Canva: è la frase
   che si condivide da sola.
4. **Cuneo scuola/studenti**: un professore porta 30 studenti; gli studenti
   portano i pari; riempiono la galleria (risolve il cold-start §6) e diventano
   i creator paganti di domani. *(Roadmap operativa consolidata 21/7: ROADMAP.md
   → «🏢 Area Business / Team + Scuola» sez. B.)*
5. **Loop di remix + referral**: "Usa come modello" e "invita un amico, +spazio"
   — la crescita che si auto-alimenta.
6. **Clip virali dal feed**: i reel di design condivisibili fuori (con un
   discreto "fatto con Immaginia") riportano traffico. *No* filigrana forzata
   sull'export — sì attribuzione leggera sulle clip social condivise.

Metrica del nord: **numero di creazioni pubblicate a settimana** (non i like) —
è quella che accende SEO, feed e marketplace insieme.

---

## 5. **Rubare da GitHub**: la lista (MIT/Apache — riusabile davvero)

Ordine di Marco: non reinventare, clonare codice maturo. Ho cercato. La verità
onesta sulle licenze **prima** dell'entusiasmo:

> ⚠️ **Attenzione licenze.** I social/video "maturi" famosi (Mastodon,
> Pixelfed, PeerTube) sono **AGPL** → per noi **solo ispirazione, MAI codice**
> (regola di Marco). E i mille "fiverr-clone" su GitHub sono quasi tutti
> **progetti-studente SENZA licenza** = per legge *tutti i diritti riservati*,
> quindi **non copiabili**. Quindi filtro duro: sotto solo roba **davvero
> permissiva e matura**.

**Da CLONARE (permissivi, maturi):**

- **Gorse** — `gorse-io/gorse`, **Apache-2.0**, 9.7k★, self-hosted, parla
  **Postgres** (come noi) ed espone **API REST**. È il **motore di
  raccomandazione/ranking**: collaborative filtering + ranker LLM + embedding
  multimodali. **Questo è "l'algoritmo di TikTok" che rubiamo legalmente** per
  il feed (§2). Gira a fianco, lo chiamiamo via REST. *Il pezzo più prezioso
  trovato.*
- **OpenCut** — `OpenCut-app/OpenCut`, **MIT** (già in roadmap #9), stack
  Next.js/TS come noi, editing video locale (Rust/WASM). Base per lo **Studio
  Video** e per i reel del feed.
- **ffmpeg.wasm** — **già una nostra dipendenza**: transcodifica/compressione
  video nel browser, zero server, per anteprime e export.
- **Medusa** — `medusajs/medusa`, **MIT**, commerce headless in **Node/TS**
  (il nostro stack): ordini, pagamenti, carrello, fulfillment. Ossatura pronta
  per il **marketplace gig** (ordini, stati, recensioni) invece di scriverla da
  zero.
- **Stripe Connect** — **già abbiamo Stripe**: è il pezzo pagamenti/escrow/
  payout dei gig. Più integrazione che codice nuovo.

**Solo ISPIRAZIONE (AGPL/copyleft — guardare, non copiare):** Mastodon &
Pixelfed (feed/moderazione fediverso), PeerTube (feed video). Studiare l'UX e i
modelli-dati, riscrivere pulito nel nostro stack.

**Da NON toccare:** i "tiktok-clone"/"fiverr-clone" senza file LICENSE (la
maggior parte). Il feed verticale in sé è **UI banale** (snap-scroll + player):
la costruiamo noi in mezza giornata; la parte difficile — **l'algoritmo** — la
prende Gorse.

Traduzione operativa: **il 70% dei mattoni nuovi esiste già e permissivo**.
Gorse per il cervello del feed, Medusa+Stripe per il marketplace, OpenCut+ffmpeg
per il video. Niente notti a debuggare un recommender da zero.

---

## 6. Critico, ma col futuro (i rischi, orientati al profitto)

1. **Cold-start**: un feed vuoto non fa ads né gig. → seed con i template
   ufficiali (già fatto) + cuneo scuola (§4) + **non** aprire ads/gig finché il
   feed non è vivo. La pubblicità su una piazza vuota vale zero.
2. **Moderazione = costo reale** (video + gig + messaggi = spam, truffe,
   illeciti). **È esattamente perché servono i ricavi**: parte degli incassi
   Pro/ads paga i Claude Max che automatizzano censura e ticket, come dice
   Marco. Il modello si autofinanzia solo se la §1 gira.
3. **Qualità vs engagement-farming**: se l'algoritmo insegue solo il tempo di
   visione, il feed degenera e le ads valgono meno. → pesare **salvataggi,
   remix, gig** (Gorse lo permette): engagement *che porta soldi veri*, non
   scroll a vuoto.
4. **Pagamenti/legale sui gig**: soldi tra utenti = dispute, rimborsi, fisco,
   KYC. Non improvvisabile: Stripe Connect + partenza **un mercato/lingua alla
   volta** (Italia prima).
5. **Costi video**: storage/banda possono divorare i margini del "gratis".
   Tetti chiari, compressione ffmpeg, on-demand; i video pesanti li spinge Pro.
6. **Fuoco**: restiamo lo strumento. Il social/feed **serve** creazione, gig e
   Pro; se diventa un fine a sé, diluiamo il prodotto e bruciamo server.

---

## 7. Sequenza per incassare **presto** (non tra due anni)

- **Ora — SEO template + Pro**: la vetrina reale `#template` → landing
  indicizzabili (traffico gratis) e spinta Pro. *Incasso possibile da subito,
  zero nuova infrastruttura.* **Print-on-demand** affiliato: integrazione
  rapida, ricavo passivo.
- **S5 — Feed + Gorse + Ads**: il feed coinvolgente ranked da Gorse, con ads
  native (Free) / senza (Pro). *Accende il secondo rubinetto.*
- **S6 — Profilo-portfolio + Marketplace template**: i creator vendono, noi
  tratteniamo la %.
- **S7 — Gig (Medusa + Stripe Connect)**: il rubinetto grosso. Solo dopo che il
  feed porta domanda e offerta.
- **S8 — Video di prima classe** (OpenCut/ffmpeg) e **boost** a pagamento.

Ordine pensato per **vedere soldi ai primi passi** (SEO+Pro+affiliati) e
costruire i ricavi grossi (ads, gig) man mano che la community cresce.

---

## 8. Verdetto v2

Il "miglior social" resta una **sintesi** — ma ora con la cassa al centro:

> **Feed coinvolgente alla TikTok** (attenzione monetizzata con le ads, motore
> di ranking **rubato da Gorse/Apache-2.0**) **+ portfolio alla Behance** (per
> farsi assumere) **+ marketplace gig alla Fiverr ma nostro** (commissione
> 10–15%, sotto il 20% loro, con Stripe+Medusa) **+ SEO dei template alla
> Canva** (il motore di traffico gratuito). Tutto tenuto insieme dal nostro
> asso: **si crea dentro**, quindi lo stesso utente lo monetizziamo su più
> fronti (ads **e** Pro **e** gig **e** marketplace).

Coinvolgente **e** profittevole, costruito per il 70% su **codice maturo e
permissivo già scritto**. Non "il Canva gratis che spera": "il Canva gratis
che, mentre la gente crea e scrolla, **incassa** da ogni lato — e con
quell'incasso paga i token, la moderazione e la crescita".

E la parte più bella per la premessa di Marco: le prime due leve — **SEO
template + Pro + print affiliato** — **non richiedono di costruire il social**.
Si possono accendere **adesso** per iniziare a far entrare qualcosa mentre il
resto si costruisce.

---

### Fonti
- [Freelance Platform Fee Comparison 2026 (Fiverr 20%, 99designs 15%, buyer fees)](https://bestjobsearchapps.com/articles/en/freelance-platform-fee-comparison-upwork-fiverr-freelancercom-guru-and-more-2026-data)
- [The Freelance Platform Market Share Report 2026 — Jobbers](https://www.jobbers.io/the-freelance-platform-market-share-report-2026-who-really-owns-the-gig-economy/)
- [Gorse — recommender system engine, Apache-2.0 (github.com/gorse-io/gorse)](https://github.com/gorse-io/gorse)
- [Gorse — panoramica self-hosted (medevel)](https://medevel.com/gorse-an-recommender-system-engine/)
- [will-moss/erin — self-hostable TikTok-style feed (riferimento UI)](https://github.com/will-moss/erin)
- [freelance-platform · GitHub Topics (rassegna repo marketplace)](https://github.com/topics/freelance-platform)
- [12 Open-Source Self-hosted Social Network Alternatives (medevel)](https://medevel.com/open-source-solutions-to-build-your-own-social-network/)
- [TikTok Algorithm 2026 — Hootsuite (segnali di ranking)](https://blog.hootsuite.com/tiktok-algorithm/)
</content>
