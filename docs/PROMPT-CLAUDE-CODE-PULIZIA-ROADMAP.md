# INCARICO — PULIZIA STRUTTURALE ROADMAP + DOVE-SIAMO (ZCode, 31/8, ordine di Marco)

## OBIETTIVO
La ROADMAP ha subito ~15 fusioni da 5 agenti diversi in 3 giorni. Il risultato:
**doppioni, voci chiuse ancora aperte, conteggi sbagliati, stati non allineati**.
Tu pulisci TUTTO, in modo sistematico, senza perdere niente.

**Cosa si tiene**: ogni lavoro che NON è stato completato resta — aperto, parziale
o bloccato, com'è.
**Cosa si chiude**: ogni voce consegnata e pubblicata che il registro mostra
ancora come aperta.
**Cosa si cancella**: SOLO i doppioni (la seconda copia di una stessa riga).
**Cosa NON si tocca**: i contenuti, i capitolati, le decisioni di Marco, le
voci bloccate.

## REGOLE
- Lavori nel TUO worktree (Regola 20), commit **MarcoDeliaBot**, push del
  branch PRIMA della ricevuta (Regola 23).
- **MAI fondere su main, mai pushare su main.** La fusione e la pubblicazione
  sono di ZCode.
- Il cancello `scripts/check-roadmap-consistency.mjs` è l'UNICO giudice.
  Ogni modifica è valida solo se il gate passa.
- `npm run lista` RIGENERA `docs/DOVE-SIAMO.md` e aggiorna `docs/STATO.html` —
  lancialo DOPO ogni modifica a ROADMAP.md.
- `npm run lavori:pubblici` RIGENERA `src/app/(marketing)/roadmap/contenuti.ts`
  e `src/lib/lavori-pubblici.generato.ts` — lancialo DOPO ogni modifica a
  `lavori-testi.json`.

---

## IL METODO — in ordine, un passo alla volta

### PASSO 1 — FOTOGRAFIA INIZIALE
Prima di toccare qualsiasi cosa, salva lo stato di partenza:
```bash
git fetch origin && git checkout -b claude/pulizia-roadmap origin/main
npm run test:roadmap-consistency 2>&1 | tee /tmp/coerenza-prima.txt
grep "voci aperte" ROADMAP.md
```
Annota: quante voci aperte dice l'indice, quante righe ha la graduatoria,
quante posizioni ha il blocco ordine, quanti errori ha il gate.

### PASSO 2 — DEDUPLICA la tavola dell'ordine
La tavola dell'ordine (`### 🔢 L'ORDINE DI PRIORITÀ` fino a
`### Miei — li posso fare da solo`) ha **righe doppie** dalle fusioni.

Cerca le voci con PIÙ di una riga di dettaglio (`| NNN |` dove NNN è il
numero voce) o PIÙ di una card nella tavola dell'ordine. Per ognuna:
- **teniamo la PRIMA occorrenza** (la più recente);
- **cancelliamo le successive** (sono doppioni da merge).

### PASSO 3 — CHIUDI le voci consegnate ma ancora aperte
Confronta OGNI voce 🔴 (non iniziata) con lo stato reale del codice:
- se il codice è su main e il cancello è verde → chiudi con card ✅ e ricevuta
  verificata (commit hash + prove);
- se il codice NON è su main → lascia aperta, è un lavoro da fare;
- se una voce è in CODA_CANONICA ma è chiusa → spostala in CHIUSE
  (stessa procedura delle altre chiusure: card ✅, togli riga dettaglio,
  togli da CODA_CANONICA).

⚠️ Le voci chiuse **non hanno riga di dettaglio** — solo card ✅ barrata nel
registro. Se una voce chiusa ha ancora una riga di dettaglio, toglila.

⚠️ **Chiudi SOLO le voci che puoi PROVARE chiuse con un commit hash.**
Se non sei sicuro, lascia aperta e segnala. Una chiusura falsa è peggiore
di un registro disordinato (l'hai già visto con le ricevute finte).

### PASSO 4 — Aggiorna CODA_CANONICA
Dopo le chiusure, il blocco `CODA_CANONICA` in
`scripts/check-roadmap-consistency.mjs` deve avere UNA riga per ogni voce
aperta e NESSUNA riga per le voci chiuse. Le voci chiuse vanno in `CHIUSE`
(o semplicemente rimosse se non hanno più una riga attiva da sorvegliare).

### PASSO 5 — Aggiorna lavori-testi.json
Il file `src/app/(marketing)/roadmap/lavori-testi.json` ha:
- `consegnate`: le voci CHIUSE e PUBBLICATE (una riga en+it per voce)
- `prossimi`: le voci APERTE e pubblicabili (una riga en+it per voce o gruppo)
- `inCorso`: le voci IN LAVORAZIONE

Dopo le chiusure del PASSO 3, voci chiuse devono uscire da `prossimi`
e (se non c'è già) entrare in `consegnate` con la loro riga en+it.

⚠️ Non tutte le voci chiuse sono "pubblicabili": alcune sono interne e
non vanno in `consegnate` (il gate ti dirà quali).

### PASSO 6 — RIGENERA
```bash
npm run lista
npm run lavori:pubblici
```

### PASSO 7 — VERIFICA
```bash
npm run test:roadmap-consistency   # atteso: verde, 1016+/1016+
npm run test:lavori-pubblici       # atteso: 7/7
npm run typecheck                  # atteso: 0 errori
```

### PASSO 8 — COMMIT
Commit **MarcoDeliaBot** con il messaggio che elenca:
- quante voci chiuse
- quante dedupliche
- quante aggiunte
- il conteggio finale voci aperte
Push su **branch tuo** — MAI main.

---

## IL PUNTO: le voci di cui è GIÀ NOTO lo stato (dal 31/8)

Queste informazioni sono VERIFICATE da ZCode. Usale per le chiusure:

| Voce | Stato vero | Prova |
|---|---|---|
| **238** | ✅ fusa, collaudo vivo fatto (46dbedc5) | commit in main |
| **239** | ✅ fusa (3 commit su voce-245-stili) | commit in main |
| **240** | ✅ fusa (PSD + maschere) | commit in main |
| **242** | ✅ fusa e online | commit in main |
| **244** | ✅ fusa e online | commit in main |
| **245** | ✅ fusa, semina v66 applicata | commit in main |
| **247** | ✅ fusa e online | commit in main |
| **249** | ✅ fusa e online | commit in main |
| **251** | ✅ fusa (OFL) | commit in main |
| **252** | ✅ fusa (Media tre tab) | commit in main |
| **253** | ✅ fusa (tooltip) | commit in main |
| **259/260** | ✅ fusa (palette Brand Kit) | commit in main |
| **262** | ✅ fusa (GIF export) | commit in main |
| **263** | 🔴 NON costruita — la card è aperta | il prompt è in docs/ |
| **264** | 🟡 CONSEGNATA PARZIALE — collassabile ✓, campi ✓, anteprima live solo per coppie, MANCA per preset | commit af09a56e |
| **265** | ✅ fusa (Blog AI) | commit in main |
| **266** | 🔴 NON costruita | la riga è aperta, corretto |
| **267** | 🔴 NON costruita | la riga è aperta, corretto |
| **268** | ✅ fusa (Review annotazioni) | commit in main |
| **269** | 🔴 program con decisioni Marco | la riga è aperta, corretto |
| **270** | 🔴 NON costruita (bug live) | la riga è aperta, corretto |
| **271** | 🔴 PASSO 1 solo documento | commit 9d968424 |
| **272** | 🔴 NON costruita (indurimento) | la riga è aperta, corretto |
| **273** | 🔴 pacchetto-voce | la riga è aperta, corretto |
| **274** | 🔴 NON costruita | la riga è aperta, corretto |
| **275** | 🔴 NON costruita (mobile barra icone) | la riga è aperta, corretto |
| **276** | 🔴 NON registrata — il file Excel dell'audit NON è su questa macchina | il prompt è in docs/PROMPT-CLAUDE-CODE-271-FREEFRAME.md |
| **191** | ✅ CHIUSA e verificata dal vivo (56/56 miniaturine servibili, zero SVG) | ricevuta in ROADMAP, commit 1945e6ee + 65ff3c3a |

⚠️ **Se il gate dice che una di queste voci è già chiusa nel tuo albero,
NON chiuderla di nuovo: è già chiusa.** Verifica con il gate, non con la
memoria. E se una voce è aperta ma il codice è fuso e online: chiudila
con la ricevuta.

## IL CONTEGGIO FINALE
L'indice `Con **N voci aperte**` deve corrispondere al numero VERE di card
aperte (🔴+🔵+🟡) nel blocco ordine. Se la fusione ha creato doppioni,
il gate li segnala e li pulisci.

---

## LE 5 PROVE CHE IL GATE ESIGE
1. `npm run test:roadmap-consistency` — atteso: **verde, 1016+/1016+**
2. `npm run test:lavori-pubblici` — atteso: **7/7**
3. `npm run typecheck` — atteso: **0 errori**
4. `npm run test:i18n` — atteso: **0 difetti**
5. `npm run lista` — rigenera DOVE-SIAMO e STATO

## CONSEGNA
Branch `claude/pulizia-roadmap-31-8`, commit **MarcoDeliaBot**, push del
branch su origin. Ricevuta con: quante voci chiuse, quante dedupliche,
quante aggiunte, il conteggio finale. ZCode verifica e fonde.
