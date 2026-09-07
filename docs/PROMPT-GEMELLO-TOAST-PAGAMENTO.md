# INCARICO — Toast di notifica sullo stato del pagamento

> Marco vuole che il cliente **sa sempre** in che stato è il suo abbonamento,
> senza dover andare a cercarlo. Il Toast lo dice: quando il pagamento fallisce,
> quando è in ritardo, quando è scaduto. Ramo nuovo da `origin/main`:
> `gemello/toast-pagamento`. Ricevuta = commit spinti. Non fondere su main.

## COSA COSTRUISCI

Un componente piccolo che, **al login e a ogni cambiamento di stato**, mostra
un Toast con il messaggio giusto per lo stato dell'abbonamento del cliente.

| Stato | Toast | Colore |
|---|---|---|
| 🟢 Attivo | Nessun Toast (silenzio = tutto ok) | — |
| 🟡 In ritardo | «Il pagamento non è andato a buon fine — aggiorna la carta per continuare» | Giallo/attenzione |
| 🔴 Scaduto | «Il tuo piano è scaduto — rinnova per sbloccare l'export e le funzioni Pro» | Rosso/urgente |

## GLI ANCORAGGI (già esistenti — non reinventare niente)

- **Lo stato dell'abbonamento esiste già**: `use-paywall.ts` restituisce
  `stato` (`"attivo"` / `"in-ritardo"` / `"scaduto"`) — è la fonte che il
  server aggiorna. NON ricalcolare lo stato nel client.
- **Il Toast esiste già**: l'editor usa un sistema di toast (cerca come fa
  `toast.loading/success/error` nel repo — è la libreria già installata).
- **La durata della tolleranza esiste già**: `GIORNI_TOLLERANZA = 3` in
  `src/features/subscriptions/lib.ts` — il server la calcola, il client la
  legge dallo stato.

## COSA FAI ESATTAMENTE

1. Un componente `ToastPagamento` che si monta nell'editor (o nella navbar —
   decidi tu dove è meno invadente) e mostra il Toast giusto allo stato giusto.
2. Il Toast appare UNA VOLTA per sessione (non ogni 10 secondi — il cliente
   non deve essere martellato). Se lo chiude, sparisce per la sessione.
3. Il Toast NON blocca l'editor: è informazione, non cancello. Il cancello
   vero è il server che già blocca le rotte.
4. i18n ×37: i messaggi del Toast in tutte le lingue, traduzioni vere.

## LE PROVE

1. Unitarie: lo stato "in-ritardo" produce il Toast giallo; lo stato
   "scaduto" produce il Toast rosso; lo stato "attivo" NON produce niente.
2. Il Toast appare UNA volta per sessione: se lo chiudo e cambio pagina, non
   riappare (senza refresh).
3. Se il piano cambia (da scaduto a attivo), il Toast sparisce e non torna.

## I CANCELLI

```
npm run typecheck && npm run lint && npm run test:i18n
npm run test:unit        # senza rossi nuovi
npm run test:budgets     # il Toast è leggero: misura e riporta
npm run test:roadmap-consistency
```

## VIETATO

- Registri (ROADMAP, STATO, DOVE-SIAMO, lavori-testi, check-roadmap)
- Toccare voci che non sono le tue
- Alzare tetti di peso o heap
- Toccare `subscriptions.ts` o `abbonamento.ts` — il server è già giusto
- Mettere la chiave fal.ai o qualunque credenziale nel codice

## LA RICEVUTA (a Marco, verbatim)

Hash del ramo spinto · i gate col numero · uno screenshot del Toast nello
stato "in-ritardo" · la conferma che lo stato "attivo" non produce nessun
Toast.
