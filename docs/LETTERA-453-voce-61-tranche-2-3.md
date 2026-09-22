# LETTERA 453 — VOCE 61, TRANCHE 2+3: LA FASE TRIPLA E GLI HOOK AL CONDOTTO
**Ingresso AI · ramo `gemello1/453-ingresso-ai-tranche-2-3` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
La misura 444 (fusa) ha definito dal codice cosa resta della voce 61 dopo la tranche 1 fusa. **Marco ha deciso il 21/9**: il criterio rosso resta in voce 61 come **tranche 3 dichiarata** (non si stacca in voce nuova), e i 7 hook della famiglia B **delegano al condotto** — il client RPC di Hono NON è un secondo trasporto legittimo: passa tutti dal condotto unico.

## COSA C'È OGGI (dalla misura 444, tutti su main)
- **A — fase tripla a fetch grezzo**: `genera-client.tsx` (avvia :631, ritira :652, conserva :750) e `admin-blog-ai.tsx` (:47/:56/:67) — le frasi sono già condivise, il plumbing no.
- **B — i 7 hook di `features/ai/api/*`**: parlano col client RPC di Hono, montati da ai-sidebar, hero-sidebar, properties-panel.
- **C — residui**: `diagram-sidebar.tsx:144` e le due porte musica.
- La tranche 1 (il condotto unico con POST, rifiuti, header quota, telemetria) è fusa e viva.

## COSA DEVI FARE
1. **A — la fase tripla passa dal condotto**: i tre gesti di genera-client (avvia/ritira/conserva) e i tre di admin-blog-ai smettono di parlare a fetch e usano il condotto — stesse frasi, stessa telemetria, stesso header quota degli altri.
2. **B — gli hook delegano al condotto**: i 7 hook di features/ai/api diventano facciate sul condotto (il loro contratto pubblico resta: chi li monta non cambia una riga). ZERO doppio trasporto: se un percorso non è esprimibile col condotto, fermati e dillo — non si allarga il condotto per comodità.
3. **C — i residui**: diagram-sidebar e le due porte musica entrano nel condotto.
4. **La tranche 3 dichiarata**: nel registro della voce 61 la quinta cosa del criterio (l'editor che manda testo libero dell'utente a /api/mcp) resta APERTA e dichiarata come tranche 3 — non è difetto delle tranches fuse, è lavoro non ancora cominciato. Una riga nel registro, non codice.
5. **Prove**: ogni famiglia migrata conserva il suo contratto (le prove esistenti restano verdi senza cambiarle, salvo il mezzo); il contatore delle chiamate fuori dal condotto scende a zero (misuralo prima/dopo e mettilo in ricevuta: è il metro della voce).

## TERRITORIO — puoi toccare SOLO
`genera-client.tsx` · `admin-blog-ai.tsx` · `features/ai/api/*` (i 7 hook) · `diagram-sidebar.tsx` · le due porte musica · il condotto SOLO se una fase ne esercita una capacità già esistente · le prove.

## DIVIETI SPECIFICI
- Il contratto pubblico degli hook non cambia (chi li monta resta intatto).
- Niente nuove capacità nel condotto: se manca qualcosa, arresto, non estensione silenziosa.
- `criteri/` si legge, non si tocca.

## CONDIZIONI DI ARRESTO
- Se il condotto non esprime una delle fasi (ritira, conserva…) senza nuova capacità → fermati con l'elenco: si decide se la capacità entra o la fase resta.

## RICEVUTA
Il contatore chiamate-fuori-condotto prima/dopo (il numero deve arrivare a zero), i contratti conservati (prove verdi), l'elenco dei file per famiglia (A/B/C), la riga della tranche 3 dichiarata.
