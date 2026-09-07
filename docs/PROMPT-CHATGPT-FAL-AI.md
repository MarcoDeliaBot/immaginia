# INCARICO — Collegare fal.ai a Immaginia: le voci 250 e 254

## CHI SEI E COSA FAI

Sei ChatGPT con accesso al terminale e al filesystem. Lavori nel repo
Immaginia (Next.js + TypeScript). Crei un ramo nuovo da `origin/main`:
`chatgpt/fal-ai-250-254`. Ricevuta = commit spinti su GitHub.
**Non fondere su main.**

## PREREQUISITO — la chiave fal.ai

Marco ha già il conto fal.ai con crediti ($62.76). La chiave API si trova su
fal.ai → Settings → API Keys. **Chiedi a Marco di incollarti la chiave**, poi:

- Aggiungi `FAL_KEY=<la chiave>` nel file `.env.local` (già gitignored)
- Aggiungi `FAL_KEY` in `.env.example` come placeholder vuoto

## COSA COSTRUISCI — il ponte fra Immaginia e fal.ai

### 1 · Il client fal (nuovo file: `src/lib/server/fal-client.ts`)

Un modulo sottile che incapsula le chiamate a fal.ai:

```typescript
// Usa la FAL_KEY da process.env — mai hardcoded, mai nel client
// Ogni funzione accetta i parametri tipizzati e restituisce il risultato tipizzato
// Errori di fal.ai → errore pulito con messaggio leggibile
```

Usa il pattern esistente del repo per le chiamate HTTP server-side (guarda
come fa `src/lib/server/notifica-note.ts` o qualunque modulo che chiama API
esterne — stesso stile, stesso error handling).

### 2 · Voce 254 — Espandi immagine (outpainting)

Modello fal.ai: `fal-ai/flux-pro/v1/fill` (FLUX.1 Fill — il disegno
`docs/OUTPAINTING-SCELTA.md` lo aveva già selezionato).

- Rotta server: `src/app/api/[[...route]]/outpaint.ts`
- Input: l'immagine (base64 o URL) + la direzione di espansione (sinistra,
  destra, alto, basso) + quanti pixel
- Chiamata a fal.ai → ricevi l'immagine espansa → restituisci URL temporaneo
- Il client mette l'immagine espansa sulla tela
- L'utente free vede il bottone ma riceve il messaggio Pro (come per PSD)

### 3 · Voce 250 — Livelli Magici V2

Modello fal.ai: cerca su fal.ai un modello di **segmentazione** che separi
un'immagine in oggetti/livelli (es. `fal-ai/gsam2` o simile — cerca
"segment" o "layer" o "sam" su fal.ai/models).

- Rotta server: `src/app/api/[[...route]]/segmenta.ts`
- Input: l'immagine
- Output: le maschere separate (ogni oggetto = una maschera)
- Il client mette ogni pezzo come oggetto modificabile separato sulla tela

## LE PROVE

Per ogni rotta nuova: una prova unitaria con il server fal.ai fintato (mock
della fetch) che verifica:
- la richiesta è formata bene
- la risposta viene parsata correttamente
- l'errore di fal.ai produce un messaggio leggibile
- l'utente free riceve 403 sull'outpaint (già gestito dal piano gate esistente)

## I CANCELLI

```
npm run typecheck && npm run lint
npm run test:unit        # senza rossi nuovi
npm run test:e2e-orphans # le tue prove citate
npm run test:budgets     # le rotte nuove pesano
npm run test:roadmap-consistency
```

## VIETATO

- Registri (ROADMAP, STATO, DOVE-SIAMO, lavori-testi, check-roadmap): scritti da ZCode
- Fondere o spingere su main
- Chiavi API hardcoded nel codice: SOLO da variabili ambiente
- Toccare voci che non sono le tue (250 e 254)
- Alzare tetti di peso o heap

## LA RICEVUTA (a Marco, verbatim)

Hash del ramo spinto · i gate col loro numero · uno screenshot dell'outpaint
che funziona · il costo stimato per chiamata fal.ai (lo vedi dal pricing del
modello sulla loro pagina). Consegna il ramo: fonde ZCode.
