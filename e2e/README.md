# Test end-to-end (Playwright)

Suite di test E2E scritti durante lo sviluppo in Cowork. Ogni file è
autonomo (`node e2e/test-<nome>.mjs`), lancia Chromium con Playwright e
verifica un pezzo di prodotto. La maggior parte **mocka le API** con
`page.route(...)`, così girano senza toccare il database vero.

## Setup (una volta)

```bash
npm install -D playwright        # o: npm i -D playwright
npx playwright install chromium  # scarica il browser
```

Il percorso del browser è portabile e si risolve da solo (`e2e/e2e-base.mjs`),
in quest'ordine: `CHROMIUM_PATH` se dichiarata vince sempre; con
`PLAYWRIGHT_BROWSERS_PATH=0` si lascia decidere a Playwright; altrimenti si usa
l'**eseguibile esatto** del Chromium gestito (`chromium.executablePath()`) ma
solo se quel file c'è **ed è eseguibile** — la sola esistenza della cartella
cache non è mai una prova; in ultima istanza il primo browser di sistema
eseguibile fra cui `/opt/google/chrome/chrome` e `/usr/bin/google-chrome`. Per
forzare un binario specifico (es. nel sandbox Cowork):

```bash
export CHROMIUM_PATH=/opt/pw-browsers/chromium   # opzionale
```

## Come si eseguono

1. Avvia l'app su `http://localhost:3000` in un terminale:
   ```bash
   npm run build && npm run start     # server di PRODUZIONE (più stabile)
   #   oppure, per i test che usano le rotte /dev/*:
   npm run dev                        # server di SVILUPPO (NODE_ENV=development)
   ```
2. In un altro terminale, lancia il test che ti interessa:
   ```bash
   node e2e/test-s4-notif.mjs
   node e2e/test-s3b.mjs
   # ... ecc.
   ```

Un test stampa `✅`/`❌` per ogni controllo e `RISULTATO: N ok, M falliti`;
esce con codice ≠ 0 se qualcosa fallisce.

## Note importanti

- **Rotte-arnese `/dev/*`** (es. `test-s4-notif` → `/dev/notif-preview`,
  `test-s1-badge` → `/dev/dashboard-preview`, `test-eyedropper` →
  `/dev/color-preview`): rendono SOLO col server `npm run dev`
  (`NODE_ENV=development`); in produzione quelle pagine sono 404 apposta.
- I test che colpiscono pagine pubbliche reali (`/d/<id>`, `/gallery`,
  `/u/<handle>`) girano bene anche sul server di produzione locale.
- **Riproduci la CI, non il `dev`** (24/7): la CI compila con
  `NEXT_PUBLIC_E2E=true` e poi lancia tutto su `npm run start`. Se provi le
  stesse suite su `npm run dev` alcuni test falliscono senza che ci sia una
  regressione — es. `test-analytics` conta le chiamate a
  `/api/admin/projects/:id/preview` e in sviluppo React monta due volte, quindi
  ne vede una in più. Prima di dare la colpa al codice, rifai la prova come
  fa la CI:
  ```bash
  npm run staging
  ```
  `npm run staging` (24/7) fa build + server + tutte e cinque le suite nello
  stesso ordine della CI: vedi `docs/STAGING.md`.
- Sono nati in un sandbox dove il DB Neon non era raggiungibile: per questo
  mockano le API. In locale, con un vero `.env`, puoi anche testare contro
  dati veri, ma valuta di usare un branch di sviluppo del DB su Neon.

## Gate permanenti

- `npm run test:e2e:social`: social, supporto, collaborazione, sicurezza e
  recupero errori (**139 verifiche**).
- `npm run test:e2e:editor-color`: editor completo (**209 verifiche**), inclusi
  Livelli Magici 46/46, Effetti V2 35/35, import PSD 19/19, barcode 13/13 e
  filigrana creativa 23/23.
- `npm run check`: typecheck, ESLint, blindatura privilegi template 5/5 e build
  di produzione. `NEXT_PUBLIC_E2E=true` abilita le sole route-arnese nel build
  della CI; il deploy normale continua a rispondere 404.
