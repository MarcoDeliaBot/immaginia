# LETTERA D'INCARICO 220 — Segnalare un messaggio alla moderazione (voce 298, tranche unica; esecutore: Gemello 2)

## IN BREVE (per Marco, massimo 8 righe)
- **Problema**: la voce 298 chiede «segnala» su richiesta di contatto E su messaggio. Metà è già
  fatta e la riga non lo dice: la richiesta si segnala dal 16/8 (rotta, pulsante, prove). Il
  messaggio no: nella chat si può solo bloccare o silenziare, non segnalare.
- **Cosa si fa**: la rotta `POST /api/social/messages/:id/segnala` che scrive nella stessa coda
  (ticket «segnalazione», priorità alta) e il pulsante «Segnala» sul messaggio ricevuto, col dialogo
  che già esiste. Zero chiavi i18n nuove, zero tabelle nuove.
- **Chi**: Gemello 2, ramo `gemello2/220-segnala-alla-moderazione`, 2 commit.
- **Fatto quando**: la rotta risponde 401/400/404 come le sorelle e apre il ticket; il clic in
  browser manda l'id del messaggio e mostra il toast; il freno è condiviso con `/social/report`.
- **Non si tocca**: `contatti.ts` (già a posto), `package.json`, i registri, i 36 dizionari.

> Scritta dal cervello di cantiere il 10/9/2026 su `origin/main` a `05fcc4ce3`. La riga 298
> (ROADMAP.md:1158) è il residuo dichiarato della voce 36 alla sua chiusura (7/9, 0383358db):
> «il pulsante “segnala” su richiesta e su messaggio; la segnalazione atterra nella console di
> moderazione esistente; chi segnala riceve riscontro». La premessa «NON INIZIATA» è vera solo per
> i messaggi. Ricevuta = commit spinto. Mai su main. Registri e `package.json` non si toccano.

## 0. Passo 0 (l'esecutore lo rifà prima di scrivere una riga)
- Rami: `claude/187-contatti-crea-cerca` (fuso, 262a200c1), `claude/172-community-misura`.
  Nessun ramo `*298*` né `*segnala*`; nessuna lettera in `docs/` sulla voce.
- `git grep -n segnala origin/main -- "src/app/api/[[...route]]/social-messages.ts"` deve dare 0
  righe. Se ne dà una: fermati e scrivilo.

## 1. Il fatto, misurato sui file
| cosa | dove | misura |
|---|---|---|
| Richiesta: FATTO | `contatti.ts:237-323` | `POST /contatti/:id/segnala` dal 16/8 (e5534358f): solo il destinatario (263-266, altrimenti 404); `social_report` con `targetType 'contatto'` (274-281); segnalare = rifiutare (285); ticket `categoria 'segnalazione'`, `source 'contatto'`, priorità alta (289-298) + `ticket_message` col motivo (303-310) |
| Richiesta: pulsante e prove | `src/app/contatti/page.tsx:301`; `e2e/smoke-contatti.mjs:372`; `tests/contatti.test.ts:490-521`; `tests/contatti-rotte.test.ts:180` | `data-testid="contatto-segnala"`; ordine delle rotte provato; 401 senza sessione provato |
| Messaggio: NIENTE | `social-messages.ts:50,95,109,156,203,248` | threads, non letti, GET/POST `/messages/:handle`, POST/DELETE `/safety/:handle` (`block\|mute`, `user_safety`): **nessuna** rotta di segnalazione |
| La tabella | `schema.ts:542-555` | `message`: `id, senderId, recipientId, text, read, createdAt` |
| La pagina | `src/app/messages/page.tsx` (356 righe) | `thread-item` (209), `chat-title` (270), `msg-item` (290), `msg-text` (308); nessun `safety`, nessun `ReportDialog` |
| La coda esistente | `social-segnalazioni.ts:38-79` | `registraSegnalazione(reporterId, {targetType: "profile"\|"design", targetId, reason, details})`: `social_report` + ticket `segnalazione` source `social-<targetType>` + `ticket_message`; `false` se il DB tace |
| L'unico per segnalante | `schema.ts:374` | `social_report_unique (reporterId, targetType, targetId)`; ticket `ticket_source_unique (source, refId)` (`schema.ts:212`) |
| Il freno condiviso | `social.ts:1058` | `socialMutationLimit("report", me)` → 429 prima di scrivere |
| Il dialogo | `report-dialog.tsx:32,44,67-74` | `targetType: "profile"\|"design"`; prop `invia?: (reason, details) => Promise<boolean>` già prevista: con `invia` il dialogo NON chiama `/api/social/report`; toast `social.safety.reported` |
| I motivi | `social.ts:1052` | `spam, harassment, inappropriate, impersonation, copyright, other` — stessi di `contatti.ts:247-254` |
| Il riscontro | `support-client.tsx:58` | la pagina assistenza conosce già la categoria `segnalazione` (`support.category.report`): il ticket del segnalante compare lì |
| La console | `admin.ts:541` | `GET /admin/tickets` (`allowAdminRead`): la stessa coda in cui atterrano le altre |

## 2. La cura (in ordine, con i nomi dei file)
1. `src/lib/server/social-segnalazioni.ts:26`: `targetType: "profile" | "design" | "message"`;
   l'oggetto del ticket (56) diventa una funzione pura esportata `oggettoSegnalazione(targetType, id)`
   → «Messaggio segnalato: <id>»; il `source` resta `social-<targetType>` (64): `social-message`.
2. `src/app/api/[[...route]]/social-messages.ts`, dopo `DELETE /safety/:handle` (248):
   `POST /messages/:id/segnala` — `verifyAuth()`; `param id` (min 1 max 100); corpo `{reason: enum dei
   sei, details ≤1000}` (copia il validatore di `social.ts:1049-1054`); **freno condiviso**
   `socialMutationLimit("report", me)` → 429 (**D1**: lo stesso contatore di `/social/report`, così una
   persona ha UN budget di segnalazioni, non due); `SELECT "recipientId" FROM "message" WHERE "id"`:
   assente o `recipientId !== me` → 404 `non-trovato` (idioma `contatti.ts:263-266`: chi non l'ha
   ricevuto non sa che esiste); `registraSegnalazione(me, {targetType:"message", targetId:id, …})`;
   `false` → 503; altrimenti `{ok:true, segnalata:true}`. **D2**: segnalare NON blocca il mittente
   (a differenza della richiesta, dove segnalare = rifiutare): il blocco è un gesto suo, già lì.
   Aggiungi la riga alla lista in testa al file se elenca le rotte.
3. `src/app/messages/page.tsx`: sul `msg-item` non `mine` (290) un pulsante `data-testid="msg-segnala"`
   con etichetta `t("social.safety.report")` (chiave esistente, `report-dialog.tsx:89`), che apre
   `ReportDialog` con `targetType="message"`, `targetId={msg.id}` e `invia` che fa la POST del punto 2
   e torna `res.ok`. In `report-dialog.tsx:32` il tipo si allarga a `"message"`. Nessuna chiave nuova.
4. `src/features/social/messages.ts` (client): la funzione `segnalaMessaggio(id, reason, details)`
   accanto alle altre chiamate, se il file le raccoglie (leggilo prima).

Fuori territorio: unificare le tre scritture inline di `contatti.ts:270-310` con
`registraSegnalazione` (sono una copia: la voce non lo chiede); il tempo di reazione notturno nel
testo del dialogo (voce 163, Gemello 1); la console per i moderatori (lettera 219, tranche 2).

## 3. Le prove (prima rosse, poi verdi)
1. **Rotta** `tests/social-messages-segnala-220.test.ts`, idioma `tests/contatti-rotte.test.ts:34-72`
   (`DATABASE_URL` al ripiego `127.0.0.1` dichiarato dalla prova, `AUTH_SECRET` prima dell'import,
   route handler vero): senza sessione → 401; sessione firmata (`@auth/core/jwt`) e `reason:"boh"` →
   400; sessione e corpo buono → **503** (la richiesta è arrivata al negozio dati: è la misura, non un
   guasto — la 155 e la contatti-rotte lo dichiarano). **Controllo positivo**: commenta il montaggio
   della rotta → il 400 diventa 404.
2. **Freno condiviso** (unit, come chiede la riga 298): conta nel sorgente di `social-messages.ts`
   **esattamente una** chiamata `socialMutationLimit("report"` nella nuova rotta, e che sta PRIMA di
   ogni `db.execute` (idioma della prova di `publish`, c14f468e8). Controllo positivo: spostala dopo
   la SELECT → rossa.
3. **Pura**: `oggettoSegnalazione("message","m1")` = «Messaggio segnalato: m1»; per `profile` e
   `design` identico a oggi (byte per byte: è il subject dei ticket vivi).
4. **Browser** `e2e/smoke-segnala-messaggio-220.mjs` (Playwright, rotte mockate come
   `e2e/test-s4-messages.mjs`): apri un thread con un messaggio ricevuto, clic su `msg-segnala`, scegli
   `harassment`, invia → la POST intercettata ha `/messages/<id>/segnala` e `reason:"harassment"`; il
   toast `social.safety.reported` compare; sul messaggio `mine` il pulsante NON c'è. A 1440 e 390 px,
   nei due temi: quattro schermate nella ricevuta.
5. **Non regressione**: `tests/contatti*.test.ts` (14 file), `e2e/smoke-contatti.mjs`,
   `e2e/test-s4-messages.mjs`, `tests/demo-vetrine-pubbliche.test.ts:269-296` (le tre INSERT).

## 4. Cancelli prima della consegna
```
npm run typecheck && npm run lint
npm run test:unit
npm run test:budgets      # social.ts ha un budget bloccante (social-segnalazioni.ts:5-9): non lo tocchi
```
Sul box git si lancia come utente immaginia — `sudo -n -u immaginia git …`.

## 5. La ricevuta
Due commit: (1) lib + rotta + prove 1-3; (2) pagina + dialogo + e2e con le quattro schermate.
In ogni ricevuta: le righe cambiate, l'esito delle prove col numero e il controllo positivo, i
cancelli con l'uscita, e la frase per il cervello: «la metà “richiesta” della 298 era già in
produzione dal 16/8 (`contatti.ts:237`)» — è lui che decide come riscrivere la riga.
Condizioni di arresto: una rotta di segnalazione dei messaggi già esistente; `ReportDialog` senza la
prop `invia`; il freno `socialMutationLimit` non importabile da `social-messages.ts` senza toccare il
budget di `social.ts`. L'arresto con la misura è una consegna.
