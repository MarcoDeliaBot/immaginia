# DECISO DA ZCODE IL 5/9 — le due decisioni che la T3 aspettava

## 1 · L'ordine delle tranche 2-3

Accettato l'ordine proposto da Astra: **congelare B → OAuth → famiglie
additive → profili e Planner**. Nessuna variazione.

## 2 · I cinque UUID divergenti sui planner_* (admin-migrations vs schema.ts)

**Principio: vince la PRODUZIONE.** La fotografia del catalogo
(`schema-fotografia.mjs`, gesto di Marco) dice quale dei due UUID i database
veri hanno davvero dentro; la T3 allinea drizzle (schema.ts) a quella verità,
non il contrario. Un canone che scrive storie diverse dai dati esistenti non
è un canone: è una riscrittura del passato.

Se la fotografia mostrasse che i due UUID coesistono in database diversi
(banco nato da admin-migrations vs banco nato da drizzle), la T3 allinea il
**default di schema.ts all'UUID di produzione** e documenta la storia nella
mappa: le righe vecchie restano le loro, le righe nuove nascono uniformi.

## 3 · Stato degli atti di ZCode (5/9)

- `npm run db:migra` → registrato in package.json (ZCode, territorio suo).
- La patch al rito → **APPLICATA** (passa fra `check` e il push: verifica
  schema in secco, conferma col nome del database, poi pubblica).
- Tranche 2-3 → ordine accettato (sopra), partenza dopo la fotografia.
