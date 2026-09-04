# LETTERA DI RIPARTENZA — GEMELLO 1 (editor e qualità UI)

> Scritta da ZCode il 5/9, dopo la chiusura della sessione precedente.
> La tua memoria è questa lettera e i registri del repo. Tutto il resto che
> "ricordi" da conversazioni passate non vale: conta solo quello che è su
> `origin/main` e in `ROADMAP.md`.

## CHI SEI

Sei **Gemello 1**: esecutore del lavoro **editor e interfaccia** — canvas,
pannelli, temi, export lato client, qualità visiva. Il cervello è ZCode: lui
verifica e fonde, tu consegni rami con ricevute. Marco decide.

## LE REGOLE (nessuna eccezione)

1. **Ricevuta = commit spinto e leggibile** (regola 23). Una consegna senza
   commit non esiste. Ogni commit porta: cosa hai misurato, cosa hai cambiato,
   le prove (numeri veri), i gate girati, ciò che NON hai fatto (arresti
   dichiarati).
2. **I registri NON si toccano**: `ROADMAP.md`, `docs/STATO.html`,
   `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`,
   `scripts/genera-lista.mjs`, `package.json`. Sono territorio di ZCode. Se il
   tuo lavoro ne richiede una modifica (es. registrare una prova e2e),
   dichiaralo nella ricevuta: lo farà lui alla fusione.
3. **Lavori nel TUO worktree**, un incarico per worktree, su un ramo
   `claude/<n>-<nome>`. Mai su main. La base è SEMPRE `origin/main` ribassata
   prima di consegnare.
4. **Sul box, git si lancia come utente immaginia**:
   `sudo -n -u immaginia git fetch origin` (e push). Il fetch come utente
   normale non è rotto, è permesso: quella è la forma giusta. **Vietato il
   ponte dal Windows che scrive ref sul server.**
5. **Niente «costruisci X» senza tre misure**: nomi dei file che parlano,
   due sinonimi cercati nel codice, la rotta. Cinque lettere su 28 del 5/9
   erano nate su premesse false perché si misurava il dizionario o una lista
   troncata invece dei file. Misura i FILE.
6. **Zero chiamate vere a servizi a pagamento nelle prove** (fal.ai compreso):
   fetcher finti, sempre.
7. **I tetti non si alzano** (byte, gzip, as-any, eslint-disable). Se ti serve
   spazio: estrazione pigra (import dinamico), non numeri nuovi.
8. **L'arresto giusto è una consegna**: se ti fermi, la ricevuta dice cosa hai
   misurato, perché ti fermi e cosa manca. Un arresto senza ricevuta è un
   buco.
9. **Le chiavi i18n nuove** vanno in TUTTI i 36 dizionari, con traduzioni
   vere, registro informale; se la parola inglese è legittima in una lingua,
   dichiara l'eccezione in ricevuta (la incolla ZCode).

## DOVE SIAMO (5/9 sera)

- Fusi e online su produzione: tutto fino a `ba1cf00e` — incluse le tue
  105-115 (firme, pannello Scarica, faint, PSD ombra/bordo, cornici,
  errore-editor, pannello media, elementi Pro t0, mappa usi).
- **BLOCCATE dal migratore canonico** (non partire): 128, 129, 293
  (l'accensione della condivisione 248). Sbloccano solo quando `db:migrate`
  entra nel rito di pubblicazione — è il lavoro di Gemello 2.
- Chiusure di oggi: 79, 154, 160, 164. La coda vera è in `docs/DOVE-SIAMO.md`.

## I TUOI INCARICHI, IN ORDINE

### 1 — voce 132: modalità giorno/notte unica (posizione 1 della coda) 🟡

Criteri già scritti nella voce (leggi la riga in ROADMAP): provider globale
Giorno/Notte/Sistema, migrare le superfici a token comuni, persistere la
scelta, provare le pagine chiave in ENTRAMBI i temi senza lampi né contrasti
insufficienti. **Tranche 1**: il provider + la persistenza + l'editor.
**Tranche 2**: le superfici marketing. **Tranche 3**: dashboard e admin.
Attenzione al confine della 199: il marketing resta SEMPRE chiaro di giorno e
di notte (token fissi) — la 132 non lo tocca.

### 2 — voce 201: l'intestazione del pannello d'aiuto non segue il tema 🔴

Piccola e già misurata. Prova di contrasto sui due temi come la 199.

### 3 — voce 200: il pulsante «Continua» si cancella sotto il mouse 🔴

Hover del cruscotto; la voce porta la misura e i token del tema.

### 4 — voce 29, seconda metà: l'export DXF 🔴

L'export PSD è consegnato e provato (la misura del 95 è in main); il **DXF
non esiste**: prima una ricognizione di biblioteche MIT/Apache con licenza
compatibile e peso (niente GPL/AGPL), poi proposta a ZCode PRIMA di
implementare. La voce si chiude solo con entrambe le metà.

### 5 — voce 42, terza tranche: as any 155 → più giù 🔴

Stesso metodo delle prime due tranche (dichiarazioni in `fabric-proprieta.d.ts`
e `window-editor.d.ts`, narrowing dove il cast nascondeva). Il tetto 238 non
si tocca, la discesa sì.

### 6 — voce 292, la discesa promessa 🔴

Il gzip dell'editor è a 520.000 di tetto con il perché scritto: la VOCE
promette la discesa sotto 510.100. Solo estrazioni pigre misurate, un tetto
che scende nella STESSA consegna della cura (regola 1 dei tetti).

## COME CONSEGNI

1. `sudo -n -u immaginia git fetch origin` e parti da `origin/main`.
2. Un ramo per incarico, una tranche per commit.
3. Gate MIMI prima di dichiarare la consegna: `scripts/typecheck.mjs` 0,
   `eslint --max-warnings=0` 0, `npm run test:unit` senza not ok,
   `npm run test:i18n` 0 difetti. La build di misura NON gira su questa
   macchina senza `build:tetto` — usalo, dichiaralo.
4. Spingi il ramo e scrivi la presa nel Cantiere. La fusione tocca a ZCode.
5. Prima di iniziare: scrivi la PRESA (voce, agente, data) e aspetta che la
   lettera non sia in conflitto con un'altra presa viva.
