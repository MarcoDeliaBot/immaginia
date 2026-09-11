# LETTERA 252 — ARRESTO: la voce 258 è già consegnata (3b278c3d5, 686013d24, 316595f0f) / il registro è indietro

## IN BREVE (per Marco)
- **Il registro dice** `NON INIZIATA` (ROADMAP.md:1142). **I file dicono**: i cinque template della 233
  hanno tutti una foto dall'8/9, con miniature rifatte e prova e2e propria.
- **Generazioni usate**: 6 su 50 (contatore `scripts/foto-258-uso.json`), 171 rifiuti della quota anonima.
- **Due dei cinque riusano una foto**: nessuna generazione «propria» per il volantino e il menu A4.
- **Residuo vero**: 2 foto proprie quando la quota riapre (1 commit), e la riga del registro.
- **Nessuna lettera di costruzione**: rifarebbe il fatto.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. Autorizzazione di
> Marco del 29/8 (tetto 50 generazioni, opzione 3: lo Space ufficiale, niente chiavi nuove).

## 1. La misura che lo dimostra

| cosa | dove | misura |
|---|---|---|
| lo script | `scripts/foto-template-258.mjs` (344 righe) | `TETTO = 50` (:37), contatore persistente, azioni `genera / completa / ritenta / applica / report`; manifesto **5 slot × 4 candidate = 20** (le «~20 foto» della riga sono le candidate, non venti template) |
| il contatore | `scripts/foto-258-uso.json` | `"usate": 6`; 6 voci con `slot` (riuscite), **171** con `errore` («flusso senza file: null» = quota anonima chiusa); `scelte.verificataIl: 2026-09-08` |
| le foto | `public/templates/foto/` | generate: `storia-saldi-40-a/b/c.jpg` (30/8), `slide-pitch-16-9-a.jpg`, `copertina-podcast-a.jpg` (8/9) |
| le scelte | stesso json, blocco `scelte` | storia-saldi-40 → propria; slide-pitch-16-9 → propria; copertina-podcast → propria; **volantino-grande-apertura → riuso `storia-saldi-40-b.jpg`**; **menu-del-giorno-a4 → riuso `spaghetti-pomodoro.jpg`** («foto di Marco dalla voce 227, nessuna nuova generazione») |
| i template | `src/features/editor/data/templates/<slug>.json` | i 5 portano un `image` con `objectId obj_foto258-<slug>`, `src /templates/foto/…` (file tutti presenti), `clipPath` assoluto (pattern 227) |
| le miniature | commit `316595f0f` (8/9) | `public/templates/{copertina-podcast,menu-del-giorno-a4,slide-pitch-16-9,storia-saldi-40,volantino-grande-apertura}.jpg` riscritte (Bin) |
| la semina | `src/lib/server/templates-semina.ts:66-111` | `FOTO_258`: upgrade del json in DB solo se la riga è byte-identica alla 233 (impronte), `fotoSaltate` per chi diverge |
| la prova | `e2e/test-foto-template-258.mjs` (152 righe), `package.json:43` `test:foto-template-258` | per i 5: una foto sola, src nostro, HTTP 200, `<img>` decodificata, sotto i testi, round-trip salva/riapri |
| la storia | `git log -- scripts/foto-template-258.mjs …` | `3b278c3d5` 30/8 prima pietra · `686013d24` 30/8 prima foto (3/50) · `5949a376b` 30/8 sonda a 15' · `ea95b7bd4` 8/9 attese vere · `316595f0f` 8/9 foto dei cinque |
| fuori voce | `data/templates/*.json` con `image = 0` | 22 template piatti senza immagine (19 senza le 3 griglie stampabili): **la riga 258 li esclude** («per i template piatti della voce 233» = i cinque) |

Non misurato: l'esito dell'e2e 258 sul box (serve il dev server); se la quota anonima dello Space è
aperta oggi (171 rifiuti dicono che si chiude dopo ~3 successi per giro).

## 2. Cosa resterebbe (per GLM cervello, non una lettera)
1. **Due foto proprie** (44/50 disponibili): `node scripts/foto-template-258.mjs completa` genera solo gli
   slot senza file (`volantino-grande-apertura-a.jpg`, `menu-del-giorno-a4-a.jpg`); si guardano a occhio
   (niente testo/volti/loghi), si scrivono in `SCELTE` (:128), `applica`, miniature dei 2 (`riparaMiniatureSeed`
   via `POST /api/templates/ripara-miniature-seed`, templates.ts:197), e2e 258 verde. Un commit, chiunque.
   Al primo rifiuto della quota ci si ferma: il contatore lo registra da solo.
2. **La riga 258 del registro**: da «NON INIZIATA» a «consegnata l'8/9: 5/5, di cui 2 riusi; 6/50».
3. **Foto per i 19 template piatti senza immagine**: è una voce nuova con un tetto nuovo di Marco, non
   un residuo della 258.
