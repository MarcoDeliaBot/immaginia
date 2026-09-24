# Project handoff

Date: 2026-09-24 (sessione ZCode — LETTERA 460, giro di riparazione)
Run: zcode-460-riparazione-20260924 | Agent: ZCode | Phase: complete
Project: C:\Users\Marco\ZCodeProject\immaginia
Push: gemello1/460-riparazione — 5 commit, punta 92c87037efb84a6cdf89512aee66edbf89ea1a53 (base 05f15361, +749/−9 su 17 file)
Banco 460t smontato; ricevuta consegnata

## Esito (verde)

- B1 8e5c2d39 social: rosso (estraneo 200) → RETURNING+404 → 3/3 — tests/cancellazione-commento-460.mock-test.ts
- B2 f0f1d4b9 freno: rosso (1 violazione projects.ts:848) → barra tolta → 2/2 — tests/freno-barre-460.test.ts
- B3 87afa1bd componente: rosso (3/4, old parse = 0) → elenco nudo accettato → 4/4 + docs/prove/460 — tests/crea-componente-pezzi-460.test.ts
- B4 d0ff06b5 quota: rosso (riuscita 0 segni) → dep segna → 4/4 — tests/traduzione-quota-segna-460.test.ts
- B5 92c87037 boards: rosso (b/c/d 200) → progettoDi → 7/7 — tests/progetto-scheda-460.mock-test.ts
- Cancelli: typecheck 0, lint 0, test:unit 3567 ok / 0 not ok (node v24.12.0 Windows)
- SCOSTAMENTO dichiarato in ricevuta: nessun box Linux Node 22 qui (WSL Ubuntu senza node);
  il rosso atteso blocco-quota-259.test.ts:219 NON si riproduce (33/33 verdi, file fuori da prove-unita.mjs)

## Objective

Lettera 460: cinque difetti veri su main, UN COMMIT PER BLOCCO su gemello1/460-riparazione,
messaggi `Riparazione (lettera 460, blocco K): …`, controllo positivo (rosso) per ogni blocco.
Base verificata: origin/main = 05f15361 ✓ (cancello d'ingresso passato).

## Materia prima (cure già provate in sessioni precedenti, mai fuse)

- B1 social.ts commenti: commit 91860adf (gemello1/440-segnalazioni-cancellazione), diff /tmp/priori-460/b1.diff
- B2 freno versioni: commit f91797b7 (gemello1/441-freno-versioni-utente), diff b2.diff + tests/freno-tilde-441.test.ts
- B3 selezioneAPezzi: commit 9f0eaad5 (gemello1/blocco3-crea-componente-pezzi), diff b3.diff + test + docs/prove/460/
- B4 quota traduzione: commit 57190168 (gemello1/blocco4-quota-traduzione-immagine), cure = import segnaOperazione + dep segna + chiamata se ≥1 casella
- B5 boards progettoDi: commit e1963757 (gemello1/470-progetto-di-utente, di stamattina), 2 file + test

## Passo 0 (fatto, sulla base)

- B1: le due DELETE a social.ts ~:902-903 (la seconda senza autore) ✓ difetto presente
- B2: `versioni:\${auth.token.id}` a projects.ts:848 ✓
- B3: parsed.objects ?? [] a pannello-componenti-tela.tsx:74-76 ✓
- B4: nessuna chiamata segna in traduzione-immagine.ts (dep blocco a :57) ✓
- B5: progettoDi assente in lib/server/boards.ts (0 occorrenze) ✓
- ARRESTI: nessuno scattato. Ambiente: node v24.12.0 Windows; WSL Ubuntu presente MA senza node
  (verificare ancora; la lettera chiede box Linux Node 22 — dichiarare scostamento in ricevuta)

## Sequenza per blocco (TDD)

test nuovo (rinominato -460, header aggiornato) → ROSSO sul ramo non curato → cura (git apply bK.diff) → VERDE → commit

## Next step

1. B1: estrai test da 91860adf → rosso → b1.diff → verde → commit
2. B2: test da f91797b7 → rosso (1 violazione :848) → b2.diff → verde (0) → commit
3. B3: test da 9f0eaad5 + docs/prove/460 → rosso (import/export) → b3.diff → verde → commit
4. B4: test da 57190168 → rosso (0 segni) → cure → verde 4/4 → commit
5. B5: test da e1963757 → rosso (b/c/d 200) → cure → verde 7/7 → commit
6. diff --stat vs 05f15361, typecheck/lint/test:unit (numeri esatti), push, teardown, ricevuta 5 punti + tabella
