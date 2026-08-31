# PROMPT — VOCE 261: Catalogo template a categorie di mercato, generato a griglia (Gemello 2, finita la 275 + debito)

> Da Marco il 29/8. Oggi il catalogo ha i 25 built-in + i template degli utenti;
> mancano le CATEGORIE DI MERCATO (ristorazione, palestra, immobiliare…). La
> voce nel registro ha già le decisioni: generatore a griglia puro, ~60 template
> nuovi in ~12 categorie, combinazioni fisse curate, semina idempotente,
> miniature vere. Ramo nuovo da `origin/main`: `gemello2/261-griglia-mercato`.
> Commit pushati a ogni tranche (Regola 23). MAI fondere su main.

## L'architettura decisa nel registro (non riaprirla)

**Generatore PURO** `griglia-mercato.ts` in `src/lib/` (nessun accesso a disco,
nessuna data: stesso ingresso → stessa uscita, così si prova come le altre
funzioni pure di casa):

```
categoria × layout × coppia tipografica × palette × archetipo × slot foto  →  template JSON
```

- **~12 categorie di mercato** curate a mano (ristorazione/pizzeria, palestra e
  sport, immobiliare, bellezza, eventi e matrimoni, negozi e promozioni,
  servizi professionali, musica e concerti, educazione, salute, viaggi,
  volontariato e no-profit — giudica tu l'elenco finale con ≥4 template ciascuna,
  target ~60 in tutto).
- **Combinazioni FISSE curate** (una tabella dichiarata nel modulo): la griglia
  NON estrae a caso — ogni template è una combinazione scelta e scritta, così
  due generazioni danno lo stesso catalogo e la curatela resta responsabile.
- **Slot foto SENZA foto**: le foto vere arrivano dalla voce 258 (oggi bloccata
  sulla quota ZeroGPU — NON aspettarla). Ogni slot foto si riempie col
  segnaposto già onesto dell'editor (riempimento/gradiente della palette con
  l'etichetta del suo ruolo: «foto copertina», «foto piatto», «foto stanza»).
  Quando la 258 sblocca, le foto vere cadono negli slot senza toccare il
  generatore: scrivi il contratto dello slot per questo.

## Gli ancoraggi (verificali prima di fidarti)

- **La semina idempotente è già legge**: `src/app/api/[[...route]]/templates.ts`
  (`.post("/seed-builtins")`, attorno alla riga 186) e il contratto della voce
  233: DO NOTHING nel project, nessun DO UPDATE del json, guardia d'impronta
  (vedi le prove di `template-192-ripenza`). I nuovi template entrano con lo
  STESSO meccanismo, marcati con la loro categoria di mercato.
- **Il JSON template e la sua apertura**: meccanismo della voce 192 (il json
  resta locale fino all'apertura, `resolveJson` passa per la rotta; la
  miniatura è un file servito). I tuoi template generati seguono la stessa
  strada: json nel pacchetto di semina, miniatura resa.
- **Le miniature si rendono con l'editor, come i built-in**: il banco è
  `ripara-miniature-seed` (voce 191) — ogni miniatura generata deve passare la
  stessa legge (`src/lib/miniatura.ts`).
- **Le coppie tipografiche esistono già**: sono gli stili «coppia» dell'Admin
  (voce 264, `forma.tipo === "coppia"` con `previewCss`) — il generatore li
  CITA per id, non li duplica. Se un id sparisce dal catalogo stili, la
  combinazione che lo cita deve degradare con un ripiego dichiarato, non
  rompersi.
- **Le palette**: riusa le palette del Brand Kit (cerca come
  `smoke-brand-template.mjs` le raggiunge). Stessa regola: cita, non duplicare.

## Le prove (prima rosse, poi verdi)

1. **Griglia pura**: ogni combinazione dichiarata produce un JSON valido che
   l'editor apre; due generazioni sono byte-identici; la stessa coppia/palette
   citata in due template resta una sola fonte di verità.
2. **Semina idempotente**: seminare due volte NON duplica (stessa legge della
   233, stessa forma di prova).
3. **Anteprime vere**: e2e che apre il catalogo, filtra per una categoria di
   mercato, conta ≥4 template, ne apre uno, verifica il contenuto (titolo
   nella coppia giusta, slot foto col segnaposto etichettato), salva e riapre.
4. **Banco miniature**: nessuna miniatura rotta sulle nuove categorie (il
   conteggio «servabili» del banco sale del numero giusto, 0 rotte).
5. **Peso invariato** (criterio del registro): il catalogo cresce di DATI
   seminati, non di bundle — `npm run test:budgets` verde, numeri nel commit.

## Cosa NON toccare

- La voce 258 (foto vere): il tuo contratto la aspetta, non la imita.
- `ROADMAP.md`, STATO, DOVE-SIAMO, lo script di coerenza: ricevuta di consegna
  la scrive ZCode alla fusione.
- Gli 8 test rossi pre-esistenti e qualunque gate: niente indebolimenti.

## Cancelli finali

```
npm run typecheck && npm run lint
npm run test:i18n                # se aggiungi etichette visibili (×37, traduzioni vere)
npm run test:unit && npm run test:budgets
node e2e/run.mjs <la tua prova nuova>
node e2e/run.mjs e2e/smoke-template-192.mjs   # la 192 resta verde
```
Ricevuta a Marco: hash dei commit, esito dei gate verbatim, e il conteggio
(categorie, template, ≥4 per categoria sì/no).
