# LETTERA 427 — IL PHOTOBOOK ESCE DALL'ARMADIO (voce 136: si monta)
**Editor · ramo `gemello1/427-photobook-si-monta` · base: main fresco**

## PERCHÉ ESISTE QUESTA LETTERA
Due misure lo hanno detto due volte (408 del 16/9, stadio 2 del 17/9): la famiglia photobook è **quasi tutta orfana** —
> tre file su quattro della famiglia NON sono importati da nessuna superficie viva (`PhotobookVista` mai montato; `photobook.ts` e `sovrascritti.ts` vivono solo al suo interno); solo `modello-raccolte.ts` è vivo, ma non linkato dalla navigazione.

La regola scritta nella ricevuta 408: **prima si monta, poi si costruisce**. Marco ha deciso il 18/9: **sì, monta — foto + vista + navigazione.**

## COSA DEVI FARE
1. **PASSO 0 (rimisura fresca)**: rimappa la catena orfana su main di oggi (chi importa chi, chi è raggiungibile da dove) — la ricevuta 408 è la base di partenza, il main è cambiato: misuri, non copi.
2. **La foto entra**: il percorso con cui un utente mette le proprie foto nella raccolta photobook (il modello `modello-raccolte.ts` è vivo: da lì parte il collegamento alle foto del progetto, con le regole già scritte — ordine deterministico, i gesti dell'utente sopra).
3. **La vista si monta**: `PhotobookVista` viene montata in UNA superficie vera raggiungibile (proponi: la scheda raccolte del progetto, dove il modello già vive) con il percorso minimo: progetto → raccolta → vista photobook. Criterio di fine: la vista è raggiungibile con TRE clic dalla home dell'editor, senza URL a mano.
4. **La navigazione la dichiara**: la voce di menu/link dove la vista si raggiunge (dove sta l'ingresso raccolte oggi: misura e segui la casa, non inventi un menu nuovo).
5. **Il collaudo di montaggio**: con il banco `DB_LOCALE_FINTO` + build di produzione (il rito del collaudo 120), fotografia del percorso completo: crea raccolta → metti foto → apri la vista → pagina si regge vuota (zero foto: niente bianco, il fallback che la 136 già scrive).
6. **Chiavi i18n nuove** (se serve una etichetta d'ingresso): ×36, traduzioni vere.

## TERRITORIO — puoi toccare SOLO
Il punto di montaggio (la superficie raccolte esistente) · il componente d'ingresso nuovo se serve · la navigazione (la voce che linka) · le chiavi i18n nuove · le prove/collaudo di montaggio.

## DIVIETI SPECIFICI
- **Zero funzioni nuove del photobook**: niente stili, niente esportazione, niente stampa — la 136 stadio 2 c'è, il resto viene DOPO che il montaggio è collaudato.
- Non riscrivere `PhotobookVista`: si monta com'è; se è montabile solo riscrivendola, è un arresto.
- Zero migrazioni: i dati della raccolta esistono già.

## CONDIZIONI DI ARRESTO
- Se `PhotobookVista` dipende da dati che nessuna superficie produce oggi (uno schema che nessuno scrive) → fermati con la lista esatta dei buchi: si decide se montare col minimo vitale o prima costruire il produttore.

## RICEVUTA
La rimisura PASSO 0 (catena viva/orfana di oggi), il percorso a tre clic fotografato, l'esito del collaudo sul banco, la lista di ciò che resta volutamente fuori.
