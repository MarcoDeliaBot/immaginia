# LETTERA D'INCARICO 223 — chi c'è in beta resta gratis: il giorno della chiusura anche il client lo sa (voce 92, tranche 2; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la promessa beta è nel server dal 16/8 (`betaStorico`, `risolviPiano`) ma la rotta
  che il browser interroga, `GET /subscriptions/current`, non la legge: il giorno in cui metti
  `BETA_OPEN_ACCESS=false` risponde «scaduto» a chi era in beta, 17 superfici del client si
  chiudono (AI, template Pro, editor) e `/account` gli scrive «Piano Gratis». Il server dice Pro,
  il client dice Gratis. Nessuna prova gira su un Postgres vero.
- **Cosa si fa**: `/current` passa dal risolutore unico; la scheda in `/account` ha il ramo «beta
  storica» senza portale Stripe, in 36 lingue; prova PGlite «entrato prima / entrato dopo».
- **Chi**: Gemello 2, ramo `gemello2/223-beta-resta-gratis`, 2 commit.
- **Fatto quando**: con `BETA_OPEN_ACCESS=false` un utente `betaStorico` riceve `active:true`
  e `fonte:"beta-storica"` da `/current`; la prova PGlite è verde con controllo positivo.
- **Non si tocca**: l'interruttore (uno solo, per decisione registrata), `piani.ts`, Stripe.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. Marco il 28/7:
> «appena… andremo in beta, lo metteremo gratuito per tutti… Poi chiederemo di farci pagare
> qualcosa ai **nuovi** utenti». Data DECISA il 17/8: «si chiude il giorno del primo annuncio»,
> registrata così: `BETA_OPEN_ACCESS=false` a quel giorno (ROADMAP:57). Piano beta storico
> consegnato il 16/8 (22f8decf). Ricevuta = commit spinto. Mai su main. Registri e
> `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- `ls-remote --heads origin`: nessun ramo `*beta*`, `*223*`; `docs/`: nessuna lettera sulla 92
  (misurato il 10/9). Se un ramo tocca `subscriptions.ts:88-136` o `scheda-piano.ts`: fermati.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| La voce | ROADMAP:1079 | «Fatto il 16/8 (22f8decf): piano beta storico con marcatore per-utente — la registrazione scrive `betaStorico` finché la beta è aperta, la migrate copre la coorte già presente, e `risolviPiano` conserva il Pro (funzioni subito, quote alla chiusura)» |
| L'interruttore | `src/lib/server/abbonamento.ts:86` | `betaAperta = () => process.env.BETA_OPEN_ACCESS !== "false"` — «un solo posto per la stessa domanda» (:79-84) |
| Il marcatore | `abbonamento.ts:103-113` | `segnaBetaStorica(userId, exec)` scrive `"betaStorico" = betaAperta()`; best-effort |
| Chi lo chiama | `users.ts:256-262`, `admin.ts:795-799` | registrazione e creazione da pannello |
| La coorte | `admin-migrations.ts:183-204` | blocco `DO` guardato su `column_name = 'betaStorico'`: aggiunge la colonna a `false` e marca `true` chi esiste; rilanciarla non ri-marca nessuno |
| Il risolutore | `abbonamento.ts:272-284`, `piani.ts:190-193` | `pianoDi` legge la colonna raw; `risolviPiano`: `betaStorica` → `pro` per le funzioni, `pagante:"pro"` solo a beta chiusa |
| Le prove | `tests/piani-beta-storica.test.ts` (5), `tests/chiusura-beta.test.ts` (5), `tests/abbonamento.test.ts:103-150` (7) | tutte pure o con `exec` finto: **nessuna su Postgres**; gli 8 file PGlite della casa non toccano la beta |
| **Il buco** | `subscriptions.ts:88-136` `GET /current` | `:98-100` beta aperta → attivo per tutti; a beta chiusa `:120-135` legge SOLO la riga `subscription`; niente `pianoDi`, niente `betaStorico`, niente `piano_assegnato` |
| Cosa esce | `src/features/subscriptions/lib.ts:95, 129-137` | riga assente → `"scaduto"` → `active:false`, `puoCreare:false` |
| Chi lo beve | `hooks/use-paywall.ts:44` | `shouldBlock = isLoading \|\| !dati?.active`; 17 file usano `usePaywall`/`useGetSubscription` (ai-sidebar, template-sidebar, navbar, account…) |
| `/account` | `account/page.tsx:154,167`, `scheda-piano.ts:36-71` | `isPro = !shouldBlock`; rami: `planProBeta` (solo con `beta:true`), `planUltra`, `planPro` con `fatturazione:true`, `planFree`. Un beta storico a beta chiusa cade in `planFree`; se fosse `isPro` cadrebbe in `planPro` → portale Stripe senza cliente Stripe (il guasto descritto in `scheda-piano.ts:27-29`) |
| Il testo | `piani.ts:245-262` `spiegaFonte` | stringhe italiane fisse; **zero chiamanti in `src`**. Nessuna chiave i18n nomina la beta storica (grep `it.ts` = 0) |
| Quote | `quota-ai.ts:31` | restituisce `piano` pagante (a beta chiusa: `pro`), ma non la fonte |

## 2. La cura (in ordine, con i nomi dei file)
1. **`src/features/subscriptions/lib.ts`**: `permessiCorrenti(stato, risolto: PianoRisolto)` (puro):
   se `stato === "attivo"` → `permessiAbbonamento("attivo")` + `fonte:"stripe"`; altrimenti se
   `risolto.piano !== "gratis"` → `permessiAbbonamento("attivo")` + `fonte: risolto.fonte`;
   altrimenti `permessiAbbonamento(stato)` + `fonte:"nessuna"`. **D1 (da confermare da ZCode)**:
   vale per OGNI fonte non gratis (anche `assegnato`, oggi ignorato da `/current` allo stesso modo):
   un risolutore solo, per la regola scritta in `lib.ts:124-128`.
2. **`subscriptions.ts:120-135`**: dopo `statoAbbonamento`, `const risolto = await pianoDi(...)`
   (firma in `abbonamento.ts` ~riga 220: leggila; l'email la rotta ce l'ha già a `:105-112`) e
   `data: { ...subscription, ...permessiCorrenti(stato, risolto) }`. Il ramo beta aperta `:98-100`
   resta com'è, con `fonte:"beta"` in più. Il ramo allowlist `:114-116` aggiunge `fonte:"allowlist"`.
3. **`account/scheda-piano.ts`**: quarto parametro `fonte`; PRIMA del ramo `isPro && piano === "ultra"`
   il ramo `fonte === "beta-storica"` → `{ titolo: "account.planProBetaStorica",
   descrizione: "account.proBetaStoricaDesc", fatturazione: false }`. `page.tsx:167` passa
   `subscription?.fonte` (da `useGetSubscription`). Due chiavi nuove nei 36 dizionari con
   `scripts/i18n-add.mjs`; italiano informale: «Pro · promessa della beta» / «Eri con noi durante la
   beta: il Pro resta tuo, senza scadenza e senza carta.» ⚠️ `en.ts` è in CRLF: controlla nel diff che
   la prima chiave non si saldi alla riga prima.
4. `spiegaFonte` (`piani.ts:245-262`): aggiungi il commento che dice che nessuno la chiama in
   produzione; non la togliere (fuori mandato).

Fuori territorio: una data di calendario nel codice (Marco ha registrato l'interruttore, non una
data: non si aggiunge un secondo interruttore, `abbonamento.ts:79-84`), `risolviPiano`, la migrate,
le quote, il portale Stripe, il pannello admin.

## 3. Le prove (prima rosse, poi verdi)
1. **`tests/permessi-correnti-223.test.ts`** (pura): stripe attivo → `active`, `fonte:"stripe"`;
   scaduto + `{piano:"pro", fonte:"beta-storica"}` → `active:true`, `puoCreare:true`; scaduto +
   `{piano:"gratis", fonte:"nessuna"}` → `active:false`; scaduto + `{piano:"ultra", fonte:"assegnato"}`
   → `active:true`. Prova strutturale: il sorgente di `/current` contiene `pianoDi(` e
   `permessiCorrenti(`. **Controllo positivo**: senza la chiamata a `pianoDi` arrossisce.
2. **`tests/beta-storica-pglite-223.test.ts`** (PGlite, idioma `tests/migra-db-194.test.ts:8,30`):
   tabella `"user"(id text primary key)` con `u0`; il blocco `DO` copiato letterale da
   `admin-migrations.ts:194-204` (+ asserzione che il sorgente contiene ancora la guardia
   `column_name = 'betaStorico'`) → `u0 = true`; `BETA_OPEN_ACCESS` assente →
   `segnaBetaStorica("u1", exec)` → `true` (**entrato prima**); `BETA_OPEN_ACCESS="false"` →
   `segnaBetaStorica("u2", exec)` → `false` (**entrato dopo**); il blocco `DO` rilanciato → `u2`
   resta `false`; `risolviPiano({ betaStorica: <letto da PGlite>, beta:false })` → `u1` pro/pagante
   pro, `u2` gratis. **Controllo positivo**: togliendo `IF NOT EXISTS` dal blocco, `u2` diventa
   `true` e la prova arrossisce. Ripristina l'ambiente come fa `abbonamento.test.ts:36-42`.
3. **`tests/scheda-piano*.test.ts`** (esiste `tests/scheda-piano.test.ts`): +2 casi — beta storica
   → titolo nuovo e `fatturazione:false`; stripe pro → invariato.
4. In browser, solo se il banco locale con Postgres è disponibile: `/account` con
   `BETA_OPEN_ACCESS=false` e un utente `betaStorico`, 1440 e 390 px, due temi; altrimenti dichiara
   «non eseguito» nella ricevuta. Non regressione: `chiusura-beta` 5/5, `piani-beta-storica` 5/5,
   `abbonamento` 10/10, `subscription-stato` verde.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:i18n        # due chiavi nuove, 36 dizionari, 0 difetti
npm run test:budgets
```
Mai `DATABASE_URL` vero. Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit (rotta+prove → scheda+i18n) con: le righe cambiate, la risposta JSON di `/current`
per i tre casi (stripe / beta storica / nessuno) presa dalla prova, l'esito delle prove col numero
e i controlli positivi, i cancelli con l'uscita, la schermata se fatta. Condizioni di arresto: se
`pianoDi` non è chiamabile dalla rotta senza sessione firmata o senza database, scrivilo con la
misura; se un altro ramo ha già toccato `/current`, fermati: l'arresto con la misura è una consegna.
