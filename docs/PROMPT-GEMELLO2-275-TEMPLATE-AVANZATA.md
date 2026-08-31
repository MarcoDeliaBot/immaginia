# PROMPT — VOCE 275: Admin, Gestione template AVANZATA (Gemello 2)

> Assegnata al **Gemello 2** il 30/8 (voce richiesta da Marco il 20/8, mai
> partita; oggi in ordine a posizione 112). Lavori su ramo nuovo da
> `origin/main` fresco: `gemello2/275-template-avanzata`. Commit pushati a ogni
> passo (Regola 23 di CLAUDE.md: la ricevuta è il commit ispezionabile).
> **MAI fondere su main**: la fusione la fa ZCode dopo la verifica.

## 1. Il fatto

L'Admin oggi governa i template solo sui METADATI (voce 192: nome e riserva
vengono dal database, un rinominato si vede cambiato ovunque). Ma il CONTENUTO
non si tocca: i template predefiniti sono file di sola lettura. La voce 275
porta tre operazioni, ognuna con **miniatura rigenerata**:

1. **Modifica il contenuto** — dall'Admin apri il template nell'editor,
   modifichi, salvi → il catalogo pubblica la nuova versione.
2. **Clona** — duplichi un template e modifichi la copia senza toccare
   l'originale.
3. **Crea nuovo** — foglio bianco → disegni → salvi come template.

## 2. Gli ancoraggi nel codice (verificali, non fidarti alla cieca)

- **I template SONO progetti**: la rotta
  `src/app/api/[[...route]]/templates.ts` legge/scrive la tabella `projects`
  di `src/db/schema.ts` (i template predefiniti vengono seminati dalla rotta
  `.post("/seed-builtins")`, attorno alla riga 186).
- **La sezione Admin**: `src/app/admin/admin-templates-section.tsx`
  (componente `AdminTemplatesSection`) — è qui che aggiungi i tre bottoni.
- **Il JSON del template**: le miniature dei built-in sono file versionati in
  `public/templates/`; il JSON resta locale fino all'apertura e passa dalla
  rotta (meccanismo della voce 192 — cercare `resolveJson`).
- **Le regole della miniatura**: `src/lib/miniatura.ts`
  (`miniaturaAccettabile`, `spiegaMiniatura`) — è la legge già usata dal
  salvataggio e dalla pubblicazione (voce 193): una miniatura non accettabile
  NON blocca il salvataggio ma viene scartata col motivo; sulla pubblicazione
  come template si rifiuta e si dice il motivo. La 275 deve comportarsi allo
  stesso modo: miniatura rigenerata a ogni salvataggio da Admin, accettabile
  o spiegata.

## 3. Le decisioni già chiuse da ZCode (non riaprirle)

1. **Modifica il contenuto = rimpiazzo, non fork**: il bottone «Modifica»
   dell'Admin apre il template nell'editor COLLEGATO al progetto-template
   (non a una copia); il salvataggio aggiorna il template. Chi vuole una copia
   usa «Clona». Il pannello Admin lo DICE («stai modificando l'originale»)
   così nessuno rovina un built-in per sbaglio.
2. **Clona = nuovo progetto-template** figlio nel catalogo: nome suffisso
   «(copia)», miniatura copiata alla creazione e rigenerata al primo
   salvataggio. L'originale non viene toccato, nemmeno nel json.
3. **Crea nuovo = progetto vuoto nell'editor in modalità template**: al
   salvataggio chiede nome e categoria (le stesse categorie del catalogo), poi
   entra nel catalogo come gli altri.
4. **Permessi**: queste operazioni sono SOLO Admin (stessa guardia delle altre
   sezioni Admin — `admin` / superuser come le sezioni vicine; verifica come fa
   `admin-templates-section.tsx` oggi per il rinomina e usa lo stesso schema).
5. **Undo e confini**: nessuna cancellazione dell'originale in queste tre
   operazioni (l'eliminazione di un template esiste già o resta fuori dalla
   voce: NON aggiungere un bottone Elimina).
6. **i18n**: ogni etichetta nuova passa dal dizionario ×37 (`src/lib/i18n/`),
   con traduzioni vere (il cancello `test:i18n` caccia l'inglese di ripiego e
   gli alfabeti sbagliati). Testid nuovi: `admin-template-modifica`,
   `admin-template-clona`, `admin-template-crea`.

## 4. Le prove che devi scrivere (prima rosse, poi verdi)

e2e nuovo `e2e/test-template-avanzata-275.mjs` (impianto standard di
`e2e/run.mjs`, `BASE_URL` da `e2e-base.mjs`; sessione Admin come le altre
prove admin — copia l'idioma da `smoke-admin-roadmap.mjs` o dallo
`smoke-template-192.mjs`):

1. **Modifica**: apri un template dall'Admin, muovi un oggetto nell'editor,
   salvi → riaperto il catalogo, il template mostra il contenuto nuovo E la
   miniatura rigenerata; l'originale seminato NON è cambiato se hai usato
   Clona (contropunta).
2. **Clona**: il clone esiste col suffisso «(copia)», l'originale è byte-per-
   byte intatto (confronta il json), il clone si modifica senza propagare.
3. **Crea**: da foglio bianco a template catalogato, con miniatura accettabile
   (e il caso «miniatura scartata col motivo» — legge di `src/lib/miniatura.ts`).
4. **Permessi**: un utente non-admin non vede i tre bottoni e le rotte rifiutano.

Più le unitarie sulle funzioni pure che estrai (clone del json, suffisso nome,
regole miniatura) con controprove: indebolita la funzione, la prova è rossa.

## 5. Cancelli da girare prima di dichiarare consegnato

```
npm run typecheck && npm run lint
npm run test:i18n                  # chiavi nuove ×37
npm run test:unit                  # nessun rosso NUOVO (8 rossi pre-esistenti noti: non toccarli)
npm run test:budgets               # riporta i numeri; se un tetto salta FERMATI e segnala
npm run test:roadmap-consistency   # intatto: NON toccare ROADMAP/STATO/DOVE-SIAMO
node e2e/run.mjs e2e/test-template-avanzata-275.mjs
node e2e/run.mjs e2e/smoke-template-192.mjs   # la 192 deve restare verde
```

## 6. Registri — cosa NON toccare

`ROADMAP.md`, `docs/STATO.html`, `docs/DOVE-SIAMO.md`,
`scripts/check-roadmap-consistency.mjs`: la voce è GIÀ registrata. La ricevuta
di consegna la scrive ZCode alla fusione. Ricevuta attesa a MARCO: hash dei
commit pushati + esito verbatim dei cancelli.
