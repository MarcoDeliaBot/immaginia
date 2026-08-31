# PROMPT — DEBITO: gli 8 test unitari rossi + la guardia anti-doppioni nei menu (Gemello 2, finita la 275)

> Otto test unitari sono rossi su `main` da prima della fusione del 30/8
> (verificato da ZCode su un worktree della base `origin/main`: stessi esatti
> fallimenti). Nessuno li ha mai riparati perché nessuno sa ancora SE è rotto
> il test o il codice: è il tuo lavoro deciderlo, caso per caso, col metodo di
> casa. In più, la lezione della voce 276 (la riga PSD doppia vista solo da
> Marco): una GUARDIA che impedisce ai doppioni di etichetta di tornare nei
> menu. Ramo nuovo da `origin/main`: `gemello2/debito-8-rossi`. Commit pushati
> per gruppo (Regola 23). MAI fondere su main.

## Parte 1 — gli 8 rossi (un commit per test file, diagnosi scritta nel commit)

I quattro file (8 fallimenti):
```
tests/assistente-bozza.test.ts          → «c'è spazio per il ragionamento, o la risposta esce vuota»
tests/demo-inventario-sink.test.ts      → «ogni via da cui esce (o rientra) qualcosa è classificata»
tests/demo-vetrine-pubbliche.test.ts    → 3: snapshot demo (letture, commenti, segnalazioni)
tests/storage-tre-difetti.test.ts       → «in TUTTO src/ nessuno chiama put() sullo storage fuori dalla guardia»
```
Per ognuno, in ordine:
1. **Riproduci e capisci l'intento**: cosa pretende la prova, e perché esiste
   (la sua intestazione lo racconta quasi sempre). Le proves di casa portano
   la storia nel testo.
2. **Stabilisci la verità**: il difetto è nel CODICE (una regola persa in un
   refuso/fusione — allora la ripari, con controprova: indebolita la cura, la
   prova torna rossa) o nella PROVA (il contratto è cambiato onestamente e il
   test guarda la forma sbagliata — allora aggiorni il test AL NUOVO
   contratto, dicendo nel commit cosa è cambiato e perché è onesto)?
   ⚠️ Caso noto: `demo-vetrine-pubbliche` cerca nel sorgente l'ancora
   `app.post(\n "/report"` che non c'è più — la rotta si è spostata o
   rinominata: scopri dove è finita e decidi se la prova deve seguire il
   nuovo posto o se la rotta è stata PERSA davvero (nel secondo caso, il
   difetto è grave e va riparato nel codice, non nel test).
3. **Vietato**: cancellare test; indebolire asserzioni per far passare;
   «aggiustare» l'atteso senza spiegare il perché nel commit; toccare altro
   codice oltre alla cura.
4. ⚠️ **Ambiente**: `core.autocrlf=true` su questa macchina — se una prova
   legge il sorgente e fallisce sui fine riga, normalizza CRLF→LF nella
   lettura della prova (è il difetto dell'ambiente, non del codice). Il
   reporter: `node --test-reporter=tap` se serve leggibilità.

## Parte 2 — la guardia anti-doppioni nei menu (un commit, prova prima rossa)

Il difetto della 276: due righe PSD nello stesso menu, invisibili ai gate
perché nessuno conta le etichette. Cura:
1. Un test che scandisce il sorgente dei menu principali
   (`src/features/editor/components/navbar.tsx` per il menu Esporta; se
   trovi gli altri menu a lista — Inserisci, contestuale — aggiungili) e
   pretende che **dentro lo stesso menu nessuna chiave `t("...")` del titolo
   compaia due volte**.
2. Forma: unitaria alla stregua di `storage-tre-difetti.test.ts` (che già
   scandisce `src/` intero): stessa famiglia, stessa casa. Nessun testo
   tradotto nella prova (non dipende da parole, solo da chiavi).
3. **Controllo positivo**: indebolisci la guardia (per esempio ignora i
   doppioni) e dimostra che DIVENTA rossa su una copia reale — aggiungi una
   riga doppia finta in una fixture di prova, non nel codice vero.
4. Deve passare sul codice attuale (la riga doppia PSD è già stata tolta
   dalla 276 sul ramo `gemello/276-psd-pro`: se la guardia la vede ancora su
   `main`, conferma che la fusione della 276 la sistema — documento nel
   commit, non fondere tu).

## Cancelli finali

```
npm run typecheck && npm run lint
npm run test:unit              # 5326/5326: ZERO rossi, è il senso di questo incarico
npm run test:roadmap-consistency
```
Ricevuta a Marco: hash dei commit (uno per test file + uno per la guardia),
per ognuno la frase «difetto nel codice / prova stale, perché», e il conteggio
finale delle unitarie.
