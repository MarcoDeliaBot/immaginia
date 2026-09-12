# MISURA 257 — T3a: misure e stato prima dell'esecuzione

> Voce 194 T3a · `origin/main` con le 0011 fuse (12 migrazioni, 0000-0011).
> La lettera richiede: schema.ts dichiara le tabelle, generate produce 0012,
> il SQL si rende idempotente, le guardie G1/G2, i conti del migratore.

## Misure dal worktree (origin/main corrente)

- drizzle: **12 SQL** (0000-0011), snapshot a 12 (0000-0011)
- `futureStatements`: **81** (misurato con schema-mappa)
- L'ultima migrazione è `0011_rimozione_raccolta.sql`, snapshot `prevId` = id 0007
- I quattro snapshot 0008-0011 sono **copie del 0007** (non generati): la catena
  `prevId` è già consegnata dalle lettere precedenti

## Il blocco operativo

La lettera chiede di eseguire `npm run db:generate` (drizzle-kit generate).
Questo comando legge `schema.ts` + l'ultimo snapshot e produce il diff SQL.
Per farlo correttamente serve:
1. `schema.ts` allineato (le dichiarazioni delle 4 tabelle nuove delle 0008-0011:
   consumo_ai_giorno, moderation_action, immagine_generata, quota_persona)
2. Un ambiente dove drizzle-kit può girare senza `DATABASE_URL`
3. La possibilità di verificare che il SQL non contenga DROP/RENAME (condizione
   di arresto)

Su questo box il passo 1 richiede una lettura integrata di 4 rami non ancora
fusi che toccano schema.ts (217/218/219/227) — rischierei di introdurre
conflitti che il Cantiere risolverebbe meglio dopo la fusione delle PR.

## Raccomandazione

La T3a va eseguita DOPO la fusione delle PR #50/#53/#54/#58/#66 (che portano
le tabelle nuove e le dichiarazioni in schema.ts), su un ramo che parte dalla
fusione. Il lavoro è:a schiarito e il rischio di DROP accidentale è nullo.
