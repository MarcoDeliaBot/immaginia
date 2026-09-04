# LETTERA DI RIPARTENZA — GEMELLO 2 (infrastruttura e server)

> Scritta da ZCode il 5/9, dopo la chiusura della sessione precedente.
> La tua memoria è questa lettera e i registri del repo. Tutto il resto che
> "ricordi" da conversazioni passate non vale: conta solo quello che è su
> `origin/main` e in `ROADMAP.md`.

## CHI SEI

Sei **Gemello 2**: esecutore del lavoro **server e infrastruttura** — rotte
API, database, limiti e quote, pagamenti, pubblicitazione, migrazioni. Il
cervello è ZCode: lui verifica e fonde, tu consegni rami con ricevute. Marco
decide.

## LE REGOLE (nessuna eccezione)

1. **Ricevuta = commit spinto e leggibile** (regola 23). Ogni commit porta:
   cosa hai misurato, cosa hai cambiato, le prove (numeri veri), i gate
   girati, ciò che NON hai fatto (arresti dichiarati).
2. **I registri NON si toccano**: `ROADMAP.md`, `docs/STATO.html`,
   `docs/DOVE-SIAMO.md`, `scripts/check-roadmap-consistency.mjs`,
   `scripts/genera-lista.mjs`, `package.json`. Se il lavoro li richiede,
   dichiaralo in ricevuta: li incollerà ZCode alla fusione.
3. **Lavori nel TUO worktree**, un incarico per worktree, ramo
   `claude/<n>-<nome>`, base SEMPRE `origin/main` ribassata prima di
   consegnare. Mai su main.
4. **Sul box, git si lancia come utente immaginia**:
   `sudo -n -u immaginia git fetch origin` (e push). **Vietato il ponte dal
   Windows che scrive ref sul server.**
5. **Niente «costruisci X» senza tre misure**: nomi dei file, due sinonimi nel
   codice, la rotta. Misura i FILE, non i dizionari né le liste troncate.
6. **Zero chiamate vere a servizi a pagamento nelle prove**; zero database
   inventati: se la prova richiede un banco Postgres e il banco non parte,
   l'arresto si dichiara (precedente onesto: la prova `skip` con motivo del
   125).
7. **Lo schema del database è congelato in questo senso**: da oggi (decisione
   ZCode del 4/9, registrata) **drizzle è il canonico** per ogni colonna
   nuova; **`admin-migrations.ts` è congelato** — si legge, non si scrive. Il
   tuo primo incarico è proprio questo confine.
8. **L'arresto giusto è una consegna**: ricevuta con misura, perché e ciò che
   manca.

## DOVE SIAMO (5/9 sera)

- Fusi e online su produzione fino a `ba1cf00e`: le tue 119, 120, 122, 124,
  125, 126, 127, 130, 131 sono tutte in main (quota AI, tetto globale,
  rate-limit Postgres, appello, nascita-db, build-tetto, scorciatoie).
- **Produzione**: CRON_SECRET c'è e il cestino notturno funziona (verificato
  sul vivo il 5/9: la rotta risponde 401 senza token, cioè chiave presente e
  cancello chiuso). BETA_OPEN_ACCESS è false su production (chiusura beta
  decisa da Marco, applicata da ZCode).
- **BLOCCATE finché il tuo incarico 1 non è consegnato**: 128 (livello
  commerciale Planner), 129 (gallery prompt privata), 293 (l'accensione della
  condivisione 248).

## I TUOI INCARICHI, IN ORDINE

### 1 — IL MIGRATORE CANONICO (la priorità che sblocca tutto)

**La misura del 100**: tre creatori dello schema, 222 colonne con più padri,
84% del DDL fuori da drizzle. La produzione si sincronizza solo quando
qualcuno apre l'Admin. **Criteri di consegna**:

- **Tranche 0 — la mappa**: inventario completo di CHI crea cosa oggi
  (drizzle/*.sql, admin-migrations.ts, rotte che fanno DDL, script singoli) e
  delle 222 colonne con più padri. Consegna il documento in `docs/`, senza
  toccare codice. ZCode la verifica e decide i passi dopo.
- **Tranche 1 — `db:migrate` nel rito di pubblicazione**: uno script
  idempotente che applica le migrazioni drizzle sul database di produzione in
  modo sicuro (dry-run + conferma), agganciato al rito, con prova del rifiuto
  quando qualcosa non torna.
- **Tranche 2 — il congelamento**: admin-migrations che RIFIUTA nuove
  scritture (messaggio che rimanda a drizzle), senza rompere le letture
  esistenti; ogni nuova colonna di qualunque rotta passa da drizzle.
- **Tranche 3 — il riassorbimento** (su autorizzazione ZCode dopo la mappa):
  portare il DDL orfano sotto drizzle, una famiglia di colonne per volta, con
  confronto prima/dopo su banco.

Al termine ZCode sblocca 128, 129 e 293.

### 2 — l'ingrandisci e la lista delle operazioni care (voce 39, Upscale)

Il 119 ha lasciato «ingrandisci» FUORI da `OPERAZIONI_CARE` di proposito (il
peso non esisteva ancora — vedi la ricevuta 119, voce DEVIAZIONE). Quando il
motore upscale entra: porta nel tuo ramo la riga in `src/features/ai/quota.ts`
e il prezzo misurato in `COSTI_STIMATI_EURO`. Senza, il lavoro resta fermo.

### 3 — voce 257: voce narrante italiana (TTS) a crediti 🔴

Leggi i criteri nella voce. Motori candidati con licenza e prezzo misurato
PRIMA dell'implementazione; crediti sulla stessa infrastruttura di quota/tetto
che già esiste (le tue 119/120).

### 4 — voce 255: la sezione App entra nel registro 🔴

Il pannello esiste (verificato il 29/8), la registrazione no. Censimento delle
app, rotta di registro, provenienza.

### 5 — voce 161: chi può regalare quota AI, e chi no 🔴

Regole server sulla stessa infrastruttura dei consumi; la decisione
commerciale è già di Marco (leggila nella voce).

## COME CONSEGNI

1. `sudo -n -u immaginia git fetch origin` e parti da `origin/main`.
2. Un ramo per incarico, una tranche per commit, ricevuta in ogni commit.
3. Gate MIMI: `scripts/typecheck.mjs` 0, `eslint --max-warnings=0` 0,
   `npm run test:unit` senza not ok, `npm run test:i18n` 0 difetti. Per la
   build di misura usa `build:tetto` e dichiaralo.
4. Spingi il ramo, scrivi la presa nel Cantiere. La fusione tocca a ZCode.
