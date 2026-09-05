# PROPOSTA 187 — Contatti fra chi crea e chi cerca (voce 36)

**Misurata**: 5/9/2026, base `origin/main`@`1f3daf37`, esecutore Gemello 2 (glm 5.3). **Zero codice toccato**: il deliverable è questo documento.

**Verdetto in una riga**: la premessa «mai iniziata» è SMENTITA dalla misura —
il sistema chiesto esiste dal 13/8 ed è completo: tabella `richiesta_contatto`,
store di 896 righe, rotta dedicata, dialogo sul profilo pubblico `/u/[handle]`,
14 prove + smoke e2e. La ricerca di stanotte non l'ha visto perché ha cercato
«contatti» in inglese e la tabella si chiama in italiano. L'autore pubblico
collegabile esiste (`plannerStylePublications.authorId` → scheda con handle →
`/u/[handle]` → richiesta di contatto). Il modello dati di 2-3 tabelle che la
lettera chiede di abbozzare è GIÀ quello in produzione; il residuo vero è uno
solo e piccolo: le richieste di contatto e i messaggi non sono SEGNALABILI.

## 1 · Misura

### Cosa la misura di stanotte aveva perso (e perché)

`grep "contatti" src/db/schema.ts` trova solo il Brand Kit perché la tabella si
chiama **`richiesta_contatto`** (linea 567), con il commento di sezione che la
dichiara per quello che è: «VOCE 36 (13/8): RICHIESTA DI CONTATTO — chi cerca
scrive a chi crea. NON è un messaggio: è una domanda che il destinatario
accetta o rifiuta, e solo dopo il sì nasce la conversazione».

### Il canale esiste, end to end (misurato riga per riga)

| pezzo | dove | cosa fa |
| --- | --- | --- |
| tabella `richiesta_contatto` | `src/db/schema.ts:567-605` | mittente/destinatario, `motivo`, `messaggio`, `stato` (`in_attesa \| accettata \| rifiutata \| ritirata`), `letta` («il pallino, NON la decisione»), `impronta` (motivo+testo normalizzato), indici mittente/destinatario/impronta |
| arbitro di concorrenza | `schema.ts:600-605` | indice UNICO PARZIALE «una sola richiesta aperta per coppia», con `where stato='in_attesa'` (nacque in v61 admin, ora è nello schema: senza il `where`, un rifiuto bloccherebbe per sempre) |
| store | `src/lib/server/contatti-store.ts` (896 righe) | `creaRichiestaContatto`, `politicaContatto`, `preferenzaContatti`, `agisciSuRichiesta`, `chiudiRichiesteFra` (il blocco chiude le richieste aperte), `daLeggere`/`segnaLette` |
| rotta | `src/app/api/[[...route]]/contatti.ts` (370 righe) | `POST /` per handle (via `userIdByHandleStretto` — la versione stretta: se il DB non risponde 503, non «persona non esiste»), `GET /`, `/conteggio`, `POST /lette`, azioni accetta/rifiuta/ritira; freno condiviso `consumeRateLimitCondiviso("contatti-write:{ip}", 30, 15min)` alla 152 |
| UI | `src/features/social/contact-dialog.tsx`, montata in `src/app/u/[handle]/profile-client.tsx` | il dialogo di contatto vive sul profilo pubblico |
| conversazione | tabella `message` (`schema.ts:542`) + `social-messages.ts` | nasce SOLO dopo l'accettazione, «con il permesso allargato» |
| prove | `tests/contatti*.test.ts` — **14 file** + `e2e/smoke-contatti.mjs` | indice unico, quota e concorrenza, limite giornaliero, migrazione, politica, a11y delle schede, tenuta, rotte |

### L'«autore pubblico» collegabile esiste già

- `plannerStylePublications.authorId` → `users` (`schema.ts:893`), con copia
  pubblica del tema e contatori (`copyCount`, `favoriteCount`);
- la scheda di una pubblicazione mostra l'autore come **nome + handle + link**
  (`planner-style-api.ts:31-117`: «L'autore come lo mostra una scheda… o
  niente», con check di coerenza sull'URL `/u/{handle}`);
- il canale di contatto punta a un HANDLE, non a un oggetto: quindi chi cerca
  un tema Planner arriva all'autore e lo scrive con lo STESSO canale di chi
  cerca un design.

La catena «chi cerca → pubblicazione → autore → `/u/[handle]` → richiesta →
accetta → conversazione» è tutta cablata. La premessa della lettera era il
residuo di una misura con la parola sbagliata, non un buco del prodotto.

## 2 · Proposta

### Il modello dati minimo richiesto — è già quello in produzione

La lettera chiede 2-3 tabelle. Quelle giuste sono esattamente le tre che
esistono, e vale la pena descriverle come contratto, perché la proposta è che
NON cambino:

1. **`users` (con handle pubblico)** — l'identità raggiungibile. Nessun email
   esposta: l'handle è l'unico indirizzo del canale.
2. **`richiesta_contatto`** — la porta con il cancellino: domanda con motivo e
   testo, `stato` a quattro valori, `letta` separata dalla decisione,
   `impronta` contro i volantini seriali, indice parziale «una aperta per
   coppia».
3. **`message`** — la conversazione DOPO il sì, con il permesso allargato in
   `social-messages.ts`.

Nessuna quarta tabella serve per il Planner: il contatto punta alla PERSONA
(handle), e la pubblicazione ne è solo il punto di arrivo — aggiungere
`publicationId` alla richiesta sarebbe dati in più da proteggere senza domanda
risolta.

### I rischi, mappati sulle mitigazioni esistenti — e il residuo vero

| rischio | mitigazione ESISTENTE | residuo |
| --- | --- | --- |
| spam a raffica (stesso testo a molti) | `impronta` + indice `mittente+impronta` (individa lo stesso volantino spedito in giro); `LIMITE_GIORNALIERO = 5` / 24h (`src/lib/contatti.ts:137`) | — |
| spam a raffica (molte richieste concorrenti) | freno condiviso 30 richieste / 15 min per IP alla rotta; indice parziale una-aperta-per-coppia | — |
| molestia mirata | preferenze di contatto (`preferenzaContatti`, opt-out vero); il blocco chiude le richieste aperte fra i due (`chiudiRichiesteFra`) | ⚠️ **il residuo vero**: `social-segnalazioni.ts:26` accetta solo `targetType: "profile" \| "design"` — una richiesta di contatto o un messaggio non sono SEGNALABILI alla moderazione. Chi subisce può solo bloccare. Propongo (lettera successiva, non qui): estendere `targetType` a `message` e `richiesta_contatto`, riussando la rotta e la tabella `social_report` esistenti |
| privacy — chi vede l'email di chi | NESSUNA colonna email nella tabella, per dichiarazione del 13/8 («il canale esiste proprio per non farne circolare»); la conversazione parte solo dopo l'accettazione; `letta` non è `decisa` | resta il rischio generico dei contenuti liberi nel testo (4.000 caratteri): la segnalazione del residuo qui sopra è anche la risposta |

### Proposta operativa (per una lettera futura, in ordine di valore)

1. **Segnalabilità di richieste e messaggi** (il residuo vero, piccolo: un
   `targetType` in più + fallback moderazione).
2. Facoltativo, UX: CTA «Contatta l'autore» direttamente dalla scheda della
   pubblicazione Planner/Community (oggi il clic passa da `/u/[handle]`;
   funziona, ma è un salto in più).
3. Null'altro: il territorio chiuso dalla lettera (tabelle nuove) non ha
   oggetto — costruire qui sarebbe duplicare la voce 36.
