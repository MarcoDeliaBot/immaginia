# PROPOSTA 184 — Formati personalizzati in centimetri: il DPI è l'unica decisione

> Incarico 184 · voce **288** del registro (formati personalizzati in cm,
> «ferma su una decisione») · misurato su `origin/main`@`1f3daf37` del 5/9.
> **Zero codice**, nessun file sotto `src/` toccato. `unita-misura.ts` NON si
> tocca: la lettera lo vieta e la misura spiega perché avrebbe ragione comunque.
>
> Nota d'ancoraggio: «288» in `ROADMAP.md` identifica un'altra voce (le
> chiavi doppie, tavola PRESE — stesso numero, voce diversa, come già per
> 120/122); la riga della voce formati-cm non è stata ritrovata né in
> `ROADMAP.md` né in `docs/DOVE-SIAMO.md`. La lettera è la fonte del
> riferimento; le misure qui sotto sono tutte su file.

## 1 · MISURA — dove l'utente tocca i centimetri oggi

### 1.1 Il motore c'è (`src/lib/unita-misura.ts`, 63 righe, voce 236 + 267)
`px | mm | cm | in` con la **tavola CSS**: `PX_PER_IN = 96`,
`PX_PER_CM = 96/2.54`, `PX_PER_MM = 96/25,4`. Puro (niente fabric/React,
provato senza browser), e con una regola architettonica dichiarata in testa:
**il px è la unità canonica** — database e editor vivono in px, cm/in/mm sono
un modo di LEGGERE e SCRIVERE (`daPx`/`aPx`/`etichettaMisura`). La tavola è
CSS apposta: «8.5 in» è esattamente il Letter che il browser intende.

### 1.2 Dove l'utente scrive cm OGGI: già possibile, in UNA delle due porte
- **Pannello Ridimensiona** (`resize-sidebar.tsx`): **c'è già** il selettore
  px/cm/in/mm con conversione viva dei due campi — il commento lo dice con
  l'esatto esempio: «8.5 in» diventa «21.59 cm» (righe 62–69). L'utente può
  scrivere un formato personalizzato in cm **oggi**, e diventa px a 96 DPI.
- **Dialog «Nuovo»** (`new-design-dialog.tsx`): il formato personalizzato
  (righe 174 e 368) accetta **solo px** (`parseInt` su due campi, lucchetto
  proporzioni). **Asimmetria misurata**: la stessa operazione si fa in cm in
  un posto e non nell'altro.
- **Il selettore dei formati** (`resize-formati.tsx`, voce 241): gruppi
  social + stampa + web, con ricerca; etichette via `etichettaMisura`.

### 1.3 La frizione DPI, resa concreta dai numeri
I preset del gruppo **stampa sono numerati a 300 DPI**: A4 = 2480×3508,
flyer = 1748×2480 (A5), biglietto = 1050×600 (3,5×2 in), poster = 2000×2828.
Ma l'etichetta li mostra con la tavola 96: l'A4 di stampa si legge
**«65,61 × 92,2 cm»** invece di «21 × 29,7 cm». Non è un difetto di calcolo
(il px è quello, e a schermo è corretto): è la **differenza fra la unità
dello schermo e la unità della carta**, che oggi non ha modo di dichiararsi.
È esattamente la decisione che la voce 288 tiene ferma.

## 2 · LE OPZIONI DPI PER MARCO (tre, nessuna scelta fatta)

⚠️ Vincolo comune a tutte, dalla lettera e dalla misura: `PX_PER_IN` globale
non si tocca — cambia il comportamento di TUTTO ciò che oggi usa cm/in
(pannello Ridimensiona, bleed in mm della 267, etichette, export).

### Opzione 1 — «96 fisso, ovunque» (tavola CSS, come oggi)
Le etichette cm restano cm-schermo ovunque; i preset stampa dichiarano nella
card l'equivalenza («A4 · 2480×3508 px — stampa 300 DPI»), senza cambiare
conversione.
- Pro: zero codice, zero ambiguità, coerenza totale col browser e col modello
  px-canonico; il formato personalizzato in cm del pannello Ridimensiona
  funziona già così.
- Contro: chi stampa vede «cm grandi» (65 cm per un A4) e deve fidarsi della
  nota; il cm del pannello non è il cm della carta.

### Opzione 2 — «300 nel solo contesto stampa»
Il gruppo stampa del selettore (e la sua riga nel dialog «Nuovo») converte ed
etichetta a 300 DPI: l'A4 mostra «21 × 29,7 cm — stampa 300 DPI». Schermo e
web restano a 96. Implementazione: una variante LOCALE delle conversioni con
il DPI come parametro (default 96), usata solo dal contesto stampa.
- Pro: il cm della carta è quello vero dove conta; nessun modello dati
  cambia; il buco del dialog «Nuovo» (px-only) si chiude nella stessa
  passata.
- Contro: due tavole convivono nell'app e vanno etichettate per non essere
  scambiate l'una per l'altra; ogni preset futuro deve dichiarare il proprio
  DPI (oggi è implicito nei numeri).

### Opzione 3 — «DPI parametrico nel documento, default dichiarato»
Il DPI diventa una proprietà del progetto (96 di default; 300 se la
destinazione è stampa), usata da conversioni, preset ed export (PDF e PSD
già parlano misure fisiche).
- Pro: la misura è vera ovunque e per tutti i formati; è la base più solida
  se un domani arrivano preset interi «per la stampa» e la voce 141
  (presentazioni/print).
- Contro: tocca il modello dati e i progetti esistenti (migrazione), e ogni
  punto che legge le misure deve andare d'accordo — è un progetto, non una
  cura.

## 3 · Cosa resta fuori (già detto dal registro)

La decisione del DPI è di Marco e resta ferma nella voce 288: questa lettera
non la considera maturata. Le misure qui sopra dicono solo DOVE la decisione
morde (etichette dei preset stampa, dialog «Nuovo» px-only) e COSA costa
ciascuna strada.

---
*Misura e proposta consegnate da Gemello 1 (incarico 184). Nessun file sotto
`src/` toccato; i file citati sono letti da `origin/main`@`1f3daf37`.*
