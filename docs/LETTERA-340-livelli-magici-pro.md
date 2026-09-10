# LETTERA 340 — Livelli magici: torna nel menu e diventa generativa per Pro/Ultra (voce 306)

Destinatario: **Gemello 1**, in coda dopo la 338 (fusa: la tua UI voce è in produzione).

## Stato reale — misurato da ZCode il 10/9 sul main attuale

- La voce «Livelli magici» **non compare tra le funzioni AI** dell'editor, ma il
  codice c'è: `src/features/editor/components/magic-layers-sidebar.tsx`,
  `src/lib/magic-layers.ts`, `src/lib/separa-oggetti.ts`,
  `src/features/editor/utils/fal-image-layers.ts`. Il passo 0 scopra PERCHÉ
  l'entrata è sparita dal menu (il Mode `magic` esiste in
  `ai-sidebar.tsx`).
- La pipeline di oggi è tutta LOCALE e GRATIS: scontorno BiRefNet Lite 512 nel
  browser (`removeBackground` in `src/lib/remove-bg.ts`) + sfondo
  «ricostruito» con la Gomma locale (`inpaintMasked` in `src/lib/inpaint.ts`).
  **Verdetto di Marco: fa schifo — lo sfondo non si ricostruisce e i prodotti
  tagliati non vengono rifiniti.** È un tetto strutturale: la Gomma locale non
  è generativa.
- La metà generativa della pipeline decisa il 30/8 (GSAM2→Qwen) non è mai
  arrivata. Ma oggi tutto il necessario è in main: `ricostruisci.ts` e
  `outpaint.ts` usano **FLUX Fill Pro** (`fal-ai/flux-pro/v1/fill`) con
  cancelli completi; `segmenta.ts` usa SAM 2; il lezione della maschera
  allargata («il fantasma di Giove», 27/7) è scritta in
  `magic-layers-sidebar.tsx` (`matteDilationRadius`).

## Il modello di prodotto deciso da Marco (10/9) — NON si discute, si esegue

**FREE** (zero costi server):
- La voce torna nel menu AI; il taglio funziona come oggi (BiRefNet locale):
  livello **Soggetto** + la **foto originale** come sfondo.
- Il pulsante **«Sfondo ricostruito»** mostra la corona Pro: lo si può premere
  **UNA sola volta per account** → si ottiene la ricostruzione generativa VERA
  ma **a risoluzione ridotta (lato massimo 512 px) e CON la filigrana**
  (riusa il meccanismo filigrana della demo). È l'assaggio: vede la qualità
  sul suo lavoro, non la scarica pulita.
- Dalla seconda volta: solo la corona e l'invito a passare a Pro
  (`usePaywall`/`triggerPaywall`, il percorso di casa).

**PRO/ULTRA**: la scomposizione completa — scontorno server + sfondo
ricostruito generativo **in piena risoluzione, senza filigrana, quante volte
vogliono** dentro quota e tetto.

## Cosa costruisci

1. **Rotta `/api/livelli`** (`src/app/api/[[...route]]/livelli.ts`), copia
   disciplinata di `voce.ts`: stessi cancelli nello stesso ordine
   (interruttore → Pro → limite a raffica → quota del mese → tetto globale →
   chiamata → consumo segnato solo se la chiamata riesce). Corpo:
   `{ image, mask (data URL), prompt? }` → FLUX Fill Pro ricostruisce lo
   sfondo senza il soggetto → l'immagine torna nel corpo (stessa disciplina
   del WAV: niente URL di terzi). Oltre un tetto di byte → 502.
   **La variante «assaggio free»**: stesso endpoint con un flag, oppure una
   seconda rotta `/api/livelli-assaggio` — sceglie tu e dichiarala: la
   differenza è che l'assaggio (a) richiede solo autenticazione, non il Pro,
   (b) scala l'immagine a lato massimo 512 PRIMA della chiamata (costo ~1-2
   centesimi), (c) applica la filigrana al risultato, (d) è garantito UNA
   volta per account: il «una sola» si verifica sul **registro dei consumi**
   esistente (`consumo_ai`/console Admin: se l'utente ha già una riga di
   consumo per questa operazione, rifiuto 409 `assaggio-gia-usato`) — ZERO
   migrazioni, zero tabelle nuove.
2. **Quota e tetto**: la nuova operazione `livelli` in
   `src/features/ai/quota.ts` (OPERAZIONI_CARE) e il costo stimato 0,06 € in
   `tetto.ts` (FLUX Fill Pro, la famiglia già misurata). L'assaggio free
   consuma la stessa operazione (così il registro dei consumi fa da memoria
   del «una sola») ma con costo segnato ridotto? NO: segna il costo VERO
   (0,015 € circa a 512 px) — la cassa di Marco deve vedere il costo reale
   dell'assaggio.
3. **UI (`magic-layers-sidebar.tsx`)**: l'entrata torna nel menu AI; il
   pannello distingue i due modi — Free: taglio + foto originale come sfondo +
   il pulsante «Sfondo ricostruito» con corona/assaggio; Pro/Ultra:
   ricostruzione piena. Il messaggio d'errore per l'assaggio usato arriva con
   le parole giuste (stessa cura della 338: i rifiuti del server non diventano
   «errore generico»).
4. **Sfondo ricostruito DAVVERO**: la maschera del soggetto allargata
   (`matteDilationRadius` — la lezione di Giove) va in FLUX Fill come area da
   ricostruire, col prompt descrittivo della scena se il pannello lo offre
   (facoltativo).

## Nota di territorio

`text-panel.tsx` e la 338 sono fusa e non si tocca. Le aree 147 (ingrandisci)
e 150 (vettoriale) nemmeno. Il meccanismo crediti si RUSA — nessun secondo
sistema di consumo. Zero migrazioni: il «una sola volta» vive nel registro
consumi esistente.

## Non toccare

- `voce.ts`, `ingrandisci.ts`, `vettoriale.ts`, `ricostruisci.ts`,
  `outpaint.ts`, `segmenta.ts` (solo lettura: sono la disciplina da copiare)
- `quota.ts` e `tetto.ts`: SOLO l'aggiunta dell'operazione `livelli`
- La logica BiRefNet locale esistente (il Free la mantiene)

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se il «una sola volta» non è realizzabile senza migrazione: fermati e
  proponi il piano alternativo — NON inventare una tabella.
- Se FLUX Fill su immagine+maschera non ricostruisce bene gli sfondi veri
  (foto di prodotti reali, non poster): fermti, porta 3 confronti onesti prima
  e dopo, e proponi il modello alternativo — non cablare casi speciali.
- Se il meccanismo filigrana della demo non è riutilizzabile: consegna senza
  filigrana SOLO se la riduzione a 512 px resta, e dichiara il rischio.

## Ricevuta attesa

- Esito del passo 0 (perché l'entrata era sparita dal menu).
- Diff completo.
- Le rotte con i cancelli, provate come nella 149: 401 senza sessione, 403
  senza Pro, l'assaggio rifiutato la seconda volta (409), consumo segnato una
  volta sola.
- TRE scomposizioni vere su foto reali (una con più oggetti sovrapposti):
  screenshot dei livelli separati, l'assaggio 512 con filigrana, la
  ricostruzione Pro in piena risoluzione.
- Gate invariati: tsc 0, lint 0, unit 0 rosse, i18n 0 difetti (le chiavi
  nuove in en-video/en-editor + tutti i dizionari).
- Link alla Pull Request aperta.
