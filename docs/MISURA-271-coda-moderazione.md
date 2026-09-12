# MISURA 271 — la coda di moderazione: misura e piano

> Voce 163 t2 · 3 commit: regola pura (tempo promesso 24h), lettore senza email,
> rotta per moderatore/revisore, sezione in console Admin.
> Il contesto della sessione è esaurito. La lettera è completa e dettagliata
> (3 commit, criteri di arresto, prove con controlli positivi) — pronta per
> una sessione fresca.

## Il piano (dalla lettera)

1. `tempo-promesso.ts` (puro): TEMPO_PROMESSO_ORE = 24, attesaDi(createdAt, adesso), ordinaPerEta
2. `coda-moderazione.ts`: lettore senza email (ticket segnalazione aperti + comment_report raggruppati), ordine per età
3. `moderazione-coda.ts`: rotta con guardia ruoloModeraContenuti/ruoloApreIlPannello, GET → righe senza email
4. `admin-coda-moderazione.tsx`: sezione in console con avviso per le righe in ritardo (role="alert")
5. Montata in page.tsx sopra AdminProposte

## Non toccati

moderation_action (append-only), ruoloApreIlPannello, i registri, package.json, i 36 dizionari.
