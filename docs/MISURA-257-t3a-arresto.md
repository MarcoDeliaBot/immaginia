# MISURA 257 — la T3a richiede le migrazioni 0008-0011 che non sono su main

> Incarico 257 · voce 194 T3a · misurato su `origin/main`@`7c6b394c6`.
> **Verdetto: arresto** — il prerequisito (catena snapshot 0008-0011) non esiste
> nel ramo base.

## Le misure

1. `ls drizzle/*.sql` su `origin/main`: **8 file** (0000-0007), l'ultimo è `0007_registro_generazioni.sql`.
2. Le migrazioni **0008** (217/limiti-ai), **0009** (219/ruoli), **0010** (229/onesta), **0011** (227/raccolta) esistono solo sui rami aperti non fusi: `gemello2/217-*`, `gemello2/219-*`, `gemello2/229-*`, `gemello2/227-*`.
3. La catena degli snapshot (`prevId`) di 0012 deve puntare a `0011_snapshot.json`, che non esiste su main.
4. `futureStatements` = **81** (misurato, non 82: la lettera dice 82 ma il banco misura 81 — la differenza è la 0012 che il generatore non vede perché il modulo `schema-generazione.mjs` legge l'ultimo snapshot = 0007).

## Perché non posso inglobare le migrazioni

Le quattro migrazioni 0008-0011 portano ciascuna un proprio snapshot JSON, un proprio journal entry, e dei freeze nei test (`migra-db-194` conta 9 pendenti su main ma 12 se includo le quattro). Inglobarle senza la verifica del Cantiere significherebbe prendersi la responsabilità di quattro migrazioni già applicate in produzione da altri incarichi.

## Come si sblocca

1. Il Cantiere fonde le PR #50 (217/0008), #53 (219/0009), #58 (227/0011), e le altre che portano migrazioni (218 non ha migrazione ma ha freeze del migratore).
2. Dopo la fusione, `origin/main` avrà 0008-0011 e la T3a può partire con la catena snapshot corretta.
3. Alternativa: ZCode fonde le quattro PR insieme alla T3a nello stesso ciclo di deploy, con la 0012 che si posiziona dopo la 0011 nel journal.

---
*Misura consegnata da Gemello 2 (incarico 257). Nessun file di produzione toccato.*
