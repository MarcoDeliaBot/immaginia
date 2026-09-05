# PROPOSTA 186 — «I modelli nascono davvero ogni giorno»: misura e proposta (voce 33)

**Misurata**: 5/9/2026, base `origin/main`@`1f3daf37`, esecutore Gemello 2 (glm 5.3). **Zero codice toccato**: il deliverable è questo documento.

**Verdetto in una riga**: la cadenza è **MANUALE e a raffica** — 28 modelli
incorporati + 60 di griglia seminati + 5 nati nel database, tutti entrati in
6-7 raffiche di lettere in 49 giorni (con un buco misurato di 22 giorni), zero
generazione automatica in produzione; per rendere la frase vera senza fingere
la via corta è un **catalogo buffer pubblicato 1 al giorno da un cron** (lo
schema c'è già), la via lunga è la fabbrica n8n della voce 9 con un costo AI
trascurabile in euro e l'UNICO costo vero: la qualità, che nessun modello
automatico sa garantire da solo.

## 1 · Misura

### Quanti modelli ci sono oggi (misurato nel codice, non nel DB di produzione)

| fonte | numero | dove |
| --- | ---: | --- |
| Modelli incorporati (JSON nel repo) | **28** | `src/features/editor/data/builtin-templates.ts` — 28 voci nell'array (`23` con prefisso `builtin-` + i 5 della voce 227: bellezza/eventi/immobili/ristorazione/saldi) |
| Griglia mercato | **60** | seminati nel DB da `src/lib/server/templates-semina.ts:151-154` (INSERT `ON CONFLICT DO NOTHING`), miniature RENDER VERE in `public/templates/griglia/` (voce 261, 60 rese / 0 problemi) |
| Nati nel database, poi entrati nel repo | **5** | commit 26/8 «i cinque modelli nati nel database entrano nel repo, con gli id di produzione» |
| Asset/miniature in `public/templates/` | 116 file | `git ls-tree` (incluse le 22 miniature rese nell'editor vero, voce 191) |

Su /modelli il catalogo legge builtin + DB (`catalog.ts`, campo `source: "builtin" | "db"`), con le date dei soli template DB — i built-in «non ce l'hanno» per dichiarazione (`catalog.ts`, campo `updatedAt`).

### Con quale cadenza sono arrivati finora (git, `--diff-filter=A`)

| data | evento | Δ |
| --- | --- | --- |
| 17/7 | sprint iniziale (built-in professionali) + 4 importati da Davronov (Apache-2.0) | prima raffica |
| 8/8 | voce 33: 4 modelli costruiti nell'editor vero (da 10 a 14) — **dopo 22 giorni di ferma**, misurato e dichiarato in DOVE-SIAMO §33 | 22 giorni |
| 16/8 | voce 15: 3 hero a livelli | 8 giorni |
| 26/8 | 3 ristorazione + 5 nati nel DB entrano nel repo + 22 miniature (voce 191) | 10 giorni |
| 31/8–1/9 | voce 261: 60 della griglia (semina + render) | ~5 giorni |
| 4/9 | voce 56/137: 3 griglie stampabili da generatore deterministico `genera-griglie.mjs` | ~4 giorni |

**Verdetto: manuale, lettera per lettera.** Ogni raffica corrisponde a un
incarico; fra le raffiche il catalogo sta fermo, e la ferma da 22 giorni è già
stata misurata e verbalizzata dalla voce 33. Nessun meccanismo schedulato
genera modelli: i due cron esistenti (`/api/cron/cestino`, `/api/cron/storage`)
non toccano template. Le PORTE di automazione esistono e sono chiuse a chiave —
ma non hanno mai lavorato: `POST /api/templates/ingest` è aperta dal 22/7
(`templates.ts`) e «in dodici giorni non ci è passato niente» (nota del 4/8 in
`n8n-payload.ts`); il workflow n8n della voce 9 è pronto nella **PR #8 mai
unita** e gira sulla macchina di Marco; la porta MCP `POST /projects` (50/ora
per token) crea progetti, non pubblica modelli.

### La promessa, precisa

«Decine, e ne nascono ogni giorno» sta su `/immaginia-vs-canva` (riga 185 e
299-301), NON sulla home. Marco ha deciso il 4/8 che la frase resta: è un
impegno legato alla voce 9, non una bugia da correggere. La voce 33 l'ha resa
**misurabile**: `src/features/templates/freschezza.ts` — «mantenuta» fino a 2
giorni senza nascite (`GIORNI_PROMESSA = 2`), «in-ritardo» oltre, «ferma» da 14
(`GIORNI_FERMA = 14`), mostrata in Admin (`admin-templates-section.tsx:298`,
testid `modelli-freschezza`). Oggi il giudizio su di essa si basa sulle date DB
dei soli template con `updatedAt`.

## 2 · Proposta: cosa renderebbe «ogni giorno» credibile, senza fingere

### ⛔ Le due frodi da non fare (dichiarate perché sono la tentazione baratta)

1. **Toccare le date.** Un cron che «rinfresca» `updatedAt` delle righe
   esistenti renderebbe verde la `freschezza` senza far nascere niente: è la
   versione al computer della frase gonfiata. Se un giorno la freschezza si
   basasse anche sui built-in, varrebbe lo stesso divieto.
2. **Contare due volte.** I 60 della griglia sono già entrati in vetrina il
   31/8: ripubblicarli a uno al giorno «come nuovi» inventa nascite. Un modello
   torna «nuovo» solo se è diverso (varietà vera, vedi C).

### A · Catalogo buffer + cron di pubblicazione (la via corta, senza AI)

La voce 261 ha dimostrato che in UN giorno si possono costruire, rendere e
seminare **60** modelli veri. La fabbrica al contrario: un lavoro MANUALE
mensile (o per lotti) costruisce un buffer di 30-60 modelli verificati e li
semina nel DB con un flag `in-attesa`; un cron giornaliero (stesso schema dei
cron esistenti: voce in `vercel.json` + `CRON_SECRET` bearer, fallire chiusi)
**pubblica 1 modello al giorno** dal buffer, e la `freschezza` misura date
vere di nascita in vetrina.

- Cosa c'è già: la porta di semina idempotente (`templates-semina.ts`), i
  render reali delle miniature (`renders-griglia-mercato.mjs`), il pattern cron
  sicuro (`cestino/route.ts`), la misura della promessa (`freschezza.ts`).
- Cosa manca: il flag di stato (una colonna o una convenzione sugli id), il
  cron di esposizione (~una rotta di 40 righe), e soprattutto il LAVORO di
  costruzione del buffer: 30-60 modelli/mese è 1-2 incarichi al mese di
  questo tipo — il costo è tempo umano, non euro.
- Onestà: la frase resta vera se «nasce» = «appare per la prima volta in
  vetrina». Con buffer in esaurimento, l'Admin mostra «ferma» comunque — il
  cron non sa mentire per costruzione.

### B · La fabbrica n8n della voce 9 (la via promessa, con AI)

La PR #8 va unita e il workflow passa davvero da `n8n-payload.ts`. Ma oggi
quel modulo produce **UN** template: «un fondo colorato e due scritte» — la
giuntura, non la qualità (dichiarato nel file stesso: la qualità è la voce
15). Per sostenere «ogni giorno» con qualità serve che il workflow componga
fabric JSON da **schemi parametrici verificati** (stagione/colore/lingua/locale
su scheletri che si sanno aprire), eventualmente con un LLM che riempie i
campi testuali.

- Costo AI (stima onesta, 1 modello/giorno): composizione testi e parametri
  via LLM ≈ 1-5k token/modello → **pochi centesimi al giorno, ~1 €/mese**;
  miniature NON servono generate da AI: il canone del progetto è il RENDER
  VERO nell'editor (voce 261), che costa CPU, non API.
- Il costo vero è la **verifica**: «un modello che non si apre è peggio di un
  modello che non c'è» (voce 33). Ogni nascita automatica deve passare il giro
  che la 261 ha già scriptato (loadJson nell'editor vero + render miniatura +
  `ON CONFLICT`), altrimenti il cron immette spazzatura in vetrina a ritmo
  giornaliero.

### C · Generatori parametrici deterministici (la via già provata, senza AI)

`genera-griglie.mjs` (voce 56: stesso input → stessi byte, provato) e
`renders-griglia-mercato.mjs` (60 rese vere) sono la prova che uno SCRIPT può
coniare modelli reali a migliaia. Una famiglia di ricette parametriche
(calendari, volantini stagionali, listini per categoria di mercato) con
variazioni vere — non il cambio di una tinta — può alimentare il cron della
proposta A con zero costi AI. Rischio dichiarato: la ripetizione si vede; le
collezioni vanno etichettate per ciò che sono («griglia mercato: ristorazione»
non finge di essere arte nuova).

### Raccomandazione

**A subito (lotti mensili + cron da 1/giorno), C come motore del buffer,
B quando la voce 15 dice che la qualità è pronta.** Con A+C la frase
«ne nascono ogni giorno» diventa misurabilmente vera entro il primo buffer
(30-60 modelli ≈ 1-2 incarichi), senza AI e senza toccare le date; la
`freschezza` resta il giudice, e se il lavoro umano si ferma, la pagina lo
dice — che è l'unica differenza fra una promessa e una bugia.
