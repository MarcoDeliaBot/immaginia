# LETTERA D'INCARICO 260 — voci 100-102, tranche 2: i tre criteri server al cancello, e la data vera del rincaro (esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: il tabellone dei criteri è indietro rispetto alla 222: il criterio 101 cerca una
  riga che la 222 ha tolto (al prossimo giro diventa rosso), il 100 cita righe di due settimane
  fa. E il preavviso dell'aumento, arrivato in `/current` con la 222, prende come data
  dell'aumento la fine del **periodo corrente**: per un Pro mensile al primo anno direbbe
  «dal mese prossimo paghi 8,90» già al primo mese (letto sul codice, non eseguito).
- **Cosa si fa**: la data del rincaro derivata dalla prima attivazione (12 mesi); i criteri 100 e
  101 riscritti sui meccanismi veri: fascia dal server, contatore provato su PGlite, rincaro
  programmato coi giri e con la data.
- **Chi**: Gemello 2, ramo `gemello2/260-prezzi-criteri-tranche-2`, 2 commit.
- **Fatto quando**: `node scripts/tabellone-criteri.mjs` → 100 e 101 verdi con prove che citano
  righe di oggi; il preavviso mensile al mese 1 → non dovuto, `quando` = attivazione + 12 mesi.
- **Non si tocca**: Stripe vivo (X03 bloccata), pagine-strumento (359/236), il testo di
  `/account` (Gemello 1), l'email dei 30 giorni (Marco), registri, `package.json`.

> Scritta dal cervello di cantiere il 12/9/2026 su `origin/main` a `7c6b394c6`. La 222 è fusa
> (7b948bac2/484832f2b): `faseDovuta` con memoria, il posto atomico con `COUNT`, il preavviso in
> `/current`. ROADMAP:1489-1491: «Restano aperti del giro: i quattro criteri di tranche 2 al
> cancello (fascia contata dal server, contatore posti, rincaro programmato, pagine-strumento)».
> Le tre regole sono di Marco, dettate l'8/8 (ROADMAP:1074-1076): non si discutono.
> Ricevuta = commit spinto. Mai su main.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- **Sovrapposizione di numero, non di lavoro**: `docs/CODA-344-371.md:33` mette in coda lo stesso
  incarico come **358** («I TRE criteri rossi del rito», priorità 1). Nessun ramo `*358*`, nessuna
  lettera 358 su origin al 12/9: questa lettera È quel lavoro; il numero lo decide GLM cervello.
- `ls-remote --heads origin | grep -E "prezz|price|222|260|358"`: solo `gemello2/222-tre-regole-prezzi`.
- `git grep -l "prezzi/preavviso" -- src`: al 12/9 **1** file (`subscriptions.ts:9`). Se sono
  già 3, il criterio 102 è di qualcun altro: fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| il tabellone | `docs/TABELLONE.md:8-9,43-45` | 103 criteri, 28 verdi, 75 rossi; 100 🟢 (prova cita `subscriptions.ts:698`, oggi è :881), 101 🟢, 102 🔴 «0 importatori» |
| chi lo lancia | `scripts/tabellone-criteri.mjs:9` | «ESCE SEMPRE CON 0: è un tabellone, non un cancello»; nessuno script in `package.json` o nel rito lo chiama (grep 0): lo lancia GLM cervello |
| 101 morto | `criteri/voce-101.mjs:17` | cerca `const fase = promo?.attiva ? "primi500" : "primoAnno"`: in `subscriptions.ts` **0** occorrenze dal 11/9 |
| 100 | `criteri/voce-100.mjs:11-14` | regex sul listino (:61-62 vere) + `programmaIlRincaro` (vero, :881): verde, ma cieco su giri e data |
| 102 | `criteri/voce-102.mjs:19-31` | importatori di `prezzi/preavviso` fra checkout/account/email: oggi 1 su 3 |
| fascia dal server | `subscriptions.ts:183-185` | il corpo del checkout porta solo `piano` e `periodicita`: nessuna `fase` dal browser |
| | `subscriptions.ts:428,455-465`; `prezzi/page.tsx:169`; `promo.ts:19-40` | `postiPromo()` sul server (cache) → `faseDovuta({postiRimasti, periodicita, primaAttivazione})` |
| contatore | `src/lib/server/posti-promo.ts:86-91,93-98,136` | lettura prima dell'insert; `ON CONFLICT DO NOTHING RETURNING`; `COUNT(*)` |
| provato | `tests/posti-promo-222.test.ts:55-154` | 8 casi: riconsegna (:84), controllo positivo `MAX` (:102), `Promise.all` (:122), disdetta (:140), divieto DELETE (:154) |
| il DELETE | `git grep -F 'DELETE FROM "posto_promo"' -- src` | **1**, ed è il commento `posti-promo.ts:51`: il criterio deve escludere i commenti |
| rincaro coi giri | `subscriptions.ts:529,884-889`; `passaggio-fascia.ts:276-280` | `giriRimasti` nei metadata; `programmaIlRincaro(id, fascia, giri)`; il programma è in **giri** (12 mensili), non in date |
| la data sbagliata | `preavviso.ts:65-66,72,101` | `giorni` e `quando` da `scadenzaCorrente` = `riga.currentPeriodEnd`: per un mensile primoAnno è il rinnovo del mese, non il 12° giro |
| la prova che lo fissa | `tests/preavviso-current-222.test.ts:26` | «mensile a 20 giorni dalla fine → dovuto»: vero solo al 12° giro |
| la memoria che serve | `prima-attivazione.ts:30-39`; `fase-dovuta.ts:47` | `MIN("createdAt")`; `mesiTrascorsi` (UTC): la stessa legge del checkout |
| in `/current` | `subscriptions.ts:146-148` | `preavvisoDellaRiga(process.env, subscription)` senza memoria |
| conferma d'ordine | `subscriptions.ts:1005,1064` | `prezzoDopoUnAnno`: il prezzo, **senza la data** |
| Stripe | `programma-prezzo.ts:12-16` | «NON È STATA PROVATA CONTRO STRIPE VERO»: resta così |

## 2. La cura (in ordine, con i nomi dei file)
1. **Commit 1 — la data del rincaro.** `src/features/prezzi/preavviso.ts`: pura
   `dataDelRincaro({periodicita, fase, primaAttivazione, currentPeriodEnd})`: mensile primoAnno →
   `primaAttivazione` + 12 mesi (UTC, stessa legge di `mesiTrascorsi`); annuale → `currentPeriodEnd`
   (un giro = 12 mesi); primi500/rinnovo/Ultra → null. `preavvisoAumento` prende `quando` da lì,
   `dovuto` = entro 30 giorni da quella data. `preavvisoDellaRiga(env, riga, adesso, primaAttivazione)`;
   `/current` (:146-148) chiama `primaAttivazionePagata(auth.token.id, subscription.customerId)`
   (idioma del checkout :457). **D1 (da confermare da ZCode)**: senza prima attivazione leggibile
   → `null` (il verso prudente della 222). Nessuna migrazione, nessun contatto con Stripe.
2. **Commit 2 — i criteri.** `criteri/voce-101.mjs` (fascia dal server + contatore provato):
   (a) `faseDovuta(` nel checkout e nessuna `fase` nello schema `z.object` (:183-185), `postiPromo(`
   nel checkout e in `prezzi/page.tsx`; (b) `COUNT(*)` e nessun `MAX("numero")` in `posti-promo.ts`,
   `DELETE FROM "posto_promo"` = 0 **fuori dai commenti**, e la prova eseguita: `npx tsx --test
   tests/posti-promo-222.test.ts` (120 s) con `# fail 0` e `# pass 8`; se non può girare →
   **grigio** con la ragione, mai verde. `criteri/voce-100.mjs` (rincaro programmato con data):
   listino (resta) + `programmaIlRincaro(` con `giriRimasti` nel webhook + `giriRimasti` scritto
   al checkout + `dataDelRincaro` importata da `/current` — e la frase onesta nella `prova`:
   «programmato in codice, non osservato su Stripe (programma-prezzo.ts:12-16)». Le `prova`
   citano righe **calcolate** dal file (indice della regex), non numeri a mano: il :698 di oggi
   è la lezione. Il 102 non si tocca: le due superfici mancanti non sono tue.
Fuori territorio: il 102 (account → Gemello 1; email → Marco), 183/pagine-strumento (359),
Stripe vivo e Price ID, X03, `check-roadmap-consistency.mjs`, `docs/TABELLONE.md` (lo rigenera
GLM cervello alla fusione: nella ricevuta incolli le tre righe).

## 3. Le prove (prima rosse, poi verdi)
1. **`tests/preavviso-data-260.test.ts`** (pura): Pro mensile primoAnno attivato l'1/1, oggi
   20/1, `currentPeriodEnd` 1/2 → oggi `dovuto:true` (**il rosso che guida**), dopo la cura
   `dovuto:false` e `quando` = 1/1 dell'anno dopo; a 11 mesi e 10 giorni → `dovuto:true`, 890;
   annuale → `quando` = `currentPeriodEnd`; riattivato (prima attivazione 3 mesi fa) → prima + 12.
   **Controllo positivo**: passando `currentPeriodEnd` al posto della prima attivazione arrossisce.
   `preavviso-current-222.test.ts:26` riscritta: il caso dice il 12° giro. Strutturale: `/current`
   contiene `primaAttivazionePagata` (idioma 181).
2. **Tabellone**: `node scripts/tabellone-criteri.mjs` → 100 🟢, 101 🟢. Controlli positivi su
   copie: `MAX("numero")` rimesso → 101 rosso; `faseDovuta(` tolto → rosso; `programmaIlRincaro(`
   tolto → 100 rosso; `# fail 1` finto → 101 rosso.
3. Non regressione: `fase-dovuta-222` 11, `posti-promo-222` 8, `preavviso` 6, `passaggio-fascia`,
   `preavviso-current-222`, `prezzi-verita` restano verdi. Nessuna prova parla con Stripe.

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets
node scripts/tabellone-criteri.mjs     # le tre righe 100/101/102 nella ricevuta
```
Nessuna chiave i18n. Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit con: le righe cambiate per file, il valore di `dovuto` PRIMA della cura nel caso del
mese 1, l'esito delle prove col numero e i controlli positivi, le tre righe del tabellone, i
cancelli con l'uscita, e ciò che non hai fatto (102: account ed email). Condizioni di arresto:
`preavviso` già importato da account o email; il box rifiuta di lanciare `tsx` dentro un
criterio (grigio e scrivilo); la riga `subscription` cancellata da qualche parte
(`grep delete(subscriptions)` ≠ 0: la memoria non regge). L'arresto con la misura è una consegna.
