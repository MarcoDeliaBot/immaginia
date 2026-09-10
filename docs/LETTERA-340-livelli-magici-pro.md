# LETTERA 340 — Livelli magici: funzione PRO, visibile ma serrata per il Free (voce 306)

Destinatario: **Gemello 1**, in coda dopo la 338 (fusa: la tua UI voce è in produzione).

## Il modello di prodotto deciso da Marco (10/9, vale più di tutto il resto)

**«Livelli magici» e il taglio oggetti sono DUE FUNZIONI DIVERSE, e l'utente deve percepirla così.**

- **FREE**: ha il **taglio oggetto** (seleziona l'oggetto → lo taglia), che esiste già e resta dove sta. **«Livelli magici» la vede nel menu ma NON la può usare**: sopra c'è la **corona/diamante Pro**, e il clic apre l'invito all'upgrade. Deve **rosicare**: vede che esiste, capisce che è un valore diverso dal taglio, non ottiene NESSUN assaggio, NESSUNa versione filigranata, NESSUNa anteprima. Zero chiamate server per chi non ha il Pro.
- **PRO/ULTRA**: «Livelli magici» scompone l'immagine in livelli — gli oggetti ritagliati dal server (SAM 2) + lo **sfondo ricostruito davvero** in natura generativa (FLUX Fill Pro) — in piena risoluzione, dentro quota e tetto. Costo reale: ~0,06 € a scomposizione (una ricostruzione sola, N ritagli: il conto non scala con il numero di oggetti).
- Il precedente «assaggio 512 filigranato per il free» è **ABOLITO** da Marco: il free non assaggia, rosica.

Il precedente che fa da modello: la **corona PSD Pro** del pannello Scarica (voce 290/297) — la funzione si vede, senza `puoAprire` non si usa e il clic apre l'invito all'upgrade.

## Stato reale — misurato da ZCode il 10/9 sul main attuale

- La voce «Livelli magici» **non compare tra le funzioni AI** dell'editor, ma il codice c'è: `src/features/editor/components/magic-layers-sidebar.tsx`, `src/lib/magic-layers.ts`, `src/lib/separa-oggetti.ts`. Il passo 0 scopra PERCHÉ l'entrata è sparita (il Mode `magic` esiste in `ai-sidebar.tsx`).
- La pipeline di oggi è tutta locale e gratis (BiRefNet Lite 512 + Gomma locale) — **rimane per il taglio oggetto**, che è la funzione free.
- La metà generativa mai arrivata è oggi costrubile con ciò che è in main: `ricostruisci.ts`/`outpaint.ts` usano **FLUX Fill Pro** (`fal-ai/flux-pro/v1/fill`) con cancelli completi; `segmenta.ts` usa SAM 2; la lezione della maschera allargata (`matteDilationRadius`, il «fantasma di Giove») è in `magic-layers-sidebar.tsx`.

## Cosa costruisci

1. **Rotta `/api/livelli`** (`src/app/api/[[...route]]/livelli.ts`), copia disciplinata di `voce.ts`: stessi cancelli nello stesso ordine (interruttore → Pro → limite a raffica → quota del mese → tetto globale → chiamata → consumo segnato solo se la chiamata riesce). Corpo: `{ image, mask (data URL), prompt? }` → FLUX Fill Pro ricostruisce lo sfondo senza il soggetto → l'immagine torna nel corpo (stessa disciplina del WAV della 338: niente URL di terzi, tetto di byte → 502).
2. **Quota e tetto**: l'operazione `livelli` in `src/features/ai/quota.ts` (OPERAZIONI_CARE) e il costo stimato 0,06 € in `tetto.ts` (FLUX Fill Pro, famiglia già misurata).
3. **UI — la serratura si vede**: la voce «Livelli magici» torna nel menu AI **con la corona/diamante Pro sopra** (grafica coerente con la corona PSD del pannello Scarica). Per il free: clic → pannello con l'anteprima STATICA di cosa fa (immagine esplicativa, non una chiamata) → invito all'upgrade (`usePaywall`/`triggerPaywall`). Per il Pro: il pannello vero. **Zero chiamate server per chi non ha il Pro.**
4. **La decomposizione Pro**: (a) SAM 2 segmenta i soggetti sulla rotta esistente; (b) la maschera unione di tutti i soggetti, allargata (`matteDilationRadius` — la lezione di Giove), va in FLUX Fill → lo sfondo ricostruito senza sagome; (c) i soggetti ritagliati restano livelli sopra coi pixel originali. Una ricostruzione sola, non una per oggetto.

## Nota di territorio

`text-panel.tsx` e la 338 fusa non si toccano. Le aree 147 e 150 nemmeno. Il meccanismo crediti si RUSA. **Zero migrazioni.** Il taglio oggetto free esistente NON si tocca: è l'altra funzione, quella percepita dal free.

## Non toccare

- `voce.ts`, `ingrandisci.ts`, `vettoriale.ts`, `ricostruisci.ts`, `outpaint.ts`, `segmenta.ts` (solo lettura: sono la disciplina da copiare)
- `quota.ts` e `tetto.ts`: SOLO l'aggiunta dell'operazione `livelli`
- La logica BiRefNet locale (la funzione free del taglio)

## Divieti permanenti

- Mai eseguire tu stesso il merge finale in `main`: apri la Pull Request e fermati.
- Il push del TUO ramo feature è OBBLIGATORIO; è VIETATO push/merge/commit diretto su `main`.
- Mai `git push --force`.
- Mai toccare `criteri/`, `scripts/tabellone-criteri.mjs`, `docs/TABELLONE.md`, `ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`, `scripts/genera-lista.mjs`, `package.json`.

## Condizioni di arresto

- Se FLUX Fill su immagine+maschera non ricostruisce bene sfondi veri di prodotti: fermati, porta 3 confronti onesti prima/dopo su foto reali e proponi il modello alternativo — non cablare casi speciali.
- Se la corona sul menu non ci sta graficamente: fermati con gli screenshot, non improvvisare stili.
- Se `pianoDi`/`puoUsareIlPro` non bastano per il cancello: fermati e dichiaralo (non duplicare la logica dei piani).

## Ricevuta attesa

- Esito del passo 0 (perché l'entrata era sparita dal menu).
- Diff completo.
- La rotta con i cancelli provati come nella 149: 401 senza sessione, 403 senza Pro, quota e rate, consumo segnato una volta sola.
- UNA scomposizione vera su una foto reale di prodotti (la scrivania di Marco: penne, taccuino, PC, mouse): screenshot dei livelli separati e dello sfondo ricostruito senza sagome.
- Il free: screenshot del menu con la corona e dell'invito all'upgrade al clic. Zero chiamate di rete dal client free (lo prova la smoke).
- Gate invariati: tsc 0, lint 0, unit 0 rosse, i18n 0 difetti (chiavi nuove nel gruppo editor + tutti i dizionari).
- Link alla Pull Request aperta.
