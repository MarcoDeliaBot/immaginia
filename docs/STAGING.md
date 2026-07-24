# Staging riproducibile

> Blocco 2 della coda autonoma, 24 luglio 2026.
> Un comando solo per rifare **esattamente** quello che fa GitHub Quality.

```bash
npm run staging
```

## Che cosa fa, nell'ordine

1. `npm run build` con `NEXT_PUBLIC_E2E=true` — le rotte-arnese `/dev/*`
   esistono solo in questo build, mai su Vercel;
2. `npm run start` — server di **produzione**, non `dev`;
3. attende che `/gallery` risponda 200 (fino a 3 minuti);
4. esegue le cinque suite nell'ordine del workflow:
   `test:e2e:social` → `test:e2e:editor-color` → `test:e2e:smoke` →
   `test:e2e:product` → `test:e2e:a11y`;
5. stampa il riepilogo, spegne il server, esce con codice ≠ 0 se qualcosa è
   rosso.

Opzioni: `--no-build` (riusa il build esistente) · `--build-only` (solo il
build) · `PORT=3010 npm run staging` (altra porta).

## Perché esiste

Prima si provavano le suite su `npm run dev`. In sviluppo React monta due
volte, quindi i test che **contano le chiamate** vedono un valore in più:
`test-analytics` falliva sul controllo «l'apertura richiede il JSON del solo
progetto selezionato» senza che ci fosse alcuna regressione. Ore spese a
inseguire un fantasma.

Da qui, «da me non passa» e «in CI non passa» tornano a significare la stessa
cosa. **Prima di dare la colpa al codice, riproduci con `npm run staging`.**

## Che cosa NON fa

- **Non tocca il database di produzione.** Le suite mockano le API con
  `page.route`. Per provare contro dati veri usa un *branch di sviluppo* del
  database su Neon e metti quella `DATABASE_URL` nel tuo `.env` (vedi
  `CLAUDE.md` → nota ambiente).
- **Non sostituisce lo staging remoto.** Un ambiente isolato sul VPS, con il
  suo database e il suo storage, resta in roadmap: richiede l'accesso
  all'infrastruttura, non altro sviluppo. Questo comando copre tutto ciò che è
  riproducibile *senza* proprietà esterne.

## Gate correlati

| Comando | Che cosa protegge |
|---|---|
| `npm run check` | typecheck, lint, audit runtime, unit + coverage, contratti, resilienza, coerenza roadmap, build, budget |
| `npm run test:resilience` | ogni modulo che parla in SQL raw degrada invece di rispondere 500 |
| `npm run test:budgets` | dimensioni dei moduli, debito TypeScript, peso del bundle e moduli estratti ancora collegati |
| `npm run staging` | le cinque suite del browser, come in CI |
